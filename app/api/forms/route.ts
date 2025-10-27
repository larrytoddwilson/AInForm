// Forms API - Create, Read, Update, Delete forms

import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');

  const supabase = getServiceSupabase();

  try {
    if (id) {
      // Get single form
      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;

      return NextResponse.json(data);
    } else {
      // Get all forms
      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return NextResponse.json(data || []);
    }
  } catch (error: any) {
    console.error('Error fetching forms:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch forms' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, purpose, config, tone } = body;

    // Validate required fields
    if (!title || !purpose || !config) {
      return NextResponse.json(
        { error: 'Missing required fields: title, purpose, config' },
        { status: 400 }
      );
    }

    // Validate config structure
    if (!config.required_slots || !Array.isArray(config.required_slots)) {
      return NextResponse.json(
        { error: 'config.required_slots must be an array' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    const { data, error } = await supabase
      .from('forms')
      .insert({
        title,
        purpose,
        config,
        tone: tone || 'friendly',
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error: any) {
    console.error('Error creating form:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create form' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, title, purpose, config, tone } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Form ID is required' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (purpose !== undefined) updateData.purpose = purpose;
    if (config !== undefined) updateData.config = config;
    if (tone !== undefined) updateData.tone = tone;

    const { data, error } = await supabase
      .from('forms')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error('Error updating form:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update form' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const id = searchParams.get('id');

  if (!id) {
    return NextResponse.json(
      { error: 'Form ID is required' },
      { status: 400 }
    );
  }

  try {
    const supabase = getServiceSupabase();

    const { error } = await supabase
      .from('forms')
      .delete()
      .eq('id', id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting form:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete form' },
      { status: 500 }
    );
  }
}
