'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  sopArticlesAtom,
  taxonomyListAtom,
  knowledgeGapsAtom,
  sourceDocumentsAtom,
  operatorsListAtom,
  pendingInvitesAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { TelemetryCard } from '@/components/ui/telemetry-card';

export default function BentoBoxConsolePage() {
  const router = useRouter();
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [categories, setCategories] = useAtom(taxonomyListAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [documents, setDocuments] = useAtom(sourceDocumentsAtom);
  const [operators] = useAtom(operatorsListAtom);
  const [invites] = useAtom(pendingInvitesAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setToast] = useAtom(systemToastAtom);

  // Maximized Bento Widget State (Double-clicking any bento widget maximizes it into a dedicated slot!)
  const [maximizedWidget, setMaximizedWidget] = useState<string | null>(null);

  // Document Ingestion Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('AI_Automation_Sales_Playbook.pdf');
  const [uploadCategory, setUploadCategory] = useState('cat-sales');
  const [uploadText, setUploadText] = useState(
    `# 1. AI Automation Service Packaging\nOur agency delivers fixed-scope RAG Knowledge Assistants ($25,000 MVP) and Multi-Agent Workflow Automation retainers ($9,500/mo).\n\n# 2. Discovery Qualification\nVerify the client has at least 50+ internal SOPs, PDFs, or Notion playbooks before scoping Qdrant vector ingestion.`
  );

  // --- Calculate Specification Section 9 Mathematical KPIs ---
  const unresolvedGaps = gaps.filter((g) => g.status === 'unresolved');
  const N_gap = unresolvedGaps.length;

  let weightedSum = 0;
  for (const cat of categories) {
    const count = articles.filter((a) => a.categoryId === cat.categoryId).length;
    weightedSum += count * (cat.importanceWeight || 1.2);
  }
  const kciScore =
    N_gap + articles.length > 0
      ? Number((weightedSum / (N_gap + articles.length)).toFixed(2))
      : 0;

  const activeUsers = operators.filter((o) => o.status === 'active').length;
  const totalAccounts = Math.max(1, operators.length + invites.length);
  const totalReads = articles.reduce((acc, a) => acc + a.viewCount, 0);
  const tavScore = Number(
    ((activeUsers * (totalReads + 5 * articles.length)) / (totalAccounts * 30)).toFixed(1)
  );

  const failedSearchEvents = unresolvedGaps.reduce((acc, g) => acc + g.frequency, 0);
  const totalQueries = failedSearchEvents + Math.round(totalReads * 0.35);
  const sdrPercentage =
    totalQueries > 0 ? Number(((failedSearchEvents / totalQueries) * 100).toFixed(1)) : 0;

  const staleArticles = articles.filter((a) => a.validationState === 'degraded');

  // --- Actionable Conversion: Convert Knowledge Gap -> Authoritative Draft SOP (Section 7.5) ---
  const handleConvertGapToSop = (gapId: string) => {
    const targetGap = gaps.find((g) => g.id === gapId);
    if (!targetGap) return;

    const matchedCat =
      categories.find((c) =>
        c.structuralName.toLowerCase().includes(targetGap.originDepartment.toLowerCase())
      ) || categories[0];

    const newSopId = `sop-0${articles.length + 1}`;
    const newSop = {
      id: newSopId,
      title: `SOP-0${articles.length + 1}: ${targetGap.queryText.replace(/\?$/, '')}`,
      description: `Auto-populated draft resolving Knowledge Gap (${targetGap.frequency} search misses from ${targetGap.originDepartment}).`,
      content: `# 1. Operational Scope\nThis SOP addresses the previously undocumented query: **"${targetGap.queryText}"**.\n\n# 2. Execution Protocol\n1. Validate prerequisites with the ${targetGap.originDepartment} Lead.\n2. Execute standardized delivery checklist and record verification metrics.\n3. Update client or internal stakeholders within the 2-hour SLA window.`,
      categoryId: matchedCat.categoryId,
      categoryName: matchedCat.structuralName,
      categoryColorHex: matchedCat.layoutThemeHex,
      tags: ['gap-resolved', targetGap.originDepartment.toLowerCase(), 'sop'],
      authorId: operator.id,
      authorName: `${operator.name} (${operator.role})`,
      department: targetGap.originDepartment,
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
      gaps.map((g) =>
        g.id === gapId ? { ...g, status: 'resolved', linkedEntryId: newSopId } : g
      )
    );
    setToast({
      type: 'success',
      message: `Converted Gap "${targetGap.queryText}" into ${newSop.title} & alerted original searchers!`,
    });
  };

  // --- Document Upload & LangChain Chunking Simulation ---
  const handleDocumentIngest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName.trim()) return;

    const ext = (uploadFileName.split('.').pop() || 'pdf').toLowerCase() as
      | 'pdf'
      | 'docx'
      | 'txt'
      | 'md';
    const chunkCount = Math.max(3, Math.ceil(uploadText.length / 180));
    const cat = categories.find((c) => c.categoryId === uploadCategory) || categories[0];

    const newDoc = {
      id: `doc-${Date.now()}`,
      fileName: uploadFileName,
      fileType: (['pdf', 'docx', 'txt', 'md'].includes(ext) ? ext : 'pdf') as
        | 'pdf'
        | 'docx'
        | 'txt'
        | 'md',
      fileSizeBytes: Math.max(42000, uploadText.length * 120),
      categoryId: cat.categoryId,
      uploadedBy: operator.name,
      status: 'ready' as const,
      chunkCount,
      createdAt: new Date().toISOString(),
    };

    const newSopId = `sop-0${articles.length + 1}`;
    const newSop = {
      id: newSopId,
      title: `SOP-0${articles.length + 1}: ${uploadFileName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ')}`,
      description: `Ingested from ${uploadFileName} (${chunkCount} chunks @ 600 tokens / 100 overlap in Qdrant).`,
      content: uploadText,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['ingested', ext, cat.structuralName.toLowerCase().split(' ')[0]],
      authorId: operator.id,
      authorName: operator.name,
      department: operator.department,
      accessLevel: ['admin', 'founder', 'manager', 'member'] as any,
      version: '1.0',
      validationState: 'authoritative' as const,
      viewCount: 1,
      helpfulCount: 1,
      notHelpfulCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setDocuments([newDoc, ...documents]);
    setArticles([newSop, ...articles]);
    setCategories(
      categories.map((c) =>
        c.categoryId === cat.categoryId
          ? { ...c, childNodeVolume: c.childNodeVolume + 1 }
          : c
      )
    );
    setUploadModalOpen(false);
    setToast({
      type: 'success',
      message: `Ingested ${uploadFileName} -> Extracted text -> ${chunkCount} vectors stored in Qdrant!`,
    });
  };

  return (
    <div className="p-5 space-y-5 font-mono">
      {/* Top Executive Console Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.C :: BENTO-BOX CONSOLE MATRIX (DOUBLE-CLICK ANY WIDGET TO MAXIMIZE)
          </div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            OPERATIONAL TELEMETRY &amp; RAG KNOWLEDGE COMMAND CENTER
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setUploadModalOpen(true)}
            className="px-3 py-1.5 bg-indigo-600 border border-indigo-400 text-xs font-bold text-white shadow-brutal hover:bg-indigo-500"
          >
            [+ INGEST DOCUMENT (PDF/DOCX/MD)]
          </button>
          <button
            onClick={() => setAiOpen(true)}
            className="px-3 py-1.5 bg-emerald-600 border border-emerald-300 text-xs font-bold text-white shadow-brutal hover:bg-emerald-500"
          >
            [OPEN /AI RAG TERMINAL]
          </button>
        </div>
      </div>

      {/* Maximized Bento Widget Banner */}
      {maximizedWidget && (
        <div className="flex items-center justify-between px-4 py-2 border-2 border-indigo-500 bg-indigo-950/40 text-xs">
          <span className="font-bold text-indigo-300">
            [MAXIMIZED_BENTO_SLOT] :: Focused on {maximizedWidget}
          </span>
          <button
            onClick={() => setMaximizedWidget(null)}
            className="px-2 py-0.5 bg-slate-900 border border-slate-700 text-white hover:border-indigo-400"
          >
            [RESTORE BENTO GRID]
          </button>
        </div>
      )}

      {/* Row 1: Multi-Axis KPI Grid (4 High-Density Bento Boxes) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <TelemetryCard
          telemetryTitle="KNOWLEDGE COVERAGE (KCI)"
          currentValue={kciScore}
          historicalDeltaValue={14.2}
          temporalContextLabel={`Formula: Σ(Ci×Wi) / (Ngap + ΣCi)`}
          formulaHint={`N_gap=${N_gap}`}
          accentColor="indigo"
          onDoubleClick={() => router.push('/telemetry')}
          historicalChartSeries={[
            { timestampDay: 'D1', metricValue: 62 },
            { timestampDay: 'D2', metricValue: 70 },
            { timestampDay: 'D3', metricValue: 75 },
            { timestampDay: 'D4', metricValue: 84 },
            { timestampDay: 'D5', metricValue: 92 },
          ]}
        />

        <TelemetryCard
          telemetryTitle="TEAM ADOPTION VELOCITY (TAV)"
          currentValue={tavScore}
          historicalDeltaValue={18.6}
          temporalContextLabel={`${activeUsers}/${totalAccounts} Active Operators (30d)`}
          formulaHint="U_act × (R + 5C)"
          accentColor="emerald"
          onDoubleClick={() => router.push('/telemetry')}
          historicalChartSeries={[
            { timestampDay: 'D1', metricValue: 50 },
            { timestampDay: 'D2', metricValue: 65 },
            { timestampDay: 'D3', metricValue: 78 },
            { timestampDay: 'D4', metricValue: 88 },
            { timestampDay: 'D5', metricValue: 95 },
          ]}
        />

        <TelemetryCard
          telemetryTitle="SEARCH DEGRADATION (SDR)"
          currentValue={`${sdrPercentage}%`}
          historicalDeltaValue={-4.8}
          temporalContextLabel={`${failedSearchEvents} Misses / ${totalQueries} Queries`}
          formulaHint="Miss / Total × 100"
          accentColor="amber"
          onDoubleClick={() => setMaximizedWidget('KNOWLEDGE_GAPS_QUEUE')}
          historicalChartSeries={[
            { timestampDay: 'D1', metricValue: 45 },
            { timestampDay: 'D2', metricValue: 38 },
            { timestampDay: 'D3', metricValue: 30 },
            { timestampDay: 'D4', metricValue: 25 },
            { timestampDay: 'D5', metricValue: 18 },
          ]}
        />

        <TelemetryCard
          telemetryTitle="INDEXED SOP NODES & CHUNKS"
          currentValue={`${articles.length} SOPs`}
          historicalDeltaValue={22.0}
          temporalContextLabel={`${documents.reduce((a, d) => a + d.chunkCount, 0)} Qdrant Vectors (4ms p50)`}
          formulaHint={`${staleArticles.length} Stale`}
          accentColor="cyan"
          onDoubleClick={() => router.push('/explorer')}
          historicalChartSeries={[
            { timestampDay: 'D1', metricValue: 40 },
            { timestampDay: 'D2', metricValue: 55 },
            { timestampDay: 'D3', metricValue: 70 },
            { timestampDay: 'D4', metricValue: 85 },
            { timestampDay: 'D5', metricValue: 100 },
          ]}
        />
      </div>

      {/* Row 2: Pending Knowledge Gaps Queue + Document Ingestion & Aging Matrix */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Pending Knowledge Gaps Queue (Section 7 Closed-Loop Architecture) */}
        {(!maximizedWidget || maximizedWidget === 'KNOWLEDGE_GAPS_QUEUE') && (
          <div
            onDoubleClick={() =>
              setMaximizedWidget(
                maximizedWidget === 'KNOWLEDGE_GAPS_QUEUE' ? null : 'KNOWLEDGE_GAPS_QUEUE'
              )
            }
            className={`${
              maximizedWidget === 'KNOWLEDGE_GAPS_QUEUE' ? 'xl:col-span-12' : 'xl:col-span-7'
            } border border-slate-800 bg-slate-900/80 shadow-brutal flex flex-col`}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-amber-500 inline-block" />
                <span className="text-xs font-bold text-white">
                  PENDING KNOWLEDGE GAPS QUEUE (UNANSWERED QUERIES)
                </span>
              </div>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-slate-950">
                {unresolvedGaps.length} UNRESOLVED
              </span>
            </div>

            <div className="p-4 space-y-2.5 flex-1">
              {gaps.map((gap) => (
                <div
                  key={gap.id}
                  className={`p-3 border flex flex-wrap items-center justify-between gap-3 ${
                    gap.status === 'resolved'
                      ? 'border-emerald-800/60 bg-emerald-950/15'
                      : 'border-slate-800 bg-slate-950 hover:border-amber-500/70'
                  }`}
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-bold ${
                          gap.status === 'resolved'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-500 text-slate-950'
                        }`}
                      >
                        {gap.frequency}x QUERIES
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] border border-slate-700 text-slate-300">
                        DEPT: {gap.originDepartment.toUpperCase()}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        BY: {gap.requestedBy}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-white truncate">
                      &ldquo;{gap.queryText}&rdquo;
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {gap.status === 'unresolved' ? (
                      <button
                        onClick={() => handleConvertGapToSop(gap.id)}
                        className="px-2.5 py-1.5 bg-indigo-600 border border-indigo-400 text-[11px] font-bold text-white hover:bg-indigo-500"
                      >
                        [AUTO-POPULATE DRAFT SOP -&gt;]
                      </button>
                    ) : (
                      <Link
                        href={`/articles/${gap.linkedEntryId || 'sop-01'}`}
                        className="px-2.5 py-1.5 bg-emerald-950 border border-emerald-500 text-[11px] font-bold text-emerald-300"
                      >
                        [RESOLVED // VIEW SOP]
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document Aging Matrix & Qdrant Ingestion Pipeline Status */}
        {(!maximizedWidget || maximizedWidget === 'INGESTION_PIPELINE') && (
          <div
            onDoubleClick={() =>
              setMaximizedWidget(
                maximizedWidget === 'INGESTION_PIPELINE' ? null : 'INGESTION_PIPELINE'
              )
            }
            className={`${
              maximizedWidget === 'INGESTION_PIPELINE' ? 'xl:col-span-12' : 'xl:col-span-5'
            } border border-slate-800 bg-slate-900/80 shadow-brutal flex flex-col`}
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950">
              <span className="text-xs font-bold text-white">
                INGESTED SOURCE DOCUMENTS &amp; AGING MATRIX
              </span>
              <span className="text-[10px] text-emerald-400">600 TOKENS // 100 OVERLAP</span>
            </div>

            <div className="p-4 space-y-2.5 flex-1">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="p-2.5 border border-slate-800 bg-slate-950 flex items-center justify-between text-xs"
                >
                  <div className="truncate pr-2">
                    <div className="font-bold text-slate-200 truncate">{doc.fileName}</div>
                    <div className="text-[10px] text-slate-500">
                      Uploaded by {doc.uploadedBy} • {(doc.fileSizeBytes / 1024).toFixed(0)} KB
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-1.5 py-0.5 text-[10px] border border-slate-700 text-cyan-300">
                      {doc.chunkCount} CHUNKS
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold bg-emerald-950 border border-emerald-500 text-emerald-400 uppercase">
                      {doc.status}
                    </span>
                  </div>
                </div>
              ))}

              {/* Stale Target Triggers */}
              <div className="pt-2 border-t border-slate-800">
                <div className="text-[10px] font-bold text-rose-400 uppercase mb-1.5">
                  [!] STALE TARGET TRIGGERS (&gt;30 DAYS WITHOUT REVISION):
                </div>
                {staleArticles.map((st) => (
                  <Link
                    key={st.id}
                    href={`/articles/${st.id}`}
                    className="flex items-center justify-between p-2 border border-rose-800/70 bg-rose-950/20 hover:border-rose-500 text-xs"
                  >
                    <span className="font-bold text-rose-200 truncate">{st.title}</span>
                    <span className="px-1.5 py-0.5 text-[10px] bg-rose-600 text-white font-bold shrink-0">
                      DEGRADED // v{st.version}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Row 3: Zero-State / Authoritative SOP Quick Access Matrix */}
      <div className="border border-slate-800 bg-slate-900/80 shadow-brutal">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950">
          <span className="text-xs font-bold text-white">
            AUTHORITATIVE SOP REGISTRY &amp; LIVE ACTIVITY STREAM
          </span>
          <Link
            href="/explorer"
            className="text-[11px] text-indigo-400 font-bold hover:underline"
          >
            [OPEN MILLER-COLUMN EXPLORER -&gt;]
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-4">
          {articles.map((art) => (
            <Link
              key={art.id}
              href={`/articles/${art.id}`}
              className="p-3.5 border border-slate-800 bg-slate-950 hover:border-indigo-500 transition-colors flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className="px-1.5 py-0.5 text-[10px] font-bold border"
                    style={{
                      borderColor: art.categoryColorHex,
                      color: art.categoryColorHex,
                    }}
                  >
                    {art.categoryName.toUpperCase()}
                  </span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-bold uppercase border ${
                      art.validationState === 'authoritative'
                        ? 'bg-emerald-950 border-emerald-600 text-emerald-300'
                        : 'bg-rose-950 border-rose-600 text-rose-300'
                    }`}
                  >
                    {art.validationState} // v{art.version}
                  </span>
                </div>
                <h3 className="text-xs font-extrabold text-white mb-1">{art.title}</h3>
                <p className="text-[11px] text-slate-400 line-clamp-2">{art.description}</p>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-900 text-[10px] text-slate-500">
                <span>OWNER: {art.authorName}</span>
                <span>{art.viewCount} READS</span>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Document Upload & LangChain Ingestion Modal */}
      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-xl border-2 border-indigo-500 bg-slate-900 shadow-brutal-indigo font-mono">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950">
              <span className="text-xs font-bold text-indigo-400">
                [INGESTION PIPELINE // UPLOAD PDF, DOCX, TXT, MARKDOWN]
              </span>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                [X]
              </button>
            </div>
            <form onSubmit={handleDocumentIngest} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  DOCUMENT FILENAME (SUPPORTED: .PDF, .DOCX, .TXT, .MD)
                </label>
                <input
                  type="text"
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  TARGET TAXONOMY CATEGORY
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-indigo-500"
                >
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.structuralName} ({c.glyphIdentifier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  EXTRACTED DOCUMENT TEXT PAYLOAD (WILL CHUNK @ 600 TOKENS / 100 OVERLAP)
                </label>
                <textarea
                  rows={5}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 p-3 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[10px] text-slate-400">
                  Pipeline: PyPDF/docx -&gt; LangChain Splitter -&gt; OpenAI Embed -&gt; Qdrant
                </span>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 border border-emerald-400 font-bold text-white hover:bg-emerald-500"
                >
                  EXECUTE INGESTION -&gt;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
