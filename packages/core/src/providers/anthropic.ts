import Anthropic from '@anthropic-ai/sdk';
import { LLMProvider } from './base';
import {
  ChatMessage,
  ChatOptions,
  StreamChunk,
  ModerationResult,
  EmbeddingResult,
} from '../types';

export class AnthropicProvider extends LLMProvider {
  readonly name = 'anthropic' as const;
  private client: Anthropic;

  constructor(apiKey: string) {
    super();
    this.client = new Anthropic({ apiKey });
  }

  getDefaultModel(): string {
    return 'claude-3-5-sonnet-20241022';
  }

  async *streamChat(
    messages: ChatMessage[],
    options: ChatOptions
  ): AsyncIterable<StreamChunk> {
    try {
      // Anthropic requires system message separate from messages array
      const systemMessage = messages.find((m) => m.role === 'system')?.content || options.system;
      const userMessages = messages.filter((m) => m.role !== 'system');

      const stream = await this.client.messages.stream({
        model: options.model || this.getDefaultModel(),
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature ?? 0.7,
        system: systemMessage,
        messages: userMessages.map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
      });

      let totalTokens = { prompt: 0, completion: 0 };

      for await (const event of stream) {
        if (event.type === 'content_block_delta') {
          if (event.delta.type === 'text_delta') {
            yield { text: event.delta.text };
          }
        }

        if (event.type === 'message_start') {
          if (event.message.usage) {
            totalTokens.prompt = event.message.usage.input_tokens;
          }
        }

        if (event.type === 'message_delta') {
          if (event.usage) {
            totalTokens.completion = event.usage.output_tokens;
          }
        }

        if (event.type === 'message_stop') {
          yield {
            finish: true,
            usage: totalTokens.prompt > 0 ? totalTokens : undefined,
          };
        }
      }
    } catch (error: any) {
      throw new Error(`Anthropic streaming error: ${error.message}`);
    }
  }

  // Anthropic doesn't have built-in moderation API
  // Could integrate with external service or implement basic heuristics
  async moderate(text: string): Promise<ModerationResult> {
    // Placeholder: always returns not flagged
    // In production, integrate with OpenAI moderation or custom service
    return {
      flagged: false,
      categories: {},
    };
  }

  // Anthropic doesn't provide embeddings
  // Would need to use OpenAI or other embedding service
  async embed(texts: string[]): Promise<EmbeddingResult> {
    throw new Error('Anthropic provider does not support embeddings. Use OpenAI or dedicated embedding service.');
  }
}
