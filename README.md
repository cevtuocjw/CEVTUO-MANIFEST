# CEVTUO MANIFEST

本地优先的具身出海工作台（Embodied Export Workbench）。一个出海案（Case）= 产品 × 市场 × 现场 × 标书；三关 **BID 读标 → PROVE 推演 → CLEAR 通关**，共享同一份事件溯源状态。

- 规格：`~/Documents/Codex/job-search-2026/reports/11_CEVTUO_MANIFEST_审视与v2.1增补.md`（v2.1 定稿，含 §9 Under10Archive 视觉体系切换；v2.0 在 `10_..._v2.md`）
- 阶段：**M0–M6 已完成**（M0 壳与事件溯源；M1 BID 读标；M2 PROVE 推演；M3 CLEAR 通关规则引擎；M4 签名闭环：Provenance / Red Team / Case Twins / Dossier 闸门；M5 对比度 AA / reduced-motion / 可访问性 / 双语词典与界面骨架切换；M6 Web PWA · Case Law 先例 · MANIFEST MCP · macOS 壳 .app/.dmg）
- 视觉体系：**Under10Archive 结构**（双联封面、48px 书脊、Anton + Newsreader + Noto Sans SC 900、零圆角零投影、从书脊 clip-path 展开）+ **钴蓝强调色**（`#2743E0` 浅底 / `#4D6BFF` 深色 / `#9DB0FF` 黑底；paper `#fdfdfd` · ink `#000` · gris `#f1f1f1`；琥珀 `#E7A43A` 只表缺口/假设，红 `#B3261E` 只表阻塞/超时，绿 `#0E5A3A` 只表通过）。细节见规格 §9–§10。
- 层级路由：`#/` 封面 → `#/case` 活舱单 → `#/case/bid|prove|clear|dossier` 折页；`← 封面` / `← 活舱单` / `Esc` / 浏览器返回键走同一条历史；点击抽屉外遮罩关闭抽屉。

## 目录

```
cevtuo-manifest/
├─ core/
│  ├─ case.js          # 纯 ES 模块：参考案状态、确定性派生、事件日志、状态哈希、.manifest 序列化
│  ├─ bid.js           # M1 BID 读标：条款种子 / 文本切分 / 指标抽取 / Lint SL-01~08 / AI 预填 / 记分卡 / 澄清
│  ├─ prove.js         # M2 PROVE 推演：DES 内核 / Acceptance Forge / 经济账本与假设账本 / Backsolve / X-Ray 耦合图
│  ├─ clear.js         # M3 CLEAR 通关：六域规则 / 来源三字段校验 / 依赖 DAG 关键路径 / 费用区间 / 风险库 / What-if 差异
│  ├─ prov.js          # M4 出处账本 / Evidence Meter 真实计数 / 7 条出处链 / 21 个数值 provenance 类型
│  ├─ redteam.js       # M4 Red Team：6 风暴卡 / 崩坏顺序 / 最脆弱 / 杀手问题 / 补救杠杆 / 风险纪要事件
│  ├─ twins.js         # M4 Case Twins：双卷差异计数 / 逐项左右值 / 因果芯片 / 相同计数
│  ├─ dossier.js       # M4 Dossier 导出闸门：出处覆盖 / 过期 / 隐私扫描
│  ├─ i18n.js          # M5 中 / EN 词典（54 键）与 t() 取词
│  ├─ caselaw.js       # M6 Case Law 先例匹配（条款 / 义务 / 假设 + 内置脱敏先例）
│  ├─ verify-m0.mjs    # M0 断言（24 条）：确定性 / 联动 / Rewind 回放 / 往返 / 负向对照
│  ├─ verify-m1.mjs    # M1 断言（47 条）：条款矩阵 / 体检规则 / 证据闸门 / 记分卡 / 澄清 / 文本解析
│  ├─ verify-m2.mjs    # M2 断言（111 条）：DES 守恒 / 样本量黄金样例 / 经济账本 / 反推边界必达 / X-Ray 可达集
│  ├─ verify-m3.mjs    # M3 断言（90 条）：来源校验 / DAG 关键路径 / 费用区间 / 风险库 / What-if 精确差异 / 事件溯源
│  ├─ verify-m4.mjs    # M4 断言（95 条）：证据账本 / 红队崩坏顺序 / 对案台因果差异与派生 / 导出闸门与隐私
│  ├─ verify-m5.mjs    # M5 断言（40 条）：对比度 AA / reduced-motion / a11y / 双语词典
│  └─ verify-m6.mjs    # M6 断言（44 条）：Case Law / MCP stdio / PWA / macOS 壳与构建产物
├─ mcp/
│  ├─ server.mjs       # M6 MANIFEST MCP（stdio JSON-RPC · 11 个只读 / what-if 工具）
│  └─ README.md        # MCP 启动与客户端配置
├─ macos/
│  ├─ Sources/CEVTUOManifest/main.swift  # M6 macOS 壳（WKWebView + 原生桥 + Keychain + 拖放 + 菜单）
│  ├─ Resources/Info.plist               # UTI com.cevtuo.manifest.case
│  └─ build_app.sh                       # 构建 .app + ad-hoc 签名 + dmg
├─ build/               # 构建产物：CEVTUOManifest.app / CEVTUOManifest.dmg
└─ web/
   ├─ index.html
   ├─ manifest.webmanifest  # M6 PWA manifest
   ├─ sw.js                 # M6 Service Worker（离线缓存 app shell + core）
   ├─ icons/                # 192 / 512 PNG 图标
   ├─ app.css          # Under10Archive 视觉 token（浅/深双主题）+ 全量组件与动效
   └─ app.js           # 封面双联 / 活舱单 / 折页插页（BID·PROVE·CLEAR·案卷）/ 倒带胶片 / 出处抽屉 / X-Ray 丝线层
```

