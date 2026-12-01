'use client';

import React, { useEffect, useState } from 'react';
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
import {
  LayoutDashboard,
  BookOpen,
  FolderTree,
  Search,
  Users,
  ShieldCheck,
  BarChart3,
  Settings,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  ChevronDown,
  ChevronRight,
  Lock,
  LogIn,
  UserPlus,
  BrainCircuit,
} from 'lucide-react';

interface NavNode {
  group: string;
  label: string;
  route: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: RoleTier[];
  badge?: 'gaps';
}

const NAV_NODES: NavNode[] = [
  {
    group: 'HOME',
    label: 'Dashboard',
    route: '/console',
    icon: LayoutDashboard,
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
    badge: 'gaps',
  },
  {
    group: 'KNOWLEDGE',
    label: 'Knowledge Base',
    route: '/explorer',
    icon: BookOpen,
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'KNOWLEDGE',
    label: 'Categories',
    route: '/taxonomy',
    icon: FolderTree,
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'KNOWLEDGE',
    label: 'Advanced Search',
    route: '/query',
    icon: Search,
    allowedRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
  },
  {
    group: 'TEAM',
    label: 'Team Members',
    route: '/operators',
    icon: Users,
    allowedRoles: ['admin', 'founder', 'manager'],
  },
  {
    group: 'TEAM',
    label: 'Roles & Permissions',
    route: '/policies',
    icon: ShieldCheck,
    allowedRoles: ['admin', 'founder'],
  },
  {
    group: 'INSIGHTS',
    label: 'Analytics',
    route: '/telemetry',
    icon: BarChart3,
    allowedRoles: ['admin', 'founder', 'manager'],
  },
  {
    group: 'SYSTEM',
    label: 'Settings',
    route: '/manifest',
    icon: Settings,
    allowedRoles: ['admin', 'founder'],
  },
];

