import { defineConfig } from 'astro/config';
import { astroRedirects } from './src/lib/redirects.mjs';

import react from '@astrojs/react';

import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://888reviews.com',
  output: 'static',
  trailingSlash: 'never',
  publicDir: './astro-public',
  outDir: './dist',
  redirects: astroRedirects(),
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
  },
});