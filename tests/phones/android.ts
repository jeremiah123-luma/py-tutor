// The same browser tests, in real Chrome on an Android phone (an emulator). playwright.android.config.ts points
// '@playwright/test' here, so the test files don't change: they get a page on the phone in place of one on the computer.
import { _android as android } from 'playwright';
import { test as base, type Page } from 'playwright/test';

export * from 'playwright/test';

export const test = base.extend({
  context: async ({ baseURL }, use, info) => {
    const [device] = await android.devices();
    if (!device) throw new Error('no Android device');
    device.setDefaultTimeout(60_000);
    const context = await device.launchBrowser({ baseURL, viewport: null, hasTouch: true, acceptDownloads: false, args: ['--disable-fre', '--no-first-run', '--no-default-browser-check'] });
    // one Chrome for every test: start each one as a phone that has never been here
    const first = context.pages()[0] ?? (await context.newPage());
    const cdp = await context.newCDPSession(first);
    await cdp.send('Storage.clearDataForOrigin', { origin: new URL(baseURL!).origin, storageTypes: 'all' });
    await cdp.detach();
    await context.clearCookies();
    // a finger's tap, not a mouse
    const proto = Object.getPrototypeOf(first.locator('body')) as { click: unknown; tap: (o?: object) => Promise<void>; phone?: boolean };
    if (!proto.phone) {
      proto.phone = true;
      proto.click = function (this: { tap: (o?: object) => Promise<void> }, o?: object) {
        return this.tap(o);
      };
    }
    await use(context);
    if (info.status !== info.expectedStatus) await device.screenshot({ path: info.outputPath('phone.png') }).catch(() => {});
    await context.close();
    await device.close();
  },
  page: async ({ context }, use) => {
    const page: Page = context.pages()[0] ?? (await context.newPage());
    page.setDefaultTimeout(45_000);
    const size = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
    page.viewportSize = () => size; // the phone's own, which Playwright doesn't know
    await use(page);
  },
});
export default test;
