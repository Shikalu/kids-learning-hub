# Kids Learning Hub · 儿童学习知识库

Kids Learning Hub 用来整理孩子在阅读、观察和日常学习中遇到的问题。每个专题可以围绕一个孩子能问出来的问题，结合简短解释、熟悉的例子和配图或互动，帮助孩子理解概念，再用自己的话讲一遍。

内容可以从经典阅读延伸到数学、自然科学、历史地理和生活常识。家长也可以把专题当作共读、讨论和复习的材料。

## 在线访问

- 站点首页：[https://kids-learning-hub-abq.pages.dev/](https://kids-learning-hub-abq.pages.dev/)
- 《西游记》故事地点与西行地图：[https://kids-learning-hub-abq.pages.dev/xiyouji/](https://kids-learning-hub-abq.pages.dev/xiyouji/)
- 小小工程师 · 汽车为什么会跑？：[小小工程师](https://kids-learning-hub-abq.pages.dev/electric-car/)

## 站外探索

首页右上角进入[站外探索](topics/explore/index.html)，访问路径 `/explore/`。编辑 [sites.js](topics/explore/sites.js) 即可增补网站，分类、搜索和数量自动更新。详见[维护说明](docs/explore.md)。

## 学习专题

| 专题 | 可以学到什么 | 线上路径 |
| --- | --- | --- |
| [《西游记》故事地点与西行地图](docs/xiyouji.md) | 按回目查看故事地点，通过现代地理参照、文学示意点和玄奘史实路线对照，理解小说地点与现实地理的区别。 | `/xiyouji/` |
| [小小工程师 · 汽车为什么会跑？](docs/electric-car.md) | 手拨齿轮、连接电路、拆开电机，观察转动如何传给车轮。 | `/electric-car/` |
| [动态几何画板](docs/geometry.md) | 拖动顶点比较面积，探索半径、中点和角度。 | `/geometry/` |

站点首页为 [topics/index.html](topics/index.html)，提供专题导航。专题页面和资源放在 [topics/](topics/)，每个专题的目录名就是它的访问路径。例如 [topics/xiyouji/](topics/xiyouji/) 对应 `/xiyouji/`。专题设计文档放在 [docs/](docs/)，首页设计与素材来源见[首页设计](docs/homepage.md)。

## 本地预览

直接用浏览器打开 [topics/index.html](topics/index.html)，在首页选择“西游记探索”、“小小工程师”或“动态几何画板”即可进入专题。地势底图、中文地名、地点搜索和图层开关都支持离线使用。

要核对线上访问路径，在项目根目录启动静态文件服务。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory topics
```

在浏览器打开 [http://127.0.0.1:8000/xiyouji/](http://127.0.0.1:8000/xiyouji/)。默认显示本地地势图。在线街道图加载就绪后，可手动切换。

也可打开 [小小工程师专题](http://127.0.0.1:8000/electric-car/) 或直接打开 [本地入口](topics/electric-car/index.html)，无需网络。三维视图需要浏览器支持 WebGL。

本地打开[动态几何画板](http://127.0.0.1:8000/geometry/)，点击右上角打开[专业画板](http://127.0.0.1:8000/geometry/studio/)。运行 `node tests/geometry.cjs` 和 `node tests/studio.mjs` 分别核对基础画板和进阶内核。

## 部署与维护

项目使用静态 HTML，通过 Cloudflare Pages 的 GitHub 集成发布。Cloudflare 中的部署配置如下：

- 生产分支：`main`
- 构建命令：无（留空）
- 构建输出目录：`topics`

代码推送到 GitHub 的 `main` 分支后，由 Cloudflare 自动部署。`topics/` 作为站点根目录，因此 [topics/xiyouji/](topics/xiyouji/) 的线上访问路径为 `/xiyouji/`。新增或改名专题时，需要同步检查文档链接和实际访问路径。

协作说明见 [AGENTS.md](AGENTS.md)。项目使用 [MIT 许可证](LICENSE)。

动态几何画板的基础功能沿用 MIT。专业画板构建脚本及生成的上游修改版按 AGPL-3.0-only 提供，第三方组件按各自许可使用。[功能参考和上游许可说明](docs/geometry.md#来源与许可)。
