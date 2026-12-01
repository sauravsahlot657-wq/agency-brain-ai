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
  workspaceActivityAtom,
  activeOperatorAtom,
} from '@/store/workspace-atoms';
import {
  ArrowLeft,
  Sparkles,
  Columns,
  CheckCircle2,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Clock,
  User,
  Eye,
  Shield,
  Tag,
  FileText,
  BookOpen,
} from 'lucide-react';

export default function ArticleReaderPage() {
  const params = useParams();
  const articleId = (params?.id as string) || 'sop-01';

  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [, setAttachedSop] = useAtom(activeContextSopAtom);
  const [, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [activities, setActivities] = useAtom(workspaceActivityAtom);
  const [operator] = useAtom(activeOperatorAtom);

  const article = articles.find((a) => a.id === articleId) || articles[0];

  const [verificationChoice, setVerificationChoice] = useState<'PASS' | 'FAIL' | null>(null);
  const [revisionPatchText, setRevisionPatchText] = useState('');
  const [activeHeaderIdx, setActiveHeaderIdx] = useState(0);

  useEffect(() => {
    if (article) {
      setAttachedSop(article);
    }
    return () => {
      setAttachedSop(null);
    };
  }, [article, setAttachedSop]);

  if (!article) return null;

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
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'document_verified',
        title: `Verified ${article.id.toUpperCase()} as Authoritative`,
        detail: `${article.title} passed operational accuracy review`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
        targetHref: `/articles/${article.id}`,
      },
      ...activities,
    ]);
    setToast({
      type: 'success',
      message: `Verified ${article.id.toUpperCase()} as Authoritative.`,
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
              content: `${a.content}\n\n# Revision Note (v${nextVer})\n${revisionPatchText.trim()}`,
              notHelpfulCount: a.notHelpfulCount + 1,
              validationState: 'authoritative',
              updatedAt: new Date().toISOString(),
            }
          : a
      )
    );
    setRevisionPatchText('');
    setVerificationChoice('PASS');
    setActivities([
      {
        id: `act-${Date.now()}`,
        type: 'sop_updated',
        title: `Updated ${article.id.toUpperCase()} to v${nextVer}`,
        detail: `Committed revision patch and re-indexed vector chunks`,
        actorName: operator.name,
        actorInitials: operator.name
          .split(' ')
          .map((n) => n[0])
          .join('')
          .slice(0, 2),
        timestamp: 'Just now',
        targetHref: `/articles/${article.id}`,
      },
      ...activities,
    ]);
    setToast({
      type: 'success',
      message: `Updated ${article.id.toUpperCase()} to v${nextVer} and re-indexed in Qdrant.`,
    });
  };

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Top Breadcrumb & Context Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/explorer"
            className="inline-flex items-center gap-1.5 font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Knowledge Base</span>
          </Link>
          <span className="text-text-muted">/</span>
          <span className="text-text-secondary">{article.categoryName}</span>
          <span className="text-text-muted">/</span>
          <span className="font-mono font-medium text-text-primary">
            {article.id.toUpperCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              const other = articles.find((a) => a.id !== article.id) || articles[0];
              setCompareSopId(other.id);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-secondary font-medium text-text-primary shadow-quiet transition-colors"
          >
            <Columns className="w-3.5 h-3.5 text-text-muted" />
            <span>Split Compare</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setAttachedSop(article);
              setAiOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask AI About This SOP</span>
          </button>
        </div>
      </div>

      {/* Main Editorial Reading Layout: 8 Cols Content / 4 Cols Metadata & TOC */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
        {/* Left 8 Cols: Editorial Document Surface */}
        <div className="xl:col-span-8 space-y-6">
          <article className="rounded-2xl border border-border-subtle bg-surface p-6 sm:p-8 shadow-quiet space-y-6">
            {/* Document Badges */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary text-xs font-medium text-text-primary">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: article.categoryColorHex }}
                />
                {article.categoryName}
              </span>

              <div className="flex items-center gap-2">
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-md bg-secondary text-text-secondary">
                  v{article.version}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    article.validationState === 'authoritative'
                      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {article.validationState === 'authoritative' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  {article.validationState === 'authoritative'
                    ? 'Verified Authoritative'
                    : 'Review Required'}
                </span>
              </div>
            </div>

            {/* Title & Abstract */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-text-primary leading-tight">
                {article.title}
              </h1>
              <p className="text-sm text-text-secondary leading-relaxed">
                {article.description}
              </p>
            </div>

            {/* Author & Timestamp Strip */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary py-3 border-y border-border-subtle">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-text-muted" />
                <span>{article.authorName}</span>
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-text-muted" />
                <span>Updated {article.updatedAt.slice(0, 10)}</span>
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Eye className="w-3.5 h-3.5 text-text-muted" />
                <span>{article.viewCount} views</span>
              </span>
            </div>

            {/* Formatted Document Body */}
            <div className="space-y-6 pt-2 text-sm text-text-primary leading-relaxed">
              {article.content.split('\n\n').map((block, i) => {
                if (block.startsWith('#')) {
                  const lines = block.split('\n');
                  const headerText = lines[0].replace(/^#+\s*/, '');
                  const rest = lines.slice(1).join('\n');
                  return (
                    <div key={i} className="space-y-2.5 pt-2">
                      <h2 className="text-base sm:text-lg font-semibold text-text-primary flex items-center gap-2">
                        <span className="w-1.5 h-5 rounded-full bg-accent inline-block" />
                        <span>{headerText}</span>
                      </h2>
                      {rest && (
                        <div className="whitespace-pre-line text-sm text-text-secondary pl-3.5 leading-relaxed">
                          {rest}
                        </div>
                      )}
                    </div>
                  );
                }
                return (
                  <div
                    key={i}
                    className="whitespace-pre-line text-sm text-text-secondary pl-3.5 leading-relaxed"
                  >
                    {block}
                  </div>
                );
              })}
            </div>
          </article>

          {/* Document Verification & Revision Card */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-text-primary">
                  Document Accuracy &amp; Verification
                </h3>
                <p className="text-xs text-text-secondary mt-0.5">
                  Confirm this SOP reflects current agency policy or submit a revision update
                </p>
              </div>
              <div className="flex items-center gap-2.5 text-xs shrink-0">
                <button
                  type="button"
                  onClick={handlePassVerification}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-medium transition-colors ${
                    verificationChoice === 'PASS'
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-surface border-border-subtle text-text-primary hover:bg-emerald-500/10 hover:border-emerald-500/40'
                  }`}
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  <span>Verified ({article.helpfulCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationChoice('FAIL')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border font-medium transition-colors ${
                    verificationChoice === 'FAIL'
                      ? 'bg-amber-600 border-amber-600 text-white'
                      : 'bg-surface border-border-subtle text-text-primary hover:bg-amber-500/10 hover:border-amber-500/40'
                  }`}
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  <span>Submit Revision ({article.notHelpfulCount})</span>
                </button>
              </div>
            </div>

            {verificationChoice === 'FAIL' && (
              <form
                onSubmit={handleCommitFailRevision}
                className="pt-4 border-t border-border-subtle space-y-3"
              >
                <label className="block text-xs font-medium text-text-primary">
                  Propose SOP Amendment (Increments version and re-indexes vector chunks)
                </label>
                <textarea
                  rows={4}
                  autoFocus
                  value={revisionPatchText}
                  onChange={(e) => setRevisionPatchText(e.target.value)}
                  placeholder="Describe the updated SLA, pricing boundary, or operational step..."
                  className="w-full rounded-xl bg-secondary/50 border border-border-subtle p-3.5 text-xs text-text-primary outline-none focus:bg-surface focus:border-accent leading-relaxed"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setVerificationChoice(null)}
                    className="px-3.5 py-1.5 rounded-lg border border-border-subtle text-xs text-text-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet"
                  >
                    Publish Revision
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Outline & Technical Metadata Sidebar */}
        <div className="xl:col-span-4 space-y-5">
          {/* Table of Contents */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-text-primary pb-2 border-b border-border-subtle">
              <BookOpen className="w-3.5 h-3.5 text-accent" />
              <span>On This Page</span>
            </div>
            <div className="space-y-1">
              {headings.map((h, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveHeaderIdx(idx)}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    activeHeaderIdx === idx
                      ? 'bg-accent-soft text-accent font-medium'
                      : 'text-text-secondary hover:bg-secondary hover:text-text-primary'
                  }`}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>

          {/* Document Metadata & Permissions */}
          <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-quiet space-y-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-text-primary pb-2 border-b border-border-subtle">
              <FileText className="w-3.5 h-3.5 text-accent" />
              <span>Document Metadata</span>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Document ID</span>
                <span className="font-mono font-medium text-text-primary">
                  {article.id.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Department</span>
                <span className="font-medium text-text-primary">{article.department}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Version</span>
                <span className="font-mono font-medium text-text-primary">
                  v{article.version}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-text-muted">Chunk Strategy</span>
                <span className="font-mono text-[11px] text-text-secondary">
                  600 tokens / 100 overlap
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle space-y-2">
              <div className="flex items-center gap-1.5 text-text-muted font-medium">
                <Shield className="w-3.5 h-3.5" />
                <span>Authorized Roles</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {article.accessLevel.map((role) => (
                  <span
                    key={role}
                    className="px-2.5 py-0.5 rounded-full bg-secondary text-text-primary font-medium capitalize text-[11px]"
                  >
                    {role}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-border-subtle space-y-2">
              <div className="flex items-center gap-1.5 text-text-muted font-medium">
                <Tag className="w-3.5 h-3.5" />
                <span>Tags</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {article.tags.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded-md bg-secondary text-text-secondary text-[11px]"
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
