import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  site: process.env.SITE_URL || process.env.URL || 'https://interpares.netlify.app',
  output: 'static',
  adapter: netlify(),
  integrations: [react()],
  markdown: {
    remarkPlugins: [remarkGfm],
    remarkRehype: {
      footnoteLabel: 'Note e Glosse',
      footnoteBackLabel: 'Torna al testo',
    },
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'marked', 'lucide-react'],
    },
  },
});
