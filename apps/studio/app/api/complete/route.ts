import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession, getSessionSlots, updateSessionSlots } from '@/lib/redis';
import { getProviderFactory } from '@/lib/providers';
import { Orchestrator } from '@ai-forms/core';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { sessionId, messages, input, fieldId, event } = body;

    if (!sessionId) {
      return new Response(JSON.stringify({ error: 'sessionId is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get session
    const session = await getSession(sessionId);
    if (!session) {
      return new Response(JSON.stringify({ error: 'Invalid session' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get conversation
    const conversation = await prisma.conversation.findUnique({
      where: { sessionId },
      include: {
        form: true,
      },
    });

    if (!conversation) {
      return new Response(JSON.stringify({ error: 'Conversation not found' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Get current slots
    const slots = await getSessionSlots(sessionId);

    // Get provider
    const providerFactory = getProviderFactory();
    const provider = providerFactory.getDefaultProvider();

    // Create orchestrator
    const form = conversation.form;
    const schema = form?.schemaJson as any;
    const prompts = form?.promptsJson as any;

    const slotConfigs = schema?.requiredSlots?.map((name: string) => ({
      name,
      required: true,
    })) || [];

    const orchestrator = new Orchestrator({
      provider,
      systemPrompt: prompts?.system || 'You are a helpful assistant.',
      slotConfigs,
      enableModeration: true,
      enablePIIRedaction: true,
    });

    // Load existing slots
    if (slots) {
      orchestrator.getSlotManager().loadFromJson(slots);
    }

    // Create SSE stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          let fullResponse = '';

          // Stream completion
          for await (const chunk of orchestrator.streamCompletion({
            messages: messages || [],
            input,
            slots,
            options: {
              model: provider.getDefaultModel(),
              temperature: 0.7,
            },
          })) {
            // Accumulate response text
            if (chunk.text) {
              fullResponse += chunk.text;
            }

            // Send chunk as SSE
            const data = JSON.stringify(chunk);
            const sseData = `event: chunk\ndata: ${data}\n\n`;
            controller.enqueue(encoder.encode(sseData));

            // If finished, save and close
            if (chunk.finish) {
              const doneData = `event: done\ndata: ${JSON.stringify({ finish: true })}\n\n`;
              controller.enqueue(encoder.encode(doneData));

              // Save messages to database
              if (input) {
                await prisma.message.create({
                  data: {
                    conversationId: conversation.id,
                    role: 'user',
                    content: input,
                  },
                });
              }

              if (fullResponse) {
                await prisma.message.create({
                  data: {
                    conversationId: conversation.id,
                    role: 'assistant',
                    content: fullResponse,
                  },
                });
              }

              // Update slots in Redis and database
              const updatedSlots = orchestrator.getSlotManager().getAllSlots();
              await updateSessionSlots(sessionId, updatedSlots);
              await prisma.conversation.update({
                where: { id: conversation.id },
                data: { slotsJson: updatedSlots },
              });

              // Log event
              await prisma.eventLog.create({
                data: {
                  tenantId: session.tenantId,
                  type: 'completion',
                  payload: {
                    sessionId,
                    formId: conversation.formId,
                    fieldId,
                    event,
                    usage: chunk.usage,
                  },
                },
              });
            }
          }

          controller.close();
        } catch (error: any) {
          console.error('Streaming error:', error);
          const errorData = `event: error\ndata: ${JSON.stringify({ error: error.message })}\n\n`;
          controller.enqueue(encoder.encode(errorData));
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error: any) {
    console.error('Complete API error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
