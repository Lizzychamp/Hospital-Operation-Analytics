export type DashboardTab = 'insights' | 'admissions' | 'staffing' | 'forecasting';

export type ForecastMetric = 'demand' | 'occupancy' | 'staffing';

export interface DepartmentTarget {
  department: string;
  totalBeds: number;
  doctorsPerShiftTarget: number;
  nursesPerShiftTarget: number;
  supportStaffPerShiftTarget: number;
  totalRosteredStaff: number;
}

export interface StaffMember {
  staffId: string;
  staffName: string;
  gender: string;
  role: 'Doctor' | 'Nurse' | 'Support Staff' | string;
  department: string;
  employmentType: 'Full-Time' | 'Part-Time' | 'Locum' | string;
  yearsExperience: number;
}

export interface DailyOperation {
  date: string; // YYYY-MM-DD normalized
  dayOfWeek: string;
  isWeekend: boolean;
  department: string;
  patientsAdmitted: number;
  patientsDischarged: number;
  patientsHandledTotal: number;
  doctorsOnDuty: number;
  nursesOnDuty: number;
  supportStaffOnDuty: number;
  bedsAvailable: number;
  bedsOccupied: number;
  bedOccupancyRate: number; // 0-100
  patientToStaffRatio: number;
  avgWaitTimeMinutes: number;
  overtimeHoursLogged: number;
  operationalEfficiencyScore: number; // 0-100
}

export interface PatientEncounter {
  patientId: string;
  patientName: string;
  age: number;
  gender: string;
  department: string;
  attendingPhysician: string;
  arrivalDate: string; // YYYY-MM-DD
  arrivalTime: string; // HH:MM
  arrivalHour: number; // 0-23
  dayOfWeek: string;
  timeSeenByClinician: string;
  waitTimeMinutes: number;
  serviceDurationMinutes: number;
  dischargeDate: string;
  lengthOfStayDays: number;
  diagnosisCategory: string;
  insuranceType: string;
  treatmentCostNGN: number;
  readmittedWithin30Days: boolean;
  patientSatisfactionScore: number;
  dischargeStatus: string;
}

export interface DataQualityNote {
  id: string;
  severity: 'info' | 'warning' | 'alert';
  title: string;
  detail: string;
  dataset: 'daily' | 'admissions' | 'staff' | 'targets';
}

export interface HospitalDatasetBundle {
  sourceLabel: string;
  targets: DepartmentTarget[];
  staff: StaffMember[];
  dailyOps: DailyOperation[];
  encounters: PatientEncounter[];
  qualityNotes: DataQualityNote[];
  skippedRowsCount: number;
}

export interface GlobalFilters {
  department: string; // 'All' or department name
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface ForecastPoint {
  date: string;
  label: string;
  actual: number | null;
  forecast: number | null;
  lowerBound: number | null;
  upperBound: number | null;
  baselineTarget?: number | null;
  isSpike?: boolean;
}

export interface ForecastSummary {
  metric: ForecastMetric;
  horizonDays: number;
  department: string;
  modelName: string;
  points: ForecastPoint[];
  avgHistorical: number;
  avgProjected: number;
  peakProjected: number;
  peakProjectedDate: string;
  trendSlopePerWeek: number;
  estimatedSpikeDays: number;
  staffingShortfallDays: number;
  recommendedExtraStaffPerDay: number;
}

export interface ChatAction {
  type: 'none' | 'forecast' | 'navigate' | 'filter';
  tab?: DashboardTab;
  department?: string;
  forecastDays?: number;
  forecastMetric?: ForecastMetric;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  actionApplied?: string;
  timestamp: string;
}

export type DatasetTableType = 'daily' | 'admissions' | 'staff' | 'targets';

export interface ColumnFieldSpec {
  key: string;
  label: string;
  required: boolean;
  aliases: string[];
}

export interface PendingUpload {
  fileName: string;
  tableType: DatasetTableType;
  headers: string[];
  rawRows: Record<string, unknown>[];
  mapping: Record<string, string>;
}
