import React from 'react';
import { SeverityLevel, SEVERITY_CLAY_STYLES } from '../../styles/clayTheme';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  size?: 'sm' | 'md';
}

export const SeverityBadge: React.FC<SeverityBadgeProps> = ({ severity, size = 'sm' }) => {
  const style = SEVERITY_CLAY_STYLES[severity];
  const sizeClass = size === 'sm' ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`clay-badge inline-flex items-center gap-1.5 font-extrabold ${sizeClass}`}
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: style.text }}
      />
      <span>{style.label}</span>
    </span>
  );
};
