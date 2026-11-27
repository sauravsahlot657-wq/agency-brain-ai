import { atom } from 'jotai';
import {
  RoleTier,
  SOPArticleNode,
  TaxonomyCellProps,
  KnowledgeGapNode,
  SourceDocumentNode,
  OperatorRecord,
  InviteTokenRecord,
  PolicyMatrixRow,
} from '@/types';

// --- Zone A: Left Collapsible Explorer Rail State ---
export const railExpandedAtom = atom<boolean>(true);

// --- Active Operator Identity & Role Switcher (For live RBAC verification) ---
export const activeOperatorAtom = atom<{
  id: string;
  name: string;
  email: string;
  role: RoleTier;
  department: string;
  workspaceName: string;
  subdomain: string;
}>({
  id: 'usr-founder-01',
  name: 'Alex Mercer',
  email: 'founder@agencybrain.ai',
  role: 'founder',
  department: 'Executive Ops',
  workspaceName: 'NEXUS_AGENCY_HQ',
  subdomain: 'nexus-ops',
});

// --- Zone C: Tiled Split-Pane Workspace Slices (Up to 3 parallel panes!) ---
// Pane 1 is the primary route canvas; Pane 2 is an optional Secondary Reference SOP Split;
// Pane 3 is the Embedded Split-Pane AI Terminal (/ai).
export const secondaryCompareSopIdAtom = atom<string | null>(null);
export const aiSplitPaneOpenAtom = atom<boolean>(false);
export const activeContextSopAtom = atom<SOPArticleNode | null>(null);

// --- Global Toast / System Telemetry Notification Banner ---
export const systemToastAtom = atom<{
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
} | null>(null);

// --- 100% Free AI Model & Dynamic API Key Vault Atom ---
export type FreeAiProviderId = 'gemini' | 'groq' | 'openrouter' | 'huggingface';

export interface FreeAiModelOption {
  provider: FreeAiProviderId;
  providerLabel: string;
  modelId: string;
  displayName: string;
  embeddingModel: string;
  keyPrefix: string;
  getKeyUrl: string;
}

export const FREE_AI_MODELS_LIST: FreeAiModelOption[] = [
  {
    provider: 'gemini',
    providerLabel: 'Google Gemini (Free Tier)',
    modelId: 'gemini-2.5-flash',
    displayName: 'Gemini 2.5 Flash (100% Free)',
    embeddingModel: 'text-embedding-004 (Gemini Free 768d)',
    keyPrefix: 'AIzaSy...',
    getKeyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    provider: 'gemini',
    providerLabel: 'Google Gemini (Free Tier)',
    modelId: 'gemini-2.0-flash',
    displayName: 'Gemini 2.0 Flash (100% Free)',
    embeddingModel: 'text-embedding-004 (Gemini Free 768d)',
    keyPrefix: 'AIzaSy...',
    getKeyUrl: 'https://aistudio.google.com/apikey',
  },
  {
    provider: 'groq',
    providerLabel: 'Groq Cloud (Free LPU Tier)',
    modelId: 'llama-3.3-70b-versatile',
    displayName: 'Llama 3.3 70B Versatile (Groq Free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local 384d)',
    keyPrefix: 'gsk_...',
    getKeyUrl: 'https://console.groq.com/keys',
  },
  {
    provider: 'groq',
    providerLabel: 'Groq Cloud (Free LPU Tier)',
    modelId: 'llama-3.1-8b-instant',
    displayName: 'Llama 3.1 8B Instant (Groq Free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local 384d)',
    keyPrefix: 'gsk_...',
    getKeyUrl: 'https://console.groq.com/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (:free Tier)',
    modelId: 'meta-llama/llama-3.3-70b-instruct:free',
    displayName: 'Llama 3.3 70B Instruct (:free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local 384d)',
    keyPrefix: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (:free Tier)',
    modelId: 'deepseek/deepseek-r1:free',
    displayName: 'DeepSeek R1 Reasoning (:free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local 384d)',
    keyPrefix: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'openrouter',
    providerLabel: 'OpenRouter (:free Tier)',
    modelId: 'google/gemma-3-27b-it:free',
    displayName: 'Google Gemma 3 27B (:free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (Free Local 384d)',
    keyPrefix: 'sk-or-v1-...',
    getKeyUrl: 'https://openrouter.ai/keys',
  },
  {
    provider: 'huggingface',
    providerLabel: 'HuggingFace Inference (Free)',
    modelId: 'mistralai/Mistral-7B-Instruct-v0.3',
    displayName: 'Mistral 7B Instruct v0.3 (HF Free)',
    embeddingModel: 'BAAI/bge-small-en-v1.5 (HF Free 384d)',
    keyPrefix: 'hf_...',
    getKeyUrl: 'https://huggingface.co/settings/tokens',
  },
];

