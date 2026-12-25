# 动态几何画板

[专题入口](../topics/geometry/index.html) 对应 `/geometry/`。页面由原生 JavaScript 和 SVG 构成，无构建步骤。

## 学习目标

顶部九个图形按钮是唯一的实验入口。三角形、圆和中点各有专门的实验提示，其他图形也有观察问题。先猜再拖动，最后说出哪些量没变。

- 固定底边，让 C 沿平行于底边的直线移动。高不变，面积不变。虚线标示顶点到底边所在直线的距离。
- 改变圆的半径，比较直径与半径。
- 移动线段端点，验证中点两侧的长度相等。

基础画板默认切换图形时同步切换示例、提示和测量结果，编辑、清空或读取后也一样。撤销和重做会一同恢复工具和画作。“拖动”和“画图”只改变操作方式，保留当前图形。勾选“叠加作图”可跨工具继续作图，取消勾选后回到当前图形的示例。可用恢复按钮重新加载对应示例。基础画板可以复用已有点作图。平行线和垂线的前两点确定参考方向，第三点确定位置。量角取不超过 180° 的角。图上读数最多保留两位小数，格是本图的长度单位。

## 维护与验证

自由点吸附到 40 个 SVG 单位的网格。中点只引用先创建的点，按创建顺序计算坐标。默认选中三角形，换图形时自动进入拖动状态。勾选叠加后，换图形会进入画图状态。桌面端把问题和测量放在画布右侧，窄屏把问题移到画布上方，测量放在下方。恢复示例会替换当前图形，可撤销。本地存储键为 hub.geometry.v1，不上传作品。更改数据结构时需兼容旧存图或更换版本键。

运行 `node tests/geometry.cjs`。按 README 启动服务后，检查桌面与窄屏上的拖动、实验与工具切换、键盘操作、保存读取和 SVG 下载。

## 来源与许可

功能参考 [GeoSketch](https://github.com/Allen-Lofy/GeoSketch)，Copyright (C) 2026 Allen-Lofy。上游使用 [AGPL-3.0-only](https://github.com/Allen-Lofy/GeoSketch/blob/main/LICENSE) 和[补充条款](https://github.com/Allen-Lofy/GeoSketch/blob/main/LICENSE-ADDITIONAL.md)。基础画板和示意图为本站原创，按仓库 [MIT](../LICENSE) 许可提供，未引入上游代码、二进制文件或图标，与上游无官方关联。

## 专业画板的构建与发布

专业画板采用上游 WebAssembly 引擎。它与基础画板位于同一仓库，使用独立页面和存储。基础页右上角的“打开专业画板”直接在新标签页打开专业工具，已有图形不会自动转入。保留基础画板可在没有编译内核时继续使用儿童实验。

1. 在仓库根目录准备对应 [v0.5.0](https://github.com/Allen-Lofy/GeoSketch/releases/tag/v0.5.0) 的 GeoSketch-main.zip，提交为 `dc6dbeecdcf3ef8f36766329394702a480be4cc9`。运行 `python3 scripts/geometry_studio.py --check` 检查源包和 JS 语法。需要 Python 3.9+ 和 Node.js。
2. 将同版 GeoSketch-Windows-0.5.0.zip 放在根目录，运行 `python3 scripts/geometry_studio.py`。脚本比对发行包的网页入口和脚本，仅从该包取出 geo.wasm，不安装 Windows 程序。也可按[上游构建说明](https://github.com/Allen-Lofy/GeoSketch/blob/dc6dbeecdcf3ef8f36766329394702a480be4cc9/web/README.md) 准备 Swift 6.4.3 和配套 Wasm SDK，保留符号链接解压源码，运行 web/build.sh，然后执行 `python3 scripts/geometry_studio.py --wasm GeoSketch-main/build/web-dist/geo.wasm`。
3. 默认生成目录为 `topics/geometry/studio/`，构建成功后写入专业画板入口。更新时用 `--output` 指定空缺目录比对，不覆盖现有目录。按 README 预览，核对专业画板入口、函数、三维、导出和源码下载，再随站点发布。原始两个 ZIP 不提交。
4. 生成页面、构建脚本按 AGPL-3.0-only 提供，保留上游版权与补充条款。2026-12-25 修改名称、图标、导航、存储前缀和样式。图标为本站原创 SVG。MathJax、MathLive 和字体沿用上游随附文件和许可，见生成目录中的 THIRD-PARTY-NOTICES.md 和 vendor。修改版页面的“许可与源码”指向 credits.html，提供完整上游源码包、本站改编脚本和构建说明的归档 source.zip。发布前检查该文件已纳入版本控制。不要直接编辑生成文件，所有修改需由脚本可重现。

## 内核回归测试

运行 `node tests/studio.mjs`，直接载入发布的 geo.wasm，核对线段、二次函数、三维点和作品序列化。文字宽度使用模拟值，排版和触屏还需要浏览器验证。发布目录包含 source.zip，可从中恢复 GeoSketch-main.zip。专业画板路径为 `/geometry/studio/`。

## 本地直接打开

双击 studio/index.html 时会自动转到同目录的 offline.html。此文件内嵌脚本、样式、公式字体和压缩内核。通过 HTTP 或 HTTPS 预览时仍使用分文件版。修改后用构建脚本同时生成两个版本，运行 `node tests/studio-offline.mjs` 检查跳转及内嵌内核的启动。测试模拟浏览器接口，不检查实际渲染。
