import { useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Database,
  Filter,
} from 'lucide-react';
import { DataQualityNote, GlobalFilters } from '../types/hospital';

interface FilterBarProps {
  departments: string[];
  filters: GlobalFilters;
  minDate: string;
  maxDate: string;
  sourceLabel: string;
  recordSummary: string;
  qualityNotes: DataQualityNote[];
  onChangeFilters: (next: GlobalFilters) => void;
  onOpenDataManager: () => void;
}

export function FilterBar({
  departments,
  filters,
  minDate,
  maxDate,
  sourceLabel,
  recordSummary,
  qualityNotes,
  onChangeFilters,
  onOpenDataManager,
}: FilterBarProps) {
  const [showQualityDetails, setShowQualityDetails] = useState(false);

  const warningCount = qualityNotes.filter(
    (n) => n.severity === 'warning' || n.severity === 'alert'
  ).length;

  const applyPreset = (preset: 'full' | 'q1' | 'q2' | 'q3' | 'q4' | 'last90') => {
    const year = maxDate.slice(0, 4) || '2025';
    if (preset === 'full') {
      onChangeFilters({ ...filters, startDate: minDate, endDate: maxDate });
    } else if (preset === 'q1') {
      onChangeFilters({ ...filters, startDate: `${year}-01-01`, endDate: `${year}-03-31` });
    } else if (preset === 'q2') {
      onChangeFilters({ ...filters, startDate: `${year}-04-01`, endDate: `${year}-06-30` });
    } else if (preset === 'q3') {
      onChangeFilters({ ...filters, startDate: `${year}-07-01`, endDate: `${year}-09-30` });
    } else if (preset === 'q4') {
      onChangeFilters({ ...filters, startDate: `${year}-10-01`, endDate: `${year}-12-31` });
    } else {
      const end = new Date(`${maxDate}T00:00:00Z`);
      const start = new Date(end.getTime() - 89 * 86400000);
      const startIso = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(
        2,
        '0'
      )}-${String(start.getUTCDate()).padStart(2, '0')}`;
      onChangeFilters({
        ...filters,
        startDate: startIso < minDate ? minDate : startIso,
        endDate: maxDate,
      });
    }
  };

  return (
    <div className="bg-white border-b border-gray-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Global Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#02808F] shrink-0" />
              <label htmlFor="dept-filter" className="sr-only">
                Filter by department
              </label>
              <select
                id="dept-filter"
                value={filters.department}
                onChange={(e) =>
                  onChangeFilters({ ...filters, department: e.target.value })
                }
                className="h-9 rounded-md border border-gray-300 bg-white px-3 text-sm font-medium text-[#1B1B2F] focus:border-[#02808F] focus:outline-none focus:ring-1 focus:ring-[#02808F]"
              >
                <option value="All">All Departments ({departments.length})</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#02808F] shrink-0" />
              <input
                type="date"
                aria-label="Start date"
                value={filters.startDate}
                min={minDate}
                max={filters.endDate}
                onChange={(e) =>
                  e.target.value &&
                  onChangeFilters({ ...filters, startDate: e.target.value })
                }
                className="h-9 rounded-md border border-gray-300 bg-white px-2.5 text-sm text-[#1B1B2F] tabular-nums focus:border-[#02808F] focus:outline-none"
              />
              <span className="text-xs text-[#6B7280]">to</span>
              <input
                type="date"
                aria-label="End date"
                value={filters.endDate}
                min={filters.startDate}
                max={maxDate}
                onChange={(e) =>
                  e.target.value &&
                  onChangeFilters({ ...filters, endDate: e.target.value })
                }
                className="h-9 rounded-md border border-gray-300 bg-white px-2.5 text-sm text-[#1B1B2F] tabular-nums focus:border-[#02808F] focus:outline-none"
              />
            </div>

            {/* Quick range presets */}
            <div className="hidden xl:flex items-center gap-1 border-l border-gray-200 pl-3">
              {(
                [
                  ['full', 'Full Year'],
                  ['q1', 'Q1'],
                  ['q2', 'Q2'],
                  ['q3', 'Q3'],
                  ['q4', 'Q4'],
                  ['last90', 'Last 90d'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyPreset(key)}
                  className="px-2.5 py-1 rounded text-xs font-medium text-[#6B7280] hover:text-[#02808F] hover:bg-gray-100 whitespace-nowrap transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Data Quality Toggle & Upload / Map Data */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowQualityDetails((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B1B2F] hover:text-[#02808F] whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-[#02808F]" />
              <span>Data Quality ({warningCount} notes)</span>
              {showQualityDetails ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#6B7280]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#6B7280]" />
              )}
            </button>

            <span className="text-gray-300" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={onOpenDataManager}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#02808F] text-xs font-semibold text-[#02808F] hover:bg-[#02808F] hover:text-white whitespace-nowrap transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Upload / Map Data</span>
            </button>
          </div>
        </div>

        {/* Subtle active scope caption */}
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280]">
          <span className="font-medium text-[#1B1B2F]">{sourceLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{recordSummary}</span>
        </div>

        {/* Expandable Data Quality Notes Drawer */}
        {showQualityDetails ? (
          <div className="mt-3 pt-3 border-t border-gray-200 grid grid-cols-1 md:grid-cols-2 gap-3">
            {qualityNotes.map((note) => (
              <div
                key={note.id}
                className="rounded-md border border-gray-200 bg-gray-50/70 px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B1B2F]">{note.title}</span>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#02808F]">
                    {note.severity}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#6B7280] leading-relaxed">{note.detail}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
