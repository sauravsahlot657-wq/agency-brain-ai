import fs from 'fs';
import path from 'path';

export type FreeAiProvider = 'gemini' | 'groq' | 'openrouter' | 'huggingface';

export interface FreeModelCatalogItem {
  provider: FreeAiProvider;
  providerLabel: string;
  modelId: string;
  displayName: string;
  badge: string;
  freeEmbeddingModel: string;
  keyPrefixHint: string;
  getKeyUrl: string;
}

export const FREE_AI_MODELS_CATALOG: FreeModelCatalogItem[] = [
  {
    provider: 'gemini',
    providerLabel: 'Google Gemini (AI Studio Free Tier)',
    modelId: 'gemini-2.5-flash',
    displayName: 'Gemini 2.5 Flash (Free Tier)',
    badge: '100% FREE // FASTEST + FREE EMBEDDINGS',
    freeEmbeddingModel: 'text-embedding-004 (Free 768d)',
    keyPrefixHint: 'AIzaSy...',
    getKeyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    provider: 'gemini',
    providerLabel: 'Google Gemini (AI Studio Free Tier)',
    modelId: 'gemini-2.0-flash',
    displayName: 'Gemini 2.0 Flash (Free Tier)',
    badge: '100% FREE // HIGH THROUGHPUT',
    freeEmbeddingModel: 'text-embedding-004 (Free 768d)',
    keyPrefixHint: 'AIzaSy...',
    getKeyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    provider: 'groq',
    providerLabel: 'Groq Cloud (Free LPU Tier)',
    modelId: 'llama-3.3-70b-versatile',
    displayName: 'Llama 3.3 70B Versatile (Groq Free)',
    badge: '100% FREE // 300+ TOK/S LPU',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local)',
    keyPrefixHint: 'gsk_...',
    getKeyUrl: 'https://console.groq.com/keys',
  },
  {
    provider: 'groq',
    providerLabel: 'Groq Cloud (Free LPU Tier)',
    modelId: 'llama-3.1-8b-instant',
    displayName: 'Llama 3.1 8B Instant (Groq Free)',
    badge: '100% FREE // ULTRA-LOW LATENCY',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local)',
    keyPrefixHint: 'gsk_...',
    getKeyUrl: 'https://console.groq.com/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (Zero-Cost :free Tier)',
    modelId: 'meta-llama/llama-3.3-70b-instruct:free',
    displayName: 'Llama 3.3 70B Instruct (:free)',
    badge: '100% FREE // $0/M TOKENS',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local)',
    keyPrefixHint: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (Zero-Cost :free Tier)',
    modelId: 'deepseek/deepseek-r1:free',
    displayName: 'DeepSeek R1 Reasoning (:free)',
    badge: '100% FREE // DEEP REASONING',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local)',
    keyPrefixHint: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (Zero-Cost :free Tier)',
    modelId: 'google/gemma-3-27b-it:free',
    displayName: 'Google Gemma 3 27B (:free)',
    badge: '100% FREE // OPEN WEIGHTS',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local)',
    keyPrefixHint: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'huggingface',
    providerLabel: 'HuggingFace Serverless Inference (Free)',
    modelId: 'mistralai/Mistral-7B-Instruct-v0.3',
    displayName: 'Mistral 7B Instruct v0.3 (HF Free)',
    badge: '100% FREE // OPEN SOURCE',
    freeEmbeddingModel: 'BAAI/bge-small-en-v1.5 (HF Free)',
    keyPrefixHint: 'hf_...',
    getKeyUrl: 'https://huggingface.co/settings/tokens',
  },
];

interface RuntimeAiConfig {
  provider: FreeAiProvider;
  model: string;
  embeddingModel: string;
  keys: Record<FreeAiProvider, string>;
}

const runtimeConfig: RuntimeAiConfig = {
  provider: (process.env.FREE_AI_PROVIDER as FreeAiProvider) || 'gemini',
  model: process.env.FREE_AI_MODEL || 'gemini-2.5-flash',
  embeddingModel: process.env.LOCAL_EMBEDDING_MODEL || 'text-embedding-004',
  keys: {
    gemini: process.env.GEMINI_API_KEY || '',
    groq: process.env.GROQ_API_KEY || '',
    openrouter: process.env.OPENROUTER_API_KEY || '',
    huggingface: process.env.HF_API_KEY || '',
  },
};

