# 音乐播放器
> 迁移自：[音乐播放器](https://docs.tangly1024.com/article/notion-next-plugin-music-player)
> 发布日期：2023-8-4
> 最后编辑：2024-9-7
> 原栏目：🧷 外部扩展

## 开启方式

音乐播放器（`MUSIC_PLAYER`）默认关闭。要开启播放器，在博客项目中将环境变量 `NEXT_PUBLIC_MUSIC_PLAYER` 设为 `true` 并重新部署。

## 选择加载时机

播放器初始化时会加载 APlayer 脚本和样式，还可能请求歌单、封面和音频。即使关闭自动播放，初始化时仍会产生请求。使用网易云音乐时，访客的网络环境和第三方服务的可用性也会影响加载速度和播放效果。

通过环境变量 `NEXT_PUBLIC_MUSIC_PLAYER_LOAD_STRATEGY` 设置加载时机，也可以在 Notion 配置表中设置 `MUSIC_PLAYER_LOAD_STRATEGY`。配置表中的值优先。

| 值 | 何时加载 | 适用场景 |
| --- | --- | --- |
| `immediate`（默认） | 打开页面后立即加载。未设置或填写无效值时沿用此行为 | 希望尽早显示播放器或尝试自动播放 |
| `idle` | 等待浏览器空闲，回调超时设为 3 秒。不支持 `requestIdleCallback` 时使用 2 秒定时器 | 希望延后请求，访客无需点击 |
| `interaction` | 访客点击加载按钮后才初始化播放器 | 希望未使用播放器的访客免去相关请求 |

例如，要让访客自行决定是否加载和播放音乐，可以设置以下环境变量并重新部署。

```dotenv
NEXT_PUBLIC_MUSIC_PLAYER=true
NEXT_PUBLIC_MUSIC_PLAYER_VISIBLE=true
NEXT_PUBLIC_MUSIC_PLAYER_LOAD_STRATEGY=interaction
NEXT_PUBLIC_MUSIC_PLAYER_AUTO_PLAY=false
```

按上例配置，点击左下角「加载音乐播放器」（小屏幕上为音符图标）后，再点击播放。即使开启自动播放，浏览器也可能阻止播放。

若将 `NEXT_PUBLIC_MUSIC_PLAYER_VISIBLE` 设为 `false`，全局播放器没有可点击的入口，`interaction` 模式下不会加载。需要隐藏播放器并尝试播放背景音乐时，请选择 `immediate` 或 `idle`。

Endspace 主题还有独立的导航栏播放器，也遵循上述加载策略。在 `interaction` 模式下，点击导航栏的音符只加载该播放器，不会同时加载全局播放器。

验证时，打开浏览器开发者工具的「网络」面板，禁用缓存并刷新页面。在 `interaction` 模式下，点击加载按钮前应看不到播放器发起的 APlayer 请求。点击后应能看到脚本和样式请求。开启 Meting 时还可检查歌单请求。

## 其他播放器配置

以下为配置示例，当前配置以 `conf/widget.config.js` 为准。更多选项见 [APlayer 官网](https://aplayer.js.org/)。

```JavaScript
// 音乐播放插件
  MUSIC_PLAYER: process.env.NEXT_PUBLIC_MUSIC_PLAYER || false, // 是否使用音乐播放插件
  MUSIC_PLAYER_VISIBLE: process.env.NEXT_PUBLIC_MUSIC_PLAYER_VISIBLE || true, // 是否在左下角显示播放和切换，如果使用播放器，打开自动播放再隐藏，就会以类似背景音乐的方式播放，无法取消和暂停
  MUSIC_PLAYER_AUTO_PLAY: process.env.NEXT_PUBLIC_MUSIC_PLAYER_AUTO_PLAY || true, // 是否自动播放，不过自动播放时常不生效（移动设备不支持自动播放）
  MUSIC_PLAYER_SHOW_LRC: process.env.NEXT_PUBLIC_MUSIC_PLAYER_SHOW_LRC || false, // 是否展示歌词（前提是有配置歌词路径，对 meting 无效）
  MUSIC_PLAYER_CDN_URL: process.env.NEXT_PUBLIC_MUSIC_PLAYER_CDN_URL || 'https://lf9-cdn-tos.bytecdntp.com/cdn/expire-1-M/aplayer/1.10.1/APlayer.min.js',
  MUSIC_PLAYER_ORDER: 'list', // 默认播放方式，顺序 list，随机 random
  MUSIC_PLAYER_AUDIO_LIST: [ // 示例音乐列表。除了以下配置外，还可配置歌词，具体配置项看此文档 https://aplayer.js.org/#/zh-Hans/
    {
      name: '风を共に舞う気持ち',
      artist: 'Falcom Sound Team jdk',
      url: 'https://music.163.com/song/media/outer/url?id=731419.mp3',
      cover: 'https://p2.music.126.net/kn6ugISTonvqJh3LHLaPtQ==/599233837187278.jpg'
    },
    {
      name: '王都グランセル',
      artist: 'Falcom Sound Team jdk',
      url: 'https://music.163.com/song/media/outer/url?id=731355.mp3',
      cover: 'https://p1.music.126.net/kn6ugISTonvqJh3LHLaPtQ==/599233837187278.jpg'
    }
  ],
  MUSIC_PLAYER_METING: process.env.NEXT_PUBLIC_MUSIC_PLAYER_METING || false, // 是否要开启 MetingJS，从平台获取歌单。会覆盖自定义的 MUSIC_PLAYER_AUDIO_LIST，更多配置信息：https://github.com/metowolf/MetingJS
  MUSIC_PLAYER_METING_SERVER: process.env.NEXT_PUBLIC_MUSIC_PLAYER_METING_SERVER || 'netease', // 音乐平台，[netease, tencent, kugou, xiami, baidu]
  MUSIC_PLAYER_METING_ID: process.env.NEXT_PUBLIC_MUSIC_PLAYER_METING_ID || '60198', // 对应歌单的 id
  MUSIC_PLAYER_METING_LRC_TYPE: process.env.NEXT_PUBLIC_MUSIC_PLAYER_METING_LRC_TYPE || '1', // 可选值： 3 | 1 | 0（0：禁用 lrc 歌词，1：lrc 格式的字符串，3：lrc 文件 url）
```

> 待完善

## 原文链接

https://docs.tangly1024.com/article/notion-next-plugin-music-player
