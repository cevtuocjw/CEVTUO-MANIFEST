// M5 60fps / 交互延迟自动化基准（Playwright Chromium）
// 运行：cd ~/Documents/Codex/cevtuo-manifest
//   NODE_PATH="/Users/cjw/Documents/CEVTUO-Z/node_modules" node perf/bench.cjs
// 输出：perf/results.json（通过阈值：回放 fps ≥ 50 · 交互重渲染 < 300ms）
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const THRESH = { fps: 50, rerenderMs: 300 };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  await page.goto("http://127.0.0.1:8150/manifest-preview/web/index.html#/case", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  // 1) 交互重渲染延迟：电池 +1（活舱单）
  const batteryMs = await page.evaluate(() => {
    const btn = document.querySelector('[data-act="batt-inc"]');
    const t0 = performance.now();
    btn.click();
    const t1 = performance.now();
    document.querySelector('[data-act="batt-dec"]').click();
    return t1 - t0;
  });
  // 2) 切换 PROVE 折页（首帧绘制）并采样 rAF 2 秒（自动回放中）
  const proveMs = await page.evaluate(() => {
    const t0 = performance.now();
    document.querySelector('.nav-gate[data-gate="prove"]').click();
    return performance.now() - t0;
  });
  await page.waitForTimeout(700);
  const frameStats = await page.evaluate(() => new Promise((resolve) => {
    const stamps = [];
    let start = 0;
    function loop(t) {
      if (!start) start = t;
      stamps.push(t);
      if (t - start >= 2000) {
        const deltas = [];
        for (let i = 1; i < stamps.length; i++) deltas.push(stamps[i] - stamps[i - 1]);
        deltas.sort((a, b) => a - b);
        const total = stamps[stamps.length - 1] - stamps[0];
        resolve({
          frames: stamps.length,
          fps: +((stamps.length - 1) / (total / 1000)).toFixed(1),
          avgFrameMs: +(total / (stamps.length - 1)).toFixed(2),
          p95FrameMs: +deltas[Math.floor(deltas.length * 0.95)].toFixed(2),
        });
      } else requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }));
  // 3) CLEAR What-if 切换重渲染延迟
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  await page.keyboard.press("3"); await page.waitForTimeout(700);
  const clearToggleMs = await page.evaluate(() => {
    const t0 = performance.now();
    document.querySelector('.clear-side [data-act="toggle-lidar"]').click();
    return performance.now() - t0;
  });
  // 4) Red Team 放风暴重渲染延迟
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  await page.keyboard.press("r"); await page.waitForTimeout(700);
  const rtMs = await page.evaluate(() => {
    const t0 = performance.now();
    document.querySelector('[data-act="rt-storm"]').click();
    return performance.now() - t0;
  });
  const result = {
    at: new Date().toISOString(),
    viewport: "1440x900",
    thresholds: THRESH,
    replay: frameStats,
    rerenderMs: { battery: +batteryMs.toFixed(2), proveOpen: +proveMs.toFixed(2), clearWhatIf: +clearToggleMs.toFixed(2), redTeamStorm: +rtMs.toFixed(2) },
    errors: errs,
    pass: frameStats.fps >= THRESH.fps && [batteryMs, proveMs, clearToggleMs, rtMs].every((x) => x < THRESH.rerenderMs) && errs.length === 0,
  };
  fs.writeFileSync(path.join(__dirname, "results.json"), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
  if (!result.pass) process.exit(1);
})();
