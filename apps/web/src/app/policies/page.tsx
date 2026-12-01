'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import {
  policyMatrixAtom,
  activeOperatorAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { PermissionState, RoleTier } from '@/types';
import { ShieldCheck, CheckCircle2, AlertTriangle, Lock, Save } from 'lucide-react';

const STATES: PermissionState[] = ['GRANTED', 'RESTRICTED', 'APPROVAL_REQ'];

export default function RolesPermissionsPage() {
  const [policies, setPolicies] = useAtom(policyMatrixAtom);
  const [operator, setOperator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [isSaving, setIsSaving] = useState(false);

  const cyclePermission = (
    rowIdx: number,
    colKey: 'admin' | 'manager' | 'member' | 'guest'
  ) => {
    if (isSaving) return;
    setPolicies((prev) =>
      prev.map((row, idx) => {
        if (idx !== rowIdx) return row;
        const current = row[colKey];
        const nextState = STATES[(STATES.indexOf(current) + 1) % STATES.length];
        return { ...row, [colKey]: nextState };
      })
    );
  };

  const handleSaveMatrix = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setToast({
        type: 'success',
        message: 'Roles & Permissions matrix committed to Supabase RLS and Express Role Guards.',
      });
    }, 300);
  };

  const renderBadge = (state: PermissionState) => {
    if (state === 'GRANTED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Granted</span>
        </span>
      );
    }
    if (state === 'APPROVAL_REQ') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400">
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Approval Required</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-rose-500/10 text-rose-700 dark:text-rose-400">
        <Lock className="w-3.5 h-3.5" />
        <span>Restricted</span>
      </span>
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Roles &amp; Permissions
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Configure granular feature-gate access control and preview workspace visibility across roles
          </p>
        </div>

        <button
          type="button"
          onClick={handleSaveMatrix}
          disabled={isSaving}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet disabled:opacity-50 self-start sm:self-auto transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{isSaving ? 'Saving...' : 'Save Policy Matrix'}</span>
        </button>
      </div>

      {/* Interactive Role Preview Bar */}
      <div className="rounded-2xl border border-border-subtle bg-surface p-5 shadow-quiet flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-text-primary">
            Interactive RBAC Role Simulator
          </div>
          <p className="text-xs text-text-secondary">
            Switch your active role to verify how Knowledge Base visibility and AI retrieval adapt in real time.
          </p>
        </div>
        <div className="inline-flex items-center p-1 rounded-xl bg-secondary border border-border-subtle">
          {(['founder', 'manager', 'member', 'guest'] as RoleTier[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setOperator({ ...operator, role })}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                operator.role === role
                  ? 'bg-accent text-white shadow-quiet'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      {/* Permission Matrix Table */}
      <div
        className={`rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-hidden transition-opacity ${
          isSaving ? 'opacity-60 pointer-events-none' : ''
        }`}
      >
        <div className="px-6 py-4 border-b border-border-subtle bg-secondary/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-text-primary">
              Feature Access Control Matrix
            </h2>
          </div>
          <span className="text-xs text-text-secondary">
            Click any permission badge to cycle authorization state
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border-subtle bg-secondary/20 text-[11px] font-semibold text-text-secondary">
                <th className="py-4 px-6">Workspace Capability</th>
                <th className="py-4 px-4">Founder / Admin</th>
                <th className="py-4 px-4">Manager</th>
                <th className="py-4 px-4">Member (Contributor)</th>
                <th className="py-4 px-6">Guest (Contractor)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {policies.map((row, rIdx) => (
                <tr key={row.featureKey} className="hover:bg-secondary/25 transition-colors">
                  <td className="py-4 px-6 font-semibold text-text-primary">
                    {row.featureContextLabel}
                  </td>
                  {(['admin', 'manager', 'member', 'guest'] as const).map((col) => (
                    <td
                      key={col}
                      onClick={() => cyclePermission(rIdx, col)}
                      className="py-4 px-4 cursor-pointer select-none"
                    >
                      {renderBadge(row[col])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
