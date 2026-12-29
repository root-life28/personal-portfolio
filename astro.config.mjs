// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { excludeSampleCredentialAssets } from './src/config/sample-credential-assets.ts';

export default defineConfig({
  site: 'https://muzahidul.xyz',
  base: '/',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  vite: { plugins: [excludeSampleCredentialAssets(), tailwindcss()] },
});
