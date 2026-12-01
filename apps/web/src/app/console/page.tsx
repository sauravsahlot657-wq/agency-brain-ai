'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
  workspaceActivityAtom,
  globalUploadModalOpenAtom,
} from '@/store/workspace-atoms';
import {
  BookOpen,
  Sparkles,
  Upload,
  Plus,
  Users,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  TrendingUp,
  FileText,
  FolderTree,
  Search,
  ChevronRight,
  ShieldCheck,
  Activity,
  Compass,
  UserCheck,
  X,
  Eye,
} from 'lucide-react';

type TimeRangeKey = '7d' | '30d' | '90d';

interface ChartDataPoint {
  label: string;
  totalQueries: number;
  successful: number;
  unsuccessful: number;
}

const ANALYTICS_SERIES: Record<TimeRangeKey, ChartDataPoint[]> = {
  '7d': [
    { label: 'Mon', totalQueries: 48, successful: 44, unsuccessful: 4 },
    { label: 'Tue', totalQueries: 64, successful: 59, unsuccessful: 5 },
    { label: 'Wed', totalQueries: 72, successful: 67, unsuccessful: 5 },
    { label: 'Thu', totalQueries: 59, successful: 55, unsuccessful: 4 },
    { label: 'Fri', totalQueries: 86, successful: 81, unsuccessful: 5 },
    { label: 'Sat', totalQueries: 32, successful: 30, unsuccessful: 2 },
    { label: 'Sun', totalQueries: 41, successful: 37, unsuccessful: 4 },
  ],
  '30d': [
    { label: 'Wk 1', totalQueries: 245, successful: 221, unsuccessful: 24 },
    { label: 'Wk 2', totalQueries: 312, successful: 289, unsuccessful: 23 },
    { label: 'Wk 3', totalQueries: 368, successful: 347, unsuccessful: 21 },
    { label: 'Wk 4', totalQueries: 418, successful: 398, unsuccessful: 20 },
  ],
  '90d': [
    { label: 'Sep', totalQueries: 860, successful: 774, unsuccessful: 86 },
    { label: 'Oct', totalQueries: 1120, successful: 1035, unsuccessful: 85 },
    { label: 'Nov', totalQueries: 1343, successful: 1255, unsuccessful: 88 },
  ],
};