export const freeAiVaultAtom = atom<{
  provider: FreeAiProviderId;
  model: string;
  embeddingModel: string;
  apiKey: string;
}>({
  provider: 'gemini',
  model: 'gemini-2.5-flash',
  embeddingModel: 'text-embedding-004 (Gemini Free 768d)',
  apiKey: '',
});

// --- Command-Line Founder Onboarding Wizard Atom Slice (Section 3.B) ---
export const onboardingWizardAtom = atom<{
  step: 1 | 2 | 3;
  adminName: string;
  adminEmail: string;
  securityClearanceKey: string;
  agencyName: string;
  teamSize: string;
  subdomain: string;
  taxonomyPresets: string[];
  vectorEngine: 'QDRANT_HNSW_DOCKER' | 'SUPABASE_PGVECTOR';
  llmBackbone: 'CLAUDE_SONNET_4_6' | 'GPT_4O';
}>({
  step: 1,
  adminName: 'Alex Mercer',
  adminEmail: 'founder@agencybrain.ai',
  securityClearanceKey: '••••••••••••',
  agencyName: 'Nexus Digital Operations',
  teamSize: '25-50_OPERATORS',
  subdomain: 'nexus-ops',
  taxonomyPresets: ['Sales & Closing', 'Client Onboarding', 'Engineering & DevOps', 'Operations & SOPs'],
  vectorEngine: 'QDRANT_HNSW_DOCKER',
  llmBackbone: 'CLAUDE_SONNET_4_6',
});

// --- Initial Taxonomy Categories ---
export const taxonomyListAtom = atom<TaxonomyCellProps[]>([
  {
    categoryId: 'cat-sales',
    structuralName: 'Sales & Closing',
    glyphIdentifier: 'REV_MATRIX',
    childNodeVolume: 2,
    layoutThemeHex: '#4f46e5',
    gatekeeperRoles: ['admin', 'founder', 'manager', 'member'],
    parentId: null,
    importanceWeight: 1.5,
  },
  {
    categoryId: 'cat-onboarding',
    structuralName: 'Client Onboarding',
    glyphIdentifier: 'INTAKE_PIPE',
    childNodeVolume: 1,
    layoutThemeHex: '#10b981',
    gatekeeperRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
    parentId: null,
    importanceWeight: 1.4,
  },
  {
    categoryId: 'cat-devops',
    structuralName: 'Engineering & DevOps',
    glyphIdentifier: 'INFRA_NODE',
    childNodeVolume: 1,
    layoutThemeHex: '#06b6d4',
    gatekeeperRoles: ['admin', 'founder', 'manager', 'member'],
    parentId: null,
    importanceWeight: 1.3,
  },
  {
    categoryId: 'cat-ops',
    structuralName: 'Operations & SOPs',
    glyphIdentifier: 'CORE_OPS',
    childNodeVolume: 1,
    layoutThemeHex: '#f59e0b',
    gatekeeperRoles: ['admin', 'founder', 'manager', 'member', 'guest'],
    parentId: null,
    importanceWeight: 1.2,
  },
  {
    categoryId: 'cat-finance',
    structuralName: 'Finance & Margin Policy',
    glyphIdentifier: 'FIN_LEDGER',
    childNodeVolume: 1,
    layoutThemeHex: '#ec4899',
    gatekeeperRoles: ['admin', 'founder'],
    parentId: null,
    importanceWeight: 1.5,
  },
]);

