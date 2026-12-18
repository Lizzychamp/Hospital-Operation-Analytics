import {
  DepartmentTarget,
  ForecastMetric,
  ForecastPoint,
  ForecastSummary,
} from '../types/hospital';
import { DailySeriesPoint } from './analytics';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function addDaysISO(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function getDayOfWeekIndex(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

function formatShortLabel(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${MONTH_NAMES[Number(m) - 1]} ${Number(d)}`;
}

/**
 * Explainable time-series forecaster combining:
 * 1. Linear trend regression on recent history (up to 90 days)
 * 2. Day-of-week seasonal additive adjustments
 * 3. Exponentially smoothed level anchor
 * 4. Empirical residual standard deviation for 95% confidence bands
 */
export function generateHospitalForecast(
  dailySeries: DailySeriesPoint[],
  targets: DepartmentTarget[],
  department: string,
  metric: ForecastMetric,
  horizonDays: number
): ForecastSummary {
  const clampedHorizon = Math.max(7, Math.min(30, Math.round(horizonDays)));

  if (dailySeries.length === 0) {
    return {
      metric,
      horizonDays: clampedHorizon,
      department,
      modelName: 'Damped Linear Trend + Day-of-Week Seasonality',
      points: [],
      avgHistorical: 0,
      avgProjected: 0,
      peakProjected: 0,
      peakProjectedDate: '',
      trendSlopePerWeek: 0,
      estimatedSpikeDays: 0,
      staffingShortfallDays: 0,
      recommendedExtraStaffPerDay: 0,
    };
  }

  // Use up to last 90 days for training, and display last 28 historical days on chart
  const trainSlice = dailySeries.slice(-90);
  const displayHistorySlice = dailySeries.slice(-Math.min(30, dailySeries.length));

  // Target staffing ratio baseline: target clinical staff across active departments
  const targetClinicalSum =
    targets.length > 0
      ? targets.reduce((s, t) => s + t.doctorsPerShiftTarget + t.nursesPerShiftTarget, 0)
      : dailySeries[dailySeries.length - 1].targetClinicalStaff;

  // Safe target patient-to-staff ratio for required staffing calculation
  const safeRatio = department === 'Emergency' ? 0.65 : 0.72;

  const extractValue = (p: DailySeriesPoint): number => {
    if (metric === 'demand') return p.patientsHandled;
    if (metric === 'occupancy') return p.bedOccupancy;
    // Required clinical staff relative to demand (at safe patient-to-staff ratio)
    return Number((p.patientsHandled / safeRatio).toFixed(1));
  };

  const trainValues = trainSlice.map(extractValue);
  const n = trainValues.length;

  // Ordinary least squares linear regression y = a + b*x
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += trainValues[i];
    sumXY += i * trainValues[i];
    sumX2 += i * i;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  const denom = sumX2 - n * meanX * meanX;
  const rawSlope = denom !== 0 ? (sumXY - n * meanX * meanY) / denom : 0;
  // Dampen slope slightly to avoid runaway projections on short windows
  const slope = rawSlope * 0.65;
  const intercept = meanY - slope * meanX;

  // Compute Day-of-Week seasonal offsets from detrended residuals
  const dowResiduals: number[][] = Array.from({ length: 7 }, () => []);
  const allResiduals: number[] = [];

  for (let i = 0; i < n; i++) {
    const trendVal = intercept + slope * i;
    const res = trainValues[i] - trendVal;
    const dow = getDayOfWeekIndex(trainSlice[i].date);
    dowResiduals[dow].push(res);
  }

  const dowEffect = dowResiduals.map((arr) =>
    arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 0
  );

  for (let i = 0; i < n; i++) {
    const dow = getDayOfWeekIndex(trainSlice[i].date);
    const fitted = intercept + slope * i + dowEffect[dow];
    allResiduals.push(trainValues[i] - fitted);
  }

  // Empirical residual standard deviation
  const variance =
    allResiduals.reduce((s, r) => s + r * r, 0) / Math.max(1, allResiduals.length - 2);
  const stdDev = Math.sqrt(variance);

  // Exponentially smoothed recent anchor (alpha = 0.25)
  let ema = trainValues[0];
  for (let i = 1; i < n; i++) {
    ema = 0.25 * trainValues[i] + 0.75 * ema;
  }
  const lastTrend = intercept + slope * (n - 1);
  const anchorLevel = 0.65 * lastTrend + 0.35 * ema;

  // Average scheduled weekend vs weekday staffing for staffing comparison
  const weekdayStaffAvg =
    trainSlice
      .filter((p) => {
        const d = getDayOfWeekIndex(p.date);
        return d !== 0 && d !== 6;
      })
      .reduce((s, p) => s + p.actualClinicalStaff, 0) /
    Math.max(
      1,
      trainSlice.filter((p) => {
        const d = getDayOfWeekIndex(p.date);
        return d !== 0 && d !== 6;
      }).length
    );

  const weekendStaffAvg =
    trainSlice
      .filter((p) => {
        const d = getDayOfWeekIndex(p.date);
        return d === 0 || d === 6;
      })
      .reduce((s, p) => s + p.actualClinicalStaff, 0) /
    Math.max(
      1,
      trainSlice.filter((p) => {
        const d = getDayOfWeekIndex(p.date);
        return d === 0 || d === 6;
      }).length
    );

  const points: ForecastPoint[] = [];

  for (const p of displayHistorySlice) {
    const actualVal = extractValue(p);
    points.push({
      date: p.date,
      label: p.label,
      actual: Number(actualVal.toFixed(1)),
      forecast: null,
      lowerBound: null,
      upperBound: null,
      baselineTarget: metric === 'staffing' ? p.actualClinicalStaff : metric === 'occupancy' ? 85 : null,
      isSpike: metric === 'occupancy' ? actualVal >= 85 : false,
    });
  }

  // Bridge last actual point into forecast line for visual continuity
  const lastActualPoint = points[points.length - 1];
  if (lastActualPoint && lastActualPoint.actual !== null) {
    lastActualPoint.forecast = lastActualPoint.actual;
    lastActualPoint.lowerBound = lastActualPoint.actual;
    lastActualPoint.upperBound = lastActualPoint.actual;
  }

  const lastDate = dailySeries[dailySeries.length - 1].date;
  let projectedSum = 0;
  let peakProjected = -Infinity;
  let peakProjectedDate = '';
  let estimatedSpikeDays = 0;
  let staffingShortfallDays = 0;
  let extraStaffTotal = 0;

  for (let step = 1; step <= clampedHorizon; step++) {
    const nextDate = addDaysISO(lastDate, step);
    const dow = getDayOfWeekIndex(nextDate);
    const isWeekend = dow === 0 || dow === 6;

    // Horizon uncertainty grows modestly with sqrt(step)
    const rawForecast = anchorLevel + slope * step + dowEffect[dow];
    const margin = 1.65 * stdDev * Math.sqrt(1 + step * 0.045);

    const clampMetric = (v: number): number => {
      if (metric === 'occupancy') return Number(Math.max(15, Math.min(100, v)).toFixed(1));
      return Number(Math.max(1, v).toFixed(1));
    };

    const forecastVal = clampMetric(rawForecast);
    const lowerBound = clampMetric(rawForecast - margin);
    const upperBound = clampMetric(rawForecast + margin);

    const expectedScheduled = isWeekend ? weekendStaffAvg : weekdayStaffAvg;
    const baselineTarget =
      metric === 'staffing'
        ? Number((expectedScheduled || targetClinicalSum).toFixed(1))
        : metric === 'occupancy'
          ? 85
          : null;

    const isSpike =
      metric === 'occupancy'
        ? forecastVal >= 85 || upperBound >= 92
        : metric === 'staffing'
          ? forecastVal > (expectedScheduled || targetClinicalSum)
          : forecastVal > meanY * 1.12;

    if (metric === 'occupancy' && forecastVal >= 85) estimatedSpikeDays++;
    if (metric === 'demand' && forecastVal > meanY * 1.1) estimatedSpikeDays++;
    if (metric === 'staffing' && forecastVal > expectedScheduled) {
      staffingShortfallDays++;
      extraStaffTotal += Math.max(0, forecastVal - expectedScheduled);
    }

    projectedSum += forecastVal;
    if (forecastVal > peakProjected) {
      peakProjected = forecastVal;
      peakProjectedDate = nextDate;
    }

    points.push({
      date: nextDate,
      label: formatShortLabel(nextDate),
      actual: null,
      forecast: forecastVal,
      lowerBound,
      upperBound,
      baselineTarget,
      isSpike,
    });
  }

  const avgProjected = Number((projectedSum / clampedHorizon).toFixed(1));
  const avgHistorical = Number(meanY.toFixed(1));

  return {
    metric,
    horizonDays: clampedHorizon,
    department,
    modelName: 'Damped Linear Trend + Day-of-Week Seasonality (90% CI)',
    points,
    avgHistorical,
    avgProjected,
    peakProjected: Number(peakProjected.toFixed(1)),
    peakProjectedDate,
    trendSlopePerWeek: Number((slope * 7).toFixed(2)),
    estimatedSpikeDays,
    staffingShortfallDays,
    recommendedExtraStaffPerDay:
      staffingShortfallDays > 0
        ? Math.ceil(extraStaffTotal / staffingShortfallDays)
        : 0,
  };
}
