import { RoleTier } from '../middleware/auth';

export interface CategoryRecord {
  categoryId: string;
  structuralName: string;
  glyphIdentifier: string;
  childNodeVolume: number;
  layoutThemeHex: string;
  gatekeeperRoles: RoleTier[];
  parentId: string | null;
  importanceWeight: number;
  sortOrder: number;
}

export interface EntryRecord {
  id: string;
  title: string;
  description: string;
  content: string;
  categoryId: string;
  categoryName: string;
  categoryColorHex: string;
  tags: string[];
  authorId: string;
  authorName: string;
  department: string;
  accessLevel: RoleTier[];
  version: string;
  validationState: 'authoritative' | 'degraded' | 'unverified';
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  createdAt: string;
  updatedAt: string;
  isDeleted?: boolean;
}

export interface VersionRecord {
  id: string;
  entryId: string;
  version: string;
  editorName: string;
  changeSummary: string;
  createdAt: string;
}

export interface DocumentRecord {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'md';
  fileSizeBytes: number;
  categoryId: string;
  uploadedBy: string;
  status: 'queued' | 'indexing' | 'ready' | 'failed';
  chunkCount: number;
  qdrantPointIds: string[];
  createdAt: string;
}

export interface GapRecord {
  id: string;
  queryText: string;
  frequency: number;
  originDepartment: string;
  requestedBy: string;
  status: 'unresolved' | 'draft_created' | 'resolved' | 'dismissed';
  linkedEntryId: string | null;
  lastAskedAt: string;
  createdAt: string;
}

export interface MemberRecord {
  id: string;
  name: string;
  email: string;
  role: RoleTier;
  department: string;
  assignedNodesCount: number;
  lastActiveEpoch: string;
  status: 'active' | 'pending';
}

export interface InviteRecord {
  id: string;
  email: string;
  role: RoleTier;
  department: string;
  invitedBy: string;
  token: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
}

export interface PolicyRecord {
  featureKey: string;
  featureContextLabel: string;
  admin: 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';
  manager: 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';
  member: 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';
  guest: 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';
}

export interface QueryLogRecord {
  queryId: string;
  userId: string;
  userName: string;
  query: string;
  answer: string;
  verifiedKnowledgeFound: boolean;
  confidenceScore: number;
  sources: Array<{
    chunkId: string;
    documentName: string;
    entryId: string;
    category: string;
    version: string;
    snippet: string;
    similarityScore: number;
  }>;
  latencyMs: number;
  modelUsed: string;
  createdAt: string;
}

// ============================================================================
// INITIAL SEED STATE (MATCHING ALL 4 SPECIFICATION PDFs)
// ============================================================================

export const categories: CategoryRecord[] = [
  {
    categoryId: 'cat-sales',
    structuralName: 'Sales & Closing',
    glyphIdentifier: 'REV_MATRIX',
    childNodeVolume: 2,
    layoutThemeHex: '#4f46e5',
    gatekeeperRoles: ['admin', 'founder', 'manager', 'member'],
    parentId: null,
    importanceWeight: 1.5,
    sortOrder: 1,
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
    sortOrder: 2,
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
    sortOrder: 3,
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
    sortOrder: 4,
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
    sortOrder: 5,
  },
];

