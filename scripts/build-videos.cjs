// 录制 CEVTUO MANIFEST 分发页演示视频（Playwright + ffmpeg）
// 运行：NODE_PATH="/Users/cjw/Documents/CEVTUO-Z/node_modules" node scripts/build-videos.cjs
const { chromium } = require("playwright");
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const BASE = "http://127.0.0.1:8150/manifest-preview/web/index.html";
const RAW = "/tmp/mf-videos-raw";
const OUT = path.join(__dirname, "..", "site-dist", "distribution", "media");
fs.mkdirSync(RAW, { recursive: true }); fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function inject(page) {
  await page.evaluate(() => {
    if (window.__vid) return;
    const st = document.createElement("style");
    st.textContent = "@keyframes vidRise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}@keyframes vidPulse{0%{transform:scale(.4);opacity:.85}100%{transform:scale(2.3);opacity:0}}";
    document.head.appendChild(st);
    const c = document.createElement("div"); c.id = "vidCursor";
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9.2 15.1 L12.7 21.8 L15.4 20.4 L12 13.8 L18.6 13.4 Z" fill="#0b0d12" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    c.style.cssText = "position:fixed;left:-80px;top:-80px;z-index:2147483646;pointer-events:none;transition:left .42s cubic-bezier(.22,.8,.28,1),top .42s cubic-bezier(.22,.8,.28,1);filter:drop-shadow(0 2px 5px rgba(0,0,0,.35))";
    document.body.appendChild(c);
    const r = document.createElement("div"); r.id = "vidRipple";
    r.style.cssText = "position:fixed;left:-80px;top:-80px;z-index:2147483645;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(39,67,224,.16);border:2px solid rgba(39,67,224,.55);pointer-events:none;opacity:0";
    document.body.appendChild(r);
    const cap = document.createElement("div"); cap.id = "vidCap";
    cap.style.cssText = "position:fixed;left:22px;bottom:20px;z-index:2147483644;pointer-events:none;background:rgba(11,13,18,.92);color:#f4f2ec;border-radius:10px;padding:10px 16px;font:600 14px/1.4 -apple-system,'PingFang SC',sans-serif;letter-spacing:.02em;box-shadow:0 12px 30px rgba(0,0,0,.3);opacity:0;transform:translateY(8px);transition:opacity .35s,transform .35s;max-width:720px";
    cap.textContent = ""; document.body.appendChild(cap);
    const intro = document.createElement("div"); intro.id = "vidIntro";
    intro.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#0b0d12;color:#f4f2ec;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-end;padding:64px 72px;font-family:'Anton',-apple-system,'PingFang SC',sans-serif;opacity:0;pointer-events:none;transition:opacity .45s ease";
    document.body.appendChild(intro);
    window.__vid = {
      move(x, y) { c.style.left = (x - 4) + "px"; c.style.top = (y - 2) + "px"; },
      cap(t) { cap.textContent = t; cap.style.opacity = t ? "1" : "0"; cap.style.transform = t ? "translateY(0)" : "translateY(8px)"; },
      intro(kicker, title, sub) { if (!title) { intro.style.opacity = "0"; return; } intro.innerHTML = `<div style="font:600 12px/1 -apple-system,sans-serif;letter-spacing:.16em;color:#9db0ff;text-transform:uppercase;margin-bottom:18px">${kicker}</div><div style="font-size:64px;line-height:.92;letter-spacing:-.02em;text-transform:uppercase;max-width:1000px">${title}</div><div style="font:400 20px/1.45 -apple-system,'PingFang SC',sans-serif;color:#c9ced8;margin-top:18px;max-width:760px">${sub}</div>`; intro.style.opacity = "1"; },
      clickFx() { r.style.animation = "none"; r.style.left = c.style.left; r.style.top = c.style.top; void r.offsetWidth; r.style.animation = "vidPulse .5s ease-out forwards"; }
    };
  });
}
async function moveTo(page, sel, dy = 0.55) {
  const loc = page.locator(sel).first();
  await loc.scrollIntoViewIfNeeded().catch(() => {});
  const box = await loc.boundingBox();
  if (!box) return null;
  const x = box.x + box.width * 0.6, y = box.y + box.height * dy;
  await page.mouse.move(x, y, { steps: 12 }).catch(() => {});
  await page.evaluate(([x, y]) => window.__vid?.move(x, y), [x, y]);
  return { x, y };
}
async function click(page, sel, wait = 500, dy = 0.55) {
  const pt = await moveTo(page, sel, dy);
  await sleep(420);
  await page.mouse.click(pt?.x ?? 600, pt?.y ?? 360);
  await page.evaluate(() => window.__vid?.clickFx());
  await sleep(wait);
}
async function caption(page, t) { await page.evaluate((t) => window.__vid?.cap(t), t); }

