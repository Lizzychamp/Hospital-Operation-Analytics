import {
  DailyOperation,
  DepartmentTarget,
  GlobalFilters,
  HospitalDatasetBundle,
  PatientEncounter,
  StaffMember,
} from '../types/hospital';

export const ORDERED_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const SHIFT_HOURS = 8;
const EST_OVERTIME_HOURLY_RATE_NGN = 6500; // Average clinical overtime hourly rate in NGN

export interface FilteredData {
  dailyOps: DailyOperation[];
  encounters: PatientEncounter[];
  staff: StaffMember[];
  targets: DepartmentTarget[];
}

export function filterHospitalData(
  bundle: HospitalDatasetBundle,
  filters: GlobalFilters
): FilteredData {
  const deptMatch = (d: string) => filters.department === 'All' || d === filters.department;

  const dailyOps = bundle.dailyOps.filter(
    (r) =>
      deptMatch(r.department) &&
      r.date >= filters.startDate &&
      r.date <= filters.endDate
  );

  const encounters = bundle.encounters.filter(
    (e) =>
      deptMatch(e.department) &&
      e.arrivalDate >= filters.startDate &&
      e.arrivalDate <= filters.endDate
  );

  const staff = bundle.staff.filter((s) => deptMatch(s.department));
  const targets = bundle.targets.filter((t) => deptMatch(t.department));

  return { dailyOps, encounters, staff, targets };
}

export interface DepartmentMetrics {
  department: string;
  totalAdmissions: number;
  totalPatientsHandled: number;
  avgDailyHandled: number;
  avgWaitTime: number;
  encounterAvgWait: number;
  avgOccupancy: number;
  peakOccupancy: number;
  spikeDays: number;
  avgPatientToStaff: number;
  avgEfficiency: number;
  loggedOvertimeHours: number;
  staffingDeficitHours: number;
  understaffedShifts: number;
  shiftCount: number;
  targetClinicalStaff: number;
  avgActualClinicalStaff: number;
  totalBeds: number;
  rosteredStaff: number;
  avgSatisfaction: number;
  readmissionRate: number;
  totalRevenueNGN: number;
}

export interface ExecutiveKpis {
  totalAdmissions: number;
  totalPatientsHandled: number;
  avgWaitTimeMinutes: number;
  avgBedOccupancyPct: number;
  spikeShiftCount: number;
  loggedOvertimeHours: number;
  staffingDeficitHours: number;
  estimatedOvertimeCostNGN: number;
  avgPatientToStaffRatio: number;
  avgEfficiencyScore: number;
  avgSatisfaction: number;
  readmissionRatePct: number;
  totalTreatmentRevenueNGN: number;
  weekdayAvgWait: number;
  weekendAvgWait: number;
  weekdayAvgRatio: number;
  weekendAvgRatio: number;
  understaffedShiftPct: number;
}

export interface NarrativeInsight {
  id: string;
  category: 'Demand' | 'Staffing' | 'Capacity' | 'Efficiency';
  headline: string;
  body: string;
  recommendation: string;
}

export interface UnderstaffedAlertRow {
  date: string;
  dayOfWeek: string;
  isWeekend: boolean;
  department: string;
  actualClinical: number;
  targetClinical: number;
  deficitStaff: number;
  bedOccupancyRate: number;
  avgWaitTimeMinutes: number;
  patientToStaffRatio: number;
  severity: 'Critical' | 'High' | 'Elevated';
}

export interface DailySeriesPoint {
  date: string;
  label: string;
  admissions: number;
  patientsHandled: number;
  avgWaitTime: number;
  bedOccupancy: number;
  patientToStaffRatio: number;
  actualClinicalStaff: number;
  targetClinicalStaff: number;
  overtimeHours: number;
  deficitHours: number;
  efficiencyScore: number;
  isSpike: boolean;
}

export interface HeatmapCell {
  day: string;
  hour: number;
  count: number;
  avgWait: number;
}

export function buildTargetLookup(targets: DepartmentTarget[]): Map<string, DepartmentTarget> {
  const map = new Map<string, DepartmentTarget>();
  for (const t of targets) {
    map.set(t.department, t);
  }
  return map;
}

