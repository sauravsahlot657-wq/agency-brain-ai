// ============================================================================
// CONSOLIDATED RIGID TYPESCRIPT STRUCTURAL INTERFACE SHEETS
// Aligned with Section 6 & 10 of Agency_Brain_AI_UI.pdf
// ============================================================================

export type RoleTier = 'admin' | 'founder' | 'manager' | 'member' | 'guest';

export type PermissionState = 'GRANTED' | 'RESTRICTED' | 'APPROVAL_REQ';

export type ValidationState = 'authoritative' | 'degraded' | 'unverified';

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

export interface SOPArticleNode {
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

export interface KnowledgeGapNode {
  id: string;
  queryText: string;
  frequency: number;
  originDepartment: string;
  requestedBy: string;
  status: 'unresolved' | 'draft_created' | 'resolved' | 'dismissed';
  linkedEntryId: string | null;
  lastAskedAt: string;
}

export interface SourceDocumentNode {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'md';
  fileSizeBytes: number;
  categoryId: string;
  uploadedBy: string;
  status: 'queued' | 'indexing' | 'ready' | 'failed';
  chunkCount: number;
  createdAt: string;
}

export interface OperatorRecord {
  id: string;
  name: string;
  email: string;
  role: RoleTier;
  department: string;
  assignedNodesCount: number;
  lastActiveEpoch: string;
  status: 'active' | 'pending';
}

export interface InviteTokenRecord {
  id: string;
  email: string;
  role: RoleTier;
  department: string;
  invitedBy: string;
  token: string;
  status: 'pending' | 'accepted' | 'revoked';
  createdAt: string;
}

export interface PolicyMatrixRow {
  featureKey: string;
  featureContextLabel: string;
  admin: PermissionState;
  manager: PermissionState;
  member: PermissionState;
  guest: PermissionState;
}

export interface RAGMessage {
  id: string;
  role: 'operator' | 'assistant';
  text: string;
  verifiedKnowledgeFound?: boolean;
  confidenceScore?: number;
  sources?: Array<{
    chunkId: string;
    documentName: string;
    entryId: string;
    category: string;
    version: string;
    snippet: string;
    similarityScore: number;
  }>;
  gapLoggedId?: string;
  timestamp: string;
}
