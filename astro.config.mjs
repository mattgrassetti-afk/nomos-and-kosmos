import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';

export default defineConfig({
  site: process.env.SITE_URL || process.env.CF_PAGES_URL || 'https://www.iuscommune.it',
  output: 'static',
  adapter: cloudflare({
    imageService: 'compile',
    platformProxy: {
      enabled: true,
    },
  }),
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
    resolve: {
      alias: import.meta.env.PROD
        ? {
            'react-dom/server': 'react-dom/server.edge',
          }
        : undefined,
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'marked', 'dompurify', 'lucide-react'],
    },
  },
});
