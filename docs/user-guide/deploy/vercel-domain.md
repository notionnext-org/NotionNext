# Vercel绑定自定义域名
> 迁移自：[Vercel绑定自定义域名](https://docs.tangly1024.com/article/vercel-domain)
> 发布日期：2022-2-17
> 最后编辑：2025-12-26
> 原栏目：🚀 安装部署
> 标签：NotionNext、部署方案
> 摘要：Vercel 借助cloudFlare可以快速绑定解析自己的域名

在 Vercel 部署完博客后，平台默认会分配一个 `*.vercel.app` 结尾的网址。由于这个公共后缀曾被滥用，目前在大陆地区已经被屏蔽（DNS 污染，也就是输入网址后无法解析到正确的服务器）。如果想让国内读者顺利打开你的博客，最直接的办法就是绑定一个自己的域名。

下面按「准备域名 -> Vercel 添加域名 -> DNS 解析配置 -> 常见踩坑排查」的顺序走一遍。

## 准备一个域名

首先你需要一个自己的域名，可以从以下渠道购买：

- [Namesilo](http://www.namesilo.com/?rid=fe5a225yc)

- [Godaddy](https://www.godaddy.com/zh-sg/offers/godaddy)

如果你只是想先免费试用，也可以看看以下渠道：

- [eu.org](https://zhuanlan.zhihu.com/p/538005306) （eu.org是欧盟组织的免费域名；需要英国的用户信息才能注册;）

- ~~[Freenom](https://freenom.com)~~~~ （目前已逐步停止域名服务）~~


#### 我为什么选 Namesilo

我早先是在腾讯云买的域名，但后来遇到不少“首年超低价、次年续费翻倍”的定价套路，权衡之后就迁到了 [Namesilo](http://www.namesilo.com/?rid=fe5a225yc)。

::: tip 购买域名时留意续费价格
有些服务商首年标价极低，但第二年续费会明显涨价。比如 Godaddy 首年只要 $0.99，次年续费却要 102 元人民币，隐私保护还要额外加 60 元。选域名商时把首年价和续费价放一起看，通常更省心。
:::

Namesilo 用下来比较省心的几点：

- **价格透明，续费不涨价**
Namesilo 的 COM 域名平时是 $8.99/年，除了一个一美元优惠码，基本不搞复杂促销，续费价格和首年购买一致。
Namesilo 价格表：[Domain Pricing](https://www.namesilo.com/pricing.php?rid=fe5a225yc)
::: tip 提示
填入我的优惠码 `tangly1024a` 可以享受 `$1` 的优惠。

![Untitled](/legacy/8fa25c54fde6c2d9.png)
:::

- **永久免费的隐私保护**
Namesilo 默认送永久免费的域名隐私保护，避免别人通过公开的 WHOIS 查询看到域名所有者的个人注册信息。对比之下，Godaddy 的隐私保护是 60 元/年，Namecheap 则是首年免费。

- **安全性高**
支持账户登录二次验证和 Domain Defender，可以保护账户和域名安全；登录、解锁域名等操作都能设置邮件或短信提醒。

- **支付方便**
支持支付宝、Paypal、信用卡等多种方式付款。


## Vercel控制台添加域名

- 在 Vercel 控制面板中找到 `Setting`→`Domains`→`Add`，在这里添加你想绑定的域名（一个项目可以同时绑定多个域名）。

![image](/legacy/be2e8205c5965fcd.png)

- 输入域名并点 Add 之后，如果看到下图的提示（Invalid Configuration）👇，说明 Vercel 已经记下了这个域名，但还需要在你的域名管理后台补上解析记录来激活它。图中示例是在域名后台添加一条 CNAME 类型的解析，主机名填 `hexo`，值填 `cname.vercel-dns.com`。

![image](/legacy/b230574ba68381a8.png)

> 这里的「CNAME」和后面会提到的「A 记录」是域名解析（DNS）中最常用的两种指路方式：A 记录直接把域名指向一个具体的服务器 IP 门牌号（如 `76.76.21.21`），而 CNAME 则是把域名指向另一个域名别名，方便平台自动调度节点。一般二级域名推荐用 CNAME 绑定。


## 域名服务商解析CNAME

各家域名后台的界面不太一样，但填的记录类型和值大同小异。下面以我常用的 Cloudflare 为例，其他平台的操作入口可以点开下方折叠栏查看：

::: tip 其他域名服务商的解析入口参考

<details>
<summary>腾讯云托管域名</summary>

打开 [https://console.dnspod.cn/dns/list](https://console.dnspod.cn/dns/list) 点击域名进行配置，添加一条 CNAME 解析记录：
![Untitled](/legacy/d6916d64e8e1f547.png)
![Untitled](/legacy/d975cd7b99891cc3.png)

</details>
<details>
<summary>阿里云托管域名</summary>

打开控制台 [https://dc.console.aliyun.com/#/domain-list/all](https://dc.console.aliyun.com/#/domain-list/all) 域名列表，点击域名，添加一条 CNAME 解析记录：
![Untitled](/legacy/f0b645723d33b2f8.png)

</details>
<details>
<summary>Freenom 购买的域名</summary>

建议将域名的 Nameservers 托管给 Cloudflare，然后在 Cloudflare 中设置：
![Untitled](/legacy/e04d4e3848802ce9.png)

</details>

:::


### 域名转CloudFlare托管

买完域名后，域名注册商默认会自带一套解析服务，但这不是强制的——你可以通过修改「Nameserver（域名解析服务器，相当于负责把网址翻译成服务器地址的总管家）」，把解析权交给 Cloudflare 这类专业 DNS 服务商来托管。

Cloudflare 免费提供了 Worker.js、全球 CDN、SSL 证书和网站 DDoS 防护等功能，所以我习惯把域名都转到它那里统一管理。

不同服务商修改 Nameserver 的参考教程：
- Namesilo 域名：《**[NameSilo配置Cloudflare域名解析教程](https://namesiloyouhui.com/cloudflare-dns-settings.html)**》
- 阿里云域名：《[阿里云域名用CloudFlare解析域名](https://bbs.maozhishi.com/d/56-cloudflare)》
- Dynadot 域名：《[Dynadot注册的域名迁移至Cloudflare](https://appscross.com/blog/dynadot-registered-domains-are-migrated-to-cloudflare.html)》

核心操作都一样：在原域名商后台，把 Nameserver 改成 Cloudflare 分配给你的那组地址就行。

::: tip 生效时间说明
因为各地 DNS 存在缓存，把解析权交给 Cloudflare 后不会立刻生效，通常需要等十几分钟到几个小时。你可以在 Cloudflare 后台点击“立即检查名称服务器”确认进度，或者等邮件通知。
![b9d36b3aa2ca475b12b96afcc8fe80b.png](/legacy/93d490cad8cf1e20.png)
:::


### CloudFlare 解析 CNAME

- 打开 Cloudflare 控制台 [https://dash.cloudflare.com](https://dash.cloudflare.com)，进入你的域名管理页。

- 如果你的域名之前**没有解析过任何服务器（即一条 A 记录都没有）**，先添加一条根域名 A 记录指向 Vercel 的服务器地址 `76.76.21.21`。
![Untitled](/legacy/a695a6086d3c877b.png)

- 接着按 Vercel 的提示添加一条 CNAME 记录，值建议填 Vercel 针对国内优化的 CNAME 地址：`cname-china.vercel-dns.com`（Vercel 默认给的 `cname.vercel-dns.com` 在国内访问会偏慢）。下图是我用二级域名 [hexo.tangly1024.com](http://hexo.tangly1024.com) 做的配置示例：
![Untitled](/legacy/545b4f0b07e11d0d.png)
![Untitled](/legacy/a75074b0c20cb0dd.png)

- 添加完成后，在 Cloudflare 的 **SSL/TLS** 设置里把加密模式设为「完全（Full）」，让 Cloudflare 到 Vercel 之间也走加密连接。如果没开完全加密，两端证书和协议对不上，浏览器就会出现反复重定向、打不开网页的情况。
![Untitled](/legacy/5513d9ea3c704f4b.png)

### 常见踩坑与排查顺序

绑定完成后如果打不开页面，可以按这三步排查：

1. **提示“没有证书覆盖此主机名”**：多半是 Cloudflare 的小云朵 CDN 代理干扰了 Vercel 签发证书。先暂时关掉代理：
   ![image.png](/legacy/fe7572b5e513fc50.png)
   - 在对应解析记录右侧点「编辑」
   - 点击开关关闭代理状态（变成灰色的「仅 DNS」）
   - 保存后等 Vercel 证书生效
   ![image.png](/legacy/76211692315d3bc4.png)
2. **页面提示“重定向次数过多”**：检查 Cloudflare 后台的 SSL/TLS 模式是否已经切换为「完全」。
   ![反复重定向，无法打开页面](/legacy/b623038b99687589.png)
3. **Vercel 仍显示 Invalid Configuration**：确认没有输错 CNAME 值或主机名，然后耐心等几分钟 DNS 缓存刷新。

一切配置正常后，Vercel 的域名卡片会变成绿色对勾的样子：

![image](/legacy/34a1cff175109f9e.png)

> 到这里，就可以通过你自己设置的域名（如 [https://hexo.tangly1024.com](https://hexo.tangly1024.com) ）访问博客了。


### 关于根域名的配置

前面演示的是二级域名（带前缀的域名）。如果你想像我一样直接使用不带前缀的根域名（例如 [/user-guide/intro](/user-guide/intro) 页面提到的主域名形式），配置会稍微直接一点：


#### Vercel后台

在 Vercel 添加根域名后，页面会提示需要添加一条 `@` 记录指向 Vercel 服务器 `76.76.21.21`：

![Untitled](/legacy/6e4f4e171bbfcff7.png)


#### 域名管理后台

在 Cloudflare 或其他域名后台，直接把根域名（`@`）的 A 记录解析到 `76.76.21.21` 即可：

![Untitled](/legacy/0e277245ea2470c4.png)

添加根域名时，Vercel 会让你在三种跳转方式里选一种。对于个人博客来说，为了让网址看起来更简洁，我推荐选第一种：把 `www` 开头的二级域名也自动重定向到根域名 `tangly1024.com`。

![Untitled](/legacy/4dabe69fa62572f6.png)

配置完成后的效果如下：

![Untitled](/legacy/a11f1b9bb5dfb245.png)


## 域名与NotionNext配置

新域名绑定好之后，别忘了在 NotionNext 项目里同步更新站点链接，推荐在 Vercel 后台的环境变量中进行配置：

在 Vercel 后台添加对应的站点链接变量即可。

## 原文链接

https://docs.tangly1024.com/article/vercel-domain
