# ly-space

个人知识库：半公开 Markdown 博客，部署于腾讯云 EdgeOne Pages。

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

生成站点口令 hash（**推荐**，会自动输出带 `\\$` 转义的 `.env.local` 行）：

```bash
pnpm auth:hash 'your-long-passphrase'
```

或手动生成（需自行转义 `$`）：

```bash
node -e "import('bcryptjs').then(b=>b.default.hash('your-long-passphrase',12).then(console.log))"
```

生成 `SESSION_SECRET`（示例）：

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

写入 `.env.local`：

```env
# bcrypt hash：每个 $ 必须写成 \$，否则 Next.js 会把 hash 截断导致登录 401
SITE_PASSWORD_HASH=\$2b\$12\$xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SESSION_SECRET=<至少 32 字符随机串>
```

**注意：**

1. `SITE_PASSWORD_HASH` 写入的是**完整 hash**（60 字符，`$2b$12$` 开头），不是明文口令。
2. hash 中的 `$` 在 `.env` 里会触发变量展开；**每个 `$` 都要写成 `\$`**（用 `pnpm auth:hash` 可自动生成）。
3. 不要用引号包裹 hash——单引号仍可能被展开，导致只剩后半段（如 `.eDuzFP/...`）。
4. 生成 hash 时用的口令，必须与登录页输入的**完全一致**。
5. 修改 `.env.local` 后需**重启** `pnpm dev`。

配置完成后可验证：

```bash
pnpm auth:verify 'your-long-passphrase'
# 应输出 compare: true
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

笔记放在 `content/<专栏>/` 下，例如 `content/frontend/react-hooks.md`。

```yaml
---
title: "文章标题"
date: 2025-05-28
visibility: private    # private | public | unlisted
summary: "可选摘要"
slug: optional-slug    # 可选，默认文件名
draft: false
---
```

| visibility | 说明 |
|------------|------|
| `public` | 公开，未登录可见 |
| `private` | 私密，仅登录后可访问 |
| `unlisted` | 隐藏，登录后在「全部文章」可见；未登录直链 404 |
| `draft: true` | 任何情况不发布 |

正文内可使用 HTML 实现左右布局（L-R 图）：

```html
<div class="layout-lr">
  <div>左侧内容</div>
  <div>右侧内容</div>
</div>
```

## 专栏目录与 URL

`content/` 下一级文件夹即专栏名（可用中文，如 `未分类`、`面试八股`）。

**中文专栏**须在 `lib/topic-path.ts` 的 `TOPIC_ROUTE_REGISTRY` 中登记英文 `pathId`，文章 URL 形如 `/notes/interview-bagu/my-article`，避免中文路径在 CDN/托管环境出问题。侧栏仍显示中文 `label`。

新增专栏后执行 `pnpm content:check`，未登记的中文目录会报错提示。

## 图片（本地仓库）

图片放在对应专栏的 `assets/` 子目录，与 Markdown 一起进 Git，不依赖外部图床：

```
content/AI/
├── claude.md
└── assets/
    └── overview-data-flow.png
```

文中引用（**相对路径**）：

```markdown
![数据流概览](assets/overview-data-flow.png)
```

站点会自动解析为 `/content-assets/AI/overview-data-flow.png` 并提供访问。私密专栏的图片同样受登录保护。

**从有道笔记迁移：** 在浏览器打开原图 → 另存为 → 放入 `content/<专栏>/assets/`，文件名与 Markdown 中一致即可。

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
content/       Markdown 笔记（按专栏分目录）
lib/           内容解析、鉴权、Markdown 渲染
scripts/       content:check 等脚本
docs/specs/    产品规格（Spec / Plan / Tasks）
```

## 其他文档

- [cursor-skills-summary.md](./cursor-skills-summary.md) — Cursor Skills 汇总
- [graphify.md](./graphify.md)
