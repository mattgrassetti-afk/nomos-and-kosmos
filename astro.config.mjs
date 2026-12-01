import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import remarkGfm from 'remark-gfm';
import { studioApiPlugin } from './src/lib/vite-studio-plugin';

export default defineConfig({
  output: 'static',
  integrations: [react()],
  markdown: {
    remarkPlugins: [remarkGfm],
    remarkRehype: {
      footnoteLabel: 'Note e Glosse',
      footnoteBackLabel: 'Torna al testo',
    },
  },
  vite: {
    plugins: [tailwindcss(), studioApiPlugin()],
    optimizeDeps: {
      include: ['react', 'react-dom', 'marked', 'lucide-react'],
    },
  },
});
