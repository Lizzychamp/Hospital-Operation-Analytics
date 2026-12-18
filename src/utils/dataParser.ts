import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {
  ColumnFieldSpec,
  DailyOperation,
  DatasetTableType,
  DepartmentTarget,
  PatientEncounter,
  PendingUpload,
  StaffMember,
} from '../types/hospital';

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const TABLE_FIELD_SPECS: Record<DatasetTableType, ColumnFieldSpec[]> = {
  daily: [
    { key: 'date', label: 'Date', required: true, aliases: ['date', 'shiftdate', 'day', 'operationdate'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit', 'ward', 'service'] },
    { key: 'patientsAdmitted', label: 'Patients Admitted', required: false, aliases: ['patientsadmitted', 'admissions', 'admitted', 'newadmissions'] },
    { key: 'patientsDischarged', label: 'Patients Discharged', required: false, aliases: ['patientsdischarged', 'discharges', 'discharged'] },
    { key: 'patientsHandledTotal', label: 'Total Patients Handled', required: false, aliases: ['patientshandled_total', 'patientshandled', 'patientcount', 'totalpatients', 'volume', 'demand'] },
    { key: 'doctorsOnDuty', label: 'Doctors On Duty', required: false, aliases: ['doctorsonduty', 'doctors', 'physiciansonduty'] },
    { key: 'nursesOnDuty', label: 'Nurses On Duty', required: false, aliases: ['nursesonduty', 'nurses', 'rnonduty'] },
    { key: 'supportStaffOnDuty', label: 'Support Staff On Duty', required: false, aliases: ['supportstaffonduty', 'supportstaff', 'support'] },
    { key: 'bedsAvailable', label: 'Beds Available', required: false, aliases: ['bedsavailable', 'totalbeds', 'bedcapacity', 'beds'] },
    { key: 'bedsOccupied', label: 'Beds Occupied', required: false, aliases: ['bedsoccupied', 'occupiedbeds', 'inpatients'] },
    { key: 'bedOccupancyRate', label: 'Bed Occupancy %', required: false, aliases: ['bedoccupancyrate_%', 'bedoccupancyrate', 'occupancyrate', 'occupancy', 'bedoccupancy'] },
    { key: 'patientToStaffRatio', label: 'Patient-to-Staff Ratio', required: false, aliases: ['patienttostaffratio', 'staffratio', 'ratio'] },
    { key: 'avgWaitTimeMinutes', label: 'Avg Wait Time (min)', required: false, aliases: ['avgwaittime_minutes', 'avgwaittime', 'waittime', 'waittimeminutes', 'waitingtime'] },
    { key: 'overtimeHoursLogged', label: 'Overtime Hours', required: false, aliases: ['overtimehours_logged', 'overtimehours', 'overtime', 'othours'] },
    { key: 'operationalEfficiencyScore', label: 'Efficiency Score', required: false, aliases: ['operationalefficiencyscore', 'efficiencyscore', 'efficiency'] },
  ],
  admissions: [
    { key: 'patientId', label: 'Patient ID', required: false, aliases: ['patientid', 'encounterid', 'id', 'mrn'] },
    { key: 'patientName', label: 'Patient Name', required: false, aliases: ['patientname', 'name'] },
    { key: 'age', label: 'Age', required: false, aliases: ['age', 'patientage'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit', 'ward'] },
    { key: 'attendingPhysician', label: 'Attending Physician', required: false, aliases: ['attendingphysician', 'doctor', 'physician', 'clinician'] },
    { key: 'arrivalDate', label: 'Arrival Date', required: true, aliases: ['arrivaldate', 'admissiondate', 'date', 'visitdate'] },
    { key: 'arrivalTime', label: 'Arrival Time', required: false, aliases: ['arrivaltime', 'admissiontime', 'time'] },
    { key: 'waitTimeMinutes', label: 'Wait Time (min)', required: false, aliases: ['waittime_minutes', 'waittime', 'waitingtime'] },
    { key: 'serviceDurationMinutes', label: 'Service Duration (min)', required: false, aliases: ['serviceduration_minutes', 'serviceduration', 'duration'] },
    { key: 'dischargeDate', label: 'Discharge Date', required: false, aliases: ['dischargedate', 'releasedate'] },
    { key: 'lengthOfStayDays', label: 'Length of Stay (days)', required: false, aliases: ['lengthofstay_days', 'lengthofstay', 'los'] },
    { key: 'diagnosisCategory', label: 'Diagnosis Category', required: false, aliases: ['diagnosiscategory', 'diagnosis', 'condition'] },
    { key: 'insuranceType', label: 'Insurance Type', required: false, aliases: ['insurancetype', 'insurance', 'payer'] },
    { key: 'treatmentCostNGN', label: 'Treatment Cost', required: false, aliases: ['treatmentcost_ngn', 'treatmentcost', 'cost', 'billingamount'] },
    { key: 'readmittedWithin30Days', label: '30-Day Readmission', required: false, aliases: ['readmittedwithin30days', 'readmitted', 'readmission'] },
    { key: 'patientSatisfactionScore', label: 'Satisfaction Score', required: false, aliases: ['patientsatisfactionscore', 'satisfaction', 'rating'] },
    { key: 'dischargeStatus', label: 'Discharge Status', required: false, aliases: ['dischargestatus', 'outcome', 'status'] },
  ],
  staff: [
    { key: 'staffId', label: 'Staff ID', required: false, aliases: ['staffid', 'employeeid', 'id'] },
    { key: 'staffName', label: 'Staff Name', required: true, aliases: ['staffname', 'name', 'employeename'] },
    { key: 'gender', label: 'Gender', required: false, aliases: ['gender', 'sex'] },
    { key: 'role', label: 'Role', required: true, aliases: ['role', 'position', 'title', 'jobrole'] },
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'employmentType', label: 'Employment Type', required: false, aliases: ['employmenttype', 'contracttype', 'status'] },
    { key: 'yearsExperience', label: 'Years Experience', required: false, aliases: ['yearsexperience', 'experience', 'tenure'] },
  ],
  targets: [
    { key: 'department', label: 'Department', required: true, aliases: ['department', 'dept', 'unit'] },
    { key: 'totalBeds', label: 'Total Beds', required: true, aliases: ['totalbeds', 'beds', 'bedcapacity'] },
    { key: 'doctorsPerShiftTarget', label: 'Doctors Target / Shift', required: false, aliases: ['doctorspershift_target', 'doctorstarget', 'targetdoctors'] },
    { key: 'nursesPerShiftTarget', label: 'Nurses Target / Shift', required: false, aliases: ['nursespershift_target', 'nursestarget', 'targetnurses'] },
    { key: 'supportStaffPerShiftTarget', label: 'Support Staff Target / Shift', required: false, aliases: ['supportstaffpershift_target', 'supporttarget'] },
    { key: 'totalRosteredStaff', label: 'Total Rostered Staff', required: false, aliases: ['totalrosteredstaff', 'rosteredstaff', 'headcount'] },
  ],
};

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9%_]/g, '');
}