// --- Initial Authoritative SOP Nodes ---
export const sopArticlesAtom = atom<SOPArticleNode[]>([
  {
    id: 'sop-01',
    title: 'SOP-01: Sales Objection Handling & Pricing Negotiation Protocol',
    description:
      'Verified company script and boundary framework for handling pricing objections, discount requests, and scope negotiations.',
    content: `# 1. Core Pricing Objection Protocol
Never discount our baseline rate card without removing deliverable scope. When a prospect states "Your pricing is higher than other agencies," execute the 3-step Value Anchor sequence:

1. **Acknowledge & Isolate**: Confirm whether price is the sole blocker or if timeline/ROI confidence is the underlying concern.
2. **ROI & Speed Contrast**: Re-anchor against the cost of a failed 4-month build or hiring an in-house senior engineer ($160k+/yr).
3. **Phased Milestone Pivot**: Offer to split Phase 1 into a fixed-scope **Paid Discovery & Architecture Sprint ($4,500 over 10 business days)** before committing to the full build.

# 2. Discount & Margin Guardrails
- **Maximum Discretionary Discount**: Sales Managers may approve up to a **7% pre-pay discount** ONLY for 100% upfront wire settlement.
- **Minimum Gross Margin Floor**: No proposal may drop below a **55% gross delivery margin**. Any custom retainer under $8,500/mo requires Founder sign-off.

# 3. Competitor Comparison Script
Highlight our deterministic delivery SLAs, weekly production deployments, and dedicated technical architecture lead.`,
    categoryId: 'cat-sales',
    categoryName: 'Sales & Closing',
    categoryColorHex: '#4f46e5',
    tags: ['objections', 'closing', 'pricing', 'sales-script'],
    authorId: 'usr-founder-01',
    authorName: 'Alex Mercer (Founder)',
    department: 'Sales',
    accessLevel: ['admin', 'founder', 'manager', 'member'],
    version: '2.4',
    validationState: 'authoritative',
    viewCount: 342,
    helpfulCount: 64,
    notHelpfulCount: 2,
    createdAt: '2026-05-10T09:00:00Z',
    updatedAt: '2026-11-20T14:30:00Z',
  },
  {
    id: 'sop-02',
    title: 'SOP-02: Web Development Client Onboarding Workflow',
    description:
      'End-to-end 48-hour client onboarding checklist from signed MSA and deposit receipt to technical kickoff.',
    content: `# 1. T+0 Hours: Contract & Finance Trigger
Upon Stripe/Wire confirmation of the initial 50% deposit and countersigned Master Services Agreement (MSA):
- Automated webhook provisions the dedicated client folder in Supabase Storage.
- Finance issues the paid receipt and logs the project code in the ledger.

# 2. T+12 Hours: Communication & Repository Provisioning
The assigned Technical Project Manager (TPM) executes the workspace setup script:
1. Create external Slack channel #client-[slug]-hq and internal channel #ops-[slug]-internal.
2. Provision GitHub repository from the Agency Next.js + Supabase starter template.
3. Dispatch the Technical Intake Questionnaire (DNS credentials, brand assets, API keys, staging domain).

# 3. T+48 Hours: Architecture Kickoff Call
- Review the 6-week milestone delivery roadmap.
- Confirm weekly Tuesday/Thursday async Loom update schedule.
- Deliver staging environment URL within 5 business days of kickoff.`,
    categoryId: 'cat-onboarding',
    categoryName: 'Client Onboarding',
    categoryColorHex: '#10b981',
    tags: ['onboarding', 'web-dev', 'kickoff', 'checklist'],
    authorId: 'usr-mgr-01',
    authorName: 'Elena Vance (Ops Lead)',
    department: 'Onboarding',
    accessLevel: ['admin', 'founder', 'manager', 'member', 'guest'],
    version: '3.1',
    validationState: 'authoritative',
    viewCount: 518,
    helpfulCount: 91,
    notHelpfulCount: 1,
    createdAt: '2026-04-12T10:00:00Z',
    updatedAt: '2026-11-24T11:15:00Z',
  },
  {
    id: 'sop-03',
    title: 'SOP-03: Standard Agency Pricing & Retainer Rate Card 2026',
    description:
      'Authoritative pricing tiers, payment milestones, and hourly engineering rate structures.',
    content: `# 1. Fixed-Scope Engagement Tiers
- **Tier 1 — Discovery & Architecture Blueprint**: **$4,500** (2 weeks). Deliverables: Full API spec, UI wireframe matrix, database schema, and fixed-bid build quote.
- **Tier 2 — MVP Web Application Build**: **$18,500 – $35,000** (6–8 weeks). Full-stack Next.js, Node/Python backend, auth, RBAC, and production deployment.
- **Tier 3 — Enterprise Custom Platform + RAG AI**: **$40,000 – $85,000** (10–14 weeks). Multi-tenant architecture, vector search pipeline, custom SSO, and SLA.

# 2. Monthly Growth & Engineering Retainers
- **Dedicated Pod (80 hrs/mo)**: **$9,500/month** ($118.75/hr effective).
- **High-Velocity Pod (160 hrs/mo)**: **$17,500/month** ($109.37/hr effective).
- **Ad-Hoc Out-of-Scope Engineering Rate**: **$150/hour** billed in 15-minute increments.

# 3. Payment Milestone Schedule
- Projects under $25,000: **50% upfront**, **50% prior to production cutover**.
- Projects over $25,000: **40% upfront**, **30% at staging sign-off**, **30% at launch**.`,
    categoryId: 'cat-sales',
    categoryName: 'Sales & Closing',
    categoryColorHex: '#4f46e5',
    tags: ['pricing', 'rate-card', 'retainers', 'proposals'],
    authorId: 'usr-founder-01',
    authorName: 'Alex Mercer (Founder)',
    department: 'Pricing',
    accessLevel: ['admin', 'founder', 'manager', 'member'],
    version: '1.8',
    validationState: 'authoritative',
    viewCount: 410,
    helpfulCount: 78,
    notHelpfulCount: 0,
    createdAt: '2026-06-01T08:00:00Z',
    updatedAt: '2026-11-18T16:40:00Z',
  },
  {
    id: 'sop-04',
    title: 'SOP-04: Production Database Cluster Deployment Workflow',
    description:
      'DevOps runbook for VPC isolation, Postgres/Qdrant cluster provisioning, and replica state initialization.',
    content: `# 1. Initial Cluster Provisioning
Ensure that all primary database and Qdrant vector nodes are securely isolated within the private VPC boundary block (10.24.0.0/16) before initializing any baseline state protocols.
- Enable TLS 1.3 in-transit encryption and AES-256 volume encryption.
- Attach automated 6-hour point-in-time recovery (PITR) snapshots to S3 cold storage.

# 2. Replica State Initialization
Run the local replication setup scripts sequentially across your target environments, verifying connectivity parameters at every step:
./scripts/provision-qdrant-node.sh --env=production --shards=2 --replicas=2
./scripts/verify-hnsw-index.sh --collection=agency_knowledge_chunks --target-p50=4ms

# 3. Read-Replica Promotion & Health Checks
Monitor p95 query latency. If primary write latency exceeds 45ms for 180 consecutive seconds, trigger automated standby promotion.`,
    categoryId: 'cat-devops',
    categoryName: 'Engineering & DevOps',
    categoryColorHex: '#06b6d4',
    tags: ['devops', 'database', 'qdrant', 'deployment', 'replica'],
    authorId: 'usr-eng-01',
    authorName: 'Marcus Chen (Tech Ops Lead)',
    department: 'Engineering',
    accessLevel: ['admin', 'founder', 'manager', 'member'],
    version: '2.4',
    validationState: 'authoritative',
    viewCount: 289,
    helpfulCount: 53,
    notHelpfulCount: 1,
    createdAt: '2026-07-15T12:00:00Z',
    updatedAt: '2026-11-25T09:20:00Z',
  },
  {
    id: 'sop-05',
    title: 'SOP-05: Client Communication & Incident Escalation Guidelines',
    description:
      'Response time SLAs, weekly status cadence, and P0 production outage escalation workflow.',
    content: `# 1. Daily Communication SLAs
- **Client Slack Channels**: All client messages between 09:00–18:00 EST must receive an acknowledgment within **90 minutes**.
- **No Unscheduled Scope Acceptance**: Engineers must never say "Yes, I'll add that feature" directly in Slack without routing through the TPM change-order log.

# 2. Weekly Async Status Cadence
Every Thursday by 16:00 EST, the TPM posts a 3-minute Loom video + bulleted markdown summary covering:
- Completed deliverables & staging links
- Next week's sprint targets
- Active blockers requiring client input

# 3. P0 Incident Escalation
If a production client site returns 5xx errors:
1. Acknowledge in Slack within 15 minutes.
2. Spin up incident war-room and notify Tech Ops Lead.
3. Deliver root-cause post-mortem within 24 hours of resolution.`,
    categoryId: 'cat-ops',
    categoryName: 'Operations & SOPs',
    categoryColorHex: '#f59e0b',
    tags: ['communication', 'sla', 'clients', 'escalation'],
    authorId: 'usr-mgr-01',
    authorName: 'Elena Vance (Ops Lead)',
    department: 'Client Management',
    accessLevel: ['admin', 'founder', 'manager', 'member', 'guest'],
    version: '1.2',
    validationState: 'degraded',
    viewCount: 195,
    helpfulCount: 31,
    notHelpfulCount: 6,
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-09-10T10:00:00Z',
  },
  {
    id: 'sop-06',
    title: 'SOP-06: Executive Financial Margin, Payroll & Reserve Allocation',
    description:
      'Confidential executive finance SOP governing agency profit reserves, tax sweeps, and partner distributions.',
    content: `# 1. Monthly Revenue Sweep Allocation
On the 1st and 15th of each month, cleared operating cash is allocated strictly across four treasury buckets:
- **50% Delivery & Engineering Payroll**
- **15% Operating Overhead & SaaS Infrastructure**
- **15% Retained Cash Reserve (until 6-month runway cap is met)**
- **20% Tax & Executive Distribution Pool**

# 2. Contractor Invoice Settlement
External contractor invoices must be submitted with linked Jira/Linear ticket IDs by the 28th of the month and are settled Net-10 via ACH.`,
    categoryId: 'cat-finance',
    categoryName: 'Finance & Margin Policy',
    categoryColorHex: '#ec4899',
    tags: ['finance', 'margins', 'payroll', 'confidential'],
    authorId: 'usr-founder-01',
    authorName: 'Alex Mercer (Founder)',
    department: 'Finance',
    accessLevel: ['admin', 'founder'],
    version: '2.0',
    validationState: 'authoritative',
    viewCount: 84,
    helpfulCount: 19,
    notHelpfulCount: 0,
    createdAt: '2026-05-20T10:00:00Z',
    updatedAt: '2026-11-15T10:00:00Z',
  },
]);

