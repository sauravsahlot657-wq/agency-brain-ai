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

const WEEKLY_QUERY_SERIES = [
  { day: 'MON_01', queries: 48, resolved: 45, misses: 3 },
  { day: 'TUE_02', queries: 64, resolved: 60, misses: 4 },
  { day: 'WED_03', queries: 72, resolved: 67, misses: 5 },
  { day: 'THU_04', queries: 59, resolved: 55, misses: 4 },
  { day: 'FRI_05', queries: 86, resolved: 82, misses: 4 },
  { day: 'SAT_06', queries: 28, resolved: 27, misses: 1 },
  { day: 'SUN_07', queries: 35, resolved: 34, misses: 1 },
];

export default function TelemetryEnginePage() {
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
      description: `Telemetry-generated SOP resolving ${gap.frequency} failed search interactions.`,
      content: `# 1. Operational Guideline\nAuthoritative procedure for: ${gap.queryText}`,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['telemetry-resolved', 'sop'],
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
    setGaps(gaps.map((g) => (g.id === gapId ? { ...g, status: 'resolved', linkedEntryId: newId } : g)));
    setToast({
      type: 'success',
      message: `Converted failed query trend "${gap.queryText}" into ${newSop.title}!`,
    });
  };

  return (
    <div className="p-6 space-y-6 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.J &amp; SECTION 9 :: TELEMETRY ENGINE &amp; CONTENT HEALTH MONITORS
          </div>
          <h1 className="text-xl font-extrabold text-white">
            MATHEMATICAL KPI FORMULATIONS (KCI, TAV, SDR) &amp; USAGE DISTRIBUTIONS
          </h1>
        </div>
        <span className="px-3 py-1 text-xs bg-emerald-950 border border-emerald-500 text-emerald-300 font-bold">
          TELEMETRY_WINDOW: 30_DAYS_ROLLING
        </span>
      </div>

      {/* Section 9 Mathematical Formula Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="border-2 border-indigo-500 bg-slate-900 p-5 shadow-brutal space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-indigo-400">1. KNOWLEDGE COVERAGE INDEX (KCI)</span>
            <span className="px-2 py-0.5 bg-indigo-600 text-white font-extrabold text-sm">
              {kciScore}
            </span>
          </div>
          <div className="p-2.5 bg-slate-950 border border-slate-800 text-xs text-slate-200">
            KCI = Σ(C_i × W_i) / (N_gap + ΣC_i)
          </div>
          <div className="text-[11px] text-slate-400">
            Weighted SOP Sum = {weightedArticlesSum.toFixed(1)} | Total Nodes ΣC_i ={' '}
            {articles.length} | Unresolved Gaps N_gap = {N_gap}
          </div>
        </div>

        <div className="border-2 border-emerald-500 bg-slate-900 p-5 shadow-brutal space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-400">2. TEAM ADOPTION VELOCITY (TAV)</span>
            <span className="px-2 py-0.5 bg-emerald-600 text-white font-extrabold text-sm">
              {tavScore}
            </span>
          </div>
          <div className="p-2.5 bg-slate-950 border border-slate-800 text-xs text-slate-200">
            TAV = U_active × (ΣRead_j + 5×ΣCreate_j) / (Accounts × Δt)
          </div>
          <div className="text-[11px] text-slate-400">
            Active Workforce U_active = {U_active} | Reads = {sumRead} | Creates = {sumCreate} | Δt
            = {deltaT}d
          </div>
        </div>

        <div className="border-2 border-amber-500 bg-slate-900 p-5 shadow-brutal space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-amber-400">3. SEARCH DEGRADATION RATE (SDR)</span>
            <span className="px-2 py-0.5 bg-amber-500 text-slate-950 font-extrabold text-sm">
              {sdrRate}%
            </span>
          </div>
          <div className="p-2.5 bg-slate-950 border border-slate-800 text-xs text-slate-200">
            SDR = (Unresolved Zero-Result Events / Total Queries) × 100%
          </div>
          <div className="text-[11px] text-slate-400">
            Failed Search Events = {totalFailed} | Total Executed Search Volumetrics ={' '}
            {totalVolumetrics}
          </div>
        </div>
      </div>

      {/* Time-Series Query Volume & Horizontal Usage Frequency Indicators */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 6 Cols: Weekly Search & RAG Synthesis Distribution */}
        <div className="xl:col-span-6 border border-slate-800 bg-slate-900 p-5 shadow-brutal space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
            <span className="font-bold text-white">
              TIME-SERIES QUERY &amp; RAG INDEX OPERATIONS (7-DAY)
            </span>
            <span className="text-emerald-400 text-[10px]">AVG LATENCY: 340ms</span>
          </div>
          <div className="space-y-3">
            {WEEKLY_QUERY_SERIES.map((item) => {
              const pct = Math.min(100, Math.round((item.queries / 90) * 100));
              return (
                <div key={item.day} className="space-y-1 text-xs">
                  <div className="flex justify-between text-[11px]">
                    <span className="font-bold text-slate-300">{item.day}</span>
                    <span className="text-slate-400">
                      {item.resolved} GROUNDED //{' '}
                      <span className="text-amber-400">{item.misses} MISSES</span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-950 border border-slate-800 overflow-hidden flex">
                    <div
                      className="bg-indigo-600 h-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 6 Cols: Horizontal Usage Frequency & Content Expiration Matrix */}
        <div className="xl:col-span-6 border border-slate-800 bg-slate-900 p-5 shadow-brutal space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
            <span className="font-bold text-white">
              SOP NODE USAGE FREQUENCY &amp; EXPIRATION INTERVALS
            </span>
            <span className="text-cyan-400 text-[10px]">SORT: MOST_READ</span>
          </div>
          <div className="space-y-2.5">
            {articles
              .slice()
              .sort((a, b) => b.viewCount - a.viewCount)
              .map((art) => {
                const widthPct = Math.min(100, Math.round((art.viewCount / 550) * 100));
                return (
                  <div
                    key={art.id}
                    className="p-2.5 border border-slate-800 bg-slate-950 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/articles/${art.id}`}
                        className="font-bold text-white hover:text-indigo-400 truncate"
                      >
                        {art.title}
                      </Link>
                      <span
                        className={`px-1.5 py-0.2 text-[10px] font-bold uppercase border shrink-0 ${
                          art.validationState === 'authoritative'
                            ? 'border-emerald-600 text-emerald-400'
                            : 'border-rose-600 text-rose-400'
                        }`}
                      >
                        {art.viewCount} READS // {art.validationState}
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-900 overflow-hidden">
                      <div
                        className={
                          art.validationState === 'authoritative'
                            ? 'bg-emerald-500 h-full'
                            : 'bg-rose-500 h-full'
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

      {/* Zero-Result High-Velocity Search Queries -> Instant Draft Conversion */}
      <div className="border border-slate-800 bg-slate-900 p-5 shadow-brutal space-y-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
          <span className="font-bold text-amber-400">
            HIGH-VELOCITY FAILED SEARCH INTERACTIONS (ZERO-RESULT CONVERSION MATRIX)
          </span>
          <span className="text-slate-400 text-[10px]">CLOSED-LOOP TELEMETRY</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {gaps.map((gap) => (
            <div
              key={gap.id}
              className="p-3.5 border border-slate-800 bg-slate-950 flex flex-col justify-between gap-3 text-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-950">
                    {gap.frequency} FAILED HITS
                  </span>
                  <span className="text-[10px] text-slate-400">{gap.originDepartment}</span>
                </div>
                <div className="font-bold text-white mt-1">&ldquo;{gap.queryText}&rdquo;</div>
              </div>
              {gap.status === 'unresolved' ? (
                <button
                  onClick={() => handleInstantGapDraft(gap.id)}
                  className="w-full py-1.5 bg-indigo-600 border border-indigo-400 text-[11px] font-bold text-white hover:bg-indigo-500"
                >
                  [CONVERT TO SOP DRAFT -&gt;]
                </button>
              ) : (
                <Link
                  href={`/articles/${gap.linkedEntryId || 'sop-01'}`}
                  className="w-full py-1.5 text-center bg-emerald-950 border border-emerald-500 text-[11px] font-bold text-emerald-300"
                >
                  [RESOLVED // VIEW SOP]
                </Link>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
