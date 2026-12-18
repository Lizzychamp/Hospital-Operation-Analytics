import React from 'react';

interface KpiCardProps {
  index: number; // 0, 2 -> #02808F (dark teal); 1, 3 -> #00A795 (bright teal)
  icon: React.ReactNode;
  title: string;
  value: string;
  description: string;
  footnote?: string;
  onClick?: () => void;
}

export function KpiCard({
  index,
  icon,
  title,
  value,
  description,
  footnote,
  onClick,
}: KpiCardProps) {
  const bgClass = index % 2 === 0 ? 'bg-[#02808F]' : 'bg-[#00A795]';
  const interactiveClass = onClick
    ? 'cursor-pointer transition-transform duration-150 hover:-translate-y-0.5 text-left w-full focus:outline-none focus:ring-2 focus:ring-[#0A2E36] focus:ring-offset-2'
    : '';

  const content = (
    <>
      <div className="w-11 h-11 rounded-full bg-[#0A2E36] text-white flex items-center justify-center mb-5 shrink-0">
        {icon}
      </div>
      <h3 className="text-base font-bold text-white tracking-tight leading-snug">
        {title}
      </h3>
      <div className="mt-2 text-3xl font-bold text-white tabular-nums tracking-tight">
        {value}
      </div>
      <p className="mt-2.5 text-sm text-white/90 leading-relaxed">{description}</p>
      {footnote ? (
        <div className="mt-4 pt-3 border-t border-white/20 text-xs text-white/85 tabular-nums">
          {footnote}
        </div>
      ) : null}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${bgClass} rounded-md p-6 text-white flex flex-col justify-between print-break-inside-avoid ${interactiveClass}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`${bgClass} rounded-md p-6 text-white flex flex-col justify-between print-break-inside-avoid`}
    >
      {content}
    </div>
  );
}
