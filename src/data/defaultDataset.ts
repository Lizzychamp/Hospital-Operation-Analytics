import {
  DailyOperation,
  DataQualityNote,
  DepartmentTarget,
  HospitalDatasetBundle,
  PatientEncounter,
  StaffMember,
} from '../types/hospital';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAYS_OF_WEEK = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export const DEFAULT_DEPARTMENT_TARGETS: DepartmentTarget[] = [
  {
    department: 'Emergency',
    totalBeds: 24,
    doctorsPerShiftTarget: 10,
    nursesPerShiftTarget: 22,
    supportStaffPerShiftTarget: 8,
    totalRosteredStaff: 63,
  },
  {
    department: 'Cardiology',
    totalBeds: 18,
    doctorsPerShiftTarget: 7,
    nursesPerShiftTarget: 16,
    supportStaffPerShiftTarget: 5,
    totalRosteredStaff: 44,
  },
  {
    department: 'Orthopedics',
    totalBeds: 16,
    doctorsPerShiftTarget: 6,
    nursesPerShiftTarget: 14,
    supportStaffPerShiftTarget: 5,
    totalRosteredStaff: 39,
  },
  {
    department: 'Pediatrics',
    totalBeds: 20,
    doctorsPerShiftTarget: 8,
    nursesPerShiftTarget: 18,
    supportStaffPerShiftTarget: 6,
    totalRosteredStaff: 49,
  },
  {
    department: 'Oncology',
    totalBeds: 14,
    doctorsPerShiftTarget: 6,
    nursesPerShiftTarget: 15,
    supportStaffPerShiftTarget: 5,
    totalRosteredStaff: 41,
  },
  {
    department: 'General Surgery',
    totalBeds: 18,
    doctorsPerShiftTarget: 8,
    nursesPerShiftTarget: 17,
    supportStaffPerShiftTarget: 6,
    totalRosteredStaff: 48,
  },
  {
    department: 'Internal Medicine',
    totalBeds: 22,
    doctorsPerShiftTarget: 9,
    nursesPerShiftTarget: 20,
    supportStaffPerShiftTarget: 7,
    totalRosteredStaff: 57,
  },
  {
    department: 'Maternity',
    totalBeds: 20,
    doctorsPerShiftTarget: 7,
    nursesPerShiftTarget: 19,
    supportStaffPerShiftTarget: 6,
    totalRosteredStaff: 50,
  },
  {
    department: 'Neurology',
    totalBeds: 12,
    doctorsPerShiftTarget: 5,
    nursesPerShiftTarget: 11,
    supportStaffPerShiftTarget: 4,
    totalRosteredStaff: 31,
  },
  {
    department: 'Nephrology',
    totalBeds: 14,
    doctorsPerShiftTarget: 5,
    nursesPerShiftTarget: 12,
    supportStaffPerShiftTarget: 4,
    totalRosteredStaff: 33,
  },
];

const STAFF_ROLE_COUNTS: Record<string, { doctors: number; nurses: number; support: number }> = {
  Emergency: { doctors: 16, nurses: 35, support: 12 },
  Cardiology: { doctors: 11, nurses: 25, support: 8 },
  Orthopedics: { doctors: 9, nurses: 22, support: 8 },
  Pediatrics: { doctors: 12, nurses: 28, support: 9 },
  Oncology: { doctors: 9, nurses: 24, support: 8 },
  'General Surgery': { doctors: 12, nurses: 27, support: 9 },
  'Internal Medicine': { doctors: 14, nurses: 32, support: 11 },
  Maternity: { doctors: 11, nurses: 30, support: 9 },
  Neurology: { doctors: 8, nurses: 17, support: 6 },
  Nephrology: { doctors: 8, nurses: 19, support: 6 },
};

const FIRST_NAMES_M = [
  'Chinedu', 'Abubakar', 'Ibrahim', 'Tunde', 'Emeka', 'Yusuf', 'Femi', 'Sadiq',
  'Oluwaseun', 'Kelechi', 'Musa', 'Segun', 'Babatunde', 'Chukwuemeka', 'Haruna',
  'Adewale', 'Danjuma', 'Nnamdi', 'Gbenga', 'Kabiru', 'Uche', 'Obinna', 'Idris',
];