export function detectTableType(headers: string[]): DatasetTableType {
  const norm = headers.map((h) => normalizeHeader(h));
  const has = (needle: string) => norm.some((h) => h.includes(needle));
  if (has('bedoccupancy') || has('doctorsonduty') || has('overtimehours') || has('patientshandled')) {
    return 'daily';
  }
  if (has('arrivaltime') || has('diagnosiscategory') || has('patientid') || has('treatmentcost')) {
    return 'admissions';
  }
  if (has('staffid') || has('employmenttype') || has('yearsexperience')) {
    return 'staff';
  }
  if (has('doctorspershift') || has('totalrosteredstaff') || has('totalbeds')) {
    return 'targets';
  }
  return 'daily';
}

export function autoMapColumns(headers: string[], tableType: DatasetTableType): Record<string, string> {
  const specs = TABLE_FIELD_SPECS[tableType];
  const mapping: Record<string, string> = {};
  const normalizedHeaders = headers.map((raw) => ({ raw, norm: normalizeHeader(raw) }));

  for (const spec of specs) {
    const exactMatch = normalizedHeaders.find((h) => spec.aliases.includes(h.norm));
    if (exactMatch) {
      mapping[spec.key] = exactMatch.raw;
      continue;
    }
    const partialMatch = normalizedHeaders.find((h) =>
      spec.aliases.some((alias) => h.norm.includes(alias) || alias.includes(h.norm))
    );
    if (partialMatch) {
      mapping[spec.key] = partialMatch.raw;
    }
  }
  return mapping;
}

