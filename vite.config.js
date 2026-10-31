import fs from 'node:fs';
import path from 'node:path';
import JavaScriptObfuscator from 'javascript-obfuscator';
import { minify as terserMinify } from 'terser';
import { defineConfig } from 'vite';

const CORE_OBFUSCATION_PATH_RE = /\/src\/(engines|visual|core)\//;

const CORE_OBFUSCATOR_OPTIONS = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.5,
  numbersToExpressions: true,
  simplify: true,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,
  splitStrings: true,
  splitStringsChunkLength: 10,
  unicodeEscapeSequence: false,
  sourceMap: false,
};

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

function selectiveCoreObfuscationPlugin() {
  return {
    name: 'selective-core-obfuscation',
    apply: 'build',
    enforce: 'post',
    async transform(code, id) {
      if (!id || id.startsWith('\0')) return null;

      const cleanId = id.split('?')[0].replace(/\\/g, '/');
      if (
        cleanId.includes('/node_modules/') ||
        !CORE_OBFUSCATION_PATH_RE.test(cleanId) ||
        !/\.[cm]?js$/i.test(cleanId)
      ) {
        return null;
      }

      const stripped = await terserMinify(code, {
        module: true,
        compress: {
          drop_console: true,
          drop_debugger: true,
        },
        mangle: false,
        format: {
          comments: false,
        },
      });

      const obfuscated = JavaScriptObfuscator.obfuscate(
        stripped.code || code,
        CORE_OBFUSCATOR_OPTIONS
      );

      return {
        code: obfuscated.getObfuscatedCode(),
        map: null,
      };
    },
  };
}

export default defineConfig({
  plugins: [swissephAssetsPlugin(), selectiveCoreObfuscationPlugin()],
  optimizeDeps: {
    exclude: ['swisseph-wasm'],
  },
  assetsInclude: ['**/*.wasm', '**/*.data'],
  build: {
    target: 'esnext',
    sourcemap: false,
    minify: 'terser',
    chunkSizeWarningLimit: 3000,
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        evaluate: false,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, '/');
          if (normalizedId.includes('/node_modules/')) {
            return 'vendor';
          }
        },
      },
    },
  },
});
