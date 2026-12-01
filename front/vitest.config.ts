import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    env: {
      VITE_URL_BACK: 'https://api-vivelas.duckdns.org',
    },
  },
});