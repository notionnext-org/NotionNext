# Scripts 公共运维与工具索引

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
