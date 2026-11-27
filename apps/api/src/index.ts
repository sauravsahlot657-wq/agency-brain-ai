import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import {
  authenticateJWT,
  requireRoles,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  RoleTier,
} from './middleware/auth';
import {
  categories,
  entries,
  versions,
  documents,
  gaps,
  members,
  invites,
  rbacPolicies,
  queryHistory,
  executeGroundedRAGQuery,
  calculateTelemetryKPIs,
} from './store/memoryStore';
import {
  getPublicAiConfig,
  updateRuntimeAiConfig,
  generateGroundedFreeAiAnswer,
  FreeAiProvider,
} from './services/freeAiService';

dotenv.config();

const app = express();
const PORT = Number(process.env.API_PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '15mb' }));

// Track login lockout state per email (5 consecutive failed attempts -> 15 min cooldown)
const failedLoginTracker = new Map<string, { attempts: number; lockedUntil: number | null }>();

// Health Check & Active Free AI Model Status
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'OPERATIONAL',
    service: 'Agency Brain AI — Express REST API (Free AI Models Enabled)',
    version: '1.1.0',
    freeAiConfig: getPublicAiConfig(),
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// 3.0 FREE AI MODEL & DYNAMIC API KEY VAULT — /api/config/ai
// ============================================================================

app.get('/api/config/ai', (_req: Request, res: Response) => {
  res.json(getPublicAiConfig());
});

app.post('/api/config/ai', (req: Request, res: Response) => {
  const { apiKey, provider, model } = req.body as {
    apiKey?: string;
    provider?: FreeAiProvider;
    model?: string;
  };
  const updated = updateRuntimeAiConfig({ apiKey, provider, model });
  res.json({
    message: `Free AI configuration updated: [${updated.provider.toUpperCase()} // ${updated.model}]`,
    config: updated,
  });
});

// ============================================================================
// 3.1 AUTH — /api/auth
// ============================================================================

app.post('/api/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email || !password) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const lockInfo = failedLoginTracker.get(normalizedEmail) || { attempts: 0, lockedUntil: null };

  if (lockInfo.lockedUntil && Date.now() < lockInfo.lockedUntil) {
    const remainingSeconds = Math.ceil((lockInfo.lockedUntil - Date.now()) / 1000);
    res.status(429).json({
      error: 'ACCOUNT_LOCKED',
      message: 'Account locked due to 5 consecutive failed authentication attempts.',
      cooldownSeconds: remainingSeconds,
    });
    return;
  }

  // Demo password validation: "invalid" triggers lockout tracking; any other password authenticates
  if (password === 'wrong-password' || password === 'invalid') {
    const nextAttempts = lockInfo.attempts + 1;
    const lockedUntil = nextAttempts >= 5 ? Date.now() + 15 * 60 * 1000 : null;
    failedLoginTracker.set(normalizedEmail, { attempts: nextAttempts, lockedUntil });
    res.status(401).json({
      error: 'INVALID_CREDENTIALS',
      message: `Invalid email or password (${nextAttempts}/5 attempts).`,
      attemptsRemaining: Math.max(0, 5 - nextAttempts),
      lockedUntil,
    });
    return;
  }

  failedLoginTracker.delete(normalizedEmail);
  const member =
    members.find((m) => m.email.toLowerCase() === normalizedEmail) || members[0];

  const payload = {
    id: member.id,
    email: member.email,
    name: member.name,
    role: member.role,
    department: member.department,
    workspaceId: 'ws-agency-01',
  };

  res.json({
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
    user: payload,
  });
});

app.post('/api/auth/signup', (req: Request, res: Response) => {
  const { fullName, email, agencyName, teamSize, subdomain, taxonomyPresets } = req.body;
  if (!fullName || !email || !agencyName || !subdomain) {
    res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'fullName, email, agencyName, and subdomain are required for Founder Onboarding.',
    });
    return;
  }

  const newFounder = {
    id: `usr-${Date.now()}`,
    name: fullName,
    email,
    role: 'founder' as RoleTier,
    department: 'Executive Ops',
    assignedNodesCount: 0,
    lastActiveEpoch: new Date().toISOString(),
    status: 'active' as const,
  };
  members.unshift(newFounder);

  const payload = {
    id: newFounder.id,
    email: newFounder.email,
    name: newFounder.name,
    role: newFounder.role,
    department: newFounder.department,
    workspaceId: `ws-${subdomain}`,
  };

  res.status(201).json({
    message: 'Workspace deployed and Founder profile initialized.',
    workspace: {
      id: payload.workspaceId,
      agencyName,
      teamSize: teamSize || '10-50',
      subdomain,
      taxonomyPresets: taxonomyPresets || ['Sales & Closing', 'Client Onboarding', 'Engineering & DevOps'],
    },
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
    user: payload,
  });
});

