'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import {
  operatorsListAtom,
  pendingInvitesAtom,
  activeOperatorAtom,
  systemToastAtom,
  workspaceActivityAtom,
} from '@/store/workspace-atoms';
import { RoleTier } from '@/types';
import {
  Users,
  UserPlus,
  Mail,
  Shield,
  CheckCircle2,
  X,
  Trash2,
  Building2,
  Plus,
  Tag,
} from 'lucide-react';

const AVAILABLE_FUNCTIONAL_ROLES = [
  'Founder',
  'Workspace Admin',
  'Architecture Lead',
  'Operations Manager',
  'Sales Lead',
  'Engineering Lead',
  'SOP Reviewer',
  'Knowledge Contributor',
  'Client TPM',
  'Contractor / Guest',
];

export default function TeamMembersPage() {
  const [operators, setOperators] = useAtom(operatorsListAtom);
  const [invites, setInvites] = useAtom(pendingInvitesAtom);
  const [currentOperator, setCurrentOperator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [activities, setActivities] = useAtom(workspaceActivityAtom);

  // Add / Invite Member Modal State
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addMode, setAddMode] = useState<'direct' | 'invite'>('direct');
  const [memberName, setMemberName] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState<RoleTier>('manager');
  const [memberDept, setMemberDept] = useState('Operations');
  const [selectedInitialRoles, setSelectedInitialRoles] = useState<string[]>([
    'Operations Manager',
    'SOP Reviewer',
  ]);

  // Role Assignment Popover / Inline State per Member
  const [rolePickerMemberId, setRolePickerMemberId] = useState<string | null>(null);
  const [customRoleInput, setCustomRoleInput] = useState('');

  // Change Primary Access Tier (RBAC)
  const handlePrimaryRoleUpdate = (id: string, newRole: RoleTier) => {
    setOperators(
      operators.map((op) => (op.id === id ? { ...op, role: newRole } : op))
    );
    if (id === currentOperator.id) {
      setCurrentOperator({ ...currentOperator, role: newRole });
    }
    setToast({
      type: 'success',
      message: `Updated primary access role to ${newRole}.`,
    });
  };

  // Assign a Functional / Custom Role Badge to a Member
  const handleAssignRoleTag = (memberId: string, roleLabel: string) => {
    const clean = roleLabel.trim();
    if (!clean) return;

    setOperators(
      operators.map((op) => {
        if (op.id !== memberId) return op;
        const currentRoles = op.assignedRoles || [op.role];
        if (currentRoles.some((r) => r.toLowerCase() === clean.toLowerCase())) {
          return op;
        }
        return {
          ...op,
          assignedRoles: [...currentRoles, clean],
        };
      })
    );
    setCustomRoleInput('');
    setToast({
      type: 'success',
      message: `Assigned role "${clean}" to team member.`,
    });
  };

  // Remove an Assigned Role Badge from a Member
  const handleRemoveRoleTag = (memberId: string, roleToRemove: string) => {
    setOperators(
      operators.map((op) => {
        if (op.id !== memberId) return op;
        const currentRoles = op.assignedRoles || [];
        return {
          ...op,
          assignedRoles: currentRoles.filter((r) => r !== roleToRemove),
        };
      })
    );
    setToast({
      type: 'info',
      message: `Removed role "${roleToRemove}".`,
    });
  };

  // Remove a Team Member from the Workspace
  const handleRemoveMember = (memberId: string, name: string) => {
    if (operators.length <= 1) {
      setToast({
        type: 'warning',
        message: 'At least one Founder/Admin must remain in the workspace.',
      });
      return;
    }
    setOperators(operators.filter((op) => op.id !== memberId));
    setToast({
      type: 'warning',
      message: `Removed ${name} from workspace team members.`,
    });
  };

  // Add Member Directly or Dispatch Pending Invitation
  const handleAddOrInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberEmail.trim() || !memberEmail.includes('@')) return;

    const cleanEmail = memberEmail.trim();
    const cleanName =
      memberName.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    if (addMode === 'direct') {
      const newMember = {
        id: `usr-${Date.now()}`,
        name: cleanName,
        email: cleanEmail,
        role: memberRole,
        assignedRoles:
          selectedInitialRoles.length > 0
            ? selectedInitialRoles
            : [memberRole.charAt(0).toUpperCase() + memberRole.slice(1)],
        department: memberDept || 'Operations',
        assignedNodesCount: 0,
        lastActiveEpoch: 'Just added',
        status: 'active' as const,
      };
      setOperators([...operators, newMember]);
      setActivities([
        {
          id: `act-${Date.now()}`,
          type: 'member_joined',
          title: `${cleanName} added to ${newMember.department}`,
          detail: `Assigned ${memberRole} access tier and ${newMember.assignedRoles.length} role(s)`,
          actorName: currentOperator.name,
          actorInitials: currentOperator.name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .slice(0, 2),
          timestamp: 'Just now',
          targetHref: '/operators',
        },
        ...activities,
      ]);
      setToast({
        type: 'success',
        message: `Added ${cleanName} (${memberRole}) to the workspace.`,
      });
    } else {
      const newInvite = {
        id: `inv-${Date.now()}`,
        email: cleanEmail,
        role: memberRole,
        department: memberDept || 'Operations',
        invitedBy: currentOperator.name,
        token: `inv_tok_${Math.random().toString(36).slice(2, 9)}`,
        status: 'pending' as const,
        createdAt: 'Just now',
      };
      setInvites([newInvite, ...invites]);
      setToast({
        type: 'success',
        message: `Sent workspace invitation to ${cleanEmail}.`,
      });
    }

    setMemberName('');
    setMemberEmail('');
    setAddModalOpen(false);
  };

  // Activate a Pending Invite into an Active Member
  const handleActivateInvite = (inviteId: string) => {
    const inv = invites.find((i) => i.id === inviteId);
    if (!inv) return;

    const cleanName = inv.email
      .split('@')[0]
      .replace(/[._-]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const newMember = {
      id: `usr-${Date.now()}`,
      name: cleanName,
      email: inv.email,
      role: inv.role,
      assignedRoles: [inv.role.charAt(0).toUpperCase() + inv.role.slice(1)],
      department: inv.department,
      assignedNodesCount: 0,
      lastActiveEpoch: 'Just joined',
      status: 'active' as const,
    };

    setOperators([...operators, newMember]);
    setInvites(invites.filter((i) => i.id !== inviteId));
    setToast({
      type: 'success',
      message: `Activated ${cleanName} as an active workspace member.`,
    });
  };

  const handleRevokeInvite = (id: string) => {
    setInvites(invites.filter((i) => i.id !== id));
    setToast({
      type: 'warning',
      message: 'Pending invitation revoked.',
    });
  };

  const toggleInitialRoleSelection = (roleName: string) => {
    setSelectedInitialRoles((prev) =>
      prev.includes(roleName)
        ? prev.filter((r) => r !== roleName)
        : [...prev, roleName]
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Team Members &amp; Role Assignments
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Manage workspace members, assign or remove functional roles, and control access levels
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet self-start sm:self-auto transition-colors"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add / Invite Team Member</span>
        </button>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border-subtle bg-surface p-4 shadow-quiet">
          <div className="text-xs text-text-secondary">Active Team Members</div>
          <div className="text-2xl font-semibold text-text-primary tabular-nums mt-1">
            {operators.length}
          </div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface p-4 shadow-quiet">
          <div className="text-xs text-text-secondary">Total Assigned Roles</div>
          <div className="text-2xl font-semibold text-accent tabular-nums mt-1">
            {operators.reduce((acc, o) => acc + (o.assignedRoles?.length || 1), 0)}
          </div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface p-4 shadow-quiet">
          <div className="text-xs text-text-secondary">Pending Invitations</div>
          <div className="text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {invites.length}
          </div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface p-4 shadow-quiet">
          <div className="text-xs text-text-secondary">Managed SOP Articles</div>
          <div className="text-2xl font-semibold text-teal-600 dark:text-teal-400 tabular-nums mt-1">
            {operators.reduce((acc, o) => acc + o.assignedNodesCount, 0)}
          </div>
        </div>
      </div>

      {/* Active Team Directory & Role Manager */}
      <div className="rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-visible">
        <div className="px-6 py-4 border-b border-border-subtle bg-secondary/30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-text-primary">
              Active Workspace Members ({operators.length})
            </h2>
          </div>
          <span className="text-[11px] font-medium text-text-secondary">
            Click <strong className="text-text-primary">+ Assign Role</strong> to add roles or{' '}
            <strong className="text-text-primary">×</strong> on any role badge to remove it
          </span>
        </div>

        <div className="divide-y divide-border-subtle">
          {operators.map((op) => {
            const initials = op.name
              .split(' ')
              .map((n) => n[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();
            const memberRoles = op.assignedRoles || [
              op.role.charAt(0).toUpperCase() + op.role.slice(1),
            ];
            const isPickerOpen = rolePickerMemberId === op.id;

            return (
              <div
                key={op.id}
                className="p-5 sm:px-6 hover:bg-secondary/20 transition-colors space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Member Identity & Department */}
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-accent-soft border border-accent/25 text-accent font-semibold text-xs flex items-center justify-center shrink-0">
                      {initials}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-text-primary">
                          {op.name}
                        </span>
                        {op.id === currentOperator.id && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
                            You
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary text-text-secondary font-medium text-[11px]">
                          <Building2 className="w-3 h-3 text-text-muted" />
                          {op.department}
                        </span>
                      </div>
                      <div className="text-xs text-text-muted flex flex-wrap items-center gap-2">
                        <span>{op.email}</span>
                        <span>•</span>
                        <span className="tabular-nums">{op.assignedNodesCount} SOPs owned</span>
                        <span>•</span>
                        <span>{op.lastActiveEpoch}</span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Access Role Dropdown & Remove Member Action */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-text-secondary">Access Tier:</span>
                      <select
                        aria-label={`Primary Access Tier for ${op.name}`}
                        value={op.role}
                        onChange={(e) =>
                          handlePrimaryRoleUpdate(op.id, e.target.value as RoleTier)
                        }
                        className="rounded-lg bg-secondary/70 border border-border-subtle px-3 py-1.5 text-xs font-medium capitalize text-text-primary outline-none focus:border-accent cursor-pointer"
                      >
                        <option value="founder">Founder</option>
                        <option value="admin">Admin</option>
                        <option value="manager">Manager</option>
                        <option value="member">Member</option>
                        <option value="guest">Guest (Contractor)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setRolePickerMemberId(isPickerOpen ? null : op.id)
                      }
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        isPickerOpen
                          ? 'bg-accent border-accent text-white'
                          : 'bg-surface border-border-subtle text-text-primary hover:bg-secondary'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Assign Role</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRemoveMember(op.id, op.name)}
                      title={
                        operators.length <= 1
                          ? 'Cannot remove the sole workspace owner'
                          : `Remove ${op.name} from workspace`
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:border-rose-500/40 hover:bg-rose-500/10 text-xs font-medium text-text-secondary hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>

                {/* Assigned Functional Roles Row (with Remove '×' on each role) */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] font-medium text-text-muted flex items-center gap-1 mr-1">
                    <Shield className="w-3 h-3 text-accent" />
                    Assigned Roles:
                  </span>

                  {memberRoles.length === 0 ? (
                    <span className="text-xs text-text-muted italic">
                      No functional roles assigned
                    </span>
                  ) : (
                    memberRoles.map((roleBadge) => (
                      <span
                        key={roleBadge}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-accent-soft text-accent border border-accent/20"
                      >
                        <span>{roleBadge}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRoleTag(op.id, roleBadge)}
                          title={`Remove role "${roleBadge}"`}
                          className="w-4 h-4 rounded-full hover:bg-accent hover:text-white flex items-center justify-center transition-colors"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    ))
                  )}
                </div>

                {/* Inline Role Picker Drawer when "+ Assign Role" is active */}
                {isPickerOpen && (
                  <div className="p-4 rounded-xl border border-border-subtle bg-secondary/40 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-text-primary">
                        Assign Functional or Custom Roles to {op.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setRolePickerMemberId(null)}
                        className="text-text-muted hover:text-text-primary"
                      >
                        Done
                      </button>
                    </div>

                    {/* Preset Role Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {AVAILABLE_FUNCTIONAL_ROLES.map((presetRole) => {
                        const alreadyAssigned = memberRoles.some(
                          (r) => r.toLowerCase() === presetRole.toLowerCase()
                        );
                        return (
                          <button
                            key={presetRole}
                            type="button"
                            onClick={() =>
                              alreadyAssigned
                                ? handleRemoveRoleTag(op.id, presetRole)
                                : handleAssignRoleTag(op.id, presetRole)
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
                              alreadyAssigned
                                ? 'bg-accent border-accent text-white'
                                : 'bg-surface border-border-subtle text-text-secondary hover:text-text-primary hover:border-accent/50'
                            }`}
                          >
                            {alreadyAssigned ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Plus className="w-3 h-3" />
                            )}
                            <span>{presetRole}</span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Role Input */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (customRoleInput.trim()) {
                          handleAssignRoleTag(op.id, customRoleInput);
                        }
                      }}
                      className="flex items-center gap-2 max-w-md pt-1"
                    >
                      <input
                        type="text"
                        value={customRoleInput}
                        onChange={(e) => setCustomRoleInput(e.target.value)}
                        placeholder="Or type a custom role (e.g. AI Strategist, QA Lead)..."
                        className="flex-1 rounded-lg bg-surface border border-border-subtle px-3 py-1.5 text-xs text-text-primary outline-none focus:border-accent"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-accent hover:bg-accent-hover text-white font-medium"
                      >
                        Add Custom Role
                      </button>
                    </form>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pending Invitations Section (Only visible or clean empty state) */}
      <div className="rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-hidden">
        <div className="px-6 py-4 border-b border-border-subtle bg-secondary/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-semibold text-text-primary">
              Pending Invitations ({invites.length})
            </h2>
          </div>
          <span className="text-[11px] text-text-muted">
            Invitations can be activated immediately or revoked
          </span>
        </div>

        <div className="divide-y divide-border-subtle">
          {invites.length === 0 ? (
            <div className="p-6 text-xs text-text-muted text-center">
              No pending invitations. Click &ldquo;Add / Invite Team Member&rdquo; above to add collaborators.
            </div>
          ) : (
            invites.map((inv) => (
              <div
                key={inv.id}
                className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="font-semibold text-text-primary">{inv.email}</div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-text-secondary">
                    <span>Department: {inv.department}</span>
                    <span>•</span>
                    <span>Invited by {inv.invitedBy}</span>
                    <span>•</span>
                    <span className="font-mono text-text-muted">Token: {inv.token}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-700 dark:text-amber-400 capitalize">
                    Pending • {inv.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleActivateInvite(inv.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Activate Member</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border-subtle hover:border-rose-500/40 hover:bg-rose-500/10 text-text-secondary hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Revoke</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Add / Invite Team Member Modal */}
      {addModalOpen && (
        <div
          onClick={() => setAddModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-border-subtle bg-surface shadow-quiet-lg overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-border-subtle">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-text-primary">
                    Add or Invite Team Member
                  </h3>
                  <p className="text-[11px] text-text-secondary">
                    Add a member directly to your workspace or send an email invite
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddOrInviteSubmit} className="p-6 space-y-4 text-xs">
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-secondary border border-border-subtle">
                <button
                  type="button"
                  onClick={() => setAddMode('direct')}
                  className={`py-1.5 rounded-lg font-medium transition-colors ${
                    addMode === 'direct'
                      ? 'bg-surface text-text-primary shadow-quiet'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Add Directly to Team
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode('invite')}
                  className={`py-1.5 rounded-lg font-medium transition-colors ${
                    addMode === 'invite'
                      ? 'bg-surface text-text-primary shadow-quiet'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  Send Pending Invite
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    placeholder="e.g., Rahul Sharma"
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Work Email
                  </label>
                  <input
                    type="email"
                    required
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="rahul@agencybrain.ai"
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Primary Access Tier (RBAC)
                  </label>
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value as RoleTier)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  >
                    <option value="manager">Manager (Upload &amp; Edit SOPs)</option>
                    <option value="member">Member (Query &amp; Author SOPs)</option>
                    <option value="guest">Guest / Contractor (Read-Only)</option>
                    <option value="admin">Workspace Admin (Full Control)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Department
                  </label>
                  <input
                    type="text"
                    value={memberDept}
                    onChange={(e) => setMemberDept(e.target.value)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                  />
                </div>
              </div>

              {addMode === 'direct' && (
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Assign Functional Roles
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {AVAILABLE_FUNCTIONAL_ROLES.slice(1).map((roleOpt) => {
                      const active = selectedInitialRoles.includes(roleOpt);
                      return (
                        <button
                          key={roleOpt}
                          type="button"
                          onClick={() => toggleInitialRoleSelection(roleOpt)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                            active
                              ? 'bg-accent border-accent text-white'
                              : 'bg-secondary/50 border-border-subtle text-text-secondary hover:text-text-primary'
                          }`}
                        >
                          {active ? '✓ ' : '+ '}
                          {roleOpt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-border-subtle text-text-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet"
                >
                  {addMode === 'direct' ? 'Add Team Member' : 'Send Invitation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
