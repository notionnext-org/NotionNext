# 部署指南索引

把 NotionNext 博客放到网上，核心其实只有一件事：选一个适合你更新频率和访问量的托管平台。刚起步想省心，可以直接用 Vercel；如果流量变大想省额度，或者希望国内访问更稳，再考虑静态导出、Cloudflare Pages、EdgeOne 或自建服务器。

> 仓库根目录 [DEPLOYMENT.md](https://github.com/notionnext-org/NotionNext/blob/main/DEPLOYMENT.md) 含更完整的平台说明与排错。

## 推荐流程

1. [Vercel 部署](../deploy-vercel.md)（入门首选，支持自动更新）
2. [绑定域名](./vercel-domain.md)（解决默认域名在国内无法访问的问题）
3. 流量增大时：[静态导出](./vercel-static.md) · [Netlify](./netlify.md) · [Cloudflare Pages](./cloudflare-pages.md)

## 全部部署文档

不同平台在更新方式、免费额度与国内访问体验上各有侧重，你可以按自己的场景对照挑选：

| 文档 | 场景 |
| --- | --- |
| [deploy-vercel.md](../deploy-vercel.md) | Vercel 默认 SSR/ISR |
| [vercel-domain.md](./vercel-domain.md) | 自定义域名 + Cloudflare |
| [vercel-accelerate.md](./vercel-accelerate.md) | 国内访问加速 |
| [vercel-static.md](./vercel-static.md) | `yarn export` 降额度 |
| [vercel-redeploy.md](./vercel-redeploy.md) | 重新部署 |
| [netlify.md](./netlify.md) | Netlify（4.0.9+） |
| [cloudflare-pages.md](./cloudflare-pages.md) | Cloudflare 静态 |
| [notion-image-proxy.md](./notion-image-proxy.md) | Cloudflare Worker 图片反代、浏览器长期缓存与 304 验证 |
| [edgeone-pages.md](./edgeone-pages.md) | **腾讯云 EdgeOne**（Node 版本、ENOSPC、Next SSG 预设） |
| [build-tuning.md](./build-tuning.md) | **构建超时 / Notion 预热与限流**（环境变量） |
| [vps.md](./vps.md) | VPS / Docker（Node 22+） |

> 上表中的「SSR/ISR」指服务器按需生成页面并定期刷新，适合文章经常改动的情况；「静态导出」则是打包时一次性生成全部网页文件，省额度但改完文章需要重新部署。

## 常见踩坑与排查顺序

部署时如果卡在打包阶段，通常可以从以下三步依次排查：

1. **检查构建是否超时**：若在 Cloudflare、Netlify 等平台遇到 `timeout of 300 seconds` 或页面预热（prefetch）极慢，多半是构建时一次性拉取 Notion 页面耗时过长，请参阅 **[构建性能调优](./build-tuning.md)**（`BUILD_PREFETCH_ENABLED`、`STATIC_PAGE_GENERATION_TIMEOUT` 等）。
2. **核对 Node.js 与依赖工具版本（2026）**：
   - **Node.js 22**（见 `.nvmrc` / `.node-version`）：Node 20 已无法安装当前依赖，Cloudflare、Netlify、VPS、Docker 等构建环境都需要同步使用 Node 22。
   - **Yarn**：使用 `yarn` 安装依赖，再执行 `yarn build` / `yarn export`。
   - **必填环境变量**：`NOTION_PAGE_ID`。
3. **EdgeOne 特殊环境限制**：Node 版本、磁盘空间不足（`ENOSPC`）、框架预设 **Next SSG** 等问题见 **[edgeone-pages.md](./edgeone-pages.md)**。构建时若 `.next/cache` 不可写，项目会自动回退到系统临时目录，相关逻辑见 `lib/cache/build_session.js`。

## Docker 镜像发布说明

从 `4.10.9` 起，主仓库在发布 GHCR Docker 镜像时，会一并附上构建来源证明与依赖清单（provenance 与 SBOM attestation），方便自托管用户核查镜像是怎么打出来的、里面包含了哪些依赖。从 `ghcr.io/notionnext-org/notionnext` 拉取镜像后，可以在 GitHub Packages / Actions 记录中查看这些信息。

这不会改变本地 `Dockerfile` 的构建方式；如果你仍按 [VPS / Docker](./vps.md) 教程在服务器上自行 `docker build`，原流程保持不变。
