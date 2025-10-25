import OpenAI from 'openai';
import { LLMProvider } from './base';
import {
  ChatMessage,
  ChatOptions,
  StreamChunk,
  ModerationResult,
  EmbeddingResult,
} from '../types';

export class OpenAIProvider extends LLMProvider {
  readonly name = 'openai' as const;
  private client: OpenAI;

  constructor(apiKey: string) {
    super();
    this.client = new OpenAI({ apiKey });
  }

  getDefaultModel(): string {
    return 'gpt-4-turbo-preview';
  }

  async *streamChat(
    messages: ChatMessage[],
    options: ChatOptions
  ): AsyncIterable<StreamChunk> {
    try {
      const stream = await this.client.chat.completions.create({
        model: options.model || this.getDefaultModel(),
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        temperature: options.temperature ?? 0.7,
        max_tokens: options.maxTokens,
        stream: true,
        ...(options.jsonSchema && {
          response_format: { type: 'json_object' },
        }),
      });

      let totalTokens = { prompt: 0, completion: 0 };

      for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta;

        if (delta?.content) {
          yield { text: delta.content };
        }

        // Tool calls if present
        if (delta?.tool_calls && delta.tool_calls.length > 0) {
          for (const toolCall of delta.tool_calls) {
            if (toolCall.function) {
              yield {
                toolCall: {
                  id: toolCall.id || '',
                  name: toolCall.function.name || '',
                  arguments: toolCall.function.arguments || '',
                },
              };
            }
          }
        }

        // Check if done
        if (chunk.choices[0]?.finish_reason) {
          // Try to get usage from the last chunk (OpenAI sometimes includes it)
          if (chunk.usage) {
            totalTokens.prompt = chunk.usage.prompt_tokens || 0;
            totalTokens.completion = chunk.usage.completion_tokens || 0;
          }

          yield {
            finish: true,
            usage: totalTokens.prompt > 0 ? totalTokens : undefined,
          };
        }
      }
    } catch (error: any) {
      throw new Error(`OpenAI streaming error: ${error.message}`);
    }
  }

  async moderate(text: string): Promise<ModerationResult> {
    try {
      const response = await this.client.moderations.create({
        input: text,
      });

      const result = response.results[0];

      return {
        flagged: result.flagged,
        categories: result.categories as Record<string, boolean>,
        scores: result.category_scores as Record<string, number>,
      };
    } catch (error: any) {
      throw new Error(`OpenAI moderation error: ${error.message}`);
    }
  }

  async embed(texts: string[]): Promise<EmbeddingResult> {
    try {
      const response = await this.client.embeddings.create({
        model: 'text-embedding-3-small', // or text-embedding-3-large
        input: texts,
      });

      return {
        embeddings: response.data.map((d) => d.embedding),
        usage: {
          tokens: response.usage.total_tokens,
        },
      };
    } catch (error: any) {
      throw new Error(`OpenAI embedding error: ${error.message}`);
    }
  }
}
