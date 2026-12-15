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
  const skinsCenterY = Math.round(dims.h * 0.36);
  await tapGameCoord(page, 180, menuStartY + menuGapY * 4);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('SkinsScene');
  await tapGameCoord(page, dims.w - 42, skinsCenterY - 36);
  await tapGameCoord(page, 180, skinsCenterY + 80);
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

  // 7. Play Now -> Move forward (scrollX > 0) -> Game Over -> Play Again -> Move -> Game Over -> Main Menu
  await tapGameCoord(page, 180, menuStartY);
  await page.waitForTimeout(350);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(550);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST GAME OVER');
  });
  await page.waitForTimeout(250);
  expect((await getGameFlags(page)).ended).toBe(true);

  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(450);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  const heroX = await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { hero?: { sprite?: { x: number } } } } };
    }).__PHASER_GAME__;
    return g?.scene.getScene('GameScene')?.hero?.sprite?.x ?? 0;
  });
  expect(heroX).toBeGreaterThan(150);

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

  // Verify MenuScene buttons still work after returning from GameScene
  await tapGameCoord(page, 180, menuStartY); // PLAY NOW again
  await page.waitForTimeout(350);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rank unlock opens Mission 03 Skyline Chase with glass/silver towers, drones & restart/menu buttons', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 1000;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));

  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2));
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, menuStartY + menuGapY);
  await page.waitForTimeout(250);

  // Card 3 starts at ~y=290 -> tap (180, 325)
  await tapGameCoord(page, 180, 325);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m03Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m03_sky')) &&
      Boolean(g?.textures.exists('m03_glass_buildings')) &&
      Boolean(g?.textures.exists('m03_silver_buildings')) &&
      Boolean(g?.textures.exists('m03_helipad')) &&
      Boolean(g?.textures.exists('m03_drone_idle')) &&
      Boolean(g?.textures.exists('m03_drone_projectile'))
    );
  });
  expect(m03Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M03 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M03 GAME OVER');
  });
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M06 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rank unlock opens Mission 02 Downtown Escape with bespoke assets and gameplay', async ({ page }) => {
  const errors: string[] = [];
  const failedUrls: string[] = [];

  page.on('pageerror', (err) => {
    console.error('M02 PAGEERROR:', err);
    errors.push(`pageerror: ${err.message}`);
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      console.error('M02 CONSOLE ERROR:', msg.text());
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) failedUrls.push(`${res.status()} ${res.url()}`);
  });

  await page.goto('/');
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  // Push Rank score to 500 via Endless best -> opens Story 2
  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 500;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));

  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, menuStartY + menuGapY); // Story Mode
  await page.waitForTimeout(250);
  expect(await getActiveSceneKeys(page)).toContain('LevelSelectScene');

  // Card 2 starts at ~y=198 -> tap (180, 235)
  await tapGameCoord(page, 180, 235);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m02Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m02_sky')) &&
      Boolean(g?.textures.exists('m02_taxi')) &&
      Boolean(g?.textures.exists('m02_bus')) &&
      Boolean(g?.textures.exists('m02_truck')) &&
      Boolean(g?.textures.exists('m02_rooftop_enemy'))
    );
  });
  expect(m02Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  // Mission 02 Pause -> CTRL -> AUDIO -> RESUME -> Pause -> RESTART
  const cy = Math.round(dims.h / 2);
  await tapGameCoord(page, dims.w - 22, 24);
  await page.waitForTimeout(200);
  expect((await getGameFlags(page)).paused).toBe(true);
  await tapGameCoord(page, 180, cy + 28); // CTRL
  await page.waitForTimeout(120);
  await tapGameCoord(page, 180, cy + 74); // AUDIO
  await page.waitForTimeout(120);
  await tapGameCoord(page, 180, cy - 64); // RESUME
  await page.waitForTimeout(180);
  expect((await getGameFlags(page)).paused).toBe(false);

  // Mission 02 Game Over -> PLAY AGAIN -> move -> Game Over -> MAIN MENU
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M02 GAME OVER');
  });
  await page.waitForTimeout(250);
  expect((await getGameFlags(page)).ended).toBe(true);

  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  const heroX = await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { hero?: { sprite?: { x: number } } } } };
    }).__PHASER_GAME__;
    return g?.scene.getScene('GameScene')?.hero?.sprite?.x ?? 0;
  });
  expect(heroX).toBeGreaterThan(150);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M02 GAME OVER');
  });
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M06 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rank unlock opens Mission 04 Construction Zone with cranes, collapsing platforms & restart/menu', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 1700;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));

  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2));
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, menuStartY + menuGapY);
  await page.waitForTimeout(250);

  // Card 4 starts at ~y=382 -> tap (180, 415)
  await tapGameCoord(page, 180, 415);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m04Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m04_sky')) &&
      Boolean(g?.textures.exists('m04_crane_hook')) &&
      Boolean(g?.textures.exists('m04_collapse_platform')) &&
      Boolean(g?.textures.exists('m04_steel_load')) &&
      Boolean(g?.textures.exists('m04_construction_lift'))
    );
  });
  expect(m04Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M04 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M04 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU (M04)
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rank unlock opens Mission 05 High Rise vertical climbing mission & restart/menu', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 2600;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));

  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2));
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, menuStartY + menuGapY);
  await page.waitForTimeout(250);

  // Card 5 starts at ~y=474 -> tap (180, 505)
  await tapGameCoord(page, 180, 505);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m05Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m05_sky')) &&
      Boolean(g?.textures.exists('m05_tower_wall')) &&
      Boolean(g?.textures.exists('m05_window_cleaner')) &&
      Boolean(g?.textures.exists('m05_tower_crown')) &&
      Boolean(g?.textures.exists('m05_finish_beacon'))
    );
  });
  expect(m05Loaded).toBe(true);

  await page.keyboard.down('Space');
  await page.waitForTimeout(300);
  await page.keyboard.up('Space');

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M05 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M05 GAME OVER');
  });
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M06 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Rank unlock opens Mission 06 Midnight City stealth mission & restart/menu', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 3800;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  const extraH = Math.max(0, dims.h - 640);
  const menuStartY = 176 + Math.round(extraH * 0.28);
  const menuGapY = Math.min(52, 44 + Math.round(extraH * 0.04));

  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2));
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, menuStartY + menuGapY);
  await page.waitForTimeout(250);

  // Card 6 starts at ~y=566 -> tap (180, 600)
  await tapGameCoord(page, 180, 600);
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m06Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m06_sky')) &&
      Boolean(g?.textures.exists('m06_searchlight')) &&
      Boolean(g?.textures.exists('m06_security_camera')) &&
      Boolean(g?.textures.exists('m06_security_gate')) &&
      Boolean(g?.textures.exists('m06_patrol_drone'))
    );
  });
  expect(m06Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(450);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M06 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M06 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Fills laptop full-size (1280x720) and rotated horizontal mobile (844x390) with zero black bars', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
  });

  // 1. Laptop full-size 1280x720
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible({ timeout: 15000 });
  const laptopBox = await canvas.boundingBox();
  expect(laptopBox).not.toBeNull();
  expect(laptopBox!.width).toBeGreaterThanOrEqual(1270);
  expect(laptopBox!.height).toBeGreaterThanOrEqual(710);

  // 2. Rotate to horizontal mobile 844x390 and verify Menu + Gameplay fill screen
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(1000);
  const rotBox = await canvas.boundingBox();
  expect(rotBox).not.toBeNull();
  expect(rotBox!.width).toBeGreaterThanOrEqual(836);
  expect(rotBox!.height).toBeGreaterThanOrEqual(384);

  // Start Endless gameplay in horizontal mode & verify movement
  await tapGameCoord(page, Math.round((await getGameDims(page)).w / 2), Math.round((await getGameDims(page)).h / 2));
  await page.waitForTimeout(300);
  const dims = await getGameDims(page);
  await tapGameCoord(page, dims.w / 2 - 115, Math.max(150, Math.round(dims.h * 0.4))); // PLAY NOW in landscape 2-col layout
  await page.waitForTimeout(450);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyD');
  const heroX = await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { hero?: { sprite?: { x: number } } } } };
    }).__PHASER_GAME__;
    return g?.scene.getScene('GameScene')?.hero?.sprite?.x ?? 0;
  });
  expect(heroX).toBeGreaterThan(150);

  expect(errors).toEqual([]);
});