export function computeDepartmentMetrics(
  filtered: FilteredData,
  allTargets: DepartmentTarget[]
): DepartmentMetrics[] {
  const targetMap = buildTargetLookup(allTargets);
  const deptNames = Array.from(
    new Set([
      ...filtered.targets.map((t) => t.department),
      ...filtered.dailyOps.map((r) => r.department),
      ...filtered.encounters.map((e) => e.department),
    ])
  );

  return deptNames
    .map((dept) => {
      const ops = filtered.dailyOps.filter((r) => r.department === dept);
      const encs = filtered.encounters.filter((e) => e.department === dept);
      const staffCount = filtered.staff.filter((s) => s.department === dept).length;
      const target = targetMap.get(dept);
      const targetClinical = target
        ? target.doctorsPerShiftTarget + target.nursesPerShiftTarget
        : 22;

      const shiftCount = ops.length;
      const totalAdmissions = encs.length > 0
        ? encs.length
        : ops.reduce((s, r) => s + r.patientsAdmitted, 0);
      const totalPatientsHandled = ops.reduce((s, r) => s + r.patientsHandledTotal, 0);
      const avgDailyHandled = shiftCount > 0 ? totalPatientsHandled / shiftCount : 0;
      const avgWaitTime =
        shiftCount > 0
          ? ops.reduce((s, r) => s + r.avgWaitTimeMinutes, 0) / shiftCount
          : encs.length > 0
            ? encs.reduce((s, e) => s + e.waitTimeMinutes, 0) / encs.length
            : 0;
      const encounterAvgWait =
        encs.length > 0
          ? encs.reduce((s, e) => s + e.waitTimeMinutes, 0) / encs.length
          : avgWaitTime;

      const avgOccupancy =
        shiftCount > 0
          ? ops.reduce((s, r) => s + r.bedOccupancyRate, 0) / shiftCount
          : 0;
      const peakOccupancy =
        shiftCount > 0 ? Math.max(...ops.map((r) => r.bedOccupancyRate)) : 0;
      const spikeDays = ops.filter((r) => r.bedOccupancyRate >= 90).length;
      const avgPatientToStaff =
        shiftCount > 0
          ? ops.reduce((s, r) => s + r.patientToStaffRatio, 0) / shiftCount
          : 0;
      const avgEfficiency =
        shiftCount > 0
          ? ops.reduce((s, r) => s + r.operationalEfficiencyScore, 0) / shiftCount
          : 0;

      const loggedOvertimeHours = ops.reduce((s, r) => s + r.overtimeHoursLogged, 0);

      let staffingDeficitHours = 0;
      let understaffedShifts = 0;
      let totalClinicalActual = 0;

      for (const r of ops) {
        const actualClinical = r.doctorsOnDuty + r.nursesOnDuty;
        totalClinicalActual += actualClinical;
        const deficit = Math.max(0, targetClinical - actualClinical);
        if (deficit >= 2) understaffedShifts++;
        staffingDeficitHours += deficit * SHIFT_HOURS;
      }

      const avgActualClinicalStaff = shiftCount > 0 ? totalClinicalActual / shiftCount : 0;
      const avgSatisfaction =
        encs.length > 0
          ? encs.reduce((s, e) => s + e.patientSatisfactionScore, 0) / encs.length
          : 0;
      const readmissionRate =
        encs.length > 0
          ? (encs.filter((e) => e.readmittedWithin30Days).length / encs.length) * 100
          : 0;
      const totalRevenueNGN = encs.reduce((s, e) => s + e.treatmentCostNGN, 0);

      return {
        department: dept,
        totalAdmissions,
        totalPatientsHandled,
        avgDailyHandled: Number(avgDailyHandled.toFixed(1)),
        avgWaitTime: Number(avgWaitTime.toFixed(1)),
        encounterAvgWait: Number(encounterAvgWait.toFixed(1)),
        avgOccupancy: Number(avgOccupancy.toFixed(1)),
        peakOccupancy: Number(peakOccupancy.toFixed(1)),
        spikeDays,
        avgPatientToStaff: Number(avgPatientToStaff.toFixed(2)),
        avgEfficiency: Number(avgEfficiency.toFixed(1)),
        loggedOvertimeHours: Number(loggedOvertimeHours.toFixed(1)),
        staffingDeficitHours: Math.round(staffingDeficitHours),
        understaffedShifts,
        shiftCount,
        targetClinicalStaff: targetClinical,
        avgActualClinicalStaff: Number(avgActualClinicalStaff.toFixed(1)),
        totalBeds: target?.totalBeds ?? (ops[0]?.bedsAvailable ?? 16),
        rosteredStaff: target?.totalRosteredStaff ?? staffCount,
        avgSatisfaction: Number(avgSatisfaction.toFixed(2)),
        readmissionRate: Number(readmissionRate.toFixed(1)),
        totalRevenueNGN,
      };
    })
    .sort((a, b) => b.totalPatientsHandled - a.totalPatientsHandled);
}

