# Scripts 公共运维与工具索引

编写或扩展任何自动化、运维与发布脚本时，请保持单一入口与 `plan / apply / verify / rollback` 四阶段防呆，禁止使用带日期的一次性脚本。

## Tangly Copilot 全自动部署、知识库同步与验收 (`scripts/copilot/manage.mjs`)

- **唯一主入口**：`scripts/copilot/manage.mjs`（支持 `plan | init | sync | deploy | status | verify | rollback`）
- **npm/yarn 快捷命令**：
  - `yarn copilot:manage plan`：只读预检环境凭证与 Notion 配置差异（无副作用）
  - `yarn copilot:init`：注入 Notion `CONFIG-TABLE` (`COPILOT_*` 开关)，禁用旧版 AI 挂件项，并幂等创建私有 CRM 线索表与运行日报表
  - `yarn copilot:sync`：执行双站四源（博客 / 主站 / NotionNext 文档 / 私有草稿物理隔离）增量切片与向量索引同步，输出 `public/copilot-index.json` 与 `results/copilot/private-index.json`
  - `yarn copilot:verify`（完整参数：`node scripts/copilot/manage.mjs verify --target=local|live|inprocess [--port=3099|--url=https://blog.tangly1024.com] --authorized=yes [--ui] [--screenshots]`）：运行全部 5 项端到端验收断言（含 SSE `no-transform` 防缓冲头、真实 `firstDeltaMs` TTFT 与 `deltaChunkCount >= 2` 分片校核）、可选无头 Chromium UI 检验（含 `next/dynamic` 懒加载水合等待、390px 移动端顶栏零重叠与标题零截断碰撞盒、右下角悬浮入口与目录按钮零重叠及可选落盘 `results/copilot/screenshots/*.png`）并自动归档 `[E2E-TEST]` 测试数据，输出 `results/copilot/verify-<target>-latest.json`
  - `node scripts/copilot/manage.mjs deploy --authorized=yes [--account-id=...] [--kv-namespace-id=...] [--project=...]`：上传公/私向量索引到远端 Cloudflare KV、自动注入 Pages Secrets（优先读取当前未过期的 `~/.wrangler/config/default.toml` OAuth 凭据并在过期时自动调用 `wrangler whoami` 续期，或使用 `CLOUDFLARE_API_TOKEN`），并通过 Cloudflare API 自动绑定 `COPILOT_KV`（Production + Preview）及补充 `NEXT_PUBLIC_COPILOT_ENABLE` / `NODE_VERSION` / `YARN_VERSION` 后读回校验（保留既有环境配置）
  - `node scripts/copilot/manage.mjs status [--project=notionnext-org-blog] [--account-id=...] [--deployment-id=...] [--logs]`：只读查询 Cloudflare Pages 部署阶段、`stages` 明细与可选远端 Functions 编译/构建日志尾部摘要
  - `node scripts/copilot/manage.mjs rollback --authorized=yes`：回滚 Notion `CONFIG-TABLE` 变更
- **配套单元测试**：`node --test scripts/copilot/manage.test.mjs`
- **失败日志与安全约束**：失败日志脱敏落盘至 `results/copilot/last-error.log`，控制台仅打印静态排障指引
- **本地机密文件**：`.env.copilot.local`（已加入 `.gitignore`，切勿提交）

## Algolia 索引审计、备份与清理 (`scripts/algolia/prune-index.mjs`)

- **唯一主入口**：`scripts/algolia/prune-index.mjs`（支持 `plan | apply | verify | rollback` 四阶段防呆）
- **常用命令**：
  - `node scripts/algolia/prune-index.mjs plan --site-url=<站点URL>`：自动从 `/archive` 与 `/sitemap.xml`（兼容 `SUB_PATH`）对账有效文章与线上索引，报告落盘到 `results/algolia/plan-*.json`（支持 `--dry-run`）
  - `node scripts/algolia/prune-index.mjs apply --site-url=<站点URL> --plan=<plan.json> --authorized="<原因>"`：需配置环境变量 `ALGOLIA_ADMIN_APP_KEY`；删除前强制导出快照到 `results/algolia/backup-*.json`（高删除比例需显式 `--allow-high-ratio`，超过 24 小时旧计划需重新生成或显式 `--allow-stale-plan`）
  - `node scripts/algolia/prune-index.mjs verify --apply=<apply.json>`：读回线上索引校验零残留（存在残留时退出码 `2`）
  - `node scripts/algolia/prune-index.mjs rollback --backup=<backup.json> --authorized="<原因>"`：基于快照恢复记录
- **配套单元测试**：`node --test scripts/algolia/prune-index.test.mjs`