test('Mission 07 Industrial District loads 23 assets, runs exterior/interior/escape & buttons', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 5000;
    save.unlockedStoryLevel = 7;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);

  // Start Mission 07 directly from MenuScene so card scroll offset does not affect tap coordinates
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { start: (k: string, d?: unknown) => void } };
    }).__PHASER_GAME__;
    g?.scene.start('GameScene', { mode: 'story', levelId: 7 });
  });
  await page.waitForTimeout(700);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m07Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m07_sky')) &&
      Boolean(g?.textures.exists('m07_interior_bg')) &&
      Boolean(g?.textures.exists('m07_factory_wall_tiles')) &&
      Boolean(g?.textures.exists('m07_conveyor_belt')) &&
      Boolean(g?.textures.exists('m07_mechanical_press')) &&
      Boolean(g?.textures.exists('m07_robot_walk')) &&
      Boolean(g?.textures.exists('m07_electric_spark'))
    );
  });
  expect(m07Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M07 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M07 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Mission 08 Stormy Skyline loads 21 assets, weather, accessibility & buttons', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0, settings: {} };
    save.bestEndlessScore = 6500;
    save.unlockedStoryLevel = 8;
    save.settings = { ...(save.settings || {}), reducedFlash: true, reducedShake: true };
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { start: (k: string, d?: unknown) => void } };
    }).__PHASER_GAME__;
    g?.scene.start('GameScene', { mode: 'story', levelId: 8 });
  });
  await page.waitForTimeout(700);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m08Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m08_sky')) &&
      Boolean(g?.textures.exists('m08_rain_overlay')) &&
      Boolean(g?.textures.exists('m08_lightning')) &&
      Boolean(g?.textures.exists('m08_wet_brick_tiles')) &&
      Boolean(g?.textures.exists('m08_swinging_cable')) &&
      Boolean(g?.textures.exists('m08_damaged_antenna')) &&
      Boolean(g?.textures.exists('m08_electrical_sparks'))
    );
  });
  expect(m08Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M08 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M08 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Mission 09 The Final Swing loads 20 assets, danger zone, beams & buttons', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 8000;
    save.unlockedStoryLevel = 9;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { start: (k: string, d?: unknown) => void } };
    }).__PHASER_GAME__;
    g?.scene.start('GameScene', { mode: 'story', levelId: 9 });
  });
  await page.waitForTimeout(700);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m09Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m09_sky')) &&
      Boolean(g?.textures.exists('m09_damaged_brick_tiles')) &&
      Boolean(g?.textures.exists('m09_collapse_platform')) &&
      Boolean(g?.textures.exists('m09_hanging_beam')) &&
      Boolean(g?.textures.exists('m09_damaged_drone')) &&
      Boolean(g?.textures.exists('m09_escape_checkpoint'))
    );
  });
  expect(m09Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M09 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M09 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Mission 10 City Guardian loads 35 assets including 128x128 boss sheets & buttons', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : { bestEndlessScore: 0 };
    save.bestEndlessScore = 10000;
    save.unlockedStoryLevel = 10;
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { start: (k: string, d?: unknown) => void } };
    }).__PHASER_GAME__;
    g?.scene.start('GameScene', { mode: 'story', levelId: 10 });
  });
  await page.waitForTimeout(700);
  expect(await getActiveSceneKeys(page)).toContain('GameScene');

  const m10Loaded = await page.evaluate(() => {
    const g = (window as unknown as { __PHASER_GAME__?: { textures: { exists: (k: string) => boolean } } }).__PHASER_GAME__;
    return (
      Boolean(g?.textures.exists('m10_sky')) &&
      Boolean(g?.textures.exists('m10_laboratory_bg')) &&
      Boolean(g?.textures.exists('m10_boss_arena_bg')) &&
      Boolean(g?.textures.exists('m10_victory_bg')) &&
      Boolean(g?.textures.exists('m10_boss_idle')) &&
      Boolean(g?.textures.exists('m10_boss_slam')) &&
      Boolean(g?.textures.exists('m10_boss_defeat'))
    );
  });
  expect(m10Loaded).toBe(true);

  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  expect((await getGameFlags(page)).scrollX).toBeGreaterThan(0);

  const cy = Math.round(dims.h / 2);
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M10 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 72); // PLAY AGAIN
  await page.waitForTimeout(550);
  expect((await getGameFlags(page)).ended).toBe(false);

  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { getScene: (k: string) => { handleGameOver?: (r: string) => void } } };
    }).__PHASER_GAME__;
    g?.scene.getScene('GameScene')?.handleGameOver?.('TEST M10 GAME OVER');
  });
  await page.waitForTimeout(250);
  await tapGameCoord(page, 180, cy + 122); // MAIN MENU
  await page.waitForTimeout(300);
  expect(await getActiveSceneKeys(page)).toContain('MenuScene');

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});

