// Type definitions for AInForm

export interface Form {
  id: string;
  title: string;
  purpose: string;
  config: FormConfig;
  tone: string;
  created_at: string;
  updated_at: string;
}

export interface FormConfig {
  required_slots: Slot[];
  optional_slots: Slot[];
  max_context_turns?: number; // How many recent turns to include in context
  retrieval_count?: number; // Number of chunks to retrieve for RAG
  min_similarity?: number; // Minimum similarity threshold for chunk retrieval
}

export interface Slot {
  name: string;
  type: 'string' | 'number' | 'email' | 'phone' | 'date' | 'boolean';
  description: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
    required?: boolean;
  };
  question?: string; // Optional custom question to ask
}

export interface KnowledgeSource {
  id: string;
  form_id: string;
  type: 'snippet' | 'file' | 'url';
  title: string;
  url?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  metadata?: Record<string, any>;
  error?: string;
  created_at: string;
  completed_at?: string;
}

export interface Chunk {
  id: number;
  form_id: string;
  source_id: string;
  content: string;
  embedding: number[];
  metadata?: Record<string, any>;
  created_at: string;
}

export interface Conversation {
  id: string;
  form_id: string;
  language: string;
  utm?: Record<string, any>;
  metadata?: Record<string, any>;
  started_at: string;
  completed_at?: string;
  duration_seconds?: number;
}

export interface Message {
  id: number;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  citations?: Citation[];
  metadata?: Record<string, any>;
  created_at: string;
}

export interface Citation {
  source_id: string;
  title: string;
  url?: string;
  chunk_id: number;
}

export interface Response {
  id: number;
  conversation_id: string;
  data: Record<string, any>;
  valid: boolean;
  validation_errors?: string[];
  completed_at?: string;
}

export interface ConversationState {
  conversation_id: string;
  form: Form;
  pending_slots: Slot[];
  filled_slots: Record<string, any>;
  language: string;
  last_user_question?: string;
  mode: 'ask' | 'answer'; // 'ask' = collecting slots, 'answer' = answering user questions
}

export interface RetrievedChunk {
  id: number;
  form_id: string;
  source_id: string;
  content: string;
  similarity: number;
  metadata?: Record<string, any>;
}

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LLMOptions {
  temperature?: number;
  max_tokens?: number;
  model?: string;
}

export interface IngestionJob {
  source_id: string;
  chunks_created: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  error?: string;
}

export interface ConversationStats {
  total_starts: number;
  total_completions: number;
  avg_duration_seconds: number;
  completion_rate: number;
}
