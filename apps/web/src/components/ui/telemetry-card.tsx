'use client';

import React from 'react';
import { TelemetryModuleProps } from '@/types';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface ExtendedTelemetryProps extends TelemetryModuleProps {
  accentColor?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'teal' | 'blue' | 'violet';
  formulaHint?: string;
  onClick?: () => void;
  onDoubleClick?: () => void;
  icon?: React.ReactNode;
}

export function TelemetryCard({
  telemetryTitle,
  currentValue,
  historicalDeltaValue,
  temporalContextLabel,
  historicalChartSeries,
  accentColor = 'indigo',
  formulaHint,
  onClick,
  onDoubleClick,
  icon,
}: ExtendedTelemetryProps) {
  const isPositive = historicalDeltaValue >= 0;

  const accentBadgeMap: Record<string, string> = {
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    blue: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    teal: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    emerald: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    amber: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    rose: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    cyan: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    violet: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  };

  const barColorMap: Record<string, string> = {
    indigo: 'bg-[#5B61D6] dark:bg-[#8585F5]',
    blue: 'bg-blue-500',
    teal: 'bg-teal-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    cyan: 'bg-cyan-500',
    violet: 'bg-violet-500',
  };

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className="group relative rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {icon && (
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                accentBadgeMap[accentColor] || accentBadgeMap.indigo
              }`}
            >
              {icon}
            </span>
          )}
          <span className="text-xs font-medium text-text-secondary">{telemetryTitle}</span>
        </div>
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full ${
            isPositive
              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
              : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
          }`}
        >
          {isPositive ? (
            <ArrowUpRight className="w-3 h-3" />
          ) : (
            <ArrowDownRight className="w-3 h-3" />
          )}
          {isPositive ? `+${historicalDeltaValue}%` : `${historicalDeltaValue}%`}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-2 my-1">
        <span className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-primary tabular-nums">
          {currentValue}
        </span>
        {formulaHint && (
          <span className="font-mono text-[10px] text-text-muted bg-secondary px-2 py-0.5 rounded border border-border-subtle">
            {formulaHint}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between mt-4 pt-3 border-t border-border-subtle/70">
        <span className="text-[11px] text-text-muted truncate pr-2">{temporalContextLabel}</span>
        {historicalChartSeries && historicalChartSeries.length > 0 && (
          <div className="flex items-end gap-1 h-5 shrink-0">
            {historicalChartSeries.map((pt) => (
              <div
                key={pt.timestampDay}
                className={`w-1.5 rounded-t-sm opacity-80 group-hover:opacity-100 transition-all ${
                  barColorMap[accentColor] || barColorMap.indigo
                }`}
                style={{ height: `${Math.max(20, Math.min(100, pt.metricValue))}%` }}
                title={`${pt.timestampDay}: ${pt.metricValue}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