export function computeExecutiveKpis(
  filtered: FilteredData,
  allTargets: DepartmentTarget[]
): ExecutiveKpis {
  const targetMap = buildTargetLookup(allTargets);
  const ops = filtered.dailyOps;
  const encs = filtered.encounters;

  const totalAdmissions =
    encs.length > 0 ? encs.length : ops.reduce((s, r) => s + r.patientsAdmitted, 0);
  const totalPatientsHandled = ops.reduce((s, r) => s + r.patientsHandledTotal, 0);
  const avgWaitTimeMinutes =
    ops.length > 0
      ? ops.reduce((s, r) => s + r.avgWaitTimeMinutes, 0) / ops.length
      : encs.length > 0
        ? encs.reduce((s, e) => s + e.waitTimeMinutes, 0) / encs.length
        : 0;

  const avgBedOccupancyPct =
    ops.length > 0 ? ops.reduce((s, r) => s + r.bedOccupancyRate, 0) / ops.length : 0;
  const spikeShiftCount = ops.filter((r) => r.bedOccupancyRate >= 90).length;
  const loggedOvertimeHours = ops.reduce((s, r) => s + r.overtimeHoursLogged, 0);

  let staffingDeficitHours = 0;
  let understaffedCount = 0;
  for (const r of ops) {
    const t = targetMap.get(r.department);
    const targetClinical = t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22;
    const deficit = Math.max(0, targetClinical - (r.doctorsOnDuty + r.nursesOnDuty));
    if (deficit >= 2) understaffedCount++;
    staffingDeficitHours += deficit * SHIFT_HOURS;
  }

  const effectiveOvertimeBasis =
    loggedOvertimeHours > 0 ? loggedOvertimeHours : staffingDeficitHours;
  const estimatedOvertimeCostNGN = Math.round(
    effectiveOvertimeBasis * EST_OVERTIME_HOURLY_RATE_NGN
  );

  const avgPatientToStaffRatio =
    ops.length > 0
      ? ops.reduce((s, r) => s + r.patientToStaffRatio, 0) / ops.length
      : 0;
  const avgEfficiencyScore =
    ops.length > 0
      ? ops.reduce((s, r) => s + r.operationalEfficiencyScore, 0) / ops.length
      : 0;

  const weekdayOps = ops.filter((r) => !r.isWeekend);
  const weekendOps = ops.filter((r) => r.isWeekend);

  const weekdayAvgWait =
    weekdayOps.length > 0
      ? weekdayOps.reduce((s, r) => s + r.avgWaitTimeMinutes, 0) / weekdayOps.length
      : 0;
  const weekendAvgWait =
    weekendOps.length > 0
      ? weekendOps.reduce((s, r) => s + r.avgWaitTimeMinutes, 0) / weekendOps.length
      : 0;
  const weekdayAvgRatio =
    weekdayOps.length > 0
      ? weekdayOps.reduce((s, r) => s + r.patientToStaffRatio, 0) / weekdayOps.length
      : 0;
  const weekendAvgRatio =
    weekendOps.length > 0
      ? weekendOps.reduce((s, r) => s + r.patientToStaffRatio, 0) / weekendOps.length
      : 0;

  const avgSatisfaction =
    encs.length > 0
      ? encs.reduce((s, e) => s + e.patientSatisfactionScore, 0) / encs.length
      : 0;
  const readmissionRatePct =
    encs.length > 0
      ? (encs.filter((e) => e.readmittedWithin30Days).length / encs.length) * 100
      : 0;
  const totalTreatmentRevenueNGN = encs.reduce((s, e) => s + e.treatmentCostNGN, 0);

  return {
    totalAdmissions,
    totalPatientsHandled,
    avgWaitTimeMinutes: Number(avgWaitTimeMinutes.toFixed(1)),
    avgBedOccupancyPct: Number(avgBedOccupancyPct.toFixed(1)),
    spikeShiftCount,
    loggedOvertimeHours: Number(loggedOvertimeHours.toFixed(1)),
    staffingDeficitHours: Math.round(staffingDeficitHours),
    estimatedOvertimeCostNGN,
    avgPatientToStaffRatio: Number(avgPatientToStaffRatio.toFixed(2)),
    avgEfficiencyScore: Number(avgEfficiencyScore.toFixed(1)),
    avgSatisfaction: Number(avgSatisfaction.toFixed(2)),
    readmissionRatePct: Number(readmissionRatePct.toFixed(1)),
    totalTreatmentRevenueNGN,
    weekdayAvgWait: Number(weekdayAvgWait.toFixed(1)),
    weekendAvgWait: Number(weekendAvgWait.toFixed(1)),
    weekdayAvgRatio: Number(weekdayAvgRatio.toFixed(2)),
    weekendAvgRatio: Number(weekendAvgRatio.toFixed(2)),
    understaffedShiftPct:
      ops.length > 0 ? Number(((understaffedCount / ops.length) * 100).toFixed(1)) : 0,
  };
}

