# 可复用脚本索引

编写或扩展任何自动化、运维与发布脚本时，请保持单一入口与 `plan / apply / verify / rollback` 四阶段防呆，禁止使用带日期的一次性脚本。

| 操作 | 入口 | 使用与维护说明 |
| --- | --- | --- |
| 审计、备份与清理 Algolia 下架/失效索引 | `algolia/prune-index.mjs` | `node scripts/algolia/prune-index.mjs <plan\|apply\|verify\|rollback> --site-url=<站点URL>`；`plan` 自动从 `/archive` 与 `/sitemap.xml` 对账有效文章与线上索引；`apply` 需传 `--plan=...`、`--authorized="<原因>"` 与 `ALGOLIA_ADMIN_APP_KEY`，删除前强制导出快照到 `results/algolia/backup-*.json`（高删除比例需显式 `--allow-high-ratio`，超过 24 小时旧计划需重新生成或显式 `--allow-stale-plan`）；`verify` 读回线上索引校验零残留（不匹配退出码 `2`）；配套单测：`node --test scripts/algolia/prune-index.test.mjs` |
