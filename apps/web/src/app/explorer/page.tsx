'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  taxonomyListAtom,
  sopArticlesAtom,
  sourceDocumentsAtom,
  activeOperatorAtom,
  secondaryCompareSopIdAtom,
  activeContextSopAtom,
  aiSplitPaneOpenAtom,
  systemToastAtom,
  workspaceActivityAtom,
} from '@/store/workspace-atoms';
import {
  LayoutGrid,
  List,
  Columns,
  Upload,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Folder,
  Sparkles,
  ExternalLink,
  Eye,
  Clock,
  Shield,
  Tag,
  User,
  ArrowUpDown,
  X,
} from 'lucide-react';

type ViewMode = 'grid' | 'table' | 'split';
type SortKey = 'updated' | 'views' | 'title' | 'version';

export default function KnowledgeBaseExplorerPage() {
  const [categories, setCategories] = useAtom(taxonomyListAtom);
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [documents, setDocuments] = useAtom(sourceDocumentsAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [, setAttachedSop] = useAtom(activeContextSopAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [activities, setActivities] = useAtom(workspaceActivityAtom);

  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedCatId, setSelectedCatId] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedAuthor, setSelectedAuthor] = useState<string>('ALL');
  const [selectedTag, setSelectedTag] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'ALL' | '30d' | '90d'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortKey>('updated');

  const [previewSopId, setPreviewSopId] = useState<string>('sop-01');
  const [checkedSopIds, setCheckedSopIds] = useState<string[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Create SOP Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCatId, setNewCatId] = useState(categories[0]?.categoryId || 'cat-sales');
  const [newContent, setNewContent] = useState(
    '# 1. Operational Protocol\nDefine deterministic step sequence here.\n\n# 2. Verification & Guardrails\nEnsure quality checks and escalation paths are documented.'
  );
  const [newTags, setNewTags] = useState('sop, verified');

  // Upload Document Modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFileName, setUploadFileName] = useState('Enterprise_Delivery_Playbook.pdf');
  const [uploadCatId, setUploadCatId] = useState(categories[0]?.categoryId || 'cat-sales');
  const [uploadText, setUploadText] = useState(
    '# 1. Enterprise Delivery Framework\nStandard operating framework for multi-pod enterprise software engagements.\n\n# 2. Quality Gates\nWeekly architecture reviews and automated staging deployments.'
  );

  const uniqueAuthors = useMemo(
    () => Array.from(new Set(articles.map((a) => a.authorName))),
    [articles]
  );

  const uniqueTags = useMemo(
    () => Array.from(new Set(articles.flatMap((a) => a.tags))).slice(0, 12),
    [articles]
  );

  const filteredArticles = useMemo(() => {
    const now = Date.now();
    return articles
      .filter((a) => {
        if (selectedCatId !== 'ALL' && a.categoryId !== selectedCatId) return false;
        if (selectedStatus !== 'ALL' && a.validationState !== selectedStatus) return false;
        if (selectedAuthor !== 'ALL' && a.authorName !== selectedAuthor) return false;
        if (selectedTag !== 'ALL' && !a.tags.includes(selectedTag)) return false;
        if (dateFilter !== 'ALL') {
          const updatedMs = new Date(a.updatedAt).getTime();
          const daysDiff = (now - updatedMs) / (1000 * 60 * 60 * 24);
          if (dateFilter === '30d' && daysDiff > 30) return false;
          if (dateFilter === '90d' && daysDiff > 90) return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          return (
            a.title.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.categoryName.toLowerCase().includes(q) ||
            a.tags.some((t) => t.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'views') return b.viewCount - a.viewCount;
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'version') return parseFloat(b.version) - parseFloat(a.version);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [
    articles,
    selectedCatId,
    selectedStatus,
    selectedAuthor,
    selectedTag,
    dateFilter,
    searchQuery,
    sortBy,
  ]);

  const activeSop =
    articles.find((a) => a.id === previewSopId) || filteredArticles[0] || articles[0];

  const toggleCheck = (id: string) => {
    setCheckedSopIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkVerify = () => {
    setArticles(
      articles.map((a) =>
        checkedSopIds.includes(a.id)
          ? { ...a, validationState: 'authoritative', updatedAt: new Date().toISOString() }
          : a
      )
    );
    setToast({
      type: 'success',
      message: `Verified ${checkedSopIds.length} document(s) as Authoritative.`,
    });
    setCheckedSopIds([]);
  };

  const handleBulkFlagDegraded = () => {
    setArticles(
      articles.map((a) =>
        checkedSopIds.includes(a.id) ? { ...a, validationState: 'degraded' } : a
      )
    );
    setToast({
      type: 'warning',
      message: `Flagged ${checkedSopIds.length} document(s) as requiring review.`,
    });
    setCheckedSopIds([]);
  };

  const handleCreateNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const cat = categories.find((c) => c.categoryId === newCatId) || categories[0];
    const id = `sop-0${articles.length + 1}`;
    const created = {
      id,
      title: newTitle.startsWith('SOP-') ? newTitle : `SOP-0${articles.length + 1}: ${newTitle}`,
      description: newDesc || 'Standard operating procedure published to agency knowledge base.',
      content: newContent,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: newTags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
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
    setPreviewSopId(id);
    setCreateOpen(false);
    setNewTitle('');
    setNewDesc('');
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
    setToast({
      type: 'success',
      message: `Created '${created.title}' and indexed in Qdrant.`,
    });
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFileName.trim()) return;
    const ext = (uploadFileName.split('.').pop() || 'pdf').toLowerCase() as
      | 'pdf'
      | 'docx'
      | 'txt'
      | 'md';
    const chunkCount = Math.max(3, Math.ceil(uploadText.length / 180));
    const cat = categories.find((c) => c.categoryId === uploadCatId) || categories[0];

    const newDoc = {
      id: `doc-${Date.now()}`,
      fileName: uploadFileName,
      fileType: (['pdf', 'docx', 'txt', 'md'].includes(ext) ? ext : 'pdf') as
        | 'pdf'
        | 'docx'
        | 'txt'
        | 'md',
      fileSizeBytes: Math.max(48000, uploadText.length * 120),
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
      description: `Ingested from ${uploadFileName} (${chunkCount} vector chunks @ 600 tokens / 100 overlap).`,
      content: uploadText,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['uploaded', ext, cat.structuralName.toLowerCase().split(' ')[0]],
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
    setPreviewSopId(newSopId);
    setUploadOpen(false);
    setToast({
      type: 'success',
      message: `Uploaded ${uploadFileName} and indexed ${chunkCount} chunks into Qdrant.`,
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Page Header & Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Knowledge Base
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Explore, verify, and manage verified agency SOPs and ingested source documents
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* View Mode Switcher */}
          <div className="inline-flex items-center p-1 rounded-lg bg-secondary border border-border-subtle">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              title="Grid View"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'grid'
                  ? 'bg-surface text-text-primary shadow-quiet'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              title="Table View"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-surface text-text-primary shadow-quiet'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('split')}
              title="Folder & Inspector Split View"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'split'
                  ? 'bg-surface text-text-primary shadow-quiet'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Inspector</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-xs font-medium text-text-primary shadow-quiet transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-accent" />
            <span>Upload File</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create SOP</span>
          </button>
        </div>
      </div>

      {/* Drag-and-Drop Upload Dropzone Strip */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingOver(false);
          const droppedFile = e.dataTransfer?.files?.[0];
          if (droppedFile) {
            setUploadFileName(droppedFile.name);
          }
          setUploadOpen(true);
        }}
        onClick={() => setUploadOpen(true)}
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 rounded-xl border border-dashed transition-all cursor-pointer ${
          isDraggingOver
            ? 'border-accent bg-accent-soft/60'
            : 'border-border-strong bg-surface/60 hover:bg-surface hover:border-accent/60'
        }`}
      >
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center shrink-0">
            <Upload className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-semibold text-text-primary">
              Drag and drop documents here, or click to upload
            </div>
            <div className="text-[11px] text-text-secondary">
              Supports PDF, DOCX, TXT, and Markdown — automatically chunked (600 tokens / 100 overlap) &amp; indexed in Qdrant
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-text-muted shrink-0">
          <span className="px-2 py-0.5 rounded bg-secondary border border-border-subtle">.PDF</span>
          <span className="px-2 py-0.5 rounded bg-secondary border border-border-subtle">.DOCX</span>
          <span className="px-2 py-0.5 rounded bg-secondary border border-border-subtle">.MD</span>
          <span className="px-2 py-0.5 rounded bg-secondary border border-border-subtle">.TXT</span>
        </div>
      </div>

      {/* Folder Hierarchy & Multi-Facet Filter Bar */}
      <div className="rounded-xl border border-border-subtle bg-surface p-4 shadow-quiet space-y-3">
        {/* Category Folder Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCatId('ALL')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
              selectedCatId === 'ALL'
                ? 'bg-accent text-white shadow-quiet'
                : 'bg-secondary/60 text-text-secondary hover:text-text-primary hover:bg-secondary'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span>All Folders ({articles.length})</span>
          </button>

          {categories.map((cat) => {
            const count = articles.filter((a) => a.categoryId === cat.categoryId).length;
            const active = selectedCatId === cat.categoryId;
            return (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => setSelectedCatId(cat.categoryId)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 transition-colors ${
                  active
                    ? 'bg-accent text-white shadow-quiet'
                    : 'bg-secondary/60 text-text-secondary hover:text-text-primary hover:bg-secondary'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: active ? '#FFFFFF' : cat.layoutThemeHex }}
                />
                <span>{cat.structuralName}</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-white/80' : 'text-text-muted'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Author, Tag, Status, Date & Sort Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-border-subtle">
          <div className="sm:col-span-2 lg:col-span-4 flex items-center rounded-lg border border-border-subtle bg-secondary/50 px-3 py-1.5 focus-within:bg-surface focus-within:border-accent">
            <Search className="w-3.5 h-3.5 text-text-muted mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by title, description, or tag..."
              className="w-full bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
            />
          </div>

          <select
            aria-label="Filter by Verification Status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="lg:col-span-2 rounded-lg border border-border-subtle bg-secondary/50 px-2.5 py-1.5 text-xs text-text-secondary outline-none focus:border-accent"
          >
            <option value="ALL">Status: All</option>
            <option value="authoritative">Verified (Authoritative)</option>
            <option value="degraded">Needs Review (Degraded)</option>
          </select>

          <select
            aria-label="Filter by Author"
            value={selectedAuthor}
            onChange={(e) => setSelectedAuthor(e.target.value)}
            className="lg:col-span-2 rounded-lg border border-border-subtle bg-secondary/50 px-2.5 py-1.5 text-xs text-text-secondary outline-none focus:border-accent"
          >
            <option value="ALL">Author: All</option>
            {uniqueAuthors.map((auth) => (
              <option key={auth} value={auth}>
                {auth}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Tag"
            value={selectedTag}
            onChange={(e) => setSelectedTag(e.target.value)}
            className="lg:col-span-2 rounded-lg border border-border-subtle bg-secondary/50 px-2.5 py-1.5 text-xs text-text-secondary outline-none focus:border-accent"
          >
            <option value="ALL">Tag: All</option>
            {uniqueTags.map((t) => (
              <option key={t} value={t}>
                #{t}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort Documents"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="lg:col-span-2 rounded-lg border border-border-subtle bg-secondary/50 px-2.5 py-1.5 text-xs text-text-secondary outline-none focus:border-accent"
          >
            <option value="updated">Sort: Last Modified</option>
            <option value="views">Sort: Most Read</option>
            <option value="title">Sort: Title (A–Z)</option>
            <option value="version">Sort: Version</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Bar when items are checked */}
      {checkedSopIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-accent/30 bg-accent-soft shadow-quiet text-xs">
          <div className="flex items-center gap-2 font-medium text-accent">
            <CheckCircle2 className="w-4 h-4" />
            <span>{checkedSopIds.length} document(s) selected</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBulkVerify}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-500 transition-colors"
            >
              Mark Verified
            </button>
            <button
              type="button"
              onClick={handleBulkFlagDegraded}
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-500 transition-colors"
            >
              Flag for Review
            </button>
            <button
              type="button"
              onClick={() => setCheckedSopIds([])}
              className="px-3 py-1.5 rounded-lg bg-surface border border-border-subtle text-text-secondary hover:text-text-primary"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* =====================================================================
          MAIN DOCUMENT DISPLAY + RIGHT PREVIEW INSPECTOR
      ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Area: Grid, Table, or Folder List (8 Cols on XL) */}
        <div className="xl:col-span-8">
          {filteredArticles.length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-12 text-center space-y-3 shadow-quiet">
              <FileText className="w-8 h-8 text-text-muted mx-auto" />
              <div className="text-sm font-semibold text-text-primary">
                No documents match the selected filters
              </div>
              <p className="text-xs text-text-secondary">
                Try clearing your category, author, or tag filters or create a new SOP.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCatId('ALL');
                  setSelectedStatus('ALL');
                  setSelectedAuthor('ALL');
                  setSelectedTag('ALL');
                  setSearchQuery('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-accent text-white text-xs font-medium"
              >
                Reset Filters
              </button>
            </div>
          ) : viewMode === 'table' ? (
            /* TABLE VIEW */
            <div className="rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border-subtle bg-secondary/40 text-[11px] font-semibold text-text-secondary">
                    <th className="p-3.5 w-8"></th>
                    <th className="p-3.5">Document</th>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5">Author</th>
                    <th className="p-3.5">Modified</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredArticles.map((sop) => {
                    const isSelected = activeSop?.id === sop.id;
                    const isChecked = checkedSopIds.includes(sop.id);
                    return (
                      <tr
                        key={sop.id}
                        onClick={() => setPreviewSopId(sop.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-accent-soft/40' : 'hover:bg-secondary/40'
                        }`}
                      >
                        <td className="p-3.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCheck(sop.id)}
                            className="rounded accent-accent"
                          />
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                              <FileText className="w-3.5 h-3.5" />
                            </span>
                            <div className="min-w-0 max-w-xs">
                              <div className="font-semibold text-text-primary truncate">
                                {sop.title}
                              </div>
                              <div className="font-mono text-[10px] text-text-muted">
                                {sop.id.toUpperCase()} • v{sop.version} • {sop.viewCount} reads
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary text-text-primary font-medium text-[11px]">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: sop.categoryColorHex }}
                            />
                            {sop.categoryName}
                          </span>
                        </td>
                        <td className="p-3.5 text-text-secondary">{sop.authorName}</td>
                        <td className="p-3.5 text-text-muted tabular-nums">
                          {sop.updatedAt.slice(0, 10)}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              sop.validationState === 'authoritative'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {sop.validationState === 'authoritative' ? 'Verified' : 'Needs Review'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <Link
                            href={`/articles/${sop.id}`}
                            className="inline-flex items-center gap-1 text-accent font-medium hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            /* GRID & SPLIT VIEW */
            <div
              className={`grid gap-4 ${
                viewMode === 'split' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'
              }`}
            >
              {filteredArticles.map((sop) => {
                const isSelected = activeSop?.id === sop.id;
                const isChecked = checkedSopIds.includes(sop.id);

                return (
                  <div
                    key={sop.id}
                    onClick={() => setPreviewSopId(sop.id)}
                    className={`group rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'border-accent bg-surface ring-1 ring-accent/25 shadow-quiet-md'
                        : 'border-border-subtle bg-surface hover:border-border-strong shadow-quiet'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => toggleCheck(sop.id)}
                            className="rounded accent-accent"
                          />
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary text-text-secondary text-[11px] font-medium">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: sop.categoryColorHex }}
                            />
                            {sop.categoryName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-text-muted px-1.5 py-0.5 rounded bg-secondary">
                            v{sop.version}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              sop.validationState === 'authoritative'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {sop.validationState === 'authoritative' ? 'Verified' : 'Needs Review'}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-semibold text-text-primary group-hover:text-accent transition-colors leading-snug">
                          {sop.title}
                        </h3>
                        <p className="text-xs text-text-secondary line-clamp-2 mt-1 leading-relaxed">
                          {sop.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {sop.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2 py-0.5 rounded-md bg-secondary/70 text-[10px] text-text-muted font-medium"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-border-subtle flex items-center justify-between text-[11px] text-text-muted">
                      <div className="flex items-center gap-2 truncate">
                        <span>{sop.authorName}</span>
                        <span>•</span>
                        <span className="tabular-nums">{sop.updatedAt.slice(0, 10)}</span>
                      </div>
                      <Link
                        href={`/articles/${sop.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 font-medium text-accent hover:underline shrink-0"
                      >
                        <span>Read SOP</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Document Preview & Metadata Inspector */}
        <div className="xl:col-span-4">
          {activeSop && (
            <div className="sticky top-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-text-primary">
                      Document Preview
                    </div>
                    <div className="font-mono text-[10px] text-text-muted">
                      {activeSop.id.toUpperCase()} • Version {activeSop.version}
                    </div>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    activeSop.validationState === 'authoritative'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {activeSop.validationState === 'authoritative' ? 'Verified' : 'Needs Review'}
                </span>
              </div>

              <div>
                <h2 className="text-base font-semibold text-text-primary leading-snug">
                  {activeSop.title}
                </h2>
                <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                  {activeSop.description}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href={`/articles/${activeSop.id}`}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-colors"
                >
                  <span>Open Full Document</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setCompareSopId(activeSop.id);
                    setToast({
                      type: 'info',
                      message: `Opened '${activeSop.title}' in Side-by-Side Comparison Pane.`,
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-border-subtle bg-secondary/50 hover:bg-secondary text-xs font-medium text-text-primary transition-colors"
                >
                  <Columns className="w-3.5 h-3.5 text-text-muted" />
                  <span>Split Compare</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAttachedSop(activeSop);
                    setAiOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-accent/30 bg-accent-soft/60 hover:bg-accent-soft text-xs font-medium text-accent transition-colors"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ask AI Context</span>
                </button>
              </div>

              {/* Document Metadata Table */}
              <div className="rounded-xl bg-secondary/40 border border-border-subtle p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-text-muted flex items-center gap-1.5">
                    <Folder className="w-3.5 h-3.5" /> Category
                  </span>
                  <span className="font-medium text-text-primary">{activeSop.categoryName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-muted flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" /> Author
                  </span>
                  <span className="font-medium text-text-primary">{activeSop.authorName}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-muted flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Last Modified
                  </span>
                  <span className="font-medium text-text-primary tabular-nums">
                    {activeSop.updatedAt.slice(0, 10)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-text-muted flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> Read Volume
                  </span>
                  <span className="font-medium text-text-primary tabular-nums">
                    {activeSop.viewCount} views ({activeSop.helpfulCount} helpful)
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-border-subtle">
                  <span className="text-text-muted flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Access Roles
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {activeSop.accessLevel.map((r) => (
                      <span
                        key={r}
                        className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle text-[10px] font-medium capitalize text-text-secondary"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Content Excerpt */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                  Content Excerpt
                </div>
                <div className="p-3.5 rounded-xl border border-border-subtle bg-secondary/30 text-xs text-text-secondary whitespace-pre-line max-h-56 overflow-y-auto leading-relaxed">
                  {activeSop.content}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create SOP Modal */}
      {createOpen && (
        <div
          onClick={() => setCreateOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <h3 className="text-sm font-semibold text-text-primary">
                Create Standard Operating Procedure
              </h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNode} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-text-primary mb-1">SOP Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Enterprise AI Discovery Protocol"
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-primary mb-1">Category</label>
                  <select
                    value={newCatId}
                    onChange={(e) => setNewCatId(e.target.value)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.structuralName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-text-primary mb-1">Tags</label>
                  <input
                    type="text"
                    value={newTags}
                    onChange={(e) => setNewTags(e.target.value)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1">Description</label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Short summary of operational objective"
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1">
                  Markdown Procedure Body
                </label>
                <textarea
                  rows={5}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle p-3 text-text-primary outline-none focus:border-accent leading-relaxed"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border-subtle text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent text-white font-medium hover:bg-accent-hover"
                >
                  Publish SOP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload File Modal */}
      {uploadOpen && (
        <div
          onClick={() => setUploadOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <h3 className="text-sm font-semibold text-text-primary">
                Upload &amp; Index Knowledge File
              </h3>
              <button
                onClick={() => setUploadOpen(false)}
                className="p-1 rounded-lg text-text-muted hover:text-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-medium text-text-primary mb-1">
                  Filename (.pdf, .docx, .txt, .md)
                </label>
                <input
                  type="text"
                  required
                  value={uploadFileName}
                  onChange={(e) => setUploadFileName(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1">
                  Destination Category
                </label>
                <select
                  value={uploadCatId}
                  onChange={(e) => setUploadCatId(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:border-accent"
                >
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.structuralName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1">
                  Extracted Document Text
                </label>
                <textarea
                  rows={5}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle p-3 text-text-primary outline-none focus:border-accent leading-relaxed"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border-subtle text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent text-white font-medium hover:bg-accent-hover"
                >
                  Upload &amp; Index
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
