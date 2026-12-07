# DSH Agent Preset Template

给 [DeepSeek（DSH）](https://github.com/deepseek-ai) 用的自定义 Agent preset 模板：**人格 / 行为准则来自一个 Markdown 文件，每轮读盘，改完存盘即生效**，不需要重装配、不需要重启。

包含两份 preset：

| preset | 名称 | 用途 |
|---|---|---|
| `standard-rules` | 标准模式 | 功能完整的编码 Agent：文件编辑、Shell、检索、Skills、计划、目标、子代理、工作流 |
| `cordis-rules` | 创造模式 | 在标准模式之上加 `tool-cordis` 与 preset 创作指导，用于「让 agent 写 agent」 |

## 目录

```
.
├─ docs/部署指南.md          # 完整部署步骤、校验清单、常见坑
├─ tools/agents-persona.mjs  # 每轮读 AGENTS.md 的人格行
└─ presets/
   ├─ standard-rules/
   │  ├─ preset.yml
   │  └─ agent.cordis.yml
   └─ cordis-rules/
      ├─ preset.yml
      └─ agent.cordis.yml
```

## 快速开始

1. 读 `docs/部署指南.md`。
2. 把 `tools/agents-persona.mjs` 放到你的 DSH 工具目录。
3. 复制 `presets/<id>/` 到 `<DSH_HOME>/.agent-presets/<id>/`。
4. 把两份 `agent.cordis.yml` 里的两个占位符换成实际路径：
   - `<TOOLS_DIR>`：存放 `agents-persona.mjs` 的目录
   - `<AGENTS_FILE>`：你的准则文件（如 `<DSH_HOME>/AGENTS.md`）
5. 按指南第 5 节，把两份 preset 装配进 `profiles/<profile>/cordis.patch.yml`。
6. `--dump-config` 校验；改准则文件一行、新开会话确认生效。

## 两份 preset 的差异

`cordis-rules` 比 `standard-rules` 多三处，其余逐行相同：

1. `persona.config.header` 多 5 段 Cordis 创作说明；
2. 多一个 `tool-cordis` 行；
3. `skill-filesystem` 用 `customSkillDirs` 指向 preset 自己的 `skills/` 目录。

`docs/部署指南.md` 附录 C 是两份文件的完整原文，除路径占位符外与实机文件一字不差。

## 设计要点

- **人格热读**：`agents-persona.mjs` 在每次提示词组装时读 `AGENTS.md`，读失败沿用上一版；配了 `header` 时即使文件暂时读不到也保留身份句。
- **`interpolate: false`**：准则正文里的 `{{...}}` 按字面处理，避免未注册变量导致提示词拼装崩溃。
- **两处真源**：`.agent-presets/<id>/agent.cordis.yml` 是目录真源，`profiles/<profile>/cordis.patch.yml` 是运行时装配产物；改前者后必须重新装配后者，否则运行中的实例仍是旧配置。

## 注意

- 改了 `cordis.patch.yml` 后，重启前不要在 GUI 里点「保存设置」——它会把内存里的旧组合写回去。
- 本仓库不含任何个人准则文件；`AGENTS.md` 请自备。
