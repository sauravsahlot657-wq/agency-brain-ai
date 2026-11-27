'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  railExpandedAtom,
  activeOperatorAtom,
  aiSplitPaneOpenAtom,
  knowledgeGapsAtom,
} from '@/store/workspace-atoms';
import { RoleTier } from '@/types';

interface NavNode {
  group: string;
  label: string;
  marker: string;
  route: string;
  allowedRoles: RoleTier[];
}

const NAV_NODES: NavNode[] = [
  {
    group: 'CONTROL',
    label: 'Console Matrix',
    marker: '01//CTL',
    route: '/console',
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'REGISTRY',
    label: 'Index Explorer',
    marker: '02//EXP',
    route: '/explorer',
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'REGISTRY',
    label: 'Taxonomy Map',
    marker: '03//TAX',
    route: '/taxonomy',
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'REGISTRY',
    label: 'Deep Query Terminal',
    marker: '04//QRY',
    route: '/query',
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'OPERATORS',
    label: 'Team Directory',
    marker: '05//OPS',
    route: '/operators',
    allowedRoles: ['admin', 'founder', 'manager'],
  },
  {
    group: 'OPERATORS',
    label: 'Policy Matrix',
    marker: '06//POL',
    route: '/policies',
    allowedRoles: ['admin', 'founder'],
  },
  {
    group: 'TELEMETRY',
    label: 'Operational Metrics',
    marker: '07//TEL',
    route: '/telemetry',
    allowedRoles: ['admin', 'founder', 'manager'],
  },
  {
    group: 'SYSTEM',
    label: 'System Manifest',
    marker: '08//SYS',
    route: '/manifest',
    allowedRoles: ['admin', 'founder'],
  },
];

