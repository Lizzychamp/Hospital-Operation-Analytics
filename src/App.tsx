import { useMemo, useState } from 'react';
import {
  ChatAction,
  DashboardTab,
  ForecastMetric,
  GlobalFilters,
  HospitalDatasetBundle,
  PendingUpload,
} from './types/hospital';
import {
  analyzeDataQuality,
  buildDefaultHospitalDataset,
} from './data/defaultDataset';
import {
  applyAdmissionsMapping,
  applyDailyOpsMapping,
  applyStaffMapping,
  applyTargetsMapping,
} from './utils/dataParser';
import {
  computeArrivalHeatmap,
  computeDailyTimeSeries,
  computeDepartmentMetrics,
  computeExecutiveKpis,
  computeShiftBreakdown,
  computeUnderstaffedAlerts,
  filterHospitalData,
  generateNarrativeInsights,
} from './utils/analytics';
import { generateHospitalForecast } from './utils/forecasting';
import { buildGroundedAiContext } from './utils/queryEngine';
import { TopBar } from './components/TopBar';
import { FilterBar } from './components/FilterBar';
import { ExecutiveSummaryView } from './components/ExecutiveSummaryView';
import { AdmissionsDemandView } from './components/AdmissionsDemandView';
import { StaffWorkloadView } from './components/StaffWorkloadView';
import { BottlenecksForecastView } from './components/BottlenecksForecastView';
import { DataManagerModal } from './components/DataManagerModal';
import { AiChatSidebar } from './components/AiChatSidebar';

