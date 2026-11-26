import { useEffect, useState } from 'react';
import { X, Users, RefreshCw, Flame, CheckCircle2, AlertTriangle } from 'lucide-react';
import { fetchAllStudentsForAdmin } from '../services/progressStore';
import type { StudentSummaryRow } from '../types/acca';
import { getAreaPercentage, SYLLABUS_AREAS } from '../utils/progressMetrics';

interface CohortTrackerModalProps {
  open: boolean;
  onClose: () => void;
}

export function CohortTrackerModal({ open, onClose }: CohortTrackerModalProps) {
  const [students, setStudents] = useState<StudentSummaryRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCohort = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllStudentsForAdmin();
      setStudents(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student progress records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      void loadCohort();
    }
  }, [open]);

  if (!open) return null;

  const avgReadiness =
    students.length > 0
      ? Math.round(students.reduce((s, r) => s + r.readinessScore, 0) / students.length)
      : 0;
  const abovePass = students.filter((s) => s.readinessScore >= 50).length;
  const diagCount = students.filter((s) => s.diagnosticDone).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#FB7185]" />
            <div>
              <h3 className="font-display font-bold text-sm">
                Instructor Student Progress Tracker
              </h3>
              <p className="text-[11px] text-slate-300">
                Live Firestore readiness, Area A–F pass-line breakdown, and study streaks across signed-in learners
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadCohort()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close tracker"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5">
          {/* Cohort Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Tracked Students</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {students.length}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Avg Exam Readiness</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {avgReadiness}%
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Above 50% Pass Line</div>
              <div className="font-display text-2xl font-extrabold text-emerald-700">
                {abovePass} / {students.length}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Diagnostics Done</div>
              <div className="font-display text-2xl font-extrabold text-slate-900">
                {diagCount} / {students.length}
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && students.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              Loading student progress from Firestore...
            </div>
          ) : students.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No student profiles recorded yet. Once learners sign in with Google and start practicing, they will appear here automatically.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs border-collapse tabular-nums">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 text-left font-semibold">Student</th>
                    <th className="py-2.5 px-3 text-left font-semibold">Readiness</th>
                    <th className="py-2.5 px-3 text-center font-semibold">Areas A–F (50% pass)</th>
                    <th className="py-2.5 px-3 text-center font-semibold">Streak</th>
                    <th className="py-2.5 px-3 text-center font-semibold">Best Mock</th>
                    <th className="py-2.5 px-3 text-right font-semibold">Last Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {students.map((st) => (
                    <tr key={st.uid} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{st.displayName}</div>
                        <div className="text-[11px] text-slate-500">{st.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-bold ${
                              st.readinessScore >= 50 ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {st.readinessScore}%
                          </span>
                          <div className="w-20 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${
                                st.readinessScore >= 50 ? 'bg-emerald-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${Math.max(4, st.readinessScore)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center justify-center gap-1">
                          {SYLLABUS_AREAS.map((area) => {
                            const pct = getAreaPercentage(st.areaStats, area);
                            const cls =
                              pct === null
                                ? 'bg-slate-100 text-slate-400'
                                : pct >= 50
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-900';
                            return (
                              <span
                                key={area}
                                title={`Area ${area}: ${pct !== null ? `${pct}%` : 'Untested'}`}
                                className={`px-1.5 py-0.5 rounded font-mono text-[10px] font-bold ${cls}`}
                              >
                                {area}:{pct !== null ? `${pct}` : '—'}
                              </span>
                            );
                          })}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center font-mono">
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <Flame className="w-3.5 h-3.5 text-amber-500" />
                          {st.streakDays}d
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-semibold text-slate-800">
                        {st.bestMock !== null ? `${st.bestMock}%` : '—'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          {st.diagnosticDone && (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-600"
                              aria-label="Diagnostic completed"
                            />
                          )}
                          {st.lastActiveDate}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
