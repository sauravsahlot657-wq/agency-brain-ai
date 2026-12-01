'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  taxonomyListAtom,
  sopArticlesAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { RoleTier } from '@/types';
import {
  FolderTree,
  Plus,
  Edit3,
  Trash2,
  Check,
  FileText,
  Shield,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

export default function CategoriesTaxonomyPage() {
  const [categories, setCategories] = useAtom(taxonomyListAtom);
  const [articles] = useAtom(sopArticlesAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');

  // New Category Form
  const [newName, setNewName] = useState('');
  const [newGlyph, setNewGlyph] = useState('OPS_CLUSTER');
  const [newColor, setNewColor] = useState('#5B61D6');
  const [newWeight, setNewWeight] = useState('1.3');

  const handleStartEdit = (catId: string, currentName: string) => {
    setEditingCatId(catId);
    setEditLabel(currentName);
  };

  const handleSaveEdit = (catId: string) => {
    if (!editLabel.trim()) return;
    setCategories(
      categories.map((c) =>
        c.categoryId === catId ? { ...c, structuralName: editLabel.trim() } : c
      )
    );
    setEditingCatId(null);
    setToast({ type: 'success', message: `Renamed category to '${editLabel}'.` });
  };

  const handleDeleteCategory = (catId: string) => {
    const childSops = articles.filter((a) => a.categoryId === catId);
    if (childSops.length > 0) {
      setToast({
        type: 'error',
        message: `Cannot delete category while ${childSops.length} active SOP document(s) are assigned to it.`,
      });
      return;
    }
    setCategories(categories.filter((c) => c.categoryId !== catId));
    setToast({ type: 'info', message: 'Empty category removed.' });
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const created = {
      categoryId: `cat-${Date.now()}`,
      structuralName: newName.trim(),
      glyphIdentifier: newGlyph.toUpperCase(),
      childNodeVolume: 0,
      layoutThemeHex: newColor,
      gatekeeperRoles: ['admin', 'founder', 'manager', 'member'] as RoleTier[],
      parentId: null,
      importanceWeight: Number(newWeight) || 1.2,
    };
    setCategories([...categories, created]);
    setNewName('');
    setToast({
      type: 'success',
      message: `Created category '${created.structuralName}' (KCI Weight ${created.importanceWeight}).`,
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Knowledge Categories &amp; Taxonomy
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Organize departmental domains, configure Knowledge Coverage Index (KCI) weights, and manage access tiers
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-border-subtle text-xs font-medium text-text-primary self-start sm:self-auto">
          <FolderTree className="w-3.5 h-3.5 text-accent" />
          <span>{categories.length} Active Categories</span>
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Cols: Category Cards with Child Documents */}
        <div className="xl:col-span-8 space-y-4">
          {categories.map((cat) => {
            const childSops = articles.filter((a) => a.categoryId === cat.categoryId);
            const isEditing = editingCatId === cat.categoryId;

            return (
              <div
                key={cat.categoryId}
                className="rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-border-subtle bg-secondary/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cat.layoutThemeHex }}
                    />
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          autoFocus
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(cat.categoryId)}
                          className="rounded-lg bg-surface border border-accent px-2.5 py-1 text-xs text-text-primary outline-none"
                        />
                        <button
                          onClick={() => handleSaveEdit(cat.categoryId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2.5 min-w-0">
                        <h3 className="text-sm font-semibold text-text-primary truncate">
                          {cat.structuralName}
                        </h3>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface border border-border-subtle text-text-muted">
                          {cat.glyphIdentifier}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle text-text-secondary font-medium tabular-nums">
                      Weight Wᵢ = {cat.importanceWeight || 1.0}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-border-subtle text-text-secondary">
                      <Shield className="w-3 h-3 text-text-muted" />
                      <span>{cat.gatekeeperRoles.length} roles</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(cat.categoryId, cat.structuralName)}
                      title="Rename Category"
                      className="p-1.5 rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.categoryId)}
                      title="Delete Category"
                      className="p-1.5 rounded-lg text-text-secondary hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Child SOP List */}
                <div className="divide-y divide-border-subtle">
                  {childSops.length === 0 ? (
                    <div className="px-5 py-4 text-xs text-text-muted">
                      No documents assigned to this category yet.
                    </div>
                  ) : (
                    childSops.map((sop) => (
                      <Link
                        key={sop.id}
                        href={`/articles/${sop.id}`}
                        className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-secondary/40 transition-colors text-xs group"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-3.5 h-3.5 text-text-muted group-hover:text-accent shrink-0" />
                          <span className="font-mono text-[11px] text-text-muted shrink-0">
                            {sop.id.toUpperCase()}
                          </span>
                          <span className="font-medium text-text-primary group-hover:text-accent truncate">
                            {sop.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-[10px] text-text-muted">
                            v{sop.version}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium ${
                              sop.validationState === 'authoritative'
                                ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                                : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {sop.validationState === 'authoritative' ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {sop.validationState === 'authoritative' ? 'Verified' : 'Review'}
                          </span>
                          <ExternalLink className="w-3 h-3 text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 4 Cols: Create New Category Form */}
        <div className="xl:col-span-4">
          <div className="sticky top-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border-subtle">
              <span className="w-8 h-8 rounded-lg bg-accent-soft text-accent flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-text-primary">
                  Create New Category
                </h2>
                <p className="text-[11px] text-text-secondary">
                  Add a departmental folder to the knowledge hierarchy
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Category Name
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., AI Automation & Agents"
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Code Identifier
                </label>
                <input
                  type="text"
                  value={newGlyph}
                  onChange={(e) => setNewGlyph(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 font-mono text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="w-8 h-8 rounded border border-border-subtle cursor-pointer bg-transparent"
                    />
                    <input
                      type="text"
                      value={newColor}
                      onChange={(e) => setNewColor(e.target.value)}
                      className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-2.5 py-1.5 font-mono text-text-primary outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    KCI Weight (Wᵢ)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="3.0"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary tabular-nums outline-none focus:bg-surface focus:border-accent"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Create Category</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
