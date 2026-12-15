import React from 'react';

interface HankoStampProps {
  kanji: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'filled' | 'outline';
  animated?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 22, font: 11, stroke: 1.5, rx: 3 },
  sm: { box: 28, font: 14, stroke: 1.75, rx: 4 },
  md: { box: 36, font: 18, stroke: 2, rx: 5 },
  lg: { box: 64, font: 30, stroke: 2.5, rx: 7 },
};

export const HankoStamp: React.FC<HankoStampProps> = ({
  kanji,
  size = 'sm',
  variant = 'outline',
  animated = false,
  className = '',
}) => {
  const dim = SIZE_MAP[size];
  const isFilled = variant === 'filled';

  return (
    <svg
      width={dim.box}
      height={dim.box}
      viewBox={`0 0 ${dim.box} ${dim.box}`}
      aria-hidden="true"
      className={`shrink-0 select-none ${animated ? 'animate-hanko' : ''} ${className}`}
    >
      <rect
        x={1.5}
        y={1.5}
        width={dim.box - 3}
        height={dim.box - 3}
        rx={dim.rx}
        fill={isFilled ? '#D93829' : 'transparent'}
        stroke="#D93829"
        strokeWidth={dim.stroke}
      />
      {size === 'lg' && (
        <rect
          x={5}
          y={5}
          width={dim.box - 10}
          height={dim.box - 10}
          rx={dim.rx - 2}
          fill="none"
          stroke={isFilled ? '#F7F4EF' : '#D93829'}
          strokeWidth={1}
          strokeOpacity={0.55}
        />
      )}
      <text
        x="50%"
        y="53%"
        dominantBaseline="middle"
        textAnchor="middle"
        fill={isFilled ? '#FFFFFF' : '#D93829'}
        fontSize={dim.font}
        fontWeight="700"
        style={{ fontFamily: '"Noto Serif JP", Georgia, serif' }}
      >
        {kanji}
      </text>
    </svg>
  );
};

export const ZenDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-3 ${className}`} aria-hidden="true">
    <span className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#2A2A30]" />
    <svg width="10" height="10" viewBox="0 0 10 10" className="text-[#D93829]/70">
      <rect
        x="5"
        y="0.7"
        width="6"
        height="6"
        transform="rotate(45 5 0.7)"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
    <span className="h-px flex-1 bg-[#E5E0D8] dark:bg-[#2A2A30]" />
  </div>
);
