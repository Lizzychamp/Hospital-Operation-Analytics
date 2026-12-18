import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { DatasetTableType, PendingUpload } from '../types/hospital';
import {
  autoMapColumns,
  parseUploadedFile,
  TABLE_FIELD_SPECS,
} from '../utils/dataParser';

interface DataManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCounts: {
    daily: number;
    admissions: number;
    staff: number;
    targets: number;
  };
  onApplyUpload: (upload: PendingUpload) => void;
  onResetDefault: () => void;
}

const TABLE_LABELS: Record<DatasetTableType, { title: string; desc: string }> = {
  daily: {
    title: 'Daily Operations Log',
    desc: 'Date, Department, Patients Handled, Bed Occupancy, Staff On Duty, Wait Time, Overtime',
  },
  admissions: {
    title: 'Patient Admissions / Encounters',
    desc: 'Arrival Date & Time, Department, Wait Time, Diagnosis, Insurance, Cost, Satisfaction',
  },
  staff: {
    title: 'Staff Roster',
    desc: 'Staff ID, Name, Role, Department, Employment Type, Years of Experience',
  },
  targets: {
    title: 'Department Capacity & Targets',
    desc: 'Department, Total Beds, Doctors/Nurses/Support Targets per Shift, Rostered Staff',
  },
};

export function DataManagerModal({
  isOpen,
  onClose,
  currentCounts,
  onApplyUpload,
  onResetDefault,
}: DataManagerModalProps) {
  const [pending, setPending] = useState<PendingUpload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.headers.length === 0 || parsed.rawRows.length === 0) {
        setError('The uploaded file appears empty or has no readable header row.');
      } else {
        setPending(parsed);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to parse the selected CSV or Excel file.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTableTypeChange = (nextType: DatasetTableType) => {
    if (!pending) return;
    setPending({
      ...pending,
      tableType: nextType,
      mapping: autoMapColumns(pending.headers, nextType),
    });
  };

  const handleMappingChange = (fieldKey: string, columnHeader: string) => {
    if (!pending) return;
    const nextMapping = { ...pending.mapping };
    if (!columnHeader) {
      delete nextMapping[fieldKey];
    } else {
      nextMapping[fieldKey] = columnHeader;
    }
    setPending({ ...pending, mapping: nextMapping });
  };

  const requiredMissing = pending
    ? TABLE_FIELD_SPECS[pending.tableType].filter(
        (spec) => spec.required && !pending.mapping[spec.key]
      )
    : [];

  const handleConfirm = () => {
    if (!pending || requiredMissing.length > 0) return;
    onApplyUpload(pending);
    setPending(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2E36]/60 backdrop-blur-[1px] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="data-manager-title"
    >
      <div className="bg-white rounded-lg border border-gray-200 max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-5 bg-[#0A2E36] text-white flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.15em] text-[#00A795]">
              Dataset Ingestion & Column Mapping
            </div>
            <h2 id="data-manager-title" className="font-serif text-2xl font-bold mt-0.5">
              Hospital Data Manager
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
            aria-label="Close data manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Active Tables Summary */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#02808F] mb-3">
              Currently Loaded Tables
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {(
                [
                  ['daily', 'Daily Operations', currentCounts.daily],
                  ['admissions', 'Admissions', currentCounts.admissions],
                  ['staff', 'Staff Roster', currentCounts.staff],
                  ['targets', 'Dept Targets', currentCounts.targets],
                ] as const
              ).map(([key, label, count], idx) => (
                <div
                  key={key}
                  className={`rounded-md p-3.5 text-white ${
                    idx % 2 === 0 ? 'bg-[#02808F]' : 'bg-[#00A795]'
                  }`}
                >
                  <div className="text-xs text-white/85">{label}</div>
                  <div className="text-xl font-bold tabular-nums mt-1">
                    {count.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-white/75">rows active</div>
                </div>
              ))}
            </div>
          </div>

          {/* File Upload Input */}
          <div className="rounded-md border border-dashed border-[#02808F]/50 bg-gray-50 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-[#0A2E36] text-[#00A795] flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1B1B2F]">
                    Upload Custom Hospital CSV or Excel (.xlsx)
                  </div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Columns are auto-detected. If headers differ, remap them below before applying.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#02808F] hover:bg-[#0A2E36] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{loading ? 'Parsing...' : 'Select File'}</span>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            {error ? (
              <p className="mt-3 text-xs font-medium text-red-700">{error}</p>
            ) : null}
          </div>

          {/* Interactive Column Mapper */}
          {pending ? (
            <div className="space-y-4 border-t border-gray-200 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-[#1B1B2F]">
                    Map Columns for &ldquo;{pending.fileName}&rdquo;
                  </div>
                  <div className="text-xs text-[#6B7280] tabular-nums">
                    {pending.rawRows.length.toLocaleString()} rows detected · {pending.headers.length} source columns
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="table-type-select" className="text-xs font-medium text-[#6B7280]">
                    Target Table:
                  </label>
                  <select
                    id="table-type-select"
                    value={pending.tableType}
                    onChange={(e) =>
                      handleTableTypeChange(e.target.value as DatasetTableType)
                    }
                    className="h-8 rounded border border-gray-300 px-2.5 text-xs font-semibold text-[#1B1B2F]"
                  >
                    {(Object.keys(TABLE_LABELS) as DatasetTableType[]).map((key) => (
                      <option key={key} value={key}>
                        {TABLE_LABELS[key].title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                {TABLE_FIELD_SPECS[pending.tableType].map((spec) => {
                  const selected = pending.mapping[spec.key] ?? '';
                  const isMissingReq = spec.required && !selected;
                  return (
                    <div
                      key={spec.key}
                      className={`flex flex-col gap-1 p-2.5 rounded border ${
                        isMissingReq ? 'border-red-300 bg-red-50/40' : 'border-gray-200 bg-white'
                      }`}
                    >
                      <label className="text-xs font-semibold text-[#1B1B2F] flex items-center justify-between">
                        <span>
                          {spec.label}
                          {spec.required ? (
                            <span className="text-[#02808F] ml-1">*</span>
                          ) : null}
                        </span>
                        {selected ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00A795]" />
                        ) : null}
                      </label>
                      <select
                        value={selected}
                        onChange={(e) => handleMappingChange(spec.key, e.target.value)}
                        className="h-8 rounded border border-gray-300 bg-white px-2 text-xs text-[#1B1B2F]"
                      >
                        <option value="">-- Skip / Use Default --</option>
                        {pending.headers.map((header) => (
                          <option key={header} value={header}>
                            {header}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {requiredMissing.length > 0 ? (
                <p className="text-xs font-medium text-red-700">
                  Map required fields before importing:{' '}
                  {requiredMissing.map((s) => s.label).join(', ')}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onResetDefault();
              setPending(null);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#1B1B2F]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Pre-loaded 2025 Hospital Suite</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md border border-gray-300 bg-white text-xs font-semibold text-[#1B1B2F] hover:bg-gray-100"
            >
              Cancel
            </button>
            {pending ? (
              <button
                type="button"
                disabled={requiredMissing.length > 0}
                onClick={handleConfirm}
                className="px-4 py-2 rounded-md bg-[#00A795] hover:bg-[#02808F] disabled:opacity-40 text-white text-xs font-semibold transition-colors"
              >
                Import & Update Dashboard
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
