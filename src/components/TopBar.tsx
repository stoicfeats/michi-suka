import React, { useRef, useState } from 'react';
import {
  Check,
  Download,
  Flame,
  Menu,
  Moon,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    state,
    activeRoadmap,
    stats,
    rank,
    streak,
    toggleTheme,
    exportProgressJson,
    importProgressJson,
  } = useApp();

  const [backupOpen, setBackupOpen] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadBackup = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `michi-dojo-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyBackup = () => {
    navigator.clipboard?.writeText(exportProgressJson()).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = importProgressJson(String(reader.result ?? ''));
      if (result.ok === true) {
        setImportFeedback({
          type: 'success',
          message: 'Progress backup restored cleanly.',
        });
      } else {
        setImportFeedback({
          type: 'error',
          message: result.error,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-[#E5E0D8] dark:border-[#2A2A30] bg-[#F7F4EF]/95 dark:bg-[#111113]/95 backdrop-blur-sm">
        <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Mobile trigger + Active Curriculum context */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] text-[#1A1A1D] dark:text-[#F3F1EC]"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1A1A1D] dark:text-[#F3F1EC]">
                {activeRoadmap.title}
              </p>
              <p className="hidden sm:block truncate text-xs text-[#6B6A66] dark:text-[#9A9891]">
                {stats.done} of {stats.total} skills mastered · Rank: {rank.title}{' '}
                <span className="font-jp">{rank.kanji}</span>
              </p>
            </div>
          </div>

          {/* Center-Right: Compact Mastery HUD metrics */}
          <div className="flex items-center gap-3 sm:gap-5 shrink-0">
            {/* Completion Progress */}
            <div className="hidden md:flex items-center gap-2.5 text-xs">
              <div className="w-24 h-1.5 rounded-full bg-[#E5E0D8] dark:bg-[#2A2A30] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3E6B48] transition-all duration-300"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
              <span
                className="font-mono-tabular font-semibold text-[#1A1A1D] dark:text-[#F3F1EC] whitespace-nowrap"
                data-testid="hud-completion-percent"
              >
                {stats.percent}%
              </span>
            </div>

            {/* Streak */}
            <div
              className="flex items-center gap-1.5 text-xs text-[#1A1A1D] dark:text-[#F3F1EC] whitespace-nowrap"
              title="Current daily study streak"
            >
              <Flame className="h-3.5 w-3.5 text-[#D93829]" aria-hidden="true" />
              <span className="font-mono-tabular font-semibold">{streak}d</span>
            </div>

            {/* Rank on medium+ */}
            <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#6B6A66] dark:text-[#9A9891] whitespace-nowrap border-l border-[#E5E0D8] dark:border-[#2A2A30] pl-4">
              <span className="font-jp text-[#D93829] font-bold">{rank.kanji}</span>
              <span className="font-medium text-[#1A1A1D] dark:text-[#F3F1EC]">{rank.title}</span>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 transition-colors shrink-0"
              aria-label={
                state.theme === 'light'
                  ? 'Switch to Sumi Dark mode'
                  : 'Switch to Washi Light mode'
              }
              title={
                state.theme === 'light'
                  ? 'Switch to Sumi Dark mode'
                  : 'Switch to Washi Light mode'
              }
            >
              {state.theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            {/* Export / Import JSON Backup */}
            <button
              type="button"
              onClick={() => {
                setImportFeedback(null);
                setBackupOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-2 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Backup JSON</span>
            </button>
          </div>
        </div>
      </header>

      {/* Export / Import Progress JSON Modal */}
      {backupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="backup-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
        >
          <div className="w-full max-w-md rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="backup-dialog-title"
                  className="text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]"
                >
                  Export & Import Progress
                </h2>
                <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
                  All mastery stamps, study heatmap logs, notes, courses, and custom roadmaps are stored locally in your browser.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBackupOpen(false)}
                className="rounded-md p-1 text-[#6B6A66] hover:text-[#1A1A1D] dark:text-[#9A9891] dark:hover:text-white"
                aria-label="Close backup dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D93829] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#BF2F22] transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyBackup}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E0D8] dark:border-[#2A2A30] px-3.5 py-2.5 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829]/50 transition-colors whitespace-nowrap"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#3E6B48]" /> : null}
                  <span>{copied ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>

              <div className="border-t border-[#E5E0D8] dark:border-[#2A2A30] pt-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-dashed border-[#C9C3B8] dark:border-[#3A3A44] px-4 py-3 text-xs font-medium text-[#1A1A1D] dark:text-[#F3F1EC] hover:border-[#D93829] hover:text-[#D93829] transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Import Progress JSON File</span>
                </button>
              </div>

              {importFeedback && (
                <p
                  className={`rounded-lg px-3 py-2 text-xs ${
                    importFeedback.type === 'success'
                      ? 'bg-[#3E6B48]/10 text-[#3E6B48] dark:text-[#7BB888]'
                      : 'bg-[#D93829]/10 text-[#D93829]'
                  }`}
                >
                  {importFeedback.message}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
