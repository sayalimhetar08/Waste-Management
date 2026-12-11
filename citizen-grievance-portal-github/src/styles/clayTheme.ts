import { IssueType, ComplaintStatus, WasteCategory } from '../types';

export const CLAY_COLORS = {
  bg: '#EAF6FF',
  card: '#FFFFFF',
  primary: '#38BDF8',
  primaryDark: '#0369A1',
  text: '#173B57',
  muted: '#4F7592',
} as const;

export const CATEGORY_CLAY_STYLES: Record<
  IssueType | 'other',
  { blobBg: string; iconColor: string; label: string }
> = {
  garbage_overflow: {
    blobBg: '#FDE68A',
    iconColor: '#D97706',
    label: 'Garbage Overflow',
  },
  pothole: {
    blobBg: '#C7D2FE',
    iconColor: '#4F46E5',
    label: 'Pothole',
  },
  water_leakage: {
    blobBg: '#BAE6FD',
    iconColor: '#0284C7',
    label: 'Water Leakage',
  },
  manhole: {
    blobBg: '#FECACA',
    iconColor: '#DC2626',
    label: 'Open Manhole',
  },
  other: {
    blobBg: '#DDD6FE',
    iconColor: '#7C3AED',
    label: 'Other Issue',
  },
};

export const STATUS_CLAY_STYLES: Record<
  ComplaintStatus | 'Pending' | 'Rejected',
  { bg: string; text: string; dot: string; pinColor: string }
> = {
  Submitted: {
    bg: '#FCD34D',
    text: '#78350F',
    dot: '#B45309',
    pinColor: '#F59E0B',
  },
  Assigned: {
    bg: '#FCD34D',
    text: '#78350F',
    dot: '#B45309',
    pinColor: '#F59E0B',
  },
  Pending: {
    bg: '#FCD34D',
    text: '#78350F',
    dot: '#B45309',
    pinColor: '#F59E0B',
  },
  'In Progress': {
    bg: '#7DD3FC',
    text: '#0C4A6E',
    dot: '#0369A1',
    pinColor: '#0284C7',
  },
  Resolved: {
    bg: '#86EFAC',
    text: '#14532D',
    dot: '#15803D',
    pinColor: '#16A34A',
  },
  Rejected: {
    bg: '#FCA5A5',
    text: '#7F1D1D',
    dot: '#B91C1C',
    pinColor: '#DC2626',
  },
};

export type SeverityLevel = 'low' | 'medium' | 'high';

export const SEVERITY_CLAY_STYLES: Record<
  SeverityLevel,
  { bg: string; text: string; label: string }
> = {
  low: {
    bg: '#86EFAC',
    text: '#14532D',
    label: 'Low Severity',
  },
  medium: {
    bg: '#FCD34D',
    text: '#78350F',
    label: 'Medium Severity',
  },
  high: {
    bg: '#FCA5A5',
    text: '#7F1D1D',
    label: 'High Severity',
  },
};

export const WASTE_CATEGORY_CLAY_STYLES: Record<
  WasteCategory,
  { blobBg: string; iconColor: string; shortLabel: string }
> = {
  'Wet / Biodegradable': { blobBg: '#DCFCE7', iconColor: '#15803D', shortLabel: 'Wet Waste' },
  'Dry / Recyclable': { blobBg: '#BAE6FD', iconColor: '#0284C7', shortLabel: 'Dry / Recycle' },
  'Domestic Hazardous': { blobBg: '#FECACA', iconColor: '#DC2626', shortLabel: 'Hazardous' },
  'E-waste': { blobBg: '#DDD6FE', iconColor: '#7C3AED', shortLabel: 'E-waste' },
  'Sanitary waste': { blobBg: '#FBCFE8', iconColor: '#BE185D', shortLabel: 'Sanitary' },
  'Construction & Demolition': { blobBg: '#C7D2FE', iconColor: '#4F46E5', shortLabel: 'C&D Debris' },
  'Mixed / Unsegregated': { blobBg: '#FDE68A', iconColor: '#D97706', shortLabel: 'Mixed Waste' },
  'Overflowing bin': { blobBg: '#FED7AA', iconColor: '#C2410C', shortLabel: 'Overflow Bin' },
};

export function getDefaultSeverityForIssue(type: IssueType): SeverityLevel {
  switch (type) {
    case 'manhole':
      return 'high';
    case 'water_leakage':
    case 'pothole':
      return 'medium';
    case 'garbage_overflow':
    default:
      return 'medium';
  }
}