app.post('/api/auth/logout', authenticateJWT, (_req: Request, res: Response) => {
  res.json({ message: 'Session token invalidated.' });
});

app.post('/api/auth/refresh', (req: Request, res: Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    res.status(400).json({ error: 'MISSING_REFRESH_TOKEN' });
    return;
  }
  try {
    const payload = verifyRefreshToken(refreshToken);
    res.json({ accessToken: signAccessToken(payload) });
  } catch {
    res.status(401).json({ error: 'INVALID_REFRESH_TOKEN' });
  }
});

app.post(
  '/api/auth/invite',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const { email, emails, role, department } = req.body;
    const emailList: string[] = Array.isArray(emails)
      ? emails
      : email
      ? [email]
      : [];

    if (emailList.length === 0) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'At least one email address is required.' });
      return;
    }

    const createdInvites = emailList.map((addr) => {
      const record = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        email: addr.trim(),
        role: (role || 'member') as RoleTier,
        department: department || 'Operations',
        invitedBy: req.user?.name || 'Alex Mercer',
        token: `inv_tok_${Math.random().toString(36).slice(2, 10)}`,
        status: 'pending' as const,
        createdAt: new Date().toISOString(),
      };
      invites.unshift(record);
      return record;
    });

    res.status(201).json({
      message: `Dispatched ${createdInvites.length} invitation(s) via Resend.`,
      invites: createdInvites,
    });
  }
);

app.post('/api/auth/accept-invite', (req: Request, res: Response) => {
  const { token, fullName } = req.body;
  const invite = invites.find((i) => i.token === token && i.status === 'pending');
  if (!invite) {
    res.status(404).json({ error: 'INVITE_NOT_FOUND_OR_EXPIRED' });
    return;
  }
  invite.status = 'accepted';
  const member = {
    id: `usr-${Date.now()}`,
    name: fullName || invite.email.split('@')[0],
    email: invite.email,
    role: invite.role,
    department: invite.department,
    assignedNodesCount: 0,
    lastActiveEpoch: new Date().toISOString(),
    status: 'active' as const,
  };
  members.push(member);
  res.json({ message: 'Invite accepted and operator profile activated.', member });
});

// ============================================================================
// 3.2 KNOWLEDGE ENTRIES — /api/knowledge
// ============================================================================

app.get('/api/knowledge', authenticateJWT, (req: Request, res: Response) => {
  const { category, tag, status } = req.query as {
    category?: string;
    tag?: string;
    status?: string;
  };
  const userRole = req.user?.role || 'member';

  const filtered = entries.filter((e) => {
    if (e.isDeleted) return false;
    // Enforce RBAC access level check
    if (userRole !== 'admin' && userRole !== 'founder' && !e.accessLevel.includes(userRole)) {
      return false;
    }
    if (category && e.categoryId !== category && e.categoryName.toLowerCase() !== category.toLowerCase()) {
      return false;
    }
    if (tag && !e.tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      return false;
    }
    if (status && e.validationState !== status) {
      return false;
    }
    return true;
  });

  res.json({
    total: filtered.length,
    entries: filtered,
  });
});

app.get('/api/knowledge/:id', authenticateJWT, (req: Request, res: Response) => {
  const entry = entries.find((e) => e.id === req.params.id && !e.isDeleted);
  if (!entry) {
    res.status(404).json({ error: 'ENTRY_NOT_FOUND' });
    return;
  }
  const userRole = req.user?.role || 'member';
  if (userRole !== 'admin' && userRole !== 'founder' && !entry.accessLevel.includes(userRole)) {
    res.status(403).json({
      error: 'RBAC_RESTRICTED_NODE',
      message: `Your role (${userRole}) does not have clearance for category '${entry.categoryName}'.`,
    });
    return;
  }

  entry.viewCount += 1;
  res.json(entry);
});

