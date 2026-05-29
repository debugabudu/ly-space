# Learning Notes Blog — Spec 包

按 [spec-driven-development](../../../.cursor/rules/spec-driven-development.md) 四阶段闸门组织。

## 文档

| 文件 | 阶段 | 说明 |
|------|------|------|
| [SPEC.md](./SPEC.md) | **SPECIFY** | 目标、功能、契约、技术栈、验收标准 |
| [PLAN.md](./PLAN.md) | **PLAN** | 架构、组件、实现顺序、风险 |
| [TASKS.md](./TASKS.md) | **TASKS** | 25 项可执行任务（含 Acceptance / Verify） |

## 审阅流程

1. 阅读 **SPEC.md** → 重点核对 **ASSUMPTIONS** 与 **Open Questions**
2. ~~SPECIFY~~ ✅ → ~~PLAN~~ ✅ → ~~TASKS~~ ✅ → **IMPLEMENT**（23/25）
4. 从 **T0-1** 开始 IMPLEMENT（勿跳过闸门）

## 决策摘要（来自 interview-me）

- 半公开 · PC 写 MD · Git push · 服务端鉴权
- **仓库：`ly-space`**（Monorepo，不另建库）
- EdgeOne Pages（大陆可访问）· Next.js App Router
- `content/<topic>/` · 标准 frontmatter
- 站点长口令 · Session 90 天 · 舒适包 MVP · 无评论
