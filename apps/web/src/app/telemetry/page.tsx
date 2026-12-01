'use client';

import React from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  sopArticlesAtom,
  taxonomyListAtom,
  knowledgeGapsAtom,
  operatorsListAtom,
  pendingInvitesAtom,
  activeOperatorAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import {
  BarChart3,
  Compass,
  Users,
  AlertTriangle,
  CheckCircle2,
  Plus,
  ExternalLink,
  Eye,
  TrendingUp,
} from 'lucide-react';

const WEEKLY_QUERY_SERIES = [
  { day: 'Monday', queries: 48, resolved: 45, misses: 3 },
  { day: 'Tuesday', queries: 64, resolved: 60, misses: 4 },
  { day: 'Wednesday', queries: 72, resolved: 67, misses: 5 },
  { day: 'Thursday', queries: 59, resolved: 55, misses: 4 },
  { day: 'Friday', queries: 86, resolved: 82, misses: 4 },
  { day: 'Saturday', queries: 28, resolved: 27, misses: 1 },
  { day: 'Sunday', queries: 35, resolved: 34, misses: 1 },
];

export default function AnalyticsTelemetryPage() {
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [categories] = useAtom(taxonomyListAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [operators] = useAtom(operatorsListAtom);
  const [invites] = useAtom(pendingInvitesAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const unresolvedGaps = gaps.filter((g) => g.status === 'unresolved');
  const N_gap = unresolvedGaps.length;

  let weightedArticlesSum = 0;
  for (const cat of categories) {
    const C_i = articles.filter((a) => a.categoryId === cat.categoryId).length;
    const W_i = cat.importanceWeight || 1.0;
    weightedArticlesSum += C_i * W_i;
  }
  const kciScore =
    N_gap + articles.length > 0
      ? Number((weightedArticlesSum / (N_gap + articles.length)).toFixed(2))
      : 0;

  const U_active = operators.filter((o) => o.status === 'active').length;
  const totalRegistered = Math.max(1, operators.length + invites.length);
  const sumRead = articles.reduce((acc, a) => acc + a.viewCount, 0);
  const sumCreate = articles.length;
  const deltaT = 30;
  const tavScore = Number(
    ((U_active * (sumRead + 5 * sumCreate)) / (totalRegistered * deltaT)).toFixed(1)
  );

  const totalFailed = unresolvedGaps.reduce((acc, g) => acc + g.frequency, 0);
  const totalVolumetrics = totalFailed + Math.round(sumRead * 0.35);
  const sdrRate =
    totalVolumetrics > 0 ? Number(((totalFailed / totalVolumetrics) * 100).toFixed(1)) : 0;

  const handleInstantGapDraft = (gapId: string) => {
    const gap = gaps.find((g) => g.id === gapId);
    if (!gap) return;
    const cat = categories[0];
    const newId = `sop-0${articles.length + 1}`;
    const newSop = {
      id: newId,
      title: `SOP-0${articles.length + 1}: ${gap.queryText.replace(/\?$/, '')}`,
      description: `Analytics-generated SOP resolving ${gap.frequency} failed search interactions.`,
      content: `# 1. Operational Guideline\nAuthoritative procedure for: ${gap.queryText}`,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['analytics-resolved', 'sop'],
      authorId: operator.id,
      authorName: operator.name,
      department: gap.originDepartment,
      accessLevel: ['admin', 'founder', 'manager', 'member'] as any,
      version: '1.0',
      validationState: 'authoritative' as const,
      viewCount: 1,
      helpfulCount: 1,
      notHelpfulCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setArticles([newSop, ...articles]);
    setGaps(
      gaps.map((g) => (g.id === gapId ? { ...g, status: 'resolved', linkedEntryId: newId } : g))
    );
    setToast({
      type: 'success',
      message: `Converted "${gap.queryText}" into ${newSop.title}.`,
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Knowledge Analytics &amp; Telemetry
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Mathematical KPI formulations (KCI, TAV, SDR), search performance, and document consumption trends
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-400 text-xs font-medium self-start sm:self-auto">
          <BarChart3 className="w-3.5 h-3.5" />
          <span>30-Day Rolling Window</span>
        </span>
      </div>

      {/* Mathematical KPI Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700 dark:text-teal-400">
              <Compass className="w-4 h-4" />
              <span>Knowledge Coverage Index (KCI)</span>
            </span>
            <span className="text-2xl font-semibold text-text-primary tabular-nums">
              {kciScore}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/50 border border-border-subtle font-mono text-xs text-text-primary">
            KCI = Σ(Cᵢ × Wᵢ) / (N_gap + ΣCᵢ)
          </div>
          <p className="text-xs text-text-secondary tabular-nums">
            Weighted SOP Sum = {weightedArticlesSum.toFixed(1)} • Total Articles ΣCᵢ ={' '}
            {articles.length} • Open Gaps N_gap = {N_gap}
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-accent">
              <Users className="w-4 h-4" />
              <span>Team Adoption Velocity (TAV)</span>
            </span>
            <span className="text-2xl font-semibold text-text-primary tabular-nums">
              {tavScore}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/50 border border-border-subtle font-mono text-xs text-text-primary">
            TAV = U_active × (ΣRead + 5×ΣCreate) / (Accounts × Δt)
          </div>
          <p className="text-xs text-text-secondary tabular-nums">
            Active Members = {U_active} • Total Reads = {sumRead} • Articles = {sumCreate} • Window
            = {deltaT}d
          </p>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <AlertTriangle className="w-4 h-4" />
              <span>Search Degradation Rate (SDR)</span>
            </span>
            <span className="text-2xl font-semibold text-text-primary tabular-nums">
              {sdrRate}%
            </span>
          </div>
          <div className="p-3 rounded-xl bg-secondary/50 border border-border-subtle font-mono text-xs text-text-primary">
            SDR = (Unresolved Misses / Total Queries) × 100%
          </div>
          <p className="text-xs text-text-secondary tabular-nums">
            Unresolved Miss Events = {totalFailed} • Total Queries = {totalVolumetrics}
          </p>
        </div>
      </div>

      {/* Query Volume & Document Usage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 6 Cols: Weekly Search Distribution */}
        <div className="xl:col-span-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Daily Search &amp; Retrieval Breakdown
              </h2>
              <p className="text-xs text-text-secondary">
                Grounded retrievals vs unanswered query misses over the past 7 days
              </p>
            </div>
            <span className="text-xs font-medium text-teal-600 dark:text-teal-400 tabular-nums">
              340ms avg latency
            </span>
          </div>

          <div className="space-y-3.5">
            {WEEKLY_QUERY_SERIES.map((item) => {
              const resolvedPct = Math.min(100, Math.round((item.resolved / 90) * 100));
              const missPct = Math.min(100, Math.round((item.misses / 90) * 100));
              return (
                <div key={item.day} className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-text-primary">{item.day}</span>
                    <span className="text-text-secondary tabular-nums">
                      <span className="text-teal-600 dark:text-teal-400 font-medium">
                        {item.resolved} grounded
                      </span>{' '}
                      •{' '}
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        {item.misses} misses
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden flex">
                    <div
                      className="bg-[#0D9488] h-full transition-all"
                      style={{ width: `${resolvedPct}%` }}
                    />
                    <div
                      className="bg-[#E11D48] h-full transition-all"
                      style={{ width: `${missPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 6 Cols: Document Read Frequency */}
        <div className="xl:col-span-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Document Read Engagement &amp; Freshness
              </h2>
              <p className="text-xs text-text-secondary">
                Most referenced operational articles ranked by team read volume
              </p>
            </div>
            <TrendingUp className="w-4 h-4 text-accent" />
          </div>

          <div className="space-y-3">
            {articles
              .slice()
              .sort((a, b) => b.viewCount - a.viewCount)
              .map((art) => {
                const widthPct = Math.min(100, Math.round((art.viewCount / 550) * 100));
                return (
                  <div
                    key={art.id}
                    className="p-3 rounded-xl border border-border-subtle bg-secondary/30 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/articles/${art.id}`}
                        className="font-semibold text-text-primary hover:text-accent truncate"
                      >
                        {art.title}
                      </Link>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 text-text-secondary tabular-nums">
                          <Eye className="w-3 h-3 text-text-muted" />
                          {art.viewCount}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                            art.validationState === 'authoritative'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {art.validationState === 'authoritative' ? 'Verified' : 'Needs Review'}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={
                          art.validationState === 'authoritative'
                            ? 'bg-[#5B61D6] h-full rounded-full'
                            : 'bg-amber-500 h-full rounded-full'
                        }
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Closed-Loop Knowledge Gap Conversion */}
      <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              High-Frequency Unanswered Queries
            </h2>
            <p className="text-xs text-text-secondary">
              Convert recurring search misses directly into authoritative SOP drafts
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {gaps.map((gap) => (
            <div
              key={gap.id}
              className="p-4 rounded-xl border border-border-subtle bg-secondary/30 flex flex-col justify-between gap-4 text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-400 tabular-nums">
                    {gap.frequency} misses
                  </span>
                  <span className="text-[11px] text-text-muted">{gap.originDepartment}</span>
                </div>
                <div className="font-semibold text-text-primary leading-snug">
                  &ldquo;{gap.queryText}&rdquo;
                </div>
              </div>

              {gap.status === 'unresolved' ? (
                <button
                  type="button"
                  onClick={() => handleInstantGapDraft(gap.id)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Convert to SOP Draft</span>
                </button>
              ) : (
                <Link
                  href={`/articles/${gap.linkedEntryId || 'sop-01'}`}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-medium"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Resolved • View SOP</span>
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
