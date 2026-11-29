import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
    // Property tests run 100+ cases and share the machine with ~35 parallel
    // workers; the 5 s default timed out under load.
    testTimeout: 20_000,
  },
});
