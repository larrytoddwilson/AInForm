// Ingest API - Handle content ingestion (text, URL, file)

import { NextRequest, NextResponse } from 'next/server';
import { getServiceSupabase } from '@/lib/supabase';
import { chunkAuto } from '@/lib/chunking';
import { embed } from '@/lib/llm';
import * as cheerio from 'cheerio';
import pdf from 'pdf-parse';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const formId = searchParams.get('form_id');

  if (!formId) {
    return NextResponse.json(
      { error: 'form_id is required' },
      { status: 400 }
    );
  }

  try {
    const supabase = getServiceSupabase();

    const { data, error } = await supabase
      .from('knowledge_sources')
      .select('*')
      .eq('form_id', formId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json(data || []);
  } catch (error: any) {
    console.error('Error fetching knowledge sources:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch knowledge sources' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get('content-type') || '';

    let formId: string;
    let type: string;
    let title: string;
    let content: string | null = null;
    let url: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      // File upload
      const formData = await request.formData();
      formId = formData.get('form_id') as string;
      type = formData.get('type') as string;
      const file = formData.get('file') as File;

      if (!formId || !file) {
        return NextResponse.json(
          { error: 'form_id and file are required' },
          { status: 400 }
        );
      }

      title = file.name;
      content = await extractTextFromFile(file);
    } else {
      // JSON (text or URL)
      const body = await request.json();
      formId = body.form_id;
      type = body.type;
      title = body.title;
      content = body.content;
      url = body.url;

      if (!formId || !type) {
        return NextResponse.json(
          { error: 'form_id and type are required' },
          { status: 400 }
        );
      }

      if (type === 'url') {
        if (!url) {
          return NextResponse.json(
            { error: 'url is required for URL type' },
            { status: 400 }
          );
        }
        title = url;
        // Fetch and extract text from URL
        content = await fetchAndExtractUrl(url);
      } else if (type === 'snippet') {
        if (!content) {
          return NextResponse.json(
            { error: 'content is required for snippet type' },
            { status: 400 }
          );
        }
      }
    }

    if (!content) {
      return NextResponse.json(
        { error: 'Failed to extract content' },
        { status: 400 }
      );
    }

    const supabase = getServiceSupabase();

    // Create knowledge source record
    const { data: source, error: sourceError } = await supabase
      .from('knowledge_sources')
      .insert({
        form_id: formId,
        type,
        title,
        url,
        status: 'processing',
      })
      .select()
      .single();

    if (sourceError) throw sourceError;

    // Process content in background (for production, use a queue)
    processContent(source.id, formId, content, source.type).catch((error) => {
      console.error('Error processing content:', error);
    });

    return NextResponse.json(source, { status: 201 });
  } catch (error: any) {
    console.error('Error in ingest API:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to ingest content' },
      { status: 500 }
    );
  }
}

async function processContent(
  sourceId: string,
  formId: string,
  content: string,
  contentType: string
) {
  const supabase = getServiceSupabase();

  try {
    // Update status to processing
    await supabase
      .from('knowledge_sources')
      .update({ status: 'processing' })
      .eq('id', sourceId);

    // Chunk the content
    const chunks = await chunkAuto(content, contentType);

    // Generate embeddings and store chunks
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];

      // Generate embedding
      const embedding = await embed(chunk);

      // Store chunk with embedding
      await supabase.from('chunks').insert({
        form_id: formId,
        source_id: sourceId,
        content: chunk,
        embedding,
        metadata: {
          chunk_index: i,
          total_chunks: chunks.length,
        },
      });
    }

    // Update source status to completed
    await supabase
      .from('knowledge_sources')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        metadata: { chunks_count: chunks.length },
      })
      .eq('id', sourceId);

    console.log(`Successfully processed ${chunks.length} chunks for source ${sourceId}`);
  } catch (error: any) {
    console.error('Error processing content:', error);

    // Update source status to failed
    await supabase
      .from('knowledge_sources')
      .update({
        status: 'failed',
        error: error.message || 'Failed to process content',
      })
      .eq('id', sourceId);
  }
}

async function extractTextFromFile(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.pdf')) {
    const data = await pdf(buffer);
    return data.text;
  } else if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
    return buffer.toString('utf-8');
  } else {
    throw new Error(`Unsupported file type: ${fileName}`);
  }
}

async function fetchAndExtractUrl(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AInForm/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Remove script and style tags
    $('script').remove();
    $('style').remove();

    // Extract text from body
    const text = $('body').text();

    // Clean up whitespace
    return text.replace(/\s+/g, ' ').trim();
  } catch (error: any) {
    throw new Error(`Failed to fetch and extract URL: ${error.message}`);
  }
}
