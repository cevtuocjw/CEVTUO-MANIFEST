#!/usr/bin/env node
// CEVTUO MANIFEST MCP Server（P1 · 只读 + what-if 模拟）
// 传输：stdio JSON-RPC 2.0（newline-delimited）。所有计算复用 core/*.js 的确定性内核；
// 不提供写操作（写案卷由界面 / 用户确认完成）。启动：node mcp/server.mjs
import readline from "node:readline";
import { createReferenceCaseState, CaseLog, derive, hashState } from "../core/case.js";
import { bidSummary } from "../core/bid.js";
import {
  simulateRun, economicsOf, tornado, acceptanceProtocol, backsolve, FIELDS, assumptionLedger,
} from "../core/prove.js";
import { clearView, CLEAR_RULES } from "../core/clear.js";
import { provenanceLedger, evidenceCounts } from "../core/prov.js";
import { redTeam, STORM_CARDS } from "../core/redteam.js";
import { diffStates } from "../core/twins.js";
import { dossierAudit, privacyScan } from "../core/dossier.js";
import { seedCaseLaw, matchPrecedents, precedentFromManifest } from "../core/caselaw.js";

const PROTOCOL = "2024-11-05";

function stateOf(input) {
  if (!input) return createReferenceCaseState();
  if (input.manifest) return CaseLog.fromManifest(input.manifest).state;
  if (Array.isArray(input.events)) {
    const log = new CaseLog(createReferenceCaseState());
    for (const ev of input.events) log.append(ev);
    return log.state;
  }
  if (input.state) return structuredClone(input.state);
  return createReferenceCaseState();
}
function pickState(args) {
  return stateOf({ manifest: args?.manifest, events: args?.events, state: args?.state });
}

