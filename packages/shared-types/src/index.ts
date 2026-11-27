// ============================================================================
// AGENCY BRAIN AI — CONSOLIDATED RIGID TYPESCRIPT STRUCTURAL INTERFACE SHEETS
// Aligned with Agency_Brain_AI_UI.pdf & Agency_Brain_AI_API_Backend_Spec.pdf
// ============================================================================

export type RoleTier = 'admin' | 'founder' | 'manager' | 'member' | 'guest';

export type PermissionState = 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';

export type ValidationState = 'authoritative' | 'degraded' | 'unverified';

export type DocumentProcessingStatus = 'queued' | 'indexing' | 'ready' | 'failed';

export type GapResolutionStatus = 'unresolved' | 'draft_created' | 'resolved' | 'dismissed';

// --- Section 6 UI Blueprint: Atomic Component Interfaces ---

export interface CommandBarProps {
  activeQueryString: string;
  onQueryStringModification: (newTextString: string) => void;
  syntaxFilters: {
    categoryNodeId?: string;
    authorProfileId?: string;
    activeTags?: string[];
  };
  terminalShortcutHint?: string; // Standard default mapping initializes to "Cmd+K"
  isNetworkProcessing: boolean;
}

export interface IndexNodeCardProps {
  nodeId: string;
  nodeTitle: string;
  abstractSnippet: string;
  taxonomyContext: {
    Label: string;
    visualColorHex: string;
  };
  assignedTags: string[];
  lastModifiedEpoch: string;
  aggregateReadCount: number;
  validationState: ValidationState;
}

export interface TaxonomyCellProps {
  categoryId: string;
  structuralName: string;
  glyphIdentifier: string;
  childNodeVolume: number;
  layoutThemeHex: string;
  gatekeeperRoles: RoleTier[];
  parentId?: string | null;
  importanceWeight?: number;
}

export interface TelemetryModuleProps {
  telemetryTitle: string;
  currentValue: string | number;
  historicalDeltaValue: number; // Rendered output format example: +12.4
  temporalContextLabel: string;
  historicalChartSeries?: Array<{
    timestampDay: string;
    metricValue: number;
  }>;
}

// --- Core Domain Models ---

export interface KnowledgeEntry {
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
  validationState: ValidationState;
  viewCount: number;
  helpfulCount: number;
  notHelpfulCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeVersionRecord {
  id: string;
  entryId: string;
  version: string;
  editorName: string;
  changeSummary: string;
  createdAt: string;
}

export interface SourceDocumentRecord {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'md';
  fileSizeBytes: number;
  categoryId: string;
  uploadedBy: string;
  status: DocumentProcessingStatus;
  chunkCount: number;
  qdrantPointIds: string[];
  createdAt: string;
}

export interface KnowledgeGapRecord {
  id: string;
  queryText: string;
  frequency: number;
  originDepartment: string;
  requestedBy: string;
  status: GapResolutionStatus;
  linkedEntryId?: string | null;
  lastAskedAt: string;
  createdAt: string;
}

export interface OperatorProfile {
  id: string;
  name: string;
  email: string;
  role: RoleTier;
  department: string;
  assignedNodesCount: number;
  lastActiveEpoch: string;
  status: 'active' | 'pending';
}

export interface RBACPolicyRow {
  featureKey: string;
  featureContextLabel: string;
  admin: PermissionState;
  manager: PermissionState;
  member: PermissionState;
  guest: PermissionState;
}

// --- RAG Query & Citation Interfaces ---

export interface SourceCitation {
  chunkId: string;
  documentName: string;
  entryId?: string;
  category: string;
  version: string;
  snippet: string;
  similarityScore: number;
}

export interface RAGQueryRequest {
  query: string;
  categoryFilter?: string;
  tagsFilter?: string[];
  attachedArticleId?: string;
  attachedArticleContext?: string;
}

export interface RAGQueryResponse {
  queryId: string;
  query: string;
  answer: string;
  verifiedKnowledgeFound: boolean;
  confidenceScore: number;
  sources: SourceCitation[];
  gapLoggedId?: string;
  latencyMs: number;
  modelUsed: string;
}

// --- Mathematical Telemetry & KPI Interfaces (Section 9) ---

export interface AnalyticsOverviewKPIs {
  kciScore: number; // Knowledge Coverage Index: sum(C_i * W_i) / (N_gap + sum(C_i))
  tavScore: number; // Team Adoption Velocity: U_active * (sum(Read) + 5*sum(Create)) / (TotalAccounts * dt)
  sdrPercentage: number; // Search Degradation Rate: (Unresolved Failed Searches / Total Queries) * 100
  totalVerifiedNodes: number;
  activeWorkforceCount: number;
  totalRegisteredAccounts: number;
  unresolvedGapCount: number;
  staleNodeCount: number;
}