const VIDEOS = [
  { name: "01-overview", title: "ONE CASE · THREE GATES", sub: "一个出海案，三次过关：读标 → 推演 → 通关，同一份事件溯源舱单。", run: async (page) => {
    await caption(page, "读标 · 推演 · 通关 · 数据对应 · 出处可查");
    await sleep(1400);
    await click(page, ".home-right", 1200);
    await caption(page, "活舱单：三关裁决实时联动，同一状态哈希");
    await sleep(900);
    await click(page, '[data-act="batt-inc"]', 900);
    await caption(page, "电池 1.2 → 1.4 kWh：PROVE / CLEAR 同时重算");
    await sleep(800);
    await page.keyboard.press("3"); await sleep(1300);
    await caption(page, "CLEAR：六域义务 DAG · 关键路径 · 最早发运日");
    await sleep(1200);
  } },
  { name: "02-bid", title: "BID / READ THE TENDER", sub: "RFP 条款矩阵 · 需求体检 SL-01~08 · 澄清问题单 · BID / NO-BID 记分卡。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/bid", { waitUntil: "networkidle" }); await sleep(900); await inject(page);
    await caption(page, "BID 读标：15 条款原文锚点 + 8 条需求体检");
    await sleep(1300);
    await moveTo(page, ".clause[data-clause='c04']"); await sleep(700);
    await caption(page, "条款级合规矩阵：AI 建议只预填，必须人工确认");
    await click(page, '[data-act="clause-set"][data-clause="c04"][data-status="Deviate"]', 900);
    await caption(page, "判为偏离 → 记分卡与顶栏 BID 灯同时重算");
    await sleep(900);
    await click(page, '[data-act="clar-next"]', 900);
    await caption(page, "澄清问题单：发现 → 澄清 → 已发出 / 已回复");
    await sleep(1100);
  } },
  { name: "03-prove", title: "PROVE / DARK LAB", sub: "离散事件回放 · Acceptance Forge · 经济账本 · Backsolve 反推 · X-Ray 耦合图。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/prove", { waitUntil: "networkidle" }); await sleep(850); await inject(page);
    await caption(page, "PROVE 推演：离散事件回放，整列节拍 28.1 min");
    await sleep(800);
    await click(page, '[data-act="prove-play"]', 600);
    await caption(page, "按倍速重跑回放：采集 / 移动 / 复核队列 / 电量余量");
    await sleep(2600);
    await click(page, '[data-act="prove-speed"][data-speed="16"]', 600);
    await sleep(2200);
    await caption(page, "Acceptance Forge：正态 + Wilson 样本量 / 4×5 抽检矩阵");
    await page.locator(".foldout-body").evaluate((el) => el.scrollTo({ top: 520, behavior: "smooth" })).catch(() => {});
    await sleep(1400);
    await caption(page, "经济账本 · 假设账本 · Backsolve 反推可行域");
    await sleep(1000);
  } },
  { name: "04-clear", title: "CLEAR / CROSS THE BORDER", sub: "六域规则库 · 依赖 DAG 关键路径 · What-if 条件开关 · 风险库与来源校验。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/clear", { waitUntil: "networkidle" }); await sleep(850); await inject(page);
    await caption(page, "CLEAR 通关：14 项初始义务，最早发运 D+18");
    await sleep(900);
    await click(page, '[data-act="toggle-battery"]', 1100);
    await caption(page, "电池 2.0 kWh → 空运受限：PACK 6→11 天 · 费用同步变化");
    await sleep(1000);
    await click(page, '[data-act="clear-whatif"][data-whatif="agentSigned"]', 1050);
    await caption(page, "What-if：本地代理已签约 → 移除备案 · ENTITY 12→4 天");
    await sleep(1000);
    await click(page, '[data-act="clear-whatif"][data-whatif="crossBorderCloud"]', 1050);
    await caption(page, "每次拨动都给出精确差异卡，可倒带复算");
    await sleep(1100);
  } },
  { name: "05-redteam", title: "RED TEAM / STORM CARDS", sub: "六张风暴卡只在副本上重跑：崩坏顺序 PROVE → BID → CLEAR，最脆弱一环与补救杠杆。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/redteam", { waitUntil: "networkidle" }); await sleep(850); await inject(page);
    await caption(page, "红队风暴：6 张固定风暴卡，只读、不改原案哈希");
    await sleep(1000);
    await click(page, '[data-act="rt-storm"]', 1700);
    await caption(page, "崩坏顺序 · 最脆弱一环 · 三条杀手问题");
    await sleep(1000);
    await click(page, '[data-act="rt-add-clar"]', 1000);
    await caption(page, "杀手问题一键写入 BID 澄清问题单");
    await sleep(800);
    await click(page, '[data-act="rt-note"]', 1000);
    await caption(page, "收为风险纪要 → 写入案卷附录");
    await sleep(1000);
  } },
  { name: "06-twins", title: "CASE TWINS / DIFF", sub: "双卷对读 · 因果红线 · 从任意历史时刻派生分支 · 压入案卷附录。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/twins", { waitUntil: "networkidle" }); await sleep(850); await inject(page);
    await caption(page, "对案台：卷 A 可拖到任意历史事件，与当前卷逐项 diff");
    await sleep(1100);
    await page.locator("#twinSeq").evaluate((el) => { el.value = "0"; el.dispatchEvent(new Event("input", { bubbles: true })); }).catch(() => {});
    await sleep(1200);
    await caption(page, "三关差异计数 · 红线连接左右差异 · 因果芯片");
    await sleep(900);
    await click(page, '[data-act="twins-only"]', 900);
    await sleep(700);
    await click(page, '[data-act="twins-append"]', 1200);
    await caption(page, "把差异摘要压入案卷附录 B");
    await sleep(1000);
  } },
  { name: "07-dossier", title: "DOSSIER / PRESS", sub: "导出闸门 · 数值出处覆盖 · 隐私扫描 · 过期检查 · 多格式携带导出。", run: async (page) => {
    await page.goto(BASE + "?sample=1#/case/dossier", { waitUntil: "networkidle" }); await sleep(900); await inject(page);
    await caption(page, "案卷压印：导出闸门检查 21/21 数值出处覆盖");
    await sleep(1200);
    await page.locator(".foldout-body").evaluate((el) => el.scrollTo({ top: 260, behavior: "smooth" })).catch(() => {});
    await sleep(1200);
    await caption(page, "证据附件 SHA-256 · 红队纪要 · 对案台附录 · 出处账本");
    await page.locator(".foldout-body").evaluate((el) => el.scrollTo({ top: 700, behavior: "smooth" })).catch(() => {});
    await sleep(1400);
    await caption(page, "导出 .manifest / Markdown / CSV / HTML / 打印 PDF");
    await sleep(1100);
  } },
  { name: "08-local", title: "LOCAL-FIRST / WORKSPACE", sub: "本机案卷库自动保存 · 新建案卷 · 证据附件 · 可选 AI 建议与自定义规则库。", run: async (page) => {
    await caption(page, "本地优先：案卷自动保存在本机，最多 8 份");
    await sleep(800);
    await click(page, '[data-act="open-workspace"]', 1100);
    await sleep(900);
    await page.keyboard.press("Escape"); await sleep(400);
    await click(page, '[data-act="new-case"]', 1100);
    await caption(page, "新建案卷：结构化表单 + RFP 文本自动切条");
    await sleep(1300);
    await page.keyboard.press("Escape"); await sleep(400);
    await page.goto(BASE + "?sample=1#/case/dossier", { waitUntil: "networkidle" }); await sleep(700); await inject(page);
    await page.locator(".foldout-body").evaluate((el) => el.scrollTo({ top: 900, behavior: "smooth" })).catch(() => {});
    await caption(page, "证据附件 · 自定义规则 · 可选模型建议（须人工确认）");
    await sleep(1300);
  } },
];

