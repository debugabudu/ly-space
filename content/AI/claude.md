---
title: "Claude code及其延伸"
date: 2025-06-02
visibility: private
summary: "vibe-coding学习"
slug: claude
draft: false
---

vibe-coding教学：\
<https://datawhalechina.github.io/easy-vibe/zh-cn/>

# Claude Code：从循环 Agent 到自主团队

![overview-data-flow.png](assets/overview-data-flow.png)

## 1. 循环 Agent

最基础的 Agent 模式（ReAct 模式）。

```mermaid
graph LR
    User((用户)) --> LLM[LLM 思考]
    LLM --> Tools{工具调用}
    Tools --> Handler[Tool Handlers]
    Handler -- 追加result/loop --> LLM
    LLM -- 最终答案 --> User
```

*   **核心逻辑**：User 输入（消息&工具定义） -> LLM 分析 -> 调用 Tools -> 获取结果 -> LLM 再次思考（Loop）-> 输出结果。
*   **关键点**：必须设置明确的终止条件（`finish` / `answer`），否则会导致死循环。

***

## 2. 多工具管理

*   **架构**：`Tools` + `Tool_Handlers`
*   **路由**：使用 `dispatch map（Tool_Handlers）` 将 LLM 的意图映射到具体的处理函数。
*   **注意**：实际工程中需处理工具的并发调用。

***

## 3. 任务管理

解决多步骤任务的执行与状态追踪问题。

定义一个TaskManager，管理任务和状态，成为一个Todo作为上面的Tool。

> **进度丢失问题**：在循环中，LLM 可能会忘记当前任务进度。
> **解决方案**：每次循环都将 `TaskManager` 的当前状态作为上下文输入给 LLM。

***

## 4. 子 Agent

通过父子结构拆分复杂任务，隔离上下文（不拆的话很容易出现messages太长）。

```mermaid
graph TD
    Parent[父 Agent] -->|传递上下文| Child[子 Agent]
    Child -->|执行具体任务| Task[任务]
    Task -->|返回摘要/Summary| Parent
```

*   **Parent**：负责任务分发。parent定义task工具+其他工具，task工具负责任务管理（分发和进度）
*   **Child**：执行具体任务。child仅需定义其他工具，在agent循环中追加结果，总结最后的结果返回给parent，child拥有自己的message\[]，跟parent实现上下文隔离。
*   **通信**：Child 返回时通常进行 `summary`（摘要），避免全量信息塞爆父 Agent 的上下文窗口。

***

## 5. 技能

按需加载，减少 LLM 认知负担。

*   **组件**：`skill_loader`-加载skills，返回description和完整的content
*   **流程**：
    1.  分析当前任务需求。
    2.  `load_skills` (加载特定工具/文档)。
    3.  将description注入 `system prompt`，相当于告诉agent有哪些可用的skills。
    4.  实际确定需要调用的工具后，再获取skill的完成content

***

## 6. 上下文压缩

解决上下文窗口限制的关键技术。

*   **Micro-Compact**
    *   **策略**：滑动窗口。只保留最近 `$N$` 个工具结果。
    *   **处理**：如果N之前且结果长度 `$> 100$`，将旧记录替换为“调用了 xx 工具”的简短描述。
*   **Auto-Compact**
    *   **策略**：持久化与总结。
    *   **处理**：保存历史对话到磁盘，让 LLM 对历史对话进行总结。
    *   **💡 备注**：在工程实践中，`auto-compact` 通常结合 **向量数据库** 使用。不仅仅是让 LLM 总结（成本高且慢），而是将旧对话向量化存储，通过检索获取相关信息，实现更高效的长短期记忆管理。

***

## 7. 任务系统

支持有顺序、有依赖的复杂任务编排。

将task内容持久化到硬盘，类似于./task/task1.json

