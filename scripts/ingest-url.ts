#!/usr/bin/env tsx
// CLI tool to ingest content from URLs

import { getServiceSupabase } from '../lib/supabase';
import { chunkText } from '../lib/chunking';
import { embed } from '../lib/llm';
import * as cheerio from 'cheerio';

async function fetchAndExtractUrl(url: string): Promise<string> {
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
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error('Usage: pnpm ingest:url <form_id> <url>');
    console.error('Example: pnpm ingest:url abc-123 https://example.com/docs');
    process.exit(1);
  }

  const [formId, url] = args;

  console.log('Ingesting URL...');
  console.log(`Form ID: ${formId}`);
  console.log(`URL: ${url}`);

  const supabase = getServiceSupabase();

  try {
    // Create knowledge source
    const { data: source, error: sourceError } = await supabase
      .from('knowledge_sources')
      .insert({
        form_id: formId,
        type: 'url',
        title: url,
        url,
        status: 'processing',
      })
      .select()
      .single();

    if (sourceError) throw sourceError;

    console.log(`✓ Created source: ${source.id}`);

    // Fetch and extract content
    console.log('Fetching URL...');
    const content = await fetchAndExtractUrl(url);
    console.log(`✓ Extracted ${content.length} characters`);

    // Chunk the content
    console.log('Chunking content...');
    const chunks = await chunkText(content);
    console.log(`✓ Created ${chunks.length} chunks`);

    // Generate embeddings and store chunks
    console.log('Generating embeddings and storing chunks...');
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      process.stdout.write(`  Chunk ${i + 1}/${chunks.length}... `);

      // Generate embedding
      const embedding = await embed(chunk);

      // Store chunk
      await supabase.from('chunks').insert({
        form_id: formId,
        source_id: source.id,
        content: chunk,
        embedding,
        metadata: {
          chunk_index: i,
          total_chunks: chunks.length,
        },
      });

      console.log('✓');
    }

    // Update source status
    await supabase
      .from('knowledge_sources')
      .update({
        status: 'completed',
        completed_at: new Date().toISOString(),
        metadata: { chunks_count: chunks.length },
      })
      .eq('id', source.id);

    console.log(`\n✓ Successfully ingested URL!`);
    console.log(`  Source ID: ${source.id}`);
    console.log(`  Chunks: ${chunks.length}`);
  } catch (error: any) {
    console.error('\n✗ Error:', error.message);
    process.exit(1);
  }
}

main();
