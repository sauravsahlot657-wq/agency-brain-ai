import { atom } from 'jotai';
import { RAGMessage } from '@/types';

// --- Omnipresent Command Bar String & Modal State ---
export const globalCommandStringAtom = atom<string>('');
export const globalCommandModalOpenAtom = atom<boolean>(false);
export const activeSyntaxTagsAtom = atom<string[]>([]);
export const recentSearchesAtom = atom<string[]>([
  'pricing objections',
  'client onboarding checklist',
  'cat:devops qdrant replica',
  'retainer rate card 2026',
]);

// --- Embedded Split-Pane AI Assistant Chat History ---
export const aiTerminalMessagesAtom = atom<RAGMessage[]>([
  {
    id: 'msg-init-01',
    role: 'assistant',
    text: 'Welcome to Agency Brain AI. All responses are strictly grounded in your verified agency SOPs and indexed documents, with zero hallucination and full citation traceability.',
    verifiedKnowledgeFound: true,
    confidenceScore: 1.0,
    sources: [],
    timestamp: '16:45 UTC',
  },
  {
    id: 'msg-init-02',
    role: 'operator',
    text: 'How do we handle pricing objections?',
    timestamp: '16:46 UTC',
  },
  {
    id: 'msg-init-03',
    role: 'assistant',
    text: 'Based on **SOP-01: Sales Objection Handling & Pricing Negotiation Protocol (v2.4)**, never discount our baseline rate card without removing deliverable scope.\n\n### 3-Step Value Anchor Sequence\n1. **Acknowledge & Isolate**: Confirm whether price is the sole blocker or if timeline/ROI confidence is the underlying concern.\n2. **ROI & Speed Contrast**: Re-anchor against the cost of a failed 4-month build or hiring an in-house senior engineer ($160k+/yr).\n3. **Phased Milestone Pivot**: Offer to split Phase 1 into a fixed-scope **Paid Discovery & Architecture Sprint ($4,500 over 10 business days)** before committing to the full build.\n\n### Margin Guardrails\n- **Maximum Discretionary Discount**: Up to **7%** only for 100% upfront wire settlement.\n- **Minimum Gross Margin Floor**: **55% gross delivery margin** across all proposals.',
    verifiedKnowledgeFound: true,
    confidenceScore: 0.96,
    sources: [
      {
        chunkId: 'chk-sop01-1',
        documentName: 'Sales_SOP_v2.4.pdf',
        entryId: 'sop-01',
        category: 'Sales & Closing',
        version: '2.4',
        snippet: 'Never discount our baseline rate card without removing deliverable scope... Offer to split Phase 1 into a fixed-scope Paid Discovery Sprint ($4,500).',
        similarityScore: 0.96,
      },
      {
        chunkId: 'chk-sop03-1',
        documentName: 'Pricing_Guide_2026.docx',
        entryId: 'sop-03',
        category: 'Sales & Closing',
        version: '1.8',
        snippet: 'Tier 1 — Discovery & Architecture Blueprint: $4,500 (2 weeks). Tier 2 — MVP Web Application Build: $18,500 – $35,000.',
        similarityScore: 0.89,
      },
    ],
    timestamp: '16:46 UTC',
    feedback: null,
  },
]);
