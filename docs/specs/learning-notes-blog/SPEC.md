# Spec: Personal Learning Notes Blog（个人学习笔记站）

| 元数据 | 值 |
|--------|-----|
| 状态 | **SPECIFY ✅ · PLAN ✅ · TASKS ✅ · IMPLEMENT 进行中** |
| 版本 | 0.1.1 |
| 创建 | 2026-05-28 |
| 来源 | `interview-me` 决策树（已闭合） |

---

## ASSUMPTIONS I'M MAKING

在实现前默认以下前提成立；若有误请在本节批注后更新 Spec。

1. **形态**：Web 应用（响应式），非原生 App；大陆网络下可访问。
2. **用户**：仅作者本人使用（单租户）；无多用户、无评论、无协作编辑。
3. **写作**：主要在 PC 用 Cursor/VS Code 编辑仓库内 Markdown；手机以阅读为主。
4. **仓库**：在现有 **`ly-space`** 仓库内 Monorepo（站点代码 + `content/` 笔记同一 Git 仓库，不另建新库）。
5. **托管**：腾讯云 **EdgeOne Pages** 免费档；v1 使用 `*.edgeone.app`，暂不绑定需 ICP 的自有域名。
6. **鉴权**：站点级长口令 + HttpOnly Session Cookie（90 天），非 OAuth/JWT 对外暴露。
7. **内容管线**：v1 仅 **Markdown**（frontmatter + 正文）；正文内可含 HTML；独立 `.html` 整页文件为 **非目标**（v2 再评估）。
8. **私密语义**：`private` / `unlisted` 全文不得在未登录 HTTP 响应中出现；允许构建产物内含源文件，但运行时/API 必须过滤。
9. **Git 远程**：Gitee 或 GitHub 均可；EdgeOne 通过 Git 集成自动构建（具体账号在部署时配置）。
10. **语言区域**：UI 与笔记以中文为主；代码与标识符使用英文。

→ **请审阅：若任一条不正确，在 PR/评论中标注编号，再进入 PLAN 阶段。**

---

## Objective

### 我们要做什么

构建一套 **半公开** 的个人学习笔记网站：在 PC 上按主题目录用 Markdown 整理笔记，`git push` 后自动部署；公开文章可被访客阅读，私密笔记仅作者在登录后（含手机浏览器）可访问。

### 为什么做

- 统一存放学习笔记，格式自控（Markdown + frontmatter）。
- 比纯本地文件夹多一层「随时在 PC/手机浏览器阅读」的能力。
- 比笔记 SaaS 更轻、数据在自有 Git 仓库中。

### 用户故事

| ID | 作为 | 我想要 | 以便 |
|----|------|--------|------|
| US-1 | 作者 | 在 `content/<topic>/*.md` 写笔记并 push | 自动上线 |
| US-2 | 作者 | 用 `visibility` 控制公开/私密/不列出 | 半公开分享 |
| US-3 | 访客 | 浏览 `public` 文章与主题/标签 | 无需登录 |
| US-4 | 作者 | 用长口令登录，90 天内免重复登录 | 手机看私密笔记 |
| US-5 | 作者 | 首页、主题、标签、TOC、暗色、代码高亮 | 舒适阅读 |
| US-6 | 作者 | `draft: true` 的文章不出现在任何环境 | 本地草稿可提交到私有仓库但不发布 |

### 非目标（Explicit Non-Goals）

- 评论、留言、Reaction
- 多用户注册、RBAC、OAuth
- 在线 Markdown 编辑器（v1）
- 站内搜索、RSS、Mermaid、数学公式（**v2**）
- 独立 `.html` 页面文件作为一等公民
- 邮件魔法链接、忘记密码流程

### 成功定义（高层）

作者能在 30 分钟内完成：新建一篇 `private` 笔记 → push → 手机登录 → 阅读该文；同时访客只能看到 `public` 内容。

---

## Functional Requirements

### FR-1 内容与目录

