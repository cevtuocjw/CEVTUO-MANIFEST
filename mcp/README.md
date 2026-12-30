# CEVTUO MANIFEST — MCP Server（P1）

只读 + what-if 模拟的 **MANIFEST MCP**：把案卷暴露成任何 Agent 可调用的工具，所有计算复用 `core/*.js` 确定性内核，不提供写操作（写案卷须在界面由用户确认）。

## 启动

```bash
cd ~/Documents/Codex/cevtuo-manifest
node mcp/server.mjs          # stdio JSON-RPC 2.0（newline-delimited）
```

接入 Cherry Studio / Claude Desktop / Cursor 等 MCP 客户端时，配置一个 stdio server：

```json
{
  "mcpServers": {
    "cevtuo-manifest": {
      "command": "node",
      "args": ["/Users/cjw/Documents/Codex/cevtuo-manifest/mcp/server.mjs"]
    }
  }
}
```

协议：`initialize`（protocolVersion `2024-11-05`）、`tools/list`、`tools/call`、`ping`；`notifications/initialized` 不返回响应。

## 工具（11 个，全部只读 / what-if）

| 工具 | 作用 |
|---|---|
| `case_summary` | 三关结论（BID / PROVE / CLEAR）、关键数字、证据计数、状态哈希 |
| `run_simulation` | DES 回放摘要（节拍 / 事件数 / 等待 / 复核 / 最低电量 / Run #） |
| `acceptance_protocol` | Acceptance Forge 验收协议（置信 / 误差 → N、判定、复测、矩阵） |
| `economics_ledger` | CAPEX / OPEX / TCO / ROI / 回本 · 假设账本 · 龙卷风图 |
| `clear_view` | CLEAR 六域义务、关键路径、费用区间、待核验/冲突、风险、来源校验 |
| `backsolve` | 单目标 × 单参数反推边界（回本 / 节拍 / 发运） |
| `red_team` | 6 风暴卡压力测试（崩坏顺序 / 最脆弱 / 杀手问题 / 补救） |
| `twins_diff` | 两卷对案台差异与因果芯片 |
| `case_law` | 条款 / 义务 / 假设先例匹配（内置脱敏先例 + 传入 manifests） |
| `provenance_and_gate` | 证据账本计数、数值出处覆盖、Dossier 导出闸门与隐私扫描 |
| `list_rules` | CLEAR 规则库来源三字段 + 6 张风暴卡 |

多数工具接受可选 `events: [...]`（在参考案上重放事件）或 `manifest: {...}`（导入 `.manifest`）作为只读 what-if 输入；不会修改任何案卷。
