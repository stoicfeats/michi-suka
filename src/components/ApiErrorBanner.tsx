import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ApiErrorBannerProps {
  error: string | null;
  onDismiss?: () => void;
}

export const ApiErrorBanner: React.FC<ApiErrorBannerProps> = ({ error, onDismiss }) => {
  if (!error) return null;

  return (
    <div
      role="alert"
      className="flex items-start justify-between gap-3 rounded-lg border border-[#D93829]/35 bg-[#D93829]/8 px-4 py-3 text-xs text-[#9E2419] dark:border-[#D93829]/45 dark:bg-[#D93829]/15 dark:text-[#F4A29A]"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#D93829]" aria-hidden="true" />
        <p className="leading-relaxed">{error}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium underline underline-offset-2 shrink-0 hover:opacity-80"
        >
          Dismiss
        </button>
      )}
    </div>
  );
};

export const ZenLoadingSkeleton: React.FC<{ label?: string; lines?: number }> = ({
  label = 'Consulting MICHI Sensei...',
  lines = 4,
}) => (
  <div className="rounded-xl border border-[#E5E0D8] dark:border-[#2A2A30] bg-white dark:bg-[#19191D] p-5 space-y-3">
    <div className="flex items-center gap-2.5 text-xs font-medium text-[#6B6A66] dark:text-[#9A9891]">
      <span className="inline-block h-2 w-2 rounded-xs bg-[#D93829] animate-pulse" />
      <span>{label}</span>
    </div>
    <div className="space-y-2.5">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-3 rounded bg-[#EFECE5] dark:bg-[#25252B] animate-pulse"
          style={{ width: `${idx === lines - 1 ? 62 : 95 - idx * 6}%` }}
        />
      ))}
    </div>
  </div>
);
