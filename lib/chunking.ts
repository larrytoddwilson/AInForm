// Text chunking utilities using LangChain
// Provides flexible chunking strategies for different content types

import { RecursiveCharacterTextSplitter } from 'langchain/text_splitter';

export interface ChunkingOptions {
  chunkSize?: number;
  chunkOverlap?: number;
  separators?: string[];
}

// Default chunking options optimized for RAG
const DEFAULT_CHUNK_SIZE = 1000; // characters
const DEFAULT_CHUNK_OVERLAP = 200; // characters for context continuity

/**
 * Chunk text using recursive character splitting
 * Works well for general text, documentation, and articles
 */
export async function chunkText(
  text: string,
  options: ChunkingOptions = {}
): Promise<string[]> {
  const {
    chunkSize = DEFAULT_CHUNK_SIZE,
    chunkOverlap = DEFAULT_CHUNK_OVERLAP,
    separators,
  } = options;

  // Default separators work well for most text
  // LangChain will try these in order: paragraph, sentence, word, character
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: separators || ['\n\n', '\n', '. ', ' ', ''],
  });

  const chunks = await splitter.splitText(text);

  // Filter out very small chunks (less than 50 characters)
  return chunks.filter((chunk) => chunk.trim().length >= 50);
}

/**
 * Chunk markdown with special handling for code blocks and headers
 */
export async function chunkMarkdown(
  markdown: string,
  options: ChunkingOptions = {}
): Promise<string[]> {
  const {
    chunkSize = DEFAULT_CHUNK_SIZE,
    chunkOverlap = DEFAULT_CHUNK_OVERLAP,
  } = options;

  // Markdown-specific separators
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: [
      '\n## ',
      '\n### ',
      '\n#### ',
      '\n\n',
      '\n',
      '. ',
      ' ',
      '',
    ],
  });

  const chunks = await splitter.splitText(markdown);
  return chunks.filter((chunk) => chunk.trim().length >= 50);
}

/**
 * Chunk code with special handling for functions and classes
 */
export async function chunkCode(
  code: string,
  options: ChunkingOptions = {}
): Promise<string[]> {
  const {
    chunkSize = DEFAULT_CHUNK_SIZE,
    chunkOverlap = DEFAULT_CHUNK_OVERLAP,
  } = options;

  // Code-specific separators
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize,
    chunkOverlap,
    separators: [
      '\nclass ',
      '\ndef ',
      '\n\tdef ',
      '\nfunction ',
      '\nexport ',
      '\n\n',
      '\n',
      ' ',
      '',
    ],
  });

  const chunks = await splitter.splitText(code);
  return chunks.filter((chunk) => chunk.trim().length >= 50);
}

/**
 * Smart chunker that automatically selects strategy based on content
 */
export async function chunkAuto(
  text: string,
  contentType?: string,
  options: ChunkingOptions = {}
): Promise<string[]> {
  // Detect content type if not provided
  if (!contentType) {
    if (text.includes('```') && text.includes('#')) {
      contentType = 'markdown';
    } else if (
      text.includes('function ') ||
      text.includes('class ') ||
      text.includes('def ') ||
      text.includes('export ')
    ) {
      contentType = 'code';
    } else {
      contentType = 'text';
    }
  }

  switch (contentType) {
    case 'markdown':
    case 'md':
      return chunkMarkdown(text, options);
    case 'code':
    case 'javascript':
    case 'typescript':
    case 'python':
      return chunkCode(text, options);
    default:
      return chunkText(text, options);
  }
}

/**
 * Calculate approximate token count for OpenAI models
 * Rough estimate: 1 token ≈ 4 characters for English text
 */
export function estimateTokenCount(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Validate chunk size for embeddings
 * OpenAI embeddings have a limit of ~8191 tokens
 */
export function validateChunkSize(chunk: string, maxTokens: number = 8000): boolean {
  const tokens = estimateTokenCount(chunk);
  return tokens <= maxTokens;
}

/**
 * Truncate text to fit within token limit
 */
export function truncateToTokens(text: string, maxTokens: number): string {
  const maxChars = maxTokens * 4; // Rough conversion
  if (text.length <= maxChars) return text;

  // Truncate and try to end at a sentence
  let truncated = text.substring(0, maxChars);
  const lastPeriod = truncated.lastIndexOf('. ');
  if (lastPeriod > maxChars * 0.8) {
    // Only use sentence boundary if it's not too far back
    truncated = truncated.substring(0, lastPeriod + 1);
  }

  return truncated + '...';
}