/**
 * Auto-detects the free AI provider from the raw API key prefix!
 */
export function detectProviderFromApiKey(rawKey: string): FreeAiProvider | null {
  const k = rawKey.trim();
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('hf_')) return 'huggingface';
  return null;
}

export function maskApiKey(key: string): string {
  if (!key || key.length < 8) return '';
  return `${key.slice(0, 6)}••••••••${key.slice(-4)}`;
}

export function getPublicAiConfig() {
  const activeKey = runtimeConfig.keys[runtimeConfig.provider] || '';
  return {
    provider: runtimeConfig.provider,
    model: runtimeConfig.model,
    embeddingModel: runtimeConfig.embeddingModel,
    hasActiveKey: Boolean(activeKey.trim()),
    maskedActiveKey: maskApiKey(activeKey),
    configuredProviders: {
      gemini: Boolean(runtimeConfig.keys.gemini),
      groq: Boolean(runtimeConfig.keys.groq),
      openrouter: Boolean(runtimeConfig.keys.openrouter),
      huggingface: Boolean(runtimeConfig.keys.huggingface),
    },
    catalog: FREE_AI_MODELS_CATALOG,
  };
}

export function updateRuntimeAiConfig(params: {
  apiKey?: string;
  provider?: FreeAiProvider;
  model?: string;
}) {
  let targetProvider = params.provider || runtimeConfig.provider;

  if (params.apiKey && params.apiKey.trim()) {
    const cleanKey = params.apiKey.trim();
    const detected = detectProviderFromApiKey(cleanKey);
    if (detected && !params.provider) {
      targetProvider = detected;
    }
    runtimeConfig.keys[targetProvider] = cleanKey;
  }

  runtimeConfig.provider = targetProvider;

  if (params.model) {
    runtimeConfig.model = params.model;
  } else {
    // Select default free model for the provider if current model doesn't belong to it
    const matchesProvider = FREE_AI_MODELS_CATALOG.some(
      (m) => m.provider === targetProvider && m.modelId === runtimeConfig.model
    );
    if (!matchesProvider) {
      const firstForProvider = FREE_AI_MODELS_CATALOG.find((m) => m.provider === targetProvider);
      if (firstForProvider) {
        runtimeConfig.model = firstForProvider.modelId;
        runtimeConfig.embeddingModel = firstForProvider.freeEmbeddingModel;
      }
    }
  }

  // Persist into root .env file if writable
  try {
    const envPath = path.resolve(process.cwd(), '../../.env');
    if (fs.existsSync(envPath)) {
      let content = fs.readFileSync(envPath, 'utf8');
      const updates: Record<string, string> = {
        FREE_AI_PROVIDER: runtimeConfig.provider,
        FREE_AI_MODEL: runtimeConfig.model,
        GEMINI_API_KEY: runtimeConfig.keys.gemini,
        GROQ_API_KEY: runtimeConfig.keys.groq,
        OPENROUTER_API_KEY: runtimeConfig.keys.openrouter,
        HF_API_KEY: runtimeConfig.keys.huggingface,
      };
      for (const [k, v] of Object.entries(updates)) {
        const regex = new RegExp(`^${k}=.*$`, 'm');
        if (regex.test(content)) {
          content = content.replace(regex, `${k}=${v}`);
        } else {
          content += `\n${k}=${v}`;
        }
      }
      fs.writeFileSync(envPath, content, 'utf8');
    }
  } catch {
    // Ignore file write errors in restricted environments
  }

  return getPublicAiConfig();
}

const STRICT_SYSTEM_PROMPT = `You are Agency Brain AI, an enterprise Retrieval-Augmented Generation (RAG) knowledge assistant.
CRITICAL RULES:
1. Answer ONLY using the verified company knowledge chunks provided in the context below.
2. Never hallucinate or invent policies, pricing, SLAs, or procedures.
3. If the provided context does not contain the answer, respond with the exact phrase: "No verified company knowledge found."
4. Always cite the exact SOP title and version (e.g., [SOP-01 v2.4]) in your response.`;

/**
 * Generates a grounded answer using the configured Free AI Model (Gemini, Groq, OpenRouter, or HuggingFace).
 */
