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
import { BrainCircuit, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';

const PRESET_OPTIONS = [
  'Sales & Closing',
  'Client Onboarding',
  'Engineering & DevOps',
  'Operations & SOPs',
  'Finance & Margin Policy',
  'Client Management',
  'Human Resources',
];

export default function WorkspaceOnboardingPage() {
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
      name: wizard.adminName || 'Saurav Sahlot',
      email: wizard.adminEmail || 'founder@agencybrain.ai',
      role: 'founder',
      department: 'Executive Ops',
      workspaceName: wizard.agencyName || 'Nexus Digital Operations',
      subdomain: wizard.subdomain || 'nexus-ops',
    });

    const existingNames = new Set(taxonomies.map((t) => t.structuralName));
    const additions = wizard.taxonomyPresets
      .filter((p) => !existingNames.has(p))
      .map((p, i) => ({
        categoryId: `cat-init-${Date.now()}-${i}`,
        structuralName: p,
        glyphIdentifier: `NODE_0${i + 6}`,
        childNodeVolume: 0,
        layoutThemeHex: '#5B61D6',
        gatekeeperRoles: ['admin', 'founder', 'manager', 'member'] as any,
        parentId: null,
        importanceWeight: 1.2,
      }));

    if (additions.length > 0) {
      setTaxonomies([...taxonomies, ...additions]);
    }

    setToast({
      type: 'success',
      message: `Workspace '${wizard.subdomain}.agencybrain.ai' initialized with ${wizard.taxonomyPresets.length} categories.`,
    });
    router.push('/console');
  };

  const liveJsonManifest = {
    schema_version: '2026.2.0-QUIET-ELEGANCE',
    stage: `Step ${wizard.step} of 3`,
    founder_profile: {
      name: wizard.adminName,
      email: wizard.adminEmail,
      role: 'founder',
      rls_enabled: true,
    },
    workspace: {
      agency_name: wizard.agencyName,
      team_size: wizard.teamSize,
      domain: `https://${wizard.subdomain || 'agency'}.agencybrain.ai`,
    },
    intelligence_pipeline: {
      vector_store: wizard.vectorEngine,
      llm_backbone: wizard.llmBackbone,
      chunking: { size_tokens: 600, overlap_tokens: 100 },
      zero_hallucination_policy: true,
      categories: wizard.taxonomyPresets,
    },
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border-subtle">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent text-white flex items-center justify-center shadow-quiet">
            <BrainCircuit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-text-primary tracking-tight">
              Founder Workspace Setup
            </h1>
            <p className="text-xs text-text-secondary">
              Configure your agency organization, initial taxonomy categories, and RAG infrastructure
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-secondary border border-border-subtle text-xs">
          {[1, 2, 3].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setWizard({ ...wizard, step: s as 1 | 2 | 3 })}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                wizard.step === s
                  ? 'bg-accent text-white shadow-quiet'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Step {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Setup Step Card */}
        <div className="lg:col-span-7 rounded-2xl border border-border-subtle bg-surface p-6 sm:p-7 shadow-quiet flex flex-col justify-between space-y-6">
          {wizard.step === 1 && (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Step 1 of 3
                </span>
                <h2 className="text-base font-semibold text-text-primary mt-0.5">
                  Founder Profile &amp; Security Credentials
                </h2>
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={wizard.adminName}
                  onChange={(e) => setWizard({ ...wizard, adminName: e.target.value })}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Work Email
                </label>
                <input
                  type="email"
                  value={wizard.adminEmail}
                  onChange={(e) => setWizard({ ...wizard, adminEmail: e.target.value })}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Workspace Passkey
                </label>
                <input
                  type="password"
                  value={wizard.securityClearanceKey}
                  onChange={(e) => setWizard({ ...wizard, securityClearanceKey: e.target.value })}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>
            </div>
          )}

          {wizard.step === 2 && (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Step 2 of 3
                </span>
                <h2 className="text-base font-semibold text-text-primary mt-0.5">
                  Agency Identity &amp; Subdomain
                </h2>
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Agency Name
                </label>
                <input
                  type="text"
                  value={wizard.agencyName}
                  onChange={(e) => setWizard({ ...wizard, agencyName: e.target.value })}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Team Size
                </label>
                <select
                  value={wizard.teamSize}
                  onChange={(e) => setWizard({ ...wizard, teamSize: e.target.value })}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                >
                  <option value="01-10_OPERATORS">1–10 Members (Boutique Agency)</option>
                  <option value="10-25_OPERATORS">10–25 Members (Growth Agency)</option>
                  <option value="25-50_OPERATORS">25–50 Members (Scale Operations)</option>
                  <option value="50+_ENTERPRISE">50+ Members (Enterprise Practice)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Workspace Subdomain
                </label>
                <div className="flex items-center rounded-lg border border-border-subtle bg-secondary/50 focus-within:bg-surface focus-within:border-accent overflow-hidden">
                  <input
                    type="text"
                    value={wizard.subdomain}
                    onChange={(e) =>
                      setWizard({
                        ...wizard,
                        subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    className="flex-1 bg-transparent px-3.5 py-2 font-mono text-text-primary outline-none"
                  />
                  <span className="px-3.5 py-2 text-text-muted bg-secondary border-l border-border-subtle">
                    .agencybrain.ai
                  </span>
                </div>
              </div>
            </div>
          )}

          {wizard.step === 3 && (
            <div className="space-y-4 text-xs">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Step 3 of 3
                </span>
                <h2 className="text-base font-semibold text-text-primary mt-0.5">
                  Knowledge Categories &amp; AI Pipeline
                </h2>
              </div>

              <div>
                <label className="block font-medium text-text-primary mb-2">
                  Select Initial Knowledge Categories
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PRESET_OPTIONS.map((preset) => {
                    const active = wizard.taxonomyPresets.includes(preset);
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => togglePreset(preset)}
                        className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'border-accent bg-accent-soft/50 text-text-primary font-medium'
                            : 'border-border-subtle bg-secondary/30 text-text-secondary hover:bg-secondary'
                        }`}
                      >
                        <span>{preset}</span>
                        {active && <CheckCircle2 className="w-4 h-4 text-accent shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Vector Database
                  </label>
                  <select
                    value={wizard.vectorEngine}
                    onChange={(e) =>
                      setWizard({ ...wizard, vectorEngine: e.target.value as any })
                    }
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none"
                  >
                    <option value="QDRANT_HNSW_DOCKER">Qdrant HNSW (4ms p50)</option>
                    <option value="SUPABASE_PGVECTOR">Supabase pgvector</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-text-primary mb-1.5">
                    Default AI Synthesis Engine
                  </label>
                  <select
                    value={wizard.llmBackbone}
                    onChange={(e) =>
                      setWizard({ ...wizard, llmBackbone: e.target.value as any })
                    }
                    className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3 py-2 text-text-primary outline-none"
                  >
                    <option value="CLAUDE_SONNET_4_6">Gemini 2.5 Flash / Claude 4.6</option>
                    <option value="GPT_4O">Llama 3.3 70B / GPT-4o</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-between pt-5 border-t border-border-subtle text-xs">
            <button
              type="button"
              disabled={wizard.step === 1}
              onClick={() =>
                setWizard({ ...wizard, step: Math.max(1, wizard.step - 1) as 1 | 2 | 3 })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border-subtle bg-surface hover:bg-secondary text-text-secondary disabled:opacity-40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {wizard.step < 3 ? (
              <button
                type="button"
                onClick={() =>
                  setWizard({ ...wizard, step: Math.min(3, wizard.step + 1) as 1 | 2 | 3 })
                }
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleCommitWorkspace}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover font-medium text-white shadow-quiet"
              >
                <span>Launch Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right 5 Cols: Live Configuration Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-border-subtle bg-surface shadow-quiet overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-border-subtle bg-secondary/40 flex items-center justify-between text-xs">
            <span className="font-semibold text-text-primary">Workspace Configuration Preview</span>
            <span className="font-mono text-[10px] text-accent">Live JSON</span>
          </div>
          <pre className="p-5 text-xs font-mono text-text-secondary bg-secondary/20 overflow-x-auto flex-1 leading-relaxed">
            {JSON.stringify(liveJsonManifest, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}