export default function App() {
  const [dataset, setDataset] = useState<HospitalDatasetBundle>(() =>
    buildDefaultHospitalDataset()
  );

  // Default landing view is Executive Summary ("Insights & Dashboards")
  const [activeTab, setActiveTab] = useState<DashboardTab>('insights');
  const [chatOpen, setChatOpen] = useState<boolean>(false);
  const [dataModalOpen, setDataModalOpen] = useState<boolean>(false);

  // Date bounds computed from active dataset
  const dateBounds = useMemo(() => {
    const dates = dataset.dailyOps.map((r) => r.date).sort();
    return {
      minDate: dates[0] ?? '2025-01-01',
      maxDate: dates[dates.length - 1] ?? '2025-12-31',
    };
  }, [dataset.dailyOps]);

  const [filters, setFilters] = useState<GlobalFilters>({
    department: 'All',
    startDate: '2025-01-01',
    endDate: '2025-12-31',
  });

  // Forecast controls (adjustable from UI or conversationally from AI chatbot)
  const [forecastDays, setForecastDays] = useState<number>(14);
  const [forecastMetric, setForecastMetric] = useState<ForecastMetric>('demand');

  const departments = useMemo(
    () =>
      Array.from(
        new Set([
          ...dataset.targets.map((t) => t.department),
          ...dataset.dailyOps.map((r) => r.department),
        ])
      ).sort(),
    [dataset.targets, dataset.dailyOps]
  );

  const filtered = useMemo(
    () => filterHospitalData(dataset, filters),
    [dataset, filters]
  );

  const kpis = useMemo(
    () => computeExecutiveKpis(filtered, dataset.targets),
    [filtered, dataset.targets]
  );

  const deptMetrics = useMemo(
    () => computeDepartmentMetrics(filtered, dataset.targets),
    [filtered, dataset.targets]
  );

  const dailySeries = useMemo(
    () => computeDailyTimeSeries(filtered, dataset.targets),
    [filtered, dataset.targets]
  );

  const heatmapData = useMemo(
    () => computeArrivalHeatmap(filtered.encounters),
    [filtered.encounters]
  );

  const shiftBreakdown = useMemo(
    () => computeShiftBreakdown(filtered, dataset.targets),
    [filtered, dataset.targets]
  );

  const understaffedAlerts = useMemo(
    () => computeUnderstaffedAlerts(filtered, dataset.targets, 40),
    [filtered, dataset.targets]
  );

  const narrativeInsights = useMemo(
    () => generateNarrativeInsights(kpis, deptMetrics, heatmapData.peakSlot),
    [kpis, deptMetrics, heatmapData.peakSlot]
  );

  const forecast = useMemo(
    () =>
      generateHospitalForecast(
        dailySeries,
        filtered.targets,
        filters.department,
        forecastMetric,
        forecastDays
      ),
    [dailySeries, filtered.targets, filters.department, forecastMetric, forecastDays]
  );

  const aiContext = useMemo(
    () => buildGroundedAiContext(dataset, filters, forecast),
    [dataset, filters, forecast]
  );

  const handleApplyUpload = (upload: PendingUpload) => {
    setDataset((prev) => {
      let nextDaily = prev.dailyOps;
      let nextEncounters = prev.encounters;
      let nextStaff = prev.staff;
      let nextTargets = prev.targets;
      let skipped = prev.skippedRowsCount;

      if (upload.tableType === 'daily') {
        const res = applyDailyOpsMapping(upload.rawRows, upload.mapping);
        nextDaily = res.rows;
        skipped += res.skipped;
        const dates = res.rows.map((r) => r.date).sort();
        if (dates.length > 0) {
          setFilters((f) => ({
            ...f,
            department: 'All',
            startDate: dates[0],
            endDate: dates[dates.length - 1],
          }));
        }
      } else if (upload.tableType === 'admissions') {
        const res = applyAdmissionsMapping(upload.rawRows, upload.mapping);
        nextEncounters = res.rows;
        skipped += res.skipped;
      } else if (upload.tableType === 'staff') {
        const res = applyStaffMapping(upload.rawRows, upload.mapping);
        nextStaff = res.rows;
        skipped += res.skipped;
      } else if (upload.tableType === 'targets') {
        const res = applyTargetsMapping(upload.rawRows, upload.mapping);
        nextTargets = res.rows;
        skipped += res.skipped;
      }

      return {
        sourceLabel: `Custom Upload (${upload.fileName})`,
        targets: nextTargets,
        staff: nextStaff,
        dailyOps: nextDaily,
        encounters: nextEncounters,
        qualityNotes: analyzeDataQuality(
          nextDaily,
          nextEncounters,
          nextStaff,
          nextTargets,
          skipped
        ),
        skippedRowsCount: skipped,
      };
    });
  };

  const handleResetDefault = () => {
    const fresh = buildDefaultHospitalDataset();
    setDataset(fresh);
    setFilters({
      department: 'All',
      startDate: '2025-01-01',
      endDate: '2025-12-31',
    });
  };

  const handleExecuteChatAction = (action: ChatAction): string | null => {
    if (!action || action.type === 'none') return null;

    const notes: string[] = [];

    if (action.department) {
      const matched =
        action.department.toLowerCase() === 'all'
          ? 'All'
          : departments.find(
              (d) => d.toLowerCase() === action.department!.toLowerCase()
            );
      if (matched) {
        setFilters((prev) => ({ ...prev, department: matched }));
        notes.push(`Filter: ${matched}`);
      }
    }

    if (action.type === 'forecast') {
      const days = action.forecastDays
        ? Math.max(7, Math.min(30, action.forecastDays))
        : forecastDays;
      const metric: ForecastMetric =
        action.forecastMetric === 'occupancy' ||
        action.forecastMetric === 'staffing' ||
        action.forecastMetric === 'demand'
          ? action.forecastMetric
          : forecastMetric;

      setForecastDays(days);
      setForecastMetric(metric);
      setActiveTab('forecasting');
      notes.push(`Updated ${days}-day ${metric} forecast chart`);
      return notes.join(' · ');
    }

    if (action.tab) {
      setActiveTab(action.tab);
      notes.push(`Opened ${action.tab} view`);
    }

    return notes.length > 0 ? notes.join(' · ') : null;
  };

  const recordSummary = `${filtered.dailyOps.length.toLocaleString()} daily shifts · ${filtered.encounters.length.toLocaleString()} admissions · ${filtered.staff.length.toLocaleString()} staff`;

  return (
    <div className="min-h-screen bg-white text-[#1B1B2F] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        chatOpen={chatOpen}
        onToggleChat={() => setChatOpen((v) => !v)}
      />

      <FilterBar
        departments={departments}
        filters={filters}
        minDate={dateBounds.minDate}
        maxDate={dateBounds.maxDate}
        sourceLabel={dataset.sourceLabel}
        recordSummary={recordSummary}
        qualityNotes={dataset.qualityNotes}
        onChangeFilters={setFilters}
        onOpenDataManager={() => setDataModalOpen(true)}
      />

      <main
        className={`flex-1 transition-[padding] duration-200 ${
          chatOpen ? 'lg:pr-[410px]' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10">
          {activeTab === 'insights' ? (
            <ExecutiveSummaryView
              kpis={kpis}
              deptMetrics={deptMetrics}
              insights={narrativeInsights}
              filters={filters}
              onNavigateTab={setActiveTab}
              onSelectDepartment={(dept) =>
                setFilters((prev) => ({ ...prev, department: dept }))
              }
            />
          ) : null}

          {activeTab === 'admissions' ? (
            <AdmissionsDemandView
              kpis={kpis}
              dailySeries={dailySeries}
              deptMetrics={deptMetrics}
              heatmapData={heatmapData}
              filters={filters}
            />
          ) : null}

          {activeTab === 'staffing' ? (
            <StaffWorkloadView
              kpis={kpis}
              dailySeries={dailySeries}
              deptMetrics={deptMetrics}
              shiftBreakdown={shiftBreakdown}
              staff={filtered.staff}
              filters={filters}
            />
          ) : null}

          {activeTab === 'forecasting' ? (
            <BottlenecksForecastView
              dailySeries={dailySeries}
              understaffedAlerts={understaffedAlerts}
              forecast={forecast}
              forecastDays={forecastDays}
              forecastMetric={forecastMetric}
              onChangeForecastDays={setForecastDays}
              onChangeForecastMetric={setForecastMetric}
              filters={filters}
            />
          ) : null}
        </div>
      </main>

      <AiChatSidebar
        isOpen={chatOpen}
        onClose={() => setChatOpen(false)}
        dataContext={aiContext}
        onExecuteAction={handleExecuteChatAction}
      />

      <DataManagerModal
        isOpen={dataModalOpen}
        onClose={() => setDataModalOpen(false)}
        currentCounts={{
          daily: dataset.dailyOps.length,
          admissions: dataset.encounters.length,
          staff: dataset.staff.length,
          targets: dataset.targets.length,
        }}
        onApplyUpload={handleApplyUpload}
        onResetDefault={handleResetDefault}
      />
    </div>
  );
}
