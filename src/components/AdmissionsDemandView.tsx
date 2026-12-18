import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Clock, Flame, Users } from 'lucide-react';
import { GlobalFilters } from '../types/hospital';
import {
  aggregateSeriesForChart,
  DailySeriesPoint,
  DepartmentMetrics,
  ExecutiveKpis,
  HeatmapCell,
  ORDERED_DAYS,
} from '../utils/analytics';
import { KpiCard } from './KpiCard';
import { SectionHeader } from './SectionHeader';

interface AdmissionsDemandViewProps {
  kpis: ExecutiveKpis;
  dailySeries: DailySeriesPoint[];
  deptMetrics: DepartmentMetrics[];
  heatmapData: {
    cells: HeatmapCell[];
    maxCount: number;
    peakSlot: { day: string; hour: number; count: number } | null;
  };
  filters: GlobalFilters;
}

function heatmapCellColor(count: number, maxCount: number): string {
  if (count === 0 || maxCount === 0) return '#F3F6F7';
  const ratio = count / maxCount;
  if (ratio < 0.2) return '#D6F1EE';
  if (ratio < 0.4) return '#8ADBD1';
  if (ratio < 0.65) return '#00A795';
  if (ratio < 0.85) return '#02808F';
  return '#0A2E36';
}

export function AdmissionsDemandView({
  kpis,
  dailySeries,
  deptMetrics,
  heatmapData,
  filters,
}: AdmissionsDemandViewProps) {
  const [hoveredCell, setHoveredCell] = useState<HeatmapCell | null>(null);

  const chartSeries = useMemo(() => aggregateSeriesForChart(dailySeries, 52), [dailySeries]);

  const heatmapGrid = useMemo(() => {
    const byDay = new Map<string, HeatmapCell[]>();
    for (const day of ORDERED_DAYS) {
      byDay.set(day, []);
    }
    for (const cell of heatmapData.cells) {
      byDay.get(cell.day)?.push(cell);
    }
    return ORDERED_DAYS.map((day) => ({
      day,
      shortDay: day.slice(0, 3),
      hours: (byDay.get(day) ?? []).sort((a, b) => a.hour - b.hour),
    }));
  }, [heatmapData.cells]);

  const avgDailyHandled =
    dailySeries.length > 0
      ? Math.round(
          dailySeries.reduce((s, d) => s + d.patientsHandled, 0) / dailySeries.length
        )
      : 0;

  const peakSlotLabel = heatmapData.peakSlot
    ? `${heatmapData.peakSlot.day.slice(0, 3)} ${String(heatmapData.peakSlot.hour).padStart(
        2,
        '0'
      )}:00`
    : 'N/A';

  const topDept = deptMetrics[0];

  return (
    <div className="space-y-12">
      <SectionHeader
        number="02"
        eyebrowLabel="Admissions, Wait Times & Demand"
        title="Patient Flow & Service Demand"
        subtitle={`Arrival intensity, hourly demand patterns, and waiting time trends for ${filters.department === 'All' ? 'all 10 departments' : filters.department} (${filters.startDate} to ${filters.endDate}).`}
      />

      {/* 4 Alternating Teal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          index={0}
          icon={<Users className="w-5 h-5" />}
          title="Recorded Admissions"
          value={kpis.totalAdmissions.toLocaleString()}
          description={`Encounter volume captured across ${dailySeries.length} active operational days.`}
          footnote={`Top unit: ${topDept ? `${topDept.department} (${topDept.totalAdmissions})` : '—'}`}
        />
        <KpiCard
          index={1}
          icon={<Activity className="w-5 h-5" />}
          title="Avg Daily Demand"
          value={`${avgDailyHandled.toLocaleString()} pts`}
          description="Average daily total patients handled including active inpatient load."
          footnote={`Cumulative volume: ${kpis.totalPatientsHandled.toLocaleString()}`}
        />
        <KpiCard
          index={2}
          icon={<Clock className="w-5 h-5" />}
          title="Average Wait Time"
          value={`${kpis.avgWaitTimeMinutes} min`}
          description={`Weekdays average ${kpis.weekdayAvgWait} min; weekends climb to ${kpis.weekendAvgWait} min.`}
          footnote={`Delta: +${Number((kpis.weekendAvgWait - kpis.weekdayAvgWait).toFixed(1))} min on weekends`}
        />
        <KpiCard
          index={3}
          icon={<Flame className="w-5 h-5" />}
          title="Peak Arrival Window"
          value={peakSlotLabel}
          description={
            heatmapData.peakSlot
              ? `${heatmapData.peakSlot.count} arrivals concentrated in this single day-hour slot.`
              : 'Insufficient encounter timestamps in range.'
          }
          footnote="Based on encounter arrival timestamps"
        />
      </div>

      {/* Admissions & Demand Over Time */}
      <section className="rounded-md border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
              Admissions & Patients Handled Over Time
            </h2>
            <p className="text-xs italic text-[#6B7280] mt-0.5">
              Daily or weekly-bucketed patient volume showing seasonal peaks and inpatient throughput
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#02808F]" />
              Patients Handled (Avg/Day)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#00A795]" />
              New Admissions
            </span>
          </div>
        </div>

        <div className="h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
              <defs>
                <linearGradient id="handledFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#02808F" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#02808F" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="admitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00A795" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#00A795" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#6B7280' }}
                tickLine={false}
                axisLine={{ stroke: '#D1D5DB' }}
              />
              <YAxis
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
              <Area
                type="monotone"
                dataKey="patientsHandled"
                name="Patients Handled"
                stroke="#02808F"
                strokeWidth={2}
                fill="url(#handledFill)"
              />
              <Area
                type="monotone"
                dataKey="admissions"
                name="Admissions"
                stroke="#00A795"
                strokeWidth={2}
                fill="url(#admitFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Day-of-Week × Hour of Arrival Heatmap */}
      <section className="rounded-md border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
              Arrival Demand Heatmap (Day of Week × Hour of Arrival)
            </h2>
            <p className="text-xs italic text-[#6B7280] mt-0.5">
              Hover any cell to inspect exact admission count and average clinical wait time
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
            <span>Low</span>
            {['#F3F6F7', '#D6F1EE', '#8ADBD1', '#00A795', '#02808F', '#0A2E36'].map((c) => (
              <span
                key={c}
                className="w-4 h-3 rounded-xs border border-gray-200"
                style={{ backgroundColor: c }}
              />
            ))}
            <span>Peak</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            {/* Hour headers */}
            <div className="grid grid-cols-[54px_repeat(24,minmax(0,1fr))] gap-1 mb-1.5">
              <div />
              {Array.from({ length: 24 }, (_, h) => (
                <div
                  key={h}
                  className="text-[10px] text-center font-mono text-[#6B7280] tabular-nums"
                >
                  {String(h).padStart(2, '0')}
                </div>
              ))}
            </div>

            {/* Day rows */}
            <div className="space-y-1">
              {heatmapGrid.map((row) => (
                <div
                  key={row.day}
                  className="grid grid-cols-[54px_repeat(24,minmax(0,1fr))] gap-1 items-center"
                >
                  <div className="text-xs font-semibold text-[#1B1B2F] pr-2">
                    {row.shortDay}
                  </div>
                  {row.hours.map((cell) => {
                    const bg = heatmapCellColor(cell.count, heatmapData.maxCount);
                    const isDark =
                      heatmapData.maxCount > 0 &&
                      cell.count / heatmapData.maxCount >= 0.45;
                    return (
                      <button
                        key={`${cell.day}-${cell.hour}`}
                        type="button"
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        className="h-8 rounded-xs text-[10px] font-mono tabular-nums flex items-center justify-center transition-transform hover:scale-105 focus:outline-none focus:ring-1 focus:ring-[#0A2E36]"
                        style={{
                          backgroundColor: bg,
                          color: isDark ? '#FFFFFF' : '#1B1B2F',
                        }}
                        title={`${cell.day} ${String(cell.hour).padStart(2, '0')}:00 — ${cell.count} arrivals, avg wait ${cell.avgWait}m`}
                      >
                        {cell.count > 0 ? cell.count : ''}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive slot inspection readout */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B7280]">
          {hoveredCell ? (
            <span className="tabular-nums text-[#1B1B2F]">
              <strong className="text-[#02808F]">
                {hoveredCell.day} · {String(hoveredCell.hour).padStart(2, '0')}:00–
                {String(hoveredCell.hour).padStart(2, '0')}:59
              </strong>{' '}
              — {hoveredCell.count} admissions recorded · Average wait time:{' '}
              <strong>{hoveredCell.avgWait} min</strong>
            </span>
          ) : (
            <span>Hover or select any hour cell above to inspect arrival counts and wait time.</span>
          )}
          <span className="font-mono text-[11px] tabular-nums">
            Max slot volume: {heatmapData.maxCount}
          </span>
        </div>
      </section>

      {/* Two-column: Admissions by Department & Avg Wait Time Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-md border border-gray-200 bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
            Admissions by Department
          </h2>
          <p className="text-xs italic text-[#6B7280] mt-0.5 mb-5">
            Total patient admissions ranked across clinical units
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={deptMetrics}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 24, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B7280' }} />
                <YAxis
                  type="category"
                  dataKey="department"
                  width={118}
                  tick={{ fontSize: 11, fill: '#1B1B2F' }}
                  tickLine={false}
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
                <Bar
                  dataKey="totalAdmissions"
                  name="Admissions"
                  fill="#02808F"
                  radius={[0, 4, 4, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-md border border-gray-200 bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
            Average Wait Time Trend
          </h2>
          <p className="text-xs italic text-[#6B7280] mt-0.5 mb-5">
            Wait time progression (minutes) vs. 60-minute target clinical response threshold
          </p>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#6B7280' }}
                  tickLine={false}
                />
                <YAxis
                  unit="m"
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
                  y={60}
                  stroke="#0A2E36"
                  strokeDasharray="4 4"
                  label={{ value: '60m Target', position: 'insideTopRight', fill: '#0A2E36', fontSize: 11 }}
                />
                <Line
                  type="monotone"
                  dataKey="avgWaitTime"
                  name="Avg Wait (min)"
                  stroke="#00A795"
                  strokeWidth={2.2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
