---
title: "precise-test"
date: 2025-05-28
visibility: private
summary: "precise-test"
slug: precise-test
draft: false
---

# 项目架构

## 架构图

```mermaid
flowchart TB
  subgraph Client[客户端]
    FE[Vue 3 前端 :3000]
    AG[测试 Agent / CI]
  end
  subgraph Backend[Spring Boot 后端 :9001/api]
    SEC[SecurityFilterChain<br/>限流 / Agent Token / JWT]
    C[Controller]
    S[Service]
    AP[AsyncProcessor]
    M[MyBatis Plus Mapper]
  end
  subgraph Infra[基础设施]
    MY[(MySQL)]
    RD[(Redis)]
    WS[[本地 Git workspace]]
    GIT[Git 托管平台]
  end
  FE --> SEC --> C --> S --> M --> MY
  AG --> SEC
  S --> AP
  S --> RD
  S --> WS
  S --> GIT
```

## 模块划分

| 模块                   | 路径                         | 职责                                                  |
| -------------------- | -------------------------- | --------------------------------------------------- |
| **auth**             | `modules/auth`             | 注册/登录/JWT、`SecurityConfig`、`AgentUploadTokenFilter` |
| **team**             | `modules/team`             | 团队 CRUD、成员与角色（ADMIN/DEVELOPER）                      |
| **project**          | `modules/project`          | 仓库、凭据、JGit 同步、代码浏览（tree/blob/search/diff）           |
| **coverage**         | `modules/coverage`         | JaCoCo 上报、会话与明细、报告生成/对比/下载                          |
| **callchain**        | `modules/callchain`        | 静态调用链异步分析、`StaticCallChainOrchestrator`、图展示         |
| **dynamiccallchain** | `modules/dynamiccallchain` | 动态链上报、构建、覆盖率匹配、监控、上报限流                              |
| **incremental**      | `modules/incremental`      | Git diff、方法级变更、增量链、影响评估与测试建议                        |
| **export**           | `modules/export`           | 异步导出任务（PDF/Excel/CSV/JSON 等）                        |
| **common**           | `common`                   | 统一返回 `Result<T>`、业务异常等                              |
| **config**           | `config`                   | MyBatis Plus、Swagger、Web 全局配置                       |

## 技术栈

| 层次         | 技术                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------- |
| **后端**     | Java 17、Spring Boot 3.2.x、Spring Security、JWT（jjwt）、MyBatis Plus、Druid、Spring Data Redis |
| **分析**     | JGit、JavaParser、JaCoCo、JGraphT                                                           |
| **API 文档** | Knife4j / OpenAPI 3                                                                      |
| **前端**     | Vue 3、Vite、Pinia、Vue Router、Element Plus、ECharts                                         |
| **存储**     | MySQL 8、Redis                                                                            |
| **配套**     | `precise-test-sdk/`、`docker/` 中间件编排                                                      |

## 外部依赖

| 依赖                  | 用途            | 配置/代码入口                                                          |
| ------------------- | ------------- | ---------------------------------------------------------------- |
| **MySQL**           | 业务与任务持久化      | `spring.datasource.*`                                            |
| **Redis**           | 缓存及模块内会话/限流等  | `spring.data.redis.*`                                            |
| **Git 远端**          | 克隆、拉取、分支、diff | `GitService`、`RepoService`，`precise.test.git.*`                  |
| **本地磁盘**            | 仓库工作区         | `precise.test.workspace.path`（默认 `/tmp/precise-test-workspace`）  |
| **JWT 密钥**          | 用户令牌          | `security.jwt.secret`、`access-token-ttl`                         |
| **Agent Token（可选）** | 限制覆盖率/动态链匿名上报 | `precise.test.agent.upload-token` / `PRECISE_AGENT_UPLOAD_TOKEN` |

```mermaid
flowchart LR
  USER[浏览器] --> FE[Vue]
  FE --> BE[Spring Boot]
  AGENT[Agent] --> BE
  BE --> MY[(MySQL)]
  BE --> RD[(Redis)]
  BE --> DISK[[workspace]]
  BE --> GIT[Git 平台]
```

***

# 领域模型

## 核心概念

