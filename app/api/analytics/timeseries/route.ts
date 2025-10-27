// Analytics API - Get time series data for charts

import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const formId = searchParams.get('form_id');
  const days = parseInt(searchParams.get('days') || '7', 10);

  try {
    const supabase = getServiceSupabase();

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Build query
    let query = supabase
      .from('conversations')
      .select('started_at, completed_at')
      .gte('started_at', startDate.toISOString());

    if (formId) {
      query = query.eq('form_id', formId);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Group by date
    const dateMap = new Map<string, { starts: number; completions: number }>();

    // Initialize all dates in range
    for (let i = 0; i < days; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      const dateStr = date.toISOString().split('T')[0];
      dateMap.set(dateStr, { starts: 0, completions: 0 });
    }

    // Count starts and completions
    data?.forEach((conv) => {
      const startDate = new Date(conv.started_at).toISOString().split('T')[0];
      const entry = dateMap.get(startDate);
      if (entry) {
        entry.starts++;
        if (conv.completed_at) {
          entry.completions++;
        }
      }
    });

    // Convert to array
    const result = Array.from(dateMap.entries())
      .map(([date, counts]) => ({
        date,
        starts: counts.starts,
        completions: counts.completions,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Error fetching time series data:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch time series data' },
      { status: 500 }
    );
  }
}
