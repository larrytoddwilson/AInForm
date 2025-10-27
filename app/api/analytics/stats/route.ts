// Analytics API - Get conversation statistics

import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const formId = searchParams.get('form_id');

  try {
    const supabase = getServiceSupabase();

    // Use the get_conversation_stats function
    const { data, error } = await supabase.rpc('get_conversation_stats', {
      form_uuid: formId || null,
    });

    if (error) throw error;

    // Return first result (function returns a single row)
    const stats = data?.[0] || {
      total_starts: 0,
      total_completions: 0,
      avg_duration_seconds: 0,
      completion_rate: 0,
    };

    return NextResponse.json(stats);
  } catch (error: any) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}
