import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, BedDouble, CalendarRange, TrendingUp, Users } from 'lucide-react';
import { ForecastMetric, ForecastSummary, GlobalFilters } from '../types/hospital';
import {
  aggregateSeriesForChart,
  DailySeriesPoint,
  UnderstaffedAlertRow,
} from '../utils/analytics';
import { KpiCard } from './KpiCard';
import { SectionHeader } from './SectionHeader';

interface BottlenecksForecastViewProps {
  dailySeries: DailySeriesPoint[];
  understaffedAlerts: UnderstaffedAlertRow[];
  forecast: ForecastSummary;
  forecastDays: number;
  forecastMetric: ForecastMetric;
  onChangeForecastDays: (days: number) => void;
  onChangeForecastMetric: (metric: ForecastMetric) => void;
  filters: GlobalFilters;
}

const METRIC_META: Record<
  ForecastMetric,
  { label: string; unit: string; shortDesc: string }
> = {
  demand: {
    label: 'Patient Demand',
    unit: 'pts/day',
    shortDesc: 'Projected daily patients handled',
  },
  occupancy: {
    label: 'Bed Occupancy',
    unit: '%',
    shortDesc: 'Projected bed utilization rate',
  },
  staffing: {
    label: 'Staffing Needs',
    unit: 'clinicians/day',
    shortDesc: 'Required clinical staff vs. baseline schedule',
  },
};

