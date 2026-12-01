'use client';

import React from 'react';
import { X, Maximize2 } from 'lucide-react';

interface PanePanelProps {
  title: string;
  paneCode?: string;
  badgeText?: string;
  badgeColor?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan' | 'teal' | 'violet';
  onClose?: () => void;
  onMaximize?: () => void;
  children: React.ReactNode;
  className?: string;
}

export function PanePanel({
  title,
  paneCode,
  badgeText,
  badgeColor = 'indigo',
  onClose,
  onMaximize,
  children,
  className = '',
}: PanePanelProps) {
  const badgeClasses: Record<string, string> = {
    indigo: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20',
    teal: 'bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20',
    amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/20',
    cyan: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20',
    violet: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-500/20',
  };

  return (
    <div
      className={`flex flex-col h-full border-border-subtle bg-surface overflow-hidden ${className}`}
    >
      <div className="flex items-center justify-between h-12 px-4 border-b border-border-subtle bg-secondary/40 select-none shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {paneCode && (
            <span className="font-mono text-[10px] font-medium text-text-muted px-1.5 py-0.5 rounded bg-secondary border border-border-subtle">
              {paneCode}
            </span>
          )}
          <span className="text-xs font-semibold text-text-primary truncate">{title}</span>
          {badgeText && (
            <span
              className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${
                badgeClasses[badgeColor] || badgeClasses.indigo
              }`}
            >
              {badgeText}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {onMaximize && (
            <button
              onClick={onMaximize}
              title="Toggle Split View"
              className="p-1.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-hover transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onClose && (
            <button
              onClick={onClose}
              title="Close Panel"
              className="p-1.5 rounded-md text-text-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </div>
  );
}
