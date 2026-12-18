import {
  ForecastMetric,
  ForecastSummary,
  GlobalFilters,
  HospitalDatasetBundle,
} from '../types/hospital';
import {
  computeArrivalHeatmap,
  computeDepartmentMetrics,
  computeExecutiveKpis,
  computeShiftBreakdown,
  computeUnderstaffedAlerts,
  filterHospitalData,
} from './analytics';

export interface GroundedAiContext {
  activeFilters: GlobalFilters;
  datasetScope: {
    sourceLabel: string;
    totalDailyRecords: number;
    filteredDailyRecords: number;
    totalEncounterRecords: number;
    filteredEncounterRecords: number;
    totalStaffRostered: number;
    departments: string[];
    fullDateRange: { min: string; max: string };
  };
  kpis: ReturnType<typeof computeExecutiveKpis>;
  departmentBreakdown: Array<{
    department: string;
    admissions: number;
    patientsHandled: number;
    avgWaitMin: number;
    avgOccupancyPct: number;
    peakOccupancyPct: number;
    spikeDays90Plus: number;
    avgPatientToStaff: number;
    efficiencyScore: number;
    loggedOvertimeHrs: number;
    staffingDeficitHrs: number;
    understaffedShifts: number;
    targetClinicalStaff: number;
    avgActualClinicalStaff: number;
    totalBeds: number;
    rosteredStaff: number;
    avgSatisfaction: number;
    readmissionRatePct: number;
    revenueNGN: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    admissions: number;
    avgDailyHandled: number;
    avgWaitMin: number;
    avgOccupancyPct: number;
    efficiencyScore: number;
    deficitHours: number;
  }>;
  weekdayVsWeekend: Array<{
    department: string;
    weekdayDeficitHrs: number;
    weekendDeficitHrs: number;
    loggedOvertimeHrs: number;
    weekdayRatio: number;
    weekendRatio: number;
  }>;
  peakArrivalWindow: { day: string; hour: number; count: number } | null;
  topDiagnoses: Array<{ diagnosis: string; count: number; avgCostNGN: number }>;
  insuranceMix: Array<{ insurance: string; count: number; pct: number }>;
  rosterMix: {
    byRole: Record<string, number>;
    byEmploymentType: Record<string, number>;
    avgYearsExperience: number;
  };
  topBottleneckShifts: Array<{
    date: string;
    dayOfWeek: string;
    department: string;
    deficitStaff: number;
    bedOccupancyRate: number;
    avgWaitTimeMinutes: number;
    severity: string;
  }>;
  currentForecast: {
    metric: ForecastMetric;
    horizonDays: number;
    department: string;
    modelName: string;
    avgHistorical: number;
    avgProjected: number;
    peakProjected: number;
    peakProjectedDate: string;
    trendSlopePerWeek: number;
    estimatedSpikeDays: number;
    staffingShortfallDays: number;
    recommendedExtraStaffPerDay: number;
  };
  dataQualityNotes: Array<{ severity: string; title: string; detail: string }>;
}

