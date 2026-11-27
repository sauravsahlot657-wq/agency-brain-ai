'use client';

import React from 'react';

interface PanePanelProps {
  title: string;
  paneCode?: string;
  badgeText?: string;
  badgeColor?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
  onClose?: () => void;
  onMaximize?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function PanePanel({
  title,
  paneCode = 'PANE_01',
  badgeText,
  badgeColor = 'indigo',
  onClose,
  onMaximize,
  children,
  className = '',
}: PanePanelProps) {
  const badgeClasses: Record<string, string> = {
    indigo: 'bg-indigo-600 text-white border-indigo-400',
    emerald: 'bg-emerald-600 text-white border-emerald-400',
    amber: 'bg-amber-500 text-slate-950 border-amber-300',
    rose: 'bg-rose-600 text-white border-rose-400',
    cyan: 'bg-cyan-600 text-white border-cyan-400',
  };

  return (
    <div
      className={`flex flex-col h-full border border-slate-800 bg-slate-950 overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between h-8 px-3 border-b border-slate-800 bg-slate-900/90 font-mono text-[11px] select-none shrink-0">
        <div className="flex items-center gap-2 truncate">
          <span className="text-slate-500 font-bold">[{paneCode}]</span>
          <span className="text-slate-200 font-semibold tracking-tight truncate">{title}</span>
          {badgeText && (
            <span
              className={`px-1.5 py-0.2 text-[10px] font-bold uppercase border ${badgeClasses[badgeColor]}`}
            >
              {badgeText}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {onMaximize && (
            <button
              onClick={onMaximize}
              title="Maximize / Toggle Split"
              className="px-1.5 py-0.5 text-[10px] border border-slate-700 bg-slate-950 text-slate-400 hover:text-white hover:border-indigo-500 transition-colors duration-100"
            >
              [MAX]
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              title="Close Pane"
              className="px-1.5 py-0.5 text-[10px] border border-slate-700 bg-slate-950 text-rose-400 hover:bg-rose-600 hover:text-white transition-colors duration-100"
            >
              [X]
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
