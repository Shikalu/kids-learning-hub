# 站点首页设计与素材

## 设计口径

首页入口为 `topics/index.html`，读者是小学各年级的孩子，家长可以陪读。页面底色与《西游记》专题一致，使用米白纸色和墨绿文字。

- **文案**：页头只用一句话说明网站，再列出“猜一猜、找答案、讲给家人听”三步学习法。每个专题卡片在标题下放一个孩子会问的问题，介绍文字放在问题下面。给家长的使用说明放在页脚，正文不出现英文小标题，不标拼音。已上线卡片的专题标签与专题页页头一致，使用“大类 · 小类”，如“经典阅读 · 故事与地理”。
- **主次**：已上线专题使用大卡片，整张可点，并带“开始探索”按钮。筹备中专题使用虚线小卡片，不可点，统一放在“快要来了”分区。
- **专题色**：每个专题有一个主题色，用于标签、问题左侧色条、按钮和图标。西游记为赭红 `#9a3b24`，科学与工程为青 `#1f6068`，数学为蓝 `#245b86`，英语为绿 `#26734d`，历史与地理为土黄 `#8a5a12`。主题色文字在浅色底上的对比度不低于 4.5:1。
- **字体与字号**：标题优先使用楷体（Kaiti SC、KaiTi），设备上没有楷体时退回宋体。正文使用系统字体，桌面端 17px，窄屏 16px，辅助文字不小于 14px。
- **布局**：大卡片在桌面端为左图右文，宽度不超过 760px 时改为上图下文。筹备中卡片在桌面端为两列，宽度不超过 900px 时改为单列。

已上线专题使用摄影或图解封面，保存在 `topics/assets/home/`，页面运行时不依赖第三方图片服务。筹备中专题使用内联 SVG 图标，专题上线时再换成封面图。

## 图片来源

西游记封面是一张新疆吐鲁番火焰山的实景照片，对应卡片问题“火焰山真的存在吗？”。它来自 Wikimedia Commons，按 **CC BY 3.0** 授权，必须署名，所以首页页脚写明了作者、来源链接、授权链接和“已缩小尺寸”。整张卡片是一个链接，署名不能放进卡片里。其他图片来自 Unsplash，按 [Unsplash License](https://unsplash.com/license) 使用。记录原始图片地址，便于后续核查和替换。数学、英语、历史三张图片当前未在首页使用，专题上线时可以先评估是否适合孩子阅读，再决定沿用还是替换。

| 文件 | 内容 | 原始来源与授权 |
| --- | --- | --- |
| `topics/assets/home/xiyouji.jpg` | 新疆吐鲁番火焰山：刻有“火焰山”的石碑和后面的红褐色条纹山体 | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Huoyanshan_Turpan_Xinjiang_China_%E6%96%B0%E7%96%86_%E5%90%90%E9%AD%AF%E7%95%AA_%E7%81%AB%E7%84%B0%E5%B1%B1_-_panoramio_(2).jpg)；[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)，需署名；摄影 Hiroki Ogawa，原发 Panoramio，2015 年上传；原图 2400×1500，站内缩小为 1200×750，未裁剪 |
| `topics/assets/home/math.jpg` | 数学公式 | [Unsplash 原始图片](https://images.unsplash.com/photo-1509228468518-180dd4864904) |
| `topics/assets/home/english.jpg` | 书籍与阅读空间 | [Unsplash 原始图片](https://images.unsplash.com/photo-1481627834876-b7833e8f5570) |
| `topics/assets/home/history.jpg` | 长城与山岭 | [Unsplash 原始图片](https://images.unsplash.com/photo-1508804185872-d7badad00f7d) |

## 网址图标

`topics/favicon.svg` 是本项目原创图标：墨绿色圆角底、米白打开的书和赭红书签，沿用首页的纸色、墨绿和赭红。`topics/favicon.ico` 包含 16、32、48 px 三个尺寸，`topics/apple-touch-icon.png` 为 180 px 的不透明版本，三者由同一图形生成，按仓库 MIT 许可使用。修改图标时同步更新这三个文件，以及首页和三个专题页中的 `<link rel="icon">`。

## 更新后核对

1. 检查 `/` 能打开首页，西游记卡片能进入 `/xiyouji/`，小小工程师卡片能进入 `/electric-car/`，动态几何画板能进入 `/geometry/`。
2. 检查封面图片和图标均能显示，并核对窄屏下的卡片排列。
3. 检查 `/favicon.svg`、`/favicon.ico` 和 `/apple-touch-icon.png` 能正常打开，浏览器标签和 iOS 主屏图标显示正常。
4. 替换图片时保留有意义的替代文本，并同步更新来源记录。素材授权要求署名时，同步更新页脚署名。

小小工程师采用青色 `#1f6068` 主题，与英语专题的绿色区分。封面 [电动小车拆解示意](../topics/assets/home/electric-car.svg) 为本项目原创 SVG，按仓库 MIT 许可使用。

[几何画板封面](../topics/assets/home/geometry.svg) 为本项目原创 SVG，按仓库 MIT 许可使用。

首页标题旁的“站外探索”进入 [站外网站目录](explore.md)。入口使用原创内联指南针 SVG（MIT），与自制专题分开。目录在本地加载，点击网站才会在新标签页访问外部地址。