export function computeDailyTimeSeries(
  filtered: FilteredData,
  allTargets: DepartmentTarget[]
): DailySeriesPoint[] {
  const targetMap = buildTargetLookup(allTargets);
  const byDate = new Map<string, DailyOperation[]>();

  for (const r of filtered.dailyOps) {
    const bucket = byDate.get(r.date) ?? [];
    bucket.push(r);
    byDate.set(r.date, bucket);
  }

  const sortedDates = Array.from(byDate.keys()).sort();

  return sortedDates.map((date) => {
    const rows = byDate.get(date)!;
    const admissions = rows.reduce((s, r) => s + r.patientsAdmitted, 0);
    const patientsHandled = rows.reduce((s, r) => s + r.patientsHandledTotal, 0);
    const avgWaitTime =
      rows.reduce((s, r) => s + r.avgWaitTimeMinutes, 0) / rows.length;
    const totalBeds = rows.reduce((s, r) => s + r.bedsAvailable, 0);
    const totalOccupied = rows.reduce((s, r) => s + r.bedsOccupied, 0);
    const bedOccupancy = totalBeds > 0 ? (totalOccupied / totalBeds) * 100 : 0;

    const actualClinicalStaff = rows.reduce(
      (s, r) => s + r.doctorsOnDuty + r.nursesOnDuty,
      0
    );
    const targetClinicalStaff = rows.reduce((s, r) => {
      const t = targetMap.get(r.department);
      return s + (t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22);
    }, 0);

    const patientToStaffRatio =
      actualClinicalStaff > 0 ? patientsHandled / actualClinicalStaff : 0;
    const overtimeHours = rows.reduce((s, r) => s + r.overtimeHoursLogged, 0);
    const deficitHours = rows.reduce((s, r) => {
      const t = targetMap.get(r.department);
      const tgt = t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22;
      return s + Math.max(0, tgt - (r.doctorsOnDuty + r.nursesOnDuty)) * SHIFT_HOURS;
    }, 0);
    const efficiencyScore =
      rows.reduce((s, r) => s + r.operationalEfficiencyScore, 0) / rows.length;

    const [, m, d] = date.split('-');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const label = `${monthNames[Number(m) - 1]} ${Number(d)}`;

    return {
      date,
      label,
      admissions,
      patientsHandled,
      avgWaitTime: Number(avgWaitTime.toFixed(1)),
      bedOccupancy: Number(bedOccupancy.toFixed(1)),
      patientToStaffRatio: Number(patientToStaffRatio.toFixed(2)),
      actualClinicalStaff,
      targetClinicalStaff,
      overtimeHours: Number(overtimeHours.toFixed(1)),
      deficitHours: Math.round(deficitHours),
      efficiencyScore: Number(efficiencyScore.toFixed(1)),
      isSpike: bedOccupancy >= 85 || rows.some((r) => r.bedOccupancyRate >= 95),
    };
  });
}

