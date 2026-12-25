"""Build the geometry studio from the pinned source archive and matching WebAssembly."""
# SPDX-License-Identifier: AGPL-3.0-only
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
TOPIC = ROOT / 'topics/geometry'
SOURCE = ROOT / 'GeoSketch-main.zip'
WINDOWS = ROOT / 'GeoSketch-Windows-0.5.0.zip'
REV = 'dc6dbeecdcf3ef8f36766329394702a480be4cc9'
SOURCE_HASH = 'a8d6e1e72421a438ca08af2c86137717dbb765b1fbb77421c0526b8b6e315e1c'
PREFIX = 'GeoSketch-main/'
NOTICE = '2026-12-25 儿童学习知识库修改版 · 更换名称、图标和导航，调整布局与存储，支持本地离线启动。'
BAR = """
<div class="hub-nav">
  <a href="../index.html">← 动态几何画板</a>
  <strong>数学实验室 · 专业画板</strong>
  <a href="credits.html" target="_blank" rel="noopener">许可与源码</a>
</div>"""
STYLE = """
body{display:flex;flex-direction:column}
#app{min-height:0;flex:1;height:auto}
.hub-nav{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;
  gap:4px 12px;padding:8px 14px;background:#faf7ef;color:#203e36;font-size:14px}
.hub-nav a{color:#245b86;text-decoration:underline}
.hub-nav a:focus-visible{outline:3px solid #a44322}
#loading{position:relative;flex:1}
#canvas:focus-visible{outline:2px solid var(--accent);outline-offset:-3px}
body,button,input,select,textarea{font-size:14px}
@media(max-width:1050px){
  header{overflow-x:auto;flex:none}
  header>*{flex-shrink:0;white-space:nowrap}
  header .title{min-width:100px}
}
@media(max-width:820px){
  #side{top:80px;max-width:92vw}
  #palette{width:54px}
  #palette .g{grid-template-columns:40px}
  #palette button{width:40px;height:40px;padding:9px}
}
@media(max-width:520px){.hub-nav strong{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
"""
ICON = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="14" fill="#245b86"/>
<path d="M11 49 32 12 53 49Z" stroke="#fffefa" stroke-width="4" fill="none"/>
<circle cx="32" cy="12" r="6" fill="#ffc354"/></svg>"""
CREDITS = f"""<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>专业画板 · 许可与源码</title>
<style>body{{margin:2em auto;padding:0 1em;max-width:42em;background:#faf7ef;color:#203e36;font:17px/1.8 system-ui}}a{{color:#245b86}}</style>
<h1>专业画板 · 许可与源码</h1>
<p>{NOTICE} 本页所述工具基于 <a href="https://github.com/Allen-Lofy/GeoSketch/tree/{REV}">GeoSketch 0.5.0</a>，由本站改编，非官方发布。</p>
<p>Copyright © 2026 Allen-Lofy。修改版按 <a href="LICENSE.txt">GNU AGPL v3 only</a> 发布，不提供担保。
请参阅<a href="LICENSE-ADDITIONAL.md">补充条款</a>和<a href="THIRD-PARTY-NOTICES.md">第三方声明</a>。</p>
<p><a download href="source.zip">免费下载完整对应源码及构建脚本</a></p>
<p>你画的图属于你。保存作品时，请把文件下载到自己的设备上。</p></html>"""
GUIDE = f"""GeoSketch v0.5.0 ({REV}) · AGPL-3.0-only
{NOTICE}
解压此包后，在同一目录保留 GeoSketch-main.zip。使用 unzip 解压该文件以保留符号链接。
按照 GeoSketch-main/web/README.md 准备 Swift 6.4.3 和配套的 Wasm SDK。
在 macOS 安装 Node.js 和 Python 3.9+，设置 GEOSKETCH_WASM_TOOLCHAIN，运行
(cd GeoSketch-main && zsh web/build.sh)
python3 scripts/geometry_studio.py --wasm GeoSketch-main/build/web-dist/geo.wasm --output studio
双击 studio/index.html 自动进入 offline.html，也可使用 HTTP 静态服务打开 studio/。上级目录 index.html 为返回入口。
也可以直接将上游相同版本发行包 GeoSketch-Windows-0.5.0.zip 放在当前目录，
运行 python3 scripts/geometry_studio.py --output studio，只提取其中的 site/geo.wasm。
"""

ENTRY = """    <a class="studio-entry" href="./studio/index.html" target="_blank" rel="noopener">打开专业画板 ↗</a>"""
MARKER = '  <!-- studio-entry -->'

def integrate(html):
    if ENTRY in html:
        return html
    if html.count(MARKER) != 1:
        raise ValueError('缺少专业画板入口标记')
    return html.replace(MARKER,ENTRY)

def stage(out):
    if sha256(SOURCE.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError('源码包与已核对的 v0.5.0 不一致')
    with ZipFile(SOURCE) as z:
        for entry in z.namelist():
            name = entry[len(PREFIX):]
            if entry.endswith('/') or name in ('web/vendor/mathlive','Resources/MathLive/editor.html','web/site/manifest.json'):
                continue
            if name.startswith('web/site/'):
                dest = out / name[len('web/site/'):]
            elif name.startswith('web/vendor/'):
                dest = out / name[len('web/'):]
            elif name.startswith('Resources/MathLive/'):
                dest = out / 'vendor/mathlive' / name[len('Resources/MathLive/'):]
            elif name in ('LICENSE','LICENSE-ADDITIONAL.md','THIRD-PARTY-NOTICES.md'):
                dest = out / ('LICENSE.txt' if name=='LICENSE' else name)
            else:
                continue
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(z.read(entry))
    page = out / 'index.html'
    html = page.read_text().replace('<html lang="zh-CN">','<html lang="zh-CN" data-build="hub-0.5.0">')
    html = html.replace('<link rel="manifest" href="manifest.json">','').replace('icon.png','icon.svg')
    html = html.replace('<body>', '<body>\n<!-- '+NOTICE+' -->'+BAR)
    html = html[:html.index('// 从磁盘直接打开')] + html[html.index('</script>',html.index('// 从磁盘直接打开')):]
    page.write_text(html.replace('GeoSketch','数学实验室 · 专业画板').replace('geosketch-appearance','hub-studio-appearance'))
    app = out / 'app.js'
    js = app.read_text().replace("const PRE = 'geosketch.'","const PRE = 'hub-studio.'")
    js = js.replace('geosketch-appearance','hub-studio-appearance').replace('已拷贝到 GeoSketch 内部','已拷贝到画板内部')
    app.write_text('// '+NOTICE+'\n'+js)
    with (out/'style.css').open('a') as f:
        f.write('\n/* '+NOTICE+' */\n'+STYLE)
    (out/'icon.svg').write_text(ICON)
    (out/'credits.html').write_text(CREDITS)
    with ZipFile(out/'source.zip','w') as src:
        src.write(SOURCE,SOURCE.name)
        src.write(__file__,'scripts/geometry_studio.py')
        src.writestr('BUILD.txt',GUIDE)
    for js in out.glob('*.js'):
        subprocess.run(['node','--input-type=module','--check'],input=js.read_bytes(),check=True)

def offline(out):
    """Adapt the pinned upstream single-file builder to our SVG and navigation."""
    with ZipFile(SOURCE) as src:
        builder = src.read(PREFIX+'web/single.py').decode()
    builder = builder[:builder.index('with tempfile.TemporaryDirectory()')] + builder[builder.index('wasm = base64.'):]
    builder = builder[:builder.index("rep('<link")] + builder[builder.index("rep('<link rel=\"stylesheet"):]
    builder = builder[:builder.index('h, k = re.subn')] + builder[builder.index("rep('<script src="):]
    builder = builder.replace("open(os.path.join(d, 'GeoSketch.html')", "open(os.path.join(d, 'offline.html')")
    subprocess.run(['python3','-c',builder,str(out)],check=True)

    import base64
    page = out/'offline.html'
    icon = 'data:image/svg+xml;base64,' + base64.b64encode((out/'icon.svg').read_bytes()).decode()
    html = page.read_text().replace('href="icon.svg"',f'href="{icon}"').replace('src="icon.svg"',f'src="{icon}"')
    module = html.split('<script type="module">',1)[1].split('</script>',1)[0]
    subprocess.run(['node','--input-type=module','--check'],input=module.encode(),check=True)
    page.write_text(html)
    # Insert only after bundling, so the offline copy cannot redirect to itself.
    index = out/'index.html'
    redirect = """<script>
if (location.protocol === 'file:') location.replace('./offline.html' + location.search + location.hash)
</script>"""
    index.write_text(index.read_text().replace('</head>',redirect+'\n</head>'))

def kernel(path):
    if path:
        data = path.read_bytes()
    else:
        if sha256(WINDOWS.read_bytes()).hexdigest() != 'be84a79e382297477d6cfa1738b28f3c22730b45bb7b4d1231ad8fb3ee05d51f':
            raise ValueError('请核对 v0.5.0 发行包版本')
        with ZipFile(WINDOWS) as win, ZipFile(SOURCE) as src:
            for f in ('app.js','host.js','index.html'):
                if win.read('GeoSketch/site/'+f) != src.read(PREFIX+'web/site/'+f):
                    raise ValueError('发行包与源代码不匹配 '+f)
            data = win.read('GeoSketch/site/geo.wasm')
    subprocess.run(['node','-e',"""
const m=new WebAssembly.Module(require('fs').readFileSync(0))
const names=WebAssembly.Module.exports(m).map(e=>e.name)
for(const key of ['boot','alloc','call','memory','_initialize','resize']){
  if(!names.includes(key)) throw Error('缺少内核接口 '+key)
}
"""],input=data,check=True)
    return data

if __name__ == '__main__':
    parser=ArgumentParser()
    parser.add_argument('--wasm',type=Path)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--check',action='store_true',help='仅检查源文件，不发布')
    args=parser.parse_args()
    if not args.check and not args.wasm and not WINDOWS.exists():
        parser.error('请在项目根目录放入 '+WINDOWS.name+'，或用 --wasm 提供已编译的内核')
    with TemporaryDirectory() as tmp:
        out=Path(tmp)
        stage(out)
        if args.check:
            print('已核对源码、网页模块和源码归档。尚未检查 WebAssembly。')
        else:
            (out/'geo.wasm').write_bytes(kernel(args.wasm))
            offline(out)
            target=args.output or TOPIC/'studio'
            if target.exists():
                raise SystemExit('输出目录已存在，请指定新的 --output 目录并核对差异')
            index = TOPIC/'index.html'
            if not args.output:
                updated = integrate(index.read_text())
            shutil.copytree(out,target)
            if not args.output:
                index.write_text(updated)
            print(target)