app.post(
  '/api/knowledge',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager', 'member'),
  (req: Request, res: Response) => {
    const { title, description, content, categoryId, tags, accessLevel, department } = req.body;
    if (!title || !content) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'title and content are required.' });
      return;
    }
    const category = categories.find((c) => c.categoryId === categoryId) || categories[0];

    const newEntry = {
      id: `sop-0${entries.length + 1}`,
      title,
      description: description || content.slice(0, 140),
      content,
      categoryId: category.categoryId,
      categoryName: category.structuralName,
      categoryColorHex: category.layoutThemeHex,
      tags: Array.isArray(tags) ? tags : ['sop'],
      authorId: req.user?.id || 'usr-founder-01',
      authorName: req.user?.name || 'Alex Mercer (Founder)',
      department: department || req.user?.department || 'Operations',
      accessLevel: Array.isArray(accessLevel)
        ? accessLevel
        : (['admin', 'founder', 'manager', 'member'] as RoleTier[]),
      version: '1.0',
      validationState: 'authoritative' as const,
      viewCount: 1,
      helpfulCount: 1,
      notHelpfulCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    entries.unshift(newEntry);
    category.childNodeVolume += 1;

    versions.unshift({
      id: `ver-${Date.now()}`,
      entryId: newEntry.id,
      version: '1.0',
      editorName: newEntry.authorName,
      changeSummary: 'Initial SOP node instantiation and vector embedding dispatch.',
      createdAt: newEntry.createdAt,
    });

    res.status(201).json({
      message: 'Knowledge entry created and queued for Qdrant vector indexing.',
      entry: newEntry,
    });
  }
);

app.put(
  '/api/knowledge/:id',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const entry = entries.find((e) => e.id === req.params.id && !e.isDeleted);
    if (!entry) {
      res.status(404).json({ error: 'ENTRY_NOT_FOUND' });
      return;
    }

    const { title, description, content, tags, changeSummary, validationState } = req.body;
    if (title) entry.title = title;
    if (description) entry.description = description;
    if (content) entry.content = content;
    if (Array.isArray(tags)) entry.tags = tags;
    if (validationState) entry.validationState = validationState;

    const [major, minor] = entry.version.split('.').map(Number);
    entry.version = `${major}.${(minor || 0) + 1}`;
    entry.updatedAt = new Date().toISOString();

    versions.unshift({
      id: `ver-${Date.now()}`,
      entryId: entry.id,
      version: entry.version,
      editorName: req.user?.name || 'Alex Mercer (Founder)',
      changeSummary: changeSummary || `Updated content and re-embedded chunks (v${entry.version})`,
      createdAt: entry.updatedAt,
    });

    res.json({
      message: `Entry updated to v${entry.version} and re-embedding pipeline triggered.`,
      entry,
    });
  }
);

app.patch(
  '/api/knowledge/:id/status',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const entry = entries.find((e) => e.id === req.params.id && !e.isDeleted);
    if (!entry) {
      res.status(404).json({ error: 'ENTRY_NOT_FOUND' });
      return;
    }
    const { validationState } = req.body;
    if (validationState) {
      entry.validationState = validationState;
      entry.updatedAt = new Date().toISOString();
    }
    res.json({ message: 'Entry status updated.', entry });
  }
);

app.delete(
  '/api/knowledge/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const entry = entries.find((e) => e.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'ENTRY_NOT_FOUND' });
      return;
    }
    entry.isDeleted = true;
    res.json({ message: 'Entry soft-deleted and vectors removed from Qdrant.', id: entry.id });
  }
);

app.post('/api/knowledge/:id/feedback', authenticateJWT, (req: Request, res: Response) => {
  const entry = entries.find((e) => e.id === req.params.id && !e.isDeleted);
  if (!entry) {
    res.status(404).json({ error: 'ENTRY_NOT_FOUND' });
    return;
  }
  const { isHelpful, comment } = req.body as { isHelpful?: boolean; comment?: string };
  if (isHelpful) {
    entry.helpfulCount += 1;
  } else {
    entry.notHelpfulCount += 1;
  }

  res.status(201).json({
    message: isHelpful
      ? 'Verification [PASS] recorded.'
      : 'Verification [FAIL] logged with contextual revision into system queue.',
    helpfulCount: entry.helpfulCount,
    notHelpfulCount: entry.notHelpfulCount,
    revisionQueued: !isHelpful && Boolean(comment),
    comment,
  });
});

app.get(
  '/api/knowledge/:id/versions',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const entryVersions = versions.filter((v) => v.entryId === req.params.id);
    res.json({ versions: entryVersions });
  }
);

// ============================================================================
// 3.3 DOCUMENT UPLOAD & INGESTION — /api/documents
// ============================================================================