export function BottlenecksForecastView({
  dailySeries,
  understaffedAlerts,
  forecast,
  forecastDays,
  forecastMetric,
  onChangeForecastDays,
  onChangeForecastMetric,
  filters,
}: BottlenecksForecastViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'All' | 'Critical' | 'High' | 'Elevated'>(
    'All'
  );

  const occupancySeries = useMemo(
    () => aggregateSeriesForChart(dailySeries, 60),
    [dailySeries]
  );

  const filteredAlerts = useMemo(() => {
    if (severityFilter === 'All') return understaffedAlerts;
    return understaffedAlerts.filter((a) => a.severity === severityFilter);
  }, [understaffedAlerts, severityFilter]);

  const meta = METRIC_META[forecastMetric];
  const criticalCount = understaffedAlerts.filter((a) => a.severity === 'Critical').length;

  // Build confidence band base + span for stacked Recharts Area rendering
  const forecastChartData = useMemo(
    () =>
      forecast.points.map((p) => ({
        ...p,
        bandBase: p.lowerBound,
        bandSpan:
          p.upperBound !== null && p.lowerBound !== null
            ? Number(Math.max(0, p.upperBound - p.lowerBound).toFixed(1))
            : null,
      })),
    [forecast.points]
  );

  return (
    <div className="space-y-12">
      <SectionHeader
        number="04"
        eyebrowLabel="Bottlenecks & Forecasting"
        title="Capacity Bottlenecks & Resource Forecasting"
        subtitle={`Identifying bed saturation surges, understaffed clinical shifts, and ${forecastDays}-day statistical projections for ${filters.department === 'All' ? 'hospital-wide operations' : filters.department}.`}
      />

      {/* 4 Alternating Teal Forecast & Bottleneck KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          index={0}
          icon={<TrendingUp className="w-5 h-5" />}
          title={`Projected ${meta.label} (Est.)`}
          value={`${forecast.avgProjected}${forecastMetric === 'occupancy' ? '%' : ''}`}
          description={`Historical avg: ${forecast.avgHistorical}${forecastMetric === 'occupancy' ? '%' : ''} · Weekly slope: ${forecast.trendSlopePerWeek > 0 ? '+' : ''}${forecast.trendSlopePerWeek}`}
          footnote={`Estimate over next ${forecast.horizonDays} days`}
        />
        <KpiCard
          index={1}
          icon={<CalendarRange className="w-5 h-5" />}
          title="Projected Peak (Est.)"
          value={`${forecast.peakProjected}${forecastMetric === 'occupancy' ? '%' : ''}`}
          description={`Expected peak date: ${forecast.peakProjectedDate || 'N/A'} (${meta.unit}).`}
          footnote="Upper confidence band shown on chart"
        />
        <KpiCard
          index={2}
          icon={<AlertTriangle className="w-5 h-5" />}
          title="Understaffed Shift Alerts"
          value={understaffedAlerts.length.toLocaleString()}
          description={`${criticalCount} critical shifts combining severe staffing deficits with high bed pressure.`}
          footnote="Top 40 highest-risk shifts ranked below"
        />
        <KpiCard
          index={3}
          icon={<Users className="w-5 h-5" />}
          title="Staffing Buffer Needed"
          value={
            forecastMetric === 'staffing'
              ? `+${forecast.recommendedExtraStaffPerDay} staff`
              : `${forecast.estimatedSpikeDays} days`
          }
          description={
            forecastMetric === 'staffing'
              ? `${forecast.staffingShortfallDays} projected days exceed current scheduled clinical baseline.`
              : `Projected surge days exceeding high-utilization alert threshold in next ${forecast.horizonDays}d.`
          }
          footnote="Statistical estimate for roster planning"
        />
      </div>

      {/* Interactive Forecast Studio */}
      <section className="rounded-md border border-gray-200 bg-white p-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#02808F]">
              <span>Forward Projection</span>
              <span aria-hidden="true">·</span>
              <span>Statistical Estimate</span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
              {forecast.horizonDays}-Day {meta.label} Forecast
            </h2>
            <p className="text-xs italic text-[#6B7280] mt-0.5">
              {forecast.modelName} — Historical actuals (solid) + projected estimates (dashed) with shaded 90% confidence band.
            </p>
          </div>

          {/* Interactive Controls: Metric Selector + Horizon Slider */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex rounded-md border border-gray-200 p-0.5 bg-gray-50">
              {(['demand', 'occupancy', 'staffing'] as ForecastMetric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeForecastMetric(m)}
                  className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors whitespace-nowrap ${
                    forecastMetric === m
                      ? 'bg-[#02808F] text-white'
                      : 'text-[#1B1B2F] hover:text-[#02808F]'
                  }`}
                >
                  {METRIC_META[m].label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="horizon-slider"
                className="text-xs font-semibold text-[#1B1B2F] whitespace-nowrap tabular-nums"
              >
                Horizon: {forecastDays}d
              </label>
              <input
                id="horizon-slider"
                type="range"
                min={7}
                max={30}
                value={forecastDays}
                onChange={(e) => onChangeForecastDays(Number(e.target.value))}
                className="w-28 accent-[#00A795] cursor-pointer"
              />
              <div className="hidden sm:flex items-center gap-1">
                {[7, 14, 21, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onChangeForecastDays(d)}
                    className={`px-2 py-1 rounded text-[11px] font-mono ${
                      forecastDays === d
                        ? 'bg-[#0A2E36] text-white'
                        : 'text-[#6B7280] hover:bg-gray-100'
                    }`}
                  >
                    {d}d
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="h-[340px] w-full mt-5">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={forecastChartData}
              margin={{ top: 12, right: 20, left: 0, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                tickLine={false}
              />
              <YAxis
                unit={forecastMetric === 'occupancy' ? '%' : ''}
                domain={forecastMetric === 'occupancy' ? [20, 100] : ['auto', 'auto']}
                tick={{ fontSize: 11, fill: '#6B7280' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A2E36',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
                formatter={(value, name) => {
                  const label = String(name ?? '');
                  if (label === 'bandBase' || value === null || value === undefined) {
                    return ['', ''];
                  }
                  const suffix = forecastMetric === 'occupancy' ? '%' : '';
                  if (label === 'bandSpan') return ['±90% CI Band', 'Confidence Interval'];
                  return [`${value}${suffix}`, label];
                }}
              />

              {/* Confidence Interval Shaded Band */}
              <Area
                type="monotone"
                dataKey="bandBase"
                stackId="ci"
                stroke="none"
                fill="transparent"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="bandSpan"
                stackId="ci"
                stroke="none"
                fill="#00A795"
                fillOpacity={0.18}
                isAnimationActive={false}
              />

              {forecastMetric === 'occupancy' ? (
                <ReferenceLine
                  y={85}
                  stroke="#0A2E36"
                  strokeDasharray="4 4"
                  label={{
                    value: '85% Bottleneck Alert',
                    position: 'insideTopRight',
                    fill: '#0A2E36',
                    fontSize: 11,
                  }}
                />
              ) : null}

              {forecastMetric === 'staffing' ? (
                <Line
                  type="monotone"
                  dataKey="baselineTarget"
                  name="Scheduled Baseline Staff"
                  stroke="#0A2E36"
                  strokeWidth={1.6}
                  strokeDasharray="3 3"
                  dot={false}
                />
              ) : null}

              <Line
                type="monotone"
                dataKey="actual"
                name="Historical Actual"
                stroke="#02808F"
                strokeWidth={2.4}
                dot={false}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                name="Projected Estimate"
                stroke="#00A795"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 2.5, fill: '#00A795' }}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
          <span>
            <strong className="text-[#1B1B2F]">Estimate Notice:</strong> Projections are statistical estimates derived from recent historical trends and day-of-week seasonality, not guaranteed outcomes.
          </span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 bg-[#02808F]" />
              Historical Actual
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-4 h-0.5 border-t-2 border-dashed border-[#00A795]" />
              Projected Estimate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#00A795]/25" />
              90% Confidence Band
            </span>
          </div>
        </div>
      </section>

      {/* Bed Occupancy Trend with Spike Highlighting */}
      <section className="rounded-md border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
              Bed Occupancy Trend & Saturation Spikes
            </h2>
            <p className="text-xs italic text-[#6B7280] mt-0.5">
              Highlighting dates where aggregate occupancy exceeded 85% or any unit reached ≥95% saturation
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[#0A2E36] font-medium">
            <BedDouble className="w-4 h-4 text-[#02808F]" />
            <span>Dark navy dots mark saturation spike periods</span>
          </div>
        </div>

        <div className="h-[290px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={occupancySeries}
              margin={{ top: 10, right: 16, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="occGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#02808F" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#02808F" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} />
              <YAxis
                unit="%"
                domain={[30, 100]}
                tick={{ fontSize: 11, fill: '#6B7280' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A2E36',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <ReferenceLine
                y={85}
                stroke="#0A2E36"
                strokeDasharray="4 4"
                label={{
                  value: '85% High Load',
                  position: 'insideTopRight',
                  fill: '#0A2E36',
                  fontSize: 11,
                }}
              />
              <Area
                type="monotone"
                dataKey="bedOccupancy"
                name="Bed Occupancy %"
                stroke="#02808F"
                strokeWidth={2}
                fill="url(#occGrad)"
                dot={(props: {
                  cx?: number;
                  cy?: number;
                  payload?: DailySeriesPoint;
                  index?: number;
                }) => {
                  if (!props.payload?.isSpike || props.cx === undefined || props.cy === undefined) {
                    return <g key={props.index} />;
                  }
                  return (
                    <circle
                      key={props.index}
                      cx={props.cx}
                      cy={props.cy}
                      r={4}
                      fill="#0A2E36"
                      stroke="#FFFFFF"
                      strokeWidth={1.5}
                    />
                  );
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Understaffed-Shift Alerts Table */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F]">
              Operational Bottleneck Log
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
              Understaffed-Shift Alerts
            </h2>
            <p className="text-sm italic text-[#6B7280] mt-1">
              Shifts with significant clinical staffing shortfalls paired with occupancy and wait-time strain.
            </p>
          </div>

          <div className="inline-flex rounded-md border border-gray-200 p-0.5 bg-gray-50">
            {(['All', 'Critical', 'High', 'Elevated'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSeverityFilter(level)}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  severityFilter === level
                    ? 'bg-[#0A2E36] text-white'
                    : 'text-[#6B7280] hover:text-[#1B1B2F]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-gray-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0A2E36] text-white text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-3 font-semibold">Day</th>
                <th className="py-3.5 px-3 font-semibold">Department</th>
                <th className="py-3.5 px-3 font-semibold text-right">On-Duty / Target</th>
                <th className="py-3.5 px-3 font-semibold text-right">Deficit</th>
                <th className="py-3.5 px-3 font-semibold text-right">Occupancy</th>
                <th className="py-3.5 px-3 font-semibold text-right">Avg Wait</th>
                <th className="py-3.5 px-4 font-semibold text-right">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-sm text-[#6B7280]">
                    No understaffed shifts match the selected severity filter in this date range.
                  </td>
                </tr>
              ) : (
                filteredAlerts.slice(0, 20).map((row, idx) => (
                  <tr key={`${row.date}-${row.department}-${idx}`} className="hover:bg-gray-50">
                    <td className="py-3 px-4 font-mono text-xs text-[#1B1B2F] tabular-nums whitespace-nowrap">
                      {row.date}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#6B7280] whitespace-nowrap">
                      {row.dayOfWeek}
                      {row.isWeekend ? ' (Wknd)' : ''}
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#1B1B2F] whitespace-nowrap">
                      {row.department}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                      {row.actualClinical} / {row.targetClinical}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums font-bold text-[#02808F]">
                      -{row.deficitStaff}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                      {row.bedOccupancyRate}%
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                      {row.avgWaitTimeMinutes}m
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${
                          row.severity === 'Critical'
                            ? 'text-[#0A2E36]'
                            : row.severity === 'High'
                              ? 'text-[#02808F]'
                              : 'text-[#00A795]'
                        }`}
                      >
                        {row.severity}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
