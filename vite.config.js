import { defineConfig } from 'vite';
import { writeDeployModels } from './tools/build-model.mjs';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'compact-deploy-models',
    apply: 'build',
    writeBundle({ dir }) { return writeDeployModels(dir); },
  }],
  server: { host: '127.0.0.1', port: 5180, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1400 },
});
