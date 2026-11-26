import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  generateAccaQuestionsFromData,
  generateTutorReply,
  mapUpstreamError,
  markStudentWorking,
  streamTutorReply,
  validateQuestionGenRequest,
  validateTutorRequest,
} from './server/gemini.ts';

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
    req.on('close', () => {
      closed = true;
    });

    const writeEvent = (event: string, data: unknown) => {
      if (closed || res.writableEnded) return;
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      const result = await streamTutorReply(payload, (chunkText) => {
        writeEvent('chunk', { text: chunkText });
      });
      writeEvent('done', { cached: result.cached, model: result.model });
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

  // Custom ACCA Examiner-Style Question Generator from student-provided notes / PDFs / screenshots
  app.post('/api/tutor/generate-questions', async (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please pause a few seconds.' });
      return;
    }

    try {
      const payload = validateQuestionGenRequest(req.body);
      const generated = await generateAccaQuestionsFromData(payload);
      res.setHeader('Cache-Control', 'private, no-store');
      res.json(generated);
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
