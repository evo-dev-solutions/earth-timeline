import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type { Browser, Page } from 'playwright';
import type { Server } from 'node:http';
import { launch, startServer } from './harness';

let server: Server;
let base: string;
let browser: Browser;

before(async () => {
  const s = await startServer();
  server = s.server;
  base = s.url;
  browser = await launch();
});

after(async () => {
  await browser?.close();
  server?.close();
});

async function open(query = ''): Promise<{ page: Page; errors: string[] }> {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.addInitScript(() => localStorage.setItem('earth-timeline:onboarded', '1'));
  await page.goto(base + query);
  await page.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
  return { page, errors };
}

const count = async (page: Page): Promise<number> => page.locator('#list button').count();

test('boots without errors and shows every event at the present day', async () => {
  const { page, errors } = await open();
  assert.ok((await count(page)) >= 40);
  assert.match((await page.textContent('#year-out')) ?? '', /2025 CE/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('moving the slider back hides later events', async () => {
  const { page } = await open();
  await page.locator('#year').fill('200');
  assert.match((await page.textContent('#year-out')) ?? '', /3000 BCE/);
  const n = await count(page);
  assert.ok(n > 0 && n < 10, String(n));
  assert.match((await page.textContent('#era')) ?? '', /Prehistory|Antiquity/);
  await page.close();
});

test('choosing an event in the list shows its details and updates the URL', async () => {
  const { page } = await open();
  await page.click('#list button[data-id="gutenberg"]');
  assert.match((await page.textContent('#details h3')) ?? '', /movable type/);
  assert.match(page.url(), /event=gutenberg/);
  await page.click('#next');
  assert.match((await page.textContent('#details h3')) ?? '', /Columbus/);
  await page.close();
});

test('a shared link restores the year and the event', async () => {
  const { page } = await open('?year=-221&event=qin');
  assert.match((await page.textContent('#details h3')) ?? '', /Qin unifies China/);
  assert.match((await page.textContent('#year-out')) ?? '', /221 BCE/);
  await page.close();
});

test('the language menu translates the page and persists', async () => {
  const { page } = await open('?year=1492&event=columbus');
  assert.equal(await page.locator('#lang option').count(), 12);
  await page.selectOption('#lang', 'fr');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  assert.match((await page.textContent('#details h3')) ?? '', /Colomb/);
  assert.match((await page.textContent('#year-out')) ?? '', /apr\. J\.-C\./);
  await page.reload();
  await page.waitForSelector('body[data-ready="true"]');
  assert.equal(await page.getAttribute('html', 'lang'), 'fr');
  await page.close();
});

test('every language opens from ?lang=, Arabic right to left', async () => {
  const want: Record<string, RegExp> = {
    es: /Colón/,
    'es-419': /Colón/,
    pt: /Colombo/,
    it: /Colombo/,
    de: /Kolumbus/,
    sv: /Columbus/,
    no: /Columbus/,
    ar: /كولومبوس/,
    ja: /コロンブス/,
    zh: /哥伦布/,
  };
  for (const [l, title] of Object.entries(want)) {
    const { page } = await open(`?year=1492&event=columbus&lang=${l}`);
    assert.equal(await page.getAttribute('html', 'lang'), l);
    assert.equal(await page.getAttribute('html', 'dir'), l === 'ar' ? 'rtl' : 'ltr');
    assert.match((await page.textContent('#details h3')) ?? '', title, l);
    await page.close();
  }
});
