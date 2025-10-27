// Conversation API - Start new conversations

import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase, getForm } from '@/lib/supabase';
import { initializeConversationState, getNextQuestion } from '@/lib/slots';
import type { Form } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { form_id, language = 'en', utm = {}, metadata = {} } = body;

    if (!form_id) {
      return NextResponse.json(
        { error: 'form_id is required' },
        { status: 400 }
      );
    }

    // Fetch form details
    const form: Form = await getForm(form_id);

    if (!form) {
      return NextResponse.json(
        { error: 'Form not found' },
        { status: 404 }
      );
    }

    const supabase = getServiceSupabase();

    // Create conversation
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .insert({
        form_id,
        language,
        utm,
        metadata,
      })
      .select()
      .single();

    if (convError) throw convError;

    // Initialize conversation state
    const state = initializeConversationState(form, conversation.id, language);

    // Generate initial greeting and first question
    const greeting = generateGreeting(form, language);
    const firstQuestion = getNextQuestion(state);

    const initialMessage = firstQuestion
      ? `${greeting}\n\n${firstQuestion}`
      : greeting;

    // Store initial assistant message
    const { error: messageError } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversation.id,
        role: 'assistant',
        content: initialMessage,
      });

    if (messageError) throw messageError;

    // Create initial empty response record
    await supabase
      .from('responses')
      .insert({
        conversation_id: conversation.id,
        data: {},
        valid: false,
      });

    return NextResponse.json({
      conversation_id: conversation.id,
      initial_message: initialMessage,
    });
  } catch (error: any) {
    console.error('Error creating conversation:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create conversation' },
      { status: 500 }
    );
  }
}

function generateGreeting(form: Form, language: string): string {
  const tone = form.tone || 'friendly';

  const greetings: Record<string, Record<string, string>> = {
    en: {
      friendly: `Hi there! Welcome to ${form.title}. ${form.purpose}`,
      professional: `Hello. Welcome to ${form.title}. ${form.purpose}`,
      casual: `Hey! Thanks for checking out ${form.title}. ${form.purpose}`,
      formal: `Good day. You are accessing ${form.title}. ${form.purpose}`,
    },
  };

  return greetings[language]?.[tone] || greetings.en.friendly;
}