app.post(
  '/api/documents/upload',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const { fileName, fileType, fileSizeBytes, categoryId, rawTextContent } = req.body;
    if (!fileName) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'fileName is required.' });
      return;
    }

    const ext = (fileType || fileName.split('.').pop() || 'pdf').toLowerCase() as
      | 'pdf'
      | 'docx'
      | 'txt'
      | 'md';
    const estimatedChunks = Math.max(
      2,
      Math.ceil(((rawTextContent?.length || fileSizeBytes || 4800) as number) / 2400)
    );

    const newDoc = {
      id: `doc-${Date.now()}`,
      fileName,
      fileType: (['pdf', 'docx', 'txt', 'md'].includes(ext) ? ext : 'pdf') as
        | 'pdf'
        | 'docx'
        | 'txt'
        | 'md',
      fileSizeBytes: fileSizeBytes || 185400,
      categoryId: categoryId || 'cat-ops',
      uploadedBy: req.user?.name || 'Alex Mercer (Founder)',
      status: 'ready' as const,
      chunkCount: estimatedChunks,
      qdrantPointIds: Array.from({ length: estimatedChunks }, (_, i) => `pt-${Date.now()}-${i + 1}`),
      createdAt: new Date().toISOString(),
    };
    documents.unshift(newDoc);

    // If raw text content was uploaded, also create an indexed Knowledge Entry automatically!
    let createdEntry = null;
    if (rawTextContent && rawTextContent.trim().length > 20) {
      const cat = categories.find((c) => c.categoryId === newDoc.categoryId) || categories[0];
      createdEntry = {
        id: `sop-0${entries.length + 1}`,
        title: `SOP-0${entries.length + 1}: ${fileName.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ')}`,
        description: `Extracted and chunked via LangChain worker (${estimatedChunks} chunks @ 600 tokens / 100 overlap).`,
        content: rawTextContent,
        categoryId: cat.categoryId,
        categoryName: cat.structuralName,
        categoryColorHex: cat.layoutThemeHex,
        tags: ['uploaded', ext, cat.structuralName.toLowerCase().split(' ')[0]],
        authorId: req.user?.id || 'usr-founder-01',
        authorName: req.user?.name || 'Alex Mercer (Founder)',
        department: req.user?.department || 'Operations',
        accessLevel: ['admin', 'founder', 'manager', 'member'] as RoleTier[],
        version: '1.0',
        validationState: 'authoritative' as const,
        viewCount: 1,
        helpfulCount: 1,
        notHelpfulCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      entries.unshift(createdEntry);
      cat.childNodeVolume += 1;
    }

    res.status(201).json({
      message: 'Document extracted, chunked (600 tokens / 100 overlap), embedded, and stored in Qdrant.',
      document: newDoc,
      entry: createdEntry,
    });
  }
);

app.get(
  '/api/documents',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    res.json({ documents });
  }
);

app.get(
  '/api/documents/:id/status',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const doc = documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'DOCUMENT_NOT_FOUND' });
      return;
    }
    res.json({ id: doc.id, fileName: doc.fileName, status: doc.status, chunkCount: doc.chunkCount });
  }
);

app.delete(
  '/api/documents/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const idx = documents.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'DOCUMENT_NOT_FOUND' });
      return;
    }
    const [removed] = documents.splice(idx, 1);
    res.json({
      message: `Document '${removed.fileName}' and ${removed.qdrantPointIds.length} Qdrant vectors deleted.`,
    });
  }
);

app.post(
  '/api/documents/:id/reindex',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const doc = documents.find((d) => d.id === req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'DOCUMENT_NOT_FOUND' });
      return;
    }
    doc.status = 'ready';
    res.json({
      message: `Re-chunked and re-embedded '${doc.fileName}' (${doc.chunkCount} chunks) in Qdrant.`,
      document: doc,
    });
  }
);

// ============================================================================
// 3.4 RAG QUERY / CHAT — /api/query
// ============================================================================

app.post('/api/query', authenticateJWT, async (req: Request, res: Response) => {
  const { query, categoryFilter, attachedArticleId, apiKey, provider, model } = req.body as {
    query?: string;
    categoryFilter?: string;
    attachedArticleId?: string;
    apiKey?: string;
    provider?: FreeAiProvider;
    model?: string;
  };

  if (!query || !query.trim()) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Query string is required.' });
    return;
  }

  // If user passed an API key in the query payload or header, save it in runtime config
  const headerKey = req.headers['x-ai-api-key'] as string | undefined;
  const activeKeyToUse = apiKey || headerKey;
  if (activeKeyToUse || provider || model) {
    updateRuntimeAiConfig({ apiKey: activeKeyToUse, provider, model });
  }

  const { log, gapLogged } = executeGroundedRAGQuery({
    query: query.trim(),
    userRole: req.user?.role || 'member',
    userId: req.user?.id || 'usr-founder-01',
    userName: req.user?.name || 'Alex Mercer',
    categoryFilter,
    attachedArticleId,
  });

  // If verified knowledge chunks were retrieved and a Free AI API key is configured, synthesize via the live Free AI LLM!
  if (log.verifiedKnowledgeFound && log.sources.length > 0) {
    const contextChunksText = log.sources
      .map(
        (s, idx) =>
          `[Chunk ${idx + 1} | Document: ${s.documentName} | Category: ${s.category} | Version: v${s.version}]\n${s.snippet}`
      )
      .join('\n\n');

    const aiResult = await generateGroundedFreeAiAnswer({
      query: query.trim(),
      contextChunksText,
      overrideApiKey: activeKeyToUse,
      overrideProvider: provider,
      overrideModel: model,
    });

    if (aiResult.liveApiCalled && aiResult.answer) {
      log.answer = aiResult.answer;
    }
    log.modelUsed = aiResult.modelUsed;
  }

  res.json({
    ...log,
    gapLoggedId: gapLogged?.id,
  });
});

