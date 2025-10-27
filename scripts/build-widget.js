// Build script for the embeddable widget using esbuild

const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const outDir = path.join(__dirname, '..', 'public');

// Ensure public directory exists
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

async function build() {
  try {
    console.log('Building widget...');

    await esbuild.build({
      entryPoints: [path.join(__dirname, '..', 'widget', 'index.ts')],
      bundle: true,
      minify: true,
      sourcemap: true,
      target: ['es2015'],
      format: 'iife',
      outfile: path.join(outDir, 'convo-widget.js'),
      globalName: 'ConvoWidget',
    });

    console.log('✓ Widget built successfully!');
    console.log(`  Output: ${path.join(outDir, 'convo-widget.js')}`);
  } catch (error) {
    console.error('✗ Build failed:', error);
    process.exit(1);
  }
}

build();