export function aggregateSeriesForChart(
  series: DailySeriesPoint[],
  maxPoints = 60
): DailySeriesPoint[] {
  if (series.length <= maxPoints) return series;
  // Aggregate by week (7-day buckets) when range is long
  const bucketSize = Math.ceil(series.length / maxPoints);
  const aggregated: DailySeriesPoint[] = [];

  for (let i = 0; i < series.length; i += bucketSize) {
    const slice = series.slice(i, i + bucketSize);
    const len = slice.length;
    aggregated.push({
      date: slice[0].date,
      label: slice[0].label,
      admissions: slice.reduce((s, p) => s + p.admissions, 0),
      patientsHandled: Math.round(slice.reduce((s, p) => s + p.patientsHandled, 0) / len),
      avgWaitTime: Number((slice.reduce((s, p) => s + p.avgWaitTime, 0) / len).toFixed(1)),
      bedOccupancy: Number((slice.reduce((s, p) => s + p.bedOccupancy, 0) / len).toFixed(1)),
      patientToStaffRatio: Number(
        (slice.reduce((s, p) => s + p.patientToStaffRatio, 0) / len).toFixed(2)
      ),
      actualClinicalStaff: Math.round(
        slice.reduce((s, p) => s + p.actualClinicalStaff, 0) / len
      ),
      targetClinicalStaff: Math.round(
        slice.reduce((s, p) => s + p.targetClinicalStaff, 0) / len
      ),
      overtimeHours: Number(slice.reduce((s, p) => s + p.overtimeHours, 0).toFixed(1)),
      deficitHours: Math.round(slice.reduce((s, p) => s + p.deficitHours, 0) / len),
      efficiencyScore: Number(
        (slice.reduce((s, p) => s + p.efficiencyScore, 0) / len).toFixed(1)
      ),
      isSpike: slice.some((p) => p.isSpike),
    });
  }
  return aggregated;
}

export function computeArrivalHeatmap(encounters: PatientEncounter[]): {
  cells: HeatmapCell[];
  maxCount: number;
  peakSlot: { day: string; hour: number; count: number } | null;
} {
  const counts = new Map<string, { count: number; waitSum: number }>();

  for (const e of encounters) {
    const key = `${e.dayOfWeek}|${e.arrivalHour}`;
    const prev = counts.get(key) ?? { count: 0, waitSum: 0 };
    prev.count += 1;
    prev.waitSum += e.waitTimeMinutes;
    counts.set(key, prev);
  }

  const cells: HeatmapCell[] = [];
  let maxCount = 0;
  let peakSlot: { day: string; hour: number; count: number } | null = null;

  for (const day of ORDERED_DAYS) {
    for (let hour = 0; hour < 24; hour++) {
      const entry = counts.get(`${day}|${hour}`) ?? { count: 0, waitSum: 0 };
      if (entry.count > maxCount) {
        maxCount = entry.count;
        peakSlot = { day, hour, count: entry.count };
      }
      cells.push({
        day,
        hour,
        count: entry.count,
        avgWait: entry.count > 0 ? Math.round(entry.waitSum / entry.count) : 0,
      });
    }
  }

  return { cells, maxCount, peakSlot };
}

