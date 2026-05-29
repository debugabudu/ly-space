# Tasks: Personal Learning Notes Blog

| 元数据 | 值 |
|--------|-----|
| 状态 | **IMPLEMENT 进行中** |
| 依赖 | [SPEC.md](./SPEC.md) + [PLAN.md](./PLAN.md) 审阅通过 |

> 每项任务可在单次专注 session 内完成；按依赖顺序执行，勿跳 Phase。

---

## Phase 0: 脚手架

- [x] **T0-1** 初始化 Next.js 15 App Router + TypeScript + Tailwind + pnpm
  - **Acceptance:** `pnpm dev` 可启动；`pnpm build` 成功
  - **Verify:** `pnpm build && pnpm exec tsc --noEmit`
  - **Files:** `package.json`, `app/layout.tsx`, `tailwind.config.ts`, `next.config.ts`

- [x] **T0-2** 添加 `.env.example` 与 README 环境变量说明
  - **Acceptance:** 列出 `SITE_PASSWORD_HASH`、`SESSION_SECRET`；含 hash 生成命令
  - **Verify:** 对照 SPEC Commands 节
  - **Files:** `.env.example`, `README.md`

---

## Phase 1: 内容层

- [x] **T1-1** 实现 `lib/content.ts`：扫描 `content/**/*.md`、解析 frontmatter、类型定义
  - **Acceptance:** 导出 `PostMeta`、`getPost(slug)`、`getAllPosts()` 原始列表
  - **Verify:** `pnpm test` — 解析合法/非法 frontmatter
  - **Files:** `lib/content.ts`, `lib/types.ts`, `__tests__/content.test.ts`

- [x] **T1-2** 实现 `canView()` 与 `filterPosts(posts, isAuthenticated)`
  - **Acceptance:** 行为与 SPEC FR-2 表一致；`draft` 始终不可见
  - **Verify:** 表格驱动单元测试 ≥6 cases
  - **Files:** `lib/content.ts`, `__tests__/visibility.test.ts`

- [x] **T1-3** 添加 `content/demo/*.md` 四篇 fixture
  - **Acceptance:** public / private / unlisted / draft 各一篇
  - **Verify:** `pnpm content:check` 通过
  - **Files:** `content/demo/*.md`

- [x] **T1-4** 实现 `scripts/check-content.ts` + `pnpm content:check`
  - **Acceptance:** 缺字段或非法 enum 时 exit code 1
  - **Verify:** 故意破坏一篇 MD 应失败
  - **Files:** `scripts/check-content.ts`, `package.json` scripts

---

## Phase 2: 鉴权

- [x] **T2-1** 实现 `lib/session.ts` + `lib/auth.ts`（iron-session、login、logout）
  - **Acceptance:** Session 90 天；Cookie 属性符合 SPEC FR-3
  - **Verify:** 手动登录 / 登出
  - **Files:** `lib/session.ts`, `lib/auth.ts`

- [x] **T2-2** 实现 `POST /api/auth/login` 与 `POST /api/auth/logout`（runtime nodejs）
  - **Acceptance:** 正确口令 200 + Set-Cookie；错误口令 401
  - **Verify:** `curl` 或浏览器
  - **Files:** `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`

- [x] **T2-3** 实现 `middleware.ts` 保护 `/library`
  - **Acceptance:** 无 Session 访问 `/library` → 302 `/login?next=...`
  - **Verify:** 手动或 E2E
  - **Files:** `middleware.ts`

- [x] **T2-4** 实现 `/login` 页面（表单 + 错误提示 + next 重定向）
  - **Acceptance:** 登录成功跳转 `next` 或 `/library`
  - **Verify:** 手动浏览器
  - **Files:** `app/login/page.tsx`, `components/login-form.tsx`

---

## Phase 3: 阅读路径（垂直切片）

- [x] **T3-1** 实现 MD→HTML 管道 + `ArticleBody`（prose + Shiki）
  - **Acceptance:** 代码块有高亮；标题生成 id 供 TOC 锚点
  - **Verify:** 快照或 DOM 含 shiki class
  - **Files:** `lib/markdown.ts`, `components/article-body.tsx`

