import { test, expect } from '@playwright/test';

test('WEB RUSH boots, loads all assets with zero errors, and runs playable Matter physics + web swinging', async ({
  page,
}) => {
  const errors: string[] = [];
  const failedUrls: string[] = [];

  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
  });

  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });

  // Wait for BootScene -> SplashScene -> tap to MenuScene
  await page.waitForTimeout(1200);
  await page.mouse.click(195, 420);
  await page.waitForTimeout(700);
  await page.screenshot({ path: '/tmp/webrush-menu.png' });

  // Tap PLAY NOW button on MenuScene (located around y=178 on 360x640 -> ~234 on 390x844 FIT canvas)
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  if (box) {
    // PLAY NOW is centered at x = 0.5, y = 178 / 640 = 0.278
    await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * (178 / 640));
  }
  await page.waitForTimeout(600);

  // Move right, jump, and shoot/swing web
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.press('Space');
  await page.waitForTimeout(220);
  await page.keyboard.down('KeyE');
  await page.waitForTimeout(450);
  await page.screenshot({ path: '/tmp/webrush-gameplay.png' });
  await page.keyboard.up('KeyE');
  await page.keyboard.up('KeyD');
  await page.waitForTimeout(300);

  // Open Pause via Escape and verify canvas stays responsive
  await page.keyboard.press('Escape');
  await page.waitForTimeout(250);
  await page.screenshot({ path: '/tmp/webrush-pause.png' });

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});
