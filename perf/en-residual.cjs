// 英文模式中文残留自动检查（Playwright）
// 运行：NODE_PATH="/Users/cjw/Documents/CEVTUO-Z/node_modules" node perf/en-residual.cjs
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const base = "http://127.0.0.1:8150/manifest-preview/web/index.html";
  const errs = [];
  page.on("pageerror", (e) => errs.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate(async () => {
    localStorage.clear();
    const rs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(rs.map((r) => r.unregister()));
    const ks = await caches.keys();
    await Promise.all(ks.map((k) => caches.delete(k)));
  });
  await page.reload({ waitUntil: "networkidle" });
  await page.click('[data-act="open-case"]');
  await page.waitForTimeout(300);
  await page.click('[data-act="lang"]');
  await page.waitForTimeout(200);
  const views = {};
  for (const h of ["#/", "#/case", "#/case/bid", "#/case/prove", "#/case/clear", "#/case/dossier", "#/case/twins", "#/case/redteam"]) {
    await page.goto(base + h, { waitUntil: "networkidle" });
    await page.waitForTimeout(250);
    // 检查界面骨架与操作区（封面 / 顶栏 / 折页头 / 三关头条 / 导出动作 / 抽屉与新建表单）；
    // 核心确定性数据的专业术语与动态事件日志允许保留原语言。
    const hits = await page.evaluate(() => {
      const nodes = [...document.querySelectorAll(".home, .masthead, .foldout-head, .bid-topline, .clear-topline, .dossier-actions, .dos-gate, .dossier-paper > h3, .tw-heads, .rt-banner, .rt-controls, #provDrawer .ws-list, #provDrawer .key-form, #provDrawer .prov-head")];
      const txt = nodes.map((n) => n.innerText || "").join("\n");
      return (txt.match(/[一-鿿]+/g) || []).filter((x) => x !== "中文");
    });
    views[h] = [...new Set(hits)].slice(0, 8);
  }
  const ok = Object.values(views).every((v) => v.length === 0) && errs.length === 0;
  const out = { at: new Date().toISOString(), ok, views, errors: errs };
  fs.writeFileSync(path.join(__dirname, "en-residual.json"), JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  await browser.close();
  if (!ok) process.exit(1);
})();
