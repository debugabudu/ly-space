# Plan: Personal Learning Notes Blog

| 元数据 | 值 |
|--------|-----|
| 状态 | **PLAN ✅** |
| 依赖 | [SPEC.md](./SPEC.md) v0.1.1（SPECIFY ✅） |

---

## 1. 架构概览

```
┌─────────────┐     git push      ┌──────────────────┐
│  Author PC  │ ────────────────► │ Gitee / GitHub   │
│  content/*.md                  └────────┬─────────┘
└─────────────┘                           │
                                          ▼ build
                                 ┌──────────────────┐
                                 │ EdgeOne Pages    │
                                 │ Next.js SSR/SSG  │
                                 └────────┬─────────┘
                                          │
                    ┌─────────────────────┼─────────────────────┐
                    ▼                     ▼                     ▼
              Middleware            lib/content            lib/auth
              (session)            (parse + filter)      (bcrypt)
                    │                     │
                    └──────────► Route Handlers / Pages
```

**核心原则：** 单一内容模块 `lib/content.ts` 负责扫描 `content/`、解析 frontmatter、按 `canView()` 过滤；页面与 API 不得重复实现可见性逻辑。

---

## 2. 组件划分

| 组件 | 职责 | 依赖 |
|------|------|------|
| `lib/content.ts` | glob 笔记、解析 MD、索引、按可见性列表/单篇查询 | `gray-matter`, `fs` |
| `lib/auth.ts` | bcrypt 校验、Session 读写 | `iron-session` 或 `jose` |
| `middleware.ts` | `/library` 等路由强制登录 | `lib/auth` |
| `app/notes/.../page.tsx` | SSR 阅读页；404 当不可见 | `lib/content`, `lib/auth` |
| `components/article-body.tsx` | MD→HTML、Shiki | `rehype` 链 |
| `components/table-of-contents.tsx` | 解析 headings | 文章 HTML 或 AST |
| `scripts/check-content.ts` | 构建前 frontmatter 校验 | `lib/content` 校验函数 |
| `app/api/auth/*` | login/logout | `lib/auth` |

---

## 3. 技术决策（锁定）

| 决策 | 选择 | 理由 |
|------|------|------|
| Session | **iron-session** | 加密 Cookie、Next.js 生态成熟、无需数据库 |
| MD 管线 | **gray-matter + unified(remark/rehype)** | 比 Contentlayer 轻，Monorepo 笔记量可控 |
| 高亮 | **rehype-shiki**（或 shiki 在 rehype 阶段） | 与 MD 管道一体 |
| 列表页缓存 | `public` 页 ISR `revalidate: 3600`；私密 `dynamic = 'force-dynamic'` | 性能与保密兼顾 |
| slug 冲突 | 同 topic 下文件名唯一；构建时 `content:check` 检测重复 | 简单可测 |

---

## 4. 实现顺序（依赖顺序）

```
Phase 0: 脚手架
    └── Next.js + TS + Tailwind + .env.example

Phase 1: 内容层（无 UI）
    └── lib/content + check-content + 单元测试 + fixture MD

Phase 2: 鉴权
    └── lib/auth + API routes + middleware + 测试

Phase 3: 垂直切片 — 阅读路径
    └── /notes/[topic]/[slug] + ArticleBody + 404 规则

Phase 4: 垂直切片 — 列表与导航
    └── /, /topics/*, /tags/*, /library

Phase 5: 舒适包 UX
    └── TOC, theme-toggle, 移动端排版

Phase 6: 部署与文档
    └── EdgeOne 联调 + README
```

**不可并行（硬依赖）：** Phase 2 依赖 Phase 0；Phase 3 依赖 Phase 1+2；Phase 4 依赖 Phase 3 的 `canView` 稳定。

**可并行（有人力时）：** Phase 5 的 TOC 与 theme-toggle 可在 Phase 4 开始后并行，但合并前需全站路由可用。

---

## 5. 风险与缓解

| 风险 | 影响 | 缓解 |
|------|------|------|
| EdgeOne Next.js 与 Middleware 运行时差异 | 构建失败或边缘报错 | 早期用官方模板创建项目；Middleware 仅做 Cookie 存在性检查，重逻辑放 Node route |
| 私密 MD 被打进 client bundle | 泄漏 | 私密阅读仅用 Server Component + 动态渲染；禁止 `import` 私密正文到 client |
| bcrypt 在 Edge 不可用 | 登录 API 失败 | `login` route 设置 `export const runtime = 'nodejs'` |
| 大陆访问 EdgeOne 变更 | 不可用 | 文档记录控制台链接；备选 Webify 写在 README |
| frontmatter 手写错误 | 构建失败 | `content:check` 在 CI/本地 prebuild 执行 |

---

## 6. 验证检查点

| 检查点 | 完成 Phase | 验证方式 |
|--------|------------|----------|
| CP-1 | 1 | `pnpm test` 覆盖 `canView`、解析 |
| CP-2 | 2 | 手动：错误/正确口令；curl Cookie |
| CP-3 | 3 | 三篇 fixture：public/private/unlisted 行为符合 SPEC 表 |
| CP-4 | 4 | 首页不泄漏 private 标题 |
| CP-5 | 6 | EdgeOne 生产 URL 走一遍 SC-1～SC-4 |

---

## 7. 示例内容（Fixture）

实现时在 `content/_fixtures/` 或 `content/demo/` 放置：

- `demo/public-sample.md` — `visibility: public`
- `demo/private-sample.md` — `visibility: private`
- `demo/unlisted-sample.md` — `visibility: unlisted`
- `demo/draft-sample.md` — `draft: true`

用于测试与 EdgeOne 首次部署验收。

---

## 闸门签核

| 阶段 | 状态 |
|------|------|
| PLAN | ✅ 已通过（2026-05-28） |
