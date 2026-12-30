// 大数据量压力基准：大标书 + 长事件日志 replay / derive / manifest 往返
import fs from "node:fs";
import { createNewCaseState } from "../core/newcase.js";
import { CaseLog, derive, hashState } from "../core/case.js";
import { clearView } from "../core/clear.js";
import { provenanceLedger, numericProvenance } from "../core/prov.js";
import { dossierAudit } from "../core/dossier.js";

const lines = [];
for (let i = 1; i <= 200; i++) {
  const sec = `${1 + (i % 6)}.${i}`;
  const text = i % 4 === 0 ? `端到端传输时延应 ≤${10 + (i % 5) * 10} ms，实时上传。` : i % 4 === 1 ? `识别准确率 ≥${85 + (i % 10)}%，须提供测试样本量。` : i % 4 === 2 ? `质保期不少于 ${12 + (i % 3) * 12} 个月，响应 48 小时。` : `巡检图像留存不少于 ${15 + (i % 4) * 15} 天，单日存储 ≥${i % 3 + 1} TB。`;
  lines.push(`${sec} ${text}`);
}
const t0 = performance.now();
const st = createNewCaseState({ title: "压力基准案卷", productName: "压力测试机器人", marketName: "马来西亚", tenderText: lines.join("\n"), stamp: "20261222" });
const log = new CaseLog(st, "2026-12-22T09:00:00+08:00", "新建案卷");
for (let i = 0; i < 300; i++) log.append({ type: "battery.set", from: i % 2 ? 1.2 : 1.3, to: i % 2 ? 1.3 : 1.2 });
const t1 = performance.now();
const replay = log.verifyReplay();
const t2 = performance.now();
const d = derive(log.state);
const cl = clearView(log.state);
const t3 = performance.now();
const m = log.toManifest();
const round = CaseLog.fromManifest(JSON.parse(JSON.stringify(m)));
const t4 = performance.now();
const ledger = provenanceLedger(log.state);
const numeric = numericProvenance(log.state);
const audit = dossierAudit(log.state);
const out = {
  at: new Date().toISOString(), clauses: st.tender.clauses.length, events: log.head,
  buildMs: +(t1 - t0).toFixed(1), replayMs: +(t2 - t1).toFixed(1), deriveMs: +(t3 - t2).toFixed(1),
  roundTripMs: +(t4 - t3).toFixed(1), shipDays: d.shipDays, obligations: cl.rows.length,
  ledgerRows: ledger.length, numericKeys: Object.keys(numeric).length, auditReady: audit.ready,
  hashMatch: hashState(round.state) === hashState(log.state), replayOk: replay.ok,
  ok: replay.ok && hashState(round.state) === hashState(log.state) && cl.rows.length > 0 && audit.ready && (t2 - t1) < 1500 && (t3 - t2) < 1000,
};
fs.writeFileSync(new URL("./stress-results.json", import.meta.url), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
if (!out.ok) process.exit(1);
