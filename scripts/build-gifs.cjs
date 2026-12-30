// 录制 CEVTUO MANIFEST 分发页「动效与连线图鉴」GIF（Playwright CDP 截帧 + ffmpeg 调色板）
// 运行：NODE_PATH="/Users/cjw/Documents/CEVTUO-Z/node_modules" node scripts/build-gifs.cjs
// 只跑某几段：ONLY=xray,clear NODE_PATH=... node scripts/build-gifs.cjs
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BASE = "http://127.0.0.1:8150/manifest-preview/web/index.html";
const FF = "/Users/cjw/Library/Application Support/CherryStudio/Toolchain/mise/shims/ffmpeg";
const RAW = "/tmp/mf-gifs-raw";
const OUT = path.join(__dirname, "..", "site-dist", "distribution", "media", "gif");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function inject(page) {
  await page.evaluate(() => {
    if (window.__gif) return;
    const st = document.createElement("style");
    st.textContent = "@keyframes gifPulse{0%{transform:scale(.4);opacity:.85}100%{transform:scale(2.3);opacity:0}}";
    document.head.appendChild(st);
    const c = document.createElement("div"); c.id = "gifCursor";
    c.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9.2 15.1 L12.7 21.8 L15.4 20.4 L12 13.8 L18.6 13.4 Z" fill="#0b0d12" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = "position:fixed;left:-80px;top:-80px;z-index:2147483646;pointer-events:none;transition:left .38s cubic-bezier(.22,.8,.28,1),top .38s cubic-bezier(.22,.8,.28,1);filter:drop-shadow(0 2px 5px rgba(0,0,0,.35))";
    document.body.appendChild(c);
    const r = document.createElement("div"); r.id = "gifRipple";
    r.style.cssText = "position:fixed;left:-80px;top:-80px;z-index:2147483645;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(39,67,224,.16);border:2px solid rgba(39,67,224,.55);pointer-events:none;opacity:0";
    document.body.appendChild(r);
    const cap = document.createElement("div"); cap.id = "gifCap";
    cap.style.cssText = "position:fixed;left:16px;bottom:14px;z-index:2147483644;pointer-events:none;background:rgba(11,13,18,.94);color:#f4f2ec;border-left:4px solid #4d6bff;border-radius:3px;padding:8px 14px;font:600 13px/1.4 -apple-system,'PingFang SC',sans-serif;letter-spacing:.02em;opacity:0;transform:translateY(6px);transition:opacity .28s,transform .28s;max-width:790px;box-shadow:0 8px 24px rgba(0,0,0,.3)";
    document.body.appendChild(cap);
    window.__gif = {
      move(x, y) { c.style.left = (x - 4) + "px"; c.style.top = (y - 2) + "px"; },
      cap(t) { cap.textContent = t; cap.style.opacity = t ? "1" : "0"; cap.style.transform = t ? "translateY(0)" : "translateY(6px)"; },
      clickFx() { r.style.animation = "none"; r.style.left = c.style.left; r.style.top = c.style.top; void r.offsetWidth; r.style.animation = "gifPulse .5s ease-out forwards"; }
    };
  });
}
async function moveTo(page, sel, fx = 0.55, fy = 0.55) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  await sleep(140);
  const box = await loc.boundingBox();
  if (!box) return null;
  const x = box.x + box.width * fx, y = box.y + box.height * fy;
  await page.mouse.move(x, y, { steps: 10 }).catch(() => {});
  await page.evaluate(([x, y]) => window.__gif?.move(x, y), [x, y]);
  return { x, y, box };
}
async function click(page, sel, wait = 500, fx = 0.55, fy = 0.55) {
  const pt = await moveTo(page, sel, fx, fy);
  await sleep(330);
  await page.mouse.click(pt?.x ?? 600, pt?.y ?? 360);
  await page.evaluate(() => window.__gif?.clickFx());
  await sleep(wait);
  return pt;
}
async function caption(page, t) { await page.evaluate((t) => window.__gif?.cap(t), t); }
async function setFoldoutScroll(page, top, smooth = false) {
  await page.evaluate(([top, smooth]) => {
    const body = document.querySelector(".foldout-body");
    if (!body) return;
    body.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  }, [top, smooth]);
  await sleep(smooth ? 650 : 150);
}
async function scrollSectionTop(page, sel, offset = 88) {
  const top = await page.locator(sel).first().evaluate((el, offset) => {
    const body = el.closest(".foldout-body");
    if (!body) return 0;
    return Math.max(0, body.scrollTop + el.getBoundingClientRect().top - body.getBoundingClientRect().top - offset);
  }, offset).catch(() => 0);
  await setFoldoutScroll(page, top, false);
}

