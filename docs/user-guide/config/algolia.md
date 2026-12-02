# Algolia搜索引擎
> 迁移自：[Algolia搜索引擎](https://docs.tangly1024.com/article/notion-next-algolia)
> 发布日期：2023-7-30
> 最后编辑：2026-5-2
> 原栏目：🧷 外部扩展
> 摘要：NotionNext如何配置Algolia

::: info 说明
NotionNext 4.0 系列开始支持 Algolia 全文搜索。即使你的站点采用纯静态部署、没有独立的后端数据库，也能拥有秒级响应的全站搜索框。
:::


## 为什么需要 Algolia

很多站长部署完站点后会发现：本地自带的搜索只能过滤当前已经加载到页面里的文章；一旦文章数量多起来，或者想按正文里的某个关键词去搜，就有点力不从心了。

Algolia 本质上是一个托管在云端的搜索引擎——它会把你的文章标题、摘要和正文提前建好索引（类似给整本书编好详细的关键词目录）。读者在搜索框输入几个字时，请求直接打到 Algolia 服务器，几十毫秒就能返回最匹配的结果，还能自动容忍一两个字母拼写错误。

### 关于资费

对个人博客来说，Algolia 的免费额度非常充裕：每月提供 10000 次搜索请求、支持存放 10000 条索引数据，日常写博客完全够用。

![Untitled](/legacy/6ef826c1cace6835.png)


## 如何开启 Algolia 搜索

::: info 说明
~~目前只有HEO主题支持Algolia搜索弹框
~~所有主题已支持Algolia
:::

开启方式很简单：在部署平台（如 Vercel）的环境变量里填好对应的 4 项配置即可，具体键名也可以对照仓库里的 [conf/plugin.config.js](https://github.com/notionnext-org/NotionNext/blob/main/conf/plugin.config.js)。

密钥参数在 Algolia 后台的 API Keys 页面就能查到：[https://dashboard.algolia.com/account/api-keys/](https://dashboard.algolia.com/account/api-keys/)。

下面按从注册到上线的顺序，走一遍完整配置流程。


## 配置 Algolia


### 1. 注册账号

先打开 Algolia 登录与注册页面：[Sign in](https://dashboard.algolia.com/users/sign_in)。

任选一种登录方式即可，这里演示用 GitHub 账号一键登录：

![Untitled](/legacy/94b0fe3df2ea1f61.png)


### 2. 首次登录与创建索引

<details>
<summary>旧版本页面已废弃</summary>

通常会跳到这个引导页面，提示您创建您的第一个数据库，这里我演示填写 demo作为数据库名，并点击Create index 创建。
![Untitled](/legacy/b0e00a87de78f378.png)
第二步，Algolia会提示您上传数据，这里我们不用上传，NotionNext会自动在您创建修改文章时创建。
![Untitled](/legacy/a2cc131f41df2da5.png)

</details>

新版 Algolia 首次登录后，会进入一个强制引导页，要求你先导入初始数据。因为 NotionNext 会在后续自动同步文章数据，这里不需要手动上传，直接点右上角的 **Skip now** 跳过即可：

![image.png](/legacy/9072aafdc421f5f0.png)

如果找不到跳过按钮，也可以直接访问概览页：[https://dashboard.algolia.com/account/overview](https://dashboard.algolia.com/account/overview)。

接着在左侧菜单栏找到 **Indices**，点击 **Create Index** 创建一个空索引（相当于新建一个存放文章索引的数据库），建好后就能去拿密钥了：

![image.png](/legacy/aa3db3cd90f77dce.png)

![image.png](/legacy/6f8e85a2316af0db.png)


### 3. 获取 API Keys

点击左下角进入设置页，在右上角找到 **API Keys**：

![Untitled](/legacy/65fd86d9bb2d07e9.png)


#### 获取三个重要参数

![Untitled](/legacy/86cc8ec92803f0ba.png)

点击最右侧即可复制对应的密钥，连同上一步建好的索引名，一共 4 个参数填到部署平台的环境变量里。


## 完成配置与常见踩坑排查

在 Vercel 后台填好这四个环境变量后，记得点击重新部署（Redeploy）让新环境变量生效：

![Untitled](/legacy/e63489d626c19dae.png)

部署完成后，索引并不是立刻就有的——当你实际访问站点页面或打开文章时，NotionNext 会自动把文章数据同步进 Algolia 生成索引：

![Untitled](/legacy/521c2a4575b942fc.png)

::: tip 常见踩坑与排查顺序
如果搜不到文章，可以按下面 3 步排查：
1. 环境变量填完后，是否执行了 Redeploy（仅保存环境变量不会触发重新构建）。
2. 检查 NotionNext 环境变量里的索引名，是否和你在 Algolia 后台 `Create Index` 时填的名字完全一致。
3. 刚部署完时先手动打开几篇博客页面，再去 Algolia 后台的 `Indices` 里刷新，确认数据已经同步进去了。
:::

## 原文链接

https://docs.tangly1024.com/article/notion-next-algolia
