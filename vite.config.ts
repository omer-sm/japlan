import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { qwikVite } from '@builder.io/qwik/optimizer';
export default defineConfig(({isSsrBuild}) => ({
  base: '/japlan/',
  plugins: [qwikVite(isSsrBuild ? { ssr: { manifestInput: JSON.parse(readFileSync('dist/japlan/q-manifest.json','utf8')) } } : {})],
  build: isSsrBuild ? {copyPublicDir:false} : {},
}));