// --- Knowledge Gaps Matrix ---
export const knowledgeGapsAtom = atom<KnowledgeGapNode[]>([
  {
    id: 'gap-01',
    queryText: 'How do we sell AI Automation services?',
    frequency: 14,
    originDepartment: 'Sales',
    requestedBy: 'Jordan Hayes (AE)',
    status: 'unresolved',
    linkedEntryId: null,
    lastAskedAt: '2026-11-27T15:10:00Z',
  },
  {
    id: 'gap-02',
    queryText: 'Client Offboarding & IP Repository Handover Protocol',
    frequency: 9,
    originDepartment: 'Operations',
    requestedBy: 'Elena Vance (Ops Lead)',
    status: 'unresolved',
    linkedEntryId: null,
    lastAskedAt: '2026-11-27T11:45:00Z',
  },
  {
    id: 'gap-03',
    queryText: 'Redis Failover Runbook for Multi-Region Clusters',
    frequency: 6,
    originDepartment: 'Engineering',
    requestedBy: 'Marcus Chen (Tech Ops Lead)',
    status: 'unresolved',
    linkedEntryId: null,
    lastAskedAt: '2026-11-26T18:20:00Z',
  },
]);

// --- Uploaded Source Documents ---
export const sourceDocumentsAtom = atom<SourceDocumentNode[]>([
  {
    id: 'doc-01',
    fileName: 'Sales_SOP_v2.4.pdf',
    fileType: 'pdf',
    fileSizeBytes: 428910,
    categoryId: 'cat-sales',
    uploadedBy: 'Alex Mercer (Founder)',
    status: 'ready',
    chunkCount: 14,
    createdAt: '2026-11-20T14:30:00Z',
  },
  {
    id: 'doc-02',
    fileName: 'Client_Onboarding_v3.1.pdf',
    fileType: 'pdf',
    fileSizeBytes: 612400,
    categoryId: 'cat-onboarding',
    uploadedBy: 'Elena Vance (Ops Lead)',
    status: 'ready',
    chunkCount: 19,
    createdAt: '2026-11-24T11:15:00Z',
  },
  {
    id: 'doc-03',
    fileName: 'Pricing_Guide_2026.docx',
    fileType: 'docx',
    fileSizeBytes: 284100,
    categoryId: 'cat-sales',
    uploadedBy: 'Alex Mercer (Founder)',
    status: 'ready',
    chunkCount: 11,
    createdAt: '2026-11-18T16:40:00Z',
  },
  {
    id: 'doc-04',
    fileName: 'Production_DB_Cluster_Runbook.md',
    fileType: 'md',
    fileSizeBytes: 94200,
    categoryId: 'cat-devops',
    uploadedBy: 'Marcus Chen (Tech Ops Lead)',
    status: 'ready',
    chunkCount: 8,
    createdAt: '2026-11-25T09:20:00Z',
  },
]);

