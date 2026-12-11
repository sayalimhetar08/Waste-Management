import React from 'react';
import {
  Leaf,
  Recycle,
  Skull,
  Cpu,
  HeartPulse,
  HardHat,
  Layers,
  Trash2,
} from 'lucide-react';
import { WasteCategory } from '../../types';
import { WASTE_CATEGORY_CLAY_STYLES } from '../../styles/clayTheme';

interface ClayWasteIconBlobProps {
  category: WasteCategory;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const ClayWasteIconBlob: React.FC<ClayWasteIconBlobProps> = ({
  category,
  size = 'md',
  className = '',
}) => {
  const style =
    WASTE_CATEGORY_CLAY_STYLES[category] ||
    WASTE_CATEGORY_CLAY_STYLES['Mixed / Unsegregated'];

  const sizeClass =
    size === 'sm'
      ? 'w-9 h-9 rounded-[12px]'
      : size === 'lg'
      ? 'w-12 h-12 rounded-[16px]'
      : 'w-[44px] h-[44px] rounded-[14px]';

  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  const renderIcon = () => {
    const props = { className: iconSize, style: { color: style.iconColor }, strokeWidth: 2.3 };
    switch (category) {
      case 'Wet / Biodegradable':
        return <Leaf {...props} />;
      case 'Dry / Recyclable':
        return <Recycle {...props} />;
      case 'Domestic Hazardous':
        return <Skull {...props} />;
      case 'E-waste':
        return <Cpu {...props} />;
      case 'Sanitary waste':
        return <HeartPulse {...props} />;
      case 'Construction & Demolition':
        return <HardHat {...props} />;
      case 'Overflowing bin':
        return <Trash2 {...props} />;
      case 'Mixed / Unsegregated':
      default:
        return <Layers {...props} />;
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
