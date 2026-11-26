import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  X,
} from 'lucide-react';
import type { SyllabusArea } from '../types/acca';
import {
  formatHoursAgo,
  formatRemainingUntilOverdue,
  type DesktopPermissionState,
  type ReminderPreferences,
  type WeakAreaStatus,
} from '../utils/weakAreaReminders';

interface WeakAreaAlertsMenuProps {
  weakAreas: WeakAreaStatus[];
  overdueAreas: WeakAreaStatus[];
  prefs: ReminderPreferences;
  desktopPermission: DesktopPermissionState;
  isSnoozed: boolean;
  onTogglePersistentToast: () => void;
  onEnableOrToggleDesktop: () => void;
  onPracticeArea: (area: SyllabusArea) => void;
  onResumeAlert: () => void;
  onPreviewAlert: () => void;
  onStartDiagnostic: () => void;
}

export function WeakAreaAlertsMenu({
  weakAreas,
  overdueAreas,
  prefs,
  desktopPermission,
  isSnoozed,
  onTogglePersistentToast,
  onEnableOrToggleDesktop,
  onPracticeArea,
  onResumeAlert,
  onPreviewAlert,
  onStartDiagnostic,
}: WeakAreaAlertsMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const overdueCount = overdueAreas.length;
  const desktopActive =
    desktopPermission === 'granted' && prefs.desktopNotificationsEnabled;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Weak area review alerts"
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
          overdueCount > 0
            ? 'border-amber-300 bg-amber-50/70 text-amber-900 hover:border-amber-400'
            : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
        }`}
      >
        {overdueCount > 0 ? (
          <BellRing className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        ) : (
          <Bell className="w-3.5 h-3.5 text-slate-600 shrink-0" />
        )}
        <span className="hidden md:inline">Alerts</span>
        {overdueCount > 0 && (
          <span className="font-mono font-bold tabular-nums text-amber-800">
            {overdueCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Weak area 48-hour review reminders"
          className="absolute right-0 mt-2 w-[320px] sm:w-[380px] bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Weak Area 48h Review Alerts
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                Triggers whenever a syllabus area under 50% has not been practiced for more than 48 hours.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close alerts panel"
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Delivery Channel Toggles */}
          <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800">
                  Persistent Toast Alert
                </div>
                <div className="text-[11px] text-slate-500">
                  Pins an actionable reminder bar until reviewed or snoozed
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.persistentToastEnabled}
                onClick={onTogglePersistentToast}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  prefs.persistentToastEnabled
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {prefs.persistentToastEnabled ? 'On' : 'Off'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/70">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-800">
                  Desktop Notifications
                </div>
                <div className="text-[11px] text-slate-500">
                  {desktopPermission === 'unsupported'
                    ? 'Unavailable in this browser — using persistent toast'
                    : desktopPermission === 'denied'
                      ? 'Blocked in browser site settings — toast alerts active'
                      : desktopActive
                        ? 'System notifications active for >48h overdue areas'
                        : 'Receive OS-level alerts even when tab is minimized'}
                </div>
              </div>
              <button
                type="button"
                disabled={desktopPermission === 'unsupported' || desktopPermission === 'denied'}
                onClick={onEnableOrToggleDesktop}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                  desktopActive
                    ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'bg-white border border-slate-300 text-slate-800 hover:border-slate-900'
                }`}
              >
                {desktopPermission === 'unsupported'
                  ? 'Unsupported'
                  : desktopPermission === 'denied'
                    ? 'Blocked'
                    : desktopPermission === 'default'
                      ? 'Enable'
                      : desktopActive
                        ? 'Enabled'
                        : 'Paused'}
              </button>
            </div>
          </div>

          {/* Weak Areas Status List */}
          <div className="max-h-64 overflow-y-auto custom-scroll divide-y divide-slate-100">
            {weakAreas.length === 0 ? (
              <div className="px-4 py-5 text-center space-y-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto" />
                <div className="text-xs font-semibold text-slate-800">
                  No weak areas below the 50% pass line
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Any syllabus area you score under 50% on in a diagnostic, quiz, or mock exam is automatically tracked here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onStartDiagnostic();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors"
                >
                  Run Baseline Diagnostic
                </button>
              </div>
            ) : (
              weakAreas.map((item) => (
                <div
                  key={item.area}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {item.areaName}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] tabular-nums">
                      <span className="font-mono font-semibold text-amber-800">
                        {item.accuracyPct !== null ? `${item.accuracyPct}%` : 'Flagged weak'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500">
                        {formatHoursAgo(item.hoursSincePractice)}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      {item.isOverdue ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                          <AlertTriangle className="w-3 h-3 shrink-0" />
                          Overdue &gt;48h
                        </span>
                      ) : (
                        <span className="text-slate-500">
                          {formatRemainingUntilOverdue(item.remainingHours)}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onPracticeArea(item.area);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-[#C8102E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Review
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer Controls */}
          <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between gap-2">
            {isSnoozed && overdueCount > 0 ? (
              <button
                type="button"
                onClick={() => {
                  onResumeAlert();
                  setOpen(false);
                }}
                className="text-xs font-semibold text-[#C8102E] hover:text-[#9F1239] transition-colors whitespace-nowrap"
              >
                Show pinned alert now
              </button>
            ) : (
              <span className="text-[11px] text-slate-500 tabular-nums">
                {overdueCount > 0
                  ? `${overdueCount} ${overdueCount === 1 ? 'area' : 'areas'} overdue`
                  : 'Checked automatically every 15m'}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                onPreviewAlert();
                setOpen(false);
              }}
              className="text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors whitespace-nowrap"
            >
              Test Alert
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface WeakAreaPersistentToastProps {
  overdueAreas: WeakAreaStatus[];
  isPreview: boolean;
  desktopPermission: DesktopPermissionState;
  onPracticeArea: (area: SyllabusArea) => void;
  onSnoozeHours: (hours: number) => void;
  onDismissToday: () => void;
  onClosePreview: () => void;
  onEnableDesktop: () => void;
}

export function WeakAreaPersistentToast({
  overdueAreas,
  isPreview,
  desktopPermission,
  onPracticeArea,
  onSnoozeHours,
  onDismissToday,
  onClosePreview,
  onEnableDesktop,
}: WeakAreaPersistentToastProps) {
  if (overdueAreas.length === 0) return null;

  const primary = overdueAreas[0];
  const secondary = overdueAreas.slice(1, 3);
  const moreCount = Math.max(0, overdueAreas.length - 3);

  return (
    <aside
      role="alert"
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[400px] z-40 bg-white border border-amber-300 rounded-xl shadow-xl p-4 space-y-3 animate-fade-in"
    >
      {/* Top row: Icon + Title + Dismiss */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
              <span>{isPreview ? 'Alert Preview' : 'Weak Area Overdue'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">&gt;48h unpracticed</span>
            </div>
            <h4 className="font-display font-bold text-sm text-slate-900 leading-snug mt-0.5">
              {overdueAreas.length === 1
                ? `Review Area ${primary.area} to protect your pass readiness`
                : `${overdueAreas.length} weak syllabus areas need review`}
            </h4>
          </div>
        </div>
        <button
          type="button"
          onClick={isPreview ? onClosePreview : onDismissToday}
          aria-label={isPreview ? 'Close alert preview' : 'Dismiss reminder for today'}
          title={isPreview ? 'Close preview' : 'Dismiss for today'}
          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Overdue Weak Area Details (unboxed clean metadata, tabular-nums) */}
      <div className="space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-slate-50 border border-slate-200/80">
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate">
              {primary.areaName}
            </div>
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 tabular-nums">
              <span className="font-mono font-semibold text-amber-800">
                {primary.accuracyPct !== null ? `${primary.accuracyPct}% accuracy` : 'Flagged weak'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatHoursAgo(primary.hoursSincePractice)}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isPreview) onClosePreview();
              onPracticeArea(primary.area);
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#C8102E] hover:bg-[#A60D25] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            Review Area {primary.area}
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {secondary.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-0.5 text-[11px] text-slate-600 tabular-nums">
            <span className="text-slate-500">Also overdue:</span>
            {secondary.map((item) => (
              <button
                key={item.area}
                type="button"
                onClick={() => {
                  if (isPreview) onClosePreview();
                  onPracticeArea(item.area);
                }}
                className="font-semibold text-slate-800 hover:text-[#C8102E] underline underline-offset-2 transition-colors whitespace-nowrap"
              >
                Area {item.area}
                {item.accuracyPct !== null ? ` (${item.accuracyPct}%)` : ''}
              </button>
            ))}
            {moreCount > 0 && (
              <span className="text-slate-500">+{moreCount} more</span>
            )}
          </div>
        )}
      </div>

      {/* Footer Actions: Snooze + Desktop Notification Opt-In */}
      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3">
          {!isPreview && (
            <>
              <button
                type="button"
                onClick={() => onSnoozeHours(4)}
                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap"
              >
                <Clock className="w-3 h-3" />
                Snooze 4h
              </button>
              <button
                type="button"
                onClick={onDismissToday}
                className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-slate-800 transition-colors whitespace-nowrap"
              >
                <BellOff className="w-3 h-3" />
                Dismiss today
              </button>
            </>
          )}
          {isPreview && (
            <button
              type="button"
              onClick={onClosePreview}
              className="font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Close preview
            </button>
          )}
        </div>

        {desktopPermission === 'default' && (
          <button
            type="button"
            onClick={onEnableDesktop}
            className="inline-flex items-center gap-1 font-semibold text-slate-800 hover:text-[#C8102E] transition-colors whitespace-nowrap"
          >
            <BellRing className="w-3 h-3 text-[#C8102E]" />
            Enable Desktop Alerts
          </button>
        )}
      </div>
    </aside>
  );
}
