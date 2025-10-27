// Unit tests for chunking utilities

import { describe, it, expect } from 'vitest';
import { chunkText, estimateTokenCount, validateChunkSize } from '../lib/chunking';

describe('Chunking Utilities', () => {
  describe('chunkText', () => {
    it('should split long text into chunks', async () => {
      const longText = 'Lorem ipsum dolor sit amet. '.repeat(100);
      const chunks = await chunkText(longText, { chunkSize: 200, chunkOverlap: 50 });

      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks[0].length).toBeLessThanOrEqual(250); // Allow some overlap
    });

    it('should filter out very small chunks', async () => {
      const text = 'Short text. Another short text.';
      const chunks = await chunkText(text, { chunkSize: 100 });

      expect(chunks.every((chunk) => chunk.length >= 50)).toBe(true);
    });

    it('should handle empty text', async () => {
      const chunks = await chunkText('', { chunkSize: 100 });
      expect(chunks.length).toBe(0);
    });

    it('should preserve context with overlap', async () => {
      const text = 'First paragraph.\n\nSecond paragraph.\n\nThird paragraph.';
      const chunks = await chunkText(text, { chunkSize: 30, chunkOverlap: 10 });

      // Chunks should have some overlapping content
      expect(chunks.length).toBeGreaterThan(1);
    });
  });

  describe('estimateTokenCount', () => {
    it('should estimate token count for text', () => {
      const text = 'Hello world';
      const tokens = estimateTokenCount(text);

      expect(tokens).toBeGreaterThan(0);
      expect(tokens).toBeLessThan(text.length); // Rough estimate: 1 token ~= 4 chars
    });

    it('should handle empty text', () => {
      const tokens = estimateTokenCount('');
      expect(tokens).toBe(0);
    });
  });

  describe('validateChunkSize', () => {
    it('should validate chunks within token limit', () => {
      const shortChunk = 'Short chunk';
      expect(validateChunkSize(shortChunk, 8000)).toBe(true);
    });

    it('should reject chunks exceeding token limit', () => {
      const longChunk = 'A'.repeat(40000); // Way over 8000 tokens
      expect(validateChunkSize(longChunk, 8000)).toBe(false);
    });
  });
});
