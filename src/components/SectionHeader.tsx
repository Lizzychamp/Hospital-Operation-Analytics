import React from 'react';

interface SectionHeaderProps {
  number: string;
  eyebrowLabel: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}

export function SectionHeader({
  number,
  eyebrowLabel,
  title,
  subtitle,
  actions,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-gray-200">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#02808F] mb-2">
          <span className="font-mono">{number}</span>
          <span aria-hidden="true">·</span>
          <span>{eyebrowLabel}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#1B1B2F] leading-tight">
          {title}
        </h1>
        <p className="mt-2 text-sm sm:text-base italic text-[#6B7280] leading-relaxed">
          {subtitle}
        </p>
      </div>
      {actions ? (
        <div className="flex items-center gap-2.5 shrink-0 no-print">{actions}</div>
      ) : null}
    </div>
  );
}