app.post('/api/query/stream', authenticateJWT, async (req: Request, res: Response) => {
  const { query, categoryFilter, attachedArticleId, apiKey, provider, model } = req.body as {
    query?: string;
    categoryFilter?: string;
    attachedArticleId?: string;
    apiKey?: string;
    provider?: FreeAiProvider;
    model?: string;
  };

  if (!query || !query.trim()) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Query string is required.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const { log, gapLogged } = executeGroundedRAGQuery({
    query: query.trim(),
    userRole: req.user?.role || 'member',
    userId: req.user?.id || 'usr-founder-01',
    userName: req.user?.name || 'Alex Mercer',
    categoryFilter,
    attachedArticleId,
  });

  if (log.verifiedKnowledgeFound && log.sources.length > 0) {
    const contextChunksText = log.sources
      .map(
        (s, idx) =>
          `[Chunk ${idx + 1} | Document: ${s.documentName} | Category: ${s.category} | Version: v${s.version}]\n${s.snippet}`
      )
      .join('\n\n');

    const aiResult = await generateGroundedFreeAiAnswer({
      query: query.trim(),
      contextChunksText,
      overrideApiKey: apiKey,
      overrideProvider: provider,
      overrideModel: model,
    });

    if (aiResult.liveApiCalled && aiResult.answer) {
      log.answer = aiResult.answer;
    }
    log.modelUsed = aiResult.modelUsed;
  }

  const words = log.answer.split(' ');
  let idx = 0;

  const interval = setInterval(() => {
    if (idx < words.length) {
      const tokenChunk = words.slice(idx, idx + 4).join(' ') + ' ';
      res.write(`data: ${JSON.stringify({ type: 'token', content: tokenChunk })}\n\n`);
      idx += 4;
    } else {
      clearInterval(interval);
      res.write(
        `data: ${JSON.stringify({
          type: 'complete',
          payload: { ...log, gapLoggedId: gapLogged?.id },
        })}\n\n`
      );
      res.end();
    }
  }, 25);
});

app.get('/api/query/history', authenticateJWT, (req: Request, res: Response) => {
  const userQueries = queryHistory.filter((q) => q.userId === req.user?.id);
  res.json({ history: userQueries.length > 0 ? userQueries : queryHistory });
});

app.get(
  '/api/query/history/all',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    res.json({ history: queryHistory });
  }
);

// ============================================================================
// 3.5 KNOWLEDGE GAPS — /api/gaps
// ============================================================================

app.get(
  '/api/gaps',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    const sorted = [...gaps].sort((a, b) => b.frequency - a.frequency);
    res.json({ gaps: sorted });
  }
);

app.post('/api/gaps', authenticateJWT, (req: Request, res: Response) => {
  const { queryText, originDepartment } = req.body as {
    queryText?: string;
    originDepartment?: string;
  };
  if (!queryText || !queryText.trim()) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: 'queryText is required.' });
    return;
  }

  const normalized = queryText.trim().toLowerCase();
  const existing = gaps.find((g) => g.queryText.toLowerCase() === normalized);
  if (existing) {
    existing.frequency += 1;
    existing.lastAskedAt = new Date().toISOString();
    res.json({ message: 'Knowledge gap frequency incremented.', gap: existing });
    return;
  }

  const newGap = {
    id: `gap-${Date.now()}`,
    queryText: queryText.trim(),
    frequency: 1,
    originDepartment: originDepartment || req.user?.department || 'Operations',
    requestedBy: req.user?.name || 'System Operator',
    status: 'unresolved' as const,
    linkedEntryId: null,
    lastAskedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
  };
  gaps.unshift(newGap);
  res.status(201).json({ message: 'Unanswered query logged to Knowledge Gap Matrix.', gap: newGap });
});

