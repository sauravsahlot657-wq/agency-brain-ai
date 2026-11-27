'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  sopArticlesAtom,
  knowledgeGapsAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { aiTerminalMessagesAtom } from '@/store/query-atoms';

export default function DeepQuerySyntacticalTerminalPage() {
  const [articles] = useAtom(sopArticlesAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setMessages] = useAtom(aiTerminalMessagesAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [rawQuery, setRawQuery] = useState('');
  const [selectedCatPrefix, setSelectedCatPrefix] = useState('');

  // Parse prefix modifiers (e.g. cat:devops owner:alex tag:pricing query:"redis")
  const parseSyntax = (input: string) => {
    let text = input.trim();
    let cat = selectedCatPrefix;
    let owner = '';
    let tag = '';

    const catMatch = text.match(/cat:([a-zA-Z0-9_-]+)/i);
    if (catMatch) {
      cat = catMatch[1].toLowerCase();
      text = text.replace(catMatch[0], '').trim();
    }
    const ownerMatch = text.match(/owner:([a-zA-Z0-9_-]+)/i);
    if (ownerMatch) {
      owner = ownerMatch[1].toLowerCase();
      text = text.replace(ownerMatch[0], '').trim();
    }
    const tagMatch = text.match(/tag:([a-zA-Z0-9_-]+)/i);
    if (tagMatch) {
      tag = tagMatch[1].toLowerCase();
      text = text.replace(tagMatch[0], '').trim();
    }
    const qMatch = text.match(/query:"([^"]+)"/i);
    if (qMatch) {
      text = qMatch[1].trim();
    }

    return { cat, owner, tag, cleanText: text };
  };

  const { cat, owner, tag, cleanText } = parseSyntax(rawQuery);

  const results = articles.filter((a) => {
    // RBAC Enforcement
    if (
      operator.role !== 'admin' &&
      operator.role !== 'founder' &&
      !a.accessLevel.includes(operator.role)
    ) {
      return false;
    }
    if (
      cat &&
      !a.categoryName.toLowerCase().includes(cat) &&
      !a.department.toLowerCase().includes(cat) &&
      !a.categoryId.toLowerCase().includes(cat)
    ) {
      return false;
    }
    if (owner && !a.authorName.toLowerCase().includes(owner)) {
      return false;
    }
    if (tag && !a.tags.some((t) => t.toLowerCase().includes(tag))) {
      return false;
    }
    if (!cleanText) return true;
    const needle = cleanText.toLowerCase();
    return (
      a.title.toLowerCase().includes(needle) ||
      a.description.toLowerCase().includes(needle) ||
      a.content.toLowerCase().includes(needle) ||
      a.tags.some((t) => t.toLowerCase().includes(needle))
    );
  });

  // Section 7.2 & 7.3: Log Search Miss Event as Knowledge Gap
  const handleLogKnowledgeGap = () => {
    const queryLabel = cleanText || rawQuery.trim() || 'Undocumented System Procedure';
    const existing = gaps.find((g) => g.queryText.toLowerCase() === queryLabel.toLowerCase());

    if (existing) {
      setGaps(
        gaps.map((g) =>
          g.id === existing.id
            ? { ...g, frequency: g.frequency + 1, lastAskedAt: new Date().toISOString() }
            : g
        )
      );
    } else {
      setGaps([
        {
          id: `gap-${Date.now()}`,
          queryText: queryLabel,
          frequency: 1,
          originDepartment: operator.department,
          requestedBy: operator.name,
          status: 'unresolved',
          linkedEntryId: null,
          lastAskedAt: new Date().toISOString(),
        },
        ...gaps,
      ]);
    }

    setToast({
      type: 'warning',
      message: `Logged "${queryLabel}" as an active Knowledge Gap in the Admin Console Matrix!`,
    });
  };

  const handleDispatchToAi = () => {
    const q = cleanText || rawQuery.trim() || 'Summarize our core agency SOPs';
    setAiOpen(true);
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${Date.now()}`,
        role: 'operator',
        text: q,
        timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
      },
    ]);
  };

  return (
    <div className="p-6 space-y-5 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.G :: DEEP-QUERY SYNTACTICAL SEARCH TERMINAL
          </div>
          <h1 className="text-xl font-extrabold text-white">
            GLOBAL REGEX, PREFIX MODIFIER &amp; QDRANT SEMANTIC INDEX
          </h1>
        </div>
        <button
          onClick={handleDispatchToAi}
          className="px-3 py-1.5 bg-emerald-600 border border-emerald-400 text-xs font-bold text-white shadow-brutal hover:bg-emerald-500"
        >
          [SEND QUERY TO /AI RAG SPLIT -&gt;]
        </button>
      </div>

      {/* Broad Command Field Accepting Prefix Modifiers */}
      <div className="border-2 border-indigo-500 bg-slate-900 p-4 shadow-brutal space-y-3">
        <div className="flex items-center gap-2 bg-slate-950 border border-slate-700 px-3 py-2.5">
          <span className="text-xs font-extrabold text-emerald-400">QUERY_TERM://</span>
          <input
            type="text"
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results.length === 0 && rawQuery.trim()) {
                handleLogKnowledgeGap();
              }
            }}
            placeholder='Try prefix syntax: cat:devops query:"replica" | tag:pricing | or type an undocumented topic like "Redis Failover Runbook"...'
            className="flex-1 bg-transparent text-xs text-white outline-none"
          />
          {rawQuery && (
            <button
              onClick={() => setRawQuery('')}
              className="text-[10px] text-slate-400 hover:text-white"
            >
              [CLEAR]
            </button>
          )}
        </div>

        {/* Interactive Syntax Quick Injectors */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span className="text-slate-500 font-bold">SYNTAX PRESETS:</span>
          {[
            'cat:sales query:"objections"',
            'cat:devops query:"replica"',
            'tag:onboarding',
            'owner:elena',
            'Redis Failover Runbook',
          ].map((preset) => (
            <button
              key={preset}
              onClick={() => setRawQuery(preset)}
              className="px-2 py-0.5 border border-slate-700 bg-slate-950 text-slate-300 hover:border-indigo-400 hover:text-white"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {/* Section 7.2: Graceful Failure UI Mitigation when Engine Returns 0 Hits */}
      {results.length === 0 ? (
        <div className="border-2 border-amber-500 bg-amber-950/20 p-6 shadow-brutal space-y-4">
          <div className="flex items-center justify-between">
            <span className="px-2 py-0.5 text-xs font-extrabold bg-amber-500 text-slate-950">
              [!] SEARCH_MISS_EVENT // 0 AUTHORITATIVE NODES MATCHED
            </span>
            <span className="text-xs text-amber-300 font-bold">
              ZERO-HALLUCINATION POLICY ACTIVE
            </span>
          </div>

          <div className="p-3 border border-amber-500/60 bg-slate-950 text-xs text-amber-200 font-bold">
            [!] Target structure undocumented. Select [ENTER] or click below to log &ldquo;
            {rawQuery}&rdquo; as an active Knowledge Gap.
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleLogKnowledgeGap}
              className="px-4 py-2 bg-amber-500 text-slate-950 text-xs font-extrabold hover:bg-amber-400"
            >
              [ENTER] LOG QUERY AS ACTIVE KNOWLEDGE GAP -&gt;
            </button>
            <Link
              href="/console"
              className="px-3 py-2 border border-slate-700 bg-slate-900 text-xs text-slate-200 hover:border-amber-400"
            >
              [VIEW KNOWLEDGE GAPS MATRIX]
            </Link>
          </div>
        </div>
      ) : (
        /* Stacked Rows Highlighting Matched Substrings with System File Paths */
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>MATCHED AUTHORITATIVE NODES: ({results.length})</span>
            <span>RBAC CLEARANCE: {operator.role.toUpperCase()}</span>
          </div>

          {results.map((item) => {
            const sysPath = `/workspace/kb/${item.department.toLowerCase().replace(/\s+/g, '-')}/${item.id}.md`;

            return (
              <div
                key={item.id}
                className="border border-slate-800 bg-slate-900/90 p-4 shadow-brutal hover:border-indigo-500 transition-colors space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="px-2 py-0.5 bg-slate-950 border border-slate-800 text-cyan-400 font-bold">
                    {sysPath}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                        item.validationState === 'authoritative'
                          ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                          : 'bg-rose-950 border-rose-500 text-rose-300'
                      }`}
                    >
                      [{item.validationState.toUpperCase()} // v{item.version}]
                    </span>
                    <span className="text-slate-400">SIG: {item.authorName}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Link
                      href={`/articles/${item.id}`}
                      className="text-sm font-extrabold text-white hover:text-indigo-300"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-slate-300 mt-1">{item.description}</p>
                  </div>
                  <Link
                    href={`/articles/${item.id}`}
                    className="px-3 py-1.5 bg-indigo-600 border border-indigo-400 text-xs font-bold text-white shrink-0 hover:bg-indigo-500"
                  >
                    INSPECT -&gt;
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80 text-[10px]">
                  <span className="text-slate-500">TAGS:</span>
                  {item.tags.map((t) => (
                    <span
                      key={t}
                      className={`px-1.5 py-0.2 border ${
                        cleanText && t.toLowerCase().includes(cleanText.toLowerCase())
                          ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