const TOOLS = [
  {
    name: "case_summary",
    description: "只读：返回案卷三关结论（BID / PROVE / CLEAR）、关键数字、证据计数与状态哈希。可选输入 manifest / events 覆盖参考案。",
    inputSchema: { type: "object", properties: { manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const st = pickState(args);
      const d = derive(st), cl = clearView(st), econ = economicsOf(st);
      return {
        caseId: st.meta.caseId, title: st.meta.title, hash: hashState(st),
        gates: {
          bid: { status: d.bidStatus, verdict: bidSummary(st).verdict, counts: bidSummary(st).counts },
          prove: { status: d.proveStatus, cycleMin: +d.cycleMin.toFixed(2), marginMin: +d.marginMin.toFixed(2), paybackMonths: +econ.paybackMonths.toFixed(2), tco5y: econ.tco },
          clear: { status: d.clearStatus, shipDays: d.shipDays, obligations: cl.rows.length, cost: cl.cost, criticalPath: cl.criticalPath, flags: { conflict: cl.flags.conflictCount, unverified: cl.flags.unverifiedCount } },
        },
        evidence: d.evidence,
      };
    },
  },
  {
    name: "run_simulation",
    description: "只读：运行确定性 DES 回放（事件数 / 节拍 / 等待 / 复核 / 最低电量 / Run #），不返回完整事件日志。",
    inputSchema: { type: "object", properties: { manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const sim = simulateRun(pickState(args));
      return {
        runId: sim.runId, inputHash: sim.inputHash, cycleSec: sim.cycleSec, cycleMin: +sim.cycleMin.toFixed(2),
        status: sim.status, events: sim.events.length, byKind: sim.byKind, reviewCount: sim.reviewCount,
        minBatteryWh: sim.minBatteryWh, reserveWh: sim.reserveWh, waits: sim.waits.map((w) => ({ robot: w.robot, sec: w.t1 - w.t0, reason: w.reason })),
      };
    },
  },
  {
    name: "acceptance_protocol",
    description: "只读：从 RFP accuracy 指标层生成验收协议（正态 / Wilson 样本量、通过判定、复测规则、抽检矩阵、覆盖率）。",
    inputSchema: { type: "object", properties: { confidence: { type: "number" }, marginPct: { type: "number" }, manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const st = pickState(args);
      const proto = acceptanceProtocol(st, { confidence: args?.confidence, marginPct: args?.marginPct });
      return {
        params: proto.params, empty: proto.empty, committed: proto.committed,
        coverage: proto.coverage,
        targets: proto.targets.map((t) => ({ label: t.label, section: t.section, targetPct: t.targetPct, nNormal: t.nNormal, nWilson: t.nWilson, n: t.n, maxFailures: t.maxFailures, decisionRule: t.decisionRule, retestRule: t.retestRule })),
        nonAccuracy: proto.nonAccuracy.map((x) => x.label),
      };
    },
  },
  {
    name: "economics_ledger",
    description: "只读：经济账本（CAPEX / OPEX / TCO / ROI / 回本）、假设账本与龙卷风图。",
    inputSchema: { type: "object", properties: { metric: { type: "string", enum: ["payback", "tco", "cycle"] }, manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const st = pickState(args);
      const e = economicsOf(st);
      const tor = tornado(st, args?.metric || "payback");
      return {
        capex: e.capex, opexMonthly: +e.opexMonthly.toFixed(2), monthlySaving: e.monthlySaving,
        paybackMonths: +e.paybackMonths.toFixed(2), tco5y: e.tco, roiPct: +e.roiPct.toFixed(2), cloudProvider: e.provider,
        assumptions: assumptionLedger(st).map((a) => ({ code: a.code, label: a.label, value: a.display })),
        tornado: tor.rows.map((r) => ({ id: r.id, label: r.label, span: +r.span.toFixed(2), low: r.lowResult, high: r.highResult })),
      };
    },
  },
  {
    name: "clear_view",
    description: "只读：CLEAR 六域规则视图（义务、关键路径、费用区间、待核验/冲突、风险库、来源校验）。",
    inputSchema: { type: "object", properties: { manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const v = clearView(pickState(args));
      return {
        shipDays: v.shipDays, criticalPaths: v.criticalPaths, cost: v.cost,
        whatif: v.whatif, flags: { conflictCount: v.flags.conflictCount, unverifiedCount: v.flags.unverifiedCount, items: v.flags.items },
        obligations: v.rows.map((r) => ({ id: r.id, domain: r.domain, label: r.label, days: r.days, start: r.earliestStart, finish: r.earliestFinish, critical: r.critical, flag: r.flag ? r.flag.status : null, sourceOrg: r.source.org, verifiedOn: r.source.verifiedOn })),
        activeRisks: v.activeRisks.map((r) => r.id), sourceIssues: v.sourceIssues, disclaimer: v.disclaimer,
      };
    },
  },
  {
    name: "backsolve",
    description: "只读 what-if：单目标 × 单参数反推边界（回本周期 / 整列节拍 / 最早发运日）。",
    inputSchema: { type: "object", required: ["target", "value"], properties: { target: { type: "string", enum: ["payback", "cycle", "shipDays"] }, compare: { type: "string", enum: ["<=", ">="] }, value: { type: "number" }, param: { type: "string" }, manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const bs = backsolve(pickState(args), { target: args.target, compare: args.compare || "<=", value: Number(args.value), param: args.param });
      return {
        runId: bs.runId, target: bs.target, compare: bs.compare, value: bs.value, param: bs.param,
        feasible: bs.primary.feasible, boundary: bs.primary.boundaryDisplay, recommended: bs.primary.recommended,
        boundaryValue: bs.primary.boundary, resultAtBoundary: bs.primary.resultAtBoundary,
        globalBest: bs.globalBest, walls: bs.walls,
        envelope: bs.envelope.map((e) => ({ param: e.param, label: e.label, feasible: e.feasible, boundary: e.boundaryDisplay, best: e.best })),
      };
    },
  },
  {
    name: "red_team",
    description: "只读压力测试：6 张风暴卡（默认全开或 cards 指定子集），返回崩坏顺序 / 最脆弱假设 / 杀手问题 / 补救杠杆；不改原案。",
    inputSchema: { type: "object", properties: { cards: { type: "array", items: { type: "string" } }, manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const rt = redTeam(pickState(args), args?.cards);
      return {
        runId: rt.runId, selected: rt.selected, gates: rt.stressed.gates, metrics: rt.stressed.metrics,
        collapseOrder: rt.collapseOrder.map((c) => ({ gate: c.gate, cardId: c.cardId, step: c.step, reason: c.reason })),
        weakest: rt.weakest, killerQuestions: rt.killerQuestions.map((k) => ({ id: k.id, rule: k.rule, clauseId: k.clauseId, question: k.question })),
        remedies: rt.remedies, unchanged: rt.unchanged,
      };
    },
  },
  {
    name: "twins_diff",
    description: "只读：比较两卷（各自可用 manifest / events 表示）的三关差异与因果芯片。",
    inputSchema: { type: "object", properties: { left: { type: "object" }, right: { type: "object" } } },
    handler: (args) => {
      const left = pickState(args?.left), right = pickState(args?.right);
      const d = diffStates(left, right);
      return { total: d.total, gates: d.gates, causeText: d.causeText, items: d.items.map((i) => ({ label: i.label, left: i.left, right: i.right, gate: i.gate, cause: i.cause })), sameCount: d.sameCount };
    },
  },
  {
    name: "case_law",
    description: "只读：为当前案卷匹配先例（内置脱敏先例 + 传入的 manifests）。",
    inputSchema: { type: "object", properties: { manifests: { type: "array" }, manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const st = pickState(args);
      const precedents = [...seedCaseLaw(), ...(args?.manifests || []).map((m) => precedentFromManifest(m))];
      const m = matchPrecedents(st, precedents);
      return { total: m.total, clauseC04: m.clauses.c04 || [], obligationsUN383: m.obligations.UN383 || [], assumptionLabor: m.assumptions.laborCostYuanMonth || [] };
    },
  },
  {
    name: "provenance_and_gate",
    description: "只读：证据账本计数 / 数值出处覆盖 / Dossier 导出闸门审计与隐私扫描结果。",
    inputSchema: { type: "object", properties: { manifest: { type: "object" }, events: { type: "array" } } },
    handler: (args) => {
      const st = pickState(args);
      const audit = dossierAudit(st);
      return { counts: evidenceCounts(st), ledger: provenanceLedger(st).length, audit: { ready: audit.ready, issues: audit.issues, stats: audit.stats, warnings: audit.warnings }, privacy: privacyScan(st) };
    },
  },
  {
    name: "list_rules",
    description: "只读：列出 CLEAR 规则库（六域、来源三字段、费用区间）与 6 张风暴卡。",
    inputSchema: { type: "object", properties: {} },
    handler: () => ({
      clearRules: CLEAR_RULES.map((r) => ({ id: r.id, domain: r.domain, source_url: r.source_url, source_org: r.source_org, verified_on: r.verified_on, markets: r.markets })),
      stormCards: STORM_CARDS.map((c) => ({ id: c.id, label: c.label, desc: c.desc })),
    }),
  },
];

const TOOL_MAP = Object.fromEntries(TOOLS.map((t) => [t.name, t]));

process.stdout.on("error", () => {});
function send(obj) { try { process.stdout.write(JSON.stringify(obj) + "\n"); } catch {} }
function handle(msg) {
  const { id, method, params } = msg;
  if (method === "initialize") {
    return { jsonrpc: "2.0", id, result: { protocolVersion: PROTOCOL, capabilities: { tools: {} }, serverInfo: { name: "cevtuo-manifest", version: "1.0.0" } } };
  }
  if (method === "notifications/initialized" || id === undefined) return null;
  if (method === "ping") return { jsonrpc: "2.0", id, result: {} };
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })) } };
  }
  if (method === "tools/call") {
    const name = params?.name;
    const tool = TOOL_MAP[name];
    if (!tool) return { jsonrpc: "2.0", id, error: { code: -32602, message: "未知工具: " + name } };
    try {
      const out = tool.handler(params?.arguments || {});
      return { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] } };
    } catch (e) {
      return { jsonrpc: "2.0", id, result: { isError: true, content: [{ type: "text", text: "执行失败: " + e.message }] } };
    }
  }
  if (id !== undefined) return { jsonrpc: "2.0", id, error: { code: -32601, message: "未知方法: " + method } };
  return null;
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const s = line.trim();
  if (!s) return;
  let msg;
  try { msg = JSON.parse(s); } catch { send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }); return; }
  const res = handle(msg);
  if (res) send(res);
});