*   **User**：平台用户，`pt_user`，BCrypt 密码、角色、启用状态。
*   **Team / TeamMember**：团队及成员；成员角色 `ADMIN`/`DEVELOPER`，状态 `ACTIVE`/`REMOVED`。
*   **Repo**：团队内 Git 仓库；`platform`、`authType`、凭据引用、同步策略、`status` ACTIVE/ERROR、`currentBranch`。
*   **RepoCredential / RepoSyncTask**：访问凭据密文；同步任务触发 PUSH/CRON/MANUAL，状态 PENDING/RUNNING/SUCCESS/FAILED。
*   **CoverageSession / CoverageData**：覆盖率会话与行/方法/分支级明细；会话状态 PENDING/PROCESSING/COMPLETED/FAILED。
*   **CoverageReport / CoverageComparison / CoverageConfig**：报告生成、会话对比、Agent 与分析参数配置。
*   **CallChainAnalysisTask**：静态分析任务；关联 `CallChainMethod`、`CallChainMethodCall`、`CallChainChain`。
*   **CallChainDisplay**：图展示节点/边（STATIC/DYNAMIC）。
*   **DynamicCallChainSession / DynamicCallChain / CallEvent**：动态链会话、聚合链、单次调用事件。
*   **AlertEvent / CoverageMatch / MonitoringConfig**：告警、动静链匹配、监控阈值。
*   **IncrementalAnalysisSession**：增量分析会话（基线/目标版本）。
*   **VersionDiff / ChangedMethod**：文件级与方法级变更。
*   **IncrementalCallChain / ImpactAssessment / TestRecommendation**：受影响调用链、影响评估、测试建议。
*   **ExportTaskEntity**：异步导出任务（`exportType` COVERAGE/CALLCHAIN/ANALYSIS）。

## 实体关系（逻辑 E-R）

```mermaid
erDiagram
  pt_user ||--o{ team_member : userId
  team ||--o{ team_member : teamId
  team ||--o{ repo : teamId
  repo }o--o| repo_credential : credentialRefId
  repo ||--o{ repo_sync_task : repoId
  repo ||--o{ coverage_session : repoId
  coverage_session ||--o{ coverage_data : sessionId
  repo ||--o{ callchain_analysis_task : repoId
  callchain_analysis_task ||--o{ callchain_method : taskId
  callchain_method ||--o{ callchain_method_call : caller_callee
  callchain_analysis_task ||--o{ callchain_chain : taskId
  repo ||--o{ dynamic_callchain_session : repoId
  dynamic_callchain_session ||--o{ call_event : sessionId
  repo ||--o{ incremental_analysis_session : repoId
  incremental_analysis_session ||--o{ changed_method : sessionId
```

***

# 核心业务流程图

## 用户认证与访问

```mermaid
sequenceDiagram
  participant U as 用户/前端
  participant A as AuthController
  participant S as SecurityFilterChain
  participant R as 业务接口
  U->>A: POST /auth/login
  A-->>U: JWT access_token
  U->>S: Authorization Bearer
  S->>R: 校验通过
```

*   入口：`AuthController`（`/auth/login`、`/register`、`/profile`）。
*   除 `SecurityConfig` 中 **permitAll** 路径外，均需 JWT。

## 仓库创建与同步

```mermaid
flowchart TD
  A[POST /repos] --> B[RepoEntity + credentialRefId]
  B --> C[POST /repos/repoId:sync]
  C --> D[RepoService.manualSync]
  D --> E[RepoSyncTaskEntity]
  E --> F[JGit 更新 workspace]
```

*   代码浏览：`GET /repos/{repoId}/code/*` 依赖本地已同步克隆。
*   Webhook：`POST /repos/webhook` 当前为占位（返回 accepted）。

## 覆盖率上报与分析（总览）

```mermaid
flowchart LR
  C1[POST /coverage/upload] --> S1[CoverageAnalysisServiceImpl]
  S1 --> DB1[CoverageSession]
  S1 --> AP[CoverageAsyncProcessor]
  AP --> JI[JacocoCoverageImporter]
  JI --> DB2[CoverageData]
  AP --> DB3[状态 COMPLETED/FAILED]
```

*   查询：`GET /coverage/repo/{repoId}/analysis`（`CoverageStatisticsHelper` 聚合）。

## 静态调用链分析（总览）

![静态调用链分析总览](assets/precise-test-static-callchain.png)

*   进度：`GET /callchain/task/{taskId}/progress`；展示：`GET /callchain-display/display/{repoId}`。

## 动态调用链

*   上报：`POST /dynamic-callchain/upload`（permitAll + 可选 Agent Bearer + **仅本路径** IP 限流 `DynamicCallChainUploadRateLimitFilter`）。
*   构建 / 匹配 / 监控：`POST /dynamic-callchain/build`、`/coverage-match`，`GET /monitoring/{sessionId}`。

