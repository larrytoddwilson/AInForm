// Supabase client helpers for server and client-side operations

import { createClient } from '@supabase/supabase-js';

// Validate environment variables
function getEnvVar(name: string, required: boolean = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value || '';
}

// Server-side client with service role (full access)
// Use this ONLY in API routes and server components
export function getServiceSupabase() {
  const supabaseUrl = getEnvVar('NEXT_PUBLIC_SUPABASE_URL');
  const serviceRoleKey = getEnvVar('SUPABASE_SERVICE_ROLE_KEY');

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Client-side client with anon key (limited access via RLS)
// Use this in client components and for embed/public endpoints
export function getClientSupabase() {
  const supabaseUrl = getEnvVar('NEXT_PUBLIC_SUPABASE_URL');
  const anonKey = getEnvVar('NEXT_PUBLIC_SUPABASE_ANON_KEY');

  return createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Helper to check if we're on the server side
export function isServer() {
  return typeof window === 'undefined';
}

// Get the appropriate client based on context
export function getSupabase() {
  if (isServer()) {
    // On server, try to use service role if available, fall back to anon
    try {
      return getServiceSupabase();
    } catch {
      return getClientSupabase();
    }
  }
  return getClientSupabase();
}

// Type-safe database helpers

export async function getForm(formId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase.from('forms').select('*').eq('id', formId).single();

  if (error) throw error;
  return data;
}

export async function getConversation(conversationId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('conversations')
    .select('*')
    .eq('id', conversationId)
    .single();

  if (error) throw error;
  return data;
}

export async function getMessages(conversationId: string, limit?: number) {
  const supabase = getSupabase();
  let query = supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (limit) {
    query = query.limit(limit);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

export async function getKnowledgeSource(sourceId: string) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from('knowledge_sources')
    .select('*')
    .eq('id', sourceId)
    .single();

  if (error) throw error;
  return data;
}