async function open(page, url, sel) {
  let lastErr = null;
  for (let i = 0; i < 5; i++) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    try { await page.waitForSelector(sel, { timeout: 9000 }); return; } catch (e) { lastErr = e; await sleep(450); }
  }
  throw lastErr;
}

const GIFS = [
  {
    name: "01-xray-wires", width: 960, fps: 12, colors: 160,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/prove", ".xray-bar");
      await sleep(700); await inject(page);
      await page.evaluate(() => { const b = document.querySelector('[data-act="prove-play"]'); if (b && b.textContent.includes("暂停")) b.click(); });
      await sleep(200);
      await setFoldoutScroll(page, 58, false);
      await caption(page, "① 按住「编组」滑块 600ms（或按住 ⌥ 悬停）→ 亮起 X-Ray 耦合丝线");
      const sel = 'input[data-slider-field="cars"]';
      const info = await page.locator(sel).first().evaluate((el) => ({ min: +el.min, max: +el.max, val: +el.value, box: el.getBoundingClientRect().toJSON() }));
      const xOf = (v) => info.box.x + 8 + ((v - info.min) / (info.max - info.min)) * (info.box.width - 16);
      const y = info.box.y + info.box.height * 0.55;
      await page.mouse.move(xOf(info.val), y, { steps: 10 });
      await page.evaluate(([x, y]) => window.__gif?.move(x, y), [xOf(info.val), y]);
      await sleep(380);
      mark("start");
      await page.mouse.down();
      await page.evaluate(() => window.__gif?.clickFx());
      await sleep(1450);
      await caption(page, "每根丝 = 该输入影响的下游输出（终点蓝点落在对应的数值框上）");
      await sleep(950);
      await caption(page, "② 按住拖动滑块：顶部实时预演（不改案卷、不写事件）");
      for (let v = 29; v >= 27; v -= 0.25) {
        await page.mouse.move(xOf(v), y);
        await page.evaluate(([x, y]) => window.__gif?.move(x, y), [xOf(v), y]);
        await sleep(45);
      }
      await sleep(1150);
      await page.mouse.up();
      await page.evaluate(() => window.__gif?.clickFx());
      await sleep(550);
      await caption(page, "③ 松手才落改动：节拍 28.1→26.2 min · 余量 +1.9→+3.8 min · 采集点 58→54");
      await sleep(1500);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "02-clear-metro", width: 960, fps: 12, colors: 160,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/clear", ".clear-metro svg");
      await inject(page);
      mark("start");
      await caption(page, "① 通关线路图入场：六域主线依次绘出，站点圆点逐个弹出");
      await sleep(1650);
      await caption(page, "② 拨动「电池 2.0 kWh」→ PACK 6→11 天（空运补充站点），发运 D+18→D+23");
      await click(page, '[data-act="toggle-battery"]', 1750);
      await caption(page, "③ What-if「本地代理已签约」→ 移除 REG 备案，ENTITY 12→4 天，风险同步关闭");
      await click(page, '[data-act="clear-whatif"][data-whatif="agentSigned"]', 1650);
      await caption(page, "④ 每次拨动都有精确差异卡：只增删预期站点 / 日期 / 费用 / 关键路径 / 风险");
      await click(page, '[data-act="clear-whatif"][data-whatif="crossBorderCloud"]', 1500);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "03-des-replay", width: 960, fps: 12, colors: 160,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/prove", ".lab2");
      await inject(page);
      await setFoldoutScroll(page, 0, false);
      mark("start");
      await caption(page, "① 离散事件回放：蓝色机器块沿 29 节车厢前进，端点亮起 = 该端采集完成");
      await sleep(2600);
      await caption(page, "② 复核队列的橙点逐个点亮 = 低置信度端转入人工复核（5%）");
      await click(page, '[data-act="prove-speed"][data-speed="4"]', 1800);
      await caption(page, "③ 4× 倍速跑完：电量条下探，事件计数走到 120/120");
      await sleep(1500);
      await caption(page, "同输入同事件同哈希：整列节拍 28.1 min · 余量 +1.9 min（限制 30:00）");
      await sleep(1400);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "04-three-gate-linkage", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1", ".home-right");
      await sleep(350); await inject(page);
      await moveTo(page, ".home-right");
      mark("start");
      await caption(page, "① 封面抽卷 → 活舱单：三关共享同一份事件溯源状态");
      await click(page, ".home-right", 1050, 0.5, 0.5);
      await caption(page, "② 电池 1.2 → 2.0 kWh：每按一次 +0.2，旧值划掉、新值滚动");
      for (let i = 0; i < 4; i++) await click(page, '[data-act="batt-inc"]', 520, 0.5, 0.5);
      await caption(page, "③ 跨过 2.0 kWh：CLEAR 空运受限 · 最早发运 D+18 → D+23 · 改动摘要记入事件");
      await sleep(1500);
      await caption(page, "④ 拖底部胶片带倒带：回看 #0 时刻（只读），再「回到现在」");
      await page.locator("#scrub").evaluate((el) => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
      await sleep(900);
      await click(page, '[data-act="fs-now"]', 900, 0.5, 0.5);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "05-redteam-storm", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/redteam", ".rt-stage");
      await sleep(150); await inject(page);
      mark("start");
      await caption(page, "① 红队风暴：6 张风暴卡只在副本上重跑，不改原案哈希");
      await sleep(1050);
      await caption(page, "② ⚡ 放风暴：红色扫描线扫过，三关按崩坏顺序依次翻红");
      await click(page, '[data-act="rt-storm"]', 1950, 0.5, 0.5);
      await caption(page, "③ PROVE@ST-LABOR 先崩 → BID@ST-ACC → CLEAR@ST-CERT；#1 = 最脆弱一环");
      await sleep(1750);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "06-twins-redlines", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case", '[data-act="batt-inc"]');
      await sleep(500); await inject(page);
      await click(page, '[data-act="batt-inc"]', 420, 0.5, 0.5);
      await click(page, '[data-act="batt-inc"]', 420, 0.5, 0.5);
      for (let i = 0; i < 3; i++) await click(page, '[data-act="cars-dec"]', 380, 0.5, 0.5);
      mark("start");
      await caption(page, "① 先在活舱单改电池 / 编组，再打开「对案台」");
      await click(page, '[data-act="open-twins"]', 900, 0.5, 0.5);
      await caption(page, "② 卷 A 拖到事件 #0（初始）↔ 卷 B（现在）：逐项 diff");
      await page.locator("#twinSeq").evaluate((el) => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); });
      await sleep(1700);
      await caption(page, "③ 橙红细线 = 左右差异项的对应关系；中间芯片 = 因果（哪个改动造成）");
      await click(page, '.tw-cause', 1150, 0.5, 0.5);
      await caption(page, "④ 顶部三关差异计数（BID / PROVE / CLEAR）实时汇总");
      await sleep(1150);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "07-dossier-press", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/dossier", ".dossier-paper");
      await inject(page);
      mark("start");
      await caption(page, "① 案卷压印：BID / PROVE / CLEAR 三色印章依次盖下（黑 = 通过，黄 = 有缺口，红 = 阻塞）");
      await sleep(1700);
      await caption(page, "② 导出闸门：21/21 数值出处覆盖 · 隐私闸门 · 过期检查 · 状态哈希");
      await setFoldoutScroll(page, 520, true);
      await sleep(1400);
      await caption(page, "③ 附录 A 风险纪要 / 附录 B 对案台记录 / 出处附录（每个数字可追问来源）");
      await setFoldoutScroll(page, 980, true);
      await sleep(1400);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "08-backsolve-slider", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/prove", "#prove-backsolve");
      await sleep(600); await inject(page);
      await scrollSectionTop(page, "#prove-backsolve");
      mark("start");
      await caption(page, "① Backsolve 反推：目标「回本 ≤ 18 月」，右侧按敏感度给出可选杠杆");
      await sleep(1050);
      await caption(page, "② 点「回本 ≤ 14 月」：步进二分实时求根 → 可行域、推荐值、包络");
      await click(page, '[data-act="bs-preset"][data-target="payback"][data-value="14"]', 1150, 0.5, 0.5);
      await caption(page, "③ 换杠杆 A-06 设备单价 → 无解：最好只能到 14.3 月，差距 0.3 月");
      await click(page, '[data-act="bs-param"][data-param="unitPriceM"]', 1000, 0.5, 0.5);
      await caption(page, "④ 换回 A-01 当地人工成本 → 可行域 ≥ ¥7,150/月；点「应用至案卷 →」");
      await click(page, '[data-act="bs-param"][data-param="laborCostYuanMonth"]', 850, 0.5, 0.5);
      await click(page, '[data-act="bs-apply"]', 1250, 0.5, 0.5);
      await caption(page, "⑤ 应用写入事件日志与出处账本，三关联动、可倒带（不改历史）");
      await sleep(1150);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "09-forge-acceptance", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/prove", "#prove-forge");
      await sleep(600); await inject(page);
      await scrollSectionTop(page, "#prove-forge");
      mark("start");
      await caption(page, "① Acceptance Forge：置信 95% / 允许误差 ±3% → 最小样本量 N = 388（正态 380 / Wilson 215）");
      await sleep(1400);
      await caption(page, "② 点「99%」：正态 + Wilson 最小样本量、通过判定、复测规则实时重算");
      await click(page, '[data-act="forge-param"][data-key="confidence"][data-val="0.99"]', 1000, 0.5, 0.5);
      await caption(page, "③ 再收紧到 ±2%：N 继续上升，4×5 现场条件抽检矩阵同步重排");
      await click(page, '[data-act="forge-param"][data-key="marginPct"][data-val="0.02"]', 1050, 0.5, 0.5);
      await caption(page, "④ 点「写入验收协议 →」才落事件（盖章），预览阶段不改案卷");
      await click(page, '[data-act="forge-commit"]', 1300, 0.5, 0.5);
      await caption(page, "");
      await sleep(300);
    }
  },
  {
    name: "10-bid-scan", width: 960, fps: 12, colors: 150,
    async run(page, mark) {
      await open(page, BASE + "?sample=1#/case/bid", ".proof");
      await inject(page);
      mark("start");
      await caption(page, "① BID 读标：钴蓝扫描线扫过 RFP 原文锚点，右侧同步需求体检 SL-01~08");
      await sleep(1650);
      await caption(page, "② 判一条条款为「偏离」→ 记分卡、左列裁决与顶栏 BID 灯同时重算");
      await click(page, '[data-act="clause-set"][data-clause="c04"][data-status="Deviate"]', 1150, 0.5, 0.5);
      await caption(page, "③ 澄清问题单：发现 → 澄清 → 已发出 / 已回复，逐条推进");
      const clar = page.locator('[data-act="clar-next"]').first();
      if (await clar.count()) await click(page, '[data-act="clar-next"]', 1100, 0.5, 0.5);
      await caption(page, "所有改动都进事件日志，可倒带、可复算哈希");
      await sleep(1200);
      await caption(page, "");
      await sleep(300);
    }
  },
];