app.patch(
  '/api/gaps/:id/resolve',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const gap = gaps.find((g) => g.id === req.params.id);
    if (!gap) {
      res.status(404).json({ error: 'GAP_NOT_FOUND' });
      return;
    }
    gap.status = 'resolved';
    gap.linkedEntryId = req.body.linkedEntryId || null;
    res.json({
      message: 'Knowledge gap marked resolved and original searchers notified via Resend.',
      gap,
    });
  }
);

app.post(
  '/api/gaps/:id/create-entry',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const gap = gaps.find((g) => g.id === req.params.id);
    if (!gap) {
      res.status(404).json({ error: 'GAP_NOT_FOUND' });
      return;
    }

    const targetCat =
      categories.find((c) =>
        c.structuralName.toLowerCase().includes(gap.originDepartment.toLowerCase())
      ) || categories[0];

    const draftEntry = {
      id: `sop-0${entries.length + 1}`,
      title: `SOP-0${entries.length + 1}: ${gap.queryText.replace(/\?$/, '')}`,
      description: `Auto-populated SOP draft resolving high-frequency Knowledge Gap (${gap.frequency} queries from ${gap.originDepartment}).`,
      content: `# 1. Operational Objective\nThis Standard Operating Procedure resolves the knowledge gap: **"${gap.queryText}"**.\n\n# 2. Execution Checklist\n1. Define deterministic prerequisites and owner accountability.\n2. Execute validation protocol and quality gates.\n3. Log verification status in the Agency Brain console.\n\n# 3. Escalation & Exceptions\nRoute non-standard edge cases to the ${gap.originDepartment} Lead.`,
      categoryId: targetCat.categoryId,
      categoryName: targetCat.structuralName,
      categoryColorHex: targetCat.layoutThemeHex,
      tags: ['gap-resolved', gap.originDepartment.toLowerCase(), 'sop'],
      authorId: req.user?.id || 'usr-founder-01',
      authorName: req.user?.name || 'Alex Mercer (Founder)',
      department: gap.originDepartment,
      accessLevel: ['admin', 'founder', 'manager', 'member'] as RoleTier[],
      version: '1.0',
      validationState: 'authoritative' as const,
      viewCount: 1,
      helpfulCount: 1,
      notHelpfulCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    entries.unshift(draftEntry);
    targetCat.childNodeVolume += 1;
    gap.status = 'resolved';
    gap.linkedEntryId = draftEntry.id;

    res.status(201).json({
      message: 'Knowledge gap converted into authoritative SOP node and search index updated.',
      gap,
      entry: draftEntry,
    });
  }
);

app.delete(
  '/api/gaps/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const idx = gaps.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'GAP_NOT_FOUND' });
      return;
    }
    const [removed] = gaps.splice(idx, 1);
    res.json({ message: 'Knowledge gap dismissed.', gap: removed });
  }
);

// ============================================================================
// 3.6 CATEGORIES — /api/categories
// ============================================================================

app.get('/api/categories', authenticateJWT, (_req: Request, res: Response) => {
  const enriched = categories
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((cat) => ({
      ...cat,
      childNodeVolume: entries.filter((e) => !e.isDeleted && e.categoryId === cat.categoryId).length,
    }));
  res.json({ categories: enriched });
});

app.post(
  '/api/categories',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const { structuralName, glyphIdentifier, layoutThemeHex, gatekeeperRoles, parentId, importanceWeight } =
      req.body;
    if (!structuralName) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: 'structuralName is required.' });
      return;
    }

    const newCat = {
      categoryId: `cat-${Date.now()}`,
      structuralName,
      glyphIdentifier: glyphIdentifier || 'NODE_CLUSTER',
      childNodeVolume: 0,
      layoutThemeHex: layoutThemeHex || '#10b981',
      gatekeeperRoles: Array.isArray(gatekeeperRoles)
        ? gatekeeperRoles
        : (['admin', 'founder', 'manager', 'member'] as RoleTier[]),
      parentId: parentId || null,
      importanceWeight: Number(importanceWeight || 1.2),
      sortOrder: categories.length + 1,
    };
    categories.push(newCat);
    res.status(201).json({ message: 'Taxonomy node created.', category: newCat });
  }
);

app.put(
  '/api/categories/:id',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (req: Request, res: Response) => {
    const cat = categories.find((c) => c.categoryId === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });
      return;
    }
    const { structuralName, layoutThemeHex, gatekeeperRoles, importanceWeight } = req.body;
    if (structuralName) cat.structuralName = structuralName;
    if (layoutThemeHex) cat.layoutThemeHex = layoutThemeHex;
    if (Array.isArray(gatekeeperRoles)) cat.gatekeeperRoles = gatekeeperRoles;
    if (importanceWeight !== undefined) cat.importanceWeight = Number(importanceWeight);
    res.json({ message: 'Taxonomy node updated.', category: cat });
  }
);

