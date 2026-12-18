import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Clock, Gauge, UserCheck, Users } from 'lucide-react';
import { GlobalFilters, StaffMember } from '../types/hospital';
import {
  aggregateSeriesForChart,
  DailySeriesPoint,
  DepartmentMetrics,
  ExecutiveKpis,
} from '../utils/analytics';
import { KpiCard } from './KpiCard';
import { SectionHeader } from './SectionHeader';

interface StaffWorkloadViewProps {
  kpis: ExecutiveKpis;
  dailySeries: DailySeriesPoint[];
  deptMetrics: DepartmentMetrics[];
  shiftBreakdown: Array<{
    department: string;
    weekdayDeficitHrs: number;
    weekendDeficitHrs: number;
    loggedOvertimeHrs: number;
    weekdayRatio: number;
    weekendRatio: number;
  }>;
  staff: StaffMember[];
  filters: GlobalFilters;
}

export function StaffWorkloadView({
  kpis,
  dailySeries,
  deptMetrics,
  shiftBreakdown,
  staff,
  filters,
}: StaffWorkloadViewProps) {
  const chartSeries = useMemo(() => aggregateSeriesForChart(dailySeries, 52), [dailySeries]);

  const rosterSummary = useMemo(() => {
    const roles: Record<string, number> = {};
    const empTypes: Record<string, number> = {};
    let totalExp = 0;
    for (const s of staff) {
      roles[s.role] = (roles[s.role] ?? 0) + 1;
      empTypes[s.employmentType] = (empTypes[s.employmentType] ?? 0) + 1;
      totalExp += s.yearsExperience;
    }
    return {
      roles,
      empTypes,
      avgExp: staff.length > 0 ? Number((totalExp / staff.length).toFixed(1)) : 0,
    };
  }, [staff]);

  const hasLoggedOvertime = kpis.loggedOvertimeHours > 0;

  return (
    <div className="space-y-12">
      <SectionHeader
        number="03"
        eyebrowLabel="Staff Workload & Efficiency"
        title="Clinical Staffing, Ratios & Overtime"
        subtitle={`Evaluating patient-to-staff workload, weekday vs. weekend shift coverage gaps, and efficiency scorecards for ${filters.department === 'All' ? 'all departments' : filters.department}.`}
      />

      {/* 4 Alternating Teal KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          index={0}
          icon={<Users className="w-5 h-5" />}
          title="Patient-to-Staff Ratio"
          value={String(kpis.avgPatientToStaffRatio)}
          description={`Weekday ratio averages ${kpis.weekdayAvgRatio} vs. weekend surge of ${kpis.weekendAvgRatio}.`}
          footnote="Patients handled per on-duty doctor & nurse"
        />
        <KpiCard
          index={1}
          icon={<Clock className="w-5 h-5" />}
          title={hasLoggedOvertime ? 'Logged Overtime Hours' : 'Shift Staffing Deficit'}
          value={
            hasLoggedOvertime
              ? `${kpis.loggedOvertimeHours.toLocaleString()} hrs`
              : `${kpis.staffingDeficitHours.toLocaleString()} hrs`
          }
          description={
            hasLoggedOvertime
              ? `Plus ${kpis.staffingDeficitHours.toLocaleString()} target-vs-actual shift deficit hours.`
              : 'OvertimeHours_Logged = 0 across records; showing target-vs-actual shift deficit hours.'
          }
          footnote={`${kpis.understaffedShiftPct}% of shifts below clinical target`}
        />
        <KpiCard
          index={2}
          icon={<Gauge className="w-5 h-5" />}
          title="Operational Efficiency"
          value={`${kpis.avgEfficiencyScore} / 100`}
          description="Composite efficiency index balancing clinical throughput, wait times, and utilization."
          footnote={`Top unit: ${deptMetrics.length ? [...deptMetrics].sort((a, b) => b.avgEfficiency - a.avgEfficiency)[0].department : '—'}`}
        />
        <KpiCard
          index={3}
          icon={<UserCheck className="w-5 h-5" />}
          title="Rostered Workforce"
          value={staff.length.toLocaleString()}
          description={`${rosterSummary.roles['Doctor'] ?? 0} doctors · ${rosterSummary.roles['Nurse'] ?? 0} nurses · ${rosterSummary.roles['Support Staff'] ?? 0} support.`}
          footnote={`Avg tenure: ${rosterSummary.avgExp} yrs · ${rosterSummary.empTypes['Full-Time'] ?? 0} full-time`}
        />
      </div>

      {/* Transparent Data Quality Note if OvertimeHours_Logged = 0 */}
      {!hasLoggedOvertime ? (
        <div className="rounded-md border border-[#02808F]/35 bg-[#02808F]/5 px-5 py-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[#02808F] shrink-0 mt-0.5" />
          <div className="text-sm text-[#1B1B2F]">
            <span className="font-bold">Data Quality Finding — Zero Logged Overtime:</span>{' '}
            <span className="text-[#6B7280]">
              The active daily operations dataset reports <strong className="text-[#1B1B2F]">0 logged overtime hours</strong> across all shifts despite recurring weekend clinical shortfalls ({kpis.staffingDeficitHours.toLocaleString()} total deficit staff-hours). The shift chart below surfaces both weekday and weekend staffing deficit hours so leadership can measure true overtime risk.
            </span>
          </div>
        </div>
      ) : null}

      {/* Staffing vs Demand Overlay + Patient-to-Staff Ratio Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-md border border-gray-200 bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
            Staffing vs. Patient Demand Overlay
          </h2>
          <p className="text-xs italic text-[#6B7280] mt-0.5 mb-5">
            Daily patient load compared against on-duty clinical staff (doctors + nurses) and target headcount
          </p>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} />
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
                  dataKey="patientsHandled"
                  name="Patients Handled"
                  fill="#00A795"
                  fillOpacity={0.35}
                  radius={[3, 3, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="actualClinicalStaff"
                  name="Actual Clinical Staff"
                  stroke="#02808F"
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="targetClinicalStaff"
                  name="Target Clinical Staff"
                  stroke="#0A2E36"
                  strokeWidth={1.6}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-md border border-gray-200 bg-white p-6">
          <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
            Patient-to-Staff Ratio Trend
          </h2>
          <p className="text-xs italic text-[#6B7280] mt-0.5 mb-5">
            Workload intensity over time against 0.75 recommended clinical balance ceiling
          </p>
          <div className="h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} />
                <YAxis
                  domain={[0, 'auto']}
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
                  y={0.75}
                  stroke="#0A2E36"
                  strokeDasharray="4 4"
                  label={{
                    value: '0.75 Threshold',
                    position: 'insideTopRight',
                    fill: '#0A2E36',
                    fontSize: 11,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="patientToStaffRatio"
                  name="Patient:Staff Ratio"
                  stroke="#02808F"
                  strokeWidth={2.2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Overtime / Shift Staffing Deficit by Department & Shift Type */}
      <section className="rounded-md border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
          <div>
            <h2 className="font-serif text-xl font-bold text-[#1B1B2F]">
              {hasLoggedOvertime
                ? 'Overtime & Staffing Deficit Hours by Department'
                : 'Weekday vs. Weekend Staffing Deficit Hours by Department'}
            </h2>
            <p className="text-xs italic text-[#6B7280] mt-0.5">
              Unfilled clinical shift hours (target vs. on-duty × 8h shift) illustrating weekend coverage strain
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#6B7280]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#02808F]" />
              Weekend Deficit Hrs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-[#00A795]" />
              Weekday Deficit Hrs
            </span>
            {hasLoggedOvertime ? (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-[#0A2E36]" />
                Logged Overtime Hrs
              </span>
            ) : null}
          </div>
        </div>

        <div className="h-[320px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={shiftBreakdown} margin={{ top: 8, right: 16, left: 0, bottom: 28 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
              <XAxis
                dataKey="department"
                tick={{ fontSize: 11, fill: '#1B1B2F' }}
                angle={-20}
                textAnchor="end"
                interval={0}
              />
              <YAxis tick={{ fontSize: 11, fill: '#6B7280' }} tickLine={false} axisLine={false} />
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
                dataKey="weekendDeficitHrs"
                name="Weekend Deficit (hrs)"
                stackId="a"
                fill="#02808F"
              />
              <Bar
                dataKey="weekdayDeficitHrs"
                name="Weekday Deficit (hrs)"
                stackId="a"
                fill="#00A795"
                radius={[4, 4, 0, 0]}
              />
              {hasLoggedOvertime ? (
                <Bar
                  dataKey="loggedOvertimeHrs"
                  name="Logged Overtime (hrs)"
                  fill="#0A2E36"
                  radius={[4, 4, 0, 0]}
                />
              ) : null}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Department Efficiency Scorecards */}
      <section>
        <div className="mb-5">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F]">
            Efficiency Scorecards
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
            Clinical Coverage & Efficiency Benchmarks
          </h2>
          <p className="text-sm italic text-[#6B7280] mt-1">
            Actual average clinical staffing per shift versus target allocations and unit efficiency scores.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {deptMetrics.map((d) => {
            const coveragePct = Math.round(
              (d.avgActualClinicalStaff / Math.max(1, d.targetClinicalStaff)) * 100
            );
            return (
              <div
                key={d.department}
                className="rounded-md border border-gray-200 bg-white p-4 flex flex-col justify-between"
              >
                <div>
                  <div className="text-sm font-bold text-[#1B1B2F]">{d.department}</div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-2xl font-bold text-[#02808F] tabular-nums">
                      {d.avgEfficiency}
                    </span>
                    <span className="text-xs text-[#6B7280]">/ 100 eff.</span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full bg-[#00A795]"
                      style={{ width: `${Math.min(100, d.avgEfficiency)}%` }}
                    />
                  </div>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 space-y-1 text-xs text-[#6B7280] tabular-nums">
                  <div className="flex justify-between">
                    <span>Staff Coverage</span>
                    <span className="font-semibold text-[#1B1B2F]">
                      {d.avgActualClinicalStaff}/{d.targetClinicalStaff} ({coveragePct}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pt:Staff Ratio</span>
                    <span className="font-semibold text-[#1B1B2F]">{d.avgPatientToStaff}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Understaffed Shifts</span>
                    <span className="font-semibold text-[#02808F]">{d.understaffedShifts}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
