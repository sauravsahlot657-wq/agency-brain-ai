'use client';

import React from 'react';
import { TelemetryModuleProps } from '@/types';

interface ExtendedTelemetryProps extends TelemetryModuleProps {
  accentColor?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
  formulaHint?: string;
  onDoubleClick?: () => void;
}

export function TelemetryCard({
  telemetryTitle,
  currentValue,
  historicalDeltaValue,
  temporalContextLabel,
  historicalChartSeries,
  accentColor = 'indigo',
  formulaHint,
  onDoubleClick,
}: ExtendedTelemetryProps) {
  const isPositive = historicalDeltaValue >= 0;

  const accentBorderMap: Record<string, string> = {
    indigo: 'border-t-2 border-t-indigo-500',
    emerald: 'border-t-2 border-t-emerald-500',
    amber: 'border-t-2 border-t-amber-500',
    rose: 'border-t-2 border-t-rose-500',
    cyan: 'border-t-2 border-t-cyan-500',
  };

  return (
    <div
      onDoubleClick={onDoubleClick}
      className={`border border-slate-800 ${accentBorderMap[accentColor]} bg-slate-900/75 p-4 shadow-brutal transition-colors duration-100 hover:border-slate-600 select-none cursor-pointer`}
      title="Double-click bento widget to maximize into dedicated workspace pane"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
          {telemetryTitle}
        </span>
        <span
          className={`font-mono text-[11px] font-bold px-1.5 py-0.5 border ${
            isPositive
              ? 'bg-emerald-950/80 border-emerald-600 text-emerald-400'
              : 'bg-rose-950/80 border-rose-600 text-rose-400'
          }`}
        >
          {isPositive ? `+${historicalDeltaValue}%` : `${historicalDeltaValue}%`}
        </span>
      </div>

      <div className="flex items-baseline justify-between my-1">
        <span className="font-mono text-3xl font-extrabold tracking-tight text-white">
          {currentValue}
        </span>
        {formulaHint && (
          <span className="font-mono text-[10px] text-slate-500 border border-slate-800 bg-slate-950 px-1.5 py-0.5">
            {formulaHint}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/80">
        <span className="font-mono text-[10px] text-slate-500">{temporalContextLabel}</span>
        {historicalChartSeries && historicalChartSeries.length > 0 && (
          <div className="flex items-end gap-1 h-5">
            {historicalChartSeries.map((pt) => (
              <div
                key={pt.timestampDay}
                className="w-1.5 bg-indigo-500/80 hover:bg-emerald-400 transition-colors"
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
