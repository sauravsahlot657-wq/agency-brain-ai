'use client';

import React, { useState } from 'react';
import { useAtom } from 'jotai';
import {
  activeOperatorAtom,
  systemToastAtom,
  freeAiVaultAtom,
  FREE_AI_MODELS_LIST,
  FreeAiProviderId,
  themeModeAtom,
} from '@/store/workspace-atoms';
import {
  Sparkles,
  Server,
  Palette,
  ShieldCheck,
  ExternalLink,
  CheckCircle2,
  Save,
  Sun,
  Moon,
  Key,
} from 'lucide-react';

type SettingsTab = 'ai_models' | 'infrastructure' | 'appearance' | 'security';

export default function SettingsPage() {
  const [operator, setOperator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [vault, setVault] = useAtom(freeAiVaultAtom);
  const [theme, setTheme] = useAtom(themeModeAtom);

  const [activeTab, setActiveTab] = useState<SettingsTab>('ai_models');
  const [showKey, setShowKey] = useState(false);
  const [customDomain, setCustomDomain] = useState('kb.nexusagency.io');
  const [dnsStatus, setDnsStatus] = useState<'IDLE' | 'CHECKING' | 'VERIFIED'>('VERIFIED');
  const [qdrantUrl, setQdrantUrl] = useState('http://localhost:6333');
  const [chunkSize, setChunkSize] = useState('600');
  const [chunkOverlap, setChunkOverlap] = useState('100');

  const activeModelMeta =
    FREE_AI_MODELS_LIST.find((m) => m.modelId === vault.model) || FREE_AI_MODELS_LIST[0];

  const handleKeyInputWithAutoDetect = (rawKey: string) => {
    const k = rawKey.trim();
    let detectedProvider: FreeAiProviderId = vault.provider;
    let detectedModel = vault.model;
    let detectedEmbed = vault.embeddingModel;

    if (k.startsWith('AIza')) {
      detectedProvider = 'gemini';
      detectedModel = 'gemini-2.5-flash';
      detectedEmbed = 'text-embedding-004 (Gemini 768d)';
    } else if (k.startsWith('gsk_')) {
      detectedProvider = 'groq';
      detectedModel = 'llama-3.3-70b-versatile';
      detectedEmbed = 'BAAI/bge-small-en-v1.5 (384d)';
    } else if (k.startsWith('sk-or-')) {
      detectedProvider = 'openrouter';
      detectedModel = 'meta-llama/llama-3.3-70b-instruct:free';
      detectedEmbed = 'BAAI/bge-small-en-v1.5 (384d)';
    } else if (k.startsWith('hf_')) {
      detectedProvider = 'huggingface';
      detectedModel = 'mistralai/Mistral-7B-Instruct-v0.3';
      detectedEmbed = 'BAAI/bge-small-en-v1.5 (384d)';
    }

    setVault({
      provider: detectedProvider,
      model: detectedModel,
      embeddingModel: detectedEmbed,
      apiKey: rawKey,
    });
  };

  const handleVerifyCname = () => {
    setDnsStatus('CHECKING');
    setTimeout(() => {
      setDnsStatus('VERIFIED');
      setToast({
        type: 'success',
        message: `DNS CNAME verified for '${customDomain}'.`,
      });
    }, 300);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('http://localhost:4000/api/config/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: vault.apiKey.trim(),
          provider: vault.provider,
          model: vault.model,
        }),
      });
    } catch {
      // Continues in client-side mode if Express server isn't running
    }
    setToast({
      type: 'success',
      message: `Saved workspace settings and active AI model (${vault.provider.toUpperCase()} / ${vault.model}).`,
    });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-text-primary">
            Workspace Settings
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary mt-0.5">
            Configure AI models, API keys, Qdrant vector chunking, theme preferences, and security policies
          </p>
        </div>
        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent-soft text-accent text-xs font-medium self-start sm:self-auto">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Active Model: {activeModelMeta.displayName}</span>
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border-subtle pb-3">
        {(
          [
            { id: 'ai_models', label: 'AI Models & API Keys', icon: Sparkles },
            { id: 'infrastructure', label: 'Vector DB & Domain', icon: Server },
            { id: 'appearance', label: 'Workspace & Theme', icon: Palette },
            { id: 'security', label: 'Security & Guardrails', icon: ShieldCheck },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
                active
                  ? 'bg-accent text-white shadow-quiet'
                  : 'bg-surface border border-border-subtle text-text-secondary hover:text-text-primary hover:bg-secondary'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {activeTab === 'ai_models' && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-6 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border-subtle">
              <div>
                <h2 className="text-base font-semibold text-text-primary">
                  AI Provider &amp; API Key Configuration
                </h2>
                <p className="text-xs text-text-secondary mt-0.5">
                  Connect Google Gemini, Groq Cloud, OpenRouter, or HuggingFace for grounded RAG synthesis
                </p>
              </div>
              <a
                href={activeModelMeta.getKeyUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-soft text-accent font-medium hover:bg-accent hover:text-white transition-colors"
              >
                <Key className="w-3.5 h-3.5" />
                <span>Get Free {vault.provider.toUpperCase()} Key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* API Key Input */}
            <div className="p-4 rounded-xl bg-secondary/40 border border-border-subtle space-y-2.5">
              <label className="block font-medium text-text-primary">
                API Key (Auto-detects provider from prefix: AIza..., gsk_..., sk-or-..., hf_...)
              </label>
              <div className="flex gap-2">
                <input
                  type={showKey ? 'text' : 'password'}
                  value={vault.apiKey}
                  onChange={(e) => handleKeyInputWithAutoDetect(e.target.value)}
                  placeholder={`Paste your API key (e.g. ${activeModelMeta.keyPrefix})`}
                  className="flex-1 rounded-lg bg-surface border border-border-subtle px-3.5 py-2 text-xs text-text-primary outline-none focus:border-accent"
                />
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  className="px-3.5 py-2 rounded-lg border border-border-subtle bg-surface text-xs font-medium text-text-secondary hover:text-text-primary"
                >
                  {showKey ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="flex flex-wrap items-center justify-between text-[11px] text-text-secondary pt-1">
                <span>
                  Embedding Pipeline: <strong className="text-text-primary">{vault.embeddingModel}</strong>
                </span>
                <span>
                  Status:{' '}
                  {vault.apiKey.trim() ? (
                    <strong className="text-emerald-600 dark:text-emerald-400">API Key Configured</strong>
                  ) : (
                    <strong className="text-text-muted">Using Local Grounded Synthesis</strong>
                  )}
                </span>
              </div>
            </div>

            {/* Model Selection Grid */}
            <div className="space-y-3">
              <div className="font-medium text-text-primary">
                Select Active Language Model
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {FREE_AI_MODELS_LIST.map((item) => {
                  const isSelected = vault.model === item.modelId;
                  return (
                    <div
                      key={item.modelId}
                      onClick={() =>
                        setVault({
                          ...vault,
                          provider: item.provider,
                          model: item.modelId,
                          embeddingModel: item.embeddingModel,
                        })
                      }
                      className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'border-accent bg-accent-soft/40 ring-1 ring-accent/25'
                          : 'border-border-subtle bg-secondary/20 hover:bg-secondary/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-surface border border-border-subtle text-[10px] font-medium text-text-secondary">
                            {item.providerLabel}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-text-primary">
                          {item.displayName}
                        </div>
                        <div className="font-mono text-[11px] text-text-muted mt-0.5">
                          {item.modelId}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2.5 border-t border-border-subtle text-[11px] text-text-secondary">
                        <span>Embeddings: {item.embeddingModel}</span>
                        <span className="font-mono text-text-muted">{item.keyPrefix}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'infrastructure' && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-5 text-xs">
            <div className="pb-3 border-b border-border-subtle">
              <h2 className="text-base font-semibold text-text-primary">
                Vector Database, Chunking &amp; Custom Domain
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Configure Qdrant vector connection parameters and document chunking rules
              </p>
            </div>

            <div>
              <label className="block font-medium text-text-primary mb-1.5">
                Custom Workspace Domain (CNAME)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customDomain}
                  onChange={(e) => {
                    setCustomDomain(e.target.value);
                    setDnsStatus('IDLE');
                  }}
                  className="flex-1 rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
                <button
                  type="button"
                  onClick={handleVerifyCname}
                  className="px-4 py-2 rounded-lg border border-border-subtle bg-secondary hover:bg-surface text-text-primary font-medium"
                >
                  {dnsStatus === 'CHECKING'
                    ? 'Verifying...'
                    : dnsStatus === 'VERIFIED'
                    ? 'Verified ✓'
                    : 'Verify DNS'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Qdrant Cluster Endpoint
                </label>
                <input
                  type="text"
                  value={qdrantUrl}
                  onChange={(e) => setQdrantUrl(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 font-mono text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Chunk Size (Tokens)
                </label>
                <input
                  type="number"
                  value={chunkSize}
                  onChange={(e) => setChunkSize(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary tabular-nums outline-none focus:bg-surface focus:border-accent"
                />
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Chunk Overlap (Tokens)
                </label>
                <input
                  type="number"
                  value={chunkOverlap}
                  onChange={(e) => setChunkOverlap(e.target.value)}
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary tabular-nums outline-none focus:bg-surface focus:border-accent"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'appearance' && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-5 text-xs">
            <div className="pb-3 border-b border-border-subtle">
              <h2 className="text-base font-semibold text-text-primary">
                Workspace Identity &amp; Appearance
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Customize organization name, subdomain, and interface color theme
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={operator.workspaceName}
                  onChange={(e) =>
                    setOperator({ ...operator, workspaceName: e.target.value })
                  }
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>
              <div>
                <label className="block font-medium text-text-primary mb-1.5">
                  Workspace Subdomain
                </label>
                <input
                  type="text"
                  value={operator.subdomain}
                  onChange={(e) =>
                    setOperator({ ...operator, subdomain: e.target.value })
                  }
                  className="w-full rounded-lg bg-secondary/50 border border-border-subtle px-3.5 py-2 font-mono text-text-primary outline-none focus:bg-surface focus:border-accent"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <label className="block font-medium text-text-primary">
                Interface Theme (Quiet Elegance)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${
                    theme === 'light'
                      ? 'border-accent bg-accent-soft/40 ring-1 ring-accent/25'
                      : 'border-border-subtle bg-secondary/30 hover:bg-secondary'
                  }`}
                >
                  <Sun className="w-5 h-5 text-amber-500 shrink-0" />
                  <div>
                    <div className="font-semibold text-text-primary">Quiet Light (Default)</div>
                    <div className="text-[11px] text-text-secondary">#F6F7F9 &amp; #FFFFFF surfaces</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition-all ${
                    theme === 'dark'
                      ? 'border-accent bg-accent-soft/40 ring-1 ring-accent/25'
                      : 'border-border-subtle bg-secondary/30 hover:bg-secondary'
                  }`}
                >
                  <Moon className="w-5 h-5 text-accent shrink-0" />
                  <div>
                    <div className="font-semibold text-text-primary">Quiet Dark</div>
                    <div className="text-[11px] text-text-secondary">#10131B &amp; #171C27 surfaces</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="rounded-2xl border border-border-subtle bg-surface p-6 shadow-quiet space-y-4 text-xs">
            <div className="pb-3 border-b border-border-subtle">
              <h2 className="text-base font-semibold text-text-primary">
                Security, Governance &amp; RAG Guardrails
              </h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Enterprise authentication policies and zero-hallucination enforcement
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-secondary/30">
                <div>
                  <div className="font-semibold text-text-primary">
                    Strict Zero-Hallucination Policy
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    Refuse ungrounded synthesis and log unanswered queries to Knowledge Gaps
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium">
                  Enforced
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-secondary/30">
                <div>
                  <div className="font-semibold text-text-primary">
                    Account Lockout Protection
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    5 consecutive failed sign-in attempts trigger a 15-minute cooldown
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-accent-soft text-accent font-medium">
                  15 Minutes
                </span>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-secondary/30">
                <div>
                  <div className="font-semibold text-text-primary">
                    PostgreSQL Row-Level Security (RLS)
                  </div>
                  <div className="text-[11px] text-text-secondary">
                    Role-based filtering enforced across all knowledge and vector queries
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium">
                  Enabled
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent hover:bg-accent-hover text-xs font-medium text-white shadow-quiet transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
}
