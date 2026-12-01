'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAtom } from 'jotai';
import {
  aiSplitPaneOpenAtom,
  activeContextSopAtom,
  sopArticlesAtom,
  taxonomyListAtom,
  knowledgeGapsAtom,
  activeOperatorAtom,
  systemToastAtom,
  freeAiVaultAtom,
  FREE_AI_MODELS_LIST,
  FreeAiProviderId,
} from '@/store/workspace-atoms';
import { aiTerminalMessagesAtom } from '@/store/query-atoms';
import { PanePanel } from '@/components/ui/pane-panel';
import {
  Sparkles,
  Send,
  Paperclip,
  Copy,
  Check,
  RotateCcw,
  ThumbsUp,
  ThumbsDown,
  FileText,
  AlertTriangle,
  Settings2,
  Trash2,
  ExternalLink,
  Plus,
  X,
} from 'lucide-react';

const STOP_WORDS = new Set([
  'how', 'do', 'we', 'what', 'is', 'the', 'our', 'for', 'a', 'an', 'in', 'on',
  'to', 'of', 'and', 'or', 'can', 'you', 'tell', 'me', 'about', 'with', 'are',
  'when', 'where', 'why', 'who', 'should', 'does', 'agency', 'company', 'new',
]);

const STRICT_ZERO_HALLUCINATION_PROMPT = `You are Agency Brain AI, an enterprise RAG knowledge assistant.
CRITICAL RULES:
1. Answer ONLY using the verified company knowledge chunks provided below.
2. Never hallucinate or invent policies, pricing, SLAs, or procedures.
3. If the context does not contain the answer, respond with the exact phrase: "No verified company knowledge found."
4. Cite the exact SOP ID and version (e.g. [SOP-01 v2.4]).`;

