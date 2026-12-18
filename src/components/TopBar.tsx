import { Activity, MessageSquareText } from 'lucide-react';
import { DashboardTab } from '../types/hospital';

interface TopBarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  chatOpen: boolean;
  onToggleChat: () => void;
}

const NAV_ITEMS: Array<{ id: DashboardTab; code: string; label: string }> = [
  { id: 'insights', code: '01', label: 'Insights & Summary' },
  { id: 'admissions', code: '02', label: 'Admissions & Wait' },
  { id: 'staffing', code: '03', label: 'Staff Workload' },
  { id: 'forecasting', code: '04', label: 'Bottlenecks & Forecast' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  chatOpen,
  onToggleChat,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => onSelectTab('insights')}
          className="flex items-center gap-3 shrink-0 whitespace-nowrap focus:outline-none"
        >
          <span className="w-9 h-9 rounded-full bg-[#0A2E36] text-[#00A795] flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </span>
          <span className="flex flex-col text-left leading-none">
            <span className="font-serif text-lg font-bold text-[#1B1B2F] tracking-tight">
              MedOps Analytics
            </span>
            <span className="text-[11px] text-[#6B7280] mt-0.5">
              Hospital Operations Intelligence
            </span>
          </span>
        </button>

        {/* Zone 2: Primary Navigation (4 Capabilities) */}
        <nav
          aria-label="Dashboard sections"
          className="hidden lg:flex items-center gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#02808F] text-white'
                    : 'text-[#1B1B2F] hover:bg-gray-100'
                }`}
              >
                <span
                  className={`font-mono text-xs mr-1.5 ${
                    isActive ? 'text-white/80' : 'text-[#02808F]'
                  }`}
                >
                  {item.code}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (AI Assistant Drawer Toggle) */}
        <button
          type="button"
          onClick={onToggleChat}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
            chatOpen
              ? 'bg-[#00A795] text-white'
              : 'bg-[#0A2E36] text-white hover:bg-[#02808F]'
          }`}
        >
          <MessageSquareText className="w-4 h-4 text-[#00A795] shrink-0" style={chatOpen ? { color: '#FFFFFF' } : undefined} />
          <span>{chatOpen ? 'Close AI Assistant' : 'AI Assistant'}</span>
        </button>
      </div>

      {/* Mobile/Tablet section tabs */}
      <div className="lg:hidden border-t border-gray-100 overflow-x-auto">
        <div className="flex items-center gap-1 px-4 py-2">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'bg-[#02808F] text-white'
                    : 'text-[#1B1B2F] hover:bg-gray-100'
                }`}
              >
                <span className="font-mono mr-1">{item.code}</span>
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
