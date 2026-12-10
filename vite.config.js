import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  css: {
    modules: {
      localsConvention: 'camelCaseOnly',
    },
  },
  server: {
    proxy: {
      '/api/supplier': {
        target: 'https://qvtgjgbvyxmmlczhejxn.supabase.co/rest/v1',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/supplier/, ''),
        headers: {
          Origin: 'https://catalogozapatillas.netlify.app',
          Referer: 'https://catalogozapatillas.netlify.app/',
        },
      },
    },
  },
});