app.delete(
  '/api/categories/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const hasEntries = entries.some((e) => !e.isDeleted && e.categoryId === req.params.id);
    if (hasEntries) {
      res.status(409).json({
        error: 'CATEGORY_NOT_EMPTY',
        message: 'Deletion blocked: active knowledge entries exist inside this taxonomy node.',
      });
      return;
    }
    const idx = categories.findIndex((c) => c.categoryId === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'CATEGORY_NOT_FOUND' });
      return;
    }
    categories.splice(idx, 1);
    res.json({ message: 'Taxonomy node removed.' });
  }
);

app.patch(
  '/api/categories/reorder',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const { orderedIds } = req.body as { orderedIds?: string[] };
    if (Array.isArray(orderedIds)) {
      orderedIds.forEach((id, idx) => {
        const cat = categories.find((c) => c.categoryId === id);
        if (cat) cat.sortOrder = idx + 1;
      });
    }
    res.json({ message: 'Taxonomy order committed.', categories });
  }
);

// ============================================================================
// 3.7 TEAM & RBAC — /api/team
// ============================================================================

app.get(
  '/api/team/members',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    res.json({ members });
  }
);

app.patch(
  '/api/team/members/:id/role',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const member = members.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'MEMBER_NOT_FOUND' });
      return;
    }
    const { role } = req.body as { role?: RoleTier };
    if (role) member.role = role;
    res.json({ message: `Operator role updated to ${member.role}.`, member });
  }
);

app.delete(
  '/api/team/members/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const idx = members.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'MEMBER_NOT_FOUND' });
      return;
    }
    const [removed] = members.splice(idx, 1);
    res.json({ message: `Operator ${removed.name} removed from workspace.` });
  }
);

app.get(
  '/api/team/invites',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (_req: Request, res: Response) => {
    res.json({ invites });
  }
);

app.delete(
  '/api/team/invites/:id',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const invite = invites.find((i) => i.id === req.params.id);
    if (!invite) {
      res.status(404).json({ error: 'INVITE_NOT_FOUND' });
      return;
    }
    invite.status = 'revoked';
    res.json({ message: 'Invitation token revoked.', invite });
  }
);

app.get('/api/team/policies', authenticateJWT, (_req: Request, res: Response) => {
  res.json({ policies: rbacPolicies });
});

app.put(
  '/api/team/policies',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (req: Request, res: Response) => {
    const { policies } = req.body;
    if (Array.isArray(policies)) {
      rbacPolicies.splice(0, rbacPolicies.length, ...policies);
    }
    res.json({ message: 'Granular Feature-Gate Access Control Matrix synced.', policies: rbacPolicies });
  }
);

// ============================================================================
// 3.8 ANALYTICS — /api/analytics
// ============================================================================

app.get(
  '/api/analytics/overview',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    const kpis = calculateTelemetryKPIs();
    res.json(kpis);
  }
);

app.get(
  '/api/analytics/queries',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    const kpis = calculateTelemetryKPIs();
    res.json({
      sdrPercentage: kpis.sdrPercentage,
      totalExecutedQueries: kpis.totalExecutedQueries,
      failedQueryEvents: kpis.failedQueryEvents,
      dailyDistribution: [
        { timestampDay: 'MON', metricValue: 42 },
        { timestampDay: 'TUE', metricValue: 58 },
        { timestampDay: 'WED', metricValue: 64 },
        { timestampDay: 'THU', metricValue: 51 },
        { timestampDay: 'FRI', metricValue: 79 },
        { timestampDay: 'SAT', metricValue: 24 },
        { timestampDay: 'SUN', metricValue: 31 },
      ],
      topTerms: [
        { term: 'pricing objections', count: 38, resolved: true },
        { term: 'client onboarding checklist', count: 34, resolved: true },
        { term: 'qdrant replica provisioning', count: 22, resolved: true },
        { term: 'ai automation services', count: 14, resolved: false },
        { term: 'client offboarding protocol', count: 9, resolved: false },
      ],
    });
  }
);

app.get(
  '/api/analytics/content',
  authenticateJWT,
  requireRoles('admin', 'founder', 'manager'),
  (_req: Request, res: Response) => {
    const kpis = calculateTelemetryKPIs();
    const mostViewed = entries
      .filter((e) => !e.isDeleted)
      .slice()
      .sort((a, b) => b.viewCount - a.viewCount);
    res.json({
      mostViewed,
      staleNodes: kpis.staleNodes,
    });
  }
);