export async function generateGroundedFreeAiAnswer(params: {
  query: string;
  contextChunksText: string;
  overrideApiKey?: string;
  overrideProvider?: FreeAiProvider;
  overrideModel?: string;
}): Promise<{ answer: string; modelUsed: string; liveApiCalled: boolean }> {
  let provider = params.overrideProvider || runtimeConfig.provider;
  if (params.overrideApiKey) {
    const detected = detectProviderFromApiKey(params.overrideApiKey);
    if (detected && !params.overrideProvider) provider = detected;
  }

  const apiKey = (params.overrideApiKey || runtimeConfig.keys[provider] || '').trim();
  const model = params.overrideModel || runtimeConfig.model;

  if (!apiKey) {
    return {
      answer: '',
      modelUsed: `${model} (local-rag-synthesis)`,
      liveApiCalled: false,
    };
  }

  const userMessage = `VERIFIED COMPANY KNOWLEDGE CHUNKS:\n${params.contextChunksText}\n\nOPERATOR QUESTION: ${params.query}`;

  try {
    // 1. GOOGLE GEMINI FREE TIER API
    if (provider === 'gemini') {
      const geminiModel = model.startsWith('gemini') ? model : 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: STRICT_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userMessage }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 700 },
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Gemini API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data: any = await resp.json();
      const text =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No verified company knowledge found.';
      return {
        answer: text.trim(),
        modelUsed: `gemini // ${geminiModel} (FREE_TIER)`,
        liveApiCalled: true,
      };
    }

    // 2. GROQ CLOUD FREE TIER API
    if (provider === 'groq') {
      const groqModel =
        model.includes('llama') || model.includes('mixtral')
          ? model
          : 'llama-3.3-70b-versatile';
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: groqModel,
          temperature: 0.1,
          max_tokens: 700,
          messages: [
            { role: 'system', content: STRICT_SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`Groq API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data: any = await resp.json();
      const text =
        data?.choices?.[0]?.message?.content || 'No verified company knowledge found.';
      return {
        answer: text.trim(),
        modelUsed: `groq // ${groqModel} (FREE_LPU)`,
        liveApiCalled: true,
      };
    }

    // 3. OPENROUTER FREE MODELS (:free)
    if (provider === 'openrouter') {
      const orModel = model.includes('/')
        ? model
        : 'meta-llama/llama-3.3-70b-instruct:free';
      const resp = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'http://localhost:3000',
          'X-Title': 'Agency Brain AI',
        },
        body: JSON.stringify({
          model: orModel,
          temperature: 0.1,
          max_tokens: 700,
          messages: [
            { role: 'system', content: STRICT_SYSTEM_PROMPT },
            { role: 'user', content: userMessage },
          ],
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`OpenRouter API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data: any = await resp.json();
      const text =
        data?.choices?.[0]?.message?.content || 'No verified company knowledge found.';
      return {
        answer: text.trim(),
        modelUsed: `openrouter // ${orModel}`,
        liveApiCalled: true,
      };
    }

    // 4. HUGGINGFACE FREE SERVERLESS INFERENCE API
    if (provider === 'huggingface') {
      const hfModel = model.includes('/')
        ? model
        : 'mistralai/Mistral-7B-Instruct-v0.3';
      const resp = await fetch(`https://api-inference.huggingface.co/models/${hfModel}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          inputs: `<s>[INST] ${STRICT_SYSTEM_PROMPT}\n\n${userMessage} [/INST]`,
          parameters: { max_new_tokens: 500, temperature: 0.1, return_full_text: false },
        }),
      });
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`HuggingFace API HTTP ${resp.status}: ${errText.slice(0, 160)}`);
      }
      const data: any = await resp.json();
      const text =
        (Array.isArray(data) ? data[0]?.generated_text : data?.generated_text) ||
        'No verified company knowledge found.';
      return {
        answer: text.trim(),
        modelUsed: `huggingface // ${hfModel} (FREE)`,
        liveApiCalled: true,
      };
    }
  } catch (err: any) {
    return {
      answer: '',
      modelUsed: `${provider}/${model} (fallback: ${err?.message || 'offline'})`,
      liveApiCalled: false,
    };
  }

  return {
    answer: '',
    modelUsed: model,
    liveApiCalled: false,
  };
}
