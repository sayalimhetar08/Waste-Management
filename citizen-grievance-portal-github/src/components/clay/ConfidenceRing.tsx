import React from 'react';

interface ConfidenceRingProps {
  confidence: number;
  size?: number;
}

export const ConfidenceRing: React.FC<ConfidenceRingProps> = ({
  confidence,
  size = 44,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(confidence)));
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const ringColor =
    clamped >= 75 ? '#16A34A' : clamped >= 60 ? '#0369A1' : '#D97706';

  return (
    <div
      className="relative flex items-center justify-center flex-shrink-0 rounded-full bg-[#EAF6FF] shadow-clay-pressed"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#BAE6FD"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <span className="absolute text-[10px] font-extrabold text-[#173B57]">
        {clamped}%
      </span>
    </div>
  );
};
