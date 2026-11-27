-- ============================================================================
-- AGENCY BRAIN AI — SUPABASE POSTGRES SCHEMA, FULL-TEXT SEARCH & RLS POLICIES
-- Migration: 001_initial_schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE role_tier AS ENUM ('admin', 'founder', 'manager', 'member', 'guest');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE permission_state AS ENUM ('GRANTED', 'RESTRICTED', 'APPROVAL_REQ');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE validation_state AS ENUM ('authoritative', 'degraded', 'unverified');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE doc_processing_status AS ENUM ('queued', 'indexing', 'ready', 'failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE gap_resolution_status AS ENUM ('unresolved', 'draft_created', 'resolved', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. WORKSPACES
CREATE TABLE IF NOT EXISTS workspaces (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  subdomain TEXT UNIQUE NOT NULL,
  team_size TEXT DEFAULT '10-50',
  custom_domain TEXT,
  cname_verified BOOLEAN DEFAULT FALSE,
  branding_manifest JSONB DEFAULT '{"primaryHex": "#4f46e5", "accentHex": "#10b981", "themeMode": "matrix-dark"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. USERS / OPERATORS
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  full_name TEXT NOT NULL,
  role role_tier NOT NULL DEFAULT 'member',
  department TEXT NOT NULL DEFAULT 'Operations',
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. TEAM INVITES
CREATE TABLE IF NOT EXISTS team_invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role role_tier NOT NULL DEFAULT 'member',
  department TEXT NOT NULL DEFAULT 'Operations',
  token TEXT UNIQUE NOT NULL,
  invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. CATEGORIES (TAXONOMY)
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  structural_name TEXT NOT NULL,
  glyph_identifier TEXT NOT NULL DEFAULT 'TERMINAL',
  layout_theme_hex TEXT NOT NULL DEFAULT '#4f46e5',
  importance_weight NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  sort_order INTEGER NOT NULL DEFAULT 0,
  gatekeeper_roles role_tier[] NOT NULL DEFAULT ARRAY['admin','founder','manager','member','guest']::role_tier[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. KNOWLEDGE ENTRIES (SOP NODES)
CREATE TABLE IF NOT EXISTS knowledge_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  author_id UUID REFERENCES users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL DEFAULT 'System Operator',
  department TEXT NOT NULL DEFAULT 'Operations',
  access_level role_tier[] NOT NULL DEFAULT ARRAY['admin','founder','manager','member']::role_tier[],
  version TEXT NOT NULL DEFAULT '1.0',
  validation_state validation_state NOT NULL DEFAULT 'authoritative',
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  view_count INTEGER NOT NULL DEFAULT 0,
  helpful_count INTEGER NOT NULL DEFAULT 0,
  not_helpful_count INTEGER NOT NULL DEFAULT 0,
  search_vector TSVECTOR,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Automatic Full-Text Search (tsvector) Trigger for Phase 1 Keyword Search
CREATE OR REPLACE FUNCTION knowledge_entries_search_trigger() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.tags, ' '), '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.content, '')), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tsvector_update_trigger ON knowledge_entries;
CREATE TRIGGER tsvector_update_trigger
  BEFORE INSERT OR UPDATE ON knowledge_entries
  FOR EACH ROW EXECUTE FUNCTION knowledge_entries_search_trigger();

CREATE INDEX IF NOT EXISTS idx_knowledge_entries_fts ON knowledge_entries USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_tags ON knowledge_entries USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_knowledge_entries_category ON knowledge_entries (category_id);

-- 7. KNOWLEDGE VERSIONS
CREATE TABLE IF NOT EXISTS knowledge_versions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_id UUID NOT NULL REFERENCES knowledge_entries(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  content_snapshot TEXT NOT NULL,
  editor_name TEXT NOT NULL,
  change_summary TEXT NOT NULL DEFAULT 'Structural revision committed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ARTICLE FEEDBACK ([PASS / FAIL] + REVISION QUEUE)
CREATE TABLE IF NOT EXISTS entry_feedback (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entry_id UUID NOT NULL REFERENCES knowledge_entries(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  is_helpful BOOLEAN NOT NULL,
  comment TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. SOURCE DOCUMENTS (UPLOADED PDFs, DOCX, TXT, MD)
CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'docx', 'txt', 'md')),
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  storage_path TEXT NOT NULL,
  status doc_processing_status NOT NULL DEFAULT 'queued',
  chunk_count INTEGER NOT NULL DEFAULT 0,
  qdrant_point_ids TEXT[] NOT NULL DEFAULT '{}',
  error_message TEXT,
  uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. RAG QUERIES & TELEMETRY LOGS
CREATE TABLE IF NOT EXISTS queries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  query_text TEXT NOT NULL,
  verified_knowledge_found BOOLEAN NOT NULL DEFAULT TRUE,
  confidence_score NUMERIC(4,3) NOT NULL DEFAULT 0.000,
  answer_text TEXT,
  sources_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  model_used TEXT NOT NULL DEFAULT 'claude-haiku-4-5',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. KNOWLEDGE GAPS (CLOSED-LOOP MISSING KNOWLEDGE QUEUE)
CREATE TABLE IF NOT EXISTS knowledge_gaps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  query_text TEXT NOT NULL,
  normalized_query TEXT NOT NULL,
  frequency INTEGER NOT NULL DEFAULT 1,
  origin_department TEXT NOT NULL DEFAULT 'Operations',
  requested_by UUID REFERENCES users(id) ON DELETE SET NULL,
  status gap_resolution_status NOT NULL DEFAULT 'unresolved',
  linked_entry_id UUID REFERENCES knowledge_entries(id) ON DELETE SET NULL,
  last_asked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, normalized_query)
);

-- 12. RBAC POLICY MATRIX
CREATE TABLE IF NOT EXISTS rbac_policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  feature_context_label TEXT NOT NULL,
  admin_perm permission_state NOT NULL DEFAULT 'GRANTED',
  manager_perm permission_state NOT NULL DEFAULT 'GRANTED',
  member_perm permission_state NOT NULL DEFAULT 'RESTRICTED',
  guest_perm permission_state NOT NULL DEFAULT 'RESTRICTED',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(workspace_id, feature_key)
);

-- 13. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE queries ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_gaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE rbac_policies ENABLE ROW LEVEL SECURITY;

-- Policy helper: Check current authenticated user's role in workspace
CREATE OR REPLACE FUNCTION current_user_role() RETURNS role_tier AS $$
  SELECT role FROM users WHERE id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER;

-- Knowledge Entries RLS: Users can only read entries whose access_level contains their role
CREATE POLICY knowledge_read_policy ON knowledge_entries
  FOR SELECT USING (
    is_deleted = FALSE AND (
      current_user_role() IN ('admin', 'founder') OR
      current_user_role() = ANY(access_level)
    )
  );

-- Knowledge Entries Write RLS: Only admin, founder, manager, or member (with approval) can insert/update
CREATE POLICY knowledge_write_policy ON knowledge_entries
  FOR ALL USING (
    current_user_role() IN ('admin', 'founder', 'manager')
  );

-- Categories Write RLS: Only admin, founder, manager
CREATE POLICY categories_write_policy ON categories
  FOR ALL USING (
    current_user_role() IN ('admin', 'founder', 'manager')
  );
