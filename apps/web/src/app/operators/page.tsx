'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import {
  operatorsListAtom,
  pendingInvitesAtom,
  activeOperatorAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { RoleTier } from '@/types';

export default function OperatorManagementMatrixPage() {
  const [operators, setOperators] = useAtom(operatorsListAtom);
  const [invites, setInvites] = useAtom(pendingInvitesAtom);
  const [currentOperator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);

  // Right-Hand Sidebar Slide-Over Panel State (Section 3.H & Section 5 Flow 2)
  const [inviteDrawerOpen, setInviteDrawerOpen] = useState(false);
  const [inviteEmailsInput, setInviteEmailsInput] = useState('alex.pm@agencybrain.ai, nina.ops@agencybrain.ai');
  const [inviteRole, setInviteRole] = useState<RoleTier>('member');
  const [inviteDept, setInviteDept] = useState('Operations');

  const handleRoleUpdate = (id: string, newRole: RoleTier) => {
    setOperators(
      operators.map((op) => (op.id === id ? { ...op, role: newRole } : op))
    );
    setToast({
      type: 'success',
      message: `Updated operator role clearance to ${newRole.toUpperCase()}.`,
    });
  };

  const handleRevokeInvite = (id: string) => {
    setInvites(invites.filter((i) => i.id !== id));
    setToast({
      type: 'warning',
      message: 'Pending invitation token revoked and invalidated.',
    });
  };

  const handleDispatchInvites = (e: React.FormEvent) => {
    e.preventDefault();
    const list = inviteEmailsInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.includes('@'));

    if (list.length === 0) return;

    const newTokens = list.map((emailAddr) => ({
      id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      email: emailAddr,
      role: inviteRole,
      department: inviteDept,
      invitedBy: currentOperator.name,
      token: `inv_tok_${Math.random().toString(36).slice(2, 9)}`,
      status: 'pending' as const,
      createdAt: new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    }));

    setInvites([...newTokens, ...invites]);
    setInviteDrawerOpen(false);
    setToast({
      type: 'success',
      message: `Dispatched ${newTokens.length} collaborator invitation(s) via Resend & logged to directory.`,
    });
  };

  return (
    <div className="relative flex h-full font-mono overflow-hidden">
      {/* Main Directory Table Area */}
      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
              // SECTION 3.H :: OPERATOR MANAGEMENT MATRIX
            </div>
            <h1 className="text-xl font-extrabold text-white">
              WORKFORCE DIRECTORY, TELEMETRY &amp; INVITATION TOKENS
            </h1>
          </div>
          <button
            onClick={() => setInviteDrawerOpen(true)}
            className="px-4 py-2 bg-indigo-600 border border-indigo-400 text-xs font-bold text-white shadow-brutal hover:bg-indigo-500"
          >
            [+ INJECT OPERATOR INVITE]
          </button>
        </div>

        {/* Primary Tabular Spreadsheet Layout Displaying Profile Telemetry */}
        <div className="border border-slate-800 bg-slate-900 shadow-brutal overflow-x-auto">
          <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between text-xs">
            <span className="font-bold text-white">
              ACTIVE WORKSPACE OPERATORS ({operators.length})
            </span>
            <span className="text-[10px] text-emerald-400">RLS_SYNC: ACTIVE</span>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/70 text-[10px] text-slate-400 uppercase">
                <th className="p-3">OPERATOR PROFILE</th>
                <th className="p-3">DEPARTMENT</th>
                <th className="p-3">RBAC CLEARANCE TIER</th>
                <th className="p-3">ASSIGNED SOP NODES</th>
                <th className="p-3">LAST ACTIVE EPOCH</th>
                <th className="p-3">STATE</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {operators.map((op) => (
                <tr key={op.id} className="hover:bg-slate-950/60">
                  <td className="p-3">
                    <div className="font-bold text-white">{op.name}</div>
                    <div className="text-[11px] text-slate-400">{op.email}</div>
                  </td>
                  <td className="p-3 text-slate-300">{op.department}</td>
                  <td className="p-3">
                    <select
                      value={op.role}
                      onChange={(e) => handleRoleUpdate(op.id, e.target.value as RoleTier)}
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-xs font-bold uppercase text-indigo-300 outline-none focus:border-indigo-500"
                    >
                      <option value="founder">FOUNDER</option>
                      <option value="admin">ADMIN</option>
                      <option value="manager">MANAGER</option>
                      <option value="member">MEMBER</option>
                      <option value="guest">GUEST (CONTRACTOR)</option>
                    </select>
                  </td>
                  <td className="p-3 font-bold text-cyan-400">{op.assignedNodesCount} NODES</td>
                  <td className="p-3 text-slate-400">{op.lastActiveEpoch}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-emerald-950 border border-emerald-500 text-emerald-400">
                      {op.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Secondary System Header Isolating Active Invitation Tokens */}
        <div className="border border-slate-800 bg-slate-900 shadow-brutal">
          <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between text-xs">
            <span className="font-bold text-amber-400">
              PENDING INVITATION TOKENS ({invites.length})
            </span>
            <span className="text-[10px] text-slate-400">PROVIDER: RESEND_TRANSACTIONAL</span>
          </div>
          <div className="divide-y divide-slate-800">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-bold text-white">{inv.email}</div>
                  <div className="text-[10px] text-slate-400">
                    TOKEN: <span className="text-emerald-400">{inv.token}</span> • DEPT:{' '}
                    {inv.department} • INVITED BY: {inv.invitedBy}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-500 text-slate-950">
                    PENDING // {inv.role}
                  </span>
                  <button
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="px-2.5 py-1 border border-rose-600 bg-rose-950/60 text-[10px] font-bold text-rose-300 hover:bg-rose-600 hover:text-white"
                  >
                    [REVOKE TOKEN]
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right-Hand Sidebar Slide-Over Panel Overlay (Section 3.H) */}
      {inviteDrawerOpen && (
        <div className="w-full max-w-md border-l-2 border-l-indigo-500 bg-slate-900 p-6 shadow-brutal flex flex-col justify-between shrink-0">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-[10px] font-bold text-indigo-400">
                  // COLLABORATOR INJECTION DRAWER
                </div>
                <h2 className="text-sm font-extrabold text-white">
                  DISPATCH WORKSPACE INVITATION TOKENS
                </h2>
              </div>
              <button
                onClick={() => setInviteDrawerOpen(false)}
                className="px-2 py-0.5 border border-slate-700 text-xs text-slate-400 hover:text-white"
              >
                [X]
              </button>
            </div>

            <form id="invite-form" onSubmit={handleDispatchInvites} className="space-y-4 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">
                  OPERATOR EMAIL ADDRESS ARRAY (COMMA SEPARATED)
                </label>
                <textarea
                  rows={3}
                  required
                  value={inviteEmailsInput}
                  onChange={(e) => setInviteEmailsInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 p-2.5 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">
                  ASSIGNED RBAC CLEARANCE TIER
                </label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as RoleTier)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none"
                >
                  <option value="manager">MANAGER (Upload &amp; Edit SOPs, Resolve Gaps)</option>
                  <option value="member">MEMBER / CONTRIBUTOR (Query &amp; Author SOPs)</option>
                  <option value="guest">GUEST / CONTRACTOR (Read-Only Scoped Access)</option>
                  <option value="admin">WORKSPACE ADMIN (Full Control)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">
                  PRIMARY DEPARTMENT ASSIGNMENT
                </label>
                <input
                  type="text"
                  value={inviteDept}
                  onChange={(e) => setInviteDept(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none"
                />
              </div>
            </form>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setInviteDrawerOpen(false)}
              className="px-3 py-2 border border-slate-700 text-xs text-slate-400"
            >
              CANCEL
            </button>
            <button
              type="submit"
              form="invite-form"
              className="px-4 py-2 bg-emerald-600 border border-emerald-400 text-xs font-bold text-white shadow-brutal hover:bg-emerald-500"
            >
              EXECUTE DISPATCH SEQUENCE -&gt;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
