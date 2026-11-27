'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Provider, useAtom } from 'jotai';
import { ExplorerRail } from '@/components/workspace/explorer-rail';
import { CommandBar } from '@/components/workspace/command-bar';
import { AiPaneSplit } from '@/components/terminal/ai-pane-split';
import { PanePanel } from '@/components/ui/pane-panel';
import {
  secondaryCompareSopIdAtom,
  sopArticlesAtom,
  aiSplitPaneOpenAtom,
} from '@/store/workspace-atoms';

function TiledWorkspaceBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [compareSopId, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [articles] = useAtom(sopArticlesAtom);
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);

  const compareSop = articles.find((a) => a.id === compareSopId) || null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      {/* Zone A: Left Collapsible Explorer Rail (Drawer on Mobile, 64px Rail on Tablet, 240px on Desktop) */}
      <ExplorerRail />

      {/* Right Column: Zone B (Omnipresent Top Command Bar) + Zone C (Tiled Split-Pane Canvas) */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        <CommandBar />

        {/* Zone C: Tiled Split-Pane Workspace Canvas (Vertical Stack on Mobile/Tablet, Horizontal Split on Desktop) */}
        <main className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
          {/* Pane 1: Primary Route Canvas */}
          <div className="flex-1 min-w-0 min-h-0 h-full overflow-y-auto bg-slate-950 bg-matrix-grid">
            {children}
          </div>

          {/* Pane 2 (Optional): Cross-Functional SOP Comparison Split Pane */}
          {compareSop && (
            <PanePanel
              paneCode="PANE_02"
              title={`COMPARE // ${compareSop.title}`}
              badgeText={`v${compareSop.version}`}
              badgeColor="indigo"
              onClose={() => setCompareSopId(null)}
              className="w-full h-[45vh] lg:h-full lg:w-[400px] xl:w-[420px] shrink-0 border-t-2 lg:border-t-0 lg:border-l-2 border-indigo-600"
            >
              <div className="p-4 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="px-1.5 py-0.5 bg-indigo-950 border border-indigo-500 text-indigo-300 text-[10px]">
                    {compareSop.categoryName}
                  </span>
                  <Link
                    href={`/articles/${compareSop.id}`}
                    className="text-[10px] text-emerald-400 underline hover:text-emerald-300"
                  >
                    [OPEN IN PRIMARY PANE]
                  </Link>
                </div>
                <div className="text-sm font-bold text-white">{compareSop.title}</div>
                <p className="text-slate-400 text-[11px]">{compareSop.description}</p>
                <div className="p-3 border border-slate-800 bg-slate-900/80 whitespace-pre-line text-slate-200 leading-relaxed">
                  {compareSop.content}
                </div>
              </div>
            </PanePanel>
          )}

          {/* Pane 3 (Optional): Embedded Split-Pane AI RAG Terminal */}
          {aiOpen && (
            <div className="w-full h-[55vh] lg:h-full lg:w-[420px] xl:w-[440px] shrink-0 overflow-hidden">
              <AiPaneSplit />
            </div>
          )}
        </main>

        {/* Mobile Quick Navigation Bottom Bar (<768px) */}
        <nav className="flex md:hidden items-center justify-around h-11 border-t border-slate-800 bg-slate-900 font-mono text-[10px] shrink-0 select-none">
          {[
            { label: 'CONSOLE', href: '/console' },
            { label: 'EXPLORER', href: '/explorer' },
            { label: 'QUERY', href: '/query' },
            { label: 'METRICS', href: '/telemetry' },
            { label: 'FREE_AI', href: '/manifest' },
          ].map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2 py-1.5 font-bold ${
                  active ? 'text-indigo-400 underline' : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <button
            onClick={() => setAiOpen(!aiOpen)}
            className={`px-2 py-1 font-bold border ${
              aiOpen
                ? 'bg-emerald-600 border-emerald-300 text-white'
                : 'border-emerald-600 text-emerald-400'
            }`}
          >
            /AI
          </button>
        </nav>
      </div>
    </div>
  );
}

export function CommandShell({ children }: { children: React.ReactNode }) {
  return (
    <Provider>
      <TiledWorkspaceBody>{children}</TiledWorkspaceBody>
    </Provider>
  );
}
