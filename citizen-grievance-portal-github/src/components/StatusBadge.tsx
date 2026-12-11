import React from 'react';
import { ComplaintStatus } from '../types';
import { STATUS_CLAY_STYLES } from '../styles/clayTheme';

interface StatusBadgeProps {
  status: ComplaintStatus | 'Pending' | 'Rejected';
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const style = STATUS_CLAY_STYLES[status] || STATUS_CLAY_STYLES.Pending;
  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[10px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`clay-badge inline-flex items-center font-extrabold ${sizeClasses}`}
      style={{ backgroundColor: style.bg, color: style.text }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full mr-1.5"
        style={{ backgroundColor: style.dot }}
      />
      {status}
    </span>
  );
};
