'use client';

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  railExpandedAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  secondaryCompareSopIdAtom,
  sopArticlesAtom,
  taxonomyListAtom,
  knowledgeGapsAtom,
  pendingInvitesAtom,
  systemToastAtom,
  themeModeAtom,
  globalUploadModalOpenAtom,
} from '@/store/workspace-atoms';
import {
  globalCommandStringAtom,
  globalCommandModalOpenAtom,
  aiTerminalMessagesAtom,
  recentSearchesAtom,
} from '@/store/query-atoms';
import {
  Search,
  Sparkles,
  Bell,
  Sun,
  Moon,
  Menu,
  ChevronRight,
  Columns,
  FileText,
  FolderTree,
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle2,
  X,
  Upload,
  Plus,
} from 'lucide-react';

const ROUTE_TITLES: Record<string, string> = {
  '/console': 'Dashboard',
  '/explorer': 'Knowledge Base',
  '/taxonomy': 'Categories',
  '/query': 'Advanced Search',
  '/operators': 'Team Members',
  '/policies': 'Roles & Permissions',
  '/telemetry': 'Analytics',
  '/manifest': 'Settings',
  '/auth/login': 'Sign In',
  '/auth/signup': 'Workspace Setup',
};

function highlightMatch(text: string, query: string) {
  const clean = query.replace(/^\/ai\s*/i, '').trim();
  if (!clean || clean.length < 2) return text;
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, idx) =>
    part.toLowerCase() === clean.toLowerCase() ? (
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

export function CommandBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [railExpanded, setRailExpanded] = useAtom(railExpandedAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [commandString, setCommandString] = useAtom(globalCommandStringAtom);
  const [modalOpen, setModalOpen] = useAtom(globalCommandModalOpenAtom);
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [compareSopId, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [articles] = useAtom(sopArticlesAtom);
  const [categories] = useAtom(taxonomyListAtom);
  const [gaps] = useAtom(knowledgeGapsAtom);
  const [invites] = useAtom(pendingInvitesAtom);
  const [messages, setMessages] = useAtom(aiTerminalMessagesAtom);
  const [recentSearches, setRecentSearches] = useAtom(recentSearchesAtom);
  const [toast, setToast] = useAtom(systemToastAtom);
  const [theme, setTheme] = useAtom(themeModeAtom);
  const [, setGlobalUploadOpen] = useAtom(globalUploadModalOpenAtom);

  const [notifOpen, setNotifOpen] = useState(false);
  const [paletteScope, setPaletteScope] = useState<
    'all' | 'documents' | 'categories' | 'conversations' | 'gaps'
  >('all');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const isAiCommand = commandString.trim().toLowerCase().startsWith('/ai');

  // Synchronize light/dark theme class on <html>
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (theme === 'dark') {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  }, [theme]);

  // Global keyboard shortcut Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModalOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        if (modalOpen) setModalOpen(false);
        if (notifOpen) setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, notifOpen, setModalOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  const cleanNeedle = commandString
    .replace(/^\/ai\s*/i, '')
    .trim()
    .toLowerCase();

  const filteredArticles = useMemo(() => {
    return articles.filter((a) => {
      if (
        operator.role !== 'admin' &&
        operator.role !== 'founder' &&
        !a.accessLevel.includes(operator.role)
      ) {
        return false;
      }
      if (!cleanNeedle) return true;
      return (
        a.title.toLowerCase().includes(cleanNeedle) ||
        a.description.toLowerCase().includes(cleanNeedle) ||
        a.categoryName.toLowerCase().includes(cleanNeedle) ||
        a.tags.some((t) => t.toLowerCase().includes(cleanNeedle))
      );
    });
  }, [articles, cleanNeedle, operator.role]);

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      if (!cleanNeedle) return true;
      return (
        c.structuralName.toLowerCase().includes(cleanNeedle) ||
        c.glyphIdentifier.toLowerCase().includes(cleanNeedle)
      );
    });
  }, [categories, cleanNeedle]);

  const filteredGaps = useMemo(() => {
    return gaps.filter((g) => {
      if (!cleanNeedle) return true;
      return (
        g.queryText.toLowerCase().includes(cleanNeedle) ||
        g.originDepartment.toLowerCase().includes(cleanNeedle)
      );
    });
  }, [gaps, cleanNeedle]);

  const filteredConversations = useMemo(() => {
    return messages.filter((m) => {
      if (!cleanNeedle) return true;
      return m.text.toLowerCase().includes(cleanNeedle);
    });
  }, [messages, cleanNeedle]);

  const paletteItems = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'document' | 'category' | 'gap' | 'conversation' | 'action';
      title: string;
      subtitle: string;
      meta?: string;
      snippet?: string;
      onSelect: () => void;
    }> = [];

    if (commandString.trim()) {
      list.push({
        id: 'act-ai-ask',
        kind: 'action',
        title: `Ask Agency Brain AI: "${commandString.replace(/^\/ai\s*/i, '').trim()}"`,
        subtitle: 'Synthesize grounded answer from verified SOPs',
        meta: 'AI Assistant',
        onSelect: () => {
          const promptText = commandString.replace(/^\/ai\s*/i, '').trim();
          setAiOpen(true);
          if (promptText) {
            setMessages((prev) => [
              ...prev,
              {
                id: `msg-${Date.now()}`,
                role: 'operator',
                text: promptText,
                timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
              },
            ]);
          }
          setCommandString('');
          setModalOpen(false);
        },
      });
    }

    if (paletteScope === 'all' || paletteScope === 'documents') {
      filteredArticles.forEach((art) => {
        list.push({
          id: `doc-${art.id}`,
          kind: 'document',
          title: art.title,
          subtitle: art.description,
          meta: `${art.categoryName} • v${art.version}`,
          snippet: art.content.slice(0, 260),
          onSelect: () => {
            if (cleanNeedle) {
              setRecentSearches((prev) =>
                [cleanNeedle, ...prev.filter((s) => s !== cleanNeedle)].slice(0, 6)
              );
            }
            setModalOpen(false);
            router.push(`/articles/${art.id}`);
          },
        });
      });
    }

    if (paletteScope === 'all' || paletteScope === 'categories') {
      filteredCategories.forEach((cat) => {
        list.push({
          id: `cat-${cat.categoryId}`,
          kind: 'category',
          title: cat.structuralName,
          subtitle: `Taxonomy Category • Weight ${cat.importanceWeight || 1.2}`,
          meta: `${cat.childNodeVolume} SOPs`,
          onSelect: () => {
            setModalOpen(false);
            router.push('/taxonomy');
          },
        });
      });
    }

    if (paletteScope === 'all' || paletteScope === 'gaps') {
      filteredGaps.forEach((gap) => {
        list.push({
          id: `gap-${gap.id}`,
          kind: 'gap',
          title: gap.queryText,
          subtitle: `Knowledge Gap • ${gap.originDepartment} • Requested by ${gap.requestedBy}`,
          meta: `${gap.frequency}x searches`,
          onSelect: () => {
            setModalOpen(false);
            router.push('/console');
          },
        });
      });
    }

    if (paletteScope === 'all' || paletteScope === 'conversations') {
      filteredConversations.slice(0, 3).forEach((msg) => {
        list.push({
          id: `conv-${msg.id}`,
          kind: 'conversation',
          title: msg.text.slice(0, 80),
          subtitle: `${msg.role === 'operator' ? 'Question' : 'AI Synthesis'} • ${msg.timestamp}`,
          meta: 'Chat History',
          snippet: msg.text,
          onSelect: () => {
            setModalOpen(false);
            setAiOpen(true);
          },
        });
      });
    }

    return list;
  }, [
    commandString,
    paletteScope,
    filteredArticles,
    filteredCategories,
    filteredGaps,
    filteredConversations,
    cleanNeedle,
    router,
    setAiOpen,
    setCommandString,
    setMessages,
    setModalOpen,
    setRecentSearches,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [commandString, paletteScope]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = commandString.trim();
    if (!raw) {
      setModalOpen(true);
      return;
    }

    if (raw.toLowerCase().startsWith('/ai')) {
      const promptText = raw.slice(3).trim();
      setAiOpen(true);
      if (promptText) {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${Date.now()}`,
            role: 'operator',
            text: promptText,
            timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
          },
        ]);
      }
      setCommandString('');
      setModalOpen(false);
      return;
    }

    setRecentSearches((prev) => [raw, ...prev.filter((s) => s !== raw)].slice(0, 6));
    router.push(`/query?q=${encodeURIComponent(raw)}`);
    setModalOpen(false);
  };

  const currentSectionTitle = useMemo(() => {
    if (!pathname) return 'Dashboard';
    if (pathname.startsWith('/articles/')) {
      const id = pathname.split('/')[2];
      return `Knowledge Base / ${id?.toUpperCase() || 'Article'}`;
    }
    return ROUTE_TITLES[pathname] || 'Workspace';
  }, [pathname]);

  const unresolvedGaps = gaps.filter((g) => g.status === 'unresolved');
  const staleArticles = articles.filter((a) => a.validationState === 'degraded');
  const notificationCount = unresolvedGaps.length + staleArticles.length;

  const activePreviewItem = paletteItems[selectedIndex] || paletteItems[0];

  return (
    <>
      <header className="flex items-center justify-between h-16 px-4 sm:px-6 border-b border-border-subtle bg-surface/90 backdrop-blur-md select-none shrink-0 z-20">
        {/* Left: Mobile Menu + Breadcrumb Navigation */}
        <div className="flex items-center gap-2.5 min-w-0 mr-3">
          <button
            type="button"
            onClick={() => setRailExpanded(!railExpanded)}
            aria-label="Toggle Navigation Sidebar"
            className="md:hidden p-2 rounded-lg border border-border-subtle bg-secondary/60 text-text-secondary hover:text-text-primary transition-colors"
          >
            <Menu className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 text-xs min-w-0">
            <Link
              href="/console"
              className="hidden sm:inline font-medium text-text-muted hover:text-text-primary transition-colors truncate"
            >
              {operator.workspaceName}
            </Link>
            <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-text-muted shrink-0" />
            <span className="font-semibold text-text-primary truncate">
              {currentSectionTitle}
            </span>
          </div>
        </div>

        {/* Center: Global Search & Command Bar (Cmd/Ctrl + K) */}
        <form onSubmit={handleCommandSubmit} className="flex-1 max-w-xl mx-2 min-w-0">
          <div
            onClick={() => setModalOpen(true)}
            className={`flex items-center rounded-lg border px-3 py-1.5 transition-all duration-150 cursor-text ${
              isAiCommand
                ? 'bg-accent-soft border-accent text-text-primary shadow-quiet'
                : 'bg-secondary/70 border-border-subtle text-text-primary hover:border-border-strong focus-within:bg-surface focus-within:border-accent focus-within:shadow-quiet'
            }`}
          >
            {isAiCommand ? (
              <Sparkles className="w-3.5 h-3.5 text-accent mr-2 shrink-0" />
            ) : (
              <Search className="w-3.5 h-3.5 text-text-muted mr-2 shrink-0" />
            )}
            <input
              type="text"
              value={commandString}
              onChange={(e) => setCommandString(e.target.value)}
              placeholder="Search documents, categories, or type /ai to ask..."
              className="flex-1 min-w-0 bg-transparent outline-none text-xs text-text-primary placeholder:text-text-muted"
            />
            <kbd className="hidden sm:inline-flex items-center gap-0.5 ml-2 px-1.5 py-0.5 text-[10px] font-mono font-medium rounded border border-border-subtle bg-surface text-text-muted shrink-0">
              ⌘K
            </kbd>
          </div>
        </form>

        {/* Right: Compare SOP Split, AI Toggle, Theme Toggle, Notifications */}
        <div className="flex items-center gap-2 ml-2 shrink-0">
          {/* Split Compare Selector (Desktop) */}
          <div className="hidden xl:flex items-center">
            <div className="relative flex items-center">
              <Columns className="w-3.5 h-3.5 text-text-muted absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Compare SOP in Split View"
                value={compareSopId || ''}
                onChange={(e) => setCompareSopId(e.target.value || null)}
                className="pl-7 pr-3 py-1.5 rounded-lg border border-border-subtle bg-secondary/60 hover:bg-secondary text-xs text-text-secondary hover:text-text-primary outline-none focus:border-accent transition-colors max-w-[175px] truncate cursor-pointer"
              >
                <option value="">Split compare...</option>
                {articles.map((art) => (
                  <option key={art.id} value={art.id}>
                    {art.id.toUpperCase()} — {art.title.slice(0, 26)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ask AI Assistant Toggle */}
          <button
            type="button"
            onClick={() => setAiOpen(!aiOpen)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150 ${
              aiOpen
                ? 'bg-accent border-accent text-white shadow-quiet'
                : 'bg-surface border-border-subtle text-text-primary hover:bg-secondary hover:border-border-strong'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 ${aiOpen ? 'text-white' : 'text-accent'}`} />
            <span className="hidden sm:inline">Ask AI</span>
          </button>

          {/* Theme Mode Toggle (Light / Dark) */}
          <button
            type="button"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            aria-label="Toggle color theme"
            className="p-2 rounded-lg border border-border-subtle bg-surface text-text-secondary hover:text-text-primary hover:bg-secondary transition-colors"
          >
            {theme === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4 text-amber-400" />
            )}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Workspace Notifications"
              className="relative p-2 rounded-lg border border-border-subtle bg-surface text-text-secondary hover:text-text-primary hover:bg-secondary transition-colors"
            >
              <Bell className="w-4 h-4" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-500 text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {notificationCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-border-subtle bg-surface shadow-quiet-lg p-3 z-50 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-border-subtle">
                  <span className="text-xs font-semibold text-text-primary">
                    Workspace Intelligence Alerts
                  </span>
                  <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                    {notificationCount} active
                  </span>
                </div>

                <div className="space-y-1.5 max-h-72 overflow-y-auto">
                  {unresolvedGaps.map((g) => (
                    <Link
                      key={g.id}
                      href="/console"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-secondary transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-text-primary truncate">
                          Unanswered Query ({g.frequency}x)
                        </div>
                        <div className="text-[11px] text-text-secondary truncate">
                          &ldquo;{g.queryText}&rdquo; • {g.originDepartment}
                        </div>
                      </div>
                    </Link>
                  ))}

                  {staleArticles.map((st) => (
                    <Link
                      key={st.id}
                      href={`/articles/${st.id}`}
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-secondary transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
                        <Clock className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-text-primary truncate">
                          Review Required: {st.id.toUpperCase()}
                        </div>
                        <div className="text-[11px] text-text-secondary truncate">
                          {st.title}
                        </div>
                      </div>
                    </Link>
                  ))}

                  {invites.length > 0 && (
                    <Link
                      href="/operators"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-secondary transition-colors"
                    >
                      <span className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-text-primary">
                          {invites.length} Pending Team Invitations
                        </div>
                        <div className="text-[11px] text-text-secondary truncate">
                          Awaiting collaborator token activation
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Toast Notification Banner */}
      {toast && (
        <div
          className={`flex items-center justify-between px-4 sm:px-6 py-2.5 border-b text-xs font-medium transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-800 dark:text-emerald-300'
              : toast.type === 'warning'
              ? 'bg-amber-500/10 border-amber-500/25 text-amber-800 dark:text-amber-300'
              : toast.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/25 text-rose-800 dark:text-rose-300'
              : 'bg-accent-soft border-accent/25 text-accent'
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            onClick={() => setToast(null)}
            className="text-[11px] font-semibold ml-4 shrink-0 opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Cmd+K Command Palette Modal (Linear / Raycast Inspired) */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 px-3 bg-slate-900/45 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSelectedIndex((i) => Math.min(paletteItems.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSelectedIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && paletteItems[selectedIndex]) {
                e.preventDefault();
                paletteItems[selectedIndex].onSelect();
              }
            }}
            className="w-full max-w-4xl rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            {/* Search Input Header */}
            <div className="flex items-center px-4 py-3.5 border-b border-border-subtle gap-3">
              <Search className="w-4 h-4 text-accent shrink-0" />
              <input
                autoFocus
                type="text"
                value={commandString}
                onChange={(e) => setCommandString(e.target.value)}
                placeholder="Search SOPs, categories, conversations, or type /ai to ask Agency Brain..."
                className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
              />
              {commandString && (
                <button
                  type="button"
                  onClick={() => setCommandString('')}
                  className="text-xs text-text-muted hover:text-text-primary px-1.5 py-0.5 rounded"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scope Filter Pills & Recent Searches */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border-subtle bg-secondary/40 text-xs">
              <div className="flex items-center gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'documents', label: `Documents (${filteredArticles.length})` },
                    { id: 'categories', label: `Categories (${filteredCategories.length})` },
                    { id: 'gaps', label: `Knowledge Gaps (${filteredGaps.length})` },
                    { id: 'conversations', label: 'Conversations' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPaletteScope(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                      paletteScope === tab.id
                        ? 'bg-accent text-white'
                        : 'text-text-secondary hover:bg-surface hover:text-text-primary'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-text-muted">
                <span>Recent:</span>
                {recentSearches.slice(0, 3).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setCommandString(term)}
                    className="px-2 py-0.5 rounded bg-surface border border-border-subtle text-text-secondary hover:text-accent hover:border-accent/40 transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Split Command List + Live Result Preview */}
            <div className="grid grid-cols-1 md:grid-cols-12 max-h-[420px] divide-y md:divide-y-0 md:divide-x divide-border-subtle">
              {/* Left 7 Cols: Matching Items */}
              <div className="md:col-span-7 overflow-y-auto p-2 space-y-1 max-h-[340px] md:max-h-[420px]">
                {paletteItems.length === 0 ? (
                  <div className="p-8 text-center space-y-2">
                    <div className="text-sm font-medium text-text-primary">
                      No matching knowledge entries
                    </div>
                    <p className="text-xs text-text-secondary">
                      Ask Agency Brain AI directly or log this topic as a new Knowledge Gap.
                    </p>
                    <div className="pt-2 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setModalOpen(false);
                          router.push(`/query?q=${encodeURIComponent(commandString)}`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-accent text-white text-xs font-medium hover:bg-accent-hover"
                      >
                        Open in Advanced Search
                      </button>
                    </div>
                  </div>
                ) : (
                  paletteItems.map((item, idx) => {
                    const isSelected = idx === selectedIndex;
                    return (
                      <div
                        key={item.id}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={item.onSelect}
                        className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-accent-soft text-text-primary'
                            : 'hover:bg-secondary/60 text-text-secondary'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              item.kind === 'action'
                                ? 'bg-accent text-white'
                                : item.kind === 'document'
                                ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                                : item.kind === 'category'
                                ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400'
                                : item.kind === 'gap'
                                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                : 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                            }`}
                          >
                            {item.kind === 'action' ? (
                              <Sparkles className="w-3.5 h-3.5" />
                            ) : item.kind === 'document' ? (
                              <FileText className="w-3.5 h-3.5" />
                            ) : item.kind === 'category' ? (
                              <FolderTree className="w-3.5 h-3.5" />
                            ) : item.kind === 'gap' ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-text-primary truncate">
                              {highlightMatch(item.title, commandString)}
                            </div>
                            <div className="text-[11px] text-text-secondary truncate">
                              {highlightMatch(item.subtitle, commandString)}
                            </div>
                          </div>
                        </div>
                        {item.meta && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface border border-border-subtle text-text-muted shrink-0">
                            {item.meta}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Right 5 Cols: Rich Preview & Quick Actions */}
              <div className="hidden md:flex md:col-span-5 flex-col justify-between p-4 bg-secondary/30">
                {activePreviewItem ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-accent">
                        {activePreviewItem.kind} Preview
                      </span>
                      {activePreviewItem.meta && (
                        <span className="font-mono text-[10px] text-text-muted">
                          {activePreviewItem.meta}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-text-primary leading-snug">
                      {activePreviewItem.title}
                    </h4>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      {activePreviewItem.subtitle}
                    </p>
                    {activePreviewItem.snippet && (
                      <div className="p-3 rounded-lg bg-surface border border-border-subtle text-[11px] text-text-secondary whitespace-pre-line line-clamp-6 leading-relaxed">
                        {highlightMatch(activePreviewItem.snippet, commandString)}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-text-muted">
                    Select an item to preview its metadata and content.
                  </div>
                )}

                <div className="pt-3 border-t border-border-subtle space-y-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Quick Workspace Actions
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setModalOpen(false);
                        setGlobalUploadOpen(true);
                        router.push('/console');
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle text-xs text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-accent" />
                      <span>Upload Doc</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalOpen(false);
                        router.push('/explorer');
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-surface border border-border-subtle text-xs text-text-secondary hover:text-text-primary hover:border-border-strong transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5 text-emerald-600" />
                      <span>New SOP</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Keyboard Hints */}
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-border-subtle bg-secondary/50 text-[11px] text-text-muted">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">
                    ↑↓
                  </kbd>{' '}
                  Navigate
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">
                    ↵
                  </kbd>{' '}
                  Open
                </span>
                <span>
                  <kbd className="px-1.5 py-0.5 rounded bg-surface border border-border-subtle font-mono text-[10px]">
                    ESC
                  </kbd>{' '}
                  Close
                </span>
              </div>
              <button
                type="button"
                onClick={handleCommandSubmit}
                className="inline-flex items-center gap-1 text-accent font-medium hover:underline"
              >
                <span>Open Full Search</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
