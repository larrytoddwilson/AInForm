#!/usr/bin/env tsx
// CLI tool to ingest text snippets

import { getServiceSupabase } from '../lib/supabase';
import { chunkText } from '../lib/chunking';
import { embed } from '../lib/llm';

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 3) {
    console.error('Usage: pnpm ingest:text <form_id> <title> <text_content>');
    console.error('Example: pnpm ingest:text abc-123 "My Snippet" "This is the content"');
    process.exit(1);
  }

  const [formId, title, content] = args;

  console.log('Ingesting text snippet...');
  console.log(`Form ID: ${formId}`);
  console.log(`Title: ${title}`);
  console.log(`Content length: ${content.length} characters`);

  const supabase = getServiceSupabase();

  try {
    // Create knowledge source
    const { data: source, error: sourceError } = await supabase
      .from('knowledge_sources')
      .insert({
        form_id: formId,
        type: 'snippet',
        title,
        status: 'processing',
      })
      .select()
      .single();

    if (sourceError) throw sourceError;

    console.log(`✓ Created source: ${source.id}`);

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

    console.log(`\n✓ Successfully ingested text snippet!`);
    console.log(`  Source ID: ${source.id}`);
    console.log(`  Chunks: ${chunks.length}`);
  } catch (error: any) {
    console.error('\n✗ Error:', error.message);
    process.exit(1);
  }
}

main();
