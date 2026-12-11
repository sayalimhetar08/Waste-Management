export type IssueType = 'garbage_overflow' | 'pothole' | 'water_leakage' | 'manhole';

export const SWM_WASTE_CATEGORIES = [
  'Wet / Biodegradable',
  'Dry / Recyclable',
  'Domestic Hazardous',
  'E-waste',
  'Sanitary waste',
  'Construction & Demolition',
  'Mixed / Unsegregated',
  'Overflowing bin',
] as const;

export type WasteCategory = (typeof SWM_WASTE_CATEGORIES)[number];

export type EstimatedVolume =
  | 'small (bag)'
  | 'medium (pile)'
  | 'large (dump / overflowing bin)';

export type SeverityLevel = 'low' | 'medium' | 'high';
export type PriorityLevel = 'high' | 'medium' | 'low';

export type DepartmentType =
  | 'Solid Waste Management Dept'
  | 'Sanitation'
  | 'Roads'
  | 'Water Supply'
  | 'Drainage';

export type ComplaintStatus = 'Submitted' | 'Assigned' | 'In Progress' | 'Resolved';

export type LocationSource = 'gps' | 'photo' | 'manual';

export interface TimelineEvent {
  status: ComplaintStatus;
  timestamp: number;
  note: string;
  updatedBy: string;
}

export interface Complaint {
  id: string; // e.g. CMP-0001
  userId: string;
  citizenName?: string;
  citizenPhone?: string;
  type: IssueType;
  department: DepartmentType;
  description: string;
  photoUrl: string;
  afterPhotoUrl?: string;
  lat: number;
  lng: number;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number | null;
  locationSource?: LocationSource;
  capturedAt?: number;
  address: string;
  status: ComplaintStatus;
  createdAt: number;
  updatedAt: number;
  history: TimelineEvent[];
  confidence?: number;
  // Part C: AI Waste Identification fields (India SWM Rules 2016)
  wasteCategory?: WasteCategory | string;
  secondaryCategories?: string[];
  aiConfidence?: number; // 0 to 1
  severity?: SeverityLevel;
  estimatedVolume?: EstimatedVolume | string;
  itemsDetected?: string[];
  aiDescription?: string;
  userCorrectedCategory?: boolean;
  priority?: PriorityLevel;
}

export interface IssueCategoryMeta {
  type: IssueType;
  label: string;
  department: DepartmentType;
  icon: string;
  description: string;
  color: string;
}

export const ISSUE_CATEGORIES: Record<IssueType, IssueCategoryMeta> = {
  garbage_overflow: {
    type: 'garbage_overflow',
    label: 'Garbage Overflow',
    department: 'Solid Waste Management Dept',
    icon: 'Trash2',
    description: 'Piles of waste, uncollected garbage bins, street debris',
    color: '#D97706'
  },
  pothole: {
    type: 'pothole',
    label: 'Pothole',
    department: 'Roads',
    icon: 'AlertTriangle',
    description: 'Road craters, broken pavement, asphalt damage',
    color: '#4F46E5'
  },
  water_leakage: {
    type: 'water_leakage',
    label: 'Water Leakage',
    department: 'Water Supply',
    icon: 'Droplets',
    description: 'Broken water mains, leaking pipeline, pipe burst',
    color: '#0284C7'
  },
  manhole: {
    type: 'manhole',
    label: 'Open Manhole',
    department: 'Drainage',
    icon: 'ShieldAlert',
    description: 'Missing drain cover, broken sewer grate, hazardous pit',
    color: '#DC2626'
  }
};

export const DEPARTMENT_ROUTING: Record<IssueType, DepartmentType> = {
  garbage_overflow: 'Solid Waste Management Dept',
  pothole: 'Roads',
  water_leakage: 'Water Supply',
  manhole: 'Drainage'
};

export function computePriority(
  severity: SeverityLevel,
  wasteCategory?: string
): PriorityLevel {
  if (
    severity === 'high' ||
    wasteCategory === 'Domestic Hazardous' ||
    wasteCategory === 'E-waste'
  ) {
    return 'high';
  }
  if (severity === 'medium') {
    return 'medium';
  }
  return 'low';
}
