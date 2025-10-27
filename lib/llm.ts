// LLM provider abstraction layer
// Supports OpenAI by default, with stubs for Anthropic

import OpenAI from 'openai';
import type { LLMMessage, LLMOptions } from './types';

// Initialize OpenAI client
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is required');
  }
  return new OpenAI({ apiKey });
}

// Default models from environment or fallback
const DEFAULT_CHAT_MODEL = process.env.CHAT_MODEL || 'gpt-4-turbo-preview';
const DEFAULT_EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
const EMBEDDING_DIM = parseInt(process.env.EMBEDDING_DIM || '1536', 10);

/**
 * Generate embeddings for text using OpenAI
 * Returns a vector of dimension 1536 by default
 */
export async function embed(text: string): Promise<number[]> {
  const provider = process.env.MODEL_PROVIDER || 'openai';

  if (provider === 'openai') {
    return embedOpenAI(text);
  }

  // TODO: Add Anthropic embeddings when they become available
  // if (provider === 'anthropic') {
  //   return embedAnthropic(text);
  // }

  throw new Error(`Unsupported embedding provider: ${provider}`);
}

/**
 * OpenAI embedding implementation
 */
async function embedOpenAI(text: string): Promise<number[]> {
  const client = getOpenAIClient();

  const response = await client.embeddings.create({
    model: DEFAULT_EMBEDDING_MODEL,
    input: text,
    encoding_format: 'float',
  });

  const embedding = response.data[0].embedding;

  // Validate dimension
  if (embedding.length !== EMBEDDING_DIM) {
    throw new Error(
      `Embedding dimension mismatch: expected ${EMBEDDING_DIM}, got ${embedding.length}`
    );
  }

  return embedding;
}

/**
 * Stream chat completions from LLM
 * Returns a ReadableStream that can be piped to SSE
 */
export async function chatStream(
  messages: LLMMessage[],
  options: LLMOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  const provider = process.env.MODEL_PROVIDER || 'openai';

  if (provider === 'openai') {
    return chatStreamOpenAI(messages, options);
  }

  // TODO: Add Anthropic streaming when needed
  // if (provider === 'anthropic') {
  //   return chatStreamAnthropic(messages, options);
  // }

  throw new Error(`Unsupported chat provider: ${provider}`);
}

/**
 * OpenAI streaming implementation
 */
async function chatStreamOpenAI(
  messages: LLMMessage[],
  options: LLMOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  const client = getOpenAIClient();

  const stream = await client.chat.completions.create({
    model: options.model || DEFAULT_CHAT_MODEL,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: options.temperature ?? 0.7,
    max_tokens: options.max_tokens ?? 1000,
    stream: true,
  });

  // Convert OpenAI stream to Web ReadableStream
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content;
          if (content) {
            // Format as SSE data
            const data = `data: ${JSON.stringify({ content })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }
        }

        // Send done signal
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}

/**
 * Non-streaming chat completion (useful for extraction/validation)
 */
export async function chat(messages: LLMMessage[], options: LLMOptions = {}): Promise<string> {
  const provider = process.env.MODEL_PROVIDER || 'openai';

  if (provider === 'openai') {
    return chatOpenAI(messages, options);
  }

  // TODO: Add Anthropic non-streaming
  // if (provider === 'anthropic') {
  //   return chatAnthropic(messages, options);
  // }

  throw new Error(`Unsupported chat provider: ${provider}`);
}

/**
 * OpenAI non-streaming implementation
 */
async function chatOpenAI(messages: LLMMessage[], options: LLMOptions = {}): Promise<string> {
  const client = getOpenAIClient();

  const response = await client.chat.completions.create({
    model: options.model || DEFAULT_CHAT_MODEL,
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    temperature: options.temperature ?? 0.7,
    max_tokens: options.max_tokens ?? 500,
  });

  return response.choices[0].message.content || '';
}

// TODO: Anthropic provider stubs for future implementation
/*
async function embedAnthropic(text: string): Promise<number[]> {
  throw new Error('Anthropic embeddings not yet supported');
}

async function chatStreamAnthropic(
  messages: LLMMessage[],
  options: LLMOptions = {}
): Promise<ReadableStream<Uint8Array>> {
  throw new Error('Anthropic streaming not yet implemented');
}

async function chatAnthropic(messages: LLMMessage[], options: LLMOptions = {}): Promise<string> {
  throw new Error('Anthropic chat not yet implemented');
}
*/
