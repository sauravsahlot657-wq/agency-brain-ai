'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import { policyMatrixAtom, systemToastAtom } from '@/store/workspace-atoms';
import { PermissionState } from '@/types';

const STATES: PermissionState[] = ['GRANTED', 'RESTRICTED', 'APPROVAL_REQ'];

export default function GranularPolicyMatrixPage() {
  const [policies, setPolicies] = useAtom(policyMatrixAtom);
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

  // Section 5 Flow 4: Access Tuning Save State
  const handleSaveMatrix = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setToast({
        type: 'success',
        message: 'RBAC Policy Matrix committed to Supabase RLS & Express Role Guards.',
      });
    }, 350);
  };

  const renderBadge = (state: PermissionState) => {
    if (state === 'GRANTED') {
      return (
        <span className="px-2.5 py-1 text-[11px] font-extrabold bg-emerald-950 border border-emerald-500 text-emerald-300">
          GRANTED
        </span>
      );
    }
    if (state === 'APPROVAL_REQ') {
      return (
        <span className="px-2.5 py-1 text-[11px] font-extrabold bg-amber-950 border border-amber-500 text-amber-300">
          APPROVAL REQ
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 text-[11px] font-extrabold bg-rose-950 border border-rose-500 text-rose-300">
        RESTRICTED
      </span>
    );
  };

  return (
    <div className="p-6 space-y-6 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.I :: GRANULAR FEATURE-GATE ACCESS CONTROL MATRIX
          </div>
          <h1 className="text-xl font-extrabold text-white">
            MULTI-AXIS RBAC AUTHORIZATION &amp; SUPABASE RLS COMPILER
          </h1>
        </div>

        <button
          onClick={handleSaveMatrix}
          disabled={isSaving}
          className="px-4 py-2 bg-emerald-600 border border-emerald-400 text-xs font-extrabold text-white shadow-brutal hover:bg-emerald-500 disabled:opacity-50"
        >
          {isSaving ? '[SYNCING STORAGE STATE...]' : '[SAVE ACTION TOKEN ->]'}
        </button>
      </div>

      <div className="p-3 border border-slate-800 bg-slate-900/60 text-xs text-slate-300">
        Click any permission cell below to cycle authorization gates between{' '}
        <span className="text-emerald-400 font-bold">[GRANTED]</span>,{' '}
        <span className="text-rose-400 font-bold">[RESTRICTED]</span>, and{' '}
        <span className="text-amber-400 font-bold">[APPROVAL REQ]</span>.
      </div>

      {/* Stark Grid Cross-Referencing Core Functional Paths Against Identity Profiles */}
      <div
        className={`border-2 border-slate-700 bg-slate-900 shadow-brutal overflow-x-auto transition-opacity ${
          isSaving ? 'opacity-60 pointer-events-none' : ''
        }`}
      >
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b-2 border-slate-700 bg-slate-950 text-[11px] font-extrabold uppercase text-slate-300">
              <th className="p-4 border-r border-slate-800">SYSTEM FEATURE CONTEXT</th>
              <th className="p-4 border-r border-slate-800">WORKSPACE ADMIN / FOUNDER</th>
              <th className="p-4 border-r border-slate-800">MANAGER TIER</th>
              <th className="p-4 border-r border-slate-800">CONTRIBUTOR (MEMBER)</th>
              <th className="p-4">EXTERNAL CONTRACTOR (GUEST)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {policies.map((row, rIdx) => (
              <tr key={row.featureKey} className="hover:bg-slate-950/50">
                <td className="p-4 font-bold text-white border-r border-slate-800">
                  {row.featureContextLabel}
                </td>
                {(['admin', 'manager', 'member', 'guest'] as const).map((col) => (
                  <td
                    key={col}
                    onClick={() => cyclePermission(rIdx, col)}
                    className="p-4 border-r border-slate-800 cursor-pointer hover:bg-slate-800/50 select-none"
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
  );
}
