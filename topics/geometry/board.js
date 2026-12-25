'use strict'
const $ = id => document.getElementById(id)
const board = $('board')
const examples = [
  ['底边 AB 不动，左右平移 C，面积会变吗？','拖动 C，让它沿同一条横线走。面积就是图形占了多少个小方格。',[[160,360],[480,360],[280,120]],[['三角形',0,1,2]]],
  ['圆变大时，直径是半径的几倍？','拖动 B。圆心 A 到圆边的距离叫半径。过圆心、两端都在圆边上的线段叫直径。',[[320,240],[480,240]],[['圆',0,1]]],
  ['拉长 AB，哪两段始终一样长？','拖动 A 或 B。空心点 C 把线段平分成两段，叫作中点。',[[120,320],[520,160],[0,1,'中点']],[['线段',0,1]]]
]
const tips = {
  移动:'拖动实心点，和它相连的图形会一起变。',点:'点一下画板，放一个点。',
  线段:'依次选两个端点。',直线:'依次选直线上的两个点。',三角形:'依次选三个顶点。',
  圆:'先选圆心，再选圆边上的一点。',中点:'选两个点，找出它们正中间的点。',
  量角:'依次选三个点，第二个点是角的顶点。',平行线:'先选两点确定方向，再选新直线经过的点。',
  垂线:'先选两点确定方向，再选一点画与原方向成直角的线。'
}
const prompts={
  点:'一个点能告诉我们什么位置？',线段:'两个端点离得越远，线段会怎样变？',
  直线:'直线向两头延伸，能找到尽头吗？',量角:'把角的两条边张开，角度会怎样变？',
  平行线:'两条平行线一直延长，会相交吗？',垂线:'两条互相垂直的直线相交，夹角是多少度？'
}
const names = Object.keys(tips).filter(name=>name!=='移动')
const label = i => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i%26] + (Math.floor(i/26)||'')
const dist = ([x,y],[u,v]) => Math.hypot(x-u,y-v)
const fmt = n => String(+n.toFixed(2))
const snap = ([x,y]) => [Math.min(600,Math.max(40,Math.round(x/40)*40)),Math.min(440,Math.max(40,Math.round(y/40)*40))]
const scene = ex => ({ex,points:structuredClone(examples[ex][2]),shapes:structuredClone(examples[ex][3])})
// 默认切换到新工具的示例。只有明确勾选叠加作图时才跨工具保留画布。
const samples = {
  三角形:()=>scene(0), 圆:()=>scene(1), 中点:()=>scene(2),
  点:[[320,240]], 线段:[[160,320],[480,160]], 直线:[[160,320],[480,160]],
  量角:[[320,120],[200,320],[480,320]], 平行线:[[120,320],[440,240],[240,120]],
  垂线:[[120,320],[520,320],[320,120]]
}
function sample(name){
  const data=samples[name]
  if(typeof data==='function') return data()
  const points=structuredClone(data)
  return {ex:0,sample:name,points,shapes:name==='点'?[]:[[name,...points.keys()]]}
}
function sampleName(){
  return state.sample || ['三角形','圆','中点'][state.ex]
}
let state = scene(0), tool='三角形', moving=true, pending=[], before=null
let previousTool=tool, previousMoving=moving
let cursor=[320,240], grab=null, keyboard=false
const past=[], future=[]
function begin(){
  if(!before){before=structuredClone(state);previousTool=tool;previousMoving=moving}
}
function commit(){
  if(before && JSON.stringify(before)!==JSON.stringify(state)){
    if(grab!==null) state.edited=true
    past.push({state:before,tool:previousTool,moving:previousMoving})
    if(past.length>100) past.shift()
    future.length=0
  }
  before=null; pending=[]; grab=null
  render()
}
function cancel(){
  if(before) state=before
  before=null; pending=[]; grab=null
  $('notice').textContent=''
  render()
}
function replace(next,nextTool=tool,drag=moving){
  cancel()
  begin()
  state=next
  tool=nextTool
  moving=drag
  commit()
}
function explore(next){
  $('overlay').checked=false
  replace(next,next.sample || ['三角形','圆','中点'][next.ex],true)
}
function historyStep(from,to){
  if(before){cancel();return}
  if(from.length){
    to.push({state,tool,moving})
    const snapshot=from.pop()
    state=snapshot.state
    tool=snapshot.tool
    moving=snapshot.moving
    render()
  }
}
function positions(){
  const coords=[]
  for(const [x,y,kind] of state.points){
    coords.push(kind ? coords[x].map((v,i)=>(v+coords[y][i])/2) : [x,y])
  }
  return coords
}
function draw(){
  const pts=positions(), measures=[], current=[]
  const measure=(kind,text)=>(kind===tool ? current : measures).push(text)
  let svg='<defs><pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#c3d6dc" stroke-width="2"/></pattern></defs><rect width="640" height="480" fill="url(#grid)"/>'
  const line=(a,b,color='#245b86')=>{svg+='<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="4"/>'}
  for(const [kind,...ids] of state.shapes){
    const [a,b,c]=ids.map(i=>pts[i]), title=kind+' '+ids.map(label).join('')
    const r=dist(a,b), dx=b[0]-a[0], dy=b[1]-a[1]
    if(kind==='三角形'){
      svg+='<polygon points="'+[a,b,c].join(' ')+'" stroke="#245b86" stroke-width="4" fill="#accfe7" fill-opacity=".5"/>'
      const area=Math.abs(dx*(c[1]-a[1])-dy*(c[0]-a[0]))/3200
      measure(kind,title+' · 面积 '+fmt(area)+' 平方格，周长 '+fmt((r+dist(b,c)+dist(a,c))/40)+' 格')
      if(r){
        const t=((c[0]-a[0])*dx+(c[1]-a[1])*dy)/(r*r)
        svg+='<g stroke-dasharray="7 6">'
        line(c,[a[0]+t*dx,a[1]+t*dy],'#a44322')
        svg+='</g>'
      }
    }else if(kind==='圆'){
      svg+='<circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+r+'" fill="#efc769" fill-opacity=".3" stroke="#99641d" stroke-width="4"/>'
      line(a,b)
      measure(kind,'圆心 '+label(ids[0])+' · 半径 '+fmt(r/40)+' 格，直径 '+fmt(r/20)+' 格，面积 '+fmt(Math.PI*(r/40)**2)+' 平方格')
    }else if(kind==='量角'){
      line(a,b); line(b,c)
      const u=c[0]-b[0],v=c[1]-b[1]
      measure(kind,'∠'+ids.map(label).join('')+' '+(r && dist(b,c)?fmt(Math.atan2(Math.abs(dx*v-dy*u),-dx*u-dy*v)*180/Math.PI)+'°':'请分开重合的点'))
    }else if(kind==='线段'){
      line(a,b); measure(kind,title+' · '+fmt(r/40)+' 格')
    }else if(r){
      const [x,y]=c||a, [u,v]=kind==='垂线'?[-dy,dx]:[dx,dy]
      const k=900/r
      if(c) line(a,b,'#986431')
      line([x-u*k,y-v*k],[x+u*k,y+v*k])
      measure(kind,title)
    }else measure(kind,title+' · 请分开重合的点')
  }
  const scale=Math.max(1,640/(board.clientWidth||640)*.6)
  pts.forEach(([x,y],i)=>{
    const [a,b,mid]=state.points[i]
    if(mid) measure('中点','中点 '+label(i)+' · '+label(a)+label(i)+' = '+label(i)+label(b)+' = '+fmt(dist(pts[a],pts[b])/80)+' 格')
    const color=mid?'#245b86':'#a33f23'
    svg+='<circle cx="'+x+'" cy="'+y+'" r="'+10*scale+'" fill="'+(mid?'white':color)+'" stroke="'+color+'" stroke-width="3"/>'
    svg+='<text x="'+x+'" y="'+(y<60?y+37*scale:y-16*scale)+'" text-anchor="middle" font-family="system-ui" font-size="'+24*scale+'" font-weight="bold" stroke="#fffefa" stroke-width="5" paint-order="stroke" fill="#203e36">'+label(i)+'</text>'
    if(pending.includes(i)||grab===i) svg+='<circle cx="'+x+'" cy="'+y+'" r="19" stroke="#203e36" fill="none" stroke-width="3"/>'
  })
  if(keyboard) svg+='<path transform="translate('+cursor.join(' ')+')" d="M-20 0H20M0 -20V20" stroke="#203e36" stroke-width="4"/>'
  if(tool==='点' && pts.length) current.push('共 '+pts.length+' 个点')
  if(pending.length){
    const first=label(pending[0])
    current.unshift(tool==='圆'?'圆心 '+first+' · 再选圆边上的一点。':tool+' · 已选 '+pending.map(label).join('、'))
  }
  measures.unshift(...current)
  board.innerHTML=svg
  $('values').replaceChildren(...(measures.length?measures:['画好图形后，这里会显示测量结果。']).map(s=>{
    const p=document.createElement('p');p.textContent=s;return p
  }))
}
function render(){
  $('move').setAttribute('aria-pressed',moving)
  $('draw').setAttribute('aria-pressed',!moving)
  board.style.cursor=moving?'grab':'crosshair'
  $('reset').textContent='恢复示例'
  const lesson=examples[state.ex]
  const ownDrawing=state.custom || tool!==sampleName()
  $('question').textContent=moving
    ? ownDrawing?'拖动一个点，哪些地方会变？':state.sample?prompts[state.sample]:lesson[0]
    : '画一画 · '+tool
  const progress=pending.length?' 已选 '+pending.map(label).join('、')+'。按 Esc 或点当前图形取消。':''
  $('hint').textContent=moving
    ? ownDrawing || state.sample ? tips.移动 : lesson[1]
    : tips[tool]+progress
  $('undo').disabled=!past.length&&!before
  $('redo').disabled=!future.length||!!before
  for(const btn of $('tools').children) btn.setAttribute('aria-pressed',btn.textContent===tool)
  draw()
}
function select(p){
  $('notice').textContent=''
  let i=positions().findIndex((q,j)=>dist(q,p)<Math.min(30,Math.max(18,640*15/board.clientWidth)) && (!moving||!state.points[j][2]))
  if(moving){
    if(i>=0){begin();grab=i;draw()}
    else $('notice').textContent='请选一个实心点。'
    return
  }
  if(i<0) i=positions().findIndex(q=>dist(q,snap(p))<1)
  if(i>=0 && pending.includes(i)){ $('notice').textContent='请选另一个点。';return }
  begin()
  state.custom=true
  if(i<0) i=state.points.push(snap(p))-1
  pending.push(i)
  const count=tool==='点'?1:['圆','线段','直线','中点'].includes(tool)?2:3
  if(pending.length<count){render();return}
  if(tool==='中点') state.points.push([...pending,'中点'])
  else if(tool!=='点') state.shapes.push([tool,...pending])
  commit()
}
for(const name of names){
  const btn=document.createElement('button');btn.textContent=name
  btn.onclick=()=>{
    cancel()
    if($('overlay').checked){
      tool=name
      moving=false
      render()
    }else if(name!==tool){
      replace(sample(name),name,true)
    }
  }
  $('tools').append(btn)
}
function changeAction(drag){
  cancel()
  moving=drag
  render()
}
$('move').onclick=()=>changeAction(true)
$('draw').onclick=()=>changeAction(false)
$('overlay').onchange=()=>{
  if($('overlay').checked) changeAction(false)
  else replace(sample(tool),tool,true)
}
$('reset').onclick=()=>replace(sample(tool),tool,true)
$('clear').onclick=()=>replace({ex:state.ex,custom:true,points:[],shapes:[]},tool,false)
$('undo').onclick=()=>historyStep(past,future)
$('redo').onclick=()=>historyStep(future,past)
function locationOnBoard(e){
  const r=board.getBoundingClientRect()
  return [(e.clientX-r.left)*640/r.width,(e.clientY-r.top)*480/r.height]
}
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  if(grab!==null) cancel()
  board.focus({preventScroll:true})
  keyboard=false
  board.setPointerCapture(e.pointerId)
  select(locationOnBoard(e))
}
board.onpointermove=e=>{
  if(grab!==null&&board.hasPointerCapture(e.pointerId)){
    state.points[grab]=snap(locationOnBoard(e));draw()
  }
}
board.onpointerup=e=>{if(e.isPrimary&&grab!==null)commit()}
board.onpointercancel=()=>cancel()
board.onfocus=()=>{keyboard=true;draw()}
board.onblur=()=>{keyboard=false;if(grab!==null)cancel();else draw()}
board.onkeydown=e=>{
  const d={ArrowUp:[0,-40],ArrowDown:[0,40],ArrowLeft:[-40,0],ArrowRight:[40,0]}[e.key]
  if(d){
    e.preventDefault();keyboard=true
    cursor=snap(cursor.map((v,i)=>v+d[i]))
    if(grab!==null) state.points[grab]=cursor
    draw()
  }else if(e.key==='Enter'){e.preventDefault();if(grab!==null)commit();else select(cursor)}
  else if(e.key==='Escape')cancel()
}
const key='hub.geometry.v1'
$('save').onclick=()=>{
  if(before){$('notice').textContent='请先完成作图或取消选点。';return}
  try{localStorage.setItem(key,JSON.stringify(state));$('notice').textContent='已保存到本机浏览器。'}
  catch{$('notice').textContent='无法保存，请检查浏览器存储权限。'}
}
$('load').onclick=()=>{
  try{
    const entry=JSON.parse(localStorage.getItem(key))
    if(!entry){$('notice').textContent='还没有存图。';return}
    if((entry.sample && !Object.hasOwn(samples,entry.sample))||!Number.isInteger(entry.ex)||!examples[entry.ex]||!entry.points.every(([a,b,m],i)=>m?
      [a,b].every(j=>Number.isInteger(j)&&j>=0&&j<i):[a,b].every(Number.isFinite))||
      !entry.shapes.every(([k,...ids])=>names.includes(k)&&ids.length===(['线段','圆','直线'].includes(k)?2:3)&&ids.every(j=>Number.isInteger(j)&&j>=0&&j<entry.points.length))) throw Error()
    entry.edited=true
    explore(entry)
  }catch{$('notice').textContent='存图无法读取。'}
}
$('export').onclick=()=>{
  if(before){$('notice').textContent='请先完成作图或取消选点。';return}
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(board)],{type:'image/svg+xml'}))
  link.download='几何画板.svg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
window.addEventListener('resize',draw)
render()