// --- Operator Directory & Pending Invites ---
export const operatorsListAtom = atom<OperatorRecord[]>([
  {
    id: 'usr-founder-01',
    name: 'Alex Mercer',
    email: 'founder@agencybrain.ai',
    role: 'founder',
    department: 'Executive Ops',
    assignedNodesCount: 18,
    lastActiveEpoch: '2026-11-27 16:50 UTC',
    status: 'active',
  },
  {
    id: 'usr-mgr-01',
    name: 'Elena Vance',
    email: 'elena@agencybrain.ai',
    role: 'manager',
    department: 'Operations',
    assignedNodesCount: 14,
    lastActiveEpoch: '2026-11-27 16:40 UTC',
    status: 'active',
  },
  {
    id: 'usr-eng-01',
    name: 'Marcus Chen',
    email: 'marcus@agencybrain.ai',
    role: 'manager',
    department: 'Engineering',
    assignedNodesCount: 11,
    lastActiveEpoch: '2026-11-27 16:15 UTC',
    status: 'active',
  },
  {
    id: 'usr-mem-01',
    name: 'Jordan Hayes',
    email: 'jordan@agencybrain.ai',
    role: 'member',
    department: 'Sales',
    assignedNodesCount: 4,
    lastActiveEpoch: '2026-11-27 15:30 UTC',
    status: 'active',
  },
  {
    id: 'usr-mem-02',
    name: 'Priya Nair',
    email: 'priya@agencybrain.ai',
    role: 'member',
    department: 'Engineering',
    assignedNodesCount: 6,
    lastActiveEpoch: '2026-11-27 14:55 UTC',
    status: 'active',
  },
  {
    id: 'usr-guest-01',
    name: 'Devon Brooks (Contractor)',
    email: 'devon.contractor@agencybrain.ai',
    role: 'guest',
    department: 'Design Ops',
    assignedNodesCount: 1,
    lastActiveEpoch: '2026-11-26 17:10 UTC',
    status: 'active',
  },
]);

