// Message API - Handle user messages with SSE streaming

import { NextRequest } from 'next/server';
import { getServiceSupabase, getForm, getConversation, getMessages } from '@/lib/supabase';
import { chatStream } from '@/lib/llm';
import { ragPipeline, isQuestion } from '@/lib/rag';
import {
  initializeConversationState,
  updateConversationState,
  getNextQuestion,
  isConversationComplete,
  validateAllSlots,
} from '@/lib/slots';
import type { LLMMessage, Form, Conversation } from '@/lib/types';

// Simple in-memory rate limiter (production: use Redis/Upstash)
const rateLimiter = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, maxRequests: number = 20, windowMs: number = 60000): boolean {
  const now = Date.now();
  const userLimit = rateLimiter.get(ip);

  if (!userLimit || now > userLimit.resetAt) {
    rateLimiter.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (userLimit.count >= maxRequests) {
    return false;
  }

  userLimit.count++;
  return true;
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || 'unknown';
  if (!checkRateLimit(ip)) {
    return new Response('Rate limit exceeded', { status: 429 });
  }

  try {
    const body = await request.json();
    const { conversation_id, text, language = 'en' } = body;

    if (!conversation_id || !text) {
      return new Response(
        JSON.stringify({ error: 'conversation_id and text are required' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const supabase = getServiceSupabase();

    // Save user message
    await supabase.from('messages').insert({
      conversation_id,
      role: 'user',
      content: text,
    });

    // Fetch conversation and form
    const conversation: Conversation = await getConversation(conversation_id);
    const form: Form = await getForm(conversation.form_id);

    // Get recent messages for context
    const messages = await getMessages(conversation_id);

    // Initialize conversation state
    let state = initializeConversationState(form, conversation_id, language);

    // Update state based on conversation history
    const conversationMessages = messages.map((m) => ({ role: m.role, content: m.content }));
    state = await updateConversationState(state, conversationMessages);

    // Determine if user is asking a question or providing information
    const userIsAsking = isQuestion(text);

    let ragContext = '';
    let citations: any[] = [];

    // Retrieve RAG context if user is asking a question
    if (userIsAsking) {
      const ragResult = await ragPipeline(form.id, text, {
        k: form.config.retrieval_count || 5,
        minSimilarity: form.config.min_similarity || 0.5,
      });
      ragContext = ragResult.context;
      citations = ragResult.citations;
    }

    // Build prompt for LLM
    const systemPrompt = buildSystemPrompt(form, state, ragContext);
    const contextMessages = buildContextMessages(
      conversationMessages,
      form.config.max_context_turns || 10
    );

    const llmMessages: LLMMessage[] = [
      { role: 'system', content: systemPrompt },
      ...contextMessages,
    ];

    // Stream response
    const stream = await chatStream(llmMessages, {
      temperature: 0.7,
      max_tokens: 1000,
    });

    // Store the complete response after streaming
    // We'll collect it in a variable and save it after the stream completes
    let fullResponse = '';

    const transformStream = new TransformStream({
      async transform(chunk, controller) {
        // Forward chunk to client
        controller.enqueue(chunk);

        // Collect response text
        const text = new TextDecoder().decode(chunk);
        const lines = text.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data !== '[DONE]') {
              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  fullResponse += parsed.content;
                }
              } catch (e) {
                // Ignore
              }
            }
          }
        }
      },
      async flush() {
        // After streaming completes, save assistant message and update state
        if (fullResponse) {
          await supabase.from('messages').insert({
            conversation_id,
            role: 'assistant',
            content: fullResponse,
            citations: citations.length > 0 ? citations : undefined,
          });

          // Update conversation state after assistant response
          const updatedMessages = [
            ...conversationMessages,
            { role: 'user', content: text },
            { role: 'assistant', content: fullResponse },
          ];

          const updatedState = await updateConversationState(state, updatedMessages);

          // Check if conversation is complete
          if (isConversationComplete(updatedState)) {
            // Validate and save response
            const validation = validateAllSlots(form, updatedState.filled_slots);

            await supabase
              .from('responses')
              .update({
                data: updatedState.filled_slots,
                valid: validation.valid,
                validation_errors: validation.valid ? undefined : Object.values(validation.errors),
                completed_at: new Date().toISOString(),
              })
              .eq('conversation_id', conversation_id);

            // Mark conversation as completed
            await supabase
              .from('conversations')
              .update({
                completed_at: new Date().toISOString(),
              })
              .eq('id', conversation_id);
          }
        }
      },
    });

    return new Response(stream.pipeThrough(transformStream), {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Error processing message:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to process message' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

function buildSystemPrompt(form: Form, state: any, ragContext: string): string {
  const hasContext = ragContext && ragContext !== 'No relevant information found in the knowledge base.';

  let prompt = `You are a helpful AI assistant for "${form.title}".

Purpose: ${form.purpose}
Tone: ${state.form.tone}

IMPORTANT INSTRUCTIONS:
- Be ${state.form.tone} and conversational
- Stay concise and helpful
- If asked a question and you have relevant context below, answer it accurately based on that context
- After answering a question, smoothly transition back to collecting required information
- Do not make up information - only use the provided context when answering questions
- If you don't have information to answer a question, politely say so and suggest focusing on the form`;

  if (hasContext) {
    prompt += `\n\nRELEVANT CONTEXT:\n${ragContext}`;
  }

  if (state.pending_slots.length > 0) {
    prompt += `\n\nREQUIRED INFORMATION TO COLLECT:`;
    for (const slot of state.pending_slots) {
      prompt += `\n- ${slot.name}: ${slot.description}`;
    }
  }

  if (Object.keys(state.filled_slots).length > 0) {
    prompt += `\n\nALREADY COLLECTED:\n${JSON.stringify(state.filled_slots, null, 2)}`;
  }

  return prompt;
}

function buildContextMessages(messages: any[], maxTurns: number): LLMMessage[] {
  // Take last N messages for context
  const recentMessages = messages.slice(-maxTurns);

  return recentMessages.map((m) => ({
    role: m.role as 'user' | 'assistant' | 'system',
    content: m.content,
  }));
}