*   **task.json核心字段**：`blockedBy` (依赖关系)，`status`（执行状态）
*   **管理**：`TaskManager` (CRUD，U-修改状态或依赖，D-清理依赖)
*   **架构**：`Tools` + `Tool_Handlers` 中加入TaskManager相关的任务管理工具

***

## 8. 后台任务

处理耗时操作，避免阻塞主线程。任务丢给后台执行，LLM继续进行思考，后台跑完任务注入结果到通知队列。

```mermaid
graph LR
    Main[主线程] --> Bg1[后台线程1]
    Main[主线程] --> Bg2[后台线程2]
    Bg1 --> |Enqueue| Queue
    Bg2 --> |Enqueue| Queue
    Queue -->|清空并返回内容| Main[主线程]
    Main --> LLM[LLM 继续思考/处理其他事]
```

*   **实现**：`BackgroundManager` ：run方法启动守护线程并直接返回；execute方法执行任务，结果放进通知队列；check方法检查任务状态；drain方法清空通知队列并返回内容。
*   仅将run方法和check方法加入tools即可，每次LLM调用前都先调用drain方法。

***

## 9. Agent 团队

多智能体协作架构。区别：子agent是一次性的，后台任务是纯程序，无LLM参与

*   **配置**：.team/：`config.json` (定义团队成员)；`inbox/xx.jsonl`（收件箱）
*   **通信**：`MessageBus` (发布/订阅模式)
    *   `send` / `broadcast`：把任务写进.jsonl文件，仅限预定义类型的消息，每次追加
    *   `read_inbox`：从inbox读全部消息并清空
*   **管理**：`TeammateManager` (通过config.json维护成员状态)：spawn方法创建一个队友线程并在其中启动loop；loop方法在每次LLM调用前检查自己的收件箱并将收到的内容注入上下文，执行agent loop

***

## 10. 团队协议

Agent 之间的交互规范，一方request\_id请求，另一方用同一个id进行响应。

*   **处理函数**：
    *   `handle_shutdown`\* \*(关闭流程，send发一个消息，塞一个request\_id进去)
    *   `handle_plan_review` (计划审查，send消息)

***

## 11. 自主 Agent

Leader 模式与自治模式。

原来的团队模式是leader给其他成员写prompt，派任务。

自治：是指队友自己扫描任务看板，认领无人认领的任务。

身份重注入：上下文压缩后agent可能忘了自己是谁。

```mermaid
graph TD
    A[创建] --> B[work]
    C[LLM] -- tool-use --> B
    B -- stop-reason != tool-use --> D[空闲]
    D -->|1.check inbox msg| B
    D -->|2.scan tasks/未认领| B
    D -->|超时, shutdown| F[终止]
```

*   **实现**
    *   scan\_unclaimed：找./tasks中pending且无owner无依赖的任务
    *   claim：修改task的owner和状态
    *   make\_identify：身份重注入，返回user提示词，定义agent的身份
*   TeammateManager改动

    *   spawn方法先判断对应的队友是否已经存在，存在就只改状态，不存在才创建并记录状态
    *   loop方法分为两阶段循环，work状态正常执行LLM调用，调用完或调用了idle，就进入idle状态，查inbox和扫描任务状态

***

## 12. Worktree + 任务隔离

所有agent共享一个目录，可能会改到同一个文件，通过worktree机制防止任务冲突。

*   **任务定义**：
    *   task.json加一个worktree字段
    *   ./worktree目录，index.json记录worktree的名字、路径、分支、task、状态；event.jsonl记录事件流
*   **组件**：
    *   `EventBus` (记录和list `event.jsonl`，用于审计，每个生命周期步骤进行进行写入)
    *   `TaskManager` （task加字段，bind方法更新task的worktree和状态，unbind方法清worktree和状态）+ `WorktreeManager` （create、list、status、run-在worktree中执行命令、remove-删除目录&完成任务、keep-保留目录；每次的增删改方法都有event的方法调用，更新事件流）
