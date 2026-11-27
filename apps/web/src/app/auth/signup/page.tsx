'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useAtom } from 'jotai';
import {
  onboardingWizardAtom,
  activeOperatorAtom,
  taxonomyListAtom,
  systemToastAtom,
} from '@/store/workspace-atoms';

const PRESET_OPTIONS = [
  'Sales & Closing',
  'Client Onboarding',
  'Engineering & DevOps',
  'Operations & SOPs',
  'Finance & Margin Policy',
  'Client Management',
  'Human Resources',
];

export default function FounderOnboardingWizardPage() {
  const router = useRouter();
  const [wizard, setWizard] = useAtom(onboardingWizardAtom);
  const [, setOperator] = useAtom(activeOperatorAtom);
  const [taxonomies, setTaxonomies] = useAtom(taxonomyListAtom);
  const [, setToast] = useAtom(systemToastAtom);

  const togglePreset = (preset: string) => {
    const exists = wizard.taxonomyPresets.includes(preset);
    setWizard({
      ...wizard,
      taxonomyPresets: exists
        ? wizard.taxonomyPresets.filter((p) => p !== preset)
        : [...wizard.taxonomyPresets, preset],
    });
  };

  const handleCommitWorkspace = () => {
    setOperator({
      id: `usr-founder-${Date.now()}`,
      name: wizard.adminName || 'Alex Mercer',
      email: wizard.adminEmail || 'founder@agencybrain.ai',
      role: 'founder',
      department: 'Executive Ops',
      workspaceName: wizard.agencyName.toUpperCase().replace(/\s+/g, '_'),
      subdomain: wizard.subdomain || 'nexus-ops',
    });

    // Ensure selected taxonomy presets exist in the taxonomy tree
    const existingNames = new Set(taxonomies.map((t) => t.structuralName));
    const additions = wizard.taxonomyPresets
      .filter((p) => !existingNames.has(p))
      .map((p, i) => ({
        categoryId: `cat-init-${Date.now()}-${i}`,
        structuralName: p,
        glyphIdentifier: `NODE_0${i + 6}`,
        childNodeVolume: 0,
        layoutThemeHex: '#10b981',
        gatekeeperRoles: ['admin', 'founder', 'manager', 'member'] as any,
        parentId: null,
        importanceWeight: 1.2,
      }));

    if (additions.length > 0) {
      setTaxonomies([...taxonomies, ...additions]);
    }

    setToast({
      type: 'success',
      message: `Workspace '${wizard.subdomain}.agencybrain.ai' deployed with ${wizard.taxonomyPresets.length} taxonomy clusters.`,
    });
    router.push('/console');
  };

  const liveJsonManifest = {
    schema_version: '2026.1.0-NEO-BENTO',
    deployment_stage: `STEP_0${wizard.step}_OF_03`,
    administrative_identity: {
      operator_name: wizard.adminName,
      root_email: wizard.adminEmail,
      assigned_role: 'FOUNDER_ROOT',
      rls_enforcement: true,
    },
    agency_matrix: {
      organization_label: wizard.agencyName,
      workforce_capacity: wizard.teamSize,
      workspace_route: `https://${wizard.subdomain || 'agency'}.agencybrain.ai`,
    },
    rag_pipeline_manifest: {
      vector_store: wizard.vectorEngine,
      llm_backbone: wizard.llmBackbone,
      chunking_policy: { chunk_size_tokens: 600, chunk_overlap_tokens: 100 },
      zero_hallucination_guard: 'STRICT_REFUSAL_ON_ZERO_HITS',
      provisioned_taxonomies: wizard.taxonomyPresets,
    },
  };

  return (
    <div className="p-6 font-mono">
      <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400">
            // SECTION 3.B :: COMMAND-LINE FOUNDER ONBOARDING WIZARD
          </div>
          <h1 className="text-lg font-extrabold text-white">
            WORKSPACE INITIALIZATION &amp; ATOMIC MANIFEST COMPILER
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {[1, 2, 3].map((s) => (
            <button
              key={s}
              onClick={() => setWizard({ ...wizard, step: s as 1 | 2 | 3 })}
              className={`px-3 py-1 border font-bold ${
                wizard.step === s
                  ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
            >
              STEP_0{s}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Width Split Pane Layout: Left Live JSON Schema, Right Input Terminal Card */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT PANE: Live-Updating JSON Schema Configuration */}
        <div className="border border-slate-700 bg-slate-900 shadow-brutal flex flex-col">
          <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-950 text-xs">
            <span className="font-bold text-cyan-400">
              [LIVE_JSON_MANIFEST // JOTAI_ATOMIC_SLICE]
            </span>
            <span className="text-[10px] text-emerald-400">STATUS: UNCOMMITTED_BUFFER</span>
          </div>
          <pre className="p-4 text-xs text-emerald-300 bg-slate-950/90 overflow-x-auto flex-1 leading-relaxed">
            {JSON.stringify(liveJsonManifest, null, 2)}
          </pre>
        </div>

        {/* RIGHT PANE: Active Input Terminal Card */}
        <div className="border border-slate-700 bg-slate-900 p-6 shadow-brutal flex flex-col justify-between">
          {wizard.step === 1 && (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-indigo-400">STEP 01 // 03</span>
                <h2 className="text-base font-extrabold text-white">
                  ADMINISTRATIVE IDENTITY &amp; ROOT CLEARANCE
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  FOUNDER / EXECUTIVE FULL NAME
                </label>
                <input
                  type="text"
                  value={wizard.adminName}
                  onChange={(e) => setWizard({ ...wizard, adminName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  CORPORATE ROOT EMAIL
                </label>
                <input
                  type="email"
                  value={wizard.adminEmail}
                  onChange={(e) => setWizard({ ...wizard, adminEmail: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  MASTER PASSKEY SIGNATURE
                </label>
                <input
                  type="password"
                  value={wizard.securityClearanceKey}
                  onChange={(e) => setWizard({ ...wizard, securityClearanceKey: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {wizard.step === 2 && (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-indigo-400">STEP 02 // 03</span>
                <h2 className="text-base font-extrabold text-white">
                  OPERATIONAL ATTRIBUTES &amp; SUBDOMAIN ROUTING
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  AGENCY ORGANIZATION NAME
                </label>
                <input
                  type="text"
                  value={wizard.agencyName}
                  onChange={(e) => setWizard({ ...wizard, agencyName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  ACTIVE WORKFORCE HEADCOUNT TIER
                </label>
                <select
                  value={wizard.teamSize}
                  onChange={(e) => setWizard({ ...wizard, teamSize: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                >
                  <option value="01-10_OPERATORS">01–10 Operators (Boutique Agency)</option>
                  <option value="10-25_OPERATORS">10–25 Operators (Growth Agency)</option>
                  <option value="25-50_OPERATORS">25–50 Operators (Scale Operations)</option>
                  <option value="50+_ENTERPRISE">50+ Operators (Enterprise Matrix)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  WORKSPACE SUBDOMAIN STRING
                </label>
                <div className="flex items-center border border-slate-700 bg-slate-950">
                  <input
                    type="text"
                    value={wizard.subdomain}
                    onChange={(e) =>
                      setWizard({
                        ...wizard,
                        subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    className="flex-1 bg-transparent px-3 py-2 text-xs text-emerald-400 outline-none"
                  />
                  <span className="px-3 text-xs text-slate-500 border-l border-slate-800">
                    .agencybrain.ai
                  </span>
                </div>
              </div>
            </div>
          )}

          {wizard.step === 3 && (
            <div className="space-y-4">
              <div className="border-b border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-emerald-400">STEP 03 // 03</span>
                <h2 className="text-base font-extrabold text-white">
                  TAXONOMY PRESETS &amp; RAG VECTOR ENGINE
                </h2>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1.5">
                  INITIALIZE BASELINE TAXONOMY CLUSTERS:
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRESET_OPTIONS.map((preset) => {
                    const active = wizard.taxonomyPresets.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => togglePreset(preset)}
                        className={`p-2 text-left text-xs border transition-colors ${
                          active
                            ? 'bg-indigo-950 border-indigo-400 text-white font-bold'
                            : 'bg-slate-950 border-slate-800 text-slate-400'
                        }`}
                      >
                        [{active ? 'X' : ' '}] {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">
                    VECTOR DATABASE
                  </label>
                  <select
                    value={wizard.vectorEngine}
                    onChange={(e) =>
                      setWizard({ ...wizard, vectorEngine: e.target.value as any })
                    }
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="QDRANT_HNSW_DOCKER">Qdrant HNSW (4ms p50)</option>
                    <option value="SUPABASE_PGVECTOR">Supabase pgvector</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 mb-1">
                    LLM SYNTHESIS ENGINE
                  </label>
                  <select
                    value={wizard.llmBackbone}
                    onChange={(e) =>
                      setWizard({ ...wizard, llmBackbone: e.target.value as any })
                    }
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="CLAUDE_SONNET_4_6">Claude Haiku 4.5 / Sonnet 4.6</option>
                    <option value="GPT_4O">OpenAI GPT-4o</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="flex items-center justify-between pt-6 mt-6 border-t border-slate-800">
            <button
              type="button"
              disabled={wizard.step === 1}
              onClick={() =>
                setWizard({ ...wizard, step: Math.max(1, wizard.step - 1) as 1 | 2 | 3 })
              }
              className="px-4 py-2 border border-slate-700 bg-slate-950 text-xs text-slate-300 disabled:opacity-40"
            >
              &lt;- PREV_STEP
            </button>

            {wizard.step < 3 ? (
              <button
                type="button"
                onClick={() =>
                  setWizard({ ...wizard, step: Math.min(3, wizard.step + 1) as 1 | 2 | 3 })
                }
                className="px-5 py-2 bg-indigo-600 border border-indigo-400 text-xs font-bold text-white shadow-brutal hover:bg-indigo-500"
              >
                VALIDATE &amp; ADVANCE -&gt;
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCommitWorkspace}
                className="px-5 py-2 bg-emerald-600 border border-emerald-300 text-xs font-extrabold text-white shadow-brutal hover:bg-emerald-500"
              >
                COMMIT MANIFEST &amp; DEPLOY WORKSPACE -&gt;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
