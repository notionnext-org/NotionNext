# Zeabur云部署
> 迁移自：[Zeabur云部署](https://docs.tangly1024.com/article/deploy-notion-next-with-zeabur)
> 发布日期：2023-6-29
> 最后编辑：2026-5-2
> 原栏目：🚀 安装部署
> 标签：部署方案、NotionNext、Zeabur

如果你想找一个界面直观、国人团队开发、并且支持动态更新的托管平台，Zeabur 是一个很省心的选择——它不像纯静态方案那样每次改完文章都要手动重新打包。

先看看实际部署出来的效果：
- 默认域名预览：[Notion Blog | 一个NotionNext搭建的博客](https://tangly.zeabur.app/)
- 绑定个性域名预览：[Notion Blog | 一个NotionNext搭建的博客](https://zeabur-tangly.tangly1024.com/)

整个过程分为三步：**新建项目 -> 授权导入代码 -> 填好环境变量**。

## 开始

登录 Zeabur 控制台，先创建一个新项目：

![Untitled](/legacy/b5eabc7ce5896e4f.png)

![Untitled](/legacy/56648b6274aae7ee.png)

![Untitled](/legacy/9fb2369458bdd9a6.png)


## 导入代码

项目建好后，把你自己的 NotionNext 仓库接入进来：

1. 点击 **Deploy New Service**：

![Untitled](/legacy/e237427c8b700878.png)

2. 选择 **Git**：

![Untitled](/legacy/64e4dec8e180fea0.png)

3. 点击 **Configure Github** 进行授权：

![Untitled](/legacy/b8926c7a2b6ed2e1.png)

4. 点击 **Install** 同意安装 Zeabur 插件：

![Untitled](/legacy/a842063f7bd92830.png)

5. 返回并刷新授权页面，搜索找到你的 NotionNext 项目：

![Untitled](/legacy/3071cd872e59cf8b.png)

6. 点击导入，接下来等待平台自动拉取并构建即可。


## 配置

代码导入后，还需要告诉 NotionNext 去读取哪一个 Notion 数据库。

在项目下方的 **Variable** 中添加环境变量，Key 填 `NOTION_PAGE_ID`，Value 填你的 Notion 页面 ID 即可：

![Untitled](/legacy/98603dd527e1d790.png)


### 其它一键部署

如果你不想自己先 Fork 仓库再导入，也可以直接使用 Zeabur 的一键部署模板：

[Zeabur](https://dash.zeabur.com/templates/AA9MFJ)


### 绑定个性域名

在项目域名设置里添加你的自定义域名，然后去域名服务商后台配置一条 CNAME 解析记录（把你的域名指向 Zeabur 给的地址），具体解析操作可以参考「Vercel 绑定自定义域名」教程：

![Untitled](/legacy/ada386bbcaad48df.png)


## 常见踩坑与排查顺序

部署或访问异常时，一般按下面三步排查：

1. **搜索不到 GitHub 仓库**：多半是授权时只选了部分仓库，回到 **Configure Github** 重新勾选你的 NotionNext 仓库并刷新页面即可。
2. **构建完成但打不开或内容为空**：检查 **Variable** 里是否漏填了 `NOTION_PAGE_ID`，以及对应的 Notion 页面是否已经开启公开分享。
3. **自定义域名无法访问**：核对域名后台的 CNAME 解析记录是否已添加且生效，刚改完解析通常需要等几分钟缓存刷新。


## 官方文档

如需了解更多平台功能，可以查看 Zeabur 官方指南：

[快速开始 – Zeabur](https://zeabur.com/docs/zh-CN/get-started)

## 原文链接

https://docs.tangly1024.com/article/deploy-notion-next-with-zeabur
