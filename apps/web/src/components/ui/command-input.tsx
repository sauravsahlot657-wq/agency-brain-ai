'use client';

import React from 'react';
import { CommandBarProps } from '@/types';

export function CommandInput({
  activeQueryString,
  onQueryStringModification,
  syntaxFilters,
  terminalShortcutHint = 'Cmd+K',
  isNetworkProcessing,
}: CommandBarProps) {
  const isAiMode = activeQueryString.trim().toLowerCase().startsWith('/ai');

  return (
    <div
      className={`flex items-center w-full border border-slate-700 px-3 py-1.5 font-mono text-xs transition-colors duration-100 ${
        isAiMode ? 'bg-slate-950 border-emerald-500 text-emerald-300' : 'bg-slate-900 text-slate-100'
      }`}
    >
      <span
        className={`mr-2 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
          isAiMode
            ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
            : 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
        }`}
      >
        {isAiMode ? 'SYSTEM::AI_ASSISTANT_ACTIVE' : 'OMNI_CMD'}
      </span>

      {syntaxFilters.categoryNodeId && (
        <span className="mr-1.5 bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-[10px] text-cyan-300">
          cat:{syntaxFilters.categoryNodeId}
        </span>
      )}

      {syntaxFilters.activeTags?.map((tag) => (
        <span
          key={tag}
          className="mr-1.5 bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-[10px] text-amber-300"
        >
          tag:{tag}
        </span>
      ))}

      <input
        type="text"
        value={activeQueryString}
        onChange={(e) => onQueryStringModification(e.target.value)}
        placeholder="Type /ai <prompt> for RAG synthesis, or syntax filter (e.g. cat:devops query:&quot;replica&quot;)..."
        className="flex-1 bg-transparent outline-none placeholder:text-slate-500 font-mono text-xs"
      />

      {isNetworkProcessing ? (
        <span className="ml-2 text-[10px] text-emerald-400 animate-pulse">[PROCESSING...]</span>
      ) : (
        <kbd className="ml-2 border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[10px] text-slate-400">
          {terminalShortcutHint}
        </kbd>
      )}
    </div>
  );
}
