import { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  LayoutDashboard,
  BookOpen,
  ClipboardCheck,
  Sliders,
  Table2,
  Menu,
  X,
} from 'lucide-react';
import { TOPIC_DRILLS } from './data/accaData';
import type { NavTab, StudyProgressState, SyllabusArea, SyllabusFilter } from './types/acca';
import { TutorView } from './components/TutorView';
import { DashboardView } from './components/DashboardView';
import { RevisionView } from './components/RevisionView';
import { MockExamView } from './components/MockExamView';
import { SandboxView } from './components/SandboxView';
import { FormulaeDrawer, FormulaeView } from './components/FormulaeView';

const STORAGE_KEY = 'acca_ma_cmd_v5';

const DEFAULT_PROGRESS: StudyProgressState = {
  planDone: [],
  drillsDone: [],
  weakAreas: [],
  bestMock: null,
  sessionRight: 0,
  sessionTotal: 0,
};

function loadProgress(): StudyProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw);
    return {
      planDone: Array.isArray(parsed.planDone) ? parsed.planDone : [],
      drillsDone: Array.isArray(parsed.drillsDone) ? parsed.drillsDone : [],
      weakAreas: Array.isArray(parsed.weakAreas) ? parsed.weakAreas : [],
      bestMock: typeof parsed.bestMock === 'number' ? parsed.bestMock : null,
      sessionRight: typeof parsed.sessionRight === 'number' ? parsed.sessionRight : 0,
      sessionTotal: typeof parsed.sessionTotal === 'number' ? parsed.sessionTotal : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; breadcrumb: string; icon: typeof Bot }> = [
  { id: 'tutor', label: 'AI Exam Tutor', breadcrumb: 'AI ACCA MA Exam Tutor', icon: Bot },
  { id: 'dashboard', label: 'Dashboard & Plan', breadcrumb: 'Exam Readiness & 14-Day Plan', icon: LayoutDashboard },
  { id: 'revision', label: 'Revision & Traps', breadcrumb: 'Revision Cards & Examiner Traps', icon: BookOpen },
  { id: 'mock', label: 'CBE Mock Exam', breadcrumb: 'Timed 50-Mark CBE Mock Exam', icon: ClipboardCheck },
  { id: 'sandbox', label: 'Sandbox Lab', breadcrumb: 'Interactive Sandbox Lab (9 Simulators)', icon: Sliders },
  { id: 'formulae', label: 'Official Tables', breadcrumb: 'Official 4-Page Formulae & Tables', icon: Table2 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('tutor');
  const [progress, setProgress] = useState<StudyProgressState>(loadProgress);
  const [tutorArea, setTutorArea] = useState<SyllabusFilter>('ALL');
  const [pendingTutorAction, setPendingTutorAction] = useState<{
    type: 'kit' | 'weakness';
    area?: SyllabusArea;
    nonce: number;
  } | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [formulaeOpen, setFormulaeOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const id = window.setTimeout(() => setToastMsg(null), 2600);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  const handleTogglePlanDay = useCallback((day: number) => {
    setProgress((prev) => ({
      ...prev,
      planDone: prev.planDone.includes(day)
        ? prev.planDone.filter((d) => d !== day)
        : [...prev.planDone, day],
    }));
  }, []);

  const handleResetPlan = useCallback(() => {
    setProgress((prev) => ({ ...prev, planDone: [] }));
    showToast('14-Day Plan checklist reset');
  }, [showToast]);

  const handleMarkDrillDone = useCallback((drillId: string) => {
    setProgress((prev) =>
      prev.drillsDone.includes(drillId)
        ? prev
        : { ...prev, drillsDone: [...prev.drillsDone, drillId] }
    );
  }, []);

  const handleRecordQuizScore = useCallback(
    (earned: number, max: number, missedAreas: SyllabusArea[]) => {
      setProgress((prev) => ({
        ...prev,
        sessionRight: prev.sessionRight + earned,
        sessionTotal: prev.sessionTotal + max,
        weakAreas: Array.from(new Set([...prev.weakAreas, ...missedAreas])),
      }));
    },
    []
  );

  const handleCompleteMock = useCallback((pct: number, missedAreas: SyllabusArea[]) => {
    setProgress((prev) => ({
      ...prev,
      bestMock: prev.bestMock === null ? pct : Math.max(prev.bestMock, pct),
      weakAreas: Array.from(new Set([...prev.weakAreas, ...missedAreas])),
    }));
  }, []);

  const handlePracticeArea = useCallback((area: SyllabusArea) => {
    setTutorArea(area);
    setActiveTab('tutor');
    setPendingTutorAction({ type: 'kit', area, nonce: Date.now() });
  }, []);

  const handleCoachWeakAreas = useCallback(() => {
    setActiveTab('tutor');
    setPendingTutorAction({ type: 'weakness', nonce: Date.now() });
  }, []);

  const quizAcc =
    progress.sessionTotal > 0 ? Math.round((progress.sessionRight / progress.sessionTotal) * 100) : 0;
  const readiness = Math.min(
    100,
    Math.round(
      (progress.planDone.length / 14) * 35 +
        (progress.drillsDone.length / TOPIC_DRILLS.length) * 35 +
        ((progress.bestMock ?? quizAcc) / 100) * 30
    )
  );

  const activeNavMeta = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="h-screen overflow-hidden flex bg-[#F6F7F9] text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B1220] text-slate-200 flex flex-col shrink-0 transform transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-14 px-4 border-b border-slate-800/80 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#C8102E] text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0">
              MA
            </div>
            <span className="font-display font-bold text-sm text-white whitespace-nowrap truncate">
              ACCA MA (F2)
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto custom-scroll">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold text-left transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#C8102E] text-white'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3.5 border-t border-slate-800/80 space-y-3 shrink-0">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium">
              <span className="text-slate-400">Exam Readiness</span>
              <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                {readiness}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${Math.max(8, readiness)}%` }}
              />
            </div>
            <div className="text-[11px] text-slate-400 tabular-nums">
              Pass target: 50% CBE · {progress.drillsDone.length}/{TOPIC_DRILLS.length} drills
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormulaeOpen(true)}
            className="w-full py-2 px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            <Table2 className="w-3.5 h-3.5 text-[#FB7185]" />
            Quick Formulae Sheet
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Clean Top Bar */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">Command Center</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-slate-900 truncate">
                {activeNavMeta.breadcrumb}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFormulaeOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-slate-400 bg-white text-xs font-semibold text-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Table2 className="w-3.5 h-3.5 text-[#C8102E]" />
            <span>Formulae &amp; Tables</span>
          </button>
        </header>

        {/* Scrollable Stage */}
        <main className="flex-1 overflow-y-auto custom-scroll p-4 sm:p-6">
          {activeTab === 'tutor' && (
            <TutorView
              progress={progress}
              selectedArea={tutorArea}
              onChangeArea={setTutorArea}
              onMarkDrillDone={handleMarkDrillDone}
              onRecordQuizScore={handleRecordQuizScore}
              onToast={showToast}
              pendingAction={pendingTutorAction}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              progress={progress}
              onTogglePlanDay={handleTogglePlanDay}
              onResetPlan={handleResetPlan}
              onNavigate={setActiveTab}
              onPracticeArea={handlePracticeArea}
              onToast={showToast}
            />
          )}

          {activeTab === 'revision' && <RevisionView onPracticeArea={handlePracticeArea} />}

          {activeTab === 'mock' && (
            <MockExamView
              onOpenFormulae={() => setFormulaeOpen(true)}
              onCompleteMock={handleCompleteMock}
              onCoachWeakAreas={handleCoachWeakAreas}
            />
          )}

          {activeTab === 'sandbox' && <SandboxView onToast={showToast} />}

          {activeTab === 'formulae' && <FormulaeView onToast={showToast} />}
        </main>
      </div>

      {/* Slide-Over Official Formulae & Tables Drawer */}
      <FormulaeDrawer
        open={formulaeOpen}
        onClose={() => setFormulaeOpen(false)}
        onToast={showToast}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg animate-fade-in"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
