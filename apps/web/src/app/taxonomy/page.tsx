'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import {
  taxonomyListAtom,
  sopArticlesAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';
import { RoleTier } from '@/types';

export default function TaxonomySchemaCanvasPage() {
  const [categories, setCategories] = useAtom(taxonomyListAtom);
  const [articles] = useAtom(sopArticlesAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');

  // New Taxonomy Node Modal
  const [newName, setNewName] = useState('');
  const [newGlyph, setNewGlyph] = useState('OPS_CLUSTER');
  const [newColor, setNewColor] = useState('#10b981');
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
    setToast({ type: 'success', message: `Updated taxonomy node label to '${editLabel}'.` });
  };

  const handleDeleteCategory = (catId: string) => {
    const childSops = articles.filter((a) => a.categoryId === catId);
    if (childSops.length > 0) {
      setToast({
        type: 'error',
        message: `DELETION_BLOCKED :: ${childSops.length} active SOP node(s) reside inside this taxonomy branch.`,
      });
      return;
    }
    setCategories(categories.filter((c) => c.categoryId !== catId));
    setToast({ type: 'info', message: 'Empty taxonomy node removed from schema.' });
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
      message: `Instantiated taxonomy branch '${created.structuralName}' (Weight W_i=${created.importanceWeight}).`,
    });
  };

  return (
    <div className="p-6 space-y-6 font-mono">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
            // SECTION 3.E :: TAXONOMY SCHEMA CANVAS &amp; KCI WEIGHTS
          </div>
          <h1 className="text-xl font-extrabold text-white">
            HIGH-DENSITY NODE NETWORK &amp; CATEGORY HIERARCHY
          </h1>
        </div>
        <span className="px-2.5 py-1 text-xs border border-slate-700 bg-slate-900 text-slate-300">
          ACTIVE BRANCHES: {categories.length}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Cols: High-Density Node Network Tree with Rigid Pixel Indents */}
        <div className="xl:col-span-8 space-y-3">
          {categories.map((cat, idx) => {
            const childSops = articles.filter((a) => a.categoryId === cat.categoryId);
            const isEditing = editingCatId === cat.categoryId;

            return (
              <div
                key={cat.categoryId}
                className="border border-slate-800 bg-slate-900/90 shadow-brutal"
              >
                {/* Parent Category Cell */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 border-b border-slate-800 bg-slate-950">
                  <div className="flex items-center gap-3">
                    <span
                      className="px-2 py-0.5 text-[10px] font-extrabold border"
                      style={{ borderColor: cat.layoutThemeHex, color: cat.layoutThemeHex }}
                    >
                      0{idx + 1}//{cat.glyphIdentifier}
                    </span>

                    {isEditing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          autoFocus
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(cat.categoryId)}
                          className="bg-slate-900 border border-indigo-500 px-2 py-1 text-xs text-white outline-none"
                        />
                        <button
                          onClick={() => handleSaveEdit(cat.categoryId)}
                          className="px-2 py-1 text-[10px] bg-emerald-600 text-white font-bold"
                        >
                          [SAVE]
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm font-extrabold text-white">
                        {cat.structuralName}
                      </span>
                    )}

                    <span className="px-1.5 py-0.5 text-[10px] bg-slate-900 border border-slate-800 text-slate-400">
                      KCI Weight W_i = {cat.importanceWeight || 1.0}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="px-1.5 py-0.5 border border-slate-800 text-slate-400">
                      ROLES: [{cat.gatekeeperRoles.join(', ').toUpperCase()}]
                    </span>
                    <button
                      onClick={() => handleStartEdit(cat.categoryId, cat.structuralName)}
                      className="px-2 py-1 border border-slate-700 bg-slate-900 text-indigo-300 hover:border-indigo-500"
                    >
                      [EDIT]
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.categoryId)}
                      className="px-2 py-1 border border-slate-700 bg-slate-900 text-rose-400 hover:border-rose-500"
                    >
                      [DEL]
                    </button>
                  </div>
                </div>

                {/* Indented Child SOP Nodes with Clean Line Connectors */}
                <div className="p-3 pl-6 space-y-1.5 bg-slate-950/50">
                  {childSops.length === 0 ? (
                    <div className="text-[11px] text-slate-500">
                      └── [EMPTY_BRANCH] No SOP nodes linked. Can be safely pruned.
                    </div>
                  ) : (
                    childSops.map((sop, sIdx) => (
                      <div
                        key={sop.id}
                        className="flex items-center justify-between text-xs py-1 px-2 border border-transparent hover:border-slate-800 hover:bg-slate-900"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="text-slate-600 font-bold">
                            {sIdx === childSops.length - 1 ? '└──' : '├──'}
                          </span>
                          <span className="text-indigo-400 font-bold">
                            [{sop.id.toUpperCase()}]
                          </span>
                          <span className="text-slate-200 truncate">{sop.title}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 text-[10px]">
                          <span className="text-slate-500">v{sop.version}</span>
                          <span
                            className={`px-1.5 py-0.2 border uppercase ${
                              sop.validationState === 'authoritative'
                                ? 'border-emerald-700 text-emerald-400'
                                : 'border-rose-700 text-rose-400'
                            }`}
                          >
                            {sop.validationState}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right 4 Cols: Provision New Taxonomy Branch Card */}
        <div className="xl:col-span-4">
          <div className="border border-slate-700 bg-slate-900 p-5 shadow-brutal space-y-4">
            <div className="border-b border-slate-800 pb-2">
              <div className="text-[10px] font-bold text-emerald-400">
                // SCHEMA COMPILER
              </div>
              <h2 className="text-sm font-extrabold text-white">
                PROVISION NEW TAXONOMY BRANCH
              </h2>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">
                  STRUCTURAL CATEGORY NAME
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., AI Automation & Agents"
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-300 mb-1">
                  GLYPH IDENTIFIER TOKEN
                </label>
                <input
                  type="text"
                  value={newGlyph}
                  onChange={(e) => setNewGlyph(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-300 mb-1">
                    ACCENT HEX
                  </label>
                  <input
                    type="text"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-300 mb-1">
                    KCI WEIGHT (W_i)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-white outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 border border-indigo-400 font-bold text-white shadow-brutal hover:bg-indigo-500"
              >
                [+ APPEND TAXONOMY NODE]
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