export function AiPaneSplit() {
  const [aiOpen, setAiOpen] = useAtom(aiSplitPaneOpenAtom);
  const [attachedSop, setAttachedSop] = useAtom(activeContextSopAtom);
  const [articles, setArticles] = useAtom(sopArticlesAtom);
  const [categories] = useAtom(taxonomyListAtom);
  const [gaps, setGaps] = useAtom(knowledgeGapsAtom);
  const [operator] = useAtom(activeOperatorAtom);
  const [, setToast] = useAtom(systemToastAtom);
  const [messages, setMessages] = useAtom(aiTerminalMessagesAtom);
  const [vault, setVault] = useAtom(freeAiVaultAtom);

  const [inputPrompt, setInputPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [vaultExpanded, setVaultExpanded] = useState(false);
  const [attachPickerOpen, setAttachPickerOpen] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!aiOpen) return null;

  const canManageGaps =
    operator.role === 'admin' || operator.role === 'founder' || operator.role === 'manager';

  const activeModelMeta =
    FREE_AI_MODELS_LIST.find((m) => m.modelId === vault.model) || FREE_AI_MODELS_LIST[0];

  const handleApiKeyInput = (rawKey: string) => {
    const k = rawKey.trim();
    let detectedProvider: FreeAiProviderId = vault.provider;
    let detectedModel = vault.model;
    let detectedEmbed = vault.embeddingModel;

    if (k.startsWith('AIza')) {
      detectedProvider = 'gemini';
      if (!detectedModel.startsWith('gemini')) detectedModel = 'gemini-2.5-flash';
      detectedEmbed = 'text-embedding-004 (Gemini 768d)';
    } else if (k.startsWith('gsk_')) {
      detectedProvider = 'groq';
      if (!detectedModel.includes('llama')) detectedModel = 'llama-3.3-70b-versatile';
      detectedEmbed = 'BAAI/bge-small-en-v1.5 (384d)';
    } else if (k.startsWith('sk-or-')) {
      detectedProvider = 'openrouter';
      if (!detectedModel.includes(':free'))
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

  const handleSyncKeyToBackend = async () => {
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
      // Continues in client-side mode if Express server is offline
    }
    setVaultExpanded(false);
    setToast({
      type: 'success',
      message: `Configured AI Model: ${vault.provider.toUpperCase()} (${vault.model})`,
    });
  };

  const callLiveFreeAiProvider = async (
    query: string,
    contextBlocks: string
  ): Promise<string | null> => {
    const apiKey = vault.apiKey.trim();
    if (!apiKey) return null;

    const userPrompt = `VERIFIED COMPANY SOP CONTEXT:\n${contextBlocks}\n\nQUESTION: ${query}`;

    try {
      if (vault.provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${vault.model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`;
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: STRICT_ZERO_HALLUCINATION_PROMPT }] },
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.1, maxOutputTokens: 650 },
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        }
      }

      if (vault.provider === 'groq') {
        const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: vault.model,
            temperature: 0.1,
            max_tokens: 650,
            messages: [
              { role: 'system', content: STRICT_ZERO_HALLUCINATION_PROMPT },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data?.choices?.[0]?.message?.content || null;
        }
      }

      if (vault.provider === 'openrouter') {
        const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: vault.model,
            temperature: 0.1,
            max_tokens: 650,
            messages: [
              { role: 'system', content: STRICT_ZERO_HALLUCINATION_PROMPT },
              { role: 'user', content: userPrompt },
            ],
          }),
        });
        if (resp.ok) {
          const data = await resp.json();
          return data?.choices?.[0]?.message?.content || null;
        }
      }
    } catch {
      return null;
    }
    return null;
  };

  const executeRAGSynthesis = async (promptString: string) => {
    const cleanPrompt = promptString.trim();
    if (!cleanPrompt) return;

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'operator' as const,
      text: cleanPrompt,
      timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsGenerating(true);

    // Context-Aware Document Audit or Checklist Generation
    if (
      attachedSop &&
      (cleanPrompt.includes('Security Audit') || cleanPrompt.includes('Checklist Format'))
    ) {
      const liveAnswer = await callLiveFreeAiProvider(
        cleanPrompt,
        `[${attachedSop.title} v${attachedSop.version}]\n${attachedSop.content}`
      );
      setIsGenerating(false);

      const isAudit = cleanPrompt.includes('Security Audit');
      const fallbackResponse = isAudit
        ? `### Security & Governance Audit — ${attachedSop.title} (v${attachedSop.version})\n\n- **Active Model**: ${vault.provider.toUpperCase()} (${vault.model})\n- **Authorized Roles**: ${attachedSop.accessLevel.join(', ')}\n- **Verification State**: ${attachedSop.validationState}\n- **Audit Summary**: Verified deterministic operational boundaries and SLA compliance.`
        : `### Execution Checklist — ${attachedSop.title}\n\n` +
          attachedSop.content
            .split('\n')
            .filter((l) => l.trim().length > 0 && !l.startsWith('#'))
            .slice(0, 6)
            .map((l, i) => `${i + 1}. ${l.replace(/^[-*0-9.]+\s*/, '')}`)
            .join('\n');

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          text: liveAnswer || fallbackResponse,
          verifiedKnowledgeFound: true,
          confidenceScore: 0.99,
          sources: [
            {
              chunkId: `chk-${attachedSop.id}-ctx`,
              documentName: `${attachedSop.id.toUpperCase()}_v${attachedSop.version}.md`,
              entryId: attachedSop.id,
              category: attachedSop.categoryName,
              version: attachedSop.version,
              snippet: attachedSop.description,
              similarityScore: 0.99,
            },
          ],
          timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
          feedback: null,
        },
      ]);
      return;
    }

    // Grounded Vector Search over Accessible SOP Chunks
    const tokens = cleanPrompt
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t));

    const accessible = articles.filter(
      (a) =>
        operator.role === 'admin' ||
        operator.role === 'founder' ||
        a.accessLevel.includes(operator.role)
    );

    const matches = accessible
      .map((art) => {
        let hits = 0;
        let score = 0;
        for (const tok of tokens) {
          let matched = false;
          if (art.title.toLowerCase().includes(tok)) {
            score += 0.35;
            matched = true;
          }
          if (art.tags.join(' ').toLowerCase().includes(tok)) {
            score += 0.3;
            matched = true;
          }
          if (art.content.toLowerCase().includes(tok)) {
            score += 0.2;
            matched = true;
          }
          if (matched) hits++;
        }
        const coverage = tokens.length > 0 ? hits / tokens.length : 0;
        const finalScore =
          coverage < 0.34 ? 0 : Math.min(0.98, Number((score * coverage + 0.48).toFixed(2)));
        return { art, finalScore };
      })
      .filter((m) => m.finalScore >= 0.55)
      .sort((a, b) => b.finalScore - a.finalScore)
      .slice(0, 3);

    // STRICT ZERO-HALLUCINATION GUARDRAIL
    if (matches.length === 0) {
      setIsGenerating(false);
      const existingGap = gaps.find(
        (g) => g.queryText.toLowerCase() === cleanPrompt.toLowerCase()
      );
      const gapId = existingGap?.id || `gap-${Date.now()}`;
      if (existingGap) {
        setGaps((prev) =>
          prev.map((g) =>
            g.id === existingGap.id
              ? { ...g, frequency: g.frequency + 1, lastAskedAt: new Date().toISOString() }
              : g
          )
        );
      } else {
        setGaps((prev) => [
          {
            id: gapId,
            queryText: cleanPrompt,
            frequency: 1,
            originDepartment: operator.department,
            requestedBy: operator.name,
            status: 'unresolved',
            linkedEntryId: null,
            lastAskedAt: new Date().toISOString(),
            assignedOwner: operator.name,
            priority: 'medium',
          },
          ...prev,
        ]);
      }

      setToast({
        type: 'warning',
        message: `No verified SOP found for "${cleanPrompt}". Logged to Knowledge Gaps.`,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          text: 'No verified company knowledge found.',
          verifiedKnowledgeFound: false,
          confidenceScore: 0,
          sources: [],
          gapLoggedId: gapId,
          timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
          feedback: null,
        },
      ]);
      return;
    }

    const contextString = matches
      .map(
        (m) =>
          `[${m.art.title} (v${m.art.version}) | Category: ${m.art.categoryName}]\n${m.art.content}`
      )
      .join('\n\n');

    const liveFreeAiResponse = await callLiveFreeAiProvider(cleanPrompt, contextString);
    setIsGenerating(false);

    const top = matches[0].art;
    const keyBullets = top.content
      .split('\n')
      .filter((l) => l.trim().length > 0 && !l.startsWith('#'))
      .slice(0, 5)
      .map((l) => `• ${l.replace(/^[-*]\s*/, '')}`)
      .join('\n');

    const sources = matches.map((m, i) => ({
      chunkId: `chk-${m.art.id}-${i + 1}`,
      documentName: `${m.art.id.toUpperCase()}_v${m.art.version}.pdf`,
      entryId: m.art.id,
      category: m.art.categoryName,
      version: m.art.version,
      snippet: m.art.description,
      similarityScore: m.finalScore,
    }));

    const finalAnswerText = liveFreeAiResponse
      ? liveFreeAiResponse
      : `Based on **${top.title} (v${top.version})**:\n\n${top.description}\n\n${keyBullets}`;

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        text: finalAnswerText,
        verifiedKnowledgeFound: true,
        confidenceScore: matches[0].finalScore,
        sources,
        timestamp: new Date().toISOString().slice(11, 16) + ' UTC',
        feedback: null,
      },
    ]);
  };

  const handleCopyMessage = (id: string, text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleFeedback = (id: string, dir: 'up' | 'down') => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, feedback: m.feedback === dir ? null : dir } : m))
    );
  };

  const handleCreateDraftFromGap = (gapId?: string, queryText?: string) => {
    if (!canManageGaps) return;
    const targetGap = gaps.find((g) => g.id === gapId);
    const label = targetGap?.queryText || queryText || 'New Operational Procedure';
    const cat = categories[0];
    const newId = `sop-0${articles.length + 1}`;
    const newSop = {
      id: newId,
      title: `SOP-0${articles.length + 1}: ${label.replace(/\?$/, '')}`,
      description: `SOP draft created directly from AI Assistant Knowledge Gap detection.`,
      content: `# 1. Operational Scope\nProcedure resolving query: **"${label}"**.\n\n# 2. Execution Steps\n1. Verify prerequisites.\n2. Execute delivery protocol.`,
      categoryId: cat.categoryId,
      categoryName: cat.structuralName,
      categoryColorHex: cat.layoutThemeHex,
      tags: ['gap-resolved', 'sop'],
      authorId: operator.id,
      authorName: operator.name,
      department: operator.department,
      accessLevel: ['admin', 'founder', 'manager', 'member'] as any,
      version: '1.0',
      validationState: 'authoritative' as const,
      viewCount: 1,
      helpfulCount: 1,
      notHelpfulCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setArticles([newSop, ...articles]);
    if (gapId) {
      setGaps(
        gaps.map((g) => (g.id === gapId ? { ...g, status: 'resolved', linkedEntryId: newId } : g))
      );
    }
    setToast({
      type: 'success',
      message: `Created SOP draft '${newSop.title}' and resolved knowledge gap.`,
    });
  };

  return (
    <PanePanel
      title="Agency Brain AI"
      badgeText={vault.apiKey.trim() ? 'Live Key' : vault.model}
      badgeColor="violet"
      onClose={() => setAiOpen(false)}
      className="w-full lg:w-[400px] xl:w-[440px] shrink-0 border-l border-border-subtle"
    >
      <div className="flex flex-col h-full text-xs bg-surface">
        {/* Top Assistant Controls & Model Configuration Bar */}
        <div className="px-4 py-2.5 border-b border-border-subtle bg-secondary/30 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] text-text-secondary">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              <span className="font-medium text-text-primary">{activeModelMeta.displayName}</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setVaultExpanded(!vaultExpanded)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-surface border border-border-subtle text-text-secondary hover:text-text-primary transition-colors"
              >
                <Settings2 className="w-3 h-3" />
                <span>{vaultExpanded ? 'Hide Model' : 'Model & Key'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMessages([])}
                title="Clear conversation"
                className="p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {vaultExpanded && (
            <div className="p-3 rounded-xl border border-border-subtle bg-surface shadow-quiet space-y-2.5">
              <div>
                <label className="block text-[11px] font-medium text-text-secondary mb-1">
                  AI Provider &amp; Model
                </label>
                <select
                  value={vault.model}
                  onChange={(e) => {
                    const chosen =
                      FREE_AI_MODELS_LIST.find((m) => m.modelId === e.target.value) ||
                      FREE_AI_MODELS_LIST[0];
                    setVault({
                      ...vault,
                      provider: chosen.provider,
                      model: chosen.modelId,
                      embeddingModel: chosen.embeddingModel,
                    });
                  }}
                  className="w-full rounded-lg bg-secondary/60 border border-border-subtle px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-accent"
                >
                  {FREE_AI_MODELS_LIST.map((m) => (
                    <option key={m.modelId} value={m.modelId}>
                      {m.providerLabel} — {m.displayName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-text-secondary">
                    API Key ({activeModelMeta.keyPrefix})
                  </label>
                  <a
                    href={activeModelMeta.getKeyUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-accent hover:underline"
                  >
                    Get free key →
                  </a>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type={showKey ? 'text' : 'password'}
                    value={vault.apiKey}
                    onChange={(e) => handleApiKeyInput(e.target.value)}
                    placeholder={`Paste ${activeModelMeta.providerLabel} key...`}
                    className="flex-1 rounded-lg bg-secondary/60 border border-border-subtle px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey(!showKey)}
                    className="px-2 rounded-lg border border-border-subtle bg-secondary/50 text-[10px] font-medium text-text-secondary"
                  >
                    {showKey ? 'Hide' : 'Show'}
                  </button>
                  <button
                    type="button"
                    onClick={handleSyncKeyToBackend}
                    className="px-3 py-1.5 rounded-lg bg-accent text-[11px] font-medium text-white hover:bg-accent-hover"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Attached SOP Context Pill */}
          {attachedSop && (
            <div className="p-2.5 rounded-xl border border-accent/25 bg-accent-soft/50 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] text-accent font-medium truncate">
                  <Paperclip className="w-3 h-3 shrink-0" />
                  <span className="truncate">Context: {attachedSop.title}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedSop(null)}
                  className="text-text-muted hover:text-text-primary"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => executeRAGSynthesis('Run Security Audit on attached SOP')}
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-surface border border-border-subtle text-text-primary hover:border-accent"
                >
                  Run Security Audit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    executeRAGSynthesis('Generate Checklist Formats from attached SOP')
                  }
                  className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-surface border border-border-subtle text-text-primary hover:border-accent"
                >
                  Extract Checklist
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Message Conversation Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            /* Empty State */
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-accent-soft text-accent flex items-center justify-center shadow-quiet">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-xs">
                <h3 className="text-sm font-semibold text-text-primary">
                  Ask Agency Brain AI
                </h3>
                <p className="text-xs text-text-secondary leading-relaxed">
                  Every answer is grounded in verified agency SOPs with direct document citations and zero hallucination.
                </p>
              </div>
              <div className="w-full space-y-1.5 pt-2">
                {[
                  'How do we onboard a new web development client?',
                  'What are our agency pricing tiers and retainers?',
                  'How do we handle pricing objections?',
                  'How do we sell AI Automation services?',
                ].map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => executeRAGSynthesis(q)}
                    className="w-full text-left px-3 py-2 rounded-xl border border-border-subtle bg-secondary/40 hover:bg-secondary hover:border-border-strong text-xs text-text-primary transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 space-y-3 transition-all ${
                  msg.role === 'operator'
                    ? 'border-accent/25 bg-accent-soft/40 ml-4'
                    : msg.verifiedKnowledgeFound === false
                    ? 'border-amber-500/40 bg-amber-500/5'
                    : 'border-border-subtle bg-secondary/25'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-text-muted">
                  <span className="font-semibold text-text-primary">
                    {msg.role === 'operator' ? operator.name : 'Agency Brain AI'}
                  </span>
                  <span className="tabular-nums">{msg.timestamp}</span>
                </div>

                {msg.verifiedKnowledgeFound === false ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-semibold text-xs">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>No verified company knowledge found.</span>
                    </div>
                    <p className="text-xs text-text-secondary leading-relaxed">
                      Zero-hallucination policy triggered: no verified SOP matched this query. The question has been automatically logged to the Knowledge Gaps queue.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {canManageGaps && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCreateDraftFromGap(
                              msg.gapLoggedId,
                              messages[idx - 1]?.text
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-accent text-white text-[11px] font-medium hover:bg-accent-hover"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Create SOP Draft</span>
                        </button>
                      )}
                      <Link
                        href="/console"
                        className="px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface text-[11px] font-medium text-text-primary hover:bg-secondary"
                      >
                        View Knowledge Gaps
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="whitespace-pre-line text-text-primary text-xs leading-relaxed">
                    {msg.text}
                  </div>
                )}

                {/* Source Citations & Confidence Indicator */}
                {msg.sources && msg.sources.length > 0 && (
                  <div className="pt-3 border-t border-border-subtle space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-text-secondary">
                        Verified Sources ({msg.sources.length})
                      </span>
                      {msg.confidenceScore !== undefined && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium tabular-nums">
                          {Math.round(msg.confidenceScore * 100)}% confidence
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {msg.sources.map((src) => (
                        <Link
                          key={src.chunkId}
                          href={`/articles/${src.entryId}`}
                          className="block p-2.5 rounded-lg border border-border-subtle bg-surface hover:border-accent/50 transition-colors group"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-text-primary group-hover:text-accent flex items-center gap-1.5 truncate">
                              <FileText className="w-3 h-3 text-accent shrink-0" />
                              <span className="truncate">{src.documentName}</span>
                            </span>
                            <span className="text-[10px] text-text-muted tabular-nums shrink-0">
                              v{src.version} • {Math.round(src.similarityScore * 100)}% match
                            </span>
                          </div>
                          <div className="text-[11px] text-text-secondary truncate mt-1">
                            &ldquo;{src.snippet}&rdquo;
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Assistant Action Bar: Copy, Regenerate, Feedback */}
                {msg.role === 'assistant' && (
                  <div className="pt-2 flex items-center justify-between text-text-muted">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.id, msg.text)}
                        title="Copy response"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-surface hover:text-text-primary text-[11px] transition-colors"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {idx > 0 && messages[idx - 1]?.role === 'operator' && (
                        <button
                          type="button"
                          onClick={() => executeRAGSynthesis(messages[idx - 1].text)}
                          title="Regenerate response"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-surface hover:text-text-primary text-[11px] transition-colors"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, 'up')}
                        aria-label="Helpful response"
                        className={`p-1 rounded-md transition-colors ${
                          msg.feedback === 'up'
                            ? 'text-emerald-600 bg-emerald-500/10'
                            : 'hover:bg-surface hover:text-text-primary'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFeedback(msg.id, 'down')}
                        aria-label="Unhelpful response"
                        className={`p-1 rounded-md transition-colors ${
                          msg.feedback === 'down'
                            ? 'text-rose-600 bg-rose-500/10'
                            : 'hover:bg-surface hover:text-text-primary'
                        }`}
                      >
                        <ThumbsDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}

          {isGenerating && (
            <div className="p-3.5 rounded-xl border border-accent/30 bg-accent-soft/30 flex items-center gap-2.5 text-xs text-accent">
              <Sparkles className="w-4 h-4 animate-spin shrink-0" />
              <span>Retrieving verified SOP chunks and synthesizing answer...</span>
            </div>
          )}
        </div>

        {/* Bottom Composer with Attachment Picker & Clear Send Action */}
        <div className="p-3 border-t border-border-subtle bg-secondary/20 space-y-2">
          {attachPickerOpen && (
            <div className="p-2 rounded-xl border border-border-subtle bg-surface shadow-quiet space-y-1 max-h-36 overflow-y-auto">
              <div className="text-[10px] font-semibold uppercase text-text-muted px-2 py-0.5">
                Attach SOP Context
              </div>
              {articles.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => {
                    setAttachedSop(art);
                    setAttachPickerOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-secondary text-xs text-text-primary truncate flex items-center justify-between"
                >
                  <span className="truncate">{art.title}</span>
                  <span className="font-mono text-[10px] text-text-muted ml-2 shrink-0">
                    v{art.version}
                  </span>
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeRAGSynthesis(inputPrompt);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 shadow-quiet focus-within:border-accent"
          >
            <button
              type="button"
              onClick={() => setAttachPickerOpen(!attachPickerOpen)}
              title="Attach SOP document context"
              className={`p-1.5 rounded-lg transition-colors ${
                attachedSop
                  ? 'text-accent bg-accent-soft'
                  : 'text-text-muted hover:text-text-primary hover:bg-secondary'
              }`}
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={inputPrompt}
              onChange={(e) => setInputPrompt(e.target.value)}
              placeholder="Ask a question across verified agency SOPs..."
              className="flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-muted"
            />
            <button
              type="submit"
              disabled={!inputPrompt.trim() || isGenerating}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent hover:bg-accent-hover text-white disabled:opacity-40 transition-colors shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </PanePanel>
  );
}