- 笔记路径：`content/<topic>/<slug>.md`（按**主题**分目录，非按日期）。
- URL：`/notes/<topic>/<slug>`（若 frontmatter 指定 `slug` 则覆盖文件名段）。
- 解析 **标准 frontmatter**（见 [数据契约](#数据契约-frontmatter)）。
- `draft: true`：构建与运行时均不注册路由、不出现在任何列表。

### FR-2 可见性

| `visibility` | 公开列表 | 主题/标签聚合 | 未登录直链 | 登录后 |
|--------------|----------|---------------|------------|--------|
| `public` | ✅ | ✅ | ✅ 全文 | ✅ |
| `unlisted` | ❌ | ❌ | ❌（404） | ✅ 全文 + 可在「全部笔记」列表 |
| `private` | ❌ | ❌ | ❌（404） | ✅ |

- 未登录访问 `private` / `unlisted`：HTTP **404**（不暴露「存在但无权」的文案，避免枚举）。
- 首页仅展示 **`public`** 且非 `draft` 的文章，按 `date` 降序。

### FR-3 鉴权

- 登录页：单字段「站点口令」。
- 口令仅存于环境变量 **`SITE_PASSWORD_HASH`**（bcrypt hash）；禁止明文进 Git。
- Session：**HttpOnly + Secure + SameSite=Lax**，有效期 **90 天**。
- Session 签名密钥：**`SESSION_SECRET`**（≥32 字符随机串）。
- 登出：清除 Session Cookie。
- 路由 `POST /api/auth/login`、`POST /api/auth/logout`。

### FR-4 页面（MVP = 舒适包）

| 路由 | 说明 |
|------|------|
| `/` | 首页：最近 `public` 文章 |
| `/login` | 登录 |
| `/library` | 登录后：全部非 draft（含 private/unlisted/public） |
| `/topics` | 主题索引（仅含至少一篇 **当前用户可见** 文章的主题） |
| `/topics/[topic]` | 主题下文章列表（同样过滤可见性） |
| `/tags` | 标签云/列表（基于可见文章） |
| `/tags/[tag]` | 某标签下文章列表 |
| `/notes/[topic]/[slug]` | 阅读页 |

**阅读页：**

- Markdown → HTML（remark/rehype 或等价）。
- **Shiki** 代码高亮。
- 文内 **TOC**（由标题生成；移动端可折叠）。
- **暗色模式**（跟随系统 + 手动切换，持久化 `localStorage`）。

### FR-5 安全

- Middleware 在 Edge/Node 层校验 Session，保护 `/library` 及需登录的 API。
- 阅读页 SSR：根据 Session + `visibility` 决定返回 404 或全文。
- 禁止出现列出 `private` 标题的公开 API 或 sitemap。
- 响应头：生产环境启用合理 `Cache-Control`（`public` 文章可缓存；私密 `private, no-store`）。

---

## 数据契约 (Frontmatter)

```yaml
---
title: "React Hooks 备忘"          # required, string
date: 2025-05-28                   # required, ISO date YYYY-MM-DD
visibility: private                # required, enum: private | public | unlisted
tags: [react, frontend]            # optional, string[]
summary: "列表摘要"                 # optional, string; 缺省截取正文前 160 字
slug: react-hooks                  # optional, string; 缺省为文件名（无扩展名）
draft: false                       # optional, boolean, default false
---
```

**校验规则：**

- 缺少 required 字段 → 构建失败（CI 报错）。
- 非法 `visibility` → 构建失败。
- `date` 用于排序，与目录主题无关。

---

## Tech Stack

| 层 | 选型 | 备注 |
|----|------|------|
| 框架 | Next.js 15.x（App Router） | EdgeOne 官方模板兼容 |
| 语言 | TypeScript 5.x | `strict: true` |
| 样式 | Tailwind CSS 4.x + `@tailwindcss/typography` | `prose` 阅读样式 |
| 内容 | `gray-matter` + `remark`/`rehype` 或 `next-mdx-remote` | v1 优先简单 MD 管线 |
| 高亮 | `shiki` | 构建时或请求时高亮二选一，Spec 不强制 |
| Session | `iron-session` 或自研 sealed cookie | 二选一，实现时在 PLAN 锁定 |
| 部署 | EdgeOne Pages | Git 集成 push 部署 |
| 包管理 | `pnpm`（推荐）或 `npm` | 与 EdgeOne 构建镜像一致即可 |

---

## Commands

```bash
# 安装依赖
pnpm install

# 本地开发（需 .env.local）
pnpm dev

# 生产构建
pnpm build

# 生产预览
pnpm start

# 类型检查
pnpm exec tsc --noEmit

# Lint（实现时接入 ESLint）
pnpm lint

# 内容校验（实现时新增脚本）
pnpm content:check
```

**环境变量（本地 `.env.local` / EdgeOne 控制台）：**

| 变量 | 必填 | 说明 |
|------|------|------|
| `SITE_PASSWORD_HASH` | ✅ | bcrypt hash of site passphrase |
| `SESSION_SECRET` | ✅ | ≥32 chars random string |
| `NODE_ENV` | — | `development` / `production` |

**生成口令 hash（示例）：**

```bash
node -e "const b=require('bcryptjs');b.hash('your-long-passphrase',12).then(console.log)"
```

---

## Project Structure

```
ly-space/                     # 仓库根（当前仓库）
├── app/
│   ├── layout.tsx
│   ├── page.tsx              # 首页
│   ├── login/page.tsx
│   ├── library/page.tsx
│   ├── topics/
│   │   ├── page.tsx
│   │   └── [topic]/page.tsx
│   ├── tags/
│   │   ├── page.tsx
│   │   └── [tag]/page.tsx
│   ├── notes/[topic]/[slug]/page.tsx
│   └── api/auth/
│       ├── login/route.ts
│       └── logout/route.ts
├── components/
│   ├── article-body.tsx
│   ├── table-of-contents.tsx
│   ├── theme-toggle.tsx
│   └── ...
├── content/                  # 笔记（按主题）
│   └── <topic>/*.md
├── lib/
│   ├── content.ts            # 扫描、解析、过滤可见性
│   ├── auth.ts
│   └── constants.ts
├── middleware.ts
├── scripts/
│   └── check-content.ts      # frontmatter 校验
├── public/
├── .env.example
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── docs/
    └── specs/learning-notes-blog/   # 本 Spec（可随仓库迁移）
```

---

## Code Style

- **命名**：React 组件 `PascalCase`；文件 `kebab-case.tsx`；工具函数 `camelCase`。
- **Server/Client**：默认 Server Component；交互（主题切换、TOC 折叠）用 `"use client"` 最小范围。
- **内容层**：`lib/content.ts` 为唯一入口，禁止在页面组件内直接 `fs.readFile` 散落逻辑。

**示例（可见性过滤）：**

```typescript
// lib/content.ts
export type Visibility = "private" | "public" | "unlisted";

export function canView(
  post: { visibility: Visibility; draft?: boolean },
  isAuthenticated: boolean
): boolean {
  if (post.draft) return false;
  if (post.visibility === "public") return true;
  return isAuthenticated;
}
```

---

## Testing Strategy

| 层级 | 工具 | 范围 |
|------|------|------|
| 单元 | Vitest | `canView`、frontmatter 解析、slug 生成 |
| 集成 | Vitest + 临时 fixture MD | `getAllPosts()` 过滤结果 |
| E2E（可选 v1.1） | Playwright | 登录 → 访问 private 文；未登录 404 |

- 测试目录：`__tests__/` 或与源文件同目录 `*.test.ts`。
- **MVP 门禁**：`pnpm test` + `pnpm build` + `pnpm content:check` 全绿方可合并。
- 覆盖率：不强制百分比；`lib/content.ts` 与 `lib/auth.ts` 必须有核心路径测试。

---

## Boundaries

### Always

- 运行 `pnpm build` 与 `pnpm test` 后再提交。
- 新笔记遵循 `content/<topic>/` 与 frontmatter 契约。
- 私密全文不得出现在未登录响应中。
- 密钥仅通过环境变量注入。

### Ask first

- 新增 npm 依赖。
- 变更 URL 路由结构或 frontmatter 字段。
- 升级 Next.js 大版本。
- 绑定自定义域名 / ICP 备案相关配置。

### Never

- 将 `SITE_PASSWORD` 明文、`SESSION_SECRET`、`.env.local` 提交到 Git。
- 实现评论或第三方追踪（Google Analytics 等）未经批准。
- 为通过测试删除或跳过失败用例。
- 在公开 sitemap/JSON feed 中包含 `private` / `unlisted`。

---

## Success Criteria（可测试）

### SC-1 部署

- [ ] 连接 EdgeOne Pages 后，`main` 分支 push 触发构建且状态成功。
- [ ] 生产 URL 在中国大陆 4G/WiFi 下 10s 内可打开首页（主观可用，非性能 KPI）。

### SC-2 内容与可见性

- [ ] `content/demo/public-post.md`（`visibility: public`）未登录可访问。
- [ ] `content/demo/private-post.md`（`visibility: private`）未登录返回 404。
- [ ] 登录后 `private-post` 返回 200 且正文完整。
- [ ] `visibility: unlisted` 未登录直链 404；登录后在 `/library` 可见。
- [ ] `draft: true` 任何状态下均 404 且不在列表。

### SC-3 鉴权

- [ ] 错误口令登录失败，无 Session。
- [ ] 正确口令设置 Cookie；关闭浏览器再开后 90 天内仍有效（或按 Max-Age 验证）。
- [ ] `POST /api/auth/logout` 后无法再访问 `/library` 与 private 文。

### SC-4 舒适包 UI

- [ ] 首页仅列 `public` 文章。
- [ ] `/topics`、`/tags` 仅聚合当前可见文章。
- [ ] 阅读页代码块有高亮；长文有 TOC；移动端无横向滚动；可切换暗色。

### SC-5 工程

- [ ] `pnpm content:check` 对坏 frontmatter 非零退出。
- [ ] README 含：本地开发、环境变量、部署、口令 hash 生成说明。

---

## v2 Backlog（不在 MVP 范围）

- FR-v2-1 站内搜索（登录后含 private）
- FR-v2-2 RSS（仅 `public`）
- FR-v2-3 Mermaid / KaTeX
- FR-v2-4 独立 HTML 笔记支持
- FR-v2-5 双仓库（笔记库 submodule）

---

## Resolved Decisions

| ID | 决策 | 结论 |
|----|------|------|
| **OQ-1** | 仓库名与 EdgeOne 项目名 | **`ly-space`**（与当前 Git 仓库一致）；`*.edgeone.app` 子域在控制台创建项目时优先使用 `ly-space` 或等价命名 |

## Open Questions

| ID | 问题 | 默认 |
|----|------|------|
| OQ-2 | Git 托管 Gitee vs GitHub | 实现时由作者选定 |
| OQ-3 | `iron-session` vs 自签 JWT Cookie | 见 [PLAN.md](./PLAN.md)：**iron-session** |
| OQ-4 | 是否在首页展示「最近更新」含登录后才可见的篇数提示 | 否（避免信息泄漏） |

---

## 闸门签核

| 阶段 | 状态 | 审阅人 | 日期 |
|------|------|--------|------|
| SPECIFY | ✅ 已通过 | 作者 | 2026-05-28 |
| PLAN | ✅ 已通过 | 作者 | 2026-05-28 |
| TASKS | ✅ 已通过 | 作者 | 2026-05-28 |
| IMPLEMENT | 🔄 进行中 | | |

**审阅通过后**：将 SPECIFY 标为 ✅，再执行 `PLAN.md` 审阅 → `TASKS.md` 审阅 → 开发。
