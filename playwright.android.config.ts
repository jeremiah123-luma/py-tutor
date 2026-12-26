import { defineConfig } from 'playwright/test';
// Real Chrome on an Android emulator. Left out: tests that need several browsers at once, or resize the window (a phone can't).
export default defineConfig({
  testDir: 'tests/e2e',
  tsconfig: 'tests/phones/tsconfig.android.json',
  testIgnore: ['**/{accounts,insights,together,tour-account,ipad,layout-clamp,rex,small-screens}.spec.ts'],
  // the film draws every frame itself, far too slow with no graphics chip to test its timing; Skip and what's under it are in welcome and spots
  grepInvert: /Skip before it has begun|leaving the tab pauses it|watched again and again|still plays without|tapping while it loads/,
  timeout: 180_000,
  expect: { timeout: 20_000 },
  retries: 1,
  workers: 1,
  use: { baseURL: 'http://localhost:8787' },
  projects: [{ name: 'phone' }],
});
