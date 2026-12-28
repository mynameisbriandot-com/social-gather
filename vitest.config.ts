import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { environment: 'node', hookTimeout: 60_000, testTimeout: 120_000, include: ['src/**/*.test.ts'], env: { TZ: 'Asia/Kolkata' } } });