const FIRST_NAMES_F = [
  'Folake', 'Ngozi', 'Yetunde', 'Amina', 'Chidinma', 'Halima', 'Bisi', 'Zainab',
  'Funke', 'Adaeze', 'Fatima', 'Tope', 'Chioma', 'Aisha', 'Ronke', 'Ifeoma',
  'Hauwa', 'Kemi', 'Amaka', 'Sadiya', 'Bukola', 'Ebere', 'Mariam',
];

const LAST_NAMES = [
  'Adamu', 'Eze', 'Balogun', 'Ojo', 'Onyekwere', 'Yusuf', 'Adeleke', 'Uzoma',
  'Okafor', 'Mohammed', 'Adeyemi', 'Nwosu', 'Bello', 'Okonkwo', 'Suleiman',
  'Fashola', 'Ibe', 'Lawal', 'Akintola', 'Chukwu', 'Garba', 'Ogunleye', 'Dike',
  'Abiola', 'Okeke', 'Abdullahi', 'Nwachukwu', 'Sanni', 'Olaniyi', 'Ekwueme',
];

const DIAGNOSES: Record<string, string[]> = {
  Emergency: ['Acute Trauma', 'Acute Asthma Attack', 'Chest Pain', 'Fracture', 'Poisoning', 'Severe Laceration'],
  Cardiology: ['Angina', 'Arrhythmia', 'Heart Failure', 'Hypertension', 'Myocardial Infarction'],
  Orthopedics: ['Fracture', 'Joint Replacement Eval', 'Osteoarthritis', 'Spinal Disc Issue', 'Sports Injury'],
  Pediatrics: ['Gastroenteritis', 'Malaria', 'Measles', 'Respiratory Infection', 'Routine Checkup'],
  Oncology: ['Breast Cancer Follow-up', 'Chemotherapy Session', 'Leukemia Monitoring', 'Prostate Cancer Eval'],
  'General Surgery': ['Appendectomy', 'Gallbladder Removal', 'Hernia Repair', 'Post-Op Review'],
  'Internal Medicine': ['Chronic Fatigue', 'Diabetes Management', 'Hypertension', 'Liver Function Eval', 'Typhoid Fever'],
  Maternity: ['Antenatal Care', 'C-Section', 'High-Risk Pregnancy', 'Normal Delivery', 'Postnatal Checkup'],
  Neurology: ['Epilepsy Monitoring', 'Migraine', 'Nerve Pain Eval', 'Stroke Follow-up'],
  Nephrology: ['Chronic Kidney Disease', 'Dialysis Session', 'Hypertensive Nephropathy', 'Kidney Stones'],
};

const DEPT_ADMISSION_WEIGHTS: Record<string, number> = {
  Emergency: 0.195,
  'Internal Medicine': 0.135,
  Pediatrics: 0.12,
  Maternity: 0.11,
  Cardiology: 0.095,
  'General Surgery': 0.09,
  Orthopedics: 0.08,
  Nephrology: 0.065,
  Oncology: 0.06,
  Neurology: 0.05,
};

const DEPT_COST_RANGE: Record<string, [number, number]> = {
  Emergency: [35000, 145000],
  Cardiology: [120000, 390000],
  Orthopedics: [110000, 360000],
  Pediatrics: [32000, 130000],
  Oncology: [210000, 568000],
  'General Surgery': [180000, 520000],
  'Internal Medicine': [55000, 210000],
  Maternity: [85000, 310000],
  Neurology: [115000, 385000],
  Nephrology: [140000, 440000],
};

const INSURANCE_OPTIONS = [
  { label: 'NHIS', weight: 0.34 },
  { label: 'HMO - Private', weight: 0.27 },
  { label: 'Corporate Health Plan', weight: 0.17 },
  { label: 'Self-Pay', weight: 0.15 },
  { label: 'Uninsured', weight: 0.07 },
];

const DISCHARGE_OPTIONS = [
  { label: 'Discharged - Recovered', weight: 0.75 },
  { label: 'Discharged - Referred', weight: 0.12 },
  { label: 'Transferred', weight: 0.06 },
  { label: 'Left Against Medical Advice', weight: 0.05 },
  { label: 'Deceased', weight: 0.02 },
];

function pickWeighted<T>(rng: () => number, items: { label: T; weight: number }[]): T {
  const r = rng();
  let acc = 0;
  for (const item of items) {
    acc += item.weight;
    if (r <= acc) return item.label;
  }
  return items[items.length - 1].label;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatDateISO(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return formatDateISO(dt);
}

function addMinutesToTime(hour: number, minute: number, addMins: number): string {
  const total = (hour * 60 + minute + addMins) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

// Monthly seasonality multiplier (Jan, Jun, Sep, Dec peak hospital demand)
function monthSeasonalFactor(monthIndex: number): number {
  const factors = [
    1.11, // Jan (harmattan / winter respiratory surge)
    0.97, // Feb
    0.95, // Mar
    0.96, // Apr
    1.01, // May
    1.12, // Jun (rainy season peak)
    1.03, // Jul
    0.98, // Aug
    1.10, // Sep (rainy season malaria/trauma spike)
    1.00, // Oct
    1.02, // Nov
    1.14, // Dec (holiday surge)
  ];
  return factors[monthIndex] ?? 1.0;
}

export function buildDefaultHospitalDataset(): HospitalDatasetBundle {
  const rng = mulberry32(20250917);
  const targets = DEFAULT_DEPARTMENT_TARGETS;

  // 1. Build 455 staff roster rows
  const staff: StaffMember[] = [];
  let staffSeq = 1001;
  const doctorsByDept: Record<string, string[]> = {};

  for (const target of targets) {
    const counts = STAFF_ROLE_COUNTS[target.department];
    doctorsByDept[target.department] = [];

    const roleEntries: Array<{ role: 'Doctor' | 'Nurse' | 'Support Staff'; count: number }> = [
      { role: 'Doctor', count: counts.doctors },
      { role: 'Nurse', count: counts.nurses },
      { role: 'Support Staff', count: counts.support },
    ];

    for (const entry of roleEntries) {
      for (let i = 0; i < entry.count; i++) {
        const isFemale =
          entry.role === 'Nurse'
            ? rng() < 0.72
            : entry.role === 'Doctor'
              ? rng() < 0.44
              : rng() < 0.5;
        const firstList = isFemale ? FIRST_NAMES_F : FIRST_NAMES_M;
        const first = firstList[Math.floor(rng() * firstList.length)];
        const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
        const name = entry.role === 'Doctor' ? `Dr. ${first} ${last}` : `${first} ${last}`;
        const empRoll = rng();
        const employmentType =
          empRoll < 0.72 ? 'Full-Time' : empRoll < 0.9 ? 'Part-Time' : 'Locum';
        const yearsExperience = Math.max(1, Math.min(28, Math.floor(1 + rng() * 27)));

        if (entry.role === 'Doctor') {
          doctorsByDept[target.department].push(name);
        }

        staff.push({
          staffId: `ST-${staffSeq++}`,
          staffName: name,
          gender: isFemale ? 'Female' : 'Male',
          role: entry.role,
          department: target.department,
          employmentType,
          yearsExperience,
        });
      }
    }
  }

  // 2. Build 1,200 patient admission encounters across 2025
  const encounters: PatientEncounter[] = [];
  const deptWeightEntries = Object.entries(DEPT_ADMISSION_WEIGHTS).map(([label, weight]) => ({
    label,
    weight,
  }));

  // Pre-build weighted dates across 365 days in 2025
  const dates2025: { iso: string; month: number; dow: number; isWeekend: boolean; weight: number }[] = [];
  let totalDateWeight = 0;
  for (let dayIdx = 0; dayIdx < 365; dayIdx++) {
    const dt = new Date(Date.UTC(2025, 0, 1 + dayIdx));
    const iso = formatDateISO(dt);
    const month = dt.getUTCMonth();
    const dow = dt.getUTCDay();
    const isWeekend = dow === 0 || dow === 6;
    const dowFactor = dow === 1 ? 1.14 : dow === 5 ? 1.09 : isWeekend ? 0.92 : 1.0;
    const w = monthSeasonalFactor(month) * dowFactor;
    totalDateWeight += w;
    dates2025.push({ iso, month, dow, isWeekend, weight: w });
  }

  const admissionsCountByDateDept = new Map<string, number>();

  for (let i = 0; i < 1200; i++) {
    // Pick weighted date
    let r = rng() * totalDateWeight;
    let chosenDay = dates2025[0];
    for (const d of dates2025) {
      r -= d.weight;
      if (r <= 0) {
        chosenDay = d;
        break;
      }
    }

    const department = pickWeighted(rng, deptWeightEntries);
    const key = `${chosenDay.iso}|${department}`;
    admissionsCountByDateDept.set(key, (admissionsCountByDateDept.get(key) ?? 0) + 1);

    const isEmergency = department === 'Emergency';
    const isMaternity = department === 'Maternity';
    const isPediatrics = department === 'Pediatrics';

    const gender = isMaternity ? 'Female' : rng() < 0.51 ? 'Female' : 'Male';
    const age = isPediatrics
      ? Math.floor(rng() * 15)
      : isMaternity
        ? Math.floor(17 + rng() * 26)
        : department === 'Oncology' || department === 'Cardiology'
          ? Math.floor(34 + rng() * 50)
          : Math.floor(16 + rng() * 68);

    // Arrival hour realistic distribution
    let arrivalHour: number;
    if (isEmergency) {
      const band = rng();
      if (band < 0.48) {
        arrivalHour = Math.floor(13 + rng() * 11); // 13..23 afternoon/evening surge
      } else if (band < 0.72) {
        arrivalHour = Math.floor(rng() * 7); // 00..06 overnight
      } else {
        arrivalHour = Math.floor(7 + rng() * 6); // 07..12 morning
      }
    } else {
      const band = rng();
      if (band < 0.78) {
        arrivalHour = Math.floor(7 + rng() * 10); // 07..16 clinic peak
      } else if (band < 0.94) {
        arrivalHour = Math.floor(17 + rng() * 4); // 17..20 early evening
      } else {
        arrivalHour = Math.floor(rng() * 7); // overnight transfers
      }
    }
    const arrivalMinute = Math.floor(rng() * 60);

    // Wait time realistic by department, weekend & peak hour
    const isPeakHour = isEmergency ? arrivalHour >= 15 && arrivalHour <= 22 : arrivalHour >= 9 && arrivalHour <= 13;
    const baseWait = isEmergency ? 68 : department === 'Internal Medicine' ? 42 : department === 'Pediatrics' ? 38 : 32;
    const waitTimeMinutes = Math.max(
      5,
      Math.min(
        138,
        Math.round(
          baseWait +
            (chosenDay.isWeekend ? 17 : 0) +
            (isPeakHour ? 11 : -4) +
            (rng() - 0.42) * 34
        )
      )
    );

    const serviceDurationMinutes = Math.round(25 + rng() * 95);
    const lengthOfStayDays = isEmergency
      ? Math.max(0, Math.round(rng() * 3))
      : department === 'Oncology' || department === 'General Surgery' || department === 'Orthopedics'
        ? Math.max(1, Math.round(2 + rng() * 7))
        : Math.max(1, Math.round(1 + rng() * 5));

    const firstPool = gender === 'Female' ? FIRST_NAMES_F : FIRST_NAMES_M;
    const patientName = `${firstPool[Math.floor(rng() * firstPool.length)]} ${LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)]}`;
    const deptDoctors = doctorsByDept[department];
    const attendingPhysician = deptDoctors[Math.floor(rng() * deptDoctors.length)];

    const diagnoses = DIAGNOSES[department];
    const diagnosisCategory = diagnoses[Math.floor(rng() * diagnoses.length)];
    const insuranceType = pickWeighted(rng, INSURANCE_OPTIONS);
    const [minCost, maxCost] = DEPT_COST_RANGE[department];
    const treatmentCostNGN = Math.round((minCost + rng() * (maxCost - minCost)) / 500) * 500;
    const readmittedWithin30Days = rng() < (department === 'Cardiology' || department === 'Oncology' ? 0.11 : 0.055);
    const satisfactionRaw = 4.4 - waitTimeMinutes * 0.011 + (rng() - 0.5) * 0.9;
    const patientSatisfactionScore = Number(Math.max(1.0, Math.min(5.0, satisfactionRaw)).toFixed(1));
    const dischargeStatus = pickWeighted(rng, DISCHARGE_OPTIONS);

    encounters.push({
      patientId: `PT-${10001 + i}`,
      patientName,
      age,
      gender,
      department,
      attendingPhysician,
      arrivalDate: chosenDay.iso,
      arrivalTime: `${pad2(arrivalHour)}:${pad2(arrivalMinute)}`,
      arrivalHour,
      dayOfWeek: DAYS_OF_WEEK[chosenDay.dow],
      timeSeenByClinician: addMinutesToTime(arrivalHour, arrivalMinute, waitTimeMinutes),
      waitTimeMinutes,
      serviceDurationMinutes,
      dischargeDate: addDaysISO(chosenDay.iso, lengthOfStayDays),
      lengthOfStayDays,
      diagnosisCategory,
      insuranceType,
      treatmentCostNGN,
      readmittedWithin30Days,
      patientSatisfactionScore,
      dischargeStatus,
    });
  }

  // Sort encounters chronologically
  encounters.sort((a, b) =>
    a.arrivalDate === b.arrivalDate
      ? a.arrivalTime.localeCompare(b.arrivalTime)
      : a.arrivalDate.localeCompare(b.arrivalDate)
  );

  // 3. Build 3,650 daily operations rows (365 days x 10 departments)
  const dailyOps: DailyOperation[] = [];
  const deptBaseOccupancy: Record<string, number> = {
    Emergency: 0.78,
    Cardiology: 0.72,
    Orthopedics: 0.67,
    Pediatrics: 0.74,
    Oncology: 0.71,
    'General Surgery': 0.70,
    'Internal Medicine': 0.76,
    Maternity: 0.75,
    Neurology: 0.65,
    Nephrology: 0.69,
  };

  for (let dayIdx = 0; dayIdx < 365; dayIdx++) {
    const dt = new Date(Date.UTC(2025, 0, 1 + dayIdx));
    const iso = formatDateISO(dt);
    const month = dt.getUTCMonth();
    const dow = dt.getUTCDay();
    const isWeekend = dow === 0 || dow === 6;
    const season = monthSeasonalFactor(month);
    // Mild upward growth trend across 2025 (+6% YoY) for realistic forecasting slope
    const growthFactor = 0.97 + (dayIdx / 365) * 0.07;

    for (const target of targets) {
      const admitted = admissionsCountByDateDept.get(`${iso}|${target.department}`) ?? 0;
      const baseOcc = deptBaseOccupancy[target.department] ?? 0.7;
      const dowOccFactor = dow === 1 || dow === 2 ? 1.04 : isWeekend ? 0.96 : 1.0;

      // Occasional acute surge days (e.g. flu/trauma waves)
      const surgeBoost = rng() < 0.085 ? 0.16 : 0;
      const noise = (rng() - 0.5) * 0.22;
      const rawOcc = Math.max(0.32, Math.min(1.0, baseOcc * season * growthFactor * dowOccFactor + surgeBoost + noise));
      const bedsOccupied = Math.max(2, Math.min(target.totalBeds, Math.round(rawOcc * target.totalBeds)));
      const bedOccupancyRate = Number(((bedsOccupied / target.totalBeds) * 100).toFixed(1));

      const patientsHandledTotal = Math.max(
        bedsOccupied,
        bedsOccupied + admitted + (target.department === 'Emergency' ? Math.floor(rng() * 5) : Math.floor(rng() * 3))
      );
      const patientsDischarged = Math.max(0, Math.min(bedsOccupied, admitted + Math.floor(rng() * 3) - 1));

      // Staffing levels: weekend drops ~18-24% below target; weekdays ~94-103% of target
      const staffRatio = isWeekend
        ? 0.74 + rng() * 0.14
        : 0.91 + rng() * 0.14;
      const doctorsOnDuty = Math.max(2, Math.round(target.doctorsPerShiftTarget * staffRatio));
      const nursesOnDuty = Math.max(4, Math.round(target.nursesPerShiftTarget * staffRatio));
      const supportStaffOnDuty = Math.max(2, Math.round(target.supportStaffPerShiftTarget * staffRatio));

      const clinicalStaff = doctorsOnDuty + nursesOnDuty;
      const patientToStaffRatio = Number((patientsHandledTotal / Math.max(1, clinicalStaff)).toFixed(2));

      // Wait time increases with occupancy spikes, weekend understaffing, and Emergency acuity
      const understaffedGap = Math.max(
        0,
        target.doctorsPerShiftTarget + target.nursesPerShiftTarget - clinicalStaff
      );
      const deptWaitBase =
        target.department === 'Emergency'
          ? 74
          : target.department === 'Internal Medicine'
            ? 64
            : target.department === 'Pediatrics'
              ? 60
              : 54;
      const avgWaitTimeMinutes = Math.max(
        10,
        Math.min(
          164,
          Math.round(
            deptWaitBase +
              (bedOccupancyRate - 70) * 0.85 +
              understaffedGap * 3.1 +
              (isWeekend ? 14 : 0) +
              (rng() - 0.5) * 26
          )
        )
      );

      // Efficiency score inversely related to wait times, understaffing, and saturation
      const efficiencyRaw =
        93 -
        avgWaitTimeMinutes * 0.28 -
        Math.max(0, bedOccupancyRate - 85) * 0.9 -
        understaffedGap * 1.4 +
        (rng() - 0.5) * 10;
      const operationalEfficiencyScore = Number(
        Math.max(30, Math.min(96, efficiencyRaw)).toFixed(1)
      );

      dailyOps.push({
        date: iso,
        dayOfWeek: DAYS_OF_WEEK[dow],
        isWeekend,
        department: target.department,
        patientsAdmitted: admitted,
        patientsDischarged,
        patientsHandledTotal,
        doctorsOnDuty,
        nursesOnDuty,
        supportStaffOnDuty,
        bedsAvailable: target.totalBeds,
        bedsOccupied,
        bedOccupancyRate,
        patientToStaffRatio,
        avgWaitTimeMinutes,
        overtimeHoursLogged: 0, // Matches actual attached dataset anomaly
        operationalEfficiencyScore,
      });
    }
  }

  const qualityNotes = analyzeDataQuality(dailyOps, encounters, staff, targets, 0);

  return {
    sourceLabel: 'Pre-loaded 2025 Hospital Operations Suite (4 linked tables)',
    targets,
    staff,
    dailyOps,
    encounters,
    qualityNotes,
    skippedRowsCount: 0,
  };
}

export function analyzeDataQuality(
  dailyOps: DailyOperation[],
  encounters: PatientEncounter[],
  staff: StaffMember[],
  targets: DepartmentTarget[],
  skippedRowsCount: number
): DataQualityNote[] {
  const notes: DataQualityNote[] = [];

  if (dailyOps.length > 0) {
    const totalLoggedOvertime = dailyOps.reduce((sum, r) => sum + r.overtimeHoursLogged, 0);
    if (totalLoggedOvertime === 0) {
      notes.push({
        id: 'zero-overtime',
        severity: 'warning',
        dataset: 'daily',
        title: 'Unlogged Overtime Tracking Gap',
        detail: `OvertimeHours_Logged is 0 across all ${dailyOps.length.toLocaleString()} shift records despite recurring weekend understaffing. Staffing deficit hours (target vs. on-duty) are calculated alongside logged overtime to estimate true overtime exposure.`,
      });
    }

    const fullCapacityShifts = dailyOps.filter((r) => r.bedOccupancyRate >= 100).length;
    if (fullCapacityShifts > 0) {
      notes.push({
        id: 'full-cap-spikes',
        severity: 'alert',
        dataset: 'daily',
        title: '100% Bed Saturation Events Detected',
        detail: `${fullCapacityShifts.toLocaleString()} department-day records reached 100% bed capacity, indicating acute surge bottlenecks requiring overflow protocols.`,
      });
    }

    const extremeWaits = dailyOps.filter((r) => r.avgWaitTimeMinutes >= 120).length;
    if (extremeWaits > 0) {
      notes.push({
        id: 'extreme-waits',
        severity: 'warning',
        dataset: 'daily',
        title: 'Extended Wait-Time Outliers (≥120 min)',
        detail: `${extremeWaits.toLocaleString()} daily shift records averaged 2+ hours wait time, concentrated on weekends and peak occupancy dates.`,
      });
    }
  }

  if (skippedRowsCount > 0) {
    notes.push({
      id: 'skipped-rows',
      severity: 'info',
      dataset: 'daily',
      title: 'Malformed Rows Sanitized',
      detail: `${skippedRowsCount} rows with missing dates or invalid numeric entries were safely skipped during import.`,
    });
  }

  notes.push({
    id: 'dataset-integrity',
    severity: 'info',
    dataset: 'targets',
    title: 'Active Dataset Scope Verified',
    detail: `Loaded ${dailyOps.length.toLocaleString()} daily shift records, ${encounters.length.toLocaleString()} patient encounters, ${staff.length.toLocaleString()} rostered clinicians/staff, and ${targets.length} department capacity benchmarks.`,
  });

  return notes;
}
