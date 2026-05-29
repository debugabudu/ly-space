# ly-space

个人学习笔记站：半公开 Markdown 博客，部署于腾讯云 EdgeOne Pages。

完整规格见 [docs/specs/learning-notes-blog/](docs/specs/learning-notes-blog/)。

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

生成站点口令 hash（将 `your-long-passphrase` 换成你的长口令）：

```bash
node -e "import('bcryptjs').then(b=>b.default.hash('your-long-passphrase',12).then(console.log))"
```

生成 `SESSION_SECRET`（示例）：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

写入 `.env.local`：

```env
SITE_PASSWORD_HASH=<上一步输出的 bcrypt hash>
SESSION_SECRET=<至少 32 字符随机串>
```

### 3. 本地开发

```bash
pnpm dev
```

打开 http://localhost:3000

### 4. 校验与测试

```bash
pnpm content:check
pnpm test
pnpm build
```

## 写笔记

笔记放在 `content/<主题>/` 下，例如 `content/frontend/react-hooks.md`。

```yaml
---
title: "文章标题"
date: 2025-05-28
visibility: private    # private | public | unlisted
tags: [react]
summary: "可选摘要"
slug: optional-slug    # 可选，默认文件名
draft: false
---
```

| visibility | 说明 |
|------------|------|
| `public` | 公开列表与直链均可访问 |
| `private` | 仅登录后可访问 |
| `unlisted` | 登录后在图书馆可见；未登录直链 404 |
| `draft: true` | 任何情况不发布 |

## 部署（EdgeOne Pages）

1. 将本仓库推送到 Gitee 或 GitHub
2. 登录 [EdgeOne Pages 控制台](https://pages.edgeone.ai/zh)
3. 新建项目 **ly-space**，连接 Git 仓库
4. 构建命令：`pnpm install && pnpm build`；输出：Next.js 默认
5. 在环境变量中配置 `SITE_PASSWORD_HASH`、`SESSION_SECRET`
6. 部署完成后使用 `*.edgeone.app` 访问；绑定自有域名需 ICP 备案

## 项目结构

```
app/           Next.js 页面与 API
components/    UI 组件
content/       Markdown 笔记（按主题分目录）
lib/           内容解析、鉴权、Markdown 渲染
scripts/       content:check 等脚本
docs/specs/    产品规格（Spec / Plan / Tasks）
```

## 其他文档

- [cursor-skills-summary.md](./cursor-skills-summary.md) — Cursor Skills 汇总
- [graphify.md](./graphify.md)
