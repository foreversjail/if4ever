import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function swissephAssetsPlugin() {
  return {
    name: 'swisseph-wasm-assets',
    generateBundle() {
      const wasmDir = path.resolve(process.cwd(), 'node_modules/swisseph-wasm/wasm');
      for (const fileName of ['swisseph.wasm', 'swisseph.data']) {
        const fullPath = path.join(wasmDir, fileName);
        if (fs.existsSync(fullPath)) {
          this.emitFile({
            type: 'asset',
            fileName: `wasm/${fileName}`,
            source: fs.readFileSync(fullPath),
          });
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [swissephAssetsPlugin()],
  optimizeDeps: {
    exclude: ['swisseph-wasm'],
  },
  assetsInclude: ['**/*.wasm', '**/*.data'],
  build: {
    target: 'esnext',
  },
});
