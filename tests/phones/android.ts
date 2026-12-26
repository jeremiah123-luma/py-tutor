// The same browser tests, in real Chrome on an Android phone (an emulator). playwright.android.config.ts points
// '@playwright/test' here, so the test files don't change: they get a page on the phone in place of one on the computer.
import { _android as android } from 'playwright';
import { test as base, type Locator, type Page } from 'playwright/test';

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
      proto.click = async function (this: Locator, o?: { timeout?: number }) {
        // with the keyboard up the page is shifted on the glass, and Playwright can aim at the wrong spot (it checks before
        // it presses, so nothing wrong gets pressed): then put the keyboard away, as a thumb would, and press
        const typing = await this.page().evaluate(() => !!document.activeElement?.matches('input, textarea, [contenteditable="true"]'));
        // Chrome sometimes drops a tap while the keyboard moves. Only a click that never reached the page is tapped again
        // (and said out loud); one that arrived and did nothing is the app's fault, and the test fails.
        const el = await this.elementHandle({ timeout: o?.timeout ?? 45_000 });
        const arm = () => el!.evaluate((e) => {
          const w = window as unknown as { __got?: boolean };
          w.__got = false;
          // (a menu opens as the finger lands, and then covers its own button: that press arrived too)
          for (const k of ['pointerdown', 'click']) window.addEventListener(k, (ev) => (w.__got ||= e.contains(ev.target as Node)), { capture: true });
        });
        const lost = async () => {
          for (let i = 0; i < 15; i++) {
            const st = await el!.evaluate((e) => (window as unknown as { __got?: boolean }).__got !== false || !e.isConnected).catch(() => true);
            if (st) return false;
            await this.page().waitForTimeout(100);
          }
          return true;
        };
        await arm();
        if (!typing) await this.tap(o);
        else
          await this.tap({ ...o, timeout: 5000 }).catch(async () => {
            if (!(await lost())) return; // it did go through, the page was only slow to say so
            await this.page().evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
            await this.page().waitForTimeout(1200);
            await this.tap(o);
          });
        if (await lost()) {
          console.log(`LOST TAP on ${this} (typing: ${typing}) ${await this.page().evaluate(() => JSON.stringify({ inner: innerHeight, vv: visualViewport!.height, top: visualViewport!.offsetTop, y: scrollY }))}`);
          await this.tap(o);
        }
      };
    }
    // the emulator has no graphics chip, and the glow around a right answer (WebGL) stalls it: the app draws its simpler one
    await context.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext as (kind: string, o?: object) => unknown;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: object) {
        return kind.startsWith('webgl') ? null : get.call(this, kind, o);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    await use(context);
    if (info.status !== info.expectedStatus) await device.screenshot({ path: info.outputPath('phone.png') }).catch(() => {});
    await context.close();
    await device.close();
  },
  page: async ({ context }, use) => {
    const page: Page = context.pages()[0] ?? (await context.newPage());
    page.setDefaultTimeout(45_000);
    const size = await page.evaluate(() => ({ width: screen.width, height: Math.round((innerHeight * screen.width) / innerWidth) }));
    page.viewportSize = () => size; // the phone's own, which Playwright doesn't know
    await use(page);
  },
});
export default test;
