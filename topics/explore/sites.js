// 新增网站时，复制一条记录并修改。相同 group 自动归类，顺序按首次出现排列。
// tag、status、original 可省略。status 为“待复查”时，原链接收进页尾。
const sites = [
  {"group":"宇宙与星空","name":"宇宙探索","source":"中国数字科技馆","question":"太空里能做哪些小实验？","task":"挑一个小游戏，先猜结果，再动手试一试。","url":"https://www.cdstm.cn/game/yzts/index.html","tags":"物理 化学 实验"},
  {"group":"宇宙与星空","name":"引力与轨道","source":"GRAVITY","question":"太阳怎么把行星留在身边？","task":"跟着一颗行星看一圈，找找它离太阳最近的地方。","url":"https://qunabu.github.io/Gravity/#what-is-gravity","tags":"天文 物理 太阳系","tag":"英文"},
  {"group":"宇宙与星空","name":"遨游太阳系","source":"Solar Wanderer","question":"地球和木星，谁绕太阳一圈更快？","task":"加快时间，看一看两颗行星各走了多远。","url":"https://sw.icodestar.net/","tags":"天文 太空 行星 3D"},
  {"group":"宇宙与星空","name":"实时星空","source":"Ad Astra","question":"今晚能认出哪几颗星？","task":"在星图上找一组容易辨认的亮星，记下它们连起来的形状。","url":"https://adastra.zhangzhicheng.info/","tags":"天文 星座 观星"},
  {"group":"电路与计算机","name":"交互式电子电路学堂","source":"Ohmwork","question":"电流要走怎样的路，灯才会亮？","task":"从电池出发，沿着电路图找一条能回到电池的路。","url":"https://ohmwork.linjiejim.com/","tags":"物理 电学 电阻 硬件"},
  {"group":"电路与计算机","name":"DNSSEC 漫画","source":"DNSimple","question":"电脑怎么知道查到的网址信息是真的？","task":"跟着漫画找找谁给信息签名，谁来检查签名。","url":"https://howdnssec.works/","tags":"网络 域名 互联网 DNS","tag":"英文"},
  {"group":"自然与地理","name":"昆虫世界","source":"3D 昆虫图鉴","question":"瓢虫的六条腿都长在哪儿？","task":"转动七星瓢虫的模型，从肚子下面找一找。","url":"https://insect-world.pages.dev/","tags":"生物 动物 标本 昆虫"},
  {"group":"自然与地理","name":"海上货运地图","source":"Flexport Atlas","question":"从上海出海，轮船可能开往哪里？","task":"找到上海港，再沿海岸线找一个你认识的港口。","url":"https://atlas.flexport.com/","tags":"航运 交通 船舶 实时位置 物流","tag":"英文","status":"可能需要验证"},
  {"group":"自然与地理","name":"图灵视界","source":"Mapedia.ai","question":"番茄是怎样来到中国的？","task":"搜一搜番茄的旅行路线，再用书里的资料核对地图上的说法。","url":"https://mapedia.ai/","tags":"历史 人文 地图 AI","tag":"AI 辅助"},
  {"group":"汉字与古文","name":"一个字的一生","source":"汉字演变","question":"古人写的“山”像什么？","task":"查一查“山”字，比较古人和我们今天的写法。","url":"https://han-dh.github.io/yigezi/","tags":"语文 文字 甲骨文 人文","original":"https://ivan666jjj.github.io/yigezi/"},
  {"group":"汉字与古文","name":"阅古文","source":"经典古籍","question":"《史记》是怎么写人物的？","task":"读一小段《项羽本纪》，挑一句话用自己的话讲出来。","url":"https://yueguwen.com/","tags":"历史 语文 文言文 阅读 人文","tag":"AI 辅助"},
  {"group":"汉字与古文","name":"大鹏书法字典","source":"历代碑帖","question":"同一个“水”字，大家写得一样吗？","task":"查一个字，比较两位书法家的最后一笔。","url":"https://zidian.dapengshufa.com/","tags":"书法 艺术 语文 字帖 人文"},
  {"group":"绘画与艺术史","name":"看会儿画","source":"中外名画收藏目录","question":"画家怎样把山画得很远？","task":"挑一幅山水画，比较远山和近山的颜色深浅。","url":"https://art.halfbvg.com/#/catalog/china?scope=category%3Achina","tags":"美术 中国画 国画 艺术"},
  {"group":"绘画与艺术史","name":"艺术史漫步","source":"A Walkable History of Art","question":"不同年代的画家怎样画人？","task":"在画廊里找两幅人物画，比一比他们的衣服和表情。","url":"https://artmuseum.artfrompixels.com/","tags":"美术 博物馆 名画 艺术 人文","tag":"英文"}
]