export function ExplorerRail() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useAtom(railExpandedAtom);
  const [operator, setOperator] = useAtom(activeOperatorAtom);
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [gaps] = useAtom(knowledgeGapsAtom);

  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [roleSwitcherOpen, setRoleSwitcherOpen] = useState(false);

  const unresolvedGapCount = gaps.filter((g) => g.status === 'unresolved').length;
  const groups = ['HOME', 'KNOWLEDGE', 'TEAM', 'INSIGHTS', 'SYSTEM'];

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setExpanded(false);
    }
  }, [setExpanded]);

  const toggleGroup = (grp: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [grp]: !prev[grp] }));
  };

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

  const initials = operator.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {/* Mobile Backdrop Overlay (<768px) */}
      {expanded && (
        <div
          onClick={() => setExpanded(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[2px] md:hidden transition-opacity"
        />
      )}

      <aside
        className={`flex flex-col border-r border-border-subtle bg-surface select-none shrink-0 transition-all duration-200 ease-out z-40 ${
          expanded
            ? 'fixed md:static inset-y-0 left-0 w-[260px] shadow-quiet-lg md:shadow-none'
            : 'hidden md:flex md:w-[64px]'
        }`}
      >
        {/* Top Workspace Brand Header (64px) */}
        <div className="flex items-center justify-between h-16 px-3.5 border-b border-border-subtle">
          {expanded ? (
            <Link
              href="/console"
              onClick={handleNavClick}
              className="flex items-center gap-2.5 min-w-0 group"
            >
              <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white shadow-quiet shrink-0">
                <BrainCircuit className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold tracking-tight text-text-primary truncate">
                  Agency Brain
                </div>
                <div className="text-[11px] text-text-muted truncate">
                  {operator.workspaceName}
                </div>
              </div>
            </Link>
          ) : (
            <Link
              href="/console"
              title="Agency Brain AI"
              className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white mx-auto shadow-quiet"
            >
              <BrainCircuit className="w-4 h-4" />
            </Link>
          )}

          {expanded && (
            <button
              onClick={() => setExpanded(false)}
              title="Collapse Sidebar (64px)"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-secondary transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Collapse / Expand Button when collapsed */}
        {!expanded && (
          <div className="flex justify-center pt-2 pb-1">
            <button
              onClick={() => setExpanded(true)}
              title="Expand Sidebar (260px)"
              className="p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-secondary transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Primary Navigation List */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-4">
          {groups.map((grp) => {
            const items = NAV_NODES.filter((n) => n.group === grp);
            const isCollapsed = collapsedGroups[grp];

            return (
              <div key={grp} className="space-y-1">
                {expanded && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(grp)}
                    className="w-full flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted hover:text-text-secondary transition-colors"
                  >
                    <span>{grp}</span>
                    {isCollapsed ? (
                      <ChevronRight className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}

                {(!isCollapsed || !expanded) && (
                  <div className="space-y-0.5">
                    {items.map((node) => {
                      const Icon = node.icon;
                      const isAllowed = node.allowedRoles.includes(operator.role);
                      const isActive =
                        pathname === node.route ||
                        (node.route === '/explorer' && pathname?.startsWith('/articles'));

                      return (
                        <Link
                          key={node.route}
                          href={node.route}
                          onClick={handleNavClick}
                          title={node.label}
                          className={`group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all duration-150 ${
                            isActive
                              ? 'bg-accent-soft text-accent font-medium'
                              : isAllowed
                              ? 'text-text-secondary hover:bg-secondary hover:text-text-primary'
                              : 'text-text-muted/60 hover:bg-secondary/50'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-accent" />
                          )}
                          <div
                            className={`flex items-center gap-2.5 min-w-0 ${
                              !expanded ? 'mx-auto' : ''
                            }`}
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 transition-colors ${
                                isActive
                                  ? 'text-accent'
                                  : 'text-text-muted group-hover:text-text-primary'
                              }`}
                            />
                            {expanded && <span className="truncate">{node.label}</span>}
                          </div>

                          {expanded && !isAllowed && (
                            <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-secondary text-text-muted">
                              <Lock className="w-2.5 h-2.5" />
                            </span>
                          )}

                          {expanded &&
                            node.badge === 'gaps' &&
                            unresolvedGapCount > 0 && (
                              <span
                                title={`${unresolvedGapCount} unresolved knowledge gaps`}
                                className="text-[11px] font-medium tabular-nums px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400"
                              >
                                {unresolvedGapCount}
                              </span>
                            )}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {/* AI Workspace Quick Launch Card */}
          <div className="pt-2 border-t border-border-subtle">
            <button
              onClick={() => {
                setAiOpen(!aiOpen);
                handleNavClick();
              }}
              title="Toggle Agency Brain AI Assistant"
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-all duration-150 ${
                aiOpen
                  ? 'bg-accent text-white shadow-quiet'
                  : 'bg-accent-soft/70 text-accent hover:bg-accent-soft'
              }`}
            >
              <div className={`flex items-center gap-2.5 ${!expanded ? 'mx-auto' : ''}`}>
                <Sparkles className="w-4 h-4 shrink-0" />
                {expanded && <span>{aiOpen ? 'AI Assistant Active' : 'Ask Agency Brain'}</span>}
              </div>
              {expanded && (
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                    aiOpen ? 'bg-white/20 text-white' : 'bg-surface text-accent'
                  }`}
                >
                  /ai
                </span>
              )}
            </button>
          </div>
        </nav>

        {/* Bottom User Profile & RBAC Role Switcher */}
        <div className="p-3 border-t border-border-subtle bg-secondary/30">
          {expanded ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-accent/15 border border-accent/30 text-accent flex items-center justify-center text-xs font-semibold shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-text-primary truncate">
                      {operator.name}
                    </div>
                    <div className="text-[11px] text-text-muted truncate">{operator.email}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRoleSwitcherOpen(!roleSwitcherOpen)}
                  title="Switch active RBAC role tier"
                  className="px-2 py-0.5 text-[10px] font-medium capitalize rounded-full bg-accent-soft text-accent border border-accent/20 hover:bg-accent hover:text-white transition-colors shrink-0"
                >
                  {operator.role}
                </button>
              </div>

              {roleSwitcherOpen && (
                <div className="p-2 rounded-lg bg-surface border border-border-subtle space-y-1.5 shadow-quiet">
                  <div className="flex items-center justify-between text-[10px] font-medium text-text-muted">
                    <span>Preview as RBAC role:</span>
                    <button
                      type="button"
                      onClick={() => setRoleSwitcherOpen(false)}
                      className="hover:text-text-primary"
                    >
                      Done
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['founder', 'manager', 'member', 'guest'] as RoleTier[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => handleRoleSwitch(r)}
                        className={`py-1 rounded text-[10px] font-medium capitalize transition-colors ${
                          operator.role === r
                            ? 'bg-accent text-white'
                            : 'bg-secondary text-text-secondary hover:text-text-primary'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-border-subtle text-[11px]">
                    <Link
                      href="/auth/login"
                      onClick={handleNavClick}
                      className="inline-flex items-center gap-1 text-text-secondary hover:text-accent"
                    >
                      <LogIn className="w-3 h-3" />
                      <span>Sign in</span>
                    </Link>
                    <Link
                      href="/auth/signup"
                      onClick={handleNavClick}
                      className="inline-flex items-center gap-1 text-text-secondary hover:text-accent"
                    >
                      <UserPlus className="w-3 h-3" />
                      <span>Onboarding</span>
                    </Link>
                  </div>
                </div>
              )}

              {!roleSwitcherOpen && (
                <div className="flex items-center justify-between text-[11px] text-text-muted pt-0.5">
                  <button
                    type="button"
                    onClick={() => setRoleSwitcherOpen(true)}
                    className="hover:text-text-primary transition-colors"
                  >
                    Switch role ({operator.role})
                  </button>
                  <div className="flex items-center gap-2.5">
                    <Link
                      href="/auth/login"
                      onClick={handleNavClick}
                      className="hover:text-text-primary transition-colors"
                    >
                      Login
                    </Link>
                    <span>•</span>
                    <Link
                      href="/auth/signup"
                      onClick={handleNavClick}
                      className="hover:text-text-primary transition-colors"
                    >
                      Setup
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => setExpanded(true)}
              title={`${operator.name} (${operator.role})`}
              className="w-8 h-8 rounded-full bg-accent/15 border border-accent/30 text-accent flex items-center justify-center text-xs font-semibold mx-auto"
            >
              {initials}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