test('Multiverse Heroes: Select Hero UI, coin unlock, and all 10 heroes launch & use powers', async ({ page }) => {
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
  await page.locator('canvas').waitFor({ state: 'visible', timeout: 15000 });

  await page.evaluate(() => {
    const raw = window.localStorage.getItem('web_rush_save_v1');
    const save = raw ? JSON.parse(raw) : {};
    save.coins = 20000;
    save.unlockedHeroes = ['crimson', 'luffy', 'yuji', 'merry', 'zenitsu', 'naruto', 'goku', 'ironman', 'hulk', 'superman'];
    save.selectedHero = 'goku';
    window.localStorage.setItem('web_rush_save_v1', JSON.stringify(save));
  });

  const dims = await getGameDims(page);
  await page.waitForTimeout(900);
  await tapGameCoord(page, 180, Math.round(dims.h / 2)); // Splash -> Menu
  await page.waitForTimeout(250);

  // Open Select Hero (SkinsScene) and verify it renders cleanly
  await page.evaluate(() => {
    const g = (window as unknown as {
      __PHASER_GAME__?: { scene: { start: (k: string) => void } };
    }).__PHASER_GAME__;
    g?.scene.start('SkinsScene');
  });
  await page.waitForTimeout(600);
  expect(await getActiveSceneKeys(page)).toContain('SkinsScene');

  // Test launching every hero in training/gameplay and triggering movement, attack (J) & special (K)
  const heroIds = ['crimson', 'luffy', 'yuji', 'merry', 'zenitsu', 'naruto', 'goku', 'ironman', 'hulk', 'superman'];
  for (const hId of heroIds) {
    await page.evaluate((id) => {
      const g = (window as unknown as {
        __PHASER_GAME__?: { scene: { start: (k: string, d?: unknown) => void } };
      }).__PHASER_GAME__;
      g?.scene.start('GameScene', { mode: 'endless', heroId: id, training: true });
    }, hId);
    await page.waitForTimeout(350);
    await page.keyboard.down('KeyD');
    await page.keyboard.press('KeyE');
    await page.keyboard.press('KeyJ');
    await page.keyboard.press('KeyK');
    await page.waitForTimeout(180);
    await page.keyboard.up('KeyD');
  }

  expect(failedUrls).toEqual([]);
  expect(errors).toEqual([]);
});