## Tangly 双翼商业化矩阵（`blog` + `seo` + `starter` + Lemon Squeezy）(`scripts/matrix/manage.mjs`)

- **唯一主入口**：`scripts/matrix/manage.mjs`（`yarn matrix:manage`，支持 `plan | metrics | backup | rebuild-seo | clean-starter | package-product01 | setup-webhook | deploy | deploy-status | cancel-queued | verify | verify-local-ui | rollback`）
- **导出隔离后处理钩子**：`scripts/matrix/prepare-site-export.mjs`（挂载于 `yarn export` 末尾，**严格 opt-in**：仅在显式配置 `NEXT_PUBLIC_SITE_MODE=home|blog|seo|starter|docs` 或 `EXPORT_SECURITY_HEADERS` / `EXPORT_CUSTOM_REDIRECTS` / `EXPORT_ADS_TXT` 时执行，开源默认 `yarn export` 直接跳过零污染；启用 `mode` 后生成隔离的 `out/robots.txt`、`out/llms.txt`（`home` 独立主站说明；`starter` 同步 6 款商业 SKU、`/diagnosis` 与 `/ai-tools` 301 重定向及尾斜杠合规页 sitemap），可选通过 `EXPORT_ADS_TXT` 注入 `out/ads.txt`；配套单测：`node --test scripts/matrix/prepare-site-export.test.mjs`）
- **快捷包装入口**：
  - `node scripts/rebuild-seo-notion.js --authorized=yes`：幂等创建/复用 `Tangly SEO & GEO Lab · 12 讲实战手册` Notion 库、锁定 `Config` 表并写入 12 讲完整正文，回写 `SEO_NOTION_DB_ID` 至 `.env.copilot.local`
  - `node scripts/clean-starter-notion.js --authorized=yes`：清理旧 `Starter` / `LP-xxx` 残留并统一 `www` (`apps/home`) 与 `starter` 描述口径为 `Tangly Launchpad · 一人公司商业工场`
  - `node scripts/setup-lemonsqueezy-webhook.js --authorized=yes`：自动生成 64 位 `LEMONSQUEEZY_WEBHOOK_SECRET` 并在提供 `LEMONSQUEEZY_API_KEY` + `LEMONSQUEEZY_STORE_ID` 时自动通过 REST API 注册生产 Webhook
