import React from 'react';
import { Trash2, AlertTriangle, Droplets, ShieldAlert, HelpCircle } from 'lucide-react';
import { IssueType } from '../../types';
import { CATEGORY_CLAY_STYLES } from '../../styles/clayTheme';

interface ClayIconBlobProps {
  type: IssueType | 'other';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ClayIconBlob: React.FC<ClayIconBlobProps> = ({
  type,
  size = 'md',
  className = '',
}) => {
  const style = CATEGORY_CLAY_STYLES[type] || CATEGORY_CLAY_STYLES.other;

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-[12px]'
      : size === 'lg'
      ? 'w-12 h-12 rounded-[16px]'
      : 'w-[44px] h-[44px] rounded-[14px]';

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const renderIcon = () => {
    const props = { className: iconSize, style: { color: style.iconColor }, strokeWidth: 2.3 };
    switch (type) {
      case 'garbage_overflow':
        return <Trash2 {...props} />;
      case 'pothole':
        return <AlertTriangle {...props} />;
      case 'water_leakage':
        return <Droplets {...props} />;
      case 'manhole':
        return <ShieldAlert {...props} />;
      default:
        return <HelpCircle {...props} />;
    }
  };

  return (
    <div
      className={`clay-icon-blob ${sizeClass} ${className}`}
      style={{ backgroundColor: style.blobBg }}
    >
      {renderIcon()}
    </div>
  );
};
