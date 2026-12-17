import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist'
  ]
});

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('http://127.0.0.1:4173', {
    waitUntil: 'domcontentloaded',
    timeout: 60000
  });
  await page.waitForSelector('#detailName', { timeout: 60000 });
  await page.waitForSelector('#world canvas', { timeout: 60000 });

  assert.match(await page.locator('#detailName').textContent(), /솔바람 마을/);

  const canvas = await page.locator('#world canvas').evaluate(element => ({
    width: element.width,
    height: element.height,
    visibleWidth: element.getBoundingClientRect().width
  }));
  assert.ok(canvas.width > 0 && canvas.height > 0 && canvas.visibleWidth > 0);

  await page.click('#start');
  await page.click('#step');
  await page.waitForFunction(
    () => document.querySelector('#date')?.textContent !== '1년 봄',
    null,
    { timeout: 10000 }
  );

  const details = await page.locator('#detailBody').innerText();
  assert.match(details, /지역 생산 특성/);
  assert.match(details, /목재 저장량/);
  assert.match(details, /석재 저장량/);
  assert.match(details, /교환 가치 지수/);
  assert.match(details, /활성 교역로/);

  const tradeButton = page.locator('#policyTrade');
  assert.equal(await tradeButton.isDisabled(), false);
  await tradeButton.click();
  assert.match(await page.locator('#detailBody').innerText(), /교역 참여 단계/);

  assert.deepEqual(pageErrors, []);
  console.log('Browser smoke test passed: scene, settlement details, manual year advance, and trade policy.');
} finally {
  await browser.close();
}
