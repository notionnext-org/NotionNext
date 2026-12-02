# Vercel 部署 NotionNext
> 迁移自：[Vercel部署NotionNext](https://docs.tangly1024.com/article/vercel-deploy-notion-next)
> 发布日期：2023-2-10
> 最后编辑：2026-5-2
> 原栏目：🚀 安装部署
> 标签：NotionNext、部署方案
> 摘要：Vercel 是一个支持自动构建和托管的 Serverless 平台，个人免费额度足够日常建站使用。把 NotionNext 部署在 Vercel 上，不用自己买服务器，也不用操心运维和续费问题。

## 前言

跟着这份指南走完三步，你就能在 [Vercel](https://tangly1024.com/article/vercel) 上免费搭起一个属于自己的 [NotionNext](/user-guide/intro) 站点。

::: info 说明
[NotionNext](/user-guide/intro) 是一个开源建站系统，可以把你在 Notion 里写的内容直接变成博客、作品集、知识库、导航站或产品官网。

传统建站往往要先租服务器、配环境、续费维护；而 Vercel 这类“按需运行、免管服务器”的托管平台（也就是常说的 Serverless 平台），只需要你把代码关联上去，它就会自动完成打包和上线。对个人站点来说，它的免费套餐完全够用。
:::

站点效果预览：[https://preview.tangly1024.com/](https://preview.tangly1024.com/) ，点击页面左下角的图标可以体验不同主题切换：

![image.png](/legacy/a83043dbc31d736e.png)

想看更多真实站长的搭建效果，也可以逛逛友情链接页：[https://blog.tangly1024.com/links](https://blog.tangly1024.com/links)


### 整体思路

整个部署过程只需要做三件事：

1. 复制官方 Notion 数据模板，拿到属于你的页面 ID
2. Fork（复刻）一份官方 GitHub 仓库到自己的账号下
3. 在 Vercel 导入仓库、填上页面 ID 并触发部署

这套流程已经被大量站长实际跑通。如果中途卡住，可以先按文末的排查顺序核对，也可以到 [获取帮助](/user-guide/help/) 查看社区支持和协助说明。


### 视频参考

我录了一个 1 分 38 秒的简短操作演示，方便你先对整体流程有个直观印象（具体细节仍以本文档为准）：

<div class="legacy-video-embed">
  <iframe
    src="https://player.bilibili.com/player.html?aid=913088616&bvid=BV1fM4y1L7Qi&cid=1203316294&page=1"
    title="NotionNext Vercel 部署演示视频"
    loading="lazy"
    allowfullscreen
  ></iframe>
</div>

- 另外有 YouTube 网友也分享了部署过程，可以参考：

<div class="legacy-bookmark-list">
  <a class="legacy-bookmark-card" href="https://www.youtube.com/watch?v=zWlPyDQCkrk" target="_blank" rel="noreferrer">
    <span class="legacy-bookmark-content">
      <strong>将您的 Notion 笔记变为博客站，所有文章的编写发布都只在您的 Notion 笔记中完成</strong>
      <span>Maple Tech 分享的 NotionNext 建站与 Vercel 部署过程。</span>
      <small>youtube.com/watch?v=zWlPyDQCkrk</small>
    </span>
    <img src="https://i.ytimg.com/vi/zWlPyDQCkrk/maxresdefault.jpg" alt="NotionNext YouTube 部署教程封面" loading="lazy" />
  </a>

  <a class="legacy-bookmark-card" href="https://www.youtube.com/watch?v=AbI70b9KfXE" target="_blank" rel="noreferrer">
    <span class="legacy-bookmark-content">
      <strong>零基础入门 NotionNext 网站搭建、个人博客、网站快速搭建部署教程</strong>
      <span>404 实验室分享的零基础 NotionNext 网站搭建教程。</span>
      <small>youtube.com/watch?v=AbI70b9KfXE</small>
    </span>
    <img src="https://i.ytimg.com/vi/AbI70b9KfXE/maxresdefault.jpg" alt="零基础 NotionNext YouTube 教程封面" loading="lazy" />
  </a>
</div>

## 一、准备你的 Notion 页面

站点需要一个数据源，下面我们先复制官方准备好的模板，并开启公开分享，让系统能读取到你的内容。

### 复制模板

1. 注册并登录你的 [Notion](https://www.notion.so/) 账号。

2. 打开官方模板页面：[Notion Blog](https://tanghh.notion.site/02ab3b8678004aa69e9e415905ef32a5)

3. 点击页面右上角的 **Duplicate**，把这个博客模板复制到你自己的 Notion 空间里。
![点击右上角的Duplicate，将模板复制到您的笔记中](/legacy/b6b81e01d512a122.png)


### 获取页面 ID

1. 回到你刚复制好的 Notion 页面，在右上角依次点击 **Share** → **Publish** → **Share to web**，开启页面公开访问并生成共享链接（可参考下方截图）：
![Untitled](/legacy/529223fa2a1ffd16.png)

2. 从共享链接中复制**页面 ID**。页面 ID 是链接里那串**连续 32 位的字母和数字**：
![Untitled](/legacy/3be621dcdd736f88.png)

> **如何识别页面 ID**
>
> 页面 ID 是 Notion 共享链接中那段**连续 32 位的字母和数字**。只复制这 32 位字符串即可，不要带上 `?v=`、`?pvs=` 以及它们后面的参数。
>
> 示例一：
>
> `https://www.notion.so/tanghh/02ab3b8678004aa69e9e415905ef32a5?v=b7eb215720224ca5827bfaa5ef82cf2d`
>
> 这里的页面 ID 是：
>
> `02ab3b8678004aa69e9e415905ef32a5`
>
> 示例二：新版 Notion 可能会把页面标题放进链接里，例如：
>
> `https://www.notion.so/tanghh/Today-261c36d269a74acd97682af86d7bc9a0?pvs=4`
>
> 这里的页面 ID 是：
>
> `261c36d269a74acd97682af86d7bc9a0`

先把这串**页面 ID**记在手边，第三步配置环境变量时会用到。


## 二、复制源代码

::: tip 邮箱选择建议
注册 GitHub 时尽量使用 Hotmail、Gmail 等国际邮箱。部分国内邮箱（如 QQ 邮箱）在后续关联登录 Vercel 时，容易触发风控提示账号被封禁。
:::

1. 注册并登录 [GitHub 账号](https://github.com/)。

2. 点击下方链接，把官方项目 **Fork（复刻）** 一份到你自己的 GitHub 仓库里（相当于在自己账号下留一份可独立部署和修改的代码副本）：
[Fork NotionNext](https://github.com/notionnext-org/NotionNext/fork)


## 三、在 Vercel 部署


### 准备账号

打开 [Vercel](https://vercel.com/)，建议直接选择用刚刚的 GitHub 账号授权登录，这样后面导入仓库会顺畅很多。

![Untitled](/legacy/13e02f9b76e15fe6.png)

<details>
<summary>注册 Vercel 账号可能遇到的问题</summary>

若注册时提示 `Error:This user account is blocked.Contact support@vercel.com for more information.`，通常是因为 Vercel 对部分国内邮箱风控较严，可以把 GitHub 账号的主邮箱换成 `Gmail`。

不过根据不少站长的反馈，在 GitHub 把主邮箱切到 `Gmail` 后，Vercel 有时会进一步要求手机号验证，而 GitHub 本身又没有绑国内手机号的入口。因此最省事的做法，是一开始就用 `Gmail` 等国际邮箱注册 GitHub。

1. 如果需要访问 `Gmail`，可以参考这些方式：
   - 使用手机版 QQ 邮箱内置的海外邮箱入口，或配合 `Ghelper` 等浏览器扩展访问，具体可参考：[玩转 Microsoft-Edge](https://github.com/Zfour/python_github_calendar_api/blob/master/posts/8c8df126)
2. 如果你希望继续沿用现有的 GitHub 账号，可以尝试：
   - 注册好 `Gmail` 等国际邮箱后，进入 [github -> 头像 -> settings -> Emails](https://github.com/settings/emails) > Add email address 完成邮箱验证，再在下方的 Primary email address 中将其设为主邮箱。

</details>


### 导入代码

1. 打开 Vercel 的新建项目页面：
[New Project - Vercel](https://vercel.com/new)

2. 在仓库列表里找到你刚刚 Fork 的 **NotionNext**，点击导入（Import）：
![2.点击导入您的NotionNext项目](/legacy/fe71592782250a93.png)
::: tip 提示
到这一步先别急着点页面上的 **Deploy**，先把下面的环境变量填上再部署，能省去一次重复打包。
:::


### 配置页面 ID 并部署

1. 展开 **Environment Variables**（环境变量，也就是在代码外部告诉程序要读取哪份数据），新增一条配置：名称填 `NOTION_PAGE_ID`，值填第一步拿到的**页面 ID**。
例如页面 ID 是 `02ab3b8678004aa69e9e415905ef32a5`，填好后记得**点击右侧的 `Add` 按钮**确认添加：
![左侧填写 NOTION_PAGE_ID ， 右侧填写 页面ID的值](/legacy/1b6bad1ad0dee297.png)

2. 点击 `Deploy` 按钮，等待大约两分钟让 Vercel 完成自动构建和上线。
![1.点击Deploy进行自动部署](/legacy/9a881298d4a9b142.png)

### 可选：开启 Fluid Compute

平时服务端函数每次收到请求都可能需要重新唤醒，如果希望提升响应和并发体验，Vercel 提供了 **Fluid Compute** 模式来复用运行实例、减少冷启动等待。

NotionNext 默认兼容未开启 Fluid Compute 的 Vercel Hobby 项目，部署时不用为此改动任何设置。如果你想开启，可以在项目的 **Settings → Functions → Fluid Compute** 中打开开关后重新部署；也可以直接在 `vercel.json` 中显式加上 `"fluid": true`，把这项选择写进仓库配置。两种方式选其一即可。

Fluid Compute 只是可选的性能优化，并不是部署的前提。不开启时，Hobby 旧计算模式的函数时长上限为 60 秒；NotionNext 的缓存维护函数已针对这个限制做了拆分，`/api/revalidate` 每批运行约 45 秒后就会通过 HTTP 202 和 `remainingPaths` 续传。开启后 Hobby 函数时长上限提升至 300 秒，可进一步改善实例复用与并发，但 NotionNext 仍会按较短批次返回，以便及时续传。其他套餐的具体限制以 Vercel 官方文档为准：[Functions 最大执行时间](https://vercel.com/docs/functions/limitations#max-duration)、[Fluid Compute](https://vercel.com/docs/fluid-compute)。


## 四、完成部署 🎉

1. 构建完成后，点击页面上的 `Go to Dashboard` 进入项目控制台。
![Untitled](/legacy/78f86a1a1c05b5c3.png)

2. 点击控制台右上角的 `Visit` 按钮就能打开你的网站，也可以在 `DOMAINS` 区域查看和复制访问域名。
![2.在Vercel控制台中找到访问地址](/legacy/0cde1f7486038757.png)


## 常见踩坑与排查顺序

::: tip 关于内容同步延迟
NotionNext 会读取你的 Notion 笔记内容，受缓存和网络刷新节奏影响，有时修改后需要刷新一两次页面才能看到最新结果。
:::

如果部署完打开网站却一直看不到自己的 Notion 内容，按下面顺序排查通常能定位原因：

1. **检查 Notion 分享状态与 ID 格式**：回到 Notion 页面，确认已经开启 **Share to web**，并且复制的 `NOTION_PAGE_ID` 是纯粹的 32 位字母数字，没有多带 `?v=` 等后缀参数。
2. **检查 Vercel 环境变量是否保存并生效**：在 Vercel 后台确认 `NOTION_PAGE_ID` 已经真正添加到列表中（点了 `Add`），修改或补填后需要手动点一次 `Redeploy` 重新部署才会生效。

查看 Vercel 环境变量配置位置：
![Untitled](/legacy/27a7df016686481d.png)

手动触发重新部署的位置：
![Untitled](/legacy/1f4cae5794779d16.png)


## 下一步：自定义你的站点

走到这里，你已经拥有了一个可以公开访问的独立站点。接下来可以把标题、头像、菜单、主题和各种功能按自己的习惯调整一遍。

请继续阅读《**NotionNext 操作手册**》了解更多配置方式：

[NotionNext-快速免费搭建网站 | NotionNext文档](/user-guide/intro)

不用租服务器，几分钟就能把 Notion 笔记变成一个正经可访问的个人网站。如果你本来就习惯在 Notion 里记东西，不妨顺手搭起来试试。

## 原文链接

https://docs.tangly1024.com/article/vercel-deploy-notion-next
