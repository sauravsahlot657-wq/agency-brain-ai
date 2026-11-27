'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  railExpandedAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  secondaryCompareSopIdAtom,
  sopArticlesAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import {
  globalCommandStringAtom,
  globalCommandModalOpenAtom,
  aiTerminalMessagesAtom,
} from '@/store/query-atoms';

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
  const [, setMessages] = useAtom(aiTerminalMessagesAtom);
  const [toast, setToast] = useAtom(systemToastAtom);
  const [isExecuting, setIsExecuting] = useState(false);

  const isAiCommand = commandString.trim().toLowerCase().startsWith('/ai');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModalOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && modalOpen) {
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalOpen, setModalOpen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast, setToast]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = commandString.trim();
    if (!raw) return;

    setIsExecuting(true);
    setTimeout(() => {
      setIsExecuting(false);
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
              timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
            },
          ]);
        }
        setCommandString('');
        setModalOpen(false);
        return;
      }

      router.push(`/query?q=${encodeURIComponent(raw)}`);
      setModalOpen(false);
    }, 120);
  };

  const breadcrumbSegments = ['WORKSPACE', operator.subdomain.toUpperCase()]
    .concat((pathname || '/console').split('/').filter(Boolean).map((s) => s.toUpperCase()))
    .join(' // ');

  return (
    <>
      <header
        className={`flex items-center justify-between h-12 px-2.5 sm:px-4 border-b border-slate-800 select-none shrink-0 font-mono text-xs transition-colors duration-100 ${
          isAiCommand ? 'bg-slate-950 border-b-emerald-500' : 'bg-slate-900'
        }`}
      >
        {/* Mobile Drawer Hamburger Toggle + Breadcrumb Trail */}
        <div className="flex items-center gap-2 min-w-0 mr-2 sm:mr-4">
          <button
            type="button"
            onClick={() => setRailExpanded(!railExpanded)}
            aria-label="Toggle Navigation Drawer"
            className="md:hidden px-2 py-1 text-[10px] font-bold bg-slate-950 border border-slate-700 text-emerald-400 hover:border-emerald-500"
          >
            [MENU]
          </button>
          <span className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-bold bg-slate-950 border border-slate-700 text-indigo-400">
            ZONE_B
          </span>
          <span className="hidden lg:inline-block text-slate-300 font-semibold truncate max-w-[260px] xl:max-w-none">
            {breadcrumbSegments}
          </span>
        </div>

        {/* Center Omnipresent Syntax Command String Input */}
        <form onSubmit={handleCommandSubmit} className="flex-1 max-w-2xl mx-1 sm:mx-2 min-w-0">
          <div
            className={`flex items-center border px-2 py-1 transition-colors duration-100 ${
              isAiCommand
                ? 'bg-slate-950 border-emerald-500 text-emerald-300'
                : 'bg-slate-950 border-slate-700 text-slate-200 focus-within:border-indigo-500'
            }`}
          >
            <span
              className={`mr-1.5 sm:mr-2 px-1 sm:px-1.5 py-0.2 text-[10px] font-bold shrink-0 ${
                isAiCommand
                  ? 'bg-emerald-600 text-slate-950'
                  : 'bg-indigo-600/30 border border-indigo-500 text-indigo-300'
              }`}
            >
              {isAiCommand ? '[AI_ACTIVE]' : 'CMD>'}
            </span>
            <input
              type="text"
              value={commandString}
              onChange={(e) => setCommandString(e.target.value)}
              placeholder="Type /ai <question> or cat:sales (Cmd+K)..."
              className="flex-1 min-w-0 bg-transparent outline-none text-xs font-mono placeholder:text-slate-500"
            />
            {isExecuting ? (
              <span className="text-[10px] text-emerald-400 shrink-0">[EXEC...]</span>
            ) : (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="hidden sm:inline-block ml-2 px-1.5 py-0.5 text-[10px] border border-slate-700 bg-slate-900 text-slate-400 hover:text-white shrink-0"
              >
                Cmd+K
              </button>
            )}
          </div>
        </form>

        {/* Right Multi-Pane Split Controls & Qdrant Vector Telemetry */}
        <div className="flex items-center gap-1.5 sm:gap-2 ml-1 sm:ml-2 shrink-0">
          <select
            aria-label="Split Compare SOP"
            value={compareSopId || ''}
            onChange={(e) => setCompareSopId(e.target.value || null)}
            className="hidden md:block bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-300 outline-none hover:border-indigo-500 max-w-[180px]"
          >
            <option value="">[+ SPLIT COMPARE SOP]</option>
            {articles.map((art) => (
              <option key={art.id} value={art.id}>
                SPLIT: {art.id.toUpperCase()} — {art.title.slice(0, 24)}
              </option>
            ))}
          </select>

          <button
            onClick={() => setAiOpen(!aiOpen)}
            className={`px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-bold border transition-colors duration-100 ${
              aiOpen
                ? 'bg-emerald-600 border-emerald-300 text-white'
                : 'bg-slate-950 border-slate-700 text-emerald-400 hover:border-emerald-500'
            }`}
          >
            /AI [{aiOpen ? 'ON' : 'OFF'}]
          </button>

          <span className="hidden xl:inline-flex items-center gap-1 px-2 py-1 text-[10px] bg-slate-950 border border-slate-800 text-slate-400">
            <span className="w-1.5 h-1.5 bg-emerald-400 inline-block" />
            QDRANT: 4ms
          </span>
        </div>
      </header>

      {/* Global Toast Notification Strip */}
      {toast && (
        <div
          className={`flex items-center justify-between px-3 sm:px-4 py-1.5 border-b font-mono text-xs ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
              : toast.type === 'warning'
              ? 'bg-amber-950/90 border-amber-500 text-amber-200'
              : toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500 text-rose-200'
              : 'bg-indigo-950/90 border-indigo-500 text-indigo-200'
          }`}
        >
          <span className="truncate">[TELEMETRY] :: {toast.message}</span>
          <button
            onClick={() => setToast(null)}
            className="text-[10px] underline ml-3 shrink-0 hover:text-white"
          >
            [DISMISS]
          </button>
        </div>
      )}

      {/* Cmd+K Full Modal Workspace Sheet Layout */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-3xl border-2 border-indigo-500 bg-slate-900 shadow-brutal-indigo font-mono">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-950">
              <span className="text-xs font-bold text-indigo-400 truncate">
                [OMNI-COMMAND PALETTE // DEEP QUERY &amp; /AI TERMINAL]
              </span>
              <button
                onClick={() => setModalOpen(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                [ESC]
              </button>
            </div>
            <div className="p-3 sm:p-4 space-y-3">
              <form onSubmit={handleCommandSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  autoFocus
                  type="text"
                  value={commandString}
                  onChange={(e) => setCommandString(e.target.value)}
                  placeholder="Enter query or prefix (/ai How do we handle pricing objections? | cat:devops)"
                  className="flex-1 bg-slate-950 border border-slate-700 px-3 py-2 text-xs sm:text-sm text-white outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 border border-indigo-400 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  EXECUTE [ENTER]
                </button>
              </form>

              <div className="space-y-1.5 max-h-72 overflow-y-auto pt-2 border-t border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">
                  LIVE INDEX MATCHES &amp; QUICK MACROS:
                </div>
                {articles
                  .filter(
                    (a) =>
                      !commandString ||
                      a.title
                        .toLowerCase()
                        .includes(commandString.replace('/ai', '').trim().toLowerCase()) ||
                      a.tags.some((t) =>
                        t
                          .toLowerCase()
                          .includes(commandString.replace('/ai', '').trim().toLowerCase())
                      )
                  )
                  .map((art) => (
                    <div
                      key={art.id}
                      onClick={() => {
                        setModalOpen(false);
                        router.push(`/articles/${art.id}`);
                      }}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-2 border border-slate-800 bg-slate-950 hover:border-indigo-500 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{art.title}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-lg">
                          {art.description}
                        </div>
                      </div>
                      <span className="self-start sm:self-auto px-1.5 py-0.5 text-[10px] border border-slate-700 text-indigo-300 shrink-0">
                        {art.categoryName} // v{art.version}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