## 运行与验证

```bash
cd ~/Documents/Codex/cevtuo-manifest
bun core/verify-m0.mjs          # 24 pass, 0 fail
bun core/verify-m1.mjs          # 47 pass, 0 fail
bun core/verify-m2.mjs          # 111 pass, 0 fail
bun core/verify-m3.mjs          # 90 pass, 0 fail
bun core/verify-m4.mjs          # 95 pass, 0 fail
bun core/verify-m5.mjs          # 51 pass, 0 fail
bun core/verify-m6.mjs          # 52 pass, 0 fail
bun core/verify-m7.mjs          # 68 pass, 0 fail
# macOS 壳（本机已构建）：
bash macos/build_app.sh         # 生成 build/CEVTUOManifest.app + .dmg
# 原型页面（经 8150 静态服务）：
open "http://127.0.0.1:8150/manifest-preview/web/index.html"
```

> `job-search-2026/manifest-preview` 是指向本目录的软链，仅为本地检查入口。

## M0 已实现 vs 待实现（按 v2.1 里程碑）

- 已实现：参考案四维模型（精简字段）、确定性 `derive()`（演示规则：电池 ≥2.0kWh → 空运限制；编组 → 节拍；LiDAR → 激光安全）、事件日志 + 每步状态哈希 + `replayTo`、`.manifest` 导出/导入与篡改拦截、封面双联（hover 滑动变橙）、活舱单 + RUN POSTER、三关折页（BID 校样纸扫描；PROVE 回放；CLEAR 线路图 + 方块开关；案卷三色块印章）、倒带胶片（回看整条转橙）、联动波、出处黑页抽屉（含「去掉这条来源」）、深/浅主题、移动端无横向溢出。
- M1 已实现：参考 RFP 15 条款（锚点 + 指标抽取）、SL-01~08 需求体检（8 条发现）、条款级合规矩阵（符合/部分/偏离/不适用/待定 + 证据闸门 + AI 建议须确认）、澄清问题单（发现→澄清→状态推进）、Bid/No-Bid 记分卡联动顶栏与 Rewind。
- M2 已实现：DES 离散事件内核 + Run Replay（事件日志播放器 / 倍速 / 可拖时间轴 / 复核队列 / 电量条 / 余量尺 / 阻塞暂停 / A/B 叠影）、Acceptance Forge（正态 + Wilson 样本量 / 通过判定 / 复测规则 / 4×5 抽检矩阵 / 覆盖率环 / 非识别指标步骤 / 写入协议事件）、经济账本与假设账本（CAPEX/OPEX/TCO/ROI / 云边端三家映射 / 龙卷风图 / A-01~A-13 可改）、Backsolve（步进二分 / 敏感度选杠杆 / 可行域包络 / 无解差距 / 墙检查 / 应用至案卷并记入出处账本）、X-Ray（按住 600ms 或 ⌥ 显示耦合图可达丝线与计数、滑块实时预演、松手才落改动、Esc 取消零变化）。
- M3 已实现：CLEAR 六域规则库 v2026.12-clear（17 条规则 / 初始 14 条激活义务）、每条规则必带 `source_url / source_org / verified_on` 且来源校验失败级联排除、依赖 DAG 与关键路径（MECH→EMC / UN383→PACK）、费用低/中/高区间、8 条退运/合规风险库（关联义务 + 检查项 + 预防控制）、5 枚 What-if 开关（电池 / LiDAR / CE / 本地代理 / 跨境上云）与精确差异卡、待核验/冲突标记（IPWASH 冲突、MCMC 待核验）、规则来源表与固定免责声明；`whatif.set` 事件可倒带 / 可往返 `.manifest`。
- M4 已实现：Evidence Meter 真实计数（出处 30 / 假设 13 / 待核验 2 / AI 3，随状态变化）+ 账本抽屉；7 条真实出处链与 21 个数值 provenance 类型（抽屉含「去掉来源」降级实验）；Red Team 红队 6 风暴卡（PROVE→BID→CLEAR 崩坏顺序、最脆弱 A-01、三条杀手问题一键进 BID 澄清、补救杠杆、收为风险纪要、全关 = 原案负向对照、只读不改原案哈希）；Case Twins 对案台（双卷左右值 / 红线 + 因果芯片 / 只看差异压平 / 从此刻派生新分支且原案不变 / 对比原案 / 压入案卷附录）；Dossier Press 导出闸门（21/21 数值出处覆盖、过期拦截 + 重新压印、隐私受限串扫描、附录 A 风险纪要 / 附录 B 对案台记录 / 出处附录）；新事件 `redteam.note` / `dossier.append`、`CaseLog.forkAt`。
- M5 已实现：浅/深 16 对主题 token 对比度全部 ≥4.5（深色 `--on-accent` 微调 #0A0E24 → #050916 达 4.60）；全局 prefers-reduced-motion 终态 + 回放跳终值；skip-link / focus-visible / toast role=status / 开关 aria；零圆角零投影；`core/i18n.js` 54 键中英词典 + 封面/顶栏/三关状态/折页标题/证据表/导出闸门切换（界面骨架级双语，RFP 原文与数据层不翻译）。
- M7 已实现（2026-12-22 补齐全部 P0–P2 项）：**新建案卷**（结构化抽屉 + RFP 文本解析，`core/newcase.js`）；**本机工作区**自动保存 / 最近 8 份 / 打开 / 复制 / 删除；**证据附件**（文件 SHA-256、base64 内嵌、可关联条款自动补证、出处账本 SRC-ATT-*）；**AI 可选联网建议**（OpenAI-compatible 接口 + Keychain Key，写入 `ai.suggest` 事件仅作建议须人工确认，不写矩阵）；**自定义规则库**（`rule.add`/`rule.remove` JSON 导入 + 来源过期预警）；**完整性升级**（SHA-256 状态哈希、schema v2 兼容迁移 v1、可选 HMAC-SHA-256 签名/验签）；**多种导出**（Markdown / CSV / HTML / 打印样式）；**先例库管理**（搜索 / 删除 / 清空 / 导入 + 隐私闸门）；**可访问性**（抽屉 dialog / aria-modal / 焦点陷阱 / 焦点恢复）；**自动检查**（`perf/en-residual.cjs` 英文界面骨架残留、`perf/stress.mjs` 200 条款 300 事件压力基准）；macOS 应用图标 + 发布文档。
- M6 已实现：Web PWA（manifest + 192/512 图标 + Service Worker 离线缓存，断网可打开）；Case Law 先例（内置 2 份脱敏先例 + 导出历史 localStorage 先例库，BID 条款 / CLEAR 站点悬停先例纸条）；MANIFEST MCP（stdio JSON-RPC，11 工具只读 / what-if，`node mcp/server.mjs`）；macOS 壳（Swift WKWebView + cevtuo:// scheme + NSSavePanel/NSOpenPanel/打印/Keychain/拖放 .manifest/菜单 + UTI `com.cevtuo.manifest.case`，已构建 .app 与 .dmg，ad-hoc 签名）。
- 分发与上线（2026-12-22）：切换闪跳修复（路由令牌 / 关闭定时器清理 / 同路由不重渲染 / 移除页面折页裁切动画与封面悬停位移）；品牌 Logo「字母 M + 波浪线」`brand/manifest-mark.svg` 并同步 PWA 图标 / macOS AppIcon.icns；macOS 版已安装到 `/Applications/CEVTUOManifest.app`；主站 + 应用部署到 `manifest.cevtuo.com`（GitHub `cevtuocjw/manifest`，仓库内含 `/distribution/` 分发页，参考 eunjeongyoo.com 编辑版式，8 段功能影片 + 完整 24 模块功能矩阵 + macOS 下载）；`apps.cevtuogrnd.com` 新增 `/p/manifest.html` 与 `/manifest-site/` 镜像；主服务在阿里云 120.77.27.128 `/opt/manifest-site`（`manifest` A 记录，acme.sh 多域名 SAN 证书含 manifest.cevtuo.com，443 按 Host 服务，80 自动 301 到 HTTPS）；GitHub `cevtuocjw/manifest` 保留作备份。
- 案例可拆卸 / 分发策略（2026-12-22）：分发 / 展示默认**带参考案（脱敏示例）直接展示**；可随时 `拆卸` 回到空卷宗架并持久化 `localStorage["cevtuo.shelf"]`（仅清本地工作态，不影响已导出 `.manifest`）；空架提供 `载入参考案（示例）` 与 `打开 .manifest`；URL 覆盖 `?sample=1` 强制带案例展示、`?empty=1` 强制空架展示；SW 缓存版本 `cevtuo-manifest-m6-v3`。
- 边界补齐（2026-12-22）：英文模式新增 DOM 翻译层（`translateZhToEn`，RFP 条款 / 发现 / 澄清 / 证据 / AI 建议整句翻译，仅 `中文` 按钮与脱敏地名保留）；macOS 壳新增 entitlements（App Sandbox + 用户文件读写 + 网络）与 hardened runtime，`build_app.sh` 已接通 Developer ID / notarytool / staple / spctl 管线（本机无 Apple 凭据，实际默认 ad-hoc、未公证）；新增 `AI Key` Keychain 抽屉（Web 回退 localStorage，不写入 `.manifest`）；对案台支持 `载入两份 .manifest` 外部双卷对比；新增 `Plain` 朴素模式开关（关纸效，localStorage 持久化）；新增 `perf/bench.cjs` 60fps 基准（回放 60 fps / p95 16.7 ms / 重渲染 4.9–13.6 ms，`perf/results.json`）。Case Law / MCP 按规格为 P1。
- 分发页动效图鉴（2026-12-22）：分发页新增「Motion & Line Atlas」10 段真机 GIF（X-Ray 丝线 / CLEAR 线路图 / DES 回放 / 三关联动与胶片带 / 红队风暴 / 对案台红线 / 案卷压印 / Backsolve 反推 / Acceptance Forge / BID 读标），每段附「画面 + 图例（每根线 / 颜色 / 符号代表什么）+ 触发方式 + 写入事件」；新增「读图约定」、参考案「数字字典」与章节交叉链接；GIF 由 `scripts/build-gifs.cjs`（Playwright CDP 截帧 + ffmpeg）重录到 `site-dist/distribution/media/gif/`；断言基线更新为 541 pass（M7 68）；修复分发页 390px 章节横向溢出与锚点定位偏移；新增「Product Logic & Kernel」大段（产品思路公式 + 四关流程 + 六条原则、四台内核引擎、一个内核四种外壳的架构分层/模块表/数据流、十项独特之处），GIF 图鉴由对齐两列改为 12 栏错位/左右交替的编辑式排版；顶栏导航修复为 1280px 单行。

