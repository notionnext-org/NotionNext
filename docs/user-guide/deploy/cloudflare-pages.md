# CloudFlarePage静态部署
> 迁移自：[CloudFlarePage静态部署](https://docs.tangly1024.com/article/notion-next-cloud-flare)
> 发布日期：2023-3-13
> 最后编辑：2026-5-10
> 原栏目：🚀 安装部署
> 标签：NotionNext、部署方案、CloudFlare
> 摘要：cloudflare支持纯静态导出的notionnext，兼容性不那么好，但不失为一种选择。

## 前言

如果你的博客平时访问量比较大，但文章更新不算太频繁，Cloudflare Pages 是个很划算的选择——我自己目前就在用这套方案。它的核心思路是「静态导出」，也就是在打包时把所有文章提前生成纯网页文件，这样不用依赖后台实时算，免费额度高、全球访问也很快。

本教程参考了 haixin 的文章[《NotionNext建站-cloudflare版》](https://www.haixin.io/article/notion-next-on-cf)，并在此基础上做了优化。可以先看看实际部署出来的效果：[Notion Blog | 一个NotionNext搭建的博客](https://cloudflare.tangly1024.com/)。

开始前，有两点使用边界需要先了解清楚：

::: info 静态导出的两个限制
- **不支持实时更新文章**：因为网页是打包时提前生成好的，每次在 Notion 里改完内容，都需要手动触发一次重新部署才能看到最新文章。如果你希望改完 Notion 就自动刷新，更推荐使用 Vercel、Netlify、Zeabur 或 VPS 方案。
- **不支持内置搜索**：所有使用静态导出的方案，默认都无法使用 NotionNext 自带的搜索功能，需要另外接入 Algolia 才能实现全文搜索，具体配置可参考：[Algolia搜索引擎 | NotionNext帮助手册](/user-guide/config/algolia)。
:::


## ⚠️ Cloudflare Pages 构建镜像 V1 弃用通知

Cloudflare 用来打包代码的服务器环境叫「构建镜像（Build image）」，目前提供 V1、V2、V3 三个版本。其中旧版的 **V1 构建镜像将于 2026 年 9 月 15 日弃用**。

::: tip 建议提前手动切换到 V3
如果你还在用 V1 构建镜像，项目会在 2026 年 9 月 15 日被平台自动迁到 V3。与其到时候被动切换遇到构建报错，不如现在按本教程手动升级并验证一次。

**V3 构建镜像的核心变化：**
- Node.js 默认版本从 12.18.0 升级到 **22.16.0**
- Yarn 默认版本从 1.22.4 升级到 **4.9.1**（Berry）
- npm 默认版本从 6.14.4 升级到 **10.9.2**
- Ubuntu 从 18.04 升级到 **22.04.2**

由于 V3 默认使用 Yarn 4.x（Berry），不再兼容本项目使用的 Yarn 1.x 格式 `yarn.lock` 文件，所以切换到 V3 时要记得配置 `YARN_VERSION=1.22.22` 环境变量来保持兼容。具体步骤见下方 [V3 构建镜像迁移指南](#v3-构建镜像迁移指南)。
:::

## 开始

先打开 [Cloudflare Pages](https://pages.cloudflare.com/) 控制台，准备关联你的代码仓库。

### 创建项目

![Untitled](/legacy/eae0c1921ef7ccc0.png)

::: tip 选对入口：用 Pages 而不是 Workers
2026 年新版的 Cloudflare 界面默认会引导你部署 Workers，但 NotionNext 目前的代码还不支持 Workers 动态运行。创建项目时记得看页面底部，选择 **Pages** 静态部署入口：
![部署页面底部有个小小的Pages](/legacy/2e139d8baa050794.png)
:::

接着按顺序完成仓库关联：

1. 直接连接 Git 账号：
![Untitled](/legacy/1a26aefb66d30bef.png)

2. 选择并导入你的 NotionNext 项目：
![Untitled](/legacy/6e07dfea953ed984.png)

3. 选择部署分支：老版本选择 `deploy/cloudflare-support`；4.0.9 及之后的版本直接使用 `main` 分支即可，不用切换分支。
![Untitled](/legacy/20413b7d85154964.png)

### 配置参数

来到页面下方的构建设置，告诉 Cloudflare 用什么命令打包、把生成的文件放在哪里：

- 构建命令（Build command）填：
```Bash
yarn export
```
- 输出根目录（Output directory）填：`out`
![Untitled](/legacy/010491fba650a2e6.png)


### 构建镜像版本选择

为了适配 Node 22 并避开旧环境弃用，建议直接把构建镜像设为 V3。

在项目 Dashboard 中依次打开：**Settings** > **Build** > **Build image version** > 为 **Production** 和 **Preview** 环境都选择 **v3**。

### 环境变量

在项目 **Settings** > **Environment variables** 中添加以下变量，确保同时应用到 Production 和 Preview 环境：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `NODE_VERSION` | `22` | Node.js 版本（项目使用 22） |
| `YARN_VERSION` | `1.22.22` | **必需**：V3 默认 Yarn 4.x，必须指定 Yarn 1.x |
| `BUILD_MODE` | `true` | 启用构建模式 |
| `EXPORT` | `true` | 启用静态导出 |

::: tip 为什么 `YARN_VERSION` 是最关键的变量
V3 默认带的是 Yarn 4.9.1（Berry），它无法直接读取本项目 Yarn 1.x 格式的 `yarn.lock`。把 `YARN_VERSION` 固定为 `1.22.22`，就能让环境切回兼容版本。
:::

V3 也支持通过项目里的 `.nvmrc` 和 `.node-version` 文件自动识别 Node.js 版本，本项目已经内置了这两个文件，配合上面的环境变量相当于双保险。

配置好后效果如下：

![image.png](/legacy/ff8e259828f3e6cf.png)

最后点击保存并部署即可。


### 完成部署

等构建跑完，页面中心就会显示 Cloudflare 分配给你的访问域名：

![Untitled](/legacy/2283354350ed2532.png)


## V3 构建镜像迁移指南

如果你之前已经用 V1 或 V2 部署过 NotionNext，可以对照下面的版本差异和清单完成迁移。

### 构建镜像版本对比

| 组件 | V1（旧版，即将弃用） | V2 | V3（推荐） |
|------|---------------------|-----|-----------|
| Node.js | 12.18.0 | 18.20.8 | **22.16.0** |
| Yarn | 1.22.4 | 4.1.1 | **4.9.1** |
| npm | 6.14.4 | 9.6.6 | **10.9.2** |
| Ubuntu | 18.04 | 22.04.2 | **22.04.2** |
| 弃用日期 | **2026-09-15** | 2027-02-23 | N/A（最新） |

### V3 迁移步骤

1. 进入 [Cloudflare Dashboard](https://dash.cloudflare.com/) > **Workers & Pages** > 选择你的 Pages 项目
2. 前往 **Settings** > **Build** > **Build image version**
3. 为 **Production** 和 **Preview** 环境都选择 **v3**
4. 在 **Settings** > **Environment variables** 中添加 `YARN_VERSION` = `1.22.22`
5. 确保 `NODE_VERSION` 设置为 `22`（或依赖 `.nvmrc` / `.node-version` 文件自动检测）
6. 保存设置，触发一次新的部署验证构建成功

### V3 重要限制

V3 构建镜像与 V1/V2 在识别规则上有几处差异，配置时留意一下：

- **不读取 `package.json` 的 `engines` 字段**：Node.js 和包管理器版本不会从 `engines` 中检测
- **不检测 `yarn.lock` 文件版本**：不会根据 lockfile 格式自动选择 Yarn 版本
- **不检测 `pnpm-lock.yaml` 文件版本**：需要手动设置 `PNPM_VERSION`
- **不支持 Node.js 版本代号**：如 `hydrogen`、`lts/hydrogen`，必须使用数字版本号
- **不支持 pipenv 和 Pipfile**

### V3 完整配置清单

| 配置项 | 类型 | 值 | 说明 |
|--------|------|-----|------|
| Build command | 构建设置 | `yarn export` | 静态导出命令 |
| Output directory | 构建设置 | `out` | 静态文件输出目录 |
| Build image version | 构建设置 | **v3** | 生产和预览环境都选 v3 |
| `NODE_VERSION` | 环境变量 | `22` | Node.js 22.x |
| `YARN_VERSION` | 环境变量 | `1.22.22` | **必需** — 保持 Yarn Classic |
| `BUILD_MODE` | 环境变量 | `true` | 构建模式 |
| `EXPORT` | 环境变量 | `true` | 静态导出模式 |
| `.nvmrc` | 项目文件 | `22` | Node 版本文件（V3 支持） |
| `.node-version` | 项目文件 | `22` | Node 版本文件（V3 支持） |

### 版本固定最佳实践

::: tip 让构建环境更稳的小习惯
为了减少构建镜像内部软件自动升级带来的意外报错，我通常会做这几件事：
1. 用环境变量固定关键工具版本（如 `YARN_VERSION`、`NODE_VERSION`）
2. 偶尔关注一下 [Cloudflare Changelog](https://developers.cloudflare.com/changelog/) 的预装软件更新通知（大版本更新一般会提前 3 个月通知，小版本可能无通知）
3. 改配置后先在 Preview 环境跑通，再应用到 Production
:::

## 常见踩坑与排查顺序

部署如果失败了（没有出现绿色的勾），通常可以按下面的顺序一步步排查：

1. **先看是不是 Yarn 版本不兼容**：如果构建日志里出现下面这行提示，说明你启用了 V3 构建镜像，但漏配了 `YARN_VERSION`：

```JSON
YN0070: Migrating from Yarn 1; automatically enabling the compatibility node-modules linker 👍
```

遇到这个报错，**直接按上方 [V3 构建镜像迁移指南](#v3-构建镜像迁移指南) 补上环境变量即可，不需要降级到旧版环境**。

如果已经正确配了 `YARN_VERSION=1.22.22` 还是报错，可以临时切回旧版构建环境过渡一下：

![Untitled](/legacy/8094169b65d52e78.png)

![Untitled](/legacy/46906e8884b4406f.png)

2. **再看详细构建日志**：如果是代码修改或 Notion 配置出了问题，点击部署记录右侧的「查看详情」获取完整日志：

![image.png](/legacy/4962bb89e9b834fa.png)

在构建日志这一栏可以看到具体的报错位置。顺着报错信息排查一般都能定位原因；如果自己一时看不出来，可以把日志复制或截图出来方便别人帮你判断。

![image.png](/legacy/005db960c8859766.png)


## CloudFlarePage如何绑定自定义域名？

项目主页找到`自定义域`，点下方的设置自定义域：

![Untitled](/legacy/3011d4085321741b.png)

填写你要绑定的域名并继续：

![Untitled](/legacy/84626393c95239ac.png)

接下来按页面提示，在你的域名服务商后台配置一条 CNAME 解析（也就是给域名指一个“别名地址”，让访客顺着它找到 Cloudflare Pages）：

![Untitled](/legacy/1b00ce496b455cba.png)

- CNAME 配置示例：
![Untitled](/legacy/aa89a2a369ffa95c.png)

- 最后点击下方的「激活域」。因为我自己的域名本来就托管在 Cloudflare 上，这一步通常几秒钟就能完成验证。
![Untitled](/legacy/94c7788c6a3f6212.png)


## Hooks 触发部署

前面提到静态导出在 Notion 更新后不会自动刷新，好在 Cloudflare 也提供了类似 Vercel 的 Webhook（部署挂钩）功能——你可以把它理解成一个“远程触发按钮”，后台生成一个专属地址，以后想更新网站时往这个地址发个请求，就能让站点重新打包部署。

在项目的设置页面，找到构建栏目下的「部署挂钩」，点击加号 ➕ 新增一个即可：

![image.png](/legacy/0c5401e0d3174d1a.png)

创建挂钩时，指定好要部署的 GitHub 代码分支，再随便起一个方便自己辨认的名称：

![image.png](/legacy/cde5ce1419afcb17.png)
![image.png](/legacy/b15faf06a3c70471.png)

创建后会生成一个 Webhook 链接，复制保存好。

需要注意，Cloudflare 的 Hook 调用方式和 Vercel 不太一样：

- **Vercel webhook** 👉 支持 GET 请求（直接把网址贴进浏览器地址栏打开就能触发）
- **Cloudflare Deploy Hook** 👉 只允许 POST 请求（这样更安全，不会因为不小心在浏览器点开链接就误触发重新部署）

如果直接用浏览器打开，页面会提示 `method_not_allowed`：
![image.png](/legacy/abfa7c8ab36bf6dc.png)

在 Windows / Mac / Linux 的终端命令行里，输入下面这行命令就能正常触发：

```Bash
curl -X POST https://你的hook地址
```

当返回下面这段内容时，说明已经成功触发重新部署了：

![image.png](/legacy/96b39161c65a6447.png)
```Bash
{
  "result": {
    "id": "64b89b29-663d-4483-bde9-281cbf8e93d9"
  },
  "success": true,
  "errors": [],
  "messages": []
}
```

## 原文链接

https://docs.tangly1024.com/article/notion-next-cloud-flare