## 增量分析

典型顺序（编排可由前端或脚本决定）：

`POST /incremental/analyze` → `/diff` → `/calculate-chains` → `/calculate-coverage` → `/assess-impact`

核心：`IncrementalAnalysisServiceImpl`（JGit 差异、`IncrementalJavaMethodChangeExtractor`、关联静态/动态链）。

## 导出

`POST /export/generate` → 轮询 `GET /export/status/{taskId}` → `GET /export/download/{taskId}`。

## 端到端数据流

![端到端数据流](assets/precise-test-end-to-end-dataflow.png)

***

# 实现细节

## 覆盖率上报

**入口**：`CoverageController.uploadCoverageData`\
**作用**：接收 JaCoCo 数据，同步建会话，异步解析落库。

### 方法调用树

``` markdwon
    CoverageController.uploadCoverageData
    └─ CoverageAnalysisServiceImpl.uploadCoverageData
       ├─ createOrUpdateSession(request)
       └─ coverageAsyncProcessor.processCoverageDataAsync(sessionId, coverageData)
          └─ (异步) JacocoCoverageImporter.importCoverage
          └─ (异步) CoverageSessionMapper.updateById  # COMPLETED / FAILED
```

### 处理步骤

1.  `POST /coverage/upload`，body 为 `CoverageUploadRequest`（Bean Validation）。
2.  安全链：`AgentUploadTokenFilter`（配置 token 时校验 Bearer）；接口 permitAll，无需 JWT。**限流过滤器仅作用于 `/dynamic-callchain/upload`，不作用于覆盖率上报。**
3.  `createOrUpdateSession` 写入/更新 `CoverageSession`。
4.  `CoverageAsyncProcessor.processCoverageDataAsync`（独立 `@Component`，保证 `@Async` 代理生效）。
5.  `JacocoCoverageImporter.importCoverage` 批量写入 `CoverageData`。
6.  成功：`status=COMPLETED`、`endTime`；失败：`status=FAILED`。

### 数据流转

*   **输入**：`sessionId`、`repoId`、分支/提交、`coverageData` 等（`CoverageUploadRequest`）。
*   **输出**：`CoverageUploadResponse`（`sessionId`、PROCESSING、预估时间）。

### 关键规则

*   permitAll + 可选 Agent Bearer；部分失败时会话标 FAILED，明细策略见 `JacocoCoverageImporter`。

***

## 静态调用链分析

**入口**：`CallChainAnalysisController.startAnalysis`\
**作用**：对仓库源码做静态分析，异步写入方法、调用边与链路径。

### 方法调用树

``` markdwon
    CallChainAnalysisController.startAnalysis
    └─ CallChainAnalysisServiceImpl.startAnalysis
       ├─ 构建 CallChainAnalysisTask（taskId、PENDING、config JSON）
       ├─ CallChainAnalysisTaskMapper.insert
       └─ callChainAsyncProcessor.execute(task, request)
          └─ (异步) StaticCallChainOrchestrator.run(task, request)
             └─ 写入 CallChainMethod / CallChainMethodCall / CallChainChain
```

查询进度：`getProgress` → `CallChainAnalysisTaskMapper`。

### 处理步骤

1.  `POST /callchain/analyze`，`AnalyzeRequest` 含 `repoId`、可选 `config`。
2.  生成无连字符 `taskId`，`progress=0`；config 序列化失败抛业务异常。
3.  `taskMapper.insert` 后触发 `CallChainAsyncProcessor.execute`（`@Async`）。
4.  同步返回 `AnalyzeResponse`（`taskId`、`RUNNING`、预估时间来自 `precise.test.analysis.callchain.max-analysis-time`）。
5.  `StaticCallChainOrchestrator.run`：扫描 workspace、JavaParser 解析、构建调用图与链。
6.  异常时任务 `FAILED` + `errorMessage`（`CallChainAsyncProcessor` catch）。

### 数据流转

*   **输入**：`AnalyzeRequest` → `CallChainAnalysisTask.config`（JSON 字符串）。
*   **输出**：`AnalyzeResponse`、`ProgressResponse`、`CallChainResultResponse`（分页；未传 `taskId` 时可用仓库最近一次已完成任务）。

### 关键规则

*   结果按 `repoId` + `taskId` 关联；依赖 `RepoService` 管理的本地 workspace 已存在代码。

