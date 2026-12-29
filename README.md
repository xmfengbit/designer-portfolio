# 设计师个人作品集

一个可直接对外分享的设计师作品集网站，采用：

- Astro 静态网站
- Pages CMS 中文可视化后台
- GitHub 仓库保存内容与媒体
- GitHub Pages 自动部署并生成公开链接

不需要购买服务器，不需要配置 API Key，也不含数据库、自建登录、电商或 AI 功能。

- 公开作品集：`https://xmfengbit.github.io/designer-portfolio/`
- GitHub 仓库：`https://github.com/xmfengbit/designer-portfolio`

## 目录

- `web/`：公开网站
- `content/`：Pages CMS 管理的网站设置、首页版块与作品
- `web/public/media/`：Pages CMS 上传的图片、GIF 和短视频
- `.pages.yml`：Pages CMS 中文内容模型
- `fixtures/`：明确标记的演示数据，只用于自动测试
- `.github/workflows/deploy.yml`：GitHub Pages 自动部署
- `docs/`：编辑、部署和验收说明

## 本地命令

项目使用 Node `22.23.4`。Windows 默认 Node 与项目不一致时，请切换 Node 22 后执行。

| 命令 | 作用 |
| --- | --- |
| `npm install` | 安装依赖 |
| `npm run dev` | 读取 `content/` 与 `web/public/media/` 启动网站 |
| `npm run dev -- --fixture` | 用明确标记的演示数据启动 |
| `npm run lint` | ESLint 检查 |
| `npm run typecheck` | Astro / TypeScript 检查 |
| `npm run test` | 单元测试 |
| `npm run build:fixture` | 构建演示版本 |
| `npm run build:prod` | 从 `content/` 构建正式版本 |
| `npm run test:e2e` | 构建演示版并运行手机、电脑和加载失败测试 |
| `npm run secrets:check` | 扫描源码与构建产物中的疑似凭据 |

## 内容维护

负责人打开 `https://app.pagescms.org`，使用 GitHub 登录并选择本仓库后，可以编辑：

- 网站设置
- 首页版块及上下顺序
- 新增、修改、下线作品
- 上传图片、GIF、MP4/WebM
- 调整媒体顺序和作品排序数字

每次保存会提交到 GitHub，并自动触发网站重新构建。

## 媒体建议

- 普通图片优先使用 JPG、PNG 或 WebP
- GIF 用于小尺寸循环动效
- 短视频优先使用 MP4（H.264）
- 单个视频建议控制在 20 MB 内
- 不把身份证号、住址等隐私信息放进公开素材

## 安全边界

- 仓库不放任何 API Key、OAuth Secret、写权限 Token 或部署 Token。
- Pages CMS 通过 GitHub OAuth 登录，只有仓库协作者可以修改内容。
- 网站是公开静态站点，内容通过 GitHub Pages 发布。
- 演示 fixture 带固定「演示内容」标识，正式构建只读取 `content/`。