(async () => {
  const browser = await chromium.launch();
  for (const v of VIDEOS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: RAW, size: { width: 1280, height: 720 } } });
    const page = await ctx.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.goto(BASE + "?sample=1", { waitUntil: "networkidle" });
    await sleep(600); await inject(page);
    await page.evaluate(([k, t, s]) => window.__vid.intro(k, t, s), ["CEVTUO MANIFEST · FEATURE FILM", v.title, v.sub]);
    await sleep(2100);
    await page.evaluate(() => window.__vid.intro("", "", ""));
    await sleep(400);
    await v.run(page);
    await page.evaluate(() => window.__vid?.cap(""));
    await sleep(700);
    const video = page.video();
    await page.close(); await ctx.close();
    const rawPath = await video.path();
    const mp4 = path.join(OUT, v.name + ".mp4");
    const poster = path.join(OUT, v.name + ".jpg");
    execFileSync("/Users/cjw/Library/Application Support/CherryStudio/Toolchain/mise/shims/ffmpeg", ["-y", "-i", rawPath, "-vf", "scale=1280:720:flags=lanczos,fps=30", "-c:v", "libx264", "-preset", "fast", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4], { stdio: "ignore" });
    execFileSync("/Users/cjw/Library/Application Support/CherryStudio/Toolchain/mise/shims/ffmpeg", ["-y", "-ss", "1.5", "-i", mp4, "-frames:v", "1", "-q:v", "3", poster], { stdio: "ignore" });
    fs.rmSync(rawPath, { force: true });
    console.log("video", v.name, fs.statSync(mp4).size, "bytes", "errors:", errs.length ? errs.join(" | ") : "none");
  }
  await browser.close();
})();
