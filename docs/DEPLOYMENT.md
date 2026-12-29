# 部署说明

本站只需要 GitHub 一个平台。

## 1. 代码仓库

代码推送到 GitHub 仓库 `designer-portfolio`，默认分支为 `main`。

## 2. GitHub Pages

仓库中已经包含 `.github/workflows/deploy.yml`。推送到 `main` 后：

1. GitHub Actions 使用 Node 22 安装依赖。
2. 执行 `npm run build:prod`，只读取 `content/` 与 `web/public/media/`。
3. 上传 `web/dist`。
4. 部署到 GitHub Pages。

仓库设置中需要确认：

- Settings → Pages → Build and deployment → Source：GitHub Actions
- Actions 的 `pages` 与 `id-token` 权限由工作流声明

项目站点典型地址：

`https://用户名.github.io/designer-portfolio/`

## 3. Pages CMS

1. 打开 `https://app.pagescms.org`。
2. 使用 GitHub 登录。
3. 授权读取并写入作品集仓库。
4. Pages CMS 会读取仓库根目录的 `.pages.yml`。
5. 编辑者修改内容并保存后，Pages CMS 会创建 GitHub 提交。
6. GitHub Actions 自动重新构建并更新公开链接。

## 4. 邀请设计师编辑

1. 进入 GitHub 仓库 Settings → Collaborators。
2. 邀请设计师的 GitHub 账号并授予 Write 权限。
3. 设计师使用自己的 GitHub 账号登录 Pages CMS。

不建议共享负责人密码。只有仓库协作者可以发布内容。

## 5. 自定义域名

GitHub Pages 可以在 Settings → Pages → Custom domain 添加域名。添加后按 GitHub 提示配置 CNAME/A 记录并启用 HTTPS。

仓库构建通过 GitHub 自动提供 `BASE_PATH`，因此部署到项目子路径时站内链接和媒体路径仍然有效。

## 6. 备份与回滚

- 所有文字和媒体都在 GitHub，可复制仓库或下载 ZIP。
- 每次内容修改都有 Git 提交记录。
- 回滚页面内容：在 GitHub 恢复对应提交或修改文件。
- 回滚网站：在 Actions 中重新运行一次历史成功部署。
- 删除媒体前先确认没有页面引用。

## 7. 媒体容量

GitHub Pages 官方建议发布站点不超过 1 GB，带宽有每月 100 GB 的软限制。公开作品集应控制单个视频体积，避免把原始 4K 文件直接提交到仓库。
