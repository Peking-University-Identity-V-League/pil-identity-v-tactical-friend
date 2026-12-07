import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('http://127.0.0.1:7300/');
await page.locator('.home-card').first().click();
await page.waitForTimeout(800);
const info = await page.evaluate(() => {
  const raw = localStorage.getItem('idv5_tactic_v1') || '';
  const data = JSON.parse(raw || '{}');
  const size = (value) => JSON.stringify(value || {}).length;
  return {
    totalBytes: raw.length,
    keys: Object.keys(data),
    boards: size(data.boards),
    regions: size(data.regions),
    dedMarks: size(data.dedMarks),
    display: size(data.display),
    draw: size(data.draw),
    mstyle: size(data.mstyle),
    dungeon: size(data.dungeon),
    chairs: size(data.chairs),
    boxes: size(data.boxes),
    spawns: size(data.spawns),
    rot: size(data.rot),
    selDisplay: size(data.selDisplay),
    mapCount: Object.keys(data.boards || {}).length,
  };
});
console.log(JSON.stringify(info, null, 2));
await browser.close();
