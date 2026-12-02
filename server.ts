import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  generateQuestionLabPack,
  generateTutorReply,
  getModelFailoverStatus,
  isQuotaExhaustedError,
  mapUpstreamError,
  markStudentWorking,
  streamTutorReply,
  validateQuestionLabRequest,
  validateTutorRequest,
} from './server/gemini.ts';
import {
  getBackendInstantPracticePack,
  getQuestionLabCatalog,
} from './server/curriculumBank.ts';
import {
  getKnowledgeBaseStats,
  getKnowledgeDb,
  getMasterChapters,
  lookupOfficialMathTables,
  searchKnowledgeBase,
} from './server/knowledgeDb.ts';
import { generatePersonalizedDiagnostic } from './server/diagnosticEngine.ts';
import {
  addStoredUserAttempt,
  ADMIN_EMAIL,
  getStoredUserProfile,
  listAllStoredStudents,
  listStoredUserAttempts,
  upsertStoredUserProfile,
  verifyFirebaseIdToken,
} from './server/progressStore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Lightweight sliding-window rate limiter per IP (30 tutor requests / minute)
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(ip) || [];
  const active = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, active);
    return false;
  }
  active.push(now);
  rateBuckets.set(ip, active);
  if (rateBuckets.size > 1000) {
    for (const [key, list] of rateBuckets.entries()) {
      if (list.every((ts) => now - ts >= RATE_WINDOW_MS)) {
        rateBuckets.delete(key);
      }
    }
  }
  return true;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Gzip compression for API & static assets, skipping SSE streams for zero-buffer TTFT
  app.use(
    compression({
      filter: (req, res) => {
        if (req.path === '/api/tutor/stream') return false;
        return compression.filter(req, res);
      },
    })
  );

  // Basic security headers (compatible with iframe preview)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.get('/api/ai/models', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getModelFailoverStatus());
  });

  // Streaming SSE endpoint for ultra-low time-to-first-token tutor replies
  app.post('/api/tutor/stream', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please pause a few seconds before sending another question.' });
      return;
    }

    let payload;
    try {
      payload = validateTutorRequest(req.body);
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) {
        closed = true;
      }
    });

    const writeEvent = (event: string, data: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await streamTutorReply(payload, (chunkText) => {
        writeEvent('chunk', { text: chunkText });
      });
      writeEvent('done', {
        cached: result.cached,
        model: result.model,
        switchedFrom: result.switchedFrom,
      });
    } catch (err) {
      const mapped = mapUpstreamError(err);
      writeEvent('error', { status: mapped.status, message: mapped.message });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  // Standard JSON endpoint (non-streaming fallback)
  app.post('/api/tutor', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please pause a few seconds.' });
      return;
    }

    try {
      const payload = validateTutorRequest(req.body);
      const result = await generateTutorReply(payload);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({
        reply: result.text,
        cached: result.cached,
        model: result.model,
        switchedFrom: result.switchedFrom,
      });
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Structured AI Marking endpoint ("Get Marked" step of the Adaptive Study Loop)
  app.post('/api/tutor/mark', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please pause a few seconds.' });
      return;
    }

    try {
      const payload = validateTutorRequest({ ...(req.body || {}), mode: 'mark' });
      const markResult = await markStudentWorking(payload);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(markResult);
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Authenticated Student Progress & Instructor Cohort endpoints (verified via Firebase Auth ID token)
  app.get('/api/progress/me', async (req, res) => {
    try {
      const verified = await verifyFirebaseIdToken(req.headers.authorization);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ profile: getStoredUserProfile(verified.uid) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unauthorized';
      res.status(401).json({ error: msg.replace(/^UNAUTHORIZED:\s*/, '') });
    }
  });

  app.put('/api/progress/me', async (req, res) => {
    try {
      const verified = await verifyFirebaseIdToken(req.headers.authorization);
      const profile = upsertStoredUserProfile(
        verified,
        (req.body || {}) as Record<string, unknown>
      );
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ profile });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unauthorized';
      res.status(401).json({ error: msg.replace(/^UNAUTHORIZED:\s*/, '') });
    }
  });

  app.get('/api/progress/attempts', async (req, res) => {
    try {
      const verified = await verifyFirebaseIdToken(req.headers.authorization);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ attempts: listStoredUserAttempts(verified.uid) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unauthorized';
      res.status(401).json({ error: msg.replace(/^UNAUTHORIZED:\s*/, '') });
    }
  });

  app.post('/api/progress/attempts', async (req, res) => {
    try {
      const verified = await verifyFirebaseIdToken(req.headers.authorization);
      const attempt = addStoredUserAttempt(
        verified.uid,
        (req.body || {}) as Record<string, unknown>
      );
      res.status(201).json({ attempt });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unauthorized';
      res.status(401).json({ error: msg.replace(/^UNAUTHORIZED:\s*/, '') });
    }
  });

  app.get('/api/progress/cohort', async (req, res) => {
    try {
      const verified = await verifyFirebaseIdToken(req.headers.authorization);
      if (verified.email !== ADMIN_EMAIL || !verified.emailVerified) {
        res.status(403).json({ error: 'Instructor access required.' });
        return;
      }
      res.setHeader('Cache-Control', 'private, no-store');
      res.json({ students: listAllStoredStudents() });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unauthorized';
      res.status(401).json({ error: msg.replace(/^UNAUTHORIZED:\s*/, '') });
    }
  });

  // Backend SQLite 3 + FTS5 Knowledge Base endpoints
  getKnowledgeDb();

  app.get('/api/kb/stats', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getKnowledgeBaseStats());
  });

  app.get('/api/kb/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 200) : '';
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(20, Math.round(limitRaw))) : 10;
    const hits = q ? searchKnowledgeBase(q, { limit }) : [];
    res.setHeader('Cache-Control', 'no-store');
    res.json({ query: q, count: hits.length, hits });
  });

  app.get('/api/kb/chapters', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ chapters: getMasterChapters() });
  });

  app.get('/api/kb/math-lookup', (req, res) => {
    const ratePct = req.query.rate !== undefined ? Number(req.query.rate) : null;
    const periodN = req.query.n !== undefined ? Number(req.query.n) : null;
    const zValue = req.query.z !== undefined ? Number(req.query.z) : null;
    const result = lookupOfficialMathTables({ ratePct, periodN, zValue });
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  // Question Lab endpoints (Backend ACCA MA Knowledge Bank + Gemini AI Synthesis for MCQs & MTQs)
  app.get('/api/question-lab/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getQuestionLabCatalog());
  });

  app.post('/api/question-lab/generate', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please pause a few seconds.' });
      return;
    }

    let payload: ReturnType<typeof validateQuestionLabRequest> | null = null;
    try {
      payload = validateQuestionLabRequest(req.body);
      const generated = await generateQuestionLabPack(payload);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(generated);
    } catch (err) {
      if (payload && isQuotaExhaustedError(err)) {
        const fallbackPack = getBackendInstantPracticePack({
          area: payload.area,
          chapterIds: payload.chapterIds,
          format: payload.format,
          mcqCount: payload.mcqCount,
          avoidStems: payload.avoidStems,
        });
        res.setHeader('Cache-Control', 'no-store');
        res.json({
          ...fallbackPack,
          examinerNote: `Daily free-tier AI quota is temporarily full — served a fresh, non-repeating practice set directly from your Master SQLite & ACCA Exam Kit bank. ${fallbackPack.examinerNote}`,
        });
        return;
      }
      console.warn('[QuestionLab] Generation error:', err instanceof Error ? err.message : err);
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/question-lab/instant-bank', (req, res) => {
    try {
      const payload = validateQuestionLabRequest(req.body);
      const pack = getBackendInstantPracticePack({
        area: payload.area,
        chapterIds: payload.chapterIds,
        format: payload.format,
        mcqCount: payload.mcqCount,
        avoidStems: payload.avoidStems,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json(pack);
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Personalized per-user 12-question Baseline Diagnostic generator (2 unique questions per Area A–F)
  app.post('/api/diagnostic/generate', (req, res) => {
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const userKey =
        typeof body.userKey === 'string' && body.userKey.trim().length > 0
          ? body.userKey.trim().slice(0, 128)
          : `guest-${req.ip || 'local'}-${Date.now()}`;
      const studentName =
        typeof body.studentName === 'string' ? body.studentName.trim().slice(0, 60) : undefined;
      const rawAttempt = Number(body.attempt);
      const attempt =
        Number.isFinite(rawAttempt) && rawAttempt >= 1 && rawAttempt <= 9999
          ? Math.floor(rawAttempt)
          : 1;
      const excludeIds = Array.isArray(body.excludeIds)
        ? body.excludeIds
            .filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 100)
            .slice(0, 80)
        : [];

      const diagnostic = generatePersonalizedDiagnostic({
        userKey,
        studentName,
        attempt,
        excludeIds,
      });

      res.setHeader('Cache-Control', 'private, no-store');
      res.json(diagnostic);
    } catch (err) {
      const mapped = mapUpstreamError(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const assetsDir = path.join(distDir, 'assets');
    if (fs.existsSync(assetsDir)) {
      app.use(
        '/assets',
        express.static(assetsDir, {
          immutable: true,
          maxAge: '1y',
        })
      );
    }
    app.use(
      express.static(distDir, {
        etag: true,
        maxAge: '1h',
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ACCA MA (F2) Command Center running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
