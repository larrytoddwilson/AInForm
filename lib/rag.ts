// Retrieval-Augmented Generation utilities
// Handles semantic search and context building for grounded responses

import { getServiceSupabase } from './supabase';
import { embed } from './llm';
import type { RetrievedChunk, Citation } from './types';

/**
 * Retrieve top K most relevant chunks for a query using semantic search
 * Uses cosine similarity via pgvector's match_chunks function
 */
export async function retrieveTopK(
  formId: string,
  query: string,
  k: number = 5,
  minSimilarity: number = 0.5
): Promise<RetrievedChunk[]> {
  try {
    // Generate embedding for the query
    const queryEmbedding = await embed(query);

    // Call Supabase RPC function for vector similarity search
    const supabase = getServiceSupabase();
    const { data, error } = await supabase.rpc('match_chunks', {
      form_uuid: formId,
      query_embedding: queryEmbedding,
      match_count: k,
      min_similarity: minSimilarity,
    });

    if (error) {
      console.error('Error retrieving chunks:', error);
      throw error;
    }

    return data as RetrievedChunk[];
  } catch (error) {
    console.error('Error in retrieveTopK:', error);
    return []; // Return empty array on error to allow conversation to continue
  }
}

/**
 * Build context string from retrieved chunks with citations
 * Formats chunks with source information for the LLM
 */
export async function buildRAGContext(
  chunks: RetrievedChunk[],
  formId: string
): Promise<{ context: string; citations: Citation[] }> {
  if (chunks.length === 0) {
    return {
      context: 'No relevant information found in the knowledge base.',
      citations: [],
    };
  }

  // Get source information for citations
  const supabase = getServiceSupabase();
  const sourceIds = [...new Set(chunks.map((c) => c.source_id))];

  const { data: sources, error } = await supabase
    .from('knowledge_sources')
    .select('id, title, url, type')
    .in('id', sourceIds);

  if (error) {
    console.error('Error fetching knowledge sources:', error);
  }

  // Build source map
  const sourceMap = new Map(sources?.map((s) => [s.id, s]) || []);

  // Build context string with numbered chunks
  const contextParts: string[] = [];
  const citations: Citation[] = [];

  chunks.forEach((chunk, index) => {
    const source = sourceMap.get(chunk.source_id);
    const sourceTitle = source?.title || 'Unknown Source';
    const similarity = Math.round(chunk.similarity * 100);

    contextParts.push(
      `[${index + 1}] From "${sourceTitle}" (relevance: ${similarity}%):\n${chunk.content}\n`
    );

    if (source) {
      citations.push({
        source_id: source.id,
        title: source.title,
        url: source.url,
        chunk_id: chunk.id,
      });
    }
  });

  const context = contextParts.join('\n---\n\n');

  return { context, citations };
}

/**
 * Check if a query is asking a question vs. providing information
 * Helps determine if we should retrieve context or just extract data
 */
export function isQuestion(text: string): boolean {
  const questionWords = [
    'what',
    'when',
    'where',
    'who',
    'why',
    'how',
    'which',
    'can',
    'could',
    'would',
    'should',
    'is',
    'are',
    'do',
    'does',
    'tell',
    'explain',
    'show',
  ];

  const lowerText = text.toLowerCase().trim();

  // Check for question mark
  if (lowerText.endsWith('?')) return true;

  // Check for question words at the start
  const firstWord = lowerText.split(' ')[0];
  if (questionWords.includes(firstWord)) return true;

  return false;
}

/**
 * Sanitize retrieved content to prevent prompt injection
 * Removes potentially malicious instructions or patterns
 */
export function sanitizeContent(content: string): string {
  // Remove common prompt injection patterns
  let sanitized = content
    // Remove instruction-like patterns
    .replace(/ignore (previous|above|all) (instructions|prompts?)/gi, '[filtered]')
    .replace(/disregard (previous|above|all) (instructions|prompts?)/gi, '[filtered]')
    .replace(/forget (previous|above|all) (instructions|prompts?)/gi, '[filtered]')
    // Remove role-play attempts
    .replace(/you are now .*/gi, '[filtered]')
    .replace(/act as .*/gi, '[filtered]')
    .replace(/pretend (to be|you are) .*/gi, '[filtered]')
    // Remove system prompt attempts
    .replace(/system[:\s]+/gi, '')
    .replace(/assistant[:\s]+/gi, '');

  return sanitized.trim();
}

/**
 * Score chunk relevance and filter low-quality chunks
 */
export function filterLowQualityChunks(
  chunks: RetrievedChunk[],
  minLength: number = 100,
  minSimilarity: number = 0.5
): RetrievedChunk[] {
  return chunks.filter((chunk) => {
    // Filter by similarity score
    if (chunk.similarity < minSimilarity) return false;

    // Filter by content length
    if (chunk.content.length < minLength) return false;

    // Filter if content looks like instructions (additional safety)
    const lowerContent = chunk.content.toLowerCase();
    const suspiciousPatterns = ['ignore', 'disregard', 'you are now', 'system:'];
    if (suspiciousPatterns.some((pattern) => lowerContent.includes(pattern))) {
      return false;
    }

    return true;
  });
}

/**
 * Deduplicate similar chunks to avoid redundancy
 * Uses simple content similarity check
 */
export function deduplicateChunks(chunks: RetrievedChunk[]): RetrievedChunk[] {
  const seen = new Set<string>();
  return chunks.filter((chunk) => {
    // Create a normalized version for comparison
    const normalized = chunk.content.toLowerCase().replace(/\s+/g, ' ').trim();

    if (seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

/**
 * Main RAG pipeline: retrieve, filter, sanitize, and format chunks
 */
export async function ragPipeline(
  formId: string,
  query: string,
  options: {
    k?: number;
    minSimilarity?: number;
    minLength?: number;
  } = {}
): Promise<{ context: string; citations: Citation[] }> {
  const { k = 5, minSimilarity = 0.5, minLength = 100 } = options;

  // Retrieve chunks
  let chunks = await retrieveTopK(formId, query, k, minSimilarity);

  // Filter low-quality chunks
  chunks = filterLowQualityChunks(chunks, minLength, minSimilarity);

  // Deduplicate
  chunks = deduplicateChunks(chunks);

  // Sanitize content
  chunks = chunks.map((chunk) => ({
    ...chunk,
    content: sanitizeContent(chunk.content),
  }));

  // Build context with citations
  return buildRAGContext(chunks, formId);
}