export function normalizeDateString(raw: unknown): string | null {
  if (raw === null || raw === undefined || raw === '') return null;

  // Handle Excel serial dates
  if (typeof raw === 'number' && raw > 25000 && raw < 60000) {
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const dt = new Date(epoch.getTime() + raw * 86400000);
    return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
  }

  const str = String(raw).trim();
  if (!str) return null;

  // YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}-${isoMatch[3].padStart(2, '0')}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY (matches daily_operations.csv)
  const dmyMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (dmyMatch) {
    const p1 = Number(dmyMatch[1]);
    const p2 = Number(dmyMatch[2]);
    const year = dmyMatch[3];
    // Assume DD/MM/YYYY unless second segment > 12 (MM/DD/YYYY)
    const day = p2 > 12 ? p2 : p1;
    const month = p2 > 12 ? p1 : p2;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getUTCFullYear()}-${String(parsed.getUTCMonth() + 1).padStart(2, '0')}-${String(parsed.getUTCDate()).padStart(2, '0')}`;
  }
  return null;
}

function toNumber(raw: unknown, fallback = 0): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^0-9.-]/g, '');
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

function parseHour(timeStr: string): number {
  const m = timeStr.match(/(\d{1,2})/);
  if (!m) return 9;
  return Math.max(0, Math.min(23, Number(m[1])));
}

function dayOfWeekFromISO(iso: string): { dayOfWeek: string; isWeekend: boolean } {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dow = dt.getUTCDay();
  return { dayOfWeek: DAYS_OF_WEEK[dow], isWeekend: dow === 0 || dow === 6 };
}

export async function parseUploadedFile(file: File): Promise<PendingUpload> {
  const lower = file.name.toLowerCase();
  let rawRows: Record<string, unknown>[] = [];
  let headers: string[] = [];

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, { defval: '' });
    headers = rawRows.length > 0 ? Object.keys(rawRows[0]) : [];
  } else {
    const text = await file.text();
    const parsed = Papa.parse<Record<string, unknown>>(text, {
      header: true,
      skipEmptyLines: true,
      dynamicTyping: false,
    });
    rawRows = parsed.data;
    headers = parsed.meta.fields ?? (rawRows.length > 0 ? Object.keys(rawRows[0]) : []);
  }

  const tableType = detectTableType(headers);
  const mapping = autoMapColumns(headers, tableType);

  return {
    fileName: file.name,
    tableType,
    headers,
    rawRows,
    mapping,
  };
}

export function applyDailyOpsMapping(
  rawRows: Record<string, unknown>[],
  mapping: Record<string, string>
): { rows: DailyOperation[]; skipped: number } {
  const rows: DailyOperation[] = [];
  let skipped = 0;

  for (const row of rawRows) {
    const date = normalizeDateString(row[mapping.date]);
    const department = String(row[mapping.department] ?? '').trim();
    if (!date || !department) {
      skipped++;
      continue;
    }

    const { dayOfWeek, isWeekend } = dayOfWeekFromISO(date);
    const patientsAdmitted = toNumber(row[mapping.patientsAdmitted], 0);
    const patientsDischarged = toNumber(row[mapping.patientsDischarged], 0);
    const bedsAvailable = Math.max(1, toNumber(row[mapping.bedsAvailable], 18));
    const bedsOccupied = toNumber(row[mapping.bedsOccupied], 0);
    const patientsHandledTotal = toNumber(
      row[mapping.patientsHandledTotal],
      Math.max(bedsOccupied, patientsAdmitted)
    );
    const doctorsOnDuty = toNumber(row[mapping.doctorsOnDuty], 6);
    const nursesOnDuty = toNumber(row[mapping.nursesOnDuty], 14);
    const supportStaffOnDuty = toNumber(row[mapping.supportStaffOnDuty], 5);

    const rawOcc = mapping.bedOccupancyRate ? toNumber(row[mapping.bedOccupancyRate], -1) : -1;
    const bedOccupancyRate =
      rawOcc >= 0
        ? Math.min(100, Number(rawOcc.toFixed(1)))
        : Math.min(100, Number(((bedsOccupied / bedsAvailable) * 100).toFixed(1)));

    const clinicalStaff = Math.max(1, doctorsOnDuty + nursesOnDuty);
    const rawRatio = mapping.patientToStaffRatio ? toNumber(row[mapping.patientToStaffRatio], -1) : -1;
    const patientToStaffRatio =
      rawRatio >= 0
        ? Number(rawRatio.toFixed(2))
        : Number((patientsHandledTotal / clinicalStaff).toFixed(2));

    const avgWaitTimeMinutes = Math.max(0, toNumber(row[mapping.avgWaitTimeMinutes], 45));
    const overtimeHoursLogged = Math.max(0, toNumber(row[mapping.overtimeHoursLogged], 0));
    const operationalEfficiencyScore = Math.max(
      0,
      Math.min(100, toNumber(row[mapping.operationalEfficiencyScore], 70))
    );

    rows.push({
      date,
      dayOfWeek,
      isWeekend,
      department,
      patientsAdmitted,
      patientsDischarged,
      patientsHandledTotal,
      doctorsOnDuty,
      nursesOnDuty,
      supportStaffOnDuty,
      bedsAvailable,
      bedsOccupied,
      bedOccupancyRate,
      patientToStaffRatio,
      avgWaitTimeMinutes,
      overtimeHoursLogged,
      operationalEfficiencyScore,
    });
  }

  return { rows, skipped };
}

export function applyAdmissionsMapping(
  rawRows: Record<string, unknown>[],
  mapping: Record<string, string>
): { rows: PatientEncounter[]; skipped: number } {
  const rows: PatientEncounter[] = [];
  let skipped = 0;

  rawRows.forEach((row, idx) => {
    const arrivalDate = normalizeDateString(row[mapping.arrivalDate]);
    const department = String(row[mapping.department] ?? '').trim();
    if (!arrivalDate || !department) {
      skipped++;
      return;
    }

    const { dayOfWeek } = dayOfWeekFromISO(arrivalDate);
    const arrivalTimeRaw = String(row[mapping.arrivalTime] ?? '09:00').trim() || '09:00';
    const arrivalHour = parseHour(arrivalTimeRaw);
    const readmitRaw = String(row[mapping.readmittedWithin30Days] ?? '').toLowerCase();

    rows.push({
      patientId: String(row[mapping.patientId] ?? `PT-${idx + 1}`),
      patientName: String(row[mapping.patientName] ?? 'Unnamed Patient'),
      age: toNumber(row[mapping.age], 35),
      gender: String(row[mapping.gender] ?? 'Unspecified'),
      department,
      attendingPhysician: String(row[mapping.attendingPhysician] ?? 'Assigned Physician'),
      arrivalDate,
      arrivalTime: arrivalTimeRaw,
      arrivalHour,
      dayOfWeek,
      timeSeenByClinician: '',
      waitTimeMinutes: Math.max(0, toNumber(row[mapping.waitTimeMinutes], 35)),
      serviceDurationMinutes: Math.max(0, toNumber(row[mapping.serviceDurationMinutes], 45)),
      dischargeDate: normalizeDateString(row[mapping.dischargeDate]) ?? arrivalDate,
      lengthOfStayDays: Math.max(0, toNumber(row[mapping.lengthOfStayDays], 1)),
      diagnosisCategory: String(row[mapping.diagnosisCategory] ?? 'General Evaluation'),
      insuranceType: String(row[mapping.insuranceType] ?? 'Self-Pay'),
      treatmentCostNGN: Math.max(0, toNumber(row[mapping.treatmentCostNGN], 0)),
      readmittedWithin30Days: readmitRaw === 'yes' || readmitRaw === 'true' || readmitRaw === '1',
      patientSatisfactionScore: Math.max(1, Math.min(5, toNumber(row[mapping.patientSatisfactionScore], 3.8))),
      dischargeStatus: String(row[mapping.dischargeStatus] ?? 'Discharged - Recovered'),
    });
  });

  return { rows, skipped };
}

export function applyStaffMapping(
  rawRows: Record<string, unknown>[],
  mapping: Record<string, string>
): { rows: StaffMember[]; skipped: number } {
  const rows: StaffMember[] = [];
  let skipped = 0;

  rawRows.forEach((row, idx) => {
    const staffName = String(row[mapping.staffName] ?? '').trim();
    const department = String(row[mapping.department] ?? '').trim();
    const role = String(row[mapping.role] ?? '').trim();
    if (!staffName || !department || !role) {
      skipped++;
      return;
    }

    rows.push({
      staffId: String(row[mapping.staffId] ?? `ST-${1001 + idx}`),
      staffName,
      gender: String(row[mapping.gender] ?? 'Unspecified'),
      role,
      department,
      employmentType: String(row[mapping.employmentType] ?? 'Full-Time'),
      yearsExperience: Math.max(0, toNumber(row[mapping.yearsExperience], 5)),
    });
  });

  return { rows, skipped };
}

export function applyTargetsMapping(
  rawRows: Record<string, unknown>[],
  mapping: Record<string, string>
): { rows: DepartmentTarget[]; skipped: number } {
  const rows: DepartmentTarget[] = [];
  let skipped = 0;

  for (const row of rawRows) {
    const department = String(row[mapping.department] ?? '').trim();
    const totalBeds = toNumber(row[mapping.totalBeds], 0);
    if (!department || totalBeds <= 0) {
      skipped++;
      continue;
    }

    rows.push({
      department,
      totalBeds,
      doctorsPerShiftTarget: Math.max(1, toNumber(row[mapping.doctorsPerShiftTarget], 6)),
      nursesPerShiftTarget: Math.max(1, toNumber(row[mapping.nursesPerShiftTarget], 14)),
      supportStaffPerShiftTarget: Math.max(1, toNumber(row[mapping.supportStaffPerShiftTarget], 5)),
      totalRosteredStaff: Math.max(1, toNumber(row[mapping.totalRosteredStaff], 35)),
    });
  }

  return { rows, skipped };
}