export function buildGroundedAiContext(
  bundle: HospitalDatasetBundle,
  filters: GlobalFilters,
  currentForecast: ForecastSummary
): GroundedAiContext {
  const filtered = filterHospitalData(bundle, filters);
  const kpis = computeExecutiveKpis(filtered, bundle.targets);
  const deptMetrics = computeDepartmentMetrics(filtered, bundle.targets);
  const shiftBreakdown = computeShiftBreakdown(filtered, bundle.targets);
  const heatmap = computeArrivalHeatmap(filtered.encounters);
  const topAlerts = computeUnderstaffedAlerts(filtered, bundle.targets, 8);

  // Full date range across entire dataset
  const allDates = bundle.dailyOps.map((r) => r.date).sort();
  const minDate = allDates[0] ?? filters.startDate;
  const maxDate = allDates[allDates.length - 1] ?? filters.endDate;

  // Monthly trends from filtered dailyOps
  const monthBuckets = new Map<
    string,
    {
      admissions: number;
      handledSum: number;
      days: Set<string>;
      waitSum: number;
      occSum: number;
      effSum: number;
      count: number;
      deficitHrs: number;
    }
  >();

  const targetLookup = new Map(bundle.targets.map((t) => [t.department, t]));

  for (const r of filtered.dailyOps) {
    const ym = r.date.slice(0, 7);
    const b = monthBuckets.get(ym) ?? {
      admissions: 0,
      handledSum: 0,
      days: new Set<string>(),
      waitSum: 0,
      occSum: 0,
      effSum: 0,
      count: 0,
      deficitHrs: 0,
    };
    const t = targetLookup.get(r.department);
    const tgt = t ? t.doctorsPerShiftTarget + t.nursesPerShiftTarget : 22;
    b.admissions += r.patientsAdmitted;
    b.handledSum += r.patientsHandledTotal;
    b.days.add(r.date);
    b.waitSum += r.avgWaitTimeMinutes;
    b.occSum += r.bedOccupancyRate;
    b.effSum += r.operationalEfficiencyScore;
    b.count += 1;
    b.deficitHrs += Math.max(0, tgt - (r.doctorsOnDuty + r.nursesOnDuty)) * 8;
    monthBuckets.set(ym, b);
  }

  const monthlyTrends = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, b]) => ({
      month,
      admissions: b.admissions,
      avgDailyHandled: Number((b.handledSum / Math.max(1, b.days.size)).toFixed(1)),
      avgWaitMin: Number((b.waitSum / Math.max(1, b.count)).toFixed(1)),
      avgOccupancyPct: Number((b.occSum / Math.max(1, b.count)).toFixed(1)),
      efficiencyScore: Number((b.effSum / Math.max(1, b.count)).toFixed(1)),
      deficitHours: Math.round(b.deficitHrs),
    }));

  // Top diagnoses
  const diagMap = new Map<string, { count: number; costSum: number }>();
  for (const e of filtered.encounters) {
    const prev = diagMap.get(e.diagnosisCategory) ?? { count: 0, costSum: 0 };
    prev.count += 1;
    prev.costSum += e.treatmentCostNGN;
    diagMap.set(e.diagnosisCategory, prev);
  }
  const topDiagnoses = Array.from(diagMap.entries())
    .map(([diagnosis, d]) => ({
      diagnosis,
      count: d.count,
      avgCostNGN: Math.round(d.costSum / d.count),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Insurance mix
  const insMap = new Map<string, number>();
  for (const e of filtered.encounters) {
    insMap.set(e.insuranceType, (insMap.get(e.insuranceType) ?? 0) + 1);
  }
  const totalEnc = Math.max(1, filtered.encounters.length);
  const insuranceMix = Array.from(insMap.entries())
    .map(([insurance, count]) => ({
      insurance,
      count,
      pct: Number(((count / totalEnc) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  // Staff roster summary
  const byRole: Record<string, number> = {};
  const byEmploymentType: Record<string, number> = {};
  let expSum = 0;
  for (const s of filtered.staff) {
    byRole[s.role] = (byRole[s.role] ?? 0) + 1;
    byEmploymentType[s.employmentType] = (byEmploymentType[s.employmentType] ?? 0) + 1;
    expSum += s.yearsExperience;
  }

  return {
    activeFilters: filters,
    datasetScope: {
      sourceLabel: bundle.sourceLabel,
      totalDailyRecords: bundle.dailyOps.length,
      filteredDailyRecords: filtered.dailyOps.length,
      totalEncounterRecords: bundle.encounters.length,
      filteredEncounterRecords: filtered.encounters.length,
      totalStaffRostered: filtered.staff.length,
      departments: bundle.targets.map((t) => t.department),
      fullDateRange: { min: minDate, max: maxDate },
    },
    kpis,
    departmentBreakdown: deptMetrics.map((d) => ({
      department: d.department,
      admissions: d.totalAdmissions,
      patientsHandled: d.totalPatientsHandled,
      avgWaitMin: d.avgWaitTime,
      avgOccupancyPct: d.avgOccupancy,
      peakOccupancyPct: d.peakOccupancy,
      spikeDays90Plus: d.spikeDays,
      avgPatientToStaff: d.avgPatientToStaff,
      efficiencyScore: d.avgEfficiency,
      loggedOvertimeHrs: d.loggedOvertimeHours,
      staffingDeficitHrs: d.staffingDeficitHours,
      understaffedShifts: d.understaffedShifts,
      targetClinicalStaff: d.targetClinicalStaff,
      avgActualClinicalStaff: d.avgActualClinicalStaff,
      totalBeds: d.totalBeds,
      rosteredStaff: d.rosteredStaff,
      avgSatisfaction: d.avgSatisfaction,
      readmissionRatePct: d.readmissionRate,
      revenueNGN: d.totalRevenueNGN,
    })),
    monthlyTrends,
    weekdayVsWeekend: shiftBreakdown,
    peakArrivalWindow: heatmap.peakSlot,
    topDiagnoses,
    insuranceMix,
    rosterMix: {
      byRole,
      byEmploymentType,
      avgYearsExperience:
        filtered.staff.length > 0
          ? Number((expSum / filtered.staff.length).toFixed(1))
          : 0,
    },
    topBottleneckShifts: topAlerts.map((a) => ({
      date: a.date,
      dayOfWeek: a.dayOfWeek,
      department: a.department,
      deficitStaff: a.deficitStaff,
      bedOccupancyRate: a.bedOccupancyRate,
      avgWaitTimeMinutes: a.avgWaitTimeMinutes,
      severity: a.severity,
    })),
    currentForecast: {
      metric: currentForecast.metric,
      horizonDays: currentForecast.horizonDays,
      department: currentForecast.department,
      modelName: currentForecast.modelName,
      avgHistorical: currentForecast.avgHistorical,
      avgProjected: currentForecast.avgProjected,
      peakProjected: currentForecast.peakProjected,
      peakProjectedDate: currentForecast.peakProjectedDate,
      trendSlopePerWeek: currentForecast.trendSlopePerWeek,
      estimatedSpikeDays: currentForecast.estimatedSpikeDays,
      staffingShortfallDays: currentForecast.staffingShortfallDays,
      recommendedExtraStaffPerDay: currentForecast.recommendedExtraStaffPerDay,
    },
    dataQualityNotes: bundle.qualityNotes.map((n) => ({
      severity: n.severity,
      title: n.title,
      detail: n.detail,
    })),
  };
}