export function ExplorerRail() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useAtom(railExpandedAtom);
  const [operator, setOperator] = useAtom(activeOperatorAtom);
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [gaps] = useAtom(knowledgeGapsAtom);

  const unresolvedGapCount = gaps.filter((g) => g.status === 'unresolved').length;
  const groups = ['CONTROL', 'REGISTRY', 'OPERATORS', 'TELEMETRY', 'SYSTEM'];

  // Automatically collapse rail on mobile/tablet on initial load so canvas has maximum room
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setExpanded(false);
    }
  }, [setExpanded]);

  const handleRoleSwitch = (newRole: RoleTier) => {
    setOperator((prev) => ({
      ...prev,
      role: newRole,
    }));
  };

  const handleNavClick = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setExpanded(false);
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay when Drawer is Expanded on <768px */}
      {expanded && (
        <div
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-30 bg-slate-950/75 backdrop-blur-xs md:hidden"
        />
      )}

      <aside
        className={`flex flex-col border-r border-slate-800 bg-slate-950 select-none shrink-0 transition-all duration-150 z-40 ${
          expanded
            ? 'fixed md:static inset-y-0 left-0 w-[250px] md:w-[240px] shadow-brutal md:shadow-none'
            : 'hidden md:flex md:w-[64px]'
        }`}
      >
        {/* Top Workspace Brand Cell */}
        <div className="flex items-center justify-between h-12 px-3 border-b border-slate-800 bg-slate-900">
          {expanded ? (
            <div className="flex items-center gap-2 truncate">
              <span className="inline-block w-2.5 h-2.5 bg-emerald-500 border border-emerald-300" />
              <div className="truncate">
                <div className="font-mono text-xs font-extrabold tracking-wider text-white truncate">
                  AGENCY_BRAIN//AI
                </div>
                <div className="font-mono text-[10px] text-slate-400 truncate">
                  {operator.workspaceName}
                </div>
              </div>
            </div>
          ) : (
            <span className="font-mono text-xs font-extrabold text-emerald-400 mx-auto">AB//</span>
          )}
          <button
            onClick={() => setExpanded(!expanded)}
            title={expanded ? 'Collapse Rail (64px)' : 'Expand Rail (240px)'}
            className="px-1.5 py-0.5 font-mono text-[10px] border border-slate-700 bg-slate-950 text-slate-300 hover:border-indigo-500 hover:text-white transition-colors duration-100"
          >
            {expanded ? '<<' : '>>'}
          </button>
        </div>

        {/* Navigation Taxonomy Groups */}
        <nav className="flex-1 overflow-y-auto py-2 px-1.5 space-y-3">
          {groups.map((grp) => {
            const items = NAV_NODES.filter((n) => n.group === grp);
            return (
              <div key={grp} className="space-y-0.5">
                {expanded && (
                  <div className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500">
                    // {grp}
                  </div>
                )}
                {items.map((node) => {
                  const isAllowed = node.allowedRoles.includes(operator.role);
                  const isActive =
                    pathname === node.route ||
                    (node.route === '/explorer' && pathname?.startsWith('/articles'));

                  return (
                    <Link
                      key={node.route}
                      href={node.route}
                      onClick={handleNavClick}
                      title={`${node.label} (${node.route})`}
                      className={`flex items-center justify-between px-2 py-2 font-mono text-xs border transition-colors duration-100 ${
                        isActive
                          ? 'bg-indigo-600 border-indigo-400 text-white font-bold'
                          : isAllowed
                          ? 'border-transparent text-slate-300 hover:bg-[#1e293b] hover:border-slate-700 hover:text-white'
                          : 'border-transparent text-slate-600 hover:bg-slate-900/60'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <span
                          className={`text-[10px] px-1 border ${
                            isActive
                              ? 'bg-slate-950/60 border-indigo-300 text-indigo-200'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {expanded ? node.marker : node.marker.slice(0, 2)}
                        </span>
                        {expanded && <span className="truncate">{node.label}</span>}
                      </div>
                      {expanded && !isAllowed && (
                        <span className="text-[9px] px-1 bg-rose-950/80 border border-rose-700 text-rose-300">
                          LOCKED
                        </span>
                      )}
                      {expanded && node.route === '/console' && unresolvedGapCount > 0 && (
                        <span className="text-[10px] px-1.5 bg-amber-500 text-slate-950 font-bold">
                          {unresolvedGapCount}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}

          {/* Auth & Onboarding Portal Links */}
          <div className="pt-2 border-t border-slate-800/80 space-y-0.5">
            {expanded && (
              <div className="px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-500">
                // ENTRY PORTALS
              </div>
            )}
            <Link
              href="/auth/login"
              onClick={handleNavClick}
              className={`flex items-center gap-2 px-2 py-1.5 font-mono text-xs border transition-colors duration-100 ${
                pathname === '/auth/login'
                  ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                  : 'border-transparent text-slate-400 hover:bg-[#1e293b] hover:text-white'
              }`}
            >
              <span className="text-[10px] px-1 bg-slate-900 border border-slate-800 text-slate-400">
                AUTH
              </span>
              {expanded && <span>Login Portal</span>}
            </Link>
            <Link
              href="/auth/signup"
              onClick={handleNavClick}
              className={`flex items-center gap-2 px-2 py-1.5 font-mono text-xs border transition-colors duration-100 ${
                pathname === '/auth/signup'
                  ? 'bg-emerald-600 border-emerald-400 text-white font-bold'
                  : 'border-transparent text-slate-400 hover:bg-[#1e293b] hover:text-white'
              }`}
            >
              <span className="text-[10px] px-1 bg-slate-900 border border-slate-800 text-slate-400">
                INIT
              </span>
              {expanded && <span>Founder Wizard</span>}
            </Link>
          </div>
        </nav>

        {/* Quick Inline /AI Split Toggle */}
        <div className="p-2 border-t border-slate-800 bg-slate-900/50">
          <button
            onClick={() => {
              setAiOpen(!aiOpen);
              handleNavClick();
            }}
            className={`w-full py-2 px-2 font-mono text-xs font-bold border transition-colors duration-100 ${
              aiOpen
                ? 'bg-emerald-600 border-emerald-300 text-white shadow-brutal-emerald'
                : 'bg-slate-900 border-slate-700 text-emerald-400 hover:bg-emerald-950 hover:border-emerald-500'
            }`}
          >
            {expanded
              ? aiOpen
                ? '[ACTIVE] // /AI TERMINAL'
                : '[LAUNCH] // /AI SPLIT PANE'
              : '/AI'}
          </button>
        </div>

        {/* Live RBAC Role Switcher Footer */}
        <div className="p-2.5 border-t border-slate-800 bg-slate-900 font-mono text-xs">
          {expanded ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 truncate">{operator.name}</span>
                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-indigo-950 border border-indigo-500 text-indigo-300">
                  {operator.role}
                </span>
              </div>
              <div className="text-[10px] text-slate-500">SIMULATE RBAC TIER:</div>
              <div className="grid grid-cols-4 gap-1">
                {(['founder', 'manager', 'member', 'guest'] as RoleTier[]).map((r) => (
                  <button
                    key={r}
                    onClick={() => handleRoleSwitch(r)}
                    className={`py-1 text-[9px] uppercase font-bold border transition-colors duration-100 ${
                      operator.role === r
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-600'
                    }`}
                  >
                    {r.slice(0, 3)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-center text-[10px] font-bold uppercase text-indigo-400">
              {operator.role.slice(0, 3)}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