*   **生命周期**：
    1.  建任务（task）
    2.  建 worktree 并绑定task
    3.  执行命令 (在worktree中)
    4.  收尾 (保留或删除目录)

> **概念区分备注**：`git worktree` 是具体的实现方案，其上层概念是“环境隔离”或“沙箱”。理解这一点有助于在未来迁移到其他技术栈时保持架构设计的灵活性。

# Claw：系统架构与消息处理

## 1. Agent 循环

*   **核心**：同上

## 2. 工具使用

*   **核心**：同上

## 3. Sessions (会话管理)

管理对话上下文，防止上下文溢出（Context Overflow）。

*   **存储格式**：jsonl文件。
*   **操作**：追加写入、过大压缩。
*   **消息类型**：
    1.  `user` (用户输入)
    2.  `assistant` (AI 回复)
    3.  `tool_use` (工具调用)
    4.  `tool_result` (工具结果)
*   **核心方法**：
    *   `rebuild_history`：将 JSON 转换为 Messages（按规则：User/Assistant 交替，tool\_use放入Assistant，tool\_use放入User中）。
    *   `compact_history`：对话压缩（交给 LLM 总结，用于长期记忆）。
*   步骤：

    *   用户输入->load\_session（从jsonl重建message）
    *   gurad：执行->截断->对话压缩->抛出异常（如果上下文溢出，依次按上述策略重试）
    *   save：把返回结果追加到jsonl

## 4. Channels (通道层)

统一不同平台的消息收发接口。

*   **Inbound Message**：将所有平台的消息负载统一为同一格式。
*   **Channel (ABC)**：抽象类，封装 `receive` 和 `send` 方法。
*   **Channel Manager**：管理通道的注册、列表、获取和关闭。
    *   方法：`register`, `list`, `get`, `close_all`

## 5. 网关和路由

控制消息的入口与分发。

*   **Binding Table**：路由绑定表，将 `(peer/channel/...)` 绑定到具体的 Agent。
*   **Scope 控制**：通过 `dm_scope` 控制会话隔离（如：共享/用户/平台/账号级别）。
*   **Agent Config**：每个 Agent 的独立配置（包括dm\_scope）和系统提示词。
*   AgentManager：注册、get、list、获取session、list session
*   **流程**：
    ```mermaid
    graph LR
        入站消息 --> Gateway --> Routing --> AgentManager
    ```

## 6. 智能层

动态组装系统提示词，构建 Agent 的“大脑”。

*   **组件**：Identity, 灵魂, Tools, Skills, Memory, Bootstrap, Runtime, Channel。
*   **流程**：
    1.  `BootstrapLoader` (文件加载器)：加载 `load`, `truncate` (截断), `cap`。
    2.  \->`build_system_prompt` (8层组装) `$\leftrightarrow$` `SkillManager` (discover, parse)。
    3.  \->`Agent_loop` (Search -> Build -> Call) `$\leftrightarrow$` `Memory` (Write, Search)。Memory可以反向回馈skill
*   **记忆层**：
    *   两层结构：持久话`memory.md` + 临时`jsonl`。

## 7. 心跳和 Cron (定时任务)

处理后台任务与定时调度。

*   **主线程 (Main)**：
    *   流程：User -> `Lock.acquire()` -> LLM -> Print。
*   **心跳 (Heartbeat)**：
    *   流程：Timer tick -> `lock.acquire(False)` -> `no` (跳过，用户优先级高) / `yes` (运行 Agent -> Queue)。
*   **定时任务 (Cron)**：
    *   流程：Cron -> `tick()` -> 运行 Agent -> Log。

## 8. 消息投递

确保消息可靠传递。

*   **策略**：先写磁盘，再尝试发送；崩溃重启时扫描磁盘恢复。
*   **流程**：
    1.  `Agent Reply / Heartbeat / Cron` -> `chunk_message()` (按平台限流/分片)。
    2.  \-> `DeliveryQueue.enqueue()` (写入磁盘/预写日志)。
    3.  \-> `DeliveryRunner` (后台线程)。
    4.  分支：
        *   Success：`ack` + `delete`。
        *   Fail：`fail()` + `retry` / `move_to_fail()`。