async function startScreencast(page) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", (f) => {
    frames.push({ t: f.metadata.timestamp, data: f.data });
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 86, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  return { cdp, frames };
}

async function frameAt(page) {
  const buf = await page.screenshot({ type: "jpeg", quality: 86 });
  return buf.toString("base64");
}

(async () => {
  const only = (process.env.ONLY || "").split(",").filter(Boolean);
  const browser = await chromium.launch();
  for (const g of GIFS) {
    if (only.length && !only.some((k) => g.name.includes(k))) continue;
    const w = g.width || 960, fps = g.fps || 12, colors = g.colors || 160;
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    const rec = await startScreencast(page);
    let tStart = 0, tEnd = 0, baseFrame = null;
    const mark = async (k) => { if (k === "start") { tStart = Date.now() / 1000; baseFrame = await frameAt(page); } };
    await g.run(page, mark);
    tEnd = Date.now() / 1000;
    await sleep(120);
    await rec.cdp.send("Page.stopScreencast").catch(() => {});
    await ctx.close();
    const dir = path.join(RAW, g.name);
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const all = [{ t: tStart, data: baseFrame }, ...rec.frames].filter((f) => f && f.t >= tStart - 0.01 && f.t <= tEnd + 0.05).sort((a, b) => a.t - b.t);
    const dur = Math.max(0.4, tEnd - tStart);
    const N = Math.max(2, Math.round(dur * fps));
    let idx = 0;
    for (let i = 0; i < N; i++) {
      const target = tStart + i / fps;
      while (idx + 1 < all.length && all[idx + 1].t <= target + 0.025) idx++;
      fs.writeFileSync(path.join(dir, `f${String(i).padStart(4, "0")}.jpg`), Buffer.from(all[idx].data, "base64"));
    }
    const gif = path.join(OUT, g.name + ".gif");
    const vf = `fps=${fps},scale=${w}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=${colors}:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;
    execFileSync(FF, ["-y", "-framerate", String(fps), "-i", path.join(dir, "f%04d.jpg"), "-vf", vf, "-loop", "0", gif], { stdio: "ignore" });
    console.log("gif", g.name, fs.statSync(gif).size, "bytes", "frames=" + N, "dur=" + dur.toFixed(2), "rawFrames=" + all.length, "errors:", errs.length ? errs.join(" | ") : "none");
    if (!process.env.KEEP_RAW) fs.rmSync(dir, { recursive: true, force: true });
  }
  await browser.close();
})();
