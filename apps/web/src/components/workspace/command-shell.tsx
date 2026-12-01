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
import {
  LayoutDashboard,
  BookOpen,
  Search,
  BarChart3,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

function TiledWorkspaceBody({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [compareSopId, setCompareSopId] = useAtom(secondaryCompareSopIdAtom);
  const [articles] = useAtom(sopArticlesAtom);
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);

  const compareSop = articles.find((a) => a.id === compareSopId) || null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-app text-text-primary">
      {/* Zone A: Left Navigation Sidebar (260px Expanded / 64px Collapsed / Drawer on Mobile) */}
      <ExplorerRail />

      {/* Right Column: Zone B (64px Top Header) + Zone C (Main Workspace & Optional Split Panes) */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        <CommandBar />

        {/* Zone C: Multi-Pane Workspace */}
        <main className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
          {/* Pane 1: Primary Route Canvas */}
          <div className="flex-1 min-w-0 min-h-0 h-full overflow-y-auto bg-app">
            {children}
          </div>

          {/* Pane 2 (Optional): Cross-Functional SOP Comparison Split Pane */}
          {compareSop && (
            <PanePanel
              paneCode={compareSop.id.toUpperCase()}
              title={compareSop.title}
              badgeText={`v${compareSop.version}`}
              badgeColor="indigo"
              onClose={() => setCompareSopId(null)}
              className="w-full h-[45vh] lg:h-full lg:w-[380px] xl:w-[420px] shrink-0 border-t lg:border-t-0 lg:border-l border-border-subtle"
            >
              <div className="p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-soft text-accent font-medium text-[11px]">
                    {compareSop.categoryName}
                  </span>
                  <Link
                    href={`/articles/${compareSop.id}`}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    <span>Open full article</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary leading-snug">
                    {compareSop.title}
                  </h3>
                  <p className="text-text-secondary text-xs mt-1 leading-relaxed">
                    {compareSop.description}
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-border-subtle bg-secondary/40 whitespace-pre-line text-text-primary text-xs leading-relaxed">
                  {compareSop.content}
                </div>
              </div>
            </PanePanel>
          )}

          {/* Pane 3 (Optional): AI Chat Workspace Split Pane */}
          {aiOpen && (
            <div className="w-full h-[58vh] lg:h-full lg:w-[400px] xl:w-[440px] shrink-0 overflow-hidden">
              <AiPaneSplit />
            </div>
          )}
        </main>

        {/* Dedicated Mobile Navigation Bar (<768px) */}
        <nav className="flex md:hidden items-center justify-around h-14 px-2 border-t border-border-subtle bg-surface shrink-0 select-none">
          {[
            { label: 'Dashboard', href: '/console', icon: LayoutDashboard },
            { label: 'Documents', href: '/explorer', icon: BookOpen },
            { label: 'Search', href: '/query', icon: Search },
            { label: 'Analytics', href: '/telemetry', icon: BarChart3 },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setAiOpen(!aiOpen)}
            className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-[10px] font-medium transition-colors ${
              aiOpen
                ? 'bg-accent text-white'
                : 'text-accent bg-accent-soft'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Ask AI</span>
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
