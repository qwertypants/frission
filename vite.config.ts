import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  base: process.env.GITHUB_PAGES === 'true' ? '/frission/' : '/',
  plugins: [react(), tailwindcss()],
  test: { environment: 'jsdom', include: ['src/tests/**/*.test.ts'] },
});