export function computeUnderstaffedAlerts(
  filtered: FilteredData,
  allTargets: DepartmentTarget[],
  limit = 40
): UnderstaffedAlertRow[] {
  const targetMap = buildTargetLookup(allTargets);
  const alerts: UnderstaffedAlertRow[] = [];

  for (const r of filtered.dailyOps) {
    const t = targetMap.get(r.department);
    const targetClinical = t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22;
    const actualClinical = r.doctorsOnDuty + r.nursesOnDuty;
    const deficitStaff = Math.max(0, targetClinical - actualClinical);

    if (deficitStaff >= 3 || (deficitStaff >= 2 && r.bedOccupancyRate >= 85)) {
      const severity: 'Critical' | 'High' | 'Elevated' =
        (deficitStaff >= 6 && r.bedOccupancyRate >= 85) || r.bedOccupancyRate >= 98
          ? 'Critical'
          : deficitStaff >= 5 || r.avgWaitTimeMinutes >= 105
            ? 'High'
            : 'Elevated';

      alerts.push({
        date: r.date,
        dayOfWeek: r.dayOfWeek,
        isWeekend: r.isWeekend,
        department: r.department,
        actualClinical,
        targetClinical,
        deficitStaff,
        bedOccupancyRate: r.bedOccupancyRate,
        avgWaitTimeMinutes: r.avgWaitTimeMinutes,
        patientToStaffRatio: r.patientToStaffRatio,
        severity,
      });
    }
  }

  const severityRank = { Critical: 3, High: 2, Elevated: 1 };
  alerts.sort((a, b) => {
    const rankDiff = severityRank[b.severity] - severityRank[a.severity];
    if (rankDiff !== 0) return rankDiff;
    if (b.deficitStaff !== a.deficitStaff) return b.deficitStaff - a.deficitStaff;
    return b.bedOccupancyRate - a.bedOccupancyRate;
  });

  return alerts.slice(0, limit);
}

export function computeShiftBreakdown(
  filtered: FilteredData,
  allTargets: DepartmentTarget[]
): Array<{
  department: string;
  weekdayDeficitHrs: number;
  weekendDeficitHrs: number;
  loggedOvertimeHrs: number;
  weekdayRatio: number;
  weekendRatio: number;
}> {
  const targetMap = buildTargetLookup(allTargets);
  const depts = Array.from(new Set(filtered.dailyOps.map((r) => r.department)));

  return depts
    .map((dept) => {
      const ops = filtered.dailyOps.filter((r) => r.department === dept);
      const t = targetMap.get(dept);
      const tgt = t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22;
      const wkday = ops.filter((r) => !r.isWeekend);
      const wkend = ops.filter((r) => r.isWeekend);

      const sumDeficit = (arr: DailyOperation[]) =>
        arr.reduce(
          (s, r) => s + Math.max(0, tgt - (r.doctorsOnDuty + r.nursesOnDuty)) * SHIFT_HOURS,
          0
        );

      return {
        department: dept,
        weekdayDeficitHrs: Math.round(sumDeficit(wkday)),
        weekendDeficitHrs: Math.round(sumDeficit(wkend)),
        loggedOvertimeHrs: Math.round(ops.reduce((s, r) => s + r.overtimeHoursLogged, 0)),
        weekdayRatio:
          wkday.length > 0
            ? Number((wkday.reduce((s, r) => s + r.patientToStaffRatio, 0) / wkday.length).toFixed(2))
            : 0,
        weekendRatio:
          wkend.length > 0
            ? Number((wkend.reduce((s, r) => s + r.patientToStaffRatio, 0) / wkend.length).toFixed(2))
            : 0,
      };
    })
    .sort((a, b) => b.weekendDeficitHrs + b.weekdayDeficitHrs - (a.weekendDeficitHrs + a.weekdayDeficitHrs));
}