export default function QuietEleganceDashboardPage() {
  const router = useRouter();
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [categories, setCategories] = useAtom(taxonomyListAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [documents, setDocuments] = useAtom(sourceDocumentsAtom);
  const [operators] = useAtom(operatorsListAtom);
  const [invites] = useAtom(pendingInvitesAtom);
  const [operator, setOperator] = useAtom(activeOperatorAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [activities, setActivities] = useAtom(workspaceActivityAtom);
  const [globalUploadOpen, setGlobalUploadOpen] = useAtom(globalUploadModalOpenAtom);

  const [timeRange, setTimeRange] = useState<TimeRangeKey>('7d');
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);
  const [expandedGapId, setExpandedGapId] = useState<string | null>(null);
  const [gapFilter, setGapFilter] = useState<'unresolved' | 'all'>('unresolved');

  // Upload Knowledge Modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('AI_Automation_Sales_Playbook.pdf');
  const [uploadCategory, setUploadCategory] = useState('cat-sales');
  const [uploadText, setUploadText] = useState(
    `# 1. AI Automation Service Packaging\nOur agency delivers fixed-scope RAG Knowledge Assistants ($25,000 MVP) and Multi-Agent Workflow Automation retainers ($9,500/mo).\n\n# 2. Discovery Qualification\nVerify the client has at least 50+ internal SOPs, PDFs, or Notion playbooks before scoping Qdrant vector ingestion.`
  );

  // Create New SOP Modal
  const [createSopOpen, setCreateSopOpen] = useState(false);
  const [newSopTitle, setNewSopTitle] = useState('');
  const [newSopDesc, setNewSopDesc] = useState('');
  const [newSopCat, setNewSopCat] = useState('cat-ops');
  const [newSopContent, setNewSopContent] = useState(
    '# 1. Purpose & Scope\nDefine the operational standard and owner responsibilities.\n\n# 2. Execution Steps\n1. Verify prerequisites and access permissions.\n2. Execute checklist and record validation.'
  );

  useEffect(() => {
    if (globalUploadOpen) {
      setUploadModalOpen(true);
      setGlobalUploadOpen(false);
    }
  }, [globalUploadOpen, setGlobalUploadOpen]);

  const canManageKnowledge =
    operator.role === 'admin' || operator.role === 'founder' || operator.role === 'manager';

  // --- Calculate Real Operational Metrics ---
  const unresolvedGaps = useMemo(
    () => gaps.filter((g) => g.status === 'unresolved'),
    [gaps]
  );
  const N_gap = unresolvedGaps.length;

  const { kciScore, kciPercent } = useMemo(() => {
    let weightedSum = 0;
    for (const cat of categories) {
      const count = articles.filter((a) => a.categoryId === cat.categoryId).length;
      weightedSum += count * (cat.importanceWeight || 1.2);
    }
    const raw =
      N_gap + articles.length > 0
        ? Number((weightedSum / (N_gap + articles.length)).toFixed(2))
        : 0;
    // Normalize KCI against theoretical max (~1.45) for the circular visual gauge
    const pct = Math.min(98, Math.max(15, Math.round((raw / 1.35) * 100)));
    return { kciScore: raw, kciPercent: pct };
  }, [articles, categories, N_gap]);

  const activeUsers = operators.filter((o) => o.status === 'active').length;
  const totalAccounts = Math.max(1, operators.length + invites.length);
  const adoptionRatePct = Math.round((activeUsers / totalAccounts) * 100);
  const totalReads = articles.reduce((acc, a) => acc + a.viewCount, 0);
  const tavScore = Number(
    ((activeUsers * (totalReads + 5 * articles.length)) / (totalAccounts * 30)).toFixed(1)
  );

  const authoritativeArticles = articles.filter((a) => a.validationState === 'authoritative');
  const staleArticles = articles.filter((a) => a.validationState === 'degraded');
  const freshnessPct =
    articles.length > 0
      ? Math.round((authoritativeArticles.length / articles.length) * 100)
      : 100;

  const failedSearchEvents = unresolvedGaps.reduce((acc, g) => acc + g.frequency, 0);
  const totalChunksCount = documents.reduce((acc, d) => acc + d.chunkCount, 0);

  // --- Dynamic Time-Of-Day Greeting ---
  const firstName = operator.name.split(' ')[0] || 'Saurav';
  const currentFormattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());
  }, []);

  // --- Convert Knowledge Gap into SOP Draft ---
  const handleConvertGapToSop = (gapId: string) => {
    if (!canManageKnowledge) {
      setToast({
        type: 'warning',
        message: 'Manager or Founder permissions are required to provision SOP drafts from gaps.',
      });
      return;
    }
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
      description: `Authoritative SOP draft resolving Knowledge Gap (${targetGap.frequency} search misses from ${targetGap.originDepartment}).`,
      content: `# 1. Operational Scope\nThis SOP addresses the previously undocumented query: **"${targetGap.queryText}"**.\n\n# 2. Execution Protocol\n1. Validate prerequisites with the ${targetGap.originDepartment} Lead.\n2. Execute standardized delivery checklist and record verification metrics.\n3. Update client or internal stakeholders within the 2-hour SLA window.`,
      categoryId: matchedCat.categoryId,
      categoryName: matchedCat.structuralName,
      categoryColorHex: matchedCat.layoutThemeHex,
      tags: ['gap-resolved', targetGap.originDepartment.toLowerCase(), 'sop'],
      authorId: operator.id,
      authorName: operator.name,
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
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'gap_resolved',
        title: `Resolved gap via ${newSop.id.toUpperCase()}`,
        detail: `Converted "${targetGap.queryText}" into an authoritative SOP`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
        targetHref: `/articles/${newSopId}`,
      },
      ...activities,
    ]);
    setToast({
      type: 'success',
      message: `Created ${newSop.title} and marked knowledge gap resolved.`,
    });
  };

  const handleMarkGapResolved = (gapId: string) => {
    if (!canManageKnowledge) return;
    const targetGap = gaps.find((g) => g.id === gapId);
    if (!targetGap) return;

    setGaps(
      gaps.map((g) =>
        g.id === gapId ? { ...g, status: 'resolved', linkedEntryId: 'sop-01' } : g
      )
    );
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'gap_resolved',
        title: 'Knowledge gap marked resolved',
        detail: `"${targetGap.queryText}" verified by ${operator.name}`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
      },
      ...activities,
    ]);
    setToast({
      type: 'success',
      message: `Knowledge gap "${targetGap.queryText}" marked resolved.`,
    });
  };

  const handleAssignGapOwner = (gapId: string, ownerName: string) => {
    setGaps(
      gaps.map((g) => (g.id === gapId ? { ...g, assignedOwner: ownerName } : g))
    );
    setToast({
      type: 'info',
      message: `Assigned knowledge gap to ${ownerName}.`,
    });
  };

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
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'document_uploaded',
        title: `Uploaded ${uploadFileName}`,
        detail: `Extracted & indexed ${chunkCount} semantic vector chunks into ${cat.structuralName}`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
        targetHref: `/articles/${newSopId}`,
      },
      ...activities,
    ]);
    setUploadModalOpen(false);
    setToast({
      type: 'success',
      message: `Uploaded ${uploadFileName} and indexed ${chunkCount} vector chunks into Qdrant.`,
    });
  };

  const handleCreateSopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSopTitle.trim()) return;
    const cat = categories.find((c) => c.categoryId === newSopCat) || categories[0];
    const id = `sop-0${articles.length + 1}`;
    const created = {
      id,
      title: newSopTitle.startsWith('SOP-')
        ? newSopTitle
        : `SOP-0${articles.length + 1}: ${newSopTitle}`,
      description: newSopDesc || 'Standard operating procedure added from workspace command center.',
      content: newSopContent,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['sop', cat.structuralName.toLowerCase().split(' ')[0]],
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

    setArticles([created, ...articles]);
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'sop_updated',
        title: `Created ${created.title}`,
        detail: `Published authoritative v1.0 in ${cat.structuralName}`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
        targetHref: `/articles/${id}`,
      },
      ...activities,
    ]);
    setCreateSopOpen(false);
    setNewSopTitle('');
    setNewSopDesc('');
    setToast({
      type: 'success',
      message: `Published ${created.title} and queued vector embeddings.`,
    });
  };

  // --- SVG Chart Coordinate Math ---
  const activeSeries = ANALYTICS_SERIES[timeRange];
  const chartMax = useMemo(
    () => Math.max(...activeSeries.map((d) => d.totalQueries), 10) * 1.12,
    [activeSeries]
  );

  const buildSvgPoints = (key: 'totalQueries' | 'successful' | 'unsuccessful') => {
    const width = 640;
    const height = 210;
    const padX = 28;
    const padY = 18;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    return activeSeries.map((pt, i) => {
      const x =
        activeSeries.length === 1
          ? width / 2
          : padX + (i / (activeSeries.length - 1)) * usableW;
      const y = padY + usableH - (pt[key] / chartMax) * usableH;
      return { x, y, value: pt[key], label: pt.label };
    });
  };

  const buildSmoothPath = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cpx1 = p0.x + (p1.x - p0.x) * 0.45;
      const cpy1 = p0.y;
      const cpx2 = p0.x + (p1.x - p0.x) * 0.55;
      const cpy2 = p1.y;
      d += ` C ${cpx1} ${cpy1}, ${cpx2} ${cpy2}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const totalPoints = buildSvgPoints('totalQueries');
  const successPoints = buildSvgPoints('successful');
  const failPoints = buildSvgPoints('unsuccessful');

  const totalLinePath = buildSmoothPath(totalPoints);
  const successLinePath = buildSmoothPath(successPoints);
  const failLinePath = buildSmoothPath(failPoints);

  const totalAreaPath =
    totalPoints.length > 1
      ? `${totalLinePath} L ${totalPoints[totalPoints.length - 1].x} 192 L ${totalPoints[0].x} 192 Z`
      : '';
  const successAreaPath =
    successPoints.length > 1
      ? `${successLinePath} L ${successPoints[successPoints.length - 1].x} 192 L ${successPoints[0].x} 192 Z`
      : '';

  const periodTotalQueries = activeSeries.reduce((acc, d) => acc + d.totalQueries, 0);
  const periodSuccessful = activeSeries.reduce((acc, d) => acc + d.successful, 0);
  const periodUnsuccessful = activeSeries.reduce((acc, d) => acc + d.unsuccessful, 0);
  const periodResolutionRate =
    periodTotalQueries > 0
      ? ((periodSuccessful / periodTotalQueries) * 100).toFixed(1)
      : '100.0';

  const displayedGaps =
    gapFilter === 'unresolved'
      ? gaps.filter((g) => g.status === 'unresolved')
      : gaps;

  // Circular gauge circumference for KCI (r = 38 => 2 * pi * 38 = 238.76)
  const kciCircumference = 238.76;
  const kciStrokeDashoffset =
    kciCircumference - (kciPercent / 100) * kciCircumference;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 sm:space-y-8">
      {/* =====================================================================
          A. WELCOME & WORKSPACE HEADER
      ===================================================================== */}
      <section className="relative rounded-2xl border border-border-subtle bg-surface p-6 sm:p-7 shadow-quiet overflow-hidden">
        <div className="absolute inset-0 bg-subtle-dots opacity-40 pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-text-secondary">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Intelligence Workspace Online
              </span>
              <span>•</span>
              <span>{currentFormattedDate}</span>
              <span>•</span>
              <select
                aria-label="Select Active Workspace"
                value={operator.workspaceName}
                onChange={(e) =>
                  setOperator({ ...operator, workspaceName: e.target.value })
                }
                className="bg-secondary/70 border border-border-subtle rounded-md px-2 py-0.5 text-xs font-medium text-text-primary outline-none hover:border-border-strong cursor-pointer"
              >
                <option value="Nexus Digital Operations">Nexus Digital Operations</option>
                <option value="Nexus Enterprise Practice">Nexus Enterprise Practice</option>
                <option value="Agency AI Delivery Lab">Agency AI Delivery Lab</option>
              </select>
            </div>

            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-primary">
              Good morning, {firstName}.
            </h1>
            <p className="text-sm text-text-secondary max-w-2xl">
              Here&apos;s what&apos;s happening across your agency&apos;s knowledge workspace.
            </p>
          </div>

          {/* Header Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-primary shadow-quiet transition-all"
            >
              <Upload className="w-3.5 h-3.5 text-accent" />
              <span>Upload Knowledge</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateSopOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-primary shadow-quiet transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>Create New SOP</span>
            </button>
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-all"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask Agency Brain</span>
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          B. KNOWLEDGE HEALTH OVERVIEW (Asymmetric Visual Hierarchy)
      ===================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">
              Knowledge Health Overview
            </h2>
            <p className="text-xs text-text-secondary">
              Real-time operational coverage, adoption velocity, and verification metrics
            </p>
          </div>
          <Link
            href="/telemetry"
            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
          >
            <span>Full telemetry report</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
          {/* Featured KPI 1: Knowledge Coverage Index (KCI) — Spans 4 cols on XL */}
          <div
            onClick={() => router.push('/telemetry')}
            className="md:col-span-2 xl:col-span-4 rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-400 text-[11px] font-medium">
                  <Compass className="w-3 h-3" />
                  <span>Knowledge Coverage Index (KCI)</span>
                </div>
                <div className="flex items-baseline gap-2.5 pt-1">
                  <span className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary tabular-nums">
                    {kciScore}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    +14.2%
                  </span>
                </div>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Weighted coverage across {categories.length} taxonomy domains with{' '}
                  <span className="font-medium text-text-primary tabular-nums">{N_gap}</span>{' '}
                  open gaps.
                </p>
              </div>

              {/* Circular Progress Indicator */}
              <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r="38"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r="38"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={kciCircumference}
                    strokeDashoffset={kciStrokeDashoffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-sm font-semibold text-text-primary tabular-nums">
                    {kciPercent}%
                  </span>
                  <span className="text-[10px] text-text-muted">Target</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
              <span className="font-mono">KCI = Σ(Cᵢ×Wᵢ) / (N_gap + ΣCᵢ)</span>
              <span className="text-accent font-medium">View breakdown →</span>
            </div>
          </div>

          {/* KPI 2: Total Operational Articles (2 cols on XL) */}
          <div
            onClick={() => router.push('/explorer')}
            className="xl:col-span-2 rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <BookOpen className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full tabular-nums">
                  +{documents.length} docs
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-text-primary tabular-nums">
                {articles.length}
              </div>
              <div className="text-xs font-medium text-text-secondary mt-0.5">
                Operational Articles
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
              <span className="tabular-nums">{totalChunksCount} vector chunks</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted" />
            </div>
          </div>

          {/* KPI 3: Active Team Adoption Rate (2 cols on XL) */}
          <div
            onClick={() => router.push('/operators')}
            className="xl:col-span-2 rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-indigo-500/10 text-accent flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-medium text-accent bg-accent-soft px-2 py-0.5 rounded-full tabular-nums">
                  TAV {tavScore}
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-text-primary tabular-nums">
                {adoptionRatePct}%
              </div>
              <div className="text-xs font-medium text-text-secondary mt-0.5">
                Team Adoption Rate
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
              <span className="tabular-nums">
                {activeUsers} of {totalAccounts} active members
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted" />
            </div>
          </div>

          {/* KPI 4: Content Freshness Index (2 cols on XL) */}
          <div
            onClick={() => router.push('/explorer')}
            className="xl:col-span-2 rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-border-strong transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full tabular-nums">
                  {authoritativeArticles.length} verified
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-text-primary tabular-nums">
                {freshnessPct}%
              </div>
              <div className="text-xs font-medium text-text-secondary mt-0.5">
                Content Freshness Index
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
              <span className="tabular-nums">{staleArticles.length} awaiting review</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-text-muted" />
            </div>
          </div>

          {/* KPI 5: Unresolved Knowledge Gaps (2 cols on XL) */}
          <div
            onClick={() => {
              const el = document.getElementById('priority-knowledge-gaps');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="xl:col-span-2 rounded-xl border border-amber-500/30 bg-surface p-5 shadow-quiet hover:shadow-quiet-md hover:border-amber-500/60 transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full tabular-nums">
                  {failedSearchEvents} misses
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-semibold text-text-primary tabular-nums">
                {unresolvedGaps.length}
              </div>
              <div className="text-xs font-medium text-text-secondary mt-0.5">
                Unresolved Knowledge Gaps
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-amber-600 dark:text-amber-400 font-medium">
              <span>Action required</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          C. MAIN ANALYTICS VISUALIZATION + F. QUICK ACTIONS & ENGAGEMENT
      ===================================================================== */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Dominant Analytics Chart (8 Columns on XL) */}
        <div className="xl:col-span-8 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet flex flex-col justify-between space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-text-primary">
                  Knowledge Search &amp; Retrieval Activity
                </h2>
                <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-teal-500/10 text-teal-700 dark:text-teal-400 tabular-nums">
                  {periodResolutionRate}% grounded rate
                </span>
              </div>
              <p className="text-xs text-text-secondary mt-0.5">
                Total workspace queries versus verified SOP retrievals and logged knowledge deficits
              </p>
            </div>

            {/* 7-day / 30-day / 90-day Filters */}
            <div className="inline-flex items-center p-1 rounded-lg bg-secondary border border-border-subtle self-start sm:self-auto">
              {(
                [
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                  { id: '90d', label: '90 Days' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimeRange(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                    timeRange === tab.id
                      ? 'bg-surface text-text-primary shadow-quiet'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Summary Legend Strip */}
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-secondary/40 border border-border-subtle">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5B61D6] shrink-0" />
              <div>
                <div className="text-[11px] text-text-secondary">Total Queries</div>
                <div className="text-sm font-semibold text-text-primary tabular-nums">
                  {periodTotalQueries.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488] shrink-0" />
              <div>
                <div className="text-[11px] text-text-secondary">Successful Retrievals</div>
                <div className="text-sm font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                  {periodSuccessful.toLocaleString()}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E11D48] shrink-0" />
              <div>
                <div className="text-[11px] text-text-secondary">Unsuccessful (Gaps)</div>
                <div className="text-sm font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                  {periodUnsuccessful.toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* Refined Smooth SVG Area & Line Chart */}
          <div className="relative pt-2">
            <svg
              viewBox="0 0 640 225"
              className="w-full h-56 overflow-visible select-none"
              onMouseLeave={() => setHoveredPointIdx(null)}
            >
              <defs>
                <linearGradient id="indigoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5B61D6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#5B61D6" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="tealAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0D9488" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#0D9488" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Subtle Horizontal Gridlines */}
              {[0.2, 0.5, 0.8, 1].map((ratio, idx) => {
                const y = 18 + ratio * 174;
                const val = Math.round(chartMax * (1 - ratio));
                return (
                  <g key={idx}>
                    <line
                      x1="28"
                      y1={y}
                      x2="612"
                      y2={y}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 3"
                      strokeWidth="1"
                    />
                    <text
                      x="20"
                      y={y + 3}
                      textAnchor="end"
                      className="fill-text-muted text-[9px] font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Area Fills */}
              {totalAreaPath && <path d={totalAreaPath} fill="url(#indigoAreaGrad)" />}
              {successAreaPath && <path d={successAreaPath} fill="url(#tealAreaGrad)" />}

              {/* Coordinated Smooth Curves */}
              <path
                d={totalLinePath}
                fill="none"
                stroke="#5B61D6"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d={successLinePath}
                fill="none"
                stroke="#0D9488"
                strokeWidth="2.25"
                strokeLinecap="round"
              />
              <path
                d={failLinePath}
                fill="none"
                stroke="#E11D48"
                strokeWidth="1.75"
                strokeDasharray="4 3"
                strokeLinecap="round"
              />

              {/* Data Points & Hover Columns */}
              {totalPoints.map((pt, idx) => {
                const sPt = successPoints[idx];
                const fPt = failPoints[idx];
                const isHovered = hoveredPointIdx === idx;
                return (
                  <g
                    key={pt.label}
                    onMouseEnter={() => setHoveredPointIdx(idx)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1="18"
                        x2={pt.x}
                        y2="192"
                        stroke="var(--border-strong)"
                        strokeWidth="1"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 5 : 3.5}
                      fill="#5B61D6"
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={sPt.x}
                      cy={sPt.y}
                      r={isHovered ? 4.5 : 3}
                      fill="#0D9488"
                      stroke="var(--bg-surface)"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={fPt.x}
                      cy={fPt.y}
                      r={isHovered ? 4 : 2.5}
                      fill="#E11D48"
                      stroke="var(--bg-surface)"
                      strokeWidth="1"
                    />
                    <text
                      x={pt.x}
                      y="212"
                      textAnchor="middle"
                      className={`text-[10px] ${
                        isHovered ? 'fill-text-primary font-semibold' : 'fill-text-muted'
                      }`}
                    >
                      {pt.label}
                    </text>
                    {/* Invisible wider hit target */}
                    <rect
                      x={pt.x - 24}
                      y="10"
                      width="48"
                      height="205"
                      fill="transparent"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Floating Interactive Tooltip */}
            {hoveredPointIdx !== null && activeSeries[hoveredPointIdx] && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-secondary/80 border border-border-subtle text-xs">
                <span className="font-semibold text-text-primary">
                  Period: {activeSeries[hoveredPointIdx].label}
                </span>
                <div className="flex items-center gap-4 tabular-nums">
                  <span className="text-accent font-medium">
                    Total: {activeSeries[hoveredPointIdx].totalQueries}
                  </span>
                  <span className="text-teal-600 dark:text-teal-400 font-medium">
                    Grounded: {activeSeries[hoveredPointIdx].successful}
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    Misses: {activeSeries[hoveredPointIdx].unsuccessful}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Columns: F. Quick Actions + Team Knowledge Engagement */}
        <div className="xl:col-span-4 flex flex-col gap-6">
          {/* F. Quick Actions Panel */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4">
            <div>
              <h2 className="text-base font-semibold text-text-primary">Quick Actions</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Common knowledge operations and team workflows
              </p>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border-subtle bg-secondary/30 hover:bg-secondary hover:border-border-strong transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Upload className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Upload Knowledge
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Ingest PDF, DOCX, TXT, or Markdown
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-text-primary transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setCreateSopOpen(true)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border-subtle bg-secondary/30 hover:bg-secondary hover:border-border-strong transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Create New SOP
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Author verified procedure node
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-text-primary transition-transform group-hover:translate-x-0.5" />
              </button>

              <button
                type="button"
                onClick={() => setAiOpen(true)}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-accent/25 bg-accent-soft/50 hover:bg-accent-soft transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Ask Agency Brain
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Query grounded AI assistant with citations
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-accent transition-transform group-hover:translate-x-0.5" />
              </button>

              <Link
                href="/operators"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border-subtle bg-secondary/30 hover:bg-secondary hover:border-border-strong transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Invite Team Member
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Provision role-scoped operator access
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-text-primary transition-transform group-hover:translate-x-0.5" />
              </Link>

              <Link
                href="/explorer"
                className="w-full flex items-center justify-between p-3 rounded-xl border border-border-subtle bg-secondary/30 hover:bg-secondary hover:border-border-strong transition-all text-left group"
              >
                <div className="flex items-center gap-3">
                  <span className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Explore Knowledge Base
                    </div>
                    <div className="text-[11px] text-text-secondary">
                      Browse {articles.length} SOPs across {categories.length} categories
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-text-muted group-hover:text-text-primary transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* Department Engagement Mini-Card */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-3 flex-1">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-text-primary">
                Department Knowledge Engagement
              </h3>
              <span className="text-[11px] text-text-muted tabular-nums">
                {totalReads.toLocaleString()} total reads
              </span>
            </div>
            <div className="space-y-2.5">
              {categories.slice(0, 4).map((cat) => {
                const catArticles = articles.filter((a) => a.categoryId === cat.categoryId);
                const catReads = catArticles.reduce((acc, a) => acc + a.viewCount, 0);
                const pct = Math.min(100, Math.max(12, Math.round((catReads / Math.max(1, totalReads)) * 180)));
                return (
                  <div key={cat.categoryId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary truncate">
                        {cat.structuralName}
                      </span>
                      <span className="text-[11px] text-text-secondary tabular-nums">
                        {catReads} reads • {catArticles.length} SOPs
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: cat.layoutThemeHex || '#5B61D6',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          D. KNOWLEDGE GAPS — PRIORITY INTELLIGENCE + E. RECENT KNOWLEDGE ACTIVITY
      ===================================================================== */}
      <section
        id="priority-knowledge-gaps"
        className="grid grid-cols-1 xl:grid-cols-12 gap-6"
      >
        {/* D. Knowledge Gaps — Priority Intelligence (7 Columns on XL) */}
        <div className="xl:col-span-7 rounded-2xl border border-border-subtle bg-surface shadow-quiet flex flex-col justify-between overflow-hidden">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-border-subtle bg-secondary/30">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-text-primary">
                      Knowledge Gaps — Priority Intelligence
                    </h2>
                    <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 tabular-nums">
                      {unresolvedGaps.length} unresolved
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary">
                    Frequently unanswered questions logged automatically by zero-hallucination RAG
                  </p>
                </div>
              </div>

              <div className="inline-flex rounded-lg bg-secondary p-0.5 border border-border-subtle text-xs">
                <button
                  type="button"
                  onClick={() => setGapFilter('unresolved')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    gapFilter === 'unresolved'
                      ? 'bg-surface text-text-primary shadow-quiet'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Unresolved ({unresolvedGaps.length})
                </button>
                <button
                  type="button"
                  onClick={() => setGapFilter('all')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    gapFilter === 'all'
                      ? 'bg-surface text-text-primary shadow-quiet'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  All ({gaps.length})
                </button>
              </div>
            </div>

            <div className="divide-y divide-border-subtle">
              {displayedGaps.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
                  <div className="text-sm font-semibold text-text-primary">
                    All knowledge gaps resolved
                  </div>
                  <p className="text-xs text-text-secondary">
                    Every logged team question currently has a verified SOP entry.
                  </p>
                </div>
              ) : (
                displayedGaps.map((gap) => {
                  const isResolved = gap.status === 'resolved';
                  const isExpanded = expandedGapId === gap.id;
                  const priority =
                    gap.priority || (gap.frequency >= 10 ? 'high' : gap.frequency >= 6 ? 'medium' : 'low');

                  return (
                    <div
                      key={gap.id}
                      className={`p-5 transition-colors ${
                        isResolved ? 'bg-secondary/20' : 'hover:bg-secondary/25'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full tabular-nums ${
                                isResolved
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {gap.frequency}x search misses
                            </span>

                            <span
                              className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full ${
                                priority === 'high'
                                  ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                                  : priority === 'medium'
                                  ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                                  : 'bg-blue-500/10 text-blue-700 dark:text-blue-400'
                              }`}
                            >
                              {priority} priority
                            </span>

                            <span className="px-2 py-0.5 text-[11px] rounded-md bg-secondary text-text-secondary font-medium">
                              {gap.originDepartment}
                            </span>

                            <span className="text-[11px] text-text-muted tabular-nums">
                              Last asked {gap.lastAskedAt.slice(0, 10)}
                            </span>
                          </div>

                          <div className="text-sm font-semibold text-text-primary">
                            &ldquo;{gap.queryText}&rdquo;
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-text-secondary">
                            <span>Requested by {gap.requestedBy}</span>
                            <span>•</span>
                            <div className="inline-flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-text-muted" />
                              <span>Owner:</span>
                              <select
                                aria-label="Assign Knowledge Gap Owner"
                                disabled={!canManageKnowledge || isResolved}
                                value={gap.assignedOwner || operator.name}
                                onChange={(e) => handleAssignGapOwner(gap.id, e.target.value)}
                                className="bg-secondary border border-border-subtle rounded px-1.5 py-0.5 text-xs font-medium text-text-primary outline-none cursor-pointer disabled:opacity-60"
                              >
                                {operators.map((op) => (
                                  <option key={op.id} value={op.name}>
                                    {op.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* Action Controls */}
                        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                          {!isResolved ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedGapId(isExpanded ? null : gap.id)
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
                              >
                                {isExpanded ? 'Hide' : 'Details'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMarkGapResolved(gap.id)}
                                disabled={!canManageKnowledge}
                                className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-secondary hover:text-emerald-600 transition-colors disabled:opacity-50"
                              >
                                Resolve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleConvertGapToSop(gap.id)}
                                disabled={!canManageKnowledge}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-all disabled:opacity-50"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Create SOP Draft</span>
                              </button>
                            </>
                          ) : (
                            <Link
                              href={`/articles/${gap.linkedEntryId || 'sop-01'}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 transition-colors"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>View SOP</span>
                            </Link>
                          )}
                        </div>
                      </div>

                      {/* Expanded Gap Context & Related Searches */}
                      {isExpanded && (
                        <div className="mt-4 p-3.5 rounded-xl bg-secondary/50 border border-border-subtle space-y-2.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-text-primary">
                              Suggested Action &amp; Related Searches
                            </span>
                            <Link
                              href={`/query?q=${encodeURIComponent(gap.queryText)}`}
                              className="text-accent font-medium hover:underline inline-flex items-center gap-1"
                            >
                              <Search className="w-3 h-3" />
                              <span>Inspect in Advanced Search</span>
                            </Link>
                          </div>
                          <p className="text-text-secondary leading-relaxed">
                            This query triggered the strict zero-hallucination refusal{' '}
                            <span className="font-semibold text-text-primary">
                              {gap.frequency} times
                            </span>{' '}
                            in the {gap.originDepartment} department. Converting this gap will
                            instantiate a structured SOP template in the{' '}
                            <span className="font-medium text-text-primary">
                              {gap.originDepartment}
                            </span>{' '}
                            category and notify the original requester ({gap.requestedBy}).
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="px-6 py-3 border-t border-border-subtle bg-secondary/20 flex items-center justify-between text-xs text-text-secondary">
            <span>
              Zero-Hallucination Guardrail automatically logs unanswered team queries
            </span>
            <Link href="/query" className="text-accent font-medium hover:underline">
              Test query engine →
            </Link>
          </div>
        </div>

        {/* E. Recent Knowledge Activity Timeline (5 Columns on XL) */}
        <div className="xl:col-span-5 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-indigo-500/10 text-accent flex items-center justify-center">
                  <Activity className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-text-primary">
                    Recent Knowledge Activity
                  </h2>
                  <p className="text-xs text-text-secondary">
                    Live audit trail of uploads, reviews, and gap resolutions
                  </p>
                </div>
              </div>
            </div>

            <div className="relative pl-4 border-l border-border-subtle space-y-5 mt-2">
              {activities.slice(0, 6).map((ev) => {
                const badgeStyle =
                  ev.type === 'document_verified' || ev.type === 'gap_resolved'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                    : ev.type === 'gap_created'
                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30'
                    : ev.type === 'document_uploaded'
                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30'
                    : 'bg-accent-soft text-accent border-accent/30';

                return (
                  <div key={ev.id} className="relative group">
                    <span
                      className={`absolute -left-[23px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-surface ${
                        ev.type === 'gap_created'
                          ? 'bg-amber-500'
                          : ev.type === 'document_verified' || ev.type === 'gap_resolved'
                          ? 'bg-emerald-500'
                          : 'bg-accent'
                      }`}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5 min-w-0">
                        {ev.targetHref ? (
                          <Link
                            href={ev.targetHref}
                            className="text-xs font-semibold text-text-primary hover:text-accent transition-colors block truncate"
                          >
                            {ev.title}
                          </Link>
                        ) : (
                          <div className="text-xs font-semibold text-text-primary truncate">
                            {ev.title}
                          </div>
                        )}
                        <p className="text-[11px] text-text-secondary leading-relaxed">
                          {ev.detail}
                        </p>
                      </div>
                      <span className="text-[10px] text-text-muted tabular-nums shrink-0">
                        {ev.timestamp}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <span
                        className={`w-4 h-4 rounded-full text-[9px] font-semibold flex items-center justify-center border ${badgeStyle}`}
                      >
                        {ev.actorInitials}
                      </span>
                      <span className="text-[11px] text-text-muted">{ev.actorName}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-border-subtle flex items-center justify-between text-xs text-text-secondary">
            <span>Synced with workspace audit log</span>
            <Link href="/telemetry" className="text-accent font-medium hover:underline">
              View all activity →
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          G. WORKSPACE INTELLIGENCE (Contextual Insights Backed by Real Data)
      ===================================================================== */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Workspace Intelligence &amp; Document Health
              </h2>
            </div>
          </div>
          <Link
            href="/explorer"
            className="text-xs font-medium text-accent hover:underline"
          >
            Open Knowledge Base →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Insight 1: Most Frequently Accessed Documents */}
          <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                Frequently Accessed SOPs
              </span>
              <span className="text-[10px] font-medium text-text-muted uppercase">
                Top Usage
              </span>
            </div>
            <div className="space-y-2">
              {articles
                .slice()
                .sort((a, b) => b.viewCount - a.viewCount)
                .slice(0, 3)
                .map((art) => (
                  <Link
                    key={art.id}
                    href={`/articles/${art.id}`}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/40 hover:bg-secondary transition-colors gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-text-primary truncate">
                        {art.title}
                      </div>
                      <div className="text-[11px] text-text-muted">
                        {art.categoryName} • v{art.version}
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-text-secondary tabular-nums shrink-0">
                      <Eye className="w-3 h-3 text-text-muted" />
                      {art.viewCount}
                    </span>
                  </Link>
                ))}
            </div>
          </div>

          {/* Insight 2: Documents Requiring Review & Freshness */}
          <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Documents Requiring Review
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-700 dark:text-amber-400">
                {staleArticles.length} flagged
              </span>
            </div>
            <div className="space-y-2">
              {staleArticles.map((st) => (
                <Link
                  key={st.id}
                  href={`/articles/${st.id}`}
                  className="block p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-text-primary truncate">
                      {st.title}
                    </span>
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-400 shrink-0 ml-2">
                      v{st.version}
                    </span>
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    Last updated {st.updatedAt.slice(0, 10)} • Owner: {st.authorName}
                  </div>
                </Link>
              ))}
              {documents.slice(0, 2).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-secondary/40 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-3.5 h-3.5 text-accent shrink-0" />
                    <span className="font-medium text-text-primary truncate">
                      {doc.fileName}
                    </span>
                  </div>
                  <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium tabular-nums shrink-0">
                    {doc.chunkCount} chunks ready
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Insight 3: Taxonomy Coverage & Most Searched Topics */}
          <div className="rounded-xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-primary flex items-center gap-1.5">
                <FolderTree className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                Category Coverage &amp; Topics
              </span>
              <Link
                href="/taxonomy"
                className="text-[11px] text-accent hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="space-y-2">
              {categories.map((cat) => {
                const count = articles.filter((a) => a.categoryId === cat.categoryId).length;
                return (
                  <div
                    key={cat.categoryId}
                    className="flex items-center justify-between p-2 rounded-lg bg-secondary/40 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.layoutThemeHex }}
                      />
                      <span className="font-medium text-text-primary truncate">
                        {cat.structuralName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-medium tabular-nums px-2 py-0.5 rounded-full ${
                          count <= 1
                            ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
                            : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {count} {count === 1 ? 'article' : 'articles'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          MODAL 1: UPLOAD KNOWLEDGE (PDF, DOCX, TXT, MD)
      ===================================================================== */}
      {uploadModalOpen && (
        <div
          onClick={() => setUploadModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                  <Upload className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Upload Knowledge Document
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    Supports PDF, DOCX, TXT, and Markdown (600 tokens / 100 overlap)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setUploadModalOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDocumentIngest} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-text-primary mb-1.5">
                  Document Filename
                </label>
                <input
                  type="text"
                  required
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-primary mb-1.5">
                  Target Category
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                >
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.structuralName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-primary mb-1.5">
                  Document Content
                </label>
                <textarea
                  rows={5}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle p-3.5 text-text-primary outline-none focus:bg-surface focus:border-accent leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-secondary font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet"
                >
                  Upload &amp; Index Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =====================================================================
          MODAL 2: CREATE NEW SOP
      ===================================================================== */}
      {createSopOpen && (
        <div
          onClick={() => setCreateSopOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Create Standard Operating Procedure
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    Author a verified knowledge article and index it for AI retrieval
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreateSopOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSopSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-medium text-text-primary mb-1.5">
                  SOP Title
                </label>
                <input
                  type="text"
                  required
                  value={newSopTitle}
                  onChange={(e) => setNewSopTitle(e.target.value)}
                  placeholder="e.g., Enterprise AI Discovery & Architecture Protocol"
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-text-primary mb-1.5">
                    Category
                  </label>
                  <select
                    value={newSopCat}
                    onChange={(e) => setNewSopCat(e.target.value)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.structuralName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-primary mb-1.5">
                    Summary Description
                  </label>
                  <input
                    type="text"
                    value={newSopDesc}
                    onChange={(e) => setNewSopDesc(e.target.value)}
                    placeholder="Concise summary of scope"
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-primary mb-1.5">
                  Markdown Procedure Content
                </label>
                <textarea
                  rows={5}
                  value={newSopContent}
                  onChange={(e) => setNewSopContent(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle p-3.5 text-text-primary outline-none focus:bg-surface focus:border-accent leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateSopOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-secondary font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet"
                >
                  Publish &amp; Index SOP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
