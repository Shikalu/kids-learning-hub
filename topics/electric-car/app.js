const $=id=>document.getElementById(id)
const chapters=['看整车','拆零件','转齿轮','接电路','量尺寸','查故障','装小车']
const parts=[
  ['车壳','Body','像一件外衣，罩住里面的零件。试试把它变透明。'],
  ['底盘','Chassis','托住电池、电机和车轴，让它们待在合适的位置。'],
  ['车轮','Wheel','后轮推地，地面也推车。小车往前走时，前轮跟着滚动。'],
  ['车轴','Axle','穿过车轮的杆子。大齿轮和后轮固定在同一根轴上，一起转。'],
  ['齿轮','Gear','边缘有一圈小牙。两排牙交错咬住，一个就能带着另一个转。'],
  ['电机','Motor','也叫马达。接通电路，它就能把电能变成转动，带动小齿轮。'],
  ['电池','Battery','给小车提供电能。找找看，两节电池的凸头朝着同一个方向吗？'],
  ['开关','Switch','像一座能抬起的小桥。桥接上了，电流才有路走。'],
  ['导线','Wire','把电池、开关和电机连成一圈。少接一头，电流就过不去了。']
]
const lessons=[
 ['谁在推着车轮转？','点一下「启动」，看看轮子。再把车壳藏起来，找一找是谁在带动后轮。'],
 ['零件藏在哪儿？','拖动滑杆拆开小车。关闭标注可看零件原来的位置。选中电机，再点「看电机里面」。'],
 ['谁转得更快？','齿轮的牙咬在一起，叫作啮合。白弧显示这一圈转过的距离。盯住深色齿上的白点，数数小齿轮转几圈，大齿轮才转一圈？'],
 ['电怎样变成转动？','从电池出发，经过开关和电机，再回到电池，这条完整的路叫闭合电路。接好线，合上开关，再去看电机里面。'],
 ['从不同方向能量出什么？','换个方向看小车。移动尺子，把 0 对准左边的虚线，再读右边的刻度。'],
 ['车轮怎么不转了？','先看电机上的小齿轮。它还在转吗？猜一猜问题出在哪儿，再试着修好它。'],
 ['轮到你来造车了','先在图上练习。拿到实物后，和大人一起按套件说明组装，最后再装电池。']
]
const steps=['把零件摆好，找到托住大家的底盘。','认出红色和深色的导线，先别装电池。','找到电机、开关和电池盒，对照安装位置。','看好齿轮和车轴的位置，让两排齿刚好咬住。','把车轮装在轴的两端，看看能不能顺畅地转动。','盖好车壳。试车前，再检查一次零件是否牢固。']
const questions=[
  ['藏起车壳，找一找电池和电机。','电机和车轮隔着一段距离，谁把转动传过去？','打开「动力去哪儿？」，每次先猜下一个会亮出来的零件。'],
  ['找出四个轮子和两根车轴。','哪根车轴上有大齿轮？','把图合上，再从车底看一遍。还能找到它吗？'],
  ['看白点，找出转得快的齿轮。','小齿轮转一圈，为什么大齿轮只转了一部分？','换成 24 齿，转两圈。再换成 36 齿，转两圈。哪一次大齿轮转得更远？'],
  ['指出电池、开关和电机。','为什么开关合上了，拔掉导线还是不转？','试着换向。电池没动，电机两端的 A 和 B 有什么变化？'],
  ['找出尺子上的 0 和 1。','从刻度 2 量到 8，有多长？','量一量家里小车的轴距。和图里的车相差多少？'],
  ['找一找电机轴上的小齿轮。','轮子停了，小齿轮还转着，说明什么？','换一道挑战。说说你会先检查哪里，为什么？'],
  ['按图找齐零件。','如果车轮碰到车身，转起来会怎样？','装好实物后，给家人讲讲从合上开关到小车前进，中间发生了什么。']
]
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
let chapter=0,step=0,running=false,closed=false,wire=true,reverse=false,fault=0,slow=false,diagramMode=false
let animation=0,last=0
const state={phase:0,split:0,cover:0,focus:-1,turn:0,roll:0,active:false,broken:false,gearView:false}
const car=buildCar($('model'),id=>{
  if(!viewer.open){expand();return}
  if(pathIndex>=0)return
  if(chapter<2&&id!==undefined){
    if(state.clean)cleanView(false)
    select(id)
  }
},paintLabels)
const button=(id,text,cls='')=>'<button id="'+id+'" class="'+cls+'">'+text+'</button>'
const action=(id,fn)=>$(id).onclick=fn
const note=(heading,body)=>'<div class="note"><b>'+heading+'</b><br>'+body+'</div>'
// Place labels in two ordered columns, keeping the touch targets apart.
const insideMotor=[
  ['输出轴','从电机里伸出来的杆，带着小齿轮转。'],
  ['转子','中间会转的部分。铜线绕成线圈，通电时受到磁场的作用。'],
  ['磁铁','上下两块磁铁提供磁场。电机转起来时，它们留在原地。'],
  ['换向器','两片分开的铜片跟着转子转，每半圈交换接触的电刷。'],
  ['电刷','两块固定的小触头，贴着转动的铜片，把电流引进和引出线圈。'],
  ['外壳','装着磁铁，保护里面的零件。合起来后，图里把它画成透明的。']
]
function paintLabels(points,w,h,arranged,motorLabels=false){
  const labels=motorLabels?insideMotor:parts
  const layer=$('labels')
  layer.hidden=!points.length
  if(!points.length)return
  const compact=w<570||h<330
  const start=state.clean?21:h<300?57:76,end=h-(state.clean||h<300?22:54)
  const slots=Math.max(1,1+Math.floor((end-start)/36))
  points.sort((a,b)=>a.x-b.x)
  if(points.length>slots*2)points=points.slice(0,slots).concat(points.slice(-slots))
  // The default exploded pose leaves two lanes between the four wheels.
  const preset=arranged&&points.length===9
  const split=preset?4:Math.ceil(points.length/2)
  const order=[0,5,2,4,8,6,7,1,3]
  const row=id=>points.find(p=>p.id===id).y
  const routes=preset?[
    row(0),row(1)+.43*(row(3)-row(1)),row(2),row(3)-.22*(row(3)-row(1)),
    (row(2)+row(4))*.5,(row(0)+row(2))*.5,row(6)-7,row(7),
    row(8)
  ]:[]
  if(preset)points.sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
  let lines=''
  const buttons=[]
  for(const [side,list] of [points.slice(0,split),points.slice(split)].entries()){
    if(!preset)list.sort((a,b)=>a.y-b.y)
    // Reserve room for later labels before placing the first one.
    const baseline=list.map(({id,y})=>preset?routes[id]:y)
    for(let i=baseline.length-2;i>=0;i--)baseline[i]=Math.min(baseline[i],baseline[i+1]-36)
    let prev=start-36
    list.forEach(({x,y,id},index)=>{
      const target=baseline[index]
      const ty=Math.max(prev+36,Math.min(target,end-36*(list.length-index-1)))
      prev=ty
      const tx=side?w-6:6,edge=tx+(side?-1:1)*(compact?30:64)
      const bend=edge+(x-edge)*([1,3,4,5,8].includes(id)?.78:.58)
      const mid=preset?' H'+bend:''
      lines+='<path d="M'+edge+' '+ty+mid+' L'+x+' '+y+'" fill="none" stroke="#40665e" stroke-width="1.3"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="#b84423" stroke="white" stroke-width="1.6"/>'
      buttons.push({id,ty,side})
    })
  }
  const key=(motorLabels?'motor':'car')+buttons.map(b=>b.id).join(',')+compact
  if(layer.dataset.key!==key){
    layer.dataset.key=key
    layer.innerHTML='<svg aria-hidden="true"></svg>'+buttons.map(({id})=>'<button aria-label="查看'+labels[id][0]+'" data-part="'+id+'">'+(id+1)+(compact?'':' '+labels[id][0])+'</button>').join('')
  }
  layer.firstElementChild.innerHTML=lines
  buttons.forEach(({id,ty,side},i)=>{
    const b=layer.children[i+1]
    b.style.cssText='top:'+ty+'px;'+(side?'right':'left')+':6px'
    b.setAttribute('aria-pressed',id===(motorLabels?state.detail:state.focus))
  })
}
$('labels').onclick=e=>{
  const id=e.target.dataset.part
  if(id===undefined)return
  if(state.motorView){state.describeMotor(Number(id));return}
  if(state.clean)cleanView(false)
  select(Number(id))
}
const pathSteps=[
  [6,'电池提供电能，电流要有一条完整的路。'],
  [7,'合上开关，电流经过导线和电机，回到电池。'],
  [5,'电机的轴开始旋转，带动轴上的小齿轮。'],
  [4,'小齿轮推着大齿轮的牙，两个齿轮反向转动。'],
  [3,'大齿轮固定在后轴上，它们一起转。'],
  [2,'后轮向后推地，地面向前推车。前轮跟着滚动。']
]
let pathIndex=-1
function trace(index){
  pathIndex=index
  const tracing=index>=0
  state.focus=tracing?pathSteps[index][0]:-1
  state.cover=tracing?2:0
  $('trace').textContent=tracing?'下一步 →':'动力去哪儿？'
  $('endTrace').hidden=!tracing
  for(const id of ['run','advance','speed','hide','cover','explode'])$(id).hidden=tracing||(id==='speed'&&reduced)
  $('cover').textContent='透明车壳'
  $('hide').textContent='藏起车壳'
  $('info').innerHTML=tracing?note(parts[state.focus][0],pathSteps[index][1]):''
  document.querySelectorAll('.parts button').forEach((b,i)=>b.setAttribute('aria-pressed',i===state.focus))
  car.view(index===3?'side':index===4?'bottom':'view')
  slow=tracing
  $('speed').setAttribute('aria-pressed',slow)
  power(index>0)
  $('advance').hidden=!reduced||!state.active
  if(tracing&&index===pathSteps.length-1)$('trace').textContent='看整车运行'
}
const viewer=$('viewer'),lab=$('lab')
function notes(show){
  $('reading').classList.toggle('shown',show)
  $('notes').setAttribute('aria-expanded',show)
  $('notes').textContent=show?'收起讲解':'看讲解'
}
function expand(){
  if(viewer.open)return
  viewer.append(lab)
  viewer.showModal()
  $('exit').focus({preventScroll:true})
  draw()
}
function cleanView(on){
  state.clean=on
  viewer.classList.toggle('clean',on)
  $('clean').setAttribute('aria-pressed',on)
  $('clean').textContent=on?'显示工具':'只看图'
  if(on)notes(false)
  draw()
}
action('clean',()=>cleanView(!state.clean))
viewer.onclose=()=>{
  cleanView(false)
  viewer.after(lab)
  notes(false)
  draw()
  $('expand').focus({preventScroll:true})
}
action('exit',()=>viewer.close())
action('expand',expand)
action('notes',()=>notes(!$('reading').classList.contains('shown')))
$('chapters').innerHTML=chapters.map((name,i)=>'<option value="'+i+'">0'+(i+1)+' '+name+'</option>').join('')
$('chapters').onchange=e=>enter(+e.target.value)
$('diagram').onclick=expand
$('model').addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();expand()}
})
function caption(){
  const el=$('caption')
  let text=''
  if(chapter<2&&state.focus>=0){
    const [name,en,desc]=parts[state.focus]
    text=name+' · '+en+'　'+desc
  }else if(chapter===2)text=state.teeth+' 齿 · '+$('counts')?.textContent
  else if(chapter===6)text=steps[step]
  else if(chapter===4)text=$('ruler')?.getAttribute('aria-valuetext')
  else if(chapter===3)text=''
  else if(chapter===5)text=$('hint').textContent
  if(pathIndex>=0)text=(pathIndex+1)+' / 6　'+pathSteps[pathIndex][1]
  if((!viewer.open&&pathIndex<0)||!text)text=''
  if(el.textContent!==text)el.textContent=text
  el.hidden=!text
}

