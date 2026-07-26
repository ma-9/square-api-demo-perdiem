import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // SWC compiles TypeScript with decorator metadata, which NestJS DI needs and
  // Vitest's default esbuild transform does not emit.
  plugins: [swc.vite()],
  test: {
    environment: 'node',
    // reflect-metadata must load before any decorated class is defined.
    setupFiles: ['./tests/reflect.ts'],
    // Set before any test module is imported, so config validation — which runs
    // at bootstrap — has values to find. These are fake; no test reaches the
    // real Square API (see tests/integration/setup.ts).
    env: {
      SQUARE_ACCESS_TOKEN: 'test-token-not-a-real-credential',
      SQUARE_ENVIRONMENT: 'sandbox',
      CACHE_TTL_SECONDS: '300',
      LOG_LEVEL: 'silent',
      NODE_ENV: 'test',
      SQUARE_WEBHOOK_SIGNATURE_KEY: 'test-webhook-signature-key',
      SQUARE_WEBHOOK_NOTIFICATION_URL: 'https://example.test/api/webhooks/square',
    },
    include: ['tests/**/*.test.ts'],
  },
});
