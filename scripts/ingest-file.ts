#!/usr/bin/env tsx
// CLI tool to ingest files (PDF, TXT, MD)

import { getServiceSupabase } from '../lib/supabase';
import { chunkText } from '../lib/chunking';
import { embed } from '../lib/llm';
import * as fs from 'fs';
import * as path from 'path';
import pdf from 'pdf-parse';

async function extractTextFromFile(filePath: string): Promise<string> {
  const buffer = fs.readFileSync(filePath);
  const fileName = path.basename(filePath).toLowerCase();

  if (fileName.endsWith('.pdf')) {
    const data = await pdf(buffer);
    return data.text;
  } else if (fileName.endsWith('.txt') || fileName.endsWith('.md')) {
    return buffer.toString('utf-8');
  } else {
    throw new Error(`Unsupported file type: ${fileName}`);
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.error('Usage: pnpm ingest:file <form_id> <file_path>');
    console.error('Example: pnpm ingest:file abc-123 ./docs/guide.pdf');
    console.error('Supported formats: .pdf, .txt, .md');
    process.exit(1);
  }

  const [formId, filePath] = args;

  if (!fs.existsSync(filePath)) {
    console.error(`Error: File not found: ${filePath}`);
    process.exit(1);
  }

  const fileName = path.basename(filePath);

  console.log('Ingesting file...');
  console.log(`Form ID: ${formId}`);
  console.log(`File: ${fileName}`);
  console.log(`Path: ${filePath}`);

  const supabase = getServiceSupabase();

  try {
    // Create knowledge source
    const { data: source, error: sourceError } = await supabase
      .from('knowledge_sources')
      .insert({
        form_id: formId,
        type: 'file',
        title: fileName,
        status: 'processing',
        metadata: {
          file_name: fileName,
          file_path: filePath,
        },
      })
      .select()
      .single();

    if (sourceError) throw sourceError;

    console.log(`✓ Created source: ${source.id}`);

    // Extract text from file
    console.log('Extracting text from file...');
    const content = await extractTextFromFile(filePath);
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

    console.log(`\n✓ Successfully ingested file!`);
    console.log(`  Source ID: ${source.id}`);
    console.log(`  Chunks: ${chunks.length}`);
  } catch (error: any) {
    console.error('\n✗ Error:', error.message);
    process.exit(1);
  }
}

main();