- **核心交付与防呆流程**：
  - `node scripts/matrix/manage.mjs package-product01 --authorized=yes [--sku=tangly-os-pro|tangly-os-pro-allin|both] [--tangly-sites-dir=<path>] [--upload-kv=yes]`：构建 Creem 脱敏源码包 `dist-products/tangly-os-pro-v1.1.zip`（$59）与 `tangly-os-pro-allin-v1.1.zip`（$149 全栈全家桶，含 `apps/starter`、`apps/home`、`apps/seo` 源码与 `scripts/` SOP 脚本），执行全量 Creem/Notion/Gemini 秘钥正则扫描，可选直接推送原生二进制 `kv-bin` 至 `billing:asset:product01-zip-bin` / `product01-allin-zip-bin` 支持 `/api/billing/download?format=zip` 鉴权直下
  - `node scripts/matrix/manage.mjs deploy --authorized=yes [--reuse-starter-out] [--trigger-deploy=false] [--skip-cf-config] [--trigger-projects=blog,seo,starter] [--allow-unsynced-deploy=yes]`：配置三站 CF Pages 环境变量、Secrets 与共享 `COPILOT_KV`，并将预构建的 Starter + 纯 Web Standard `functions/`（自动剔除 VitePress 专用 `docs-chat.ts`）+ `lib/` 同步至 `tangly-sites` 工作树；**内置 Git 同步防呆 & 304 幂等**：默认触发 CF Pages 构建前校验本地工作树干净且 `HEAD` 与 `origin/main` 同步（仅同步 KV/预构建时可传 `--trigger-deploy=false`，仅补触发构建时可传 `--skip-cf-config` 与 `--trigger-projects=seo`；遇到 Cloudflare `HTTP 304`（当前 commit 已有最新或进行中部署）自动跳过不中断后续项目，紧急旁路需显式传 `--allow-unsynced-deploy=yes`）
  - `node scripts/matrix/manage.mjs deploy-status [--projects=blog,seo,starter] [--expect-seo-sha=<sha>] [--expect-starter-sha=<sha>] [--logs]`：非阻塞瞬时只读查询 Cloudflare Pages 最新生产部署阶段、基于 `canonical_deployment` 优先匹配已上线版本及预期 Commit SHA 与可选脱敏日志，证据落盘 `results/matrix/deploy-status-latest.json`（退出码：`0=全部就绪`、`2=构建中/SHA未同步`、`1=存在失败`）
  - `node scripts/matrix/manage.mjs metrics [--kv-id=<id>]`：只读汇总 Cloudflare KV 中 `copilot:metrics:*`、`billing:order:*`（按 `orderId` 去重并自动剔除 `testMode` / `e2e-*` / `[E2E-TEST-ORDER]` 测试单）、`billing:revenue:*`、`seo:snapshot:*` 与 `launchpad:mvp:*` 真实漏斗与 API 花费，证据落盘 `results/matrix/metrics-latest.json`
  - `node scripts/matrix/manage.mjs cancel-queued (--dry-run | --authorized=yes) [--keep-projects=notionnext-seo-lesson,tangly-sites-starter]`：只读扫描或受保护清理同账户内非保留项目的排队构建（`queued/active`）与活跃预览构建，绝不删除保留项目、已结束或正在构建中的生产部署，证据落盘 `results/matrix/cancel-queued-latest.json`
  - `node scripts/matrix/manage.mjs verify --target=live --authorized=yes [--screenshots]`：验证 6 项线上端到端断言（Starter 清零、5+ 条旧中文 URL 301、SSRF 拦截与 `<5s` 体检、MVP 沙盒 L0 `X-Cache: HIT`、Webhook 401/200 HMAC 验真+CRM 入账自动归档、`/orders/lookup` 找回与三站 `TanglyMatrixBar` + `?theme=` 封堵），并在 `--screenshots` 模式下采集桌面 `1280×820` 与移动端 `390×844` 截图至 `results/matrix/screenshots/`，含移动端顶栏 28px 单行防折行与页面密度门禁校验
  - `node scripts/matrix/manage.mjs verify-local-ui --seo-dir=.tmp-out-seo --starter-dir=.tmp-out-starter --authorized=yes`：本地静态产物挂载预览服务器并运行无头 Chromium 桌面/移动截图（输出至 `results/matrix/screenshots/local-preview/`）与视觉密度防呆检查（CDP 通过静态纯函数 + `Runtime.callFunctionOn` 传参，零字符串拼代码），证据落盘 `results/matrix/verify-local-ui-latest.json`
- **配套单元测试**：`node --test scripts/matrix/manage.test.mjs`（校验 Git 防呆拦截、`deploy-status` 状态判定与 CLI 参数解析）与 `node ./node_modules/jest/bin/jest.js __tests__/matrix/`（覆盖 `ssrf-audit-billing.test.js` 与 `ui-density.test.js` 静态密度门禁）

## 页面数据载荷与 SSR 真直出防回归门禁 (`scripts/check-page-data-budget.js`)

- **唯一主入口**：`node scripts/check-page-data-budget.js`（npm/yarn 快捷命令：`yarn perf:page-data`）
- **常用参数**：
  - `--dir=<path>`：指定扫描的 page-data JSON 目录（默认 `.next/server/pages`），生成 `.perf/page-data-budget.json` 并输出最大页面顶层字段字节分布（仅跑 `--check-registry`/`--check-ssr` 时不覆写旧报告，如需同时出报告加 `--budget`）
  - `--fail`（或 `PERF_PAGE_DATA_FAIL=true`）：任一页面超过 `PERF_PAGE_DATA_WARN_KB`（默认 `128`）时以退出码 `1` 拦截
  - `--check-registry`：校验 `themes/` 目录与 `themes/themeRegistry.js` 全部 4 组静态注册表 1:1 对齐，且拦截动态模板 `import(\`@/themes/` 与 `themes/theme.js` 运行期 `next/dynamic()`
  - `--check-ssr [--html-dir=<path>] [--expect-theme=<name>] [--require-home-h1]`：校验构建产物 HTML（兼容根 `/` 与 `i18n` 默认语言首页如 `/zh-CN`、`/en`）不含 `data-loading-theme=` 骨架屏、首页含 `<h1`/`<h2`（传 `--require-home-h1` 时强制要求 `<h1>`）、正文非空、`__NEXT_DATA__.dynamicIds` 非空；传 `--expect-theme` 时仅匹配 `themeRegistry.js -> @/themes/<name>` 防止共享组件（如 `GoogleAdsense`）误报，断言仅含预期激活主题
- **退出码**：`0=全部通过`，`1=存在超预算/注册表漂移/SSR 假直出或缺少构建产物`
- **配套单元测试**：`__tests__/themes/themeRegistry.test.js`、`__tests__/lib/db/pagePropsPruner.test.js`
