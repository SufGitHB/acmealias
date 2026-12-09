import { defineConfig } from 'vitest/config';

// Shared Vitest settings for `ng test` (angular.json "runnerConfig"), taken from ../idp/frontend.
// The tests run in a time zone that is not UTC, so that a local day and a UTC day differ and a spec
// that builds a date range (the audit filter, the usage panel) can tell them apart.
process.env.TZ = 'Europe/Berlin';

export default defineConfig({
  test: {
    env: { TZ: 'Europe/Berlin' },
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
