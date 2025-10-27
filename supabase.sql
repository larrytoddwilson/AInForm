-- AInForm Database Schema
-- Enable pgvector extension for embeddings storage and similarity search
-- Run this SQL in your Supabase SQL Editor

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Drop existing tables if they exist (for development)
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS responses CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS chunks CASCADE;
DROP TABLE IF EXISTS knowledge_sources CASCADE;
DROP TABLE IF EXISTS forms CASCADE;

-- Forms table: stores conversational form definitions
CREATE TABLE forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  purpose TEXT NOT NULL, -- What this form is trying to collect/achieve
  config JSONB NOT NULL DEFAULT '{}', -- Form configuration including required/optional slots
  tone TEXT NOT NULL DEFAULT 'friendly', -- Conversation tone (friendly, professional, casual, etc.)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE forms IS 'Conversational form definitions with purpose and slot configuration';
COMMENT ON COLUMN forms.config IS 'JSON containing required_slots, optional_slots arrays and other form settings';
COMMENT ON COLUMN forms.tone IS 'Conversation tone to guide the AI assistant';

-- Knowledge sources table: tracks ingested content sources
CREATE TABLE knowledge_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('snippet', 'file', 'url')),
  title TEXT NOT NULL,
  url TEXT, -- For URL type sources, stores the original URL
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  metadata JSONB DEFAULT '{}', -- Additional metadata (file size, mime type, fetch time, etc.)
  error TEXT, -- Error message if status is 'failed'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

COMMENT ON TABLE knowledge_sources IS 'Tracks ingested content sources (snippets, files, URLs) per form';
COMMENT ON COLUMN knowledge_sources.status IS 'Ingestion status: pending, processing, completed, or failed';

CREATE INDEX idx_knowledge_sources_form_id ON knowledge_sources(form_id);
CREATE INDEX idx_knowledge_sources_status ON knowledge_sources(status);