export function generateNarrativeInsights(
  kpis: ExecutiveKpis,
  deptMetrics: DepartmentMetrics[],
  heatmapPeak: { day: string; hour: number; count: number } | null
): NarrativeInsight[] {
  if (deptMetrics.length === 0) return [];

  const slowestDept = [...deptMetrics].sort((a, b) => b.avgWaitTime - a.avgWaitTime)[0];
  const busiestOccDept = [...deptMetrics].sort((a, b) => b.avgOccupancy - a.avgOccupancy)[0];
  const highestDeficitDept = [...deptMetrics].sort(
    (a, b) => b.staffingDeficitHours - a.staffingDeficitHours
  )[0];
  const topEffDept = [...deptMetrics].sort((a, b) => b.avgEfficiency - a.avgEfficiency)[0];

  const weekendWaitDelta = Number((kpis.weekendAvgWait - kpis.weekdayAvgWait).toFixed(1));
  const peakHourStr = heatmapPeak
    ? `${heatmapPeak.day}s around ${String(heatmapPeak.hour).padStart(2, '0')}:00 (${heatmapPeak.count} arrivals)`
    : 'weekday midday hours';

  return [
    {
      id: 'insight-demand',
      category: 'Demand',
      headline: `${slowestDept.department} leads wait-time pressure at ${slowestDept.avgWaitTime} min average`,
      body: `Across the active date range, patient arrivals peak on ${peakHourStr}. ${slowestDept.department} recorded ${slowestDept.totalAdmissions.toLocaleString()} admissions with an average daily wait of ${slowestDept.avgWaitTime} minutes.`,
      recommendation: `Stagger triage intake and flex float nursing coverage 1 hour prior to peak ${heatmapPeak ? heatmapPeak.day : 'midday'} arrival windows.`,
    },
    {
      id: 'insight-staffing',
      category: 'Staffing',
      headline: `Weekend staffing drops widen wait times by ${weekendWaitDelta > 0 ? '+' : ''}${weekendWaitDelta} minutes`,
      body: `Patient-to-staff ratios climb from ${kpis.weekdayAvgRatio} on weekdays to ${kpis.weekendAvgRatio} on weekends, with ${kpis.understaffedShiftPct}% of shifts running below clinical targets. ${highestDeficitDept.department} carries the largest gap (${highestDeficitDept.staffingDeficitHours.toLocaleString()} deficit staff-hours).`,
      recommendation: `Rebalance ${highestDeficitDept.department} weekend rosters using locum/part-time float pools and audit zero-logged overtime timekeeping.`,
    },
    {
      id: 'insight-capacity',
      category: 'Capacity',
      headline: `${kpis.spikeShiftCount.toLocaleString()} department-days crossed the ≥90% bed saturation threshold`,
      body: `Hospital-wide bed utilization averaged ${kpis.avgBedOccupancyPct}%, led by ${busiestOccDept.department} at ${busiestOccDept.avgOccupancy}% (${busiestOccDept.spikeDays} surge days peaking at ${busiestOccDept.peakOccupancy}%).`,
      recommendation: `Trigger automated discharge-planning huddles whenever ${busiestOccDept.department} exceeds 85% occupancy to protect emergency admission throughput.`,
    },
    {
      id: 'insight-efficiency',
      category: 'Efficiency',
      headline: `${topEffDept.department} sets the efficiency benchmark at ${topEffDept.avgEfficiency}/100`,
      body: `Overall operational efficiency stands at ${kpis.avgEfficiencyScore}/100 with a ${kpis.avgSatisfaction}/5.0 patient satisfaction average and ${kpis.readmissionRatePct}% 30-day readmission rate across ${kpis.totalAdmissions.toLocaleString()} encounters.`,
      recommendation: `Replicate ${topEffDept.department}'s shift-to-demand alignment practices across lower-scoring high-acuity wards.`,
    },
  ];
}

export function formatCurrencyNGN(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `₦${(amount / 1_000_000_000).toFixed(2)}B`;
  }
  if (amount >= 1_000_000) {
    return `₦${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `₦${(amount / 1_000).toFixed(0)}K`;
  }
  return `₦${Math.round(amount).toLocaleString()}`;
}

export function exportExecutiveCsv(
  deptMetrics: DepartmentMetrics[],
  filters: GlobalFilters
): void {
  const headers = [
    'Department',
    'Total Admissions',
    'Patients Handled',
    'Avg Wait Time (min)',
    'Avg Bed Occupancy (%)',
    'Peak Occupancy (%)',
    'Surge Days (>=90%)',
    'Avg Patient-to-Staff Ratio',
    'Efficiency Score',
    'Logged Overtime Hrs',
    'Staffing Deficit Hrs',
    'Avg Satisfaction (/5)',
    '30-Day Readmission (%)',
    'Treatment Cost Total (NGN)',
  ];

  const rows = deptMetrics.map((d) => [
    d.department,
    d.totalAdmissions,
    d.totalPatientsHandled,
    d.avgWaitTime,
    d.avgOccupancy,
    d.peakOccupancy,
    d.spikeDays,
    d.avgPatientToStaff,
    d.avgEfficiency,
    d.loggedOvertimeHours,
    d.staffingDeficitHours,
    d.avgSatisfaction,
    d.readmissionRate,
    d.totalRevenueNGN,
  ]);

  const csvContent = [
    `# MedOps Analytics Executive Summary | Scope: ${filters.department} | Period: ${filters.startDate} to ${filters.endDate}`,
    headers.join(','),
    ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `medops-executive-summary-${filters.startDate}-to-${filters.endDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
