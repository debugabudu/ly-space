# Cursor 已安装 Skills 总览

> 生成时间：2026-05-22（已补充项目 rules）  
> 扫描路径：`~/.cursor/skills-cursor/`、`~/.agents/skills/`、`~/.cursor/skills/`、**`ly-space/.cursor/rules/`**

| 类型 | 数量 | 路径 |
|------|------|------|
| 全局 Skills | 30 | 见下文一～三 |
| Matt Pocock Skills | 14 + `find-skills` | `~/.agents/skills/`（[mattpocock/skills](https://github.com/mattpocock/skills)） |
| **本项目 Rules** | **23** | `.cursor/rules/*.md`（[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)） |

全局 manifest 中还列出 `cursor-blame`，但本地未找到对应 `SKILL.md`。

---

## 如何使用 Skills

| 方式 | 说明 |
|------|------|
| **自动匹配** | Agent 根据 `description` 中的触发词自动加载（多数 skill 默认如此） |
| **显式调用** | 在对话中说「用 xxx skill」或相关关键词（如「grill me」「diagnose this」） |
| **Slash 命令** | 部分 skill 对应 CLI/IDE 命令，如 `/loop`、`/shell`、`/caveman`、`/setup-matt-pocock-skills` |
| **禁用自动调用** | frontmatter 含 `disable-model-invocation: true` 时，需用户显式点名才会加载 |

**存放位置约定：**

- `~/.cursor/skills-cursor/` — Cursor 官方/托管 skill（勿手动往此目录新建）
- `~/.cursor/skills/` — 个人全局 skill
- `~/.agents/skills/` — 个人 Agents skill（多为 Matt Pocock 工程流）
- `.cursor/skills/` — 项目级 skill（当前仓库无）
- **`.cursor/rules/`** — 本项目工程流 rules（带 `name` + `description` frontmatter，由 Cursor **智能应用**，行为上等价于 skill）

**本项目 rules 的用法：** Agent 根据 `description` 自动匹配；也可在对话中点名（如「按 spec-driven-development 来」「interview me」）。不确定用哪个时，先加载元 skill **`using-agent-skills`**，它内含按开发阶段的选型决策树。

---

## 一、Cursor 官方与托管（`~/.cursor/skills-cursor/`）

### babysit

| 项目 | 内容 |
|------|------|
| **能力** | 把 PR 推进到可合并状态：解决冲突、处理 review 评论（含 Bugbot）、修复 CI |
| **何时用** | 「盯着这个 PR」「修 CI」「处理 review」 |
| **用法** | 指定 PR 或当前分支，Agent 循环检查状态并做范围内修复；不会为通过 CI 而改 workflow |

---

### canvas

| 项目 | 内容 |
|------|------|
| **能力** | 在聊天旁创建可交互的 `.canvas.tsx` 可视化面板（图表、表格、分析看板） |
| **何时用** | 数据分析、账单调查、架构审查、MCP 查询结果展示等「交付物就是数据本身」的场景 |
| **用法** | 写入 `~/.cursor/projects/<workspace>/canvases/<name>.canvas.tsx`；仅从 `cursor/canvas` 导入；数据内嵌、禁止 fetch |
| **不用** | 修代码、写 PR、用户明确要 Datadog 等外部工具里的产物 |

---

### create-hook

| 项目 | 内容 |
|------|------|
| **能力** | 创建 Cursor Hooks（`hooks.json` + 脚本），在 Agent 事件前后执行审计/拦截/改写 |
| **何时用** | 自动化 Agent 行为、审批 shell、格式化保存后文件等 |
| **用法** | 选项目级 `.cursor/hooks.json` 或用户级 `~/.cursor/hooks.json`；常见事件：`beforeShellExecution`、`afterFileEdit`、`preToolUse`、`beforeSubmitPrompt` 等 |

---

### create-rule

| 项目 | 内容 |
|------|------|
| **能力** | 在 `.cursor/rules/` 创建 `.mdc` 持久规则（编码规范、项目约定） |
| **何时用** | 需要「始终生效」或「匹配某类文件时生效」的 AI 指导 |
| **用法** | frontmatter 配置 `alwaysApply`、`globs`、`description`；单条规则建议 <50 行 |

---

### create-skill

| 项目 | 内容 |
|------|------|
| **能力** | 编写符合规范的 Agent Skill（`SKILL.md` 结构、description、渐进式文档） |
| **何时用** | 新建 skill、询问 SKILL.md 格式 |
| **用法** | 个人放 `~/.cursor/skills/`，项目放 `.cursor/skills/`；**不要**写入 `skills-cursor` |

---

### create-subagent

| 项目 | 内容 |
|------|------|
| **能力** | 创建自定义子 Agent（`.cursor/agents/*.md` 或 `~/.cursor/agents/`） |
| **何时用** | 专用 code reviewer、debugger、领域助手 |
| **用法** | YAML frontmatter + 正文作 system prompt；需显式调用（`disable-model-invocation: true`） |

---

### loop

| 项目 | 内容 |
|------|------|
| **能力** | 按固定或自适应间隔在后台唤醒 Agent 重复执行同一 prompt |
| **何时用** | `/loop [interval] <prompt>`、轮询部署、定时检查 |
| **用法** | 固定：`while true; sleep; echo AGENT_LOOP_TICK_*`；动态：每轮结束再 `sleep` + sentinel；**仅本地**，cloud 禁用 |
| **不用** | 一次性任务 |

---

### migrate-to-skills

| 项目 | 内容 |
|------|------|
| **能力** | 将「智能应用」规则（`.mdc` 无 globs）和 slash 命令（`.cursor/commands/*.md`）转为 Skill |
| **何时用** | 迁移旧 rules/commands 到 `.cursor/skills/` |
| **用法** | 正文原样复制；命令 skill 加 `disable-model-invocation: true`；可撤销需用户要求 |

---

### sdk

| 项目 | 内容 |
|------|------|
| **能力** | 指导使用 `@cursor/sdk` 以 TypeScript 程序化运行 Cursor Agent（本地/云端） |
| **何时用** | 集成 CI、脚本、`Agent.create` / `Agent.prompt`、MCP、流式、错误处理 |
| **用法** | 三种模式：一次性 `Agent.prompt`、多轮 `create`+`send`、跨进程 `resume`；务必 `asyncDispose` |

---

### shell

| 项目 | 内容 |
|------|------|
| **能力** | 将 `/shell` 后的文本**原样**当作 shell 命令执行，不做改写 |
| **何时用** | 用户显式输入 `/shell <command>` |
| **用法** | 直接跑终端并回报退出码与输出；无参数则询问命令 |

---

### split-to-prs

| 项目 | 内容 |
|------|------|
| **能力** | 把当前大改动拆成多个可审查的小 PR |
| **何时用** | 「拆 PR」「split changes」 |
| **用法** | 先出拆分计划并等批准；`git stash create` 备份；禁止 `git add .`；按文件/hunk 提交 |

---

### statusline

| 项目 | 内容 |
|------|------|
| **能力** | 配置 Cursor CLI 提示符上方的自定义状态行 |
| **何时用** | 自定义 CLI status bar、显示模型/上下文用量等 |
| **用法** | 编辑 `~/.cursor/cli-config.json` 的 `statusLine`；命令读 stdin JSON，输出多行+ANSI |

---

### update-cli-config

| 项目 | 内容 |
|------|------|
| **能力** | 查看/修改 `~/.cursor/cli-config.json`（权限、沙箱、vim、approvalMode 等） |
| **何时用** | 改 CLI 行为、沙箱、网络白名单、Bedrock 等 |
| **用法** | 读-改-写 JSON；项目可用 `.cursor/cli.json` 覆盖；勿手改 `authInfo` 等缓存字段 |

---

### update-cursor-settings

| 项目 | 内容 |
|------|------|
| **能力** | 修改 IDE 的 `settings.json`（主题、字体、format on save 等） |
| **何时用** | 改编辑器偏好 |
| **用法** | macOS：`~/Library/Application Support/Cursor/User/settings.json`；只改用户请求项 |

---

## 二、Matt Pocock Skills（`~/.agents/skills/`）

> **来源**：[mattpocock/skills](https://github.com/mattpocock/skills) — 「Skills For Real Engineers」，从作者日常 `.claude` 工作流提炼，强调**小、可组合、不夺权**（与 GSD/BMAD/Spec-Kit 等「包办流程」不同）。  
> **安装**：`npx skills@latest add mattpocock/skills`，勾选需要的 skill；**务必安装并运行一次** `setup-matt-pocock-skills`。  
> 另：`find-skills` 来自开放生态（[skills.sh](https://skills.sh/)），非该仓库内置，但常一起使用。

Matt 用四个典型失败模式组织这套 skill（见仓库 README）：

| 失败模式 | 含义 | 对应 skill |
|----------|------|------------|
| Agent 没按你想的做 | 需求对齐失败 | `grill-me`、`grill-with-docs` |
| 输出太啰嗦 | 人机「方言」不一致 | `grill-with-docs` → 维护 `CONTEXT.md` |
| 代码跑不通 | 缺少快速反馈环 | `tdd`、`diagnose` |
| 变成一团泥 | 设计债累积太快 | `to-prd`、`zoom-out`、`improve-codebase-architecture` |

---

### Engineering（日常写代码）

#### diagnose — 专治「难搞」的 bug 与性能问题

**解决什么问题**  
普通「看看报错修一下」容易猜错。`diagnose` 强制你先造一个**可重复、可自动跑的反馈环**（失败测试、curl、脚本、Playwright 等），再谈根因——没有环就不进入假设阶段。

**核心流程（六阶段）**

1. **建反馈环**（最重要）：花最多精力让「跑一下就知道对/错」成立。  
2. **复现**：确认和用户描述的是同一种失败。  
3. **假设**：先列出 3～5 条**可证伪**假设，给用户看排名再测。  
4. **插桩**：一次只改一个变量；日志带 `[DEBUG-xxxx]` 前缀便于清理。  
5. **修复 + 回归测试**：有合适测试接缝时，**先写失败测试再修**；没有接缝则把「测不住」记为架构问题。  
6. **清理 + 复盘**：删调试代码；必要时交给 `improve-codebase-architecture`。

**怎么触发**  
说「diagnose this」「debug this」，或描述难复现/性能变慢。

**示例话术**  
「用 diagnose：先帮我做一个能稳定复现这个 500 的 curl/测试，再列假设。」

---

#### grill-with-docs — 对齐方案 + 共建领域语言 + 写 ADR

**解决什么问题**  
（Matt 认为最有威力的一项）在写代码前，不仅要把需求问清楚，还要让 Agent 和你在**同一套术语**下思考，并把难逆的决策记下来。

**你会得到什么**

- 一次一问的 grilling（和 `grill-me` 类似，但绑定文档）。  
- 冲突术语会立刻指出（例如 glossary 里「取消」和你口头说的不一致）。  
- 决议**当场**写入 `CONTEXT.md`（仅词汇表，不写实现细节）。  
- 仅当决策**难逆转、令人意外、确有取舍**时才提议写 `docs/adr/` 下的 ADR。

**怎么触发**  
大功能/架构改动前；需要维护或新建 `CONTEXT.md` 时。

**示例话术**  
「grill-with-docs：我们要做 X，先对照 CONTEXT 把术语对齐，必要时更新 ADR。」

---

#### grill-me — 纯方案拷问（不写文档）

**解决什么问题**  
和 `grill-with-docs` 同一类「对齐」，但**不**维护 `CONTEXT.md`/ADR，适合非代码任务或还没立项的讨论。

**怎么用**  
一次只问一个问题，每题附带推荐答案；能读仓库就先读仓库。

**示例话术**  
「grill me：我想做 Y，逐条把我没想清楚的点问出来。」

---

#### improve-codebase-architecture — 从「泥球」里找可加深模块

**解决什么问题**  
Agent 加速写码也会加速熵增。该 skill 用 John Ousterhout 式「深度/浅层模块」语言，找出**接口简单、背后可做很多事**的重构点，提升可测性与 Agent 可导航性。

**流程**

1. 读 `CONTEXT.md` 与相关 ADR。  
2. Explore 子 agent 扫仓库，列编号候选（问题 / 方案 / 收益）。  
3. 你选一个 → 进入 grilling，边聊边更新 `CONTEXT.md`，必要时 ADR。

**Matt 建议**  
每隔几天在主力仓库上跑一轮（README 原话）。

**示例话术**  
「improve-codebase-architecture：扫描 auth 相关模块，给 3 个加深候选。」

---

#### setup-matt-pocock-skills — 仓库一次性脚手架（必做）

**解决什么问题**  
`to-issues`、`to-prd`、`triage`、`diagnose`、`tdd` 等需要知道：**issue 存在哪**、**triage 标签叫什么**、**CONTEXT/ADR 在哪**。

**会写什么**

- `AGENTS.md` 或 `CLAUDE.md` 里的 `## Agent skills` 摘要。  
- `docs/agents/issue-tracker.md`、`triage-labels.md`、`domain.md`。

**怎么用**  
在 Agent 里执行 `/setup-matt-pocock-skills`，按提示选 GitHub / GitLab / 本地 markdown issue、标签映射、单/多 CONTEXT。

**对 ly-space**  
若要用 GitHub Issue 工作流，在本仓库先跑一遍；若只用 `.cursor/rules` 流程，可暂不跑，但 `to-*` / `triage` 会缺少上下文。

---

#### tdd — 红-绿-重构，且必须「垂直切片」

**解决什么问题**  
没有测试的仓库 Agent 等于盲飞。该 skill 强调：**测对外行为，不测实现**；且禁止「先写 20 个测试再写实现」（水平切片），必须 **一个测试 → 一点实现 → 再下一个**（垂直切片 / tracer bullet）。

**标准循环**

```
RED（写一个必失败的测试）→ GREEN（最少代码通过）→ REFACTOR（测试仍绿）
```

开始前会与用户确认：公共接口长什么样、优先测哪些行为。

**和本项目 rule 的关系**  
`test-driven-development` rule 在本仓库常自动生效；需要**更严的 Matt 版纪律**时，对话里显式说「按 tdd skill 垂直切片来做」。

---

#### to-issues — 把 PRD/计划拆成可独立领取的 Issue

**解决什么问题**  
大需求一次丢给 Agent 会糊。拆成 **tracer bullet**：每条 issue 从 schema 到 API 到 UI 到测试走通一条细线，而不是「这周只做后端」。

**流程**

1. 读已有对话或父 issue。  
2. 可选探索代码库（用领域词汇写标题）。  
3. 列出切片（HITL 需人决策 / AFK Agent 可自己做），quiz 你确认粒度与依赖。  
4. 按依赖顺序在 issue tracker **创建** issue（带验收标准模板）。

**示例话术**  
「to-issues：根据刚才的 PRD 拆成 5 个纵向 issue，优先 AFK。」

---

#### to-prd — 把**已经聊透**的内容收成 PRD 并发帖

**解决什么问题**  
不是再来一轮采访，而是把当前会话 + 代码库理解**合成**一份 PRD（Problem、Solution、大量 User Stories、实现/测试决策、Out of Scope），发到 issue tracker，并打 `ready-for-agent` 类标签。

**注意**  
适合 grilling/spec **之后**；若需求还模糊，先用 `grill-me` / `grill-with-docs` 或本仓库 `interview-me`。

**示例话术**  
「to-prd：把今天讨论的用户权限方案写成 PRD 发到 GitHub。」

---

#### triage — Issue 分拣状态机

**解决什么问题**  
Incoming issue 该给人、给 Agent、还是要更多信息？用固定**类别**（bug / enhancement）和**状态**（needs-triage、needs-info、ready-for-agent、ready-for-human、wontfix）推进。

**你会看到的行为**

- 展示待处理桶（未标记 / needs-triage /  reporter 已回复的 needs-info）。  
- Bug 会先尝试复现；需要细化时走 grilling。  
- `ready-for-agent` 会贴 **Agent Brief**；评论带 AI 免责声明。

**示例话术**  
「/triage：看看有哪些 ready-for-agent」「把 #42 移到 ready-for-agent 并写 brief」

---

#### zoom-out — 不熟悉代码时先要一张地图

**解决什么问题**  
Agent 钻文件容易迷路。显式要求用**项目领域词汇**画模块与调用关系（不是堆文件名）。

**怎么用**  
需**显式调用**（`disable-model-invocation: true`），例如：「zoom-out：解释 payment 模块在整个系统里的位置。」

---

#### prototype — 用可扔代码验证「对不对 / 长什么样」

**解决什么问题**  
纸上谈兵说不清状态机或 UI。两条路：

- **逻辑**：小终端交互程序，推状态机边界 case。  
- **UI**：单路由多方案，URL 参数 + 底部栏切换变体。

规则：一条命令能跑、默认不落库、做完删或吸收结论到 ADR/issue。

**示例话术**  
「prototype：用终端原型验证订单状态机」「prototype：同一页做 3 种 UI 变体我选一种」

---

### Productivity（效率与协作）

#### caveman — 极简回复，省 token

**解决什么问题**  
长会话里 Agent 客套话和从句太多，浪费上下文。

**行为**  
去掉冠词、填充词、过度礼貌；技术词与代码块保持精确；**一旦开启，后续每轮都保持**，直到你说 `stop caveman` 或 `normal mode`。删库等危险操作会暂时恢复完整警告句。

**示例话术**  
`caveman mode` / `less tokens` / `/caveman`

---

#### handoff — 换会话前的交接包

**解决什么问题**  
上下文窗口满了或你要开新 chat，但不想重讲一遍。

**产出**  
`mktemp` 生成的 handoff markdown：摘要进度、建议下一会话用的 skill、**只引用**已有 PRD/ADR/issue 路径（不复制全文）。

**示例话术**  
「handoff：下一会话继续做 CI 修复。」

---

#### write-a-skill — 写新的 SKILL.md（Matt 精简版）

**解决什么问题**  
把重复工作流固化成可发现 skill。流程：问清领域 → 写 SKILL.md（description 必须含 Use when 触发词）→ 可选 REFERENCE/scripts → 给你审。

**和 `create-skill`（Cursor 官方）**  
官方版更全；Matt 版更短。写个人习惯用 `~/.cursor/skills/`，勿写入 `skills-cursor`。

---

### 生态工具（非 mattpocock/skills 内置）

#### find-skills — 搜索并安装社区 skill

**用法**  
[skills.sh](https://skills.sh/) 看排行榜 → `npx skills find <关键词>` → `npx skills add <owner/repo@skill> -g -y`。安装前看安装量与来源可信度。

---

### 在 ly-space 开发流程中的推荐使用方式

本仓库的**主骨架**是 [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)（第四节 23 条 rules，Cursor 智能应用）。**Matt Pocock skills**（第二节）在少数节点**显式加强**（术语/CONTEXT、Issue 流水线、难 bug、架构扫债）。二者互补：Addy = 全生命周期工程纪律；Matt = 对齐、测试环、GitHub 工单、架构健康。

#### 一次性准备

| 步骤 | 做什么 |
|------|--------|
| 1 | **Addy 包**：rules 已在 `.cursor/rules/`，开箱即用；可选从上游同步 `references/`、`agents/` |
| 2 | **Matt 包（可选）**：要用 `to-prd` / `to-issues` / `triage` 时执行 `/setup-matt-pocock-skills` |
| 3 | **共享文档（推荐）**：大功能前用 `grill-with-docs` 维护 `CONTEXT.md` + `docs/adr/`，与 rule `documentation-and-adrs` 一致 |
| 4 | **浏览器 UI**：前端任务配置 Chrome DevTools MCP（见 rule `browser-testing-with-devtools`） |

#### 推荐：一次功能从想法到上线（Addy 为主 + Matt 增强）

```mermaid
flowchart TB
  subgraph define [Define - Addy]
    A[需求模糊] --> B[interview-me]
    B --> C[idea-refine]
    C --> M[grill-with-docs 可选 Matt]
    M --> D[spec-driven-development /spec]
  end
  subgraph plan [Plan]
    D --> E{GitHub Issue?}
    E -->|是 Matt| F[to-prd → to-issues]
    E -->|否| G[planning-and-task-breakdown /plan]
    F --> G
  end
  subgraph build [Build]
    G --> H[context-engineering]
    H --> I[incremental-implementation /build]
    I --> J[source-driven + 领域 rule]
    J --> K[doubt-driven 高风险时]
  end
  subgraph verify [Verify]
    K --> L[test-driven-development /test]
    L --> N[browser-testing 若 UI]
    N --> O{难 bug?}
    O -->|是 Matt| P[diagnose]
    O -->|否| Q[debugging-and-error-recovery]
  end
  subgraph review [Review]
    P --> R[code-review-and-quality /review]
    Q --> R
    R --> S[code-simplify 若过重]
    S --> T[security / performance 按需]
  end
  subgraph ship [Ship]
    T --> U[git-workflow + ci-cd]
    U --> V[documentation-and-adrs]
    V --> W[shipping-and-launch /ship]
  end
```

| 阶段 | 优先用 | 说明 |
|------|--------|------|
| **0. 开工** | `using-agent-skills` | 列假设；不确定流程时走决策树 |
| **1. 需求对齐** | `interview-me` → `idea-refine` | Addy Define；可选 Matt `grill-with-docs` 写 CONTEXT（比单独 `grill-me` 多文档） |
| **2. 写 Spec** | `spec-driven-development` | 四阶段闸门 + 人审；**勿**用 `to-prd` 代替（to-prd 无闸门，只发帖） |
| **3. 拆任务** | `planning-and-task-breakdown` | 只读 plan，不写码；或 Matt `to-issues` 发 GitHub 纵向 ticket |
| **4. 加载上下文** | `context-engineering` | 新会话/换模块时明确要读哪些文件 |
| **5. 实现** | `incremental-implementation` + `frontend-ui-engineering` / `api-and-interface-design` | 一片一提交；框架代码加 `source-driven-development` |
| **6. 高风险决策** | `doubt-driven-development` | 生产/安全/公共 API；与合并前 `code-review` 不同（飞行中证伪） |
| **7. 测试** | `test-driven-development` | Prove-It + 金字塔；UI 加 `browser-testing-with-devtools`；极严时可叠 Matt `tdd` |
| **8. 排错** | `debugging-and-error-recovery` | Stop-the-line；顽固问题叠 Matt `diagnose` |
| **9. 合并前** | `code-review-and-quality` → 按需 `security-and-hardening` / `performance-optimization` | ~100 行变更更易审；可先 `code-simplification` |
| **10. 交付** | `git-workflow-and-versioning` → `ci-cd-and-automation` → `documentation-and-adrs` → `shipping-and-launch` | CI 是其它 rule 的强制执行层 |
| **11. 维护（周期）** | Matt `improve-codebase-architecture` | 每几天扫架构债（Matt README） |
| **12. 辅助** | `zoom-out` / `prototype` / `caveman` / `handoff` / `repo-analyzer` | 陌生模块、试设计、省 token、交接、读外部仓库 |

#### 按任务类型的最短路径（Addy 官方思路）

| 任务类型 | 建议串联的 rule |
|----------|-----------------|
| **完整新功能** | 第四节 Lifecycle Sequence（13 步）；Matt 仅在 1、3、11 等节点插入 |
| **小 bug** | `debugging-and-error-recovery` → `test-driven-development` → `code-review-and-quality` |
| **只改 UI** | `incremental-implementation` + `frontend-ui-engineering` + `browser-testing-with-devtools` + `test-driven-development` |
| **只改 API** | `api-and-interface-design` + `incremental-implementation` + `test-driven-development` |
| **上生产** | `shipping-and-launch` + `ci-cd-and-automation` + `security-and-hardening` |
| **下线旧接口** | `deprecation-and-migration` + `api-and-interface-design` |

#### Addy rule vs Matt skill：何时叠哪层？

| 场景 | 建议 |
|------|------|
| 默认日常开发 | **仅 Addy rules**（已智能应用，跟 Lifecycle 或七命令思维即可） |
| 术语 / CONTEXT / ADR | **显式** `grill-with-docs`（Matt）；ADR 正文仍遵 Addy `documentation-and-adrs` |
| Spec 闸门与拆任务 | **Addy** `spec-driven-development`、`planning-and-task-breakdown` |
| GitHub PRD + Issue | **Matt** `setup` → `to-prd` / `to-issues` / `triage` |
| 测试纪律 | **Addy** `test-driven-development` 为主；要更严垂直切片再点名 Matt `tdd` |
| 难 bug / 性能 | **Addy** `debugging-and-error-recovery` + **Matt** `diagnose` |
| 架构泥球 | **Matt** `improve-codebase-architecture` |
| 陌生代码区 | **Matt** `zoom-out` + **Addy** `context-engineering` |

#### 不建议重复叠用的组合

- **`to-prd` 代替 `spec-driven-development`**：前者不采访、无 SPECIFY/PLAN/TASKS 闸门。  
- **`grill-me` + `grill-with-docs` 同一轮**：二选一；要 CONTEXT 用后者。  
- **`code-review` 与 `doubt-driven` 混淆**：review 审完工产物；doubt 审飞行中的非平凡决策。  
- **跳过 `interview-me` 直接 `/spec`**：规格会建立在错误假设上（Addy/Matt 都强调先对齐）。  
- **无测量跑 `performance-optimization`**：违反 measure-first。

---

## 三、个人 Cursor Skills（`~/.cursor/skills/`）

### repo-analyzer

| 项目 | 内容 |
|------|------|
| **能力** | 深度分析 Git 开源项目，输出中文架构研究报告（业务视角、Why>What、Mermaid） |
| **何时用** | 「分析项目/仓库」「学习这个框架」「对比两个项目」等（见 description 中文触发词） |
| **用法** | clone → 评估规模选模式 → 调研+自适应提问 → 并行 subagent 读模块 → 交叉验证 → 输出 `$HOME/repo-analyses/<repo>-<date>/ANALYSIS_REPORT.md` |
| **不用** | 单文件 debug、小改代码 |

---

## 四、当前项目 Rules（`ly-space/.cursor/rules/`）

> **来源**：[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) — 「Production-grade engineering skills for AI coding agents」，把资深工程师在**各开发阶段**的工作流、质量门和最佳实践写成 Agent 可执行的步骤（非泛泛 prompt）。  
> **在本仓库的形态**：已将各 `skills/*/SKILL.md` 放入 `.cursor/rules/*.md`，Cursor 显示为 **Applied intelligently**（按 `description` 自动匹配）。  
> **数量**：22 个生命周期 skill + 1 个元 skill `using-agent-skills` = **23** 个文件。

### 设计哲学（仓库 README 摘要）

| 原则 | 含义 |
|------|------|
| **Process, not prose** | 是可跟的步骤与退出条件，不是参考文档 |
| **Anti-rationalization** | 每张表列出 Agent 常找的借口（如「晚点再加测试」）及反驳 |
| **Verification 不可跳过** | 「看起来对」不算完成，要有测试/构建/运行时证据 |
| **渐进披露** | `SKILL.md` 是入口，详细 checklist 按需再读 |

工程思想来自 Google 实践（Hyrum 定律、测试金字塔、Chesterton's Fence、Shift Left、主干开发、代码即负债等），嵌在步骤里而非空话。

### 七种「命令」与 Rule 的对应（Claude Code 有 slash；Cursor 用自然语言点名）

在 [agent-skills](https://github.com/addyosmani/agent-skills) 的 Claude/Gemini 插件里对应 slash 命令；在 **ly-space** 可直接说下面的话或 rule 名：

| 你在做什么 | 原生命令 | 主要 rule | 一句话原则 |
|------------|----------|-----------|------------|
| 定义做什么 | `/spec` | `spec-driven-development`（常先 `interview-me` / `idea-refine`） | Spec before code |
| 规划怎么做 | `/plan` | `planning-and-task-breakdown` | 小任务、可验证 |
| 增量实现 | `/build` | `incremental-implementation` + 领域 rule | 一次一片 |
| 证明能工作 | `/test` | `test-driven-development` | Tests are proof |
| 合并前审查 | `/review` | `code-review-and-quality`（+ security/performance） | Improve code health |
| 简化实现 | `/code-simplify` | `code-simplification` | Clarity over cleverness |
| 上生产 | `/ship` | `shipping-and-launch`（+ git/ci/docs） | Faster is safer |

做 API/UI 时还会**自动**挂上 `api-and-interface-design`、`frontend-ui-engineering` 等，不必记全表——不确定时用 `using-agent-skills`。

### 完整功能推荐序列（仓库 Lifecycle Sequence）

```
interview-me → idea-refine → spec-driven-development → planning-and-task-breakdown
→ context-engineering → source-driven-development → incremental-implementation
→ doubt-driven-development → test-driven-development
→ code-review-and-quality → git-workflow-and-versioning → documentation-and-adrs → shipping-and-launch
```

Bug 修通常只需：`debugging-and-error-recovery` → `test-driven-development` → `code-review-and-quality`。

### 阶段选型决策树

```
任务到达
  ├── 还不清楚要什么？ ─────────→ interview-me
  ├── 有粗略概念，要发散方案？ ─→ idea-refine
  ├── 新项目/功能/大改动？ ─────→ spec-driven-development
  ├── 有 spec，要拆任务？ ──────→ planning-and-task-breakdown
  ├── 写代码？ ─────────────────→ incremental-implementation
  │     ├── UI？ ───────────────→ frontend-ui-engineering
  │     ├── API/边界？ ─────────→ api-and-interface-design
  │     ├── 上下文/规则配置？ ──→ context-engineering
  │     ├── 要查官方文档？ ─────→ source-driven-development
  │     └── 高风险/不熟代码？ ──→ doubt-driven-development
  ├── 写/跑测试？ ──────────────→ test-driven-development
  │     └── 浏览器验证？ ───────→ browser-testing-with-devtools
  ├── 出错了？ ─────────────────→ debugging-and-error-recovery
  ├── 做 Review？ ──────────────→ code-review-and-quality
  │     ├── 安全？ ─────────────→ security-and-hardening
  │     └── 性能？ ─────────────→ performance-optimization
  ├── 提交/分支？ ──────────────→ git-workflow-and-versioning
  ├── CI/CD？ ──────────────────→ ci-cd-and-automation
  ├── 文档/ADR？ ───────────────→ documentation-and-adrs
  ├── 下线/迁移旧系统？ ────────→ deprecation-and-migration
  ├── 上线发布？ ───────────────→ shipping-and-launch
  └── 代码能跑但太复杂？ ───────→ code-simplification

不确定用哪个？ ─────────────────→ using-agent-skills
```

---

### Meta — 选型与全局纪律

#### using-agent-skills

**解决什么问题**  
Agent 默认走捷径（不写 spec、不测、不 review）。本 rule 是**总控**：先判断该走哪条工作流，并强制 6 条行为贯穿所有 rule。

**六条核心行为（摘要）**

1. **暴露假设** — 非平凡任务前列 `ASSUMPTIONS I'M MAKING`，请用户纠正。  
2. **主动管理困惑** — 发现 spec 与代码矛盾时停下，点名冲突，不要猜。  
3. **合理 push back** — 指出坏方案的具体代价，并给替代；用户坚持则执行。  
4. **强制简洁** — 抵制过度抽象；自问「资深工程师会不会说怎么不直接…」。  
5. **范围纪律** — 只改任务相关；不顺手重构、删「看起来没用」的代码。  
6. **必须验证** — 完成 = 有证据（测试绿、构建过、浏览器实测等）。

**四条 Skill 规则**

- 开工前检查是否有适用 skill。  
- Skill 是**工作流**，按序执行，不跳验证步。  
- 可多 skill 串联（见上文 Lifecycle）。  
- 拿不准时：**先 spec**（`spec-driven-development`）。

**怎么触发**  
新会话、不知道用哪条 rule 时；可说「按 using-agent-skills 选 workflow」。

---

### Define — 澄清要做什么

#### interview-me

**解决什么问题**  
用户说的和想要的常不一致（「做个 dashboard」未必真需要 dashboard）。在**任何 plan/spec/代码之前**，用采访把「谁、为何、成功标准、约束」问到 ~95% 把握。

**怎么做**

- **一次只问一个问题**，每题带你的推荐答案。  
- 缺 who / why / success / constraint 就继续问。  
- 能读仓库就先读，别问能从代码里看出的问题。

**怎么触发**  
`interview me`、`grill me`、`stress-test my thinking`；或需求明显欠规格时。

**示例话术**  
「interview me：我想做 X，先别写代码，问到你觉得够清楚为止。」

**不用**  
改 typo、纯「这段代码干嘛」、已极其明确的小改。

---

#### idea-refine

**解决什么问题**  
已有模糊概念，需要**发散再收敛**，而不是直接写 spec。

**怎么做**

1. 重述想法 + 追问 sharpen。  
2. 生成多种变体，聚类、压测假设。  
3. 产出 one-pager（用户确认后写入 `docs/ideas/[name].md`）。

**怎么触发**  
`ideate`、`refine this idea`、`stress-test my plan`。

**与 interview-me**  
interview 挖「要什么」；idea-refine 在「大致方向有了」之后扩选项。

---

#### spec-driven-development

**解决什么问题**  
无 spec 就写码 = 猜需求。本 rule 要求 **Spec before code**，且分阶段闸门，每阶段等人点头。

**四阶段闸门**

```
SPECIFY → PLAN → TASKS → IMPLEMENT
   ↓         ↓        ↓         ↓
 人审      人审     人审      人审
```

- **SPECIFY**：目标、范围、非目标、验收标准；先列假设再澄清。  
- 未进入 IMPLEMENT 前**不写生产代码**。

**怎么触发**  
新功能、需求含糊、多文件/架构决策、预计 >30 分钟；可说「按 spec-driven 来」「相当于 /spec」。

**不用**  
单行修复、需求已自包含且极小。

---

### Plan — 拆成可执行任务

#### planning-and-task-breakdown

**解决什么问题**  
大 spec 无法一次交给 Agent。拆成**带验收标准、依赖顺序、风险**的小任务，每个能在一次专注会话内完成并验证。

**怎么做**

1. **Plan Mode（只读）**：读 spec + 相关代码，画依赖，列未知——**此阶段不写代码**。  
2. 输出计划文档（非实现）。  
3. 任务粒度：能独立实现、测试、验证。

**怎么触发**  
有 spec 但不知从何下手、要并行、要向人报范围；可说「按 /plan 拆任务」。

**跳过**  
spec 里任务已拆好且范围极小。

---

### Build — 写代码

#### incremental-implementation

**解决什么问题**  
一次生成整功能易烂尾。要求 **thin vertical slices**：实现 → 测试 → 验证 → 提交 → 下一片；每片后系统仍可运行。

**要点**

- 避免一次写 >~100 行再测。  
- 偏好 feature flag、安全默认值、易回滚改动。

**怎么触发**  
任何多文件改动；可说「按 incremental-implementation /build 一片一片来」。

---

#### context-engineering

**解决什么问题**  
上下文太少会幻觉，太多会失焦。按持久性分层喂给 Agent：

```
rules/CLAUDE.md → spec/架构文档 → 相关源文件 → 错误/测试结果 → 对话历史
```

**怎么触发**  
新会话、输出变差、换模块、Agent 不守项目约定。

**示例话术**  
「先按 context-engineering：告诉我该读哪些文件再改 auth。」

---

#### source-driven-development

**解决什么问题**  
训练数据会过期。框架相关代码必须 **DETECT 版本 → FETCH 官方文档 → IMPLEMENT → CITE 来源**。

**怎么触发**  
表单/路由/数据获取等「框架推荐写法」重要时；用户要「有据可查的实现」。

**不用**  
用户明确要快、且与框架版本无关的机械修改。

---

#### doubt-driven-development

**解决什么问题**  
长会话里 Agent 会把假设当事实。对**非平凡决策**做飞行中对抗审查（不是合并前的 review）。

**非平凡** = 分支逻辑 / 跨模块 / 类型系统证不出的性质 / 高爆炸半径（生产、迁移、公共 API）等。

**五步循环：CLAIM → EXTRACT → DOUBT → RECONCILE → STOP**

1. 用两三行写清 **CLAIM** 与为何重要。  
2. **EXTRACT** 最小可审单元（diff/函数/短提案），**不要**塞满推理。  
3. **DOUBT**：用**对抗性** prompt 调新鲜上下文 reviewer（只给 ARTIFACT + CONTRACT，不给 CLAIM）。  
4. **RECONCILE** 每条 finding。  
5. **STOP** 条件满足后继续。

**怎么触发**  
上生产前、安全敏感、架构抉择、跨服务边界；可说「对这段改动走 doubt-driven」。

**注意**  
由主会话编排；子 agent 内嵌套会降级，应回到主会话。

---

#### frontend-ui-engineering

**解决什么问题**  
避免「AI 味」通用 UI。要求生产级：组件共置、设计系统、**WCAG 2.1 AA**、响应式、合理状态管理。

**怎么触发**  
新建/改页面、组件、布局、交互、修 UX。

**配套**  
仓库 `references/accessibility-checklist.md`（若你从上游同步了 references）。

---

#### api-and-interface-design

**解决什么问题**  
公共表面一旦发布就被依赖（**Hyrum's Law**）。要求契约优先、**One-Version Rule**、边界校验、清晰错误语义。

**怎么触发**  
设计 REST/GraphQL、模块边界、props、改公共 API。

**配合**  
下线走 `deprecation-and-migration`。

---

### Verify — 证明与排错

#### test-driven-development

**解决什么问题**  
「看起来对」不是完成。**Tests are proof**。

**核心**

- **RED → GREEN → REFACTOR**；RED 的测试必须先失败。  
- 修 bug：**Prove-It** — 先用测试复现再修。  
- 测**对外行为**，不测实现细节（避免重构就全红）。  
- 融入 Google 测试文化：金字塔约 **80/15/5**、测试尺寸、DAMP over DRY、Beyoncé Rule 等（见 rule 正文）。

**怎么触发**  
任何逻辑/行为变更；可说「按 /test」「TDD 做这个接口」。

**组合**  
UI 加 `browser-testing-with-devtools`。

---

#### browser-testing-with-devtools

**解决什么问题**  
静态看代码无法代替真浏览器。用 **Chrome DevTools MCP** 看 DOM、console、network、性能。

**前置**  
配置 MCP，例如 `npx @anthropic/chrome-devtools-mcp`（以 rule 内版本为准）。

**怎么触发**  
前端 bug、布局、CWV、验证修复是否真的生效。

---

#### debugging-and-error-recovery

**解决什么问题**  
失败时继续堆功能会让错误复合。执行 **Stop-the-line**：

```
STOP 加功能 → 保留证据 → 分诊(reproduce/localize/reduce/fix/guard) → 验证通过再继续
```

**怎么触发**  
测试红、构建挂、行为异常、日志报错。

**与 Matt `diagnose`**  
本 rule 是**结构化清单**；难 bug 可再显式叠 `diagnose` skill 强调「先建自动反馈环」。

---

### Review — 合并前质量门

#### code-review-and-quality

**解决什么问题**  
合并前**五轴**审查：正确性、可读性、架构、安全、性能。

**批准标准**  
只要**明确改善**整体代码健康就可通过，不要求与你写法一致。

**工程规范（Addy 包特色）**

- 变更规模约 **~100 行** 更易审（过大应拆分）。  
- 严重级别：Nit / Optional / FYI。  
- 审查速度规范、拆分策略见 rule 正文。

**怎么触发**  
任何合并前；可说「按 /review 审这个 diff」。

---

#### security-and-hardening

**解决什么问题**  
OWASP 视角的 Web 安全：边界校验、参数化 SQL、XSS、密码哈希、安全头、Cookie 策略等。

**三层边界**

- **Always**：输入校验、HTTPS、hash 密码…  
- **Ask First**：改 auth 模型、新外部集成…  
- **Never**：明文密码、拼接 SQL…

**怎么触发**  
用户输入、auth、敏感数据、第三方 API、上传/支付。

---

#### performance-optimization

**解决什么问题**  
拒绝无测量的优化。流程：**MEASURE → IDENTIFY 真瓶颈 → FIX → MEASURE again**。

**指标**  
LCP ≤2.5s、INP ≤200ms、CLS ≤0.1 等为「Good」档（见 rule 表）。

**怎么触发**  
spec 有 SLA、监控报慢、怀疑回归。

---

#### code-simplification

**解决什么问题**  
功能已对但难读。在**行为完全不变**前提下简化（Chesterton's Fence：先理解为何这样写；Rule of 500 等）。

**怎么触发**  
测试已绿、review 指复杂度、合并后去重；可说 `/code-simplify`。

**不用**  
还不理解代码、或简化会损性能关键路径。

---

### Ship — 交付、运维、下线

#### git-workflow-and-versioning

**解决什么问题**  
Agent 高产更需要 Git 纪律：**主干可部署、短分支（1–3 天）、原子提交、提交即存档点**。

**怎么触发**  
**始终**——任何代码变更。

---

#### ci-cd-and-automation

**解决什么问题**  
把 lint/typecheck/test/build 固化到 pipeline；**Shift Left** + **Faster is Safer**（小批量发布）。

**怎么触发**  
搭/改 CI、PR 质量门、查 CI 失败。

---

#### documentation-and-adrs

**解决什么问题**  
记**为什么**（ADR、API 变更说明），不重复代码已表达的内容。

**ADR 时机**  
选框架、数据模型、auth 策略、难逆架构选择等。

---

#### deprecation-and-migration

**解决什么问题**  
**代码是负债**；下线要主动迁移用户，不能假设大家会自己切换（Hyrum's Law）。

**怎么触发**  
替换 API、下线功能、删僵尸代码、新系统设计时就想 3 年后怎么拆。

---

#### shipping-and-launch

**解决什么问题**  
部署不是终点。上线前清单：测试/安全/监控/回滚/分阶段发布/feature flag 生命周期。

**怎么触发**  
首次上生产、大版本、数据迁移；可说「按 /ship 走 launch checklist」。

---

## 五、按场景快速索引

### ly-space 主流程（[addyosmani/agent-skills](https://github.com/addyosmani/agent-skills)）

| 你想… | 推荐 rule | 可说（对应上游命令） |
|--------|-----------|----------------------|
| 不确定用哪个流程 | `using-agent-skills` | — |
| **完整功能路线图** | 第二节末 + 第四节 Lifecycle | — |
| 需求还没想清楚 | `interview-me` | — |
| 发散多个方案 | `idea-refine` | — |
| 写规格再写码 | `spec-driven-development` | 「按 /spec」 |
| 拆成可执行任务 | `planning-and-task-breakdown` | 「按 /plan」 |
| 增量写代码 | `incremental-implementation` | 「按 /build」 |
| 配好 Agent 上下文 | `context-engineering` | — |
| 框架代码要对官方文档 | `source-driven-development` | — |
| 做 UI | `frontend-ui-engineering` | — |
| 设计 API/模块边界 | `api-and-interface-design` | — |
| 高风险改动要证伪 | `doubt-driven-development` | — |
| TDD / 修 bug 先复现 | `test-driven-development` | 「按 /test」 |
| 浏览器里验 UI/性能 | `browser-testing-with-devtools` | — |
| 测试/构建挂了 | `debugging-and-error-recovery` | — |
| 合并前审查 | `code-review-and-quality` | 「按 /review」 |
| 代码能跑但太难读 | `code-simplification` | 「按 /code-simplify」 |
| 安全/性能专项 | `security-and-hardening` / `performance-optimization` | — |
| 提交与分支纪律 | `git-workflow-and-versioning` | — |
| CI/CD | `ci-cd-and-automation` | — |
| 写 ADR / 记 why | `documentation-and-adrs` | — |
| 下线旧 API/功能 | `deprecation-and-migration` | — |
| 上生产 | `shipping-and-launch` | 「按 /ship」 |

### ly-space 可选增强（[mattpocock/skills](https://github.com/mattpocock/skills)）

| 你想… | 推荐 |
|--------|------|
| 全流程怎么搭 Addy + Matt | **第二节末「在 ly-space 开发流程中的推荐使用方式」** |
| CONTEXT + ADR 对齐 | `grill-with-docs` |
| GitHub PRD / 拆票 / 分拣 | `setup-matt-pocock-skills` → `to-prd` / `to-issues` / `triage` |
| 难 bug / 性能（先要反馈环） | `diagnose` |
| 更严 TDD 垂直切片 | `tdd`（叠 `test-driven-development`） |
| 定期架构扫债 | `improve-codebase-architecture` |
| 陌生模块地图 | `zoom-out` |
| 可扔原型 | `prototype` |
| 非代码方案拷问 | `grill-me` |
| 换会话交接 | `handoff` |
| 省 token | `caveman` |

### Cursor 全局与其它

| 你想… | 推荐 |
|--------|------|
| 改编辑器/CLI 设置 | `update-cursor-settings`、`update-cli-config`、`statusline` |
| 写规则 / 迁移 skill | `create-rule`、`migrate-to-skills`、`create-skill` |
| 自动化 Agent | `create-hook` |
| 盯 PR / 拆 PR | `babysit`、`split-to-prs` |
| 可视化分析 | `canvas` |
| 程序化 Agent | `sdk` |
| 定时轮询 | `loop` |
| 直接跑 shell | `shell` |
| 找社区 skill | `find-skills` |
| 分析开源仓库 | `repo-analyzer` |

---

## 六、安装位置一览

```
ly-space/.cursor/rules/      # 23 个（addyosmani/agent-skills，智能应用）
├── using-agent-skills          # 元 skill + 决策树
├── interview-me, idea-refine, spec-driven-development
├── planning-and-task-breakdown
├── incremental-implementation, frontend-ui-engineering,
│   api-and-interface-design, context-engineering,
│   source-driven-development, doubt-driven-development
├── test-driven-development, browser-testing-with-devtools
├── debugging-and-error-recovery
├── code-review-and-quality, security-and-hardening,
│   performance-optimization, code-simplification
├── git-workflow-and-versioning, ci-cd-and-automation,
│   documentation-and-adrs, deprecation-and-migration
└── shipping-and-launch

~/.cursor/skills-cursor/     # 14 个（Cursor 托管，含 canvas SDK 等）
├── babysit, canvas, create-hook, create-rule, create-skill,
│   create-subagent, loop, migrate-to-skills, sdk, shell,
│   split-to-prs, statusline, update-cli-config, update-cursor-settings

~/.agents/skills/            # 15 个（工程/工作流）
├── caveman, diagnose, find-skills, grill-me, grill-with-docs,
│   handoff, improve-codebase-architecture, prototype,
│   setup-matt-pocock-skills, tdd, to-issues, to-prd, triage,
│   write-a-skill, zoom-out

~/.cursor/skills/            # 1 个（个人）
└── repo-analyzer
```
