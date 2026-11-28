import path from 'path';
import { defineConfig } from 'vitest/config';

// Scope Vite to the server folder so it never loads the Next.js app's
// PostCSS/Tailwind config from the parent directory.
export default defineConfig({
  root: path.resolve(__dirname),
  css: { postcss: { plugins: [] } },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
