# Tangly 主题验收脚本索引

本目录存放仅服务于 `themes/tangly/` 的单测与视觉巡检脚本（放在 `__tests__/themes/tangly/` 而非 `themes/tangly/` 下，避免被 `themes/theme.js` 的动态 webpack context 误打包）。

| 文件 | 用途 | 入口命令 |
| --- | --- | --- |
| `homepagePerf.test.js` | 性能红线、配色预设、硬编码旧色值防泄露与交互单测 | `node ./node_modules/jest/bin/jest.js __tests__/themes/tangly/homepagePerf.test.js --runInBand` |
| `visual-audit.mjs` | 全页视觉一致性、几何咬合与 `s1` 防提前退场 3 帧巡检 | `ego-browser nodejs -e "await import('file:///E:/Workspace/wt-tangly1024-home-perf/__tests__/themes/tangly/visual-audit.mjs')"` |
