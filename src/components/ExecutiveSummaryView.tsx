import {
  Activity,
  ArrowRight,
  BedDouble,
  Clock,
  Download,
  LineChart as LineChartIcon,
  Printer,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { DashboardTab, GlobalFilters } from '../types/hospital';
import {
  DepartmentMetrics,
  ExecutiveKpis,
  exportExecutiveCsv,
  formatCurrencyNGN,
  NarrativeInsight,
} from '../utils/analytics';
import { KpiCard } from './KpiCard';
import { SectionHeader } from './SectionHeader';

interface ExecutiveSummaryViewProps {
  kpis: ExecutiveKpis;
  deptMetrics: DepartmentMetrics[];
  insights: NarrativeInsight[];
  filters: GlobalFilters;
  onNavigateTab: (tab: DashboardTab) => void;
  onSelectDepartment: (dept: string) => void;
}

export function ExecutiveSummaryView({
  kpis,
  deptMetrics,
  insights,
  filters,
  onNavigateTab,
  onSelectDepartment,
}: ExecutiveSummaryViewProps) {
  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    exportExecutiveCsv(deptMetrics, filters);
  };

  const overtimeSubtitle =
    kpis.loggedOvertimeHours > 0
      ? `${kpis.loggedOvertimeHours.toLocaleString()} logged overtime hours across filtered shifts`
      : `0 logged OT hrs · Est. from ${kpis.staffingDeficitHours.toLocaleString()} unlogged shift deficit hrs`;

  return (
    <div className="space-y-12">
      <SectionHeader
        number="01"
        eyebrowLabel="Insights & Dashboards"
        title="Executive Operations Summary"
        subtitle={`Leadership decision brief across ${filters.department === 'All' ? 'all hospital departments' : filters.department} from ${filters.startDate} through ${filters.endDate}.`}
        actions={
          <>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md border border-[#02808F] bg-white text-xs font-semibold text-[#02808F] hover:bg-[#02808F] hover:text-white whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 h-9 px-3.5 rounded-md bg-[#0A2E36] hover:bg-[#02808F] text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Brief</span>
            </button>
          </>
        }
      />

      {/* 4 Alternating-Teal Executive KPI Cards */}
      <section aria-label="Executive key performance indicators">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <KpiCard
            index={0}
            icon={<Activity className="w-5 h-5" />}
            title="Total Admissions"
            value={kpis.totalAdmissions.toLocaleString()}
            description={`${kpis.totalPatientsHandled.toLocaleString()} cumulative patient-days handled across active shifts.`}
            footnote={`Treatment billing: ${formatCurrencyNGN(kpis.totalTreatmentRevenueNGN)} · ${kpis.readmissionRatePct}% 30d readmit`}
          />
          <KpiCard
            index={1}
            icon={<Clock className="w-5 h-5" />}
            title="Average Wait Time"
            value={`${kpis.avgWaitTimeMinutes} min`}
            description={`Weekday average ${kpis.weekdayAvgWait} min vs. weekend surge at ${kpis.weekendAvgWait} min.`}
            footnote={`Patient satisfaction: ${kpis.avgSatisfaction} / 5.0`}
          />
          <KpiCard
            index={2}
            icon={<BedDouble className="w-5 h-5" />}
            title="Bed Occupancy Rate"
            value={`${kpis.avgBedOccupancyPct}%`}
            description={`${kpis.spikeShiftCount.toLocaleString()} department-days reached ≥90% bed saturation.`}
            footnote={`Efficiency score: ${kpis.avgEfficiencyScore} / 100`}
          />
          <KpiCard
            index={3}
            icon={<Wallet className="w-5 h-5" />}
            title="Est. Overtime Exposure"
            value={formatCurrencyNGN(kpis.estimatedOvertimeCostNGN)}
            description={overtimeSubtitle}
            footnote={`${kpis.understaffedShiftPct}% of shifts understaffed · Ratio ${kpis.avgPatientToStaffRatio}`}
          />
        </div>
      </section>

      {/* Four Core Operational Capabilities Navigation Grid (Matches Brand Layout) */}
      <section aria-label="Operational analysis modules" className="no-print">
        <div className="mb-5">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F]">
            Operational Deliverables
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
            Deep-Dive Analytical Modules
          </h2>
          <p className="text-sm italic text-[#6B7280] mt-1">
            Select a module to inspect time-series trends, heatmaps, staffing deficits, and forward forecasts.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {[
            {
              tab: 'admissions' as DashboardTab,
              icon: <TrendingUp className="w-5 h-5" />,
              title: 'Admissions, Wait Times & Demand',
              body: 'Inspect arrival trends, Day-of-Week × Hour demand heatmaps, and wait time pressure by department.',
              cta: 'Open Demand View',
            },
            {
              tab: 'staffing' as DashboardTab,
              icon: <Users className="w-5 h-5" />,
              title: 'Staff Workload & Efficiency',
              body: 'Evaluate patient-to-staff ratios, weekday vs. weekend shift gaps, and department efficiency scorecards.',
              cta: 'Open Workload View',
            },
            {
              tab: 'forecasting' as DashboardTab,
              icon: <LineChartIcon className="w-5 h-5" />,
              title: 'Bottlenecks & Forecasting',
              body: 'Detect bed occupancy spikes, audit understaffed shifts, and project 7–30 day resource requirements.',
              cta: 'Open Forecast Studio',
            },
            {
              tab: 'insights' as DashboardTab,
              icon: <Activity className="w-5 h-5" />,
              title: 'Leadership Action Brief',
              body: 'Review auto-generated operational narratives, department benchmarks, and exportable executive tables.',
              cta: 'Active Executive View',
            },
          ].map((card, idx) => (
            <button
              key={card.title}
              type="button"
              onClick={() => onNavigateTab(card.tab)}
              className={`${
                idx % 2 === 0 ? 'bg-[#02808F]' : 'bg-[#00A795]'
              } rounded-md p-6 text-left text-white flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5`}
            >
              <div>
                <div className="w-11 h-11 rounded-full bg-[#0A2E36] text-white flex items-center justify-center mb-4">
                  {card.icon}
                </div>
                <h3 className="text-base font-bold text-white leading-snug">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm text-white/90 leading-relaxed">{card.body}</p>
              </div>
              <div className="mt-5 pt-3 border-t border-white/20 inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <span>{card.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Auto-Generated Narrative Insights Panel */}
      <section aria-label="Automated operational narrative insights">
        <div className="mb-5">
          <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F]">
            Decision Intelligence
          </div>
          <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
            Auto-Generated Operational Insights
          </h2>
          <p className="text-sm italic text-[#6B7280] mt-1">
            Dynamically computed from active filter scope to surface actionable leadership priorities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {insights.map((item, idx) => (
            <div
              key={item.id}
              className="rounded-md border border-gray-200 bg-white p-6 flex flex-col justify-between print-break-inside-avoid"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#02808F]">
                  <span className="font-mono">0{idx + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-[#1B1B2F] leading-snug">
                  {item.headline}
                </h3>
                <p className="mt-2 text-sm text-[#6B7280] leading-relaxed">{item.body}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-gray-100 text-xs text-[#0A2E36]">
                <span className="font-bold text-[#02808F] uppercase tracking-wider mr-1.5">
                  Action:
                </span>
                <span>{item.recommendation}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Department Performance Summary Table */}
      <section aria-label="Department performance scorecard">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F]">
              Department Scorecard
            </div>
            <h2 className="font-serif text-2xl font-bold text-[#1B1B2F] mt-1">
              Comparative Performance by Clinical Unit
            </h2>
            <p className="text-sm italic text-[#6B7280] mt-1">
              Click any department row to filter the entire dashboard to that clinical service.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-md border border-gray-200">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0A2E36] text-white text-xs uppercase tracking-wider">
                <th className="py-3.5 px-4 font-semibold">Department</th>
                <th className="py-3.5 px-3 font-semibold text-right">Admissions</th>
                <th className="py-3.5 px-3 font-semibold text-right">Avg Wait</th>
                <th className="py-3.5 px-3 font-semibold text-right">Occupancy</th>
                <th className="py-3.5 px-3 font-semibold text-right">Surge Days</th>
                <th className="py-3.5 px-3 font-semibold text-right">Pt:Staff</th>
                <th className="py-3.5 px-3 font-semibold text-right">Deficit Hrs</th>
                <th className="py-3.5 px-3 font-semibold text-right">Efficiency</th>
                <th className="py-3.5 px-4 font-semibold text-right">Satisfaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-sm">
              {deptMetrics.map((dept) => (
                <tr
                  key={dept.department}
                  onClick={() =>
                    onSelectDepartment(
                      filters.department === dept.department ? 'All' : dept.department
                    )
                  }
                  className="hover:bg-[#02808F]/5 cursor-pointer transition-colors"
                >
                  <td className="py-3 px-4 font-semibold text-[#1B1B2F] whitespace-nowrap">
                    {dept.department}
                    <span className="block text-[11px] font-normal text-[#6B7280] tabular-nums">
                      {dept.totalBeds} beds · {dept.rosteredStaff} staff
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                    {dept.totalAdmissions.toLocaleString()}
                  </td>
                  <td
                    className={`py-3 px-3 text-right tabular-nums font-medium ${
                      dept.avgWaitTime >= 75 ? 'text-[#0A2E36] font-bold' : 'text-[#1B1B2F]'
                    }`}
                  >
                    {dept.avgWaitTime}m
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                    {dept.avgOccupancy}%
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#02808F] font-semibold">
                    {dept.spikeDays}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                    {dept.avgPatientToStaff}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#1B1B2F]">
                    {dept.staffingDeficitHours.toLocaleString()}h
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#00A795]">
                    {dept.avgEfficiency}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums text-[#1B1B2F]">
                    {dept.avgSatisfaction}/5
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
