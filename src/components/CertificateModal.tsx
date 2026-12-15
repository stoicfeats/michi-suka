import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HankoStamp, ZenDivider } from './HankoStamp';

export const CertificateModal: React.FC = () => {
  const {
    state,
    activeRoadmap,
    stats,
    rank,
    streak,
    certificateOpen,
    setCertificateOpen,
    setLearnerName,
  } = useApp();

  const [previewMode, setPreviewMode] = useState(stats.percent < 100);

  if (!certificateOpen) return null;

  const isUnlocked = stats.percent >= 100;
  const showCertificate = isUnlocked || previewMode;
  const issueDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="certificate-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px] overflow-y-auto"
    >
      <div className="relative w-full max-w-3xl rounded-2xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-[#FAF8F4] dark:bg-[#16161A] p-5 sm:p-7 shadow-2xl my-auto">
        {/* Top Utility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E0D8] dark:border-[#2A2A30]">
          <div className="flex items-center gap-2.5">
            <HankoStamp kanji="免" size="xs" variant="filled" />
            <h2
              id="certificate-modal-title"
              className="text-sm font-bold text-[#1A1A1D] dark:text-[#F3F1EC]"
            >
              Menkyo Kaiden — Certificate of Mastery
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {!isUnlocked && (
              <label className="inline-flex items-center gap-2 text-xs text-[#6B6A66] dark:text-[#9A9891] cursor-pointer">
                <input
                  type="checkbox"
                  checked={previewMode}
                  onChange={(e) => setPreviewMode(e.target.checked)}
                  className="accent-[#D93829]"
                />
                <span>Preview Mode</span>
              </label>
            )}

            {showCertificate && (
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#D93829] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#BF2F22] transition-colors whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print / Save PDF</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCertificateOpen(false)}
              className="rounded-md p-1 text-[#6B6A66] hover:text-[#1A1A1D] dark:text-[#9A9891] dark:hover:text-white"
              aria-label="Close certificate modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Editable Learner Name */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="flex items-center gap-2.5 text-xs text-[#6B6A66] dark:text-[#9A9891]">
            <span className="whitespace-nowrap font-medium">Recipient Name:</span>
            <input
              type="text"
              value={state.learnerName}
              onChange={(e) => setLearnerName(e.target.value)}
              className="rounded-md border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] px-3 py-1.5 text-xs font-semibold text-[#1A1A1D] dark:text-[#F3F1EC] focus:border-[#D93829] focus:outline-none"
            />
          </label>
          <p className="text-xs text-[#6B6A66] dark:text-[#9A9891]">
            {isUnlocked
              ? '100% Completed — Official Seal Active'
              : `Current Progress: ${stats.percent}% (${stats.done}/${stats.total} skills)`}
          </p>
        </div>

        {/* Certificate Canvas */}
        {!showCertificate ? (
          <div className="mt-6 rounded-xl border border-dashed border-[#D8D2C6] dark:border-[#2F2F37] bg-white dark:bg-[#19191D] p-10 text-center">
            <HankoStamp kanji="道" size="md" variant="outline" className="mx-auto" />
            <h3 className="mt-3 text-base font-bold text-[#1A1A1D] dark:text-[#F3F1EC]">
              Complete 100% of {activeRoadmap.title} to Earn Your Seal
            </h3>
            <p className="mt-1 text-xs text-[#6B6A66] dark:text-[#9A9891]">
              You have mastered {stats.done} of {stats.total} skills ({stats.percent}%). Enable Preview Mode above to inspect your certificate right now.
            </p>
          </div>
        ) : (
          <div
            id="menkyo-certificate-printable"
            className="mt-5 rounded-xl border-2 border-[#1A1A1D] bg-[#F7F4EF] p-3 text-[#1A1A1D]"
          >
            <div className="rounded-lg border border-[#C8BFA9] px-6 py-8 sm:px-12 sm:py-10 text-center relative">
              {/* Corner Geometric Brackets */}
              <div className="flex items-center justify-center gap-3 text-xs tracking-[0.22em] text-[#6B6A66]">
                <span className="font-jp text-sm text-[#D93829] font-bold">免許皆伝</span>
                <span>·</span>
                <span>MICHI AI ENGINEER DOJO</span>
              </div>

              <h3 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1A1D]">
                Certificate of Complete Mastery
              </h3>

              <ZenDivider className="my-5 max-w-xs mx-auto" />

              <p className="text-xs text-[#6B6A66]">This certifies that</p>
              <p className="mt-2 text-2xl sm:text-3xl font-bold font-jp text-[#1A1A1D]">
                {state.learnerName.trim() || 'AI Engineer Apprentice'}
              </p>

              <p className="mt-4 mx-auto max-w-lg text-xs sm:text-sm leading-relaxed text-[#454440]">
                has demonstrated disciplined mastery across the{' '}
                <strong className="text-[#1A1A1D]">{activeRoadmap.title}</strong> curriculum,
                completing structured engineering studies, production architectures, and verification assessments.
              </p>

              {/* Stats Strip */}
              <div className="mt-7 grid grid-cols-3 gap-4 border-y border-[#DFD8CA] py-4 max-w-lg mx-auto">
                <div>
                  <p className="text-[11px] text-[#6B6A66]">Skills Mastered</p>
                  <p className="mt-0.5 text-base font-bold font-mono-tabular text-[#1A1A1D]">
                    {isUnlocked ? `${stats.total}/${stats.total}` : `${stats.done}/${stats.total}`}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B6A66]">Quizzes Passed</p>
                  <p className="mt-0.5 text-base font-bold font-mono-tabular text-[#1A1A1D]">
                    {state.quizzesPassed}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#6B6A66]">Dojo Rank</p>
                  <p className="mt-0.5 text-base font-bold text-[#1A1A1D]">
                    {isUnlocked ? 'Tatsujin 達人' : `${rank.title} ${rank.kanji}`}
                  </p>
                </div>
              </div>

              {/* Footer Signatures + Red Hanko Seal */}
              <div className="mt-7 flex items-end justify-between gap-4 max-w-lg mx-auto text-left">
                <div>
                  <p className="text-[11px] text-[#6B6A66]">Issued On</p>
                  <p className="text-xs font-mono-tabular font-semibold text-[#1A1A1D]">
                    {issueDate}
                  </p>
                  <p className="mt-1 text-[11px] text-[#6B6A66]">
                    Streak: <span className="font-mono-tabular">{streak}d</span>
                    {!isUnlocked && ' · Preview Edition'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-xs font-semibold text-[#1A1A1D]">MICHI Sensei</p>
                    <p className="text-[11px] text-[#6B6A66]">Kyoto Editorial Curriculum</p>
                  </div>
                  <HankoStamp kanji="達" size="lg" variant="outline" className="-rotate-6" />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