## 9. 弹性 (故障恢复)

应对一次调用失败，通过轮询重试机制保证稳定性。

*   **三层重试机制**：
    1.  认证配置轮换。
    2.  上下文溢出恢复（压缩）。
    3.  工具调用循环。
*   **分类**：对 API 调用失败进行分类 -> 触发三层重试。

# Claude Code工程化实战

## 整体架构

![Claude Code 整体架构](assets/claude-code-architecture.jpg)

四种组件的触发方式（新版本里面Commands已经成为Skills的子集）：

![四种组件触发方式](assets/claude-code-component-triggers.jpg)

一个典型请求的生命周期：

![典型请求生命周期](assets/claude-code-request-lifecycle.jpg)

一个例子：用户输入“帮我修复 src/api.js 中的安全漏洞”，Claude 可能的处理流程如下。

1.  Memory 层：Claude 每次会话开始都会自动加载  CLAUDE.md，了解到这是一个 Node.js 项目，团队要求所有安全修复必须附带测试。
2.  扩展层分发：

    1.  a 用户没有输入斜杠命令，所以 Commands 不参与。
    2.  b. Claude 识别出“安全漏洞”关键词，激活  security-review Skill。
    3.  c. Skill 指示 Claude 创建一个子代理来执行测试。
3.  Hooks 监控：Claude 准备执行  Edit  工具修改代码时，Hooks 自动运行预检查脚本，确保没有引入新的安全问题。
4.  工具执行：通过 Read、Edit 等工具完成代码修改。
5.  MCP 连接：如果配置了 Jira MCP，还可以自动更新相关的 ticket 状态。

### 编写高效的claude.md

1.  Less is More：claude.md会在每一次对话开始前被自动注入上下文，所以必须保持精简。
2.  具体优于泛泛：要写具体的要求，不要只是说高质量、代码整洁等等
3.  关键三问题：告诉claude，why-为什么这样做，what-具体要做什么以及不要做什么，how-按什么步骤做
4.  渐进式披露：不要把所有内容都塞进去，一些非核心、可能用到的内容，应该放一个引用，而不是全部内容。

当CLAUDE.md超过200行时可以考虑拆成rules，超过500行必须拆，好处是：

1.  文件组织更加清晰，通过文件名定义不同行为的规范
2.  可以实现条件加载，即通过paths字段控制当匹配到对应paths的文件时才加载

## Sub-Agent

### 核心概念

子代理的核心价值：

1.  隔离：解决上下文污染问题
2.  约束：解决行为不可控问题，做更细的工具权限控制
3.  复用：子代理可以被定义成文件，沉淀成经验，实现复用
4.  并行：多个子代理并行处理复杂任务

**配置文件**：使用Markdown+YAML frontmatter格式

```markdown
---
name: code-reviewer
description: Review code for security issues and best practices. Use after code changes.
tools: Read, Grep, Glob
model: sonnet
---

你是一个代码审查专家。

当被调用时：

1. 首先理解代码变更的范围
2. 检查安全问题
3. 检查代码规范
4. 提供改进建议

输出格式：
## 审查结果
- 安全问题：[列表]
- 规范问题：[列表]
- 建议：[列表]
```

前面的frontmatter定义元数据和配置，后面的markdown正文为系统提示词

创建方式：

1.  /agents命令：按照指引进行操作，claude生成初始prompt
2.  手写配置文件：.claude/agents/your-agent.md
3.  CLI参数临时创建：--agent参数，不会保存到磁盘

### 从Sub-Agent到Multi-Agent

多Agent系统的四种核心设计模式：