## 事实与边界

- 所有演示数字（25s/点、3s 移动、0.15kWh/h、≥2.0kWh 空运限制、3.2s 单充电桩占用、单图 4MB / 视频 8MB/s、年维保 8%、复核 5%（0.5 min/图，月工时 176h）、5 年 TCO、阿里云国际 ¥3,010/月 / 腾讯云国际 ¥2,840/月映射月费；CLEAR 规则工期与费用区间、来源核验日期 2026-12-01 / 2026-12-21 等）为演示参数，标注在界面与代码注释中；正式规则必须带来源与核验日期并按项目复核。回本周期为毛人工节省口径（保持 M0 锚点 23.8 月），OPEX 计入 TCO 与净收益。CLEAR 最早发运日改由依赖 DAG 关键路径计算（初始 D+18、电池 2.0 → D+23、LiDAR → D+20、两者并行取最大 D+23）。Red Team 演示阈值：回本 ≤30 月（PROVE）、最早发运 ≤D+28（CLEAR，对应截止 2027-01-18）、识别率假设不得低于验收最高阈值（BID）。
- 参考案脱敏；不得把真实客户名/报价写入公开构建。
- 字体使用自由分发的替代字体（Anton / Newsreader / Noto Sans SC / JetBrains Mono），未分发 Under10Archive 的商业字体（ABC Bingo / HAL Colant）。