-- Chunks table: stores content chunks with embeddings for RAG
CREATE TABLE chunks (
  id BIGSERIAL PRIMARY KEY,
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  source_id UUID NOT NULL REFERENCES knowledge_sources(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding VECTOR(1536) NOT NULL, -- OpenAI text-embedding-3-small dimension
  metadata JSONB DEFAULT '{}', -- Chunk metadata (chunk index, token count, etc.)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE chunks IS 'Content chunks with vector embeddings for semantic search';
COMMENT ON COLUMN chunks.embedding IS 'Vector embedding from OpenAI text-embedding-3-small (1536 dimensions)';

-- Create indexes for efficient retrieval
CREATE INDEX idx_chunks_form_id ON chunks(form_id);
CREATE INDEX idx_chunks_source_id ON chunks(source_id);

-- IVFFlat index for fast cosine similarity search
-- Note: Create this AFTER you have some data (at least 1000 rows recommended)
-- For now we'll use exact search, add this later: CREATE INDEX idx_chunks_embedding ON chunks USING ivfflat (embedding vector_cosine_ops);
-- Using HNSW for better performance with smaller datasets:
CREATE INDEX idx_chunks_embedding ON chunks USING hnsw (embedding vector_cosine_ops);

-- Conversations table: tracks conversation sessions
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en',
  utm JSONB DEFAULT '{}', -- UTM parameters and tracking data
  metadata JSONB DEFAULT '{}', -- Additional metadata (user agent, referrer, etc.)
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER -- Calculated on completion
);

COMMENT ON TABLE conversations IS 'Conversation sessions tracking from start to completion';
COMMENT ON COLUMN conversations.duration_seconds IS 'Total conversation duration in seconds';

CREATE INDEX idx_conversations_form_id ON conversations(form_id);
CREATE INDEX idx_conversations_started_at ON conversations(started_at);
CREATE INDEX idx_conversations_completed_at ON conversations(completed_at) WHERE completed_at IS NOT NULL;

-- Messages table: stores conversation messages
CREATE TABLE messages (
  id BIGSERIAL PRIMARY KEY,
  conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content TEXT NOT NULL,
  citations JSONB DEFAULT '[]', -- Array of source citations used in this message
  metadata JSONB DEFAULT '{}', -- Additional metadata (token count, model, etc.)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE messages IS 'Individual messages within a conversation';
COMMENT ON COLUMN messages.citations IS 'Array of knowledge sources cited in assistant responses';

CREATE INDEX idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX idx_messages_created_at ON messages(created_at);

-- Responses table: stores extracted structured data from conversations
CREATE TABLE responses (
  id BIGSERIAL PRIMARY KEY,
  conversation_id UUID NOT NULL UNIQUE REFERENCES conversations(id) ON DELETE CASCADE,
  data JSONB NOT NULL DEFAULT '{}', -- Extracted slot values
  valid BOOLEAN NOT NULL DEFAULT false, -- Whether all required slots are filled and valid
  validation_errors JSONB DEFAULT '[]', -- Array of validation error messages
  completed_at TIMESTAMPTZ
);

COMMENT ON TABLE responses IS 'Structured data extracted from completed conversations';
COMMENT ON COLUMN responses.data IS 'JSON object containing extracted slot values';
COMMENT ON COLUMN responses.valid IS 'True when all required slots are filled and pass validation';

CREATE INDEX idx_responses_conversation_id ON responses(conversation_id);
CREATE INDEX idx_responses_valid ON responses(valid);

-- Function: match_chunks
-- Performs semantic similarity search on chunks using cosine similarity
-- Returns chunks ordered by similarity score (higher is better)
CREATE OR REPLACE FUNCTION match_chunks(
  form_uuid UUID,
  query_embedding VECTOR(1536),
  match_count INT DEFAULT 5,
  min_similarity FLOAT DEFAULT 0.0
)
RETURNS TABLE (
  id BIGINT,
  form_id UUID,
  source_id UUID,
  content TEXT,
  similarity FLOAT,
  metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id,
    c.form_id,
    c.source_id,
    c.content,
    -- Calculate cosine similarity (1 - cosine distance)
    1 - (c.embedding <=> query_embedding) AS similarity,
    c.metadata
  FROM chunks c
  WHERE c.form_id = form_uuid
    AND (1 - (c.embedding <=> query_embedding)) >= min_similarity
  ORDER BY c.embedding <=> query_embedding ASC
  LIMIT match_count;
END;
$$;

COMMENT ON FUNCTION match_chunks IS 'Semantic search for chunks using cosine similarity with pgvector';

-- Function: get_conversation_stats
-- Returns analytics data for the dashboard
CREATE OR REPLACE FUNCTION get_conversation_stats(form_uuid UUID DEFAULT NULL)
RETURNS TABLE (
  total_starts BIGINT,
  total_completions BIGINT,
  avg_duration_seconds FLOAT,
  completion_rate FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT AS total_starts,
    COUNT(completed_at)::BIGINT AS total_completions,
    AVG(duration_seconds)::FLOAT AS avg_duration_seconds,
    CASE
      WHEN COUNT(*) > 0 THEN (COUNT(completed_at)::FLOAT / COUNT(*)::FLOAT * 100)
      ELSE 0
    END AS completion_rate
  FROM conversations
  WHERE (form_uuid IS NULL OR form_id = form_uuid);
END;
$$;

COMMENT ON FUNCTION get_conversation_stats IS 'Get aggregated conversation statistics for analytics dashboard';

-- Trigger: update_conversations_duration
-- Automatically calculate conversation duration on completion
CREATE OR REPLACE FUNCTION update_conversation_duration()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.completed_at IS NOT NULL AND OLD.completed_at IS NULL THEN
    NEW.duration_seconds := EXTRACT(EPOCH FROM (NEW.completed_at - NEW.started_at))::INTEGER;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_conversation_duration
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_duration();

-- Trigger: update_forms_timestamp
-- Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_forms_updated_at
  BEFORE UPDATE ON forms
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Sample data for development (optional - uncomment to use)
/*
INSERT INTO forms (title, purpose, config, tone) VALUES
  (
    'Product Feedback Form',
    'Collect detailed feedback about our product to improve user experience',
    '{
      "required_slots": [
        {"name": "product_name", "type": "string", "description": "Name of the product"},
        {"name": "rating", "type": "number", "description": "Rating from 1-10", "validation": {"min": 1, "max": 10}},
        {"name": "feedback", "type": "string", "description": "Detailed feedback"}
      ],
      "optional_slots": [
        {"name": "email", "type": "email", "description": "Email for follow-up"}
      ]
    }',
    'friendly'
  );
*/

-- Grant permissions (adjust based on your Supabase RLS policies)
-- For development, we'll use the service role
-- In production, add Row Level Security (RLS) policies

ALTER TABLE forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE responses ENABLE ROW LEVEL SECURITY;

-- Allow anon access for embed endpoints (adjust based on your security needs)
CREATE POLICY "Allow public read access to forms" ON forms FOR SELECT USING (true);
CREATE POLICY "Allow public insert on conversations" ON conversations FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read on conversations" ON conversations FOR SELECT USING (true);
CREATE POLICY "Allow public update on conversations" ON conversations FOR UPDATE USING (true);
CREATE POLICY "Allow public insert on messages" ON messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read on messages" ON messages FOR SELECT USING (true);
CREATE POLICY "Allow public insert on responses" ON responses FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read on responses" ON responses FOR SELECT USING (true);
CREATE POLICY "Allow public update on responses" ON responses FOR UPDATE USING (true);

-- For admin operations, use service role key
-- These tables should only be modified via API with service role:
-- forms, knowledge_sources, chunks

COMMENT ON DATABASE current_database() IS 'AInForm - Multi-tenant conversational form builder with RAG';
