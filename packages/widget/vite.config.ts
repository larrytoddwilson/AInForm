import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: './src/index.ts',
      name: 'AIFormsWidget',
      fileName: 'ai-forms-widget',
      formats: ['es', 'iife'],
    },
    outDir: 'dist',
    sourcemap: true,
  },
});
