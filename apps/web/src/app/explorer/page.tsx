'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  taxonomyListAtom,
  sopArticlesAtom,
  activeOperatorAtom,
  secondaryCompareSopIdAtom,
  activeContextSopAtom,
  aiSplitPaneOpenAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';

export default function MillerColumnExplorerPage() {
  const [categories] = useAtom(taxonomyListAtom);
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [, setAttachedSop] = useAtom(activeContextSopAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [selectedCatId, setSelectedCatId] = useState<string>(categories[0]?.categoryId || 'cat-sales');
  const [selectedSopId, setSelectedSopId] = useState<string>('sop-01');
  const [activeSyntaxFilter, setActiveSyntaxFilter] = useState<string>('ALL');
  const [checkedSopIds, setCheckedSopIds] = useState<string[]>([]);
  // Mobile/Tablet active column tab (1: Directories, 2: SOP Nodes, 3: Live Inspector)
  const [mobileColTab, setMobileColTab] = useState<1 | 2 | 3>(1);

  // Node Instantiation Modal (Section 5 Flow 1)
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newContent, setNewContent] = useState('# 1. Operational Protocol\nDefine deterministic step sequence here.');
  const [newTags, setNewTags] = useState('sop,verified');

  const categorySops = articles.filter((a) => {
    const inCat = a.categoryId === selectedCatId;
    if (!inCat) return false;
    if (activeSyntaxFilter === 'state:authoritative') return a.validationState === 'authoritative';
    if (activeSyntaxFilter === 'state:degraded') return a.validationState === 'degraded';
    return true;
  });

  const activeSop =
    articles.find((a) => a.id === selectedSopId) || categorySops[0] || articles[0];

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
      message: `Bulk verified ${checkedSopIds.length} SOP node(s) as AUTHORITATIVE.`,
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
      message: `Flagged ${checkedSopIds.length} SOP node(s) as DEGRADED for revision.`,
    });
    setCheckedSopIds([]);
  };

  const handleCreateNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const cat = categories.find((c) => c.categoryId === selectedCatId) || categories[0];
    const id = `sop-0${articles.length + 1}`;
    const created = {
      id,
      title: newTitle.startsWith('SOP-') ? newTitle : `SOP-0${articles.length + 1}: ${newTitle}`,
      description: newDesc || 'Newly instantiated operational playbook.',
      content: newContent,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: newTags.split(',').map((t) => t.trim()).filter(Boolean),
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
    setSelectedSopId(id);
    setMobileColTab(3);
    setCreateOpen(false);
    setNewTitle('');
    setNewDesc('');
    setToast({
      type: 'success',
      message: `Node '${created.title}' instantiated and indexed in Qdrant.`,
    });
  };

  return (
    <div className="flex flex-col h-full font-mono">
      {/* Top Utility Matrix Strip with Raw Syntax Tags (Section 3.D) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-3 border-b border-slate-800 bg-slate-900">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.D :: MILLER COLUMN KNOWLEDGE EXPLORER
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {['ALL', 'type:sop', 'state:authoritative', 'state:degraded'].map((tag) => (
              <button
                key={tag}
                onClick={() => setActiveSyntaxFilter(tag)}
                className={`px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                  activeSyntaxFilter === tag
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : 'bg-slate-950 border-slate-700 text-slate-400 hover:border-slate-500'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() => setCreateOpen(true)}
          className="px-3 py-1.5 bg-emerald-600 border border-emerald-400 text-xs font-bold text-white shadow-brutal hover:bg-emerald-500"
        >
          [+ INSTANTIATE SOP NODE]
        </button>
      </div>

      {/* Mobile & Tablet Drill-Down Column Switcher (<1024px) */}
      <div className="grid grid-cols-3 lg:hidden border-b border-slate-800 bg-slate-950 text-[10px] font-bold shrink-0">
        <button
          onClick={() => setMobileColTab(1)}
          className={`py-2 px-2 border-r border-slate-800 ${
            mobileColTab === 1
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          1. DIRECTORIES ({categories.length})
        </button>
        <button
          onClick={() => setMobileColTab(2)}
          className={`py-2 px-2 border-r border-slate-800 ${
            mobileColTab === 2
              ? 'bg-indigo-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          2. SOP NODES ({categorySops.length})
        </button>
        <button
          onClick={() => setMobileColTab(3)}
          className={`py-2 px-2 ${
            mobileColTab === 3
              ? 'bg-emerald-600 text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          3. INSPECTOR
        </button>
      </div>

      {/* 3-Column Miller Hierarchy Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 lg:divide-x divide-slate-800 overflow-hidden">
        {/* MILLER COLUMN 1: Root Taxonomy Directories (3 cols on Desktop) */}
        <div
          className={`${
            mobileColTab === 1 ? 'flex' : 'hidden lg:flex'
          } lg:col-span-3 flex-col bg-slate-950 overflow-y-auto h-full`}
        >
          <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/70 text-[10px] font-bold text-slate-400 uppercase">
            COL_01 // TAXONOMY DIRECTORIES ({categories.length})
          </div>
          <div className="divide-y divide-slate-900">
            {categories.map((cat) => {
              const count = articles.filter((a) => a.categoryId === cat.categoryId).length;
              const isSelected = cat.categoryId === selectedCatId;
              const isLocked =
                operator.role !== 'admin' &&
                operator.role !== 'founder' &&
                !cat.gatekeeperRoles.includes(operator.role);

              return (
                <button
                  key={cat.categoryId}
                  onClick={() => {
                    setSelectedCatId(cat.categoryId);
                    const firstInCat = articles.find((a) => a.categoryId === cat.categoryId);
                    if (firstInCat) setSelectedSopId(firstInCat.id);
                    setMobileColTab(2);
                  }}
                  className={`w-full px-3.5 py-3 text-left flex items-center justify-between transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold'
                      : 'hover:bg-slate-900 text-slate-300'
                  }`}
                >
                  <div className="truncate pr-2">
                    <div className="text-[10px] opacity-75">[{cat.glyphIdentifier}]</div>
                    <div className="text-xs truncate">{cat.structuralName}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isLocked && (
                      <span className="px-1 py-0.2 text-[9px] bg-rose-950 border border-rose-500 text-rose-300">
                        RBAC_LOCKED
                      </span>
                    )}
                    <span
                      className={`px-1.5 py-0.5 text-[10px] border ${
                        isSelected
                          ? 'bg-slate-950 border-indigo-300 text-indigo-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      {count}
                    </span>
                    <span className="text-xs">&gt;</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* MILLER COLUMN 2: SOP Nodes inside Selected Directory (4 cols on Desktop) */}
        <div
          className={`${
            mobileColTab === 2 ? 'flex' : 'hidden lg:flex'
          } lg:col-span-4 flex-col bg-slate-950 overflow-y-auto h-full`}
        >
          <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
            <span>COL_02 // SOP NODES ({categorySops.length})</span>
            <span>SELECT FOR BULK OPS</span>
          </div>
          <div className="divide-y divide-slate-900">
            {categorySops.length === 0 ? (
              <div className="p-6 text-xs text-slate-500">
                No SOP nodes in this directory matching current syntax filter.
              </div>
            ) : (
              categorySops.map((sop) => {
                const isSelected = activeSop?.id === sop.id;
                const isChecked = checkedSopIds.includes(sop.id);

                return (
                  <div
                    key={sop.id}
                    onClick={() => {
                      setSelectedSopId(sop.id);
                      setMobileColTab(3);
                    }}
                    className={`p-3.5 cursor-pointer transition-colors flex items-start gap-2.5 ${
                      isSelected
                        ? 'bg-slate-900 border-l-4 border-l-emerald-500'
                        : 'hover:bg-slate-900/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleCheck(sop.id);
                      }}
                      className="mt-1 accent-indigo-600"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[10px] font-bold text-indigo-400">
                          {sop.id.toUpperCase()} // v{sop.version}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 text-[9px] font-bold uppercase border ${
                            sop.validationState === 'authoritative'
                              ? 'bg-emerald-950 border-emerald-600 text-emerald-300'
                              : 'bg-rose-950 border-rose-600 text-rose-300'
                          }`}
                        >
                          {sop.validationState}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white truncate">{sop.title}</div>
                      <div className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                        {sop.description}
                      </div>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {sop.tags.map((t) => (
                          <span
                            key={t}
                            className="px-1.5 py-0.2 text-[9px] bg-slate-950 border border-slate-800 text-slate-400"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* MILLER COLUMN 3: Live SOP Node Inspector & Vector Metadata Preview (5 cols on Desktop) */}
        <div
          className={`${
            mobileColTab === 3 ? 'flex' : 'hidden lg:flex'
          } lg:col-span-5 flex-col bg-slate-950 overflow-y-auto h-full`}
        >
          <div className="px-3 py-2 border-b border-slate-800 bg-slate-900/70 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
            <span>COL_03 // LIVE NODE INSPECTOR</span>
            {activeSop && <span>READS: {activeSop.viewCount}</span>}
          </div>

          {activeSop ? (
            <div className="p-4 sm:p-5 space-y-4 text-xs">
              <div className="space-y-1.5 border-b border-slate-800 pb-3">
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-950 border border-indigo-500 text-indigo-300">
                    {activeSop.categoryName}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    UPDATED: {activeSop.updatedAt.slice(0, 10)}
                  </span>
                </div>
                <h2 className="text-base font-extrabold text-white">{activeSop.title}</h2>
                <p className="text-slate-400 text-[11px]">{activeSop.description}</p>
              </div>

              {/* Action Buttons Bar */}
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/articles/${activeSop.id}`}
                  className="px-3 py-1.5 bg-indigo-600 border border-indigo-400 font-bold text-white hover:bg-indigo-500"
                >
                  [OPEN FULL ARTICLE CANVAS -&gt;]
                </Link>
                <button
                  onClick={() => {
                    setCompareSopId(activeSop.id);
                    setToast({
                      type: 'info',
                      message: `Loaded '${activeSop.title}' into Secondary Split Pane (PANE_02).`,
                    });
                  }}
                  className="px-2.5 py-1.5 border border-slate-700 bg-slate-900 text-slate-200 hover:border-indigo-400"
                >
                  [+ SPLIT PANE COMPARE]
                </button>
                <button
                  onClick={() => {
                    setAttachedSop(activeSop);
                    setAiOpen(true);
                  }}
                  className="px-2.5 py-1.5 border border-emerald-600 bg-emerald-950/50 text-emerald-300 hover:bg-emerald-600 hover:text-white"
                >
                  [ATTACH TO /AI TERMINAL]
                </button>
              </div>

              {/* Metadata Payload Preview */}
              <div className="border border-slate-800 bg-slate-900 p-3">
                <div className="text-[10px] font-bold text-cyan-400 mb-1">
                  QDRANT CHUNK METADATA PAYLOAD:
                </div>
                <pre className="text-[10px] text-slate-300 overflow-x-auto">
                  {JSON.stringify(
                    {
                      document_name: activeSop.title,
                      category: activeSop.categoryName,
                      author: activeSop.authorName,
                      created_at: activeSop.updatedAt.slice(0, 10),
                      version: activeSop.version,
                      tags: activeSop.tags,
                      access_level: activeSop.accessLevel,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>

              {/* Markdown Content Preview */}
              <div className="border border-slate-800 bg-slate-900/60 p-4 whitespace-pre-line text-slate-200 leading-relaxed">
                {activeSop.content}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Inline Floating Command Console Footer Block for Multi-Node Bulk Actions */}
      {checkedSopIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 border-t-2 border-indigo-500 bg-slate-900 text-xs">
          <span className="font-bold text-indigo-300">
            [BULK_CONSOLE] :: {checkedSopIds.length} SELECTED
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleBulkVerify}
              className="px-2.5 py-1 bg-emerald-600 border border-emerald-400 font-bold text-white"
            >
              [AUTHORITATIVE]
            </button>
            <button
              onClick={handleBulkFlagDegraded}
              className="px-2.5 py-1 bg-rose-600 border border-rose-400 font-bold text-white"
            >
              [DEGRADED]
            </button>
            <button
              onClick={() => setCheckedSopIds([])}
              className="px-2 py-1 border border-slate-700 bg-slate-950 text-slate-400"
            >
              [CLEAR]
            </button>
          </div>
        </div>
      )}

      {/* Node Instantiation Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-xl border-2 border-emerald-500 bg-slate-900 shadow-brutal-emerald font-mono">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-950">
              <span className="text-xs font-bold text-emerald-400">
                [NODE_INSTANTIATION // CREATE AUTHORITATIVE SOP]
              </span>
              <button
                onClick={() => setCreateOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                [X]
              </button>
            </div>
            <form onSubmit={handleCreateNode} className="p-4 sm:p-5 space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  SOP NODE TITLE
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., SOP-07: Enterprise AI Automation Discovery Protocol"
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ABSTRACT SNIPPET / DESCRIPTION
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Concise operational scope summary"
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ASSIGNED TAGS (COMMA SEPARATED)
                </label>
                <input
                  type="text"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  MARKDOWN SOP BODY
                </label>
                <textarea
                  rows={5}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 p-3 text-white outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-3 py-1.5 border border-slate-700 text-slate-400"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 border border-emerald-400 font-bold text-white"
                >
                  COMMIT &amp; EMBED NODE -&gt;
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
