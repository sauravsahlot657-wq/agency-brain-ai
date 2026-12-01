'use client';

import React from 'react';
import { CommandBarProps } from '@/types';
import { Search, Sparkles } from 'lucide-react';

export function CommandInput({
  activeQueryString,
  onQueryStringModification,
  syntaxFilters,
  terminalShortcutHint = '⌘K',
  isNetworkProcessing,
}: CommandBarProps) {
  const isAiMode = activeQueryString.trim().toLowerCase().startsWith('/ai');

  return (
    <div
      className={`flex items-center w-full rounded-lg border px-3 py-1.5 text-xs transition-all duration-150 ${
        isAiMode
          ? 'bg-accent-soft/60 border-accent text-text-primary'
          : 'bg-secondary/70 border-border-subtle text-text-primary focus-within:bg-surface focus-within:border-accent'
      }`}
    >
      <span className="mr-2 flex items-center text-text-muted">
        {isAiMode ? (
          <Sparkles className="w-3.5 h-3.5 text-accent" />
        ) : (
          <Search className="w-3.5 h-3.5" />
        )}
      </span>

      {syntaxFilters.categoryNodeId && (
        <span className="mr-1.5 bg-surface border border-border-subtle px-1.5 py-0.5 rounded font-mono text-[10px] text-accent">
          cat:{syntaxFilters.categoryNodeId}
        </span>
      )}

      {syntaxFilters.activeTags?.map((tag) => (
        <span
          key={tag}
          className="mr-1.5 bg-surface border border-border-subtle px-1.5 py-0.5 rounded font-mono text-[10px] text-amber-600 dark:text-amber-400"
        >
          tag:{tag}
        </span>
      ))}

      <input
        type="text"
        value={activeQueryString}
        onChange={(e) => onQueryStringModification(e.target.value)}
        placeholder="Search knowledge, or type /ai to ask Agency Brain..."
        className="flex-1 bg-transparent outline-none placeholder:text-text-muted text-xs"
      />

      {isNetworkProcessing ? (
        <span className="ml-2 text-[10px] text-accent animate-pulse">Searching...</span>
      ) : (
        <kbd className="ml-2 rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
          {terminalShortcutHint}
        </kbd>
      )}
    </div>
  );
}