1.  Sub-Agent：子代理委派，即一个主agent将任务分解后委派给专门的子agent。拥有独立上下文，适合大量信息过滤。
2.  Skills：通过SKILL.md文件实现能力的渐进式加载，其实仍然是单agent模式。共享上下文，适合需要连贯对话的场景。
3.  Handoffs：状态驱动的Agent切换，A完成自己的任务后，通过handoff工具将控制权和上下文传递给B。上下文并非整体共享，可以根据需要有选择性的传递。其实是一个流水线的形式，类似于之前说的任务系统。
4.  Router：并行分发与合成，Router对用户请求进行分类和分解，再将资查询并行分发给不同的agent，最终再合并成果。其实就是之前说的agent团队了。

如何选择agent架构：

```markdown
你的任务需要多 Agent 吗？
├─ 单一领域、工具 < 5 个、上下文 < 50K tokens
│  └─→ 不需要。用单 Agent + 好的 prompt 即可
│
├─ 单一领域、但工具 > 10 个
│  └─→ 考虑 Skills 模式（渐进式能力加载）
│
├─ 多领域、各领域需要独立上下文
│  └─→ 使用 Sub-Agents 模式
│
├─ 需要多步骤状态流转（如客服工单流程）
│  └─→ 使用 Handoffs 模式
│
└─ 需要跨多个数据源并行查询
   └─→ 使用 Router 模式
```

## Skills

两种常见类型的Skill：

1.  参考型：提供知识，强调在什么场景下应用这些知识，比如API规范、代码风格等
2.  任务型：提供具体的操作步骤，比如部署流程、提交规范等

一个description的写作公式（还要确保不同skill的description有明确区分）：

```markdown
description = [做什么] + [怎么做] + [什么时候用]
```

!\`command\`用法：把命令的执行结果填充到prompt中，比如下面这段，加载skill时会把三行命令的执行结果替换，作为完整的上下文注入，还可以结合\$ARGUMENTS参数，进行参数替换。

```markdown
## Current Context (Auto-detected)

Current branch:
!`git branch --show-current`

Recent commits on this branch:
!`git log origin/main..HEAD --oneline 2>/dev/null || echo "No commits ahead of main"`

Files changed:
!`git diff --stat origin/main 2>/dev/null || git diff --stat HEAD~3`
```

### Skill内的Hooks

配置方法：

```markdown
---
description: Safe deployment command
disable-model-invocation: true
allowed-tools: Bash(git:*), Bash(npm:*), Bash(ssh:*)
hooks:
  PreToolUse:
    - matcher: Bash
      hooks:
        - type: "command"           
          command: echo "About to run: $TOOL_INPUT" >> /tmp/deploy.log
  PostToolUse:
    - matcher: Edit
      hooks:
        - type: "command"           
          command: npx prettier --write "$FILE_PATH"
---

Deploy the application to staging environment.
```

Skill中常用的Hook模式：

![Skill 常用 Hook 模式](assets/skill-hook-patterns.jpg)

Skill Hooks与全局Hooks的区别：

![Skill Hooks 与全局 Hooks 对比](assets/skill-hooks-vs-global-hooks.jpg)

任务型Skill、参考型Skill和SubAgent

![任务型、参考型 Skill 与 SubAgent](assets/skill-types-subagent.jpg)

### Skill文档实践

渐进式设计最佳实践：

```markdown
.claude/skills/my-skill/
├── SKILL.md           # 入口 + 路由（< 500 行）
├── reference/         # 知识库（公式、规范、基准）
├── templates/         # 输出模板（报告、代码骨架）
├── examples/          # 示例集（输入输出样本）
├── scripts/           # 可执行脚本（计算、生成、验证）
└── data/              # 静态数据（JSON、CSV）
```

契约式引用：

1.  触发条件：什么情况该加载
2.  文件路径：去哪里找
3.  内容预期：加载后能得到什么

```markdown
# ❌ 弱引用（Claude 不知道何时该加载）
See `reference/revenue.md` for more details.

