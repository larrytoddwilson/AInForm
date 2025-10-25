import {
  ChatMessage,
  ChatOptions,
  StreamChunk,
  ModerationResult,
  EmbeddingResult,
  ProviderName,
} from '../types';

export abstract class LLMProvider {
  abstract readonly name: ProviderName;

  /**
   * Stream chat completions
   */
  abstract streamChat(
    messages: ChatMessage[],
    options: ChatOptions
  ): AsyncIterable<StreamChunk>;

  /**
   * Moderate content for safety (optional, not all providers support)
   */
  async moderate?(text: string): Promise<ModerationResult>;

  /**
   * Generate embeddings for RAG (optional, not all providers support)
   */
  async embed?(texts: string[]): Promise<EmbeddingResult>;

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      // Simple ping by attempting a minimal completion
      const chunks: StreamChunk[] = [];
      for await (const chunk of this.streamChat(
        [{ role: 'user', content: 'ping' }],
        { model: this.getDefaultModel(), maxTokens: 5 }
      )) {
        chunks.push(chunk);
        if (chunk.finish) break;
      }
      return chunks.length > 0;
    } catch {
      return false;
    }
  }

  /**
   * Get default model for this provider
   */
  abstract getDefaultModel(): string;
}