app.get(
  '/api/analytics/adoption',
  authenticateJWT,
  requireRoles('admin', 'founder'),
  (_req: Request, res: Response) => {
    const kpis = calculateTelemetryKPIs();
    res.json({
      tavScore: kpis.tavScore,
      activeWorkforceCount: kpis.activeWorkforceCount,
      totalRegisteredAccounts: kpis.totalRegisteredAccounts,
      departmentBreakdown: [
        { department: 'Sales', adoptionRate: 96, activeOperators: 4 },
        { department: 'Engineering', adoptionRate: 94, activeOperators: 6 },
        { department: 'Operations', adoptionRate: 100, activeOperators: 5 },
        { department: 'Client Management', adoptionRate: 88, activeOperators: 3 },
      ],
    });
  }
);

// ============================================================================
// 3.9 SEARCH — /api/search (SYNTACTICAL & SEMANTIC TERMINAL)
// ============================================================================

app.get('/api/search', authenticateJWT, (req: Request, res: Response) => {
  const rawQ = ((req.query.q as string) || '').trim();
  const categoryParam = (req.query.category as string) || '';
  const tagParam = (req.query.tag as string) || '';
  const userRole = req.user?.role || 'member';

  // Parse prefix modifiers from Section 3.G of Agency_Brain_AI_UI.pdf:
  // e.g., cat:devops owner:marcus tag:pricing query:"redis setup"
  let catPrefix = categoryParam;
  let ownerPrefix = '';
  let tagPrefix = tagParam;
  let cleanText = rawQ;

  const catMatch = cleanText.match(/cat:([a-zA-Z0-9_-]+)/i);
  if (catMatch) {
    catPrefix = catMatch[1].toLowerCase();
    cleanText = cleanText.replace(catMatch[0], '').trim();
  }
  const ownerMatch = cleanText.match(/owner:([a-zA-Z0-9_-]+)/i);
  if (ownerMatch) {
    ownerPrefix = ownerMatch[1].toLowerCase();
    cleanText = cleanText.replace(ownerMatch[0], '').trim();
  }
  const tagMatch = cleanText.match(/tag:([a-zA-Z0-9_-]+)/i);
  if (tagMatch) {
    tagPrefix = tagMatch[1].toLowerCase();
    cleanText = cleanText.replace(tagMatch[0], '').trim();
  }
  const quotedQuery = cleanText.match(/query:"([^"]+)"/i);
  if (quotedQuery) {
    cleanText = quotedQuery[1].trim();
  }

  const results = entries
    .filter((e) => {
      if (e.isDeleted) return false;
      if (userRole !== 'admin' && userRole !== 'founder' && !e.accessLevel.includes(userRole)) {
        return false;
      }
      if (
        catPrefix &&
        !e.categoryId.toLowerCase().includes(catPrefix) &&
        !e.categoryName.toLowerCase().includes(catPrefix) &&
        !e.department.toLowerCase().includes(catPrefix)
      ) {
        return false;
      }
      if (ownerPrefix && !e.authorName.toLowerCase().includes(ownerPrefix)) {
        return false;
      }
      if (tagPrefix && !e.tags.some((t) => t.toLowerCase().includes(tagPrefix))) {
        return false;
      }
      if (!cleanText) return true;
      const needle = cleanText.toLowerCase();
      return (
        e.title.toLowerCase().includes(needle) ||
        e.description.toLowerCase().includes(needle) ||
        e.content.toLowerCase().includes(needle) ||
        e.tags.some((t) => t.toLowerCase().includes(needle))
      );
    })
    .map((e) => ({
      ...e,
      systemFilePath: `/workspace/kb/${e.department.toLowerCase().replace(/\s+/g, '-')}/${e.id}.md`,
      snippet: e.description,
    }));

  res.json({
    query: rawQ,
    parsedModifiers: { catPrefix, ownerPrefix, tagPrefix, cleanText },
    totalHits: results.length,
    results,
  });
});

app.get('/api/search/semantic', authenticateJWT, (req: Request, res: Response) => {
  const q = ((req.query.q as string) || '').trim();
  if (!q) {
    res.json({ totalHits: 0, results: [] });
    return;
  }
  const { log, gapLogged } = executeGroundedRAGQuery({
    query: q,
    userRole: req.user?.role || 'member',
    userId: req.user?.id || 'usr-founder-01',
    userName: req.user?.name || 'Alex Mercer',
  });
  res.json({
    query: q,
    verifiedKnowledgeFound: log.verifiedKnowledgeFound,
    confidenceScore: log.confidenceScore,
    sources: log.sources,
    gapLoggedId: gapLogged?.id,
  });
});

app.listen(PORT, () => {
  console.log(`[AGENCY_BRAIN_API] Express REST Server listening on http://localhost:${PORT}/api`);
});

export default app;
