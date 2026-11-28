import { test, expect, type Page } from '@playwright/test';

async function getGameDims(page: Page): Promise<{ w: number; h: number }> {
  return page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scale: { width: number; height: number } } }).__PHASER_GAME__;
    return { w: g?.scale.width ?? 360, h: g?.scale.height ?? 640 };
  });
}

async function tapGameCoord(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const dims = await getGameDims(page);
  const x = box!.x + box!.width * (gx / dims.w);
  const y = box!.y + box!.height * (gy / dims.h);
  await page.mouse.click(x, y);
}

async function getActiveSceneKeys(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { scene: { getScenes: (active?: boolean) => Array<{ scene: { key: string } }> } } }).__PHASER_GAME__;
    if (!g) return [];
    return g.scene.getScenes(true).map((s) => s.scene.key);
  });
}

async function getGameFlags(page: Page): Promise<{ paused: boolean; ended: boolean; scrollX: number; scrollY: number }> {
  return page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: {
        scene: {
          getScene: (k: string) => {
            paused?: boolean;
            ended?: boolean;
            cameras?: { main: { scrollX: number; scrollY: number } };
          };
        };
      };
    }).__PHASER_GAME__;
    const gs = g?.scene.getScene('GameScene');
    return {
      paused: Boolean(gs?.paused),
      ended: Boolean(gs?.ended),
      scrollX: gs?.cameras?.main?.scrollX ?? 0,
      scrollY: gs?.cameras?.main?.scrollY ?? 0,
    };
  });
}

test('Fills tall mobile screen with zero letterbox bars and all buttons work cleanly', async ({ page }) => {
  const errors: string[] = [];
  const failedUrls: string[] = [];

  page.on('pageerror', (err) => {
    console.error('PAGEERROR:', err.message);
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('CONSOLE_ERROR:', msg.text());
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
  });

  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });

  // Verify canvas fills full 390x844 mobile viewport with zero top/bottom letterbox bars
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(388);
  expect(box!.height).toBeGreaterThanOrEqual(840);

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));
  const cy = Math.round(dims.h / 2);

  // 1. Splash -> MenuScene
  await page.waitForTimeout(1000);
  await tapGameCoord(page, 180, cy);
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');
  await page.screenshot({ path: '/tmp/webrush-menu-tall.png' });

  // 2. Story Mode -> Time Attack tab -> Story tab -> Level 1 -> GameScene
  await tapGameCoord(page, 180, menuStartY + menuGapY); // STORY MODE
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('LevelSelectScene');

  await tapGameCoord(page, 254, 68); // TIME ATTACK tab
  await page.waitForTimeout(150);
  await tapGameCoord(page, 106, 68); // STORY (10) tab
  await page.waitForTimeout(150);
  await tapGameCoord(page, 180, 114); // Level 1
  await page.waitForTimeout(450);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);
  await page.screenshot({ path: '/tmp/webrush-gameplay-tall.png' });

  // 3. Click HUD Pause button -> Pause overlay
  await tapGameCoord(page, dims.w - 22, 24);
  await page.waitForTimeout(200);
  expect((await getGameFlags(page)).paused).toBe(true);

  await tapGameCoord(page, 180, cy + 28); // CTRL toggle
  await page.waitForTimeout(120);
  await tapGameCoord(page, 180, cy + 74); // AUDIO toggle
  await page.waitForTimeout(120);
  await tapGameCoord(page, 180, cy - 64); // RESUME
  await page.waitForTimeout(180);
  expect((await getGameFlags(page)).paused).toBe(false);

  // Pause -> RESTART -> Pause -> MAIN MENU
  await tapGameCoord(page, dims.w - 22, 24);
  await page.waitForTimeout(180);
  await tapGameCoord(page, 180, cy - 18); // RESTART
  await page.waitForTimeout(350);
  expect((await getGameFlags(page)).paused).toBe(false);

  await tapGameCoord(page, dims.w - 22, 24);
  await page.waitForTimeout(180);
  await tapGameCoord(page, 180, cy + 120); // MAIN MENU
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 4. SkinsScene -> arrows -> pose -> back
  const skinsCenterY = Math.round(dims.h * 0.45);
  await tapGameCoord(page, 180, menuStartY + menuGapY * 4);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('SkinsScene');
  await tapGameCoord(page, dims.w - 56, skinsCenterY - 90);
  await tapGameCoord(page, 180, skinsCenterY + 86);
  await tapGameCoord(page, 28, 30);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 5. HighScoresScene -> back
  await tapGameCoord(page, 116, menuStartY + menuGapY * 5);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('HighScoresScene');
  await tapGameCoord(page, 28, 30);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 6. SettingsScene -> Music toggle -> Reset Cancel -> Back
  const settingsTopY = Math.round(dims.h * 0.49) - 162;
  await tapGameCoord(page, 244, menuStartY + menuGapY * 5);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('SettingsScene');
  await tapGameCoord(page, dims.w - 96, settingsTopY);
  await tapGameCoord(page, 180, settingsTopY + 310);
  await page.waitForTimeout(120);
  await tapGameCoord(page, 244, settingsTopY + 324);
  await page.waitForTimeout(120);
  await tapGameCoord(page, 28, 30);
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 7. Play Now -> Game Over -> Play Again -> Main Menu
  await tapGameCoord(page, 180, menuStartY);
  await page.waitForTimeout(350);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST GAME OVER');
  });
  await page.waitForTimeout(250);
  expect((await getGameFlags(page)).ended).toBe(true);

  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(400);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});