export const entries: EntryRecord[] = [
  {
    id: 'sop-01',
    title: 'SOP-01: Sales Objection Handling & Pricing Negotiation Protocol',
    description: 'Verified company script and boundary framework for handling pricing objections, discount requests, and scope negotiations.',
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
    description: 'End-to-end 48-hour client onboarding checklist from signed MSA and deposit receipt to technical kickoff.',
    content: `# 1. T+0 Hours: Contract & Finance Trigger
Upon Stripe/Wire confirmation of the initial 50% deposit and countersigned Master Services Agreement (MSA):
- Automated webhook provisions the dedicated client folder in Supabase Storage.
- Finance issues the paid receipt and logs the project code in the ledger.

# 2. T+12 Hours: Communication & Repository Provisioning
The assigned Technical Project Manager (TPM) executes the workspace setup script:
1. Create external Slack channel \`#client-[slug]-hq\` and internal channel \`#ops-[slug]-internal\`.
2. Provision GitHub repository from the Agency Next.js + Supabase starter template.
3. Dispatch the **Technical Intake Questionnaire** (DNS credentials, brand assets, API keys, staging domain).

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
    description: 'Authoritative pricing tiers, payment milestones, and hourly engineering rate structures.',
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
    description: 'DevOps runbook for VPC isolation, Postgres/Qdrant cluster provisioning, and replica state initialization.',
    content: `# 1. Initial Cluster Provisioning
Ensure that all primary database and Qdrant vector nodes are securely isolated within the private VPC boundary block (\`10.24.0.0/16\`) before initializing any baseline state protocols.
- Enable TLS 1.3 in-transit encryption and AES-256 volume encryption.
- Attach automated 6-hour point-in-time recovery (PITR) snapshots to S3 cold storage.

# 2. Replica State Initialization
Run the local replication setup scripts sequentially across your target environments, verifying connectivity parameters at every step:
\`\`\`bash
./scripts/provision-qdrant-node.sh --env=production --shards=2 --replicas=2
./scripts/verify-hnsw-index.sh --collection=agency_knowledge_chunks --target-p50=4ms
\`\`\`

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
    description: 'Response time SLAs, weekly status cadence, and P0 production outage escalation workflow.',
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
    validationState: 'degraded', // Stale > 30 days since update!
    viewCount: 195,
    helpfulCount: 31,
    notHelpfulCount: 6,
    createdAt: '2026-03-01T10:00:00Z',
    updatedAt: '2026-09-10T10:00:00Z',
  },
  {
    id: 'sop-06',
    title: 'SOP-06: Executive Financial Margin, Payroll & Reserve Allocation',
    description: 'Confidential executive finance SOP governing agency profit reserves, tax sweeps, and partner distributions.',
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
];

export const versions: VersionRecord[] = [
  {
    id: 'ver-101',
    entryId: 'sop-01',
    version: '2.4',
    editorName: 'Alex Mercer (Founder)',
    changeSummary: 'Added $4,500 Paid Discovery Sprint pivot and 55% gross margin floor.',
    createdAt: '2026-11-20T14:30:00Z',
  },
  {
    id: 'ver-100',
    entryId: 'sop-01',
    version: '2.3',
    editorName: 'Alex Mercer (Founder)',
    changeSummary: 'Updated enterprise pre-pay discount cap to 7%.',
    createdAt: '2026-09-14T11:00:00Z',
  },
  {
    id: 'ver-201',
    entryId: 'sop-04',
    version: '2.4',
    editorName: 'Marcus Chen (Tech Ops Lead)',
    changeSummary: 'Updated Qdrant HNSW shard replication flags.',
    createdAt: '2026-11-25T09:20:00Z',
  },
];

export const documents: DocumentRecord[] = [
  {
    id: 'doc-01',
    fileName: 'Sales_SOP_v2.4.pdf',
    fileType: 'pdf',
    fileSizeBytes: 428910,
    categoryId: 'cat-sales',
    uploadedBy: 'Alex Mercer (Founder)',
    status: 'ready',
    chunkCount: 14,
    qdrantPointIds: ['pt-sales-01', 'pt-sales-02', 'pt-sales-03'],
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
    qdrantPointIds: ['pt-onb-01', 'pt-onb-02', 'pt-onb-03'],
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
    qdrantPointIds: ['pt-price-01', 'pt-price-02'],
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
    qdrantPointIds: ['pt-dev-01', 'pt-dev-02'],
    createdAt: '2026-11-25T09:20:00Z',
  },
];

export const gaps: GapRecord[] = [
  {
    id: 'gap-01',
    queryText: 'How do we sell AI Automation services?',
    frequency: 14,
    originDepartment: 'Sales',
    requestedBy: 'Jordan Hayes (AE)',
    status: 'unresolved',
    linkedEntryId: null,
    lastAskedAt: '2026-11-27T15:10:00Z',
    createdAt: '2026-11-19T10:00:00Z',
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
    createdAt: '2026-11-21T09:30:00Z',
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
    createdAt: '2026-11-22T14:00:00Z',
  },
];

export const members: MemberRecord[] = [
  {
    id: 'usr-founder-01',
    name: 'Alex Mercer',
    email: 'founder@agencybrain.ai',
    role: 'founder',
    department: 'Executive Ops',
    assignedNodesCount: 18,
    lastActiveEpoch: '2026-11-27T16:50:00Z',
    status: 'active',
  },
  {
    id: 'usr-mgr-01',
    name: 'Elena Vance',
    email: 'elena@agencybrain.ai',
    role: 'manager',
    department: 'Operations',
    assignedNodesCount: 14,
    lastActiveEpoch: '2026-11-27T16:40:00Z',
    status: 'active',
  },
  {
    id: 'usr-eng-01',
    name: 'Marcus Chen',
    email: 'marcus@agencybrain.ai',
    role: 'manager',
    department: 'Engineering',
    assignedNodesCount: 11,
    lastActiveEpoch: '2026-11-27T16:15:00Z',
    status: 'active',
  },
  {
    id: 'usr-mem-01',
    name: 'Jordan Hayes',
    email: 'jordan@agencybrain.ai',
    role: 'member',
    department: 'Sales',
    assignedNodesCount: 4,
    lastActiveEpoch: '2026-11-27T15:30:00Z',
    status: 'active',
  },
  {
    id: 'usr-mem-02',
    name: 'Priya Nair',
    email: 'priya@agencybrain.ai',
    role: 'member',
    department: 'Engineering',
    assignedNodesCount: 6,
    lastActiveEpoch: '2026-11-27T14:55:00Z',
    status: 'active',
  },
  {
    id: 'usr-guest-01',
    name: 'Devon Brooks (Contractor)',
    email: 'devon.contractor@agencybrain.ai',
    role: 'guest',
    department: 'Design Ops',
    assignedNodesCount: 1,
    lastActiveEpoch: '2026-11-26T17:10:00Z',
    status: 'active',
  },
];

export const invites: InviteRecord[] = [
  {
    id: 'inv-01',
    email: 'sarah.tpm@agencybrain.ai',
    role: 'manager',
    department: 'Client Management',
    invitedBy: 'Alex Mercer',
    token: 'inv_tok_98234a',
    status: 'pending',
    createdAt: '2026-11-26T12:00:00Z',
  },
  {
    id: 'inv-02',
    email: 'liam.dev@agencybrain.ai',
    role: 'member',
    department: 'Engineering',
    invitedBy: 'Marcus Chen',
    token: 'inv_tok_77129b',
    status: 'pending',
    createdAt: '2026-11-27T09:30:00Z',
  },
];

export const rbacPolicies: PolicyRecord[] = [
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
    featureContextLabel: 'Taxonomy Adjustments (Create/Delete)',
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
    featureContextLabel: 'Knowledge Gap Provisioning & Assignment',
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
];

export const queryHistory: QueryLogRecord[] = [
  {
    queryId: 'q-101',
    userId: 'usr-mem-01',
    userName: 'Jordan Hayes',
    query: 'How do we handle pricing objections?',
    answer:
      'Per SOP-01 (Sales Objection Handling & Pricing Negotiation Protocol v2.4), never discount our baseline rate card without removing deliverable scope. Execute the 3-step Value Anchor sequence: (1) Acknowledge & Isolate whether price is the sole blocker, (2) Contrast ROI & speed against a $160k+/yr in-house hire, and (3) Pivot to a fixed-scope Paid Discovery & Architecture Sprint ($4,500 over 10 business days). Sales Managers may approve up to a 7% pre-pay discount for 100% upfront wire settlement, provided gross delivery margin stays above the 55% floor.',
    verifiedKnowledgeFound: true,
    confidenceScore: 0.96,
    sources: [
      {
        chunkId: 'chk-sop01-a',
        documentName: 'Sales_SOP_v2.4.pdf',
        entryId: 'sop-01',
        category: 'Sales & Closing',
        version: '2.4',
        snippet: 'Never discount our baseline rate card without removing deliverable scope... Offer to split Phase 1 into a fixed-scope Paid Discovery & Architecture Sprint ($4,500).',
        similarityScore: 0.96,
      },
      {
        chunkId: 'chk-sop03-a',
        documentName: 'Pricing_Guide_2026.docx',
        entryId: 'sop-03',
        category: 'Sales & Closing',
        version: '1.8',
        snippet: 'Tier 1 — Discovery & Architecture Blueprint: $4,500 (2 weeks). Tier 2 — MVP Web Application Build: $18,500 – $35,000.',
        similarityScore: 0.89,
      },
    ],
    latencyMs: 380,
    modelUsed: 'claude-haiku-4-5',
    createdAt: '2026-11-27T14:20:00Z',
  },
  {
    queryId: 'q-102',
    userId: 'usr-mem-02',
    userName: 'Priya Nair',
    query: 'How do we onboard a new web development client?',
    answer:
      'Per SOP-02 (Web Development Client Onboarding Workflow v3.1): At T+0h upon 50% deposit and signed MSA, Supabase Storage is provisioned and finance logs the receipt. At T+12h, the TPM creates #client-[slug]-hq and #ops-[slug]-internal Slack channels, initializes the GitHub repo from the Agency Next.js + Supabase template, and sends the Technical Intake Questionnaire. At T+48h, the Architecture Kickoff Call reviews the 6-week roadmap and sets the Tuesday/Thursday async Loom cadence.',
    verifiedKnowledgeFound: true,
    confidenceScore: 0.98,
    sources: [
      {
        chunkId: 'chk-sop02-a',
        documentName: 'Client_Onboarding_v3.1.pdf',
        entryId: 'sop-02',
        category: 'Client Onboarding',
        version: '3.1',
        snippet: 'T+0 Hours: Contract & Finance Trigger... T+12 Hours: Create external Slack channel #client-[slug]-hq... T+48 Hours: Architecture Kickoff Call.',
        similarityScore: 0.98,
      },
    ],
    latencyMs: 340,
    modelUsed: 'claude-haiku-4-5',
    createdAt: '2026-11-27T15:05:00Z',
  },
  {
    queryId: 'q-103',
    userId: 'usr-mem-01',
    userName: 'Jordan Hayes',
    query: 'How do we sell AI Automation services?',
    answer: 'No verified company knowledge found.',
    verifiedKnowledgeFound: false,
    confidenceScore: 0.0,
    sources: [],
    latencyMs: 120,
    modelUsed: 'guardrail-zero-hallucination',
    createdAt: '2026-11-27T15:10:00Z',
  },
];

// ============================================================================
// RAG RETRIEVAL & STRICT ZERO-HALLUCINATION ENGINE
// ============================================================================

const STOP_WORDS = new Set([
  'how', 'do', 'we', 'what', 'is', 'the', 'our', 'for', 'a', 'an', 'in', 'on',
  'to', 'of', 'and', 'or', 'can', 'you', 'tell', 'me', 'about', 'with', 'are',
  'when', 'where', 'why', 'who', 'should', 'does', 'agency', 'company', 'new',
]);

export function tokenizeQuery(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));
}

export function executeGroundedRAGQuery(params: {
  query: string;
  userRole: RoleTier;
  userId: string;
  userName: string;
  categoryFilter?: string;
  attachedArticleId?: string;
}): {
  log: QueryLogRecord;
  gapLogged?: GapRecord;
} {
  const startTime = Date.now();
  const tokens = tokenizeQuery(params.query);

  // Check if query matches a known unresolved gap or has zero tokens matching verified SOPs
  const accessibleEntries = entries.filter(
    (e) =>
      !e.isDeleted &&
      (params.userRole === 'admin' ||
        params.userRole === 'founder' ||
        e.accessLevel.includes(params.userRole)) &&
      (!params.categoryFilter || e.categoryId === params.categoryFilter)
  );

  const scoredChunks = accessibleEntries
    .map((entry) => {
      const haystackTitle = entry.title.toLowerCase();
      const haystackTags = entry.tags.join(' ').toLowerCase();
      const haystackDesc = entry.description.toLowerCase();
      const haystackContent = entry.content.toLowerCase();

      let matchedTokenCount = 0;
      let rawScore = 0;

      for (const tok of tokens) {
        let hit = false;
        if (haystackTitle.includes(tok)) {
          rawScore += 0.35;
          hit = true;
        }
        if (haystackTags.includes(tok)) {
          rawScore += 0.3;
          hit = true;
        }
        if (haystackDesc.includes(tok)) {
          rawScore += 0.2;
          hit = true;
        }
        if (haystackContent.includes(tok)) {
          rawScore += 0.18;
          hit = true;
        }
        if (hit) matchedTokenCount++;
      }

      // Context-aware attachment boost (Section 8 UI Spec)
      if (params.attachedArticleId && entry.id === params.attachedArticleId) {
        rawScore += 0.45;
        matchedTokenCount = Math.max(matchedTokenCount, 1);
      }

      const coverageRatio = tokens.length > 0 ? matchedTokenCount / tokens.length : 0;
      // Require meaningful token coverage so unrelated questions ("AI automation", "Offboarding", "Redis failover") trigger the zero-hallucination guardrail
      const finalScore = coverageRatio < 0.34 ? 0 : Math.min(0.99, Number((rawScore * coverageRatio + 0.45).toFixed(2)));

      return {
        entry,
        score: finalScore,
        matchedTokenCount,
      };
    })
    .filter((item) => item.score >= 0.55)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  // CRITICAL RULE (Section 8): NEVER HALLUCINATE.
  if (scoredChunks.length === 0) {
    const normalized = params.query.trim().toLowerCase();
    let existingGap = gaps.find((g) => g.queryText.toLowerCase() === normalized);
    if (existingGap) {
      existingGap.frequency += 1;
      existingGap.lastAskedAt = new Date().toISOString();
    } else {
      existingGap = {
        id: `gap-${Date.now()}`,
        queryText: params.query.trim(),
        frequency: 1,
        originDepartment: 'Operations',
        requestedBy: params.userName,
        status: 'unresolved',
        linkedEntryId: null,
        lastAskedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      gaps.unshift(existingGap);
    }

    const log: QueryLogRecord = {
      queryId: `q-${Date.now()}`,
      userId: params.userId,
      userName: params.userName,
      query: params.query,
      answer: 'No verified company knowledge found.',
      verifiedKnowledgeFound: false,
      confidenceScore: 0,
      sources: [],
      latencyMs: Math.max(45, Date.now() - startTime),
      modelUsed: 'guardrail-zero-hallucination',
      createdAt: new Date().toISOString(),
    };
    queryHistory.unshift(log);
    return { log, gapLogged: existingGap };
  }

  // Build grounded response strictly from top retrieved SOP chunks
  const top = scoredChunks[0].entry;
  const sources = scoredChunks.map((sc, idx) => {
    const cleanLines = sc.entry.content
      .split('\n')
      .map((l) => l.replace(/^#+\s*/, '').trim())
      .filter((l) => l.length > 25);
    return {
      chunkId: `chk-${sc.entry.id}-${idx + 1}`,
      documentName: `${sc.entry.title.split(':')[0].replace(/\s+/g, '_')}_v${sc.entry.version}.pdf`,
      entryId: sc.entry.id,
      category: sc.entry.categoryName,
      version: sc.entry.version,
      snippet: cleanLines.slice(0, 2).join(' ') || sc.entry.description,
      similarityScore: sc.score,
    };
  });

  const summaryParagraphs = top.content
    .split('\n')
    .filter((line) => line.trim().length > 0 && !line.startsWith('```'))
    .slice(0, 6)
    .map((line) => line.replace(/^#+\s*/, '• '))
    .join('\n');

  const groundedAnswer = `**[VERIFIED SOURCE: ${top.title} (v${top.version})]**\n\n${top.description}\n\n${summaryParagraphs}\n\n*Grounded across ${sources.length} verified knowledge chunk(s) in [${top.categoryName}].*`;

  const log: QueryLogRecord = {
    queryId: `q-${Date.now()}`,
    userId: params.userId,
    userName: params.userName,
    query: params.query,
    answer: groundedAnswer,
    verifiedKnowledgeFound: true,
    confidenceScore: scoredChunks[0].score,
    sources,
    latencyMs: Math.max(110, Date.now() - startTime),
    modelUsed: 'claude-haiku-4-5',
    createdAt: new Date().toISOString(),
  };
  queryHistory.unshift(log);
  return { log };
}

// ============================================================================
// MATHEMATICAL FORMULAE & KPI CALCULATIONS (SECTION 9 OF UI & FRONTEND SPECS)
// ============================================================================

export function calculateTelemetryKPIs() {
  const activeEntries = entries.filter((e) => !e.isDeleted);
  const unresolvedGaps = gaps.filter((g) => g.status === 'unresolved');
  const N_gap = unresolvedGaps.length;

  // 1. Knowledge Coverage Index (KCI) = sum(C_i * W_i) / (N_gap + sum(C_i))
  let weightedSum = 0;
  let totalArticles = 0;
  for (const cat of categories) {
    const C_i = activeEntries.filter((e) => e.categoryId === cat.categoryId).length;
    const W_i = cat.importanceWeight || 1.0;
    weightedSum += C_i * W_i;
    totalArticles += C_i;
  }
  const kciScore =
    N_gap + totalArticles > 0
      ? Number((weightedSum / (N_gap + totalArticles)).toFixed(2))
      : 0;

  // 2. Team Adoption Velocity (TAV) = U_active * (sum(Read_j) + 5 * sum(Create_j)) / (TotalAccounts * dt)
  const activeUsers = members.filter((m) => m.status === 'active').length;
  const totalAccounts = Math.max(1, members.length + invites.filter((i) => i.status === 'pending').length);
  const totalReads = activeEntries.reduce((acc, e) => acc + e.viewCount, 0);
  const totalCreates = activeEntries.length + versions.length;
  const deltaDays = 30; // 30-day rolling window
  const tavScore = Number(
    ((activeUsers * (totalReads + 5 * totalCreates)) / (totalAccounts * deltaDays)).toFixed(1)
  );

  // 3. Search Degradation Rate (SDR) = (Total Unresolved Failed Searches / Total Executed Queries) * 100%
  const failedQueryEvents = unresolvedGaps.reduce((acc, g) => acc + g.frequency, 0);
  const totalExecutedQueries =
    queryHistory.length + failedQueryEvents + activeEntries.reduce((acc, e) => acc + Math.round(e.viewCount * 0.4), 0);
  const sdrPercentage =
    totalExecutedQueries > 0
      ? Number(((failedQueryEvents / totalExecutedQueries) * 100).toFixed(1))
      : 0;

  // Stale nodes: updated > 30 days ago or validationState === 'degraded'
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const staleNodes = activeEntries.filter(
    (e) => e.validationState === 'degraded' || new Date(e.updatedAt).getTime() < thirtyDaysAgo
  );

  return {
    kciScore,
    tavScore,
    sdrPercentage,
    totalVerifiedNodes: activeEntries.length,
    activeWorkforceCount: activeUsers,
    totalRegisteredAccounts: totalAccounts,
    unresolvedGapCount: N_gap,
    staleNodeCount: staleNodes.length,
    staleNodes,
    totalExecutedQueries,
    failedQueryEvents,
  };
}
