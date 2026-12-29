# 验收记录

## 技术路线

- 公开前端：Astro 静态网站
- 内容后台：Pages CMS
- 内容与媒体：GitHub 仓库
- 部署：GitHub Actions + GitHub Pages
- 运行环境：Node 22
- 无需服务器、数据库、API Key 或写权限 Token

## 本地检查

实际执行：

| 命令 | 结果 |
| --- | --- |
| `npm run lint` | 通过 |
| `npm run typecheck` | Astro 20 个文件，0 errors / 0 warnings |
| `npm run test` | 2 个文件，18 个用例通过 |
| `npm run build:prod` | 通过，从 `content/` 构建 4 个页面 |
| `npm run test:e2e` | Playwright 48 项：44 passed、4 skipped |
| `npm run secrets:check` | 通过，无真实凭据 |

4 个 skipped 是按视口条件主动跳过，属于预期结果。

## 已覆盖功能

- 手机宽度 360、390 与电脑宽度 768、1024、1440
- 首页、作品列表、作品详情、关于联系和 404
- PNG/JPG/WebP、GIF 与 MP4/WebM 数据模型
- GIF 原路径展示，不转静态图
- 视频静音、playsinline、播放暂停控制
- GIF 或 MP4 单独失败时只回退自身容器
- 初始化前已发生的图片加载失败
- 键盘画廊、焦点管理和 reduced-motion
- 危险外链过滤
- 作品排序、未发布过滤、空内容回退
- Pages CMS 配置与正式内容目录

## 正式内容策略

- `content/` 保存正式设计师内容。
- `web/public/media/` 保存正式图片、GIF 和短视频。
- `fixtures/` 只用于自动测试，正式构建不会读取或复制演示素材。
- 初始正式内容只显示“作品整理中”，不把演示作品冒充真实案例。

## 上线后验收

- 公开仓库：`https://github.com/xmfengbit/designer-portfolio`
- 公开网站：`https://xmfengbit.github.io/designer-portfolio/`
- GitHub Pages：已开启，工作流 `Deploy portfolio to GitHub Pages`
- 第一次部署：GitHub Actions run `52534354478`，构建和部署均成功
- 首页、作品页、关于页、favicon 返回 HTTP 200
- 不存在的页面返回 HTTP 404
- 公开首页不含「演示内容」
- 实际 Chromium 在 390×844 与 1440×900 访问生产站点：
  - 无页面级横向滚动
  - 无控制台错误
  - 站内链接与资源使用 `/designer-portfolio/` 子路径
- 正式内容修改后的自动重新部署将在首次通过 Pages CMS 保存内容后再次验收。