const nav=document.querySelector('nav')
nav.innerHTML=chapters.map((name,i)=>'<button data-i="'+i+'"><span>0'+(i+1)+'</span>'+name+'</button>').join('')
nav.onclick=e=>{const b=e.target.closest('button');if(b)enter(+b.dataset.i)}
$('tools').onclick=e=>{if(e.target.tagName==='BUTTON')car.view(e.target.id)}
action('next',()=>{enter((chapter+1)%7);if(!viewer.open)nav.scrollIntoView({block:'start'})})
function select(id){
  if(pathIndex>=0)trace(-1)
  if(viewer.open)notes(false)
  car.view('view')
  state.focus=state.focus===id?-1:id
  if(state.focus===0){
    state.cover=0
    if($('cover')){$('cover').textContent='透明车壳';$('hide').textContent='藏起车壳'}
  }
  document.querySelectorAll('.parts button').forEach((b,i)=>b.setAttribute('aria-pressed',i===state.focus))
  $('info').innerHTML=state.focus<0?'':note(parts[id][0]+' · '+parts[id][1],parts[id][2])
  $('inspect').hidden=state.focus<4
  $('inspect').textContent=id===4?'去拨齿轮':id===5?'看电机里面':'试试接线'
  draw()
}
function move(n){
  if(state.active)state.phase=(state.phase+Math.abs(n)*.45)%1
  state.turn+=n
  if(!state.broken)state.roll+=n*12/state.teeth
}
function draw(){
  const motion=!state.active?'停下观察':reduced?'分步运行':slow?'慢动作':'运行中'
  if($('motion').textContent!==motion)$('motion').textContent=motion
  if(chapter<3){
    const hint=chapter===2?'沿红色小轮边缘拨动 · 拖空白处转视角':viewer.open?'拖动旋转 · 双指缩放'+(chapter<2?' · 点零件看说明':''):'拖动旋转 · 点图全屏查看'
    if($('hint').textContent!==hint)$('hint').textContent=hint
  }
  if(chapter<2&&$('inspect'))$('inspect').hidden=state.focus<4||pathIndex>=0
  if($('backToCar'))$('backToCar').hidden=state.focus<0||pathIndex>=0
  state.connected=wire
  state.switchClosed=chapter===3?closed:state.active||chapter===5
  state.current=wire&&state.active
  state.path=pathIndex
  car.draw(state)
  if(chapter===3&&$('rotor'))$('rotor').setAttribute('transform','rotate('+(-state.turn*360)+' '+state.rotorCenter+')')
  if(chapter===2&&$('counts')){
    const input=state.turn,output=(state.idlers===1?1:-1)*state.roll
    const count=n=>(n<0?'↻ ':n>0?'↺ ':'')+Math.abs(+n.toFixed(2))+' 圈'
    $('counts').textContent='小轮 '+count(input)+' · 大轮 '+count(output)
  }
  caption()
}
function tick(time){
  if(!running)return
  move(Math.min((time-last)/1000,.06)*(slow?.24:1.4)*(reverse?-1:1))
  last=time;draw();animation=requestAnimationFrame(tick)
}
function power(on){
  cancelAnimationFrame(animation)
  state.active=on;running=on&&!reduced&&!state.paused
  if(running){last=performance.now();animation=requestAnimationFrame(tick)}
  else if(on&&chapter!==3)move((reverse?-1:1)*.2)
  if($('run'))$('run').textContent=on?'暂停':'启动'
  if($('advance'))$('advance').hidden=chapter===0?running||!on:!reduced||!on
  draw()
}
function enter(i,teeth=36,initialView='symbol'){
  power(false)
  pathIndex=-1
  state.labels=i===1
  $('labels').hidden=true
  notes(false)
  $('chapters').value=i
  if(state.clean)cleanView(false)
  chapter=i;step=0;slow=reverse=closed=diagramMode=false;fault=0;wire=true
  Object.assign(state,{nudge:null,detail:-1,motorView:false,openMotor:false,phase:0,paused:false,idlers:0,links:null,reversed:false,teeth,turn:0,roll:0,focus:-1,split:i===1||i===6?100:0,cover:[2,3,4,5].includes(i)?2:0,gearView:i===2})
  state.broken=false
  car.view(i===2?'side':i===5?'bottom':'view')
  Array.from(nav.children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
  const intro='<small class="kicker">0'+(i+1)+'　/　'+chapters[i]+'</small><h2>'+lessons[i][0]+'</h2><p>'+lessons[i][1]+'</p><div id="extra"></div>'
  $('lesson').innerHTML=intro+'<details class="questions"><summary>一起想一想</summary>'+questions[i].map((q,j)=>'<p><b>'+['找一找','说一说','试一试'][j]+'</b>　'+q+'</p>').join('')+'</details>'
  $('next').textContent=i===6?'回到整车　↺':'下一站　'+chapters[i+1]+' →'
  $('hint').textContent=i<2?'拖动旋转 · 点图放大后选零件':'拖动旋转 · 点击全屏看图'
  diagram(false)
  const c=$('controls'),extra=$('extra')
  c.innerHTML=''
  if(i<2){
    extra.innerHTML='<div class="parts">'+parts.map(([name],j)=>button('p'+j,(j+1)+' '+name)).join('')+'</div><div id="info" aria-live="polite"></div>'
    parts.forEach((_,j)=>action('p'+j,()=>select(j)))
  }
  $('motion').hidden=i!==0
  if(i===0){
    c.innerHTML=button('run','启动','primary')+button('advance','走一步')+button('speed','慢动作')+button('cover','透明车壳')+button('hide','藏起车壳')+button('explode','拆开看看 →')+button('trace','动力去哪儿？')+button('endTrace','回到整车')+button('backToCar','看全部')+button('inspect','看电机里面','primary')
    $('endTrace').hidden=true
    action('backToCar',()=>{if(state.focus>=0)select(state.focus);car.view('view')})
    action('trace',()=>{
      if(pathIndex===pathSteps.length-1){trace(-1);power(true)}
      else trace(pathIndex+1)
    })
    action('endTrace',()=>trace(-1))
    $('advance').hidden=true
    action('run',()=>power(!state.active))
    $('speed').hidden=reduced
    action('speed',()=>{
      slow=!slow
      $('speed').setAttribute('aria-pressed',slow)
      if(!state.active)power(true)
    })
    action('advance',()=>{if(state.active){move(.2);draw()}})
    for(const [id,v] of [['cover',1],['hide',2]])action(id,()=>{
      state.cover=state.cover===v?0:v
      if(state.focus>=0)select(state.focus)
      $('cover').textContent=state.cover===1?'恢复车壳':'透明车壳'
      $('hide').textContent=state.cover===2?'装回车壳':'藏起车壳';draw()
    })
    action('explode',()=>{enter(1);slide(0);animateSplit(100)})
  }
  if(i===1){
    c.innerHTML=button('join','合上')+'<input id="range" type="range" aria-label="拆解程度" value="100"><output id="value">100%</output>'+button('open','拆开','primary')+button('mark','标注')+button('clearFocus','看全部')+button('inspect','看电机里面','primary')
    $('mark').setAttribute('aria-pressed',true)
    action('mark',()=>{state.labels=!state.labels;$('mark').setAttribute('aria-pressed',state.labels);draw()})
    action('clearFocus',()=>{if(state.focus>=0)select(state.focus);car.view('view')})
    $('range').oninput=e=>{cancelAnimationFrame(animation);slide(+e.target.value)}
    action('join',()=>animateSplit(0));action('open',()=>animateSplit(100))
  }
  if(i<2){
    const inspect=$('inspect')
    inspect.hidden=true
    inspect.onclick=()=>{
      if(state.focus===4)enter(2)
      else enter(3,36,state.focus===5?'motor':'board')
    }

  }
  if(i===2){
    c.innerHTML=button('one','小齿轮转一圈','primary')+button('tooth','推一个齿')+button('detach','分开齿轮')+button('changeGear',teeth===36?'换成 24 齿':'换成 36 齿')+button('addGear','加中间轮')+button('reset','重来')
    extra.innerHTML=note('12 齿带动 36 齿','<output id="counts"></output>')+'<p id="why">试着连按三次。两个齿轮的转向一样吗？</p><details><summary>为什么是三圈？</summary>小齿轮转一圈，推过 12 个齿。12 + 12 + 12 = 36，大齿轮正好转一圈，方向相反。</details>'
    if(teeth===24)extra.innerHTML=note('12 齿带动 24 齿','<output id="counts"></output>')+'<p id="why">小齿轮转两圈，能把大齿轮推几圈？</p><details><summary>看看答案</summary>12 + 12 = 24，大齿轮正好转一圈。</details>'
    extra.innerHTML+='<details><summary>慢一点有什么好处？</summary>同样的小齿轮带动更大的齿轮，大齿轮转得更慢，却更有转劲。这种转动的劲叫扭矩。实际齿轮相互摩擦，会损失一点能量。</details>'
    const gearButton=$('addGear')
    gearButton.textContent='加中间轮'

    function gearHint(){
      const direction=state.idlers===1?'相同':'相反'
      $('why').textContent=state.broken?'转动红轮，看看大齿轮还能跟着转吗？':
        '现在有 '+(2+state.idlers)+' 个齿轮，头尾转向'+direction+'。中间轮改变方向，不改变头尾的圈数比。'
    }
    gearButton.onclick=()=>{
      if($('one').disabled)return
      state.idlers=(state.idlers+1)%3
      state.turn=state.roll=0
      gearButton.textContent=['加中间轮','再加一个','去掉中间轮'][state.idlers]
      gearHint();car.view('side');draw()
    }
    state.nudge=delta=>{
      if($('one').disabled)return
      move(delta);draw()
    }
    action('changeGear',()=>{
      const count=state.idlers
      enter(2,teeth===36?24:36)
      for(let j=0;j<count;j++)$('addGear').onclick()
    })
    function spinGear(turns,duration){
      const start=performance.now(),a=state.turn,b=state.roll
      $('one').disabled=$('tooth').disabled=$('detach').disabled=true
      function spin(t){
        const p=reduced?1:Math.max(0,Math.min(1,(t-start)/duration))
        const delta=turns*(turns===1?p:p*p*(3-2*p))
        state.turn=a+delta
        state.roll=b+(state.broken?0:delta*12/teeth)
        draw()
        if(p<1)animation=requestAnimationFrame(spin)
        else $('one').disabled=$('tooth').disabled=$('detach').disabled=false
      }
      spin(start)
    }
    action('tooth',()=>spinGear(1/12,550))
    action('one',()=>spinGear(1,1500))
    action('detach',()=>{
      state.broken=!state.broken
      $('detach').textContent=state.broken?'接回齿轮':'分开齿轮'
      if(!state.broken)state.turn=Math.round((state.turn-state.roll*teeth/12)*12)/12+state.roll*teeth/12
      gearHint();draw()
    })
    action('reset',()=>enter(2,teeth))
  }
  if(i===3)circuit(initialView)
  if(i===4)measure()
  if(i===5)diagnose()
  if(i===6){
    c.innerHTML=button('prev','上一步')+button('forward','下一步','primary')
    function assembly(){
      $('prev').disabled=step===0
      $('forward').textContent=step===5?'去试车 →':'下一步'
      extra.innerHTML=note('第 '+(step+1)+' 步 / 6',steps[step])
      animateSplit(100-step*20)
    }
    action('prev',()=>{step--;assembly()});action('forward',()=>{if(step===5)enter(0);else{step++;assembly()}})
    assembly()
  }
  draw()
}
function slide(n){
  state.split=n
  if($('range')){$('range').value=n;$('value').textContent=n+'%'}
  draw()
}
function animateSplit(end){
  cancelAnimationFrame(animation)
  const start=performance.now(),from=state.split
  function frame(t){
    const p=reduced?1:Math.min(1,(t-start)/(300+Math.abs(end-from)*14))
    slide(Math.round(from+(end-from)*p))
    if(p<1)animation=requestAnimationFrame(frame)
  }
  frame(start)
}
function diagram(on){
  if(on)$('labels').hidden=true
  $('tools').hidden=$('model').hidden=on
  $('diagram').hidden=!on
  $('diagram').innerHTML=''
}
const svg=(label,content)=>'<svg viewBox="0 0 380 270" role="img" aria-label="'+label+'" fill="#203e36" font-size="17" text-anchor="middle">'+content+'</svg>'
function symbol(on){
    $('diagram').innerHTML=svg(state.status,`
      <g stroke="#254d44" stroke-width="4" fill="none" stroke-linejoin="round">
      <path d="M153 211H62V161 M62 ${state.links[0]?161:125}V60H143 M211 60H238 M${state.links[1]?238:274} 60H300V91 M300 157V211H260 M${state.links[2]?260:224} 211H175"/>
      <path stroke="#a43d23" d="M143 60L211 ${closed?60:28}"/>
      <circle cx="143" cy="60" r="5"/><circle cx="211" cy="60" r="5"/>
      <path d="M153 184V238 M175 197V225"/>
      <circle cx="300" cy="124" r="33" fill="#fffdf2"/>
      </g>
      <text x="177" y="89">开关</text><text x="165" y="262">电池</text>
      <text x="132" y="193">＋</text><text x="194" y="193">−</text>
      <text x="300" y="131" font-weight="bold">M</text><text x="232" y="130">电机</text>
      <text x="322" y="86">${reverse?'B':'A'}</text><text x="322" y="175">${reverse?'A':'B'}</text>
      <g id="rotor"><circle cx="300" cy="101" r="5" fill="#b53d20"/></g>
      ${state.links.map((ok,i)=>ok?'':'<text x="'+[62,256,242][i]+'" y="'+[149,45,240][i]+'" fill="#a53c24">断开</text>').join('')}
      ${on?'<path d="M149 211H62V60H300V90 M300 158V211H180" fill="none" stroke="#ed9f20" stroke-width="5" stroke-dasharray="9 11" class="flow"/><path d="M52 144L62 125L72 144Z M251 50L269 60L251 70Z M241 201L221 211L241 221Z"/>':''}`)
}
// A single series circuit. Pin order is fixed on the board so reversing
// the two motor leads is visible, while the battery polarity stays put.
function circuit(initial='symbol'){
  let mode=initial,selected=null,message='',paused=false,oldHelp=''
  state.describeMotor=id=>{
    if(state.clean)cleanView(false)
    state.detail=id
    $('labStatus').textContent=insideMotor[id].join(' · ')
    draw()
  }
  const pins=['＋','①','②','A','B','−']
  const names=['电池正极','开关左端','开关右端','电机 A 端','电机 B 端','电池负极']
  const coords=[[71,218],[71,61],[192,61],[301,101],[301,192],[202,218]]
  const links=[true,true,true]
  const tabs={symbol:'原理图',board:'自己接线',motor:'电机里面',car:'看整车'}
  const network=()=>[[0,1],[2,reverse?4:3],[reverse?3:4,5]]
  const terminal=i=>network().findIndex(pair=>pair.includes(i))
  function board(on){
    const routes=['M71 218 V61',reverse?'M192 61 H241 V192 H301':'M192 61 H301 V101',
      reverse?'M301 101 H352 V233 H202 V218':'M301 192 V218 H202']
    const cables=routes.map((path,i)=>links[i]?'<path d="'+path+'" fill="none" stroke="'+(i===2?'#253341':'#b84423')+'" stroke-width="5" stroke-linejoin="round"/>'+
      (on?'<path class="flow" d="'+path+'" fill="none" stroke="#ffdc64" stroke-width="3" stroke-dasharray="7 13"/>':''):'').join('')
    const contacts=coords.map(([x,y],i)=>`<g class="pin" id="pin${i}" tabindex="0" role="button" aria-label="${names[i]}，${links[terminal(i)]?'已连接':'未连接'}" aria-pressed="${selected===i}">
      <circle cx="${x}" cy="${y}" r="23" fill="transparent"/>
      <circle cx="${x}" cy="${y}" r="16" stroke="${selected===i?'#bc4728':'#28594d'}" stroke-width="${selected===i?5:2}" fill="${links[terminal(i)]?'#ffdb81':'#fffdf4'}"/>
      <text x="${x}" y="${y+6}" font-weight="bold">${pins[i]}</text></g>`).join('')
    $('diagram').innerHTML=svg('接线实验板，依次点两个接线端',`
      <rect x="46" y="32" width="171" height="58" rx="12" fill="#ede7d3"/>
      <text x="131" y="22">开关 · ${closed?'接通':'断开'}</text>
      <path d="M71 61 H99 M161 61 H192" stroke="#b46b22" stroke-width="6"/>
      <path id="lever" d="M99 61 H161" stroke="#b46b22" stroke-linecap="round" stroke-width="7" transform="rotate(${closed?0:-24} 99 61)"/>
      <circle cx="99" cy="61" r="5"/>
      <circle cx="161" cy="61" r="5"/>
      <rect x="49" y="195" width="176" height="46" rx="9" fill="#296555"/>
      <text x="136" y="224" fill="white">电池盒</text>
      <circle cx="301" cy="146" r="43" fill="#dce7de" stroke="#28594d" stroke-width="3"/>
      <g id="rotor"><path d="M301 118V174M273 146H329" stroke="#698e82" stroke-width="6"/>
      <circle cx="301" cy="118" r="6" fill="#bd4325"/></g><circle cx="301" cy="146" r="9"/>
      <text x="157" y="140">电机 →</text>
      ${cables}${contacts}`)
    coords.forEach((_,i)=>{
      const pin=$('pin'+i)
      pin.onclick=e=>{e.stopPropagation();connect(i)}
      pin.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();connect(i);$('pin'+i).focus()}
      }
    })
  }
  function connect(i){
    if(links[terminal(i)]){
      links[terminal(i)]=false;selected=null;message='拿掉一根线了。再看看哪些接线端空着。'
    }else if(selected===null){
      selected=i;message='选好了'+names[i]+'，再点另一端。'
    }else if(i===selected){
      selected=null;message=''
    }else{
      const pair=[selected,i].sort((a,b)=>a-b).join('')
      const index=({'01':0,'23':1,'24':1,'35':2,'45':2})[pair]??-1
      if(index<0){
        message='这两个点不能这样接。按提示把电池、开关和电机串成一圈。'
      }else{
        if(index>0)reverse=pair==='24'||pair==='35'
        links[index]=true
        message=links.every(Boolean)?'三根线都接好了。':'接好一根了，继续找空着的接线端。'
      }
      selected=null
    }
    update()
  }
  function update(){
    wire=links.every(Boolean)
    const on=closed&&wire&&!state.openMotor
    if(!on)paused=false
    state.links=links.slice()
    state.reversed=reverse
    state.detail=-1
    state.motorView=mode==='motor'
    state.board=mode==='board'
    state.paused=paused
    state.rotorCenter=state.board?'301 146':'300 124'
    const status=state.openMotor?'已断电 · 点标注认识零件':!wire?'还有线没接好':!closed?'开关断开，电机停止':paused?'暂停观察':reverse?'电机反转':'电机正转'
    state.status=status
    const feedback=message?message+'　'+status:status+(mode==='car'&&on?(state.broken?' · 车轮停下':' · 车轮跟转'):'')
    $('labStatus').textContent=feedback
    $('toggle').textContent=closed?'断开开关':'闭合开关'
    $('toggle').disabled=state.openMotor
    $('swap').disabled=state.openMotor||(!links[1]&&!links[2])
    $('lead').textContent=links[0]?'拔掉导线':'接回导线'
    $('hold').hidden=reduced
    $('hold').disabled=!on
    $('hold').textContent=paused?'继续':'暂停'
    $('motorStep').disabled=!on
    $('openMotor').textContent=state.openMotor?'装回电机':'拆开电机'
    $('openMotor').hidden=!state.motorView
    $('empty').hidden=$('demo').hidden=!state.board
    $('lead').hidden=state.board||state.motorView
    $('gearGap').hidden=mode!=='car'
    $('gearGap').textContent=state.broken?'接回齿轮':'分开齿轮'
    $('hint').textContent=({symbol:'箭头表示电流方向 · M 代表电机',board:'点两个端子接线 · 点已接端子取下线',motor:'拖动看背面 · 按 ＋ 放大',car:'观察电机、后轴和车轮'})[mode]
    diagram(mode==='symbol'||state.board)
    if(mode==='symbol')symbol(on&&!paused)
    if(state.board)board(on&&!paused)
    let help=''
    if(state.board){
      help=note('三根线，接成一圈','点「清空」再试试。<br>① 电池 ＋ 接开关 ①<br>② 开关 ② 接 A 或 B<br>③ 剩下的电机端接 −')
    }else if(state.motorView){
      help=note('谁在转，谁没转？','红、蓝两块磁铁固定不动。铜线绕成的线圈通电后，在磁场中受到力的作用，带着转子和轴一起转。')+
      '<details open><summary>拆开后，从左向右看</summary><p>银色输出轴把转动传出去。中间是线圈和转子，上下是磁铁。靠右的铜环叫换向器，黑色小块叫电刷。最右边是外壳。</p></details><details><summary>为什么能接着转？</summary>电刷贴着分成两半的铜环。转过半圈，两端交换接触，线圈里的电流跟着换向，让转子继续朝原来的方向转。这里画的是简化的单线圈直流电机。</details>'
    }else if(mode==='car'){
      help=note('观察两条路',state.broken?'齿轮分开了。电路接通时电机还在转，车轮却停了。':'电流走导线，转动靠齿轮和车轴传递。试试分开齿轮，再断开开关。')
    }else{
      help=note('看接线端','A 和 B 是电机的两个接线端。点「换向」对调它们，观察红点的转向。')
    }
    if(help!==oldHelp){$('extra').innerHTML=help;oldHelp=help}
    power(on)
  }
  function choose(next){
    mode=next;message='';selected=null
    if(mode!=='motor')state.openMotor=false
    for(const k of Object.keys(tabs))$('tab'+k).setAttribute('aria-pressed',mode===k)
    update()
    car.view('view')
  }
  $('controls').innerHTML='<div class="labtabs">'+Object.entries(tabs).map(([id,name])=>button('tab'+id,name)).join('')+'</div>'+
    '<output id="labStatus" aria-live="polite"></output>'+button('toggle','闭合开关','primary')+button('openMotor','拆开电机')+
    button('empty','清空')+button('demo','示范接线')+button('lead','拔掉导线')+button('swap','换向')+button('gearGap','分开齿轮')+
    button('hold','暂停')+button('motorStep','转一步')
  for(const k of Object.keys(tabs))action('tab'+k,()=>choose(k))
  function change(id,fn){
    action(id,()=>{message='';selected=null;fn();update()})
  }
  change('empty',()=>{links.fill(false);closed=false;message='先点电池 ＋，再点开关 ①。'})
  change('demo',()=>{links.fill(true);reverse=false})
  action('toggle',()=>{
    message='';selected=null;closed=!closed;update()
    if(state.board&&!reduced&&$('lever').animate){
      const angle=closed?[-24,0]:[0,-24]
      $('lever').animate(angle.map(a=>({transform:'rotate('+a+'deg)',transformOrigin:'99px 61px'})),{duration:180})
    }
  })
  change('lead',()=>{links[0]=!links[0]})
  change('swap',()=>{reverse=!reverse})
  change('hold',()=>{paused=!paused})
  change('gearGap',()=>{
    state.broken=!state.broken
    if(!state.broken){
      // Seat the nearest tooth without rewinding the driven axle.
      state.turn=Math.round((state.turn-state.roll*3)*12)/12+state.roll*3
    }
  })
  change('openMotor',()=>{closed=false;state.openMotor=!state.openMotor})
  action('motorStep',()=>{
    if(!state.active)return
    paused=!reduced;update();move(reverse?-.125:.125);draw()
  })
  choose(initial)
}
function measure(view='side'){
  diagram(true)
  const side=view==='side',top=view==='top'
  const length=side?11:top?10:8
  const origin=190-length*8
  const subject=side?'轴距':top?'底盘标线间距':'轮距'
  const unit=' 厘米'
  const prompt=side?'从前轴中心量到后轴中心，就是轴距。':top?'从上面看，两条白线之间隔了多远？':'从车头看，左右车轮中心之间的距离叫轮距。'
  $('hint').textContent=(side?'侧视':top?'俯视':'正视')+'示意 · 单位为厘米'
  $('controls').innerHTML=button('measureSide','侧面')+button('measureTop','上面')+button('measureFront','正面')+'<label for="ruler">移尺子</label><input id="ruler" type="range" min="0" max="100" value="10">'+button('align','对齐 0')
  for(const [id,v] of [['measureSide','side'],['measureTop','top'],['measureFront','front']]){
    $(id).setAttribute('aria-pressed',view===v)
    action(id,()=>measure(v))
  }
  // Label every 2 cm so two-digit numbers stay apart; ticks still mark each 0.5 cm.
  const ticks=Array.from({length:27},(_,i)=>'<path stroke="#533917" d="M'+i*8+' 0v'+(i%2?7:14)+'"/>'+(i%4?'':'<text x="'+i*8+'" y="34">'+i/2+'</text>')).join('')
  const vehicle=side?`
    <path fill="#dc5627" d="M60 140V89L112 85L148 56H204L240 85L320 94V140Z"/>
    <path fill="#244850" d="M130 85L153 63H172V85Z M180 63H201L228 85H180Z"/>
    ${[102,278].map(x=>'<circle cx="'+x+'" cy="141" r="32" fill="#253341"/><circle cx="'+x+'" cy="141" r="17" fill="#fcefcf"/><circle cx="'+x+'" cy="141" r="5"/>').join('')}
    <path stroke="#203e36" fill="none" d="M331 109H343M337 109V173M331 173H343"/>
    <text x="356" y="148">4</text>`:top?`
    <rect x="62" y="64" width="256" height="92" rx="7" fill="#286357"/>
    ${[102,278].map(x=>'<path stroke="#95a6a8" stroke-width="6" d="M'+x+' 44V176"/><path stroke="#253341" stroke-width="26" d="M'+(x-32)+' 46h64 M'+(x-32)+' 174h64"/>').join('')}
    <path stroke="ivory" stroke-width="4" d="M110 64V156M270 64V156"/>
    <rect x="152" y="83" width="76" height="54" rx="7" fill="#e7bb56"/>
    <text x="190" y="116">电池</text>`:`
    <path stroke="#203e36" stroke-width="6" d="M126 141H254"/>
    <path fill="#253341" stroke="#253341" stroke-width="26" d="M126 109V173M254 109V173"/>
    <rect x="140" y="94" width="100" height="41" fill="#dc5627" rx="5"/>
    <path fill="#244850" stroke="#dc5627" stroke-width="5" d="M143 94L151 61H229L237 94Z"/>
    <path stroke="#ffe5a7" stroke-width="10" d="M146 108H168M212 108H234"/>`
  $('diagram').innerHTML=svg(subject+'示意图',vehicle+`
    ${[origin,380-origin].map(x=>'<path stroke="#aa351f" stroke-width="2" stroke-dasharray="4 3" d="M'+x+' 141V206"/>').join('')}
    <text x="190" y="22">${subject}是多少？</text>
    <g id="scale"><rect x="-12" width="232" height="43" rx="4" fill="#f5cf83"/>${ticks}</g>`)
  function position(){
    const offset=Number($('ruler').value)-50
    const result=offset===0?subject+'是 '+length+unit+'。':'把尺子往'+(offset<0?'右':'左')+'移，让 0 对准左边的虚线。'
    $('ruler').setAttribute('aria-valuetext',result)
    $('scale').setAttribute('transform','translate('+(origin+offset*.8)+' 200)')
    $('extra').innerHTML=note('量一量',prompt+'<br>'+result)
    caption()
  }
  $('ruler').oninput=position
  action('align',()=>{$('ruler').value=50;position()})
  position()
}
function diagnose(){
  $('controls').innerHTML=button('test1','挑战一')+button('test2','挑战二')+button('detailGear','放大齿轮')+button('advance','走一步')+button('fixWire','接好导线')+button('fixGear','对齐齿轮')
  function test(n){
    fault=n;state.broken=n===1;wire=n===1
    state.links=[wire,true,true]
    $('detailGear').hidden=n!==1
    function setView(detail){
      state.gearView=detail
      $('detailGear').textContent=detail?'返回整车':'放大齿轮'
      car.view(detail?'side':n===1?'bottom':'topView')
    }
    setView(false)
    action('detailGear',()=>setView(!state.gearView))
    state.turn=state.roll=0
    $('extra').innerHTML='<div id="feedback" aria-live="polite"></div>'
    $('fixWire').hidden=$('fixGear').hidden=false
    $('hint').textContent='挑战'+(n===1?'一':'二')+' · '+(n===1?'小齿轮在转，大齿轮没动':'电机不转，看看哪根线没接好')
    power(n===1)
    function fix(choice){
      if(choice!==fault){$('hint').textContent=fault===1?'电机能转，再看看齿轮。':'电机没转，看看线路。';caption();$('feedback').innerHTML=note('再想一想',fault===1?'电机还在转，说明电路是通的。':'电机也没转，先检查一下电路。');return}
      $('fixWire').hidden=$('fixGear').hidden=true
      state.links=null;state.broken=false;wire=true;state.turn=state.roll=0;setView(false);power(true)
      $('extra').innerHTML=note('修好了！',n===1?'齿轮重新咬住了，转动就能传到车轮。':'导线接好了，电流又能绕一圈了。')
      $('hint').textContent='小车恢复运行 · 试试另一道挑战';caption()
    }
    action('fixWire',()=>fix(2));action('fixGear',()=>fix(1))
  }
  action('test1',()=>test(1));action('test2',()=>test(2))
  action('advance',()=>{if(state.active){move(.2);draw()}});test(1)
}
enter(0)
