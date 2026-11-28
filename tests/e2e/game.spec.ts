import { test, expect, type Page } from '@playwright/test';

async function tapGameCoord(page: Page, gx: number, gy: number) {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width * (gx / 360);
  const y = box!.y + box!.height * (gy / 640);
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

test('All buttons across Menu, Story, Time Attack, Skins, Scores, Settings, Pause and GameOver work cleanly', async ({
  page,
}) => {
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
  await expect(page.locator('canvas')).toBeVisible({ timeout: 15000 });

  // 1. Splash -> MenuScene
  await page.waitForTimeout(1000);
  await tapGameCoord(page, 180, 320);
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 2. Story Mode -> Time Attack tab -> Story tab -> Level 1 -> GameScene
  await tapGameCoord(page, 180, 222); // STORY MODE
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('LevelSelectScene');

  await tapGameCoord(page, 254, 68); // TIME ATTACK tab
  await page.waitForTimeout(150);
  await tapGameCoord(page, 106, 68); // STORY (10) tab
  await page.waitForTimeout(150);
  await tapGameCoord(page, 180, 114); // Level 1
  await page.waitForTimeout(450);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  // Run right so camera actually scrolls (verifies scrollFactor=0 hitboxes!)
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  const flagsBeforePause = await getGameFlags(page);
  expect(flagsBeforePause.scrollX).toBeGreaterThan(0);

  // 3. Click HUD Pause button -> Pause overlay must open!
  await tapGameCoord(page, 338, 24);
  await page.waitForTimeout(200);
  expect((await getGameFlags(page)).paused).toBe(true);

  // Toggle CTRL & AUDIO inside Pause overlay
  await tapGameCoord(page, 180, 348);
  await page.waitForTimeout(120);
  expect((await getGameFlags(page)).paused).toBe(true);
  await tapGameCoord(page, 180, 394);
  await page.waitForTimeout(120);
  expect((await getGameFlags(page)).paused).toBe(true);

  // Resume button
  await tapGameCoord(page, 180, 256);
  await page.waitForTimeout(180);
  expect((await getGameFlags(page)).paused).toBe(false);

  // Pause again -> Restart button
  await tapGameCoord(page, 338, 24);
  await page.waitForTimeout(180);
  expect((await getGameFlags(page)).paused).toBe(true);
  await tapGameCoord(page, 180, 302); // RESTART
  await page.waitForTimeout(350);
  expect((await getGameFlags(page)).paused).toBe(false);

  // Pause again -> Main Menu button
  await tapGameCoord(page, 338, 24);
  await page.waitForTimeout(180);
  await tapGameCoord(page, 180, 440); // MAIN MENU
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 4. SkinsScene -> next arrow, pose toggle, back
  await tapGameCoord(page, 180, 354); // CHARACTER SKINS
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('SkinsScene');
  await tapGameCoord(page, 304, 185); // Next skin
  await tapGameCoord(page, 180, 362); // Toggle pose
  await tapGameCoord(page, 28, 30); // Back
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 5. HighScoresScene -> back
  await tapGameCoord(page, 116, 398); // SCORES
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('HighScoresScene');
  await tapGameCoord(page, 28, 30); // Back
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 6. SettingsScene -> toggle Music, Reset confirm -> Cancel -> Back
  await tapGameCoord(page, 244, 398); // SETTINGS
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('SettingsScene');
  await tapGameCoord(page, 264, 148); // Toggle Music back on
  await tapGameCoord(page, 180, 458); // Reset Progress
  await page.waitForTimeout(120);
  await tapGameCoord(page, 244, 472); // Cancel Reset
  await page.waitForTimeout(120);
  await tapGameCoord(page, 28, 30); // Back
  await page.waitForTimeout(200);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  // 7. Play Now -> Game Over -> Play Again -> Main Menu
  await tapGameCoord(page, 180, 178); // PLAY NOW
  await page.waitForTimeout(350);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  // Trigger Game Over cleanly (simulates out of lives) and verify PLAY AGAIN and MAIN MENU buttons!
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: {
        scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } };
      };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST GAME OVER');
  });
  await page.waitForTimeout(250);
  expect((await getGameFlags(page)).ended).toBe(true);

  await tapGameCoord(page, 180, 392); // PLAY AGAIN
  await page.waitForTimeout(400);
  expect((await getGameFlags(page)).ended).toBe(false);

  // Trigger Game Over again and verify MAIN MENU button
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: {
        scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } };
      };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, 442); // MAIN MENU
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});