# ✅ 契约式引用（Claude 清楚加载条件和预期内容）
## Revenue Analysis
When the user asks about revenue growth, ARPU, or revenue composition:
→ Load `reference/revenue.md` for calculation formulas and industry benchmarks
```

知识拆分决策树：

![知识拆分决策树](assets/skill-knowledge-split-decision-tree.jpg)

Skill可以和SubAgent结合，在SubAgent中加载Skill，或者在Skill中创建SubAgent（只适合任务型）

### Skill设计的四种模式

![Skill 四种设计模式](assets/skill-design-patterns.jpg)

模板驱动模式：解决输出不稳定的问题，把输出格式标准化，适用于报告生成、文档输出等场景

```markdown
.claude/skills/report-generating/
├── SKILL.md              # 路由 + 流程
└── templates/
    ├── weekly_report.md   # 周报模板
    ├── incident.md        # 事故报告模板
    └── review.md          # 评审报告模板
```

脚本增强模式：解决结果不稳定的问题，把确定性的逻辑交给脚本执行，而不是LLM推理

```markdown
.claude/skills/data-analyzing/
├── SKILL.md              # 路由 + 流程
└── scripts/
    ├── parse_csv.py       # 数据解析
    ├── calculate.py       # 指标计算
    └── visualize.py       # 生成图表 HTML
```

知识分层模式：按需加载知识，适合规则多、领域复杂的skill，减少上下文膨胀，控制认知复杂度

```markdown
.claude/skills/security-reviewing/
├── SKILL.md              # 核心检查清单（高频，~200 行）
├── QUICKREF.md           # 常见漏洞速查（中频）
├── OWASP_TOP10.md        # OWASP 详细标准（低频）
├── reference/
│   ├── xss.md           # XSS 防护详解（按需）
│   ├── sqli.md          # SQL 注入详解（按需）
│   └── auth.md          # 认证问题详解（按需）
└── examples/
    ├── good_auth.md      # 正确实现示例（按需）
    └── bad_patterns.md   # 反模式示例（按需）
```

工具隔离模式：通过 allowed-tools 明确能力边界，限制 Skill 可以调用的工具。主要是做职责划分和安全控制。

```markdown
# 审计类 Skill：只读
allowed-tools: [Read, Grep, Glob]

# 生成类 Skill：只写不改
allowed-tools: [Read, Grep, Glob, Write]

# 分析类 Skill：只读 + 脚本
allowed-tools: [Read, Grep, Glob, Bash(python:*)]

# 执行类 Skill：受控执行
allowed-tools: [Read, Bash(npm test:*), Bash(pytest:*)]
```

实际使用中经常是四种模式组合的

## Hooks

作用：拦截和修改Claude的行为

官方支持的17种Hook事件

![官方 17 种 Hook 事件](assets/claude-code-hook-events.jpg)

hooks配置文件结构：

```markdown
hooks                            ← 第一层：顶层容器
├── PreToolUse                   ← 第二层：事件类型（什么时候触发）
│   └── [第一组规则]
│       ├── matcher: "Bash"      ← 第三层：匹配器（针对哪个工具）
│       └── hooks: [...]         ← 第三层：Hook 列表（执行什么）
│           └── type: "command"
│           └── command: "..."
└── PostToolUse
    └── [第二组规则]
        ├── matcher: "Write"
        └── hooks: [...]
```

matcher匹配：

```markdown
// 精确匹配单个工具
"matcher": "Write"

// 匹配多个工具（用竖线分隔）
"matcher": "Edit|Write|MultiEdit"

// 匹配所有工具
"matcher": "*"

// 空匹配（用于生命周期事件）
"matcher": ""
```

四种执行类型：

1.  Command：执行Shell脚本
2.  Prompt：LLM评估
3.  Agent：子代理评估
4.  HTTP：把时间数据发送到远程服务，有远程服务返回决策结果