- [x] **T3-2** 实现 `/notes/[topic]/[slug]/page.tsx`（SSR + 可见性 404）
  - **Acceptance:** SC-2 四条验收通过
  - **Verify:** `pnpm test` + 手动未登录/登录
  - **Files:** `app/notes/[topic]/[slug]/page.tsx`

- [x] **T3-3** 阅读页布局：标题、日期、tags、summary
  - **Acceptance:** 元数据与 frontmatter 一致
  - **Verify:** 目视 demo 文章
  - **Files:** `components/article-header.tsx`

---

## Phase 4: 列表与导航

- [x] **T4-1** 实现 `/` 首页（仅 public、按 date 降序）
  - **Acceptance:** SC-4 首页条件；无 private 标题
  - **Verify:** 单元测试列表过滤 + 目视
  - **Files:** `app/page.tsx`, `components/post-card.tsx`

- [x] **T4-2** 实现 `/library`（登录后全部非 draft）
  - **Acceptance:** 含 private/unlisted/public；draft 不出现
  - **Verify:** 登录前后对比
  - **Files:** `app/library/page.tsx`

- [x] **T4-3** 实现 `/topics`、`/topics/[topic]`
  - **Acceptance:** 仅展示可见文章；空主题不显示或 404
  - **Verify:** fixture 过滤测试
  - **Files:** `app/topics/page.tsx`, `app/topics/[topic]/page.tsx`

- [x] **T4-4** 实现 `/tags`、`/tags/[tag]`
  - **Acceptance:** 同 T4-3 可见性规则
  - **Verify:** 单 tag 聚合测试
  - **Files:** `app/tags/page.tsx`, `app/tags/[tag]/page.tsx`

- [x] **T4-5** 全局导航（Header：首页、主题、标签、图书馆/登录）
  - **Acceptance:** 未登录不显示「图书馆」；已登录显示登出
  - **Verify:** 手动
  - **Files:** `components/site-header.tsx`, `app/layout.tsx`

---

## Phase 5: 舒适包 UX

- [x] **T5-1** 实现 `TableOfContents`（桌面侧栏 + 移动折叠）
  - **Acceptance:** H2/H3 出现在 TOC；点击跳转
  - **Verify:** 长文 demo
  - **Files:** `components/table-of-contents.tsx`

- [x] **T5-2** 实现暗色模式（`ThemeProvider` + localStorage）
  - **Acceptance:** 刷新后保持选择
  - **Verify:** 手动暗色/亮色
  - **Files:** `components/theme-provider.tsx`, `app/layout.tsx`

- [x] **T5-3** 移动端阅读样式调优
  - **Acceptance:** 375px 宽无横向滚动；字号舒适
  - **Verify:** DevTools 设备模拟
  - **Files:** `app/globals.css`, prose 覆盖

---

## Phase 6: 部署与收尾

- [ ] **T6-1** EdgeOne Pages 创建项目并连接 Git
  - **Acceptance:** push 触发构建成功；环境变量已配置
  - **Verify:** SC-1
  - **Files:** （控制台）+ 可选 `edgeone.json` / 构建命令文档

- [x] **T6-2** 在 `package.json` 的 `build` 前挂 `content:check`
  - **Acceptance:** 坏 frontmatter 导致构建失败
  - **Verify:** CI 或本地 `pnpm build`
  - **Files:** `package.json`

- [x] **T6-3** 完成 README：开发、部署、口令、目录约定
  - **Acceptance:** 新机器可按 README 在 15 分钟内跑起
  - **Verify:** 人工走读
  - **Files:** `README.md`

- [ ] **T6-4** 生产验收清单（SPEC Success Criteria SC-1～SC-5）
  - **Acceptance:** 全部 checkbox 勾选
  - **Verify:** 手机 + PC 各测一轮
  - **Files:** 更新本文件或 SPEC 闸门表

---

## 任务统计

| Phase | 任务数 |
|-------|--------|
| 0 | 2 |
| 1 | 4 |
| 2 | 4 |
| 3 | 3 |
| 4 | 5 |
| 5 | 3 |
| 6 | 4 |
| **合计** | **25** |

---

## 闸门签核

| 阶段 | 状态 |
|------|------|
| TASKS | ✅ 已通过（2026-05-28） |
| IMPLEMENT | 🔄 23/25 完成（待 T6-1、T6-4） |
