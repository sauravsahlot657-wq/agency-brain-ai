'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  sopArticlesAtom,
  activeContextSopAtom,
  aiSplitPaneOpenAtom,
  secondaryCompareSopIdAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';

export default function MultiPaneArticleCanvasPage() {
  const params = useParams();
  const articleId = (params?.id as string) || 'sop-01';

  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [, setAttachedSop] = useAtom(activeContextSopAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const article = articles.find((a) => a.id === articleId) || articles[0];

  // Binary Verification Box ([PASS / FAIL]) + Unmasked Code Block Revision Terminal (Section 3.F)
  const [verificationChoice, setVerificationChoice] = useState<'PASS' | 'FAIL' | null>(null);
  const [revisionPatchText, setRevisionPatchText] = useState('');
  const [activeHeaderIdx, setActiveHeaderIdx] = useState(0);

  // Register active SOP context for Section 8 Context-Aware AI Attachment Mode
  useEffect(() => {
    if (article) {
      setAttachedSop(article);
    }
    return () => {
      setAttachedSop(null);
    };
  }, [article, setAttachedSop]);

  if (!article) return null;

  // Parse Markdown headings for Sticky Monospace Navigation Tree (TOC)
  const headings = article.content
    .split('\n')
    .filter((line) => line.startsWith('#'))
    .map((line) => line.replace(/^#+\s*/, '').trim());

  const handlePassVerification = () => {
    setVerificationChoice('PASS');
    setArticles(
      articles.map((a) =>
        a.id === article.id
          ? {
              ...a,
              helpfulCount: a.helpfulCount + 1,
              validationState: 'authoritative',
            }
          : a
      )
    );
    setToast({
      type: 'success',
      message: `Verification [PASS] recorded for ${article.id.toUpperCase()}. Confidence score incremented.`,
    });
  };

  const handleCommitFailRevision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionPatchText.trim()) return;

    const [maj, min] = article.version.split('.').map(Number);
    const nextVer = `${maj}.${(min || 0) + 1}`;

    setArticles(
      articles.map((a) =>
        a.id === article.id
          ? {
              ...a,
              version: nextVer,
              content: `${a.content}\n\n# Revision Patch (v${nextVer})\n${revisionPatchText.trim()}`,
              notHelpfulCount: a.notHelpfulCount + 1,
              validationState: 'authoritative',
              updatedAt: new Date().toISOString(),
            }
          : a
      )
    );
    setRevisionPatchText('');
    setVerificationChoice('PASS');
    setToast({
      type: 'success',
      message: `Committed revision patch -> Updated ${article.id.toUpperCase()} to v${nextVer} and re-indexed in Qdrant!`,
    });
  };

  return (
    <div className="p-6 font-mono">
      {/* Top Breadcrumb & Quick Split Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
        <div className="flex items-center gap-2 text-xs">
          <Link href="/explorer" className="text-indigo-400 hover:underline">
            &lt;- INDEX_EXPLORER
          </Link>
          <span className="text-slate-600">//</span>
          <span className="text-slate-300">{article.categoryName.toUpperCase()}</span>
          <span className="text-slate-600">//</span>
          <span className="font-bold text-white">{article.id.toUpperCase()}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => {
              setAttachedSop(article);
              setAiOpen(true);
            }}
            className="px-3 py-1.5 bg-emerald-600 border border-emerald-400 font-bold text-white shadow-brutal hover:bg-emerald-500"
          >
            [RUN /AI CONTEXT AUDIT ON THIS SOP]
          </button>
          <button
            onClick={() => {
              const other = articles.find((a) => a.id !== article.id) || articles[0];
              setCompareSopId(other.id);
            }}
            className="px-3 py-1.5 border border-slate-700 bg-slate-900 text-slate-200 hover:border-indigo-500"
          >
            [OPEN SIDE-BY-SIDE SPLIT COMPARE]
          </button>
        </div>
      </div>

      {/* 70% Reading Pane / 30% Technical Metadata Inspector Split (Section 3.F) */}
      <div className="grid grid-cols-1 xl:grid-cols-10 gap-6">
        {/* LEFT 70% (7 cols): High-Fidelity Markdown SOP Reading Canvas */}
        <div className="xl:col-span-7 space-y-5">
          <div className="border border-slate-800 bg-slate-900/90 p-6 shadow-brutal space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="px-2 py-0.5 text-[10px] font-bold border uppercase"
                style={{
                  borderColor: article.categoryColorHex,
                  color: article.categoryColorHex,
                }}
              >
                SOP // {article.categoryName}
              </span>
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase border ${
                  article.validationState === 'authoritative'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                    : 'bg-rose-950 border-rose-500 text-rose-300'
                }`}
              >
                STATE: {article.validationState} // VERSION v{article.version}
              </span>
            </div>

            <h1 className="text-2xl font-extrabold text-white tracking-tight">
              {article.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pb-3 border-b border-slate-800">
              <span>AUTHOR: {article.authorName}</span>
              <span>|</span>
              <span>UPDATED: {article.updatedAt.slice(0, 10)}</span>
              <span>|</span>
              <span>VERSION: v{article.version}</span>
              <span>|</span>
              <span>READS: {article.viewCount}</span>
            </div>

            {/* Structured SOP Content Blocks */}
            <div className="space-y-4 pt-2 text-sm text-slate-200 leading-relaxed">
              {article.content.split('\n\n').map((block, i) => {
                if (block.startsWith('#')) {
                  const lines = block.split('\n');
                  const headerText = lines[0].replace(/^#+\s*/, '');
                  const rest = lines.slice(1).join('\n');
                  return (
                    <div key={i} className="pt-2 space-y-2">
                      <h2 className="text-base font-extrabold text-indigo-300 border-l-2 border-indigo-500 pl-3">
                        {headerText}
                      </h2>
                      {rest && (
                        <div className="whitespace-pre-line text-xs text-slate-300 pl-3">
                          {rest}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={i}
                    className="whitespace-pre-line text-xs text-slate-300 pl-3"
                  >
                    {block}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Binary Confirmation Box ([PASS / FAIL]) + Unmasked Code Block Revision Terminal */}
          <div className="border border-slate-700 bg-slate-900 p-5 shadow-brutal space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold text-indigo-400 uppercase">
                  // OPERATIONAL DIAGNOSTIC &amp; HELPFULNESS GATE
                </div>
                <div className="text-xs font-bold text-white">
                  Did this SOP pass operational accuracy verification?
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  onClick={handlePassVerification}
                  className={`px-4 py-1.5 border font-bold ${
                    verificationChoice === 'PASS'
                      ? 'bg-emerald-600 border-emerald-300 text-white'
                      : 'bg-slate-950 border-emerald-600 text-emerald-400 hover:bg-emerald-950'
                  }`}
                >
                  [PASS // {article.helpfulCount}]
                </button>
                <button
                  onClick={() => setVerificationChoice('FAIL')}
                  className={`px-4 py-1.5 border font-bold ${
                    verificationChoice === 'FAIL'
                      ? 'bg-rose-600 border-rose-300 text-white'
                      : 'bg-slate-950 border-rose-600 text-rose-400 hover:bg-rose-950'
                  }`}
                >
                  [FAIL // {article.notHelpfulCount}]
                </button>
              </div>
            </div>

            {verificationChoice === 'FAIL' && (
              <form
                onSubmit={handleCommitFailRevision}
                className="pt-3 border-t border-slate-800 space-y-2.5"
              >
                <div className="text-[11px] font-bold text-rose-400">
                  [UNMASKED REVISION TERMINAL] :: Enter contextual SOP correction to queue &amp; re-embed:
                </div>
                <textarea
                  rows={4}
                  autoFocus
                  value={revisionPatchText}
                  onChange={(e) => setRevisionPatchText(e.target.value)}
                  placeholder="Enter updated policy clause, SLA threshold, or command snippet..."
                  className="w-full bg-slate-950 border border-rose-500 p-3 text-xs text-emerald-300 outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-rose-600 border border-rose-400 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    COMMIT REVISION &amp; INCREMENT VERSION -&gt;
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* RIGHT 30% (3 cols): Sticky Technical Metadata Inspector & TOC */}
        <div className="xl:col-span-3 space-y-4">
          {/* Sticky Monospace Navigation Tree (On This Page) */}
          <div className="border border-slate-800 bg-slate-900 p-4 shadow-brutal space-y-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-1.5">
              ON THIS PAGE // OUTLINE TREE
            </div>
            <div className="space-y-1">
              {headings.map((h, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveHeaderIdx(idx)}
                  className={`w-full text-left px-2.5 py-1.5 text-xs border-l-2 transition-colors ${
                    activeHeaderIdx === idx
                      ? 'border-l-emerald-400 bg-slate-950 text-emerald-300 font-bold'
                      : 'border-l-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  • {h}
                </button>
              ))}
            </div>
          </div>

          {/* Active Version Manifest & RBAC Security Clearance */}
          <div className="border border-slate-800 bg-slate-900 p-4 shadow-brutal space-y-3 text-xs">
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-400 border-b border-slate-800 pb-1.5">
              TECHNICAL METADATA INSPECTOR
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-500">NODE_ID:</span>
                <span className="text-white font-bold">{article.id.toUpperCase()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">DEPARTMENT:</span>
                <span className="text-white">{article.department}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">VECTOR_MODEL:</span>
                <span className="text-emerald-400">text-embedding-3-large</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">CHUNK_POLICY:</span>
                <span className="text-slate-300">600 tok / 100 ovlp</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <div className="text-[10px] text-slate-400 mb-1">AUTHORIZED RBAC ROLES:</div>
              <div className="flex flex-wrap gap-1">
                {article.accessLevel.map((role) => (
                  <span
                    key={role}
                    className="px-1.5 py-0.5 text-[10px] uppercase bg-indigo-950 border border-indigo-500 text-indigo-300 font-bold"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800">
              <div className="text-[10px] text-slate-400 mb-1">INDEXED TAGS:</div>
              <div className="flex flex-wrap gap-1">
                {article.tags.map((t) => (
                  <span
                    key={t}
                    className="px-1.5 py-0.5 text-[10px] bg-slate-950 border border-slate-800 text-slate-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
