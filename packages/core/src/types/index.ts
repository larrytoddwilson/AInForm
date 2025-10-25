export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ToolSpec {
  name: string;
  description: string;
  parameters: Record<string, any>;
}

export interface ChatOptions {
  model: string;
  temperature?: number;
  maxTokens?: number;
  system?: string;
  tools?: ToolSpec[];
  jsonSchema?: any; // optional, for schema-constrained outputs
  tags?: string[]; // analytics/tracking tags
}

export interface StreamChunk {
  text?: string;
  toolCall?: {
    id: string;
    name: string;
    arguments: string;
  };
  finish?: boolean;
  usage?: {
    prompt: number;
    completion: number;
  };
}

export interface ModerationResult {
  flagged: boolean;
  categories?: Record<string, boolean>;
  scores?: Record<string, number>;
}

export interface EmbeddingResult {
  embeddings: number[][];
  usage?: {
    tokens: number;
  };
}

export type ProviderName = 'openai' | 'anthropic';
