import { atom } from 'jotai';
import { RAGMessage } from '@/types';

// --- Omnipresent Command Bar String & Modal State ---
export const globalCommandStringAtom = atom<string>('');
export const globalCommandModalOpenAtom = atom<boolean>(false);
export const activeSyntaxTagsAtom = atom<string[]>([]);

// --- Embedded Split-Pane AI Terminal Chat History ---
export const aiTerminalMessagesAtom = atom<RAGMessage[]>([
  {
    id: 'msg-init-01',
    role: 'assistant',
    text: '[SYSTEM::AI_ASSISTANT_ACTIVE] Grounded RAG Pipeline online (Qdrant HNSW + Claude Haiku 4.5). Strict Zero-Hallucination Policy enforced: answers are synthesized exclusively from verified agency SOP chunks.',
    verifiedKnowledgeFound: true,
    confidenceScore: 1.0,
    sources: [],
    timestamp: '16:45:00 UTC',
  },
  {
    id: 'msg-init-02',
    role: 'operator',
    text: 'How do we handle pricing objections?',
    timestamp: '16:46:12 UTC',
  },
  {
    id: 'msg-init-03',
    role: 'assistant',
    text: '**[VERIFIED SOURCE: SOP-01: Sales Objection Handling & Pricing Negotiation Protocol (v2.4)]**\n\nNever discount our baseline rate card without removing deliverable scope. Execute the 3-step Value Anchor sequence:\n1. **Acknowledge & Isolate** whether price is the sole blocker.\n2. **ROI & Speed Contrast** against a $160k+/yr in-house hire.\n3. **Phased Milestone Pivot** to a fixed-scope Paid Discovery & Architecture Sprint ($4,500 over 10 business days).\n\n• Maximum Discretionary Discount: 7% for 100% upfront wire settlement.\n• Minimum Gross Margin Floor: 55% gross delivery margin.',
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
    timestamp: '16:46:13 UTC',
  },
]);