export const pendingInvitesAtom = atom<InviteTokenRecord[]>([
  {
    id: 'inv-01',
    email: 'sarah.tpm@agencybrain.ai',
    role: 'manager',
    department: 'Client Management',
    invitedBy: 'Alex Mercer',
    token: 'inv_tok_98234a',
    status: 'pending',
    createdAt: '2026-11-26 12:00 UTC',
  },
  {
    id: 'inv-02',
    email: 'liam.dev@agencybrain.ai',
    role: 'member',
    department: 'Engineering',
    invitedBy: 'Marcus Chen',
    token: 'inv_tok_77129b',
    status: 'pending',
    createdAt: '2026-11-27 09:30 UTC',
  },
]);

// --- RBAC Policy Matrix (Section 3.I) ---
export const policyMatrixAtom = atom<PolicyMatrixRow[]>([
  {
    featureKey: 'global_config',
    featureContextLabel: 'Global Config & Manifest',
    admin: 'GRANTED',
    manager: 'RESTRICTED',
    member: 'RESTRICTED',
    guest: 'RESTRICTED',
  },
  {
    featureKey: 'taxonomy_adjustments',
    featureContextLabel: 'Taxonomy Adjustments',
    admin: 'GRANTED',
    manager: 'GRANTED',
    member: 'RESTRICTED',
    guest: 'RESTRICTED',
  },
  {
    featureKey: 'node_insertion',
    featureContextLabel: 'Node Insertion & Version Control',
    admin: 'GRANTED',
    manager: 'GRANTED',
    member: 'GRANTED',
    guest: 'APPROVAL_REQ',
  },
  {
    featureKey: 'knowledge_gap_provisioning',
    featureContextLabel: 'Knowledge Gap Provisioning',
    admin: 'GRANTED',
    manager: 'GRANTED',
    member: 'RESTRICTED',
    guest: 'RESTRICTED',
  },
  {
    featureKey: 'workspace_data_extraction',
    featureContextLabel: 'Full Workspace Data Extraction',
    admin: 'GRANTED',
    manager: 'RESTRICTED',
    member: 'RESTRICTED',
    guest: 'RESTRICTED',
  },
]);
