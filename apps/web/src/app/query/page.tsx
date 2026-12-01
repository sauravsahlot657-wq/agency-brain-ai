'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  sopArticlesAtom,
  taxonomyListAtom,
  knowledgeGapsAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { aiTerminalMessagesAtom, recentSearchesAtom } from '@/store/query-atoms';
import {
  Search,
  Sparkles,
  FileText,
  AlertTriangle,
  ExternalLink,
  CheckCircle2,
  Plus,
  Clock,
  Tag,
  Folder,
  User,
} from 'lucide-react';

function highlightTerm(text: string, query: string) {
  if (!query || query.trim().length < 2) return text;
  const escaped = query.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === query.trim().toLowerCase() ? (
      <mark
        key={idx}
        className="bg-amber-400/25 text-text-primary font-semibold rounded px-0.5"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function AdvancedSearchContent() {
  const searchParams = useSearchParams();
  const [articles] = useAtom(sopArticlesAtom);
  const [categories] = useAtom(taxonomyListAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setMessages] = useAtom(aiTerminalMessagesAtom);
  const [recentSearches, setRecentSearches] = useAtom(recentSearchesAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [rawQuery, setRawQuery] = useState('');
  const [selectedCatPrefix, setSelectedCatPrefix] = useState('');

  useEffect(() => {
    const qParam = searchParams?.get('q');
    if (qParam) {
      setRawQuery(qParam);
    }
  }, [searchParams]);

  // Parse prefix modifiers (e.g. cat:devops owner:saurav tag:pricing query:"redis")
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

  const handleLogKnowledgeGap = () => {
    const queryLabel = cleanText || rawQuery.trim() || 'Undocumented Procedure';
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
          assignedOwner: operator.name,
          priority: 'medium',
        },
        ...gaps,
      ]);
    }

    setToast({
      type: 'warning',
      message: `Logged "${queryLabel}" to Knowledge Gaps.`,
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
        timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
      },
    ]);
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Advanced Search &amp; Semantic Discovery
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Search across verified SOPs, category prefixes, authors, and vector-indexed knowledge
          </p>
        </div>
        <button
          type="button"
          onClick={handleDispatchToAi}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet self-start sm:self-auto transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Synthesize with AI Assistant</span>
        </button>
      </div>

      {/* Prominent Search Console Card */}
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 sm:p-6 shadow-quiet space-y-4">
        <div className="flex items-center gap-3 rounded-xl bg-secondary/50 border border-border-subtle px-4 py-3 focus-within:bg-surface focus-within:border-accent focus-within:shadow-quiet transition-all">
          <Search className="w-4 h-4 text-accent shrink-0" />
          <input
            type="text"
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && rawQuery.trim()) {
                setRecentSearches((prev) =>
                  [rawQuery.trim(), ...prev.filter((s) => s !== rawQuery.trim())].slice(0, 6)
                );
                if (results.length === 0) {
                  handleLogKnowledgeGap();
                }
              }
            }}
            placeholder='Search documents or use filters like cat:devops query:"replica", tag:pricing, owner:elena...'
            className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
          />
          {rawQuery && (
            <button
              type="button"
              onClick={() => setRawQuery('')}
              className="text-xs text-text-muted hover:text-text-primary px-2 py-0.5 rounded"
            >
              Clear
            </button>
          )}
        </div>

        {/* Filter Presets & Recent Searches */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-text-muted font-medium mr-1">Quick Filters:</span>
            {[
              'cat:sales query:"objections"',
              'cat:devops query:"replica"',
              'tag:onboarding',
              'owner:elena',
              'How do we sell AI Automation services?',
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRawQuery(preset)}
                className="px-2.5 py-1 rounded-lg border border-border-subtle bg-secondary/40 text-text-secondary hover:bg-secondary hover:text-text-primary transition-colors"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
            <Clock className="w-3.5 h-3.5" />
            <span>Recent:</span>
            {recentSearches.slice(0, 3).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRawQuery(r)}
                className="hover:text-accent underline"
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Zero Results — Graceful Knowledge Gap Logging */}
      {results.length === 0 ? (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-8 shadow-quiet space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text-primary">
                  No verified company knowledge found
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  Zero-Hallucination Policy
                </span>
              </div>
              <p className="text-xs text-text-secondary max-w-2xl leading-relaxed">
                No verified SOP matched &ldquo;{rawQuery}&rdquo;. Log this query to the Knowledge
                Gaps panel so department leads can author an authoritative SOP.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pl-13">
            <button
              type="button"
              onClick={handleLogKnowledgeGap}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-xs font-medium text-white shadow-quiet transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log as Active Knowledge Gap</span>
            </button>
            <Link
              href="/console"
              className="px-4 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-primary transition-colors"
            >
              Open Knowledge Gaps Dashboard
            </Link>
          </div>
        </div>
      ) : (
        /* Matched Documents List with Term Highlighting */
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-text-secondary px-1">
            <span>
              Showing <strong className="text-text-primary">{results.length}</strong> verified
              documents
            </span>
            <span>Access tier: {operator.role}</span>
          </div>

          <div className="space-y-3">
            {results.map((item) => {
              const sysPath = `/workspace/kb/${item.department
                .toLowerCase()
                .replace(/\s+/g, '-')}/${item.id}.md`;

              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary text-text-primary font-medium text-[11px]">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: item.categoryColorHex }}
                        />
                        {item.categoryName}
                      </span>
                      <span className="font-mono text-[11px] text-text-muted">{sysPath}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          item.validationState === 'authoritative'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.validationState === 'authoritative' ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertTriangle className="w-3 h-3" />
                        )}
                        {item.validationState === 'authoritative' ? 'Verified' : 'Needs Review'} • v
                        {item.version}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <Link
                        href={`/articles/${item.id}`}
                        className="text-base font-semibold text-text-primary hover:text-accent transition-colors"
                      >
                        {highlightTerm(item.title, cleanText)}
                      </Link>
                      <p className="text-xs text-text-secondary leading-relaxed">
                        {highlightTerm(item.description, cleanText)}
                      </p>
                    </div>
                    <Link
                      href={`/articles/${item.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-secondary hover:bg-accent hover:text-white text-xs font-medium text-text-primary shrink-0 self-start sm:self-center transition-colors"
                    >
                      <span>Open Document</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border-subtle text-[11px] text-text-muted">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.tags.map((t) => (
                        <span
                          key={t}
                          className={`px-2 py-0.5 rounded-md ${
                            cleanText && t.toLowerCase().includes(cleanText.toLowerCase())
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 font-semibold'
                              : 'bg-secondary text-text-secondary'
                          }`}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3">
                      <span>Author: {item.authorName}</span>
                      <span>•</span>
                      <span className="tabular-nums">{item.viewCount} views</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdvancedSearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-text-muted">Loading search workspace...</div>}>
      <AdvancedSearchContent />
    </Suspense>
  );
}
