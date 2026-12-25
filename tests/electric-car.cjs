const fs=require('fs'),assert=require('assert'),vm=require('vm')
// Node-only state and geometry checks. The DOM and renderer are stubs,
// so this suite cannot validate browser layout, touch delivery, or shaders.
const root=require('node:path').resolve(__dirname,'../topics/electric-car')
const THREE=require(root+'/vendor/three.min.js')
const read=name=>fs.readFileSync(root+'/'+name,'utf8')
const reduced=process.argv.includes('--reduced')
const ids={},frames=new Map()
let size=[815,440],num=0,scene,camera
class El{
 constructor(id){this.id=id;ids[id]=this;this.children=[];this.style={};this.dataset={};this.classList={contains(){return false},toggle(){}}}
 get clientWidth(){return size[0]}
 get clientHeight(){return size[1]}
 getContext(){return {createRadialGradient(){return {addColorStop(){}}},fillRect(){}}}
 append(){}
 after(){}
 get firstElementChild(){return this.children[0]}
 focus(){}
 addEventListener(){}
 showModal(){this.open=true}
 close(){this.open=false;this.onclose()}

 getAttribute(k){return this[k]}
 setAttribute(k,v){this[k]=v}
 set innerHTML(v){this.children=[];for(const m of v.matchAll(/<([a-z]+)([^>]*?)>/g)){
 const id=m[2].match(/id="([^"]+)"/)?.[1]
 if(id||m[1]==='button'||m[1]==='svg')this.children.push(new El(id||++num))
 }}
}
const nav=new El('nav')
const setup=read('index.html')
new El('html').innerHTML=setup
THREE.WebGLRenderer=class {setPixelRatio(){} setSize(){} render(s,c){scene=s;camera=c;s.updateMatrixWorld();c.updateMatrixWorld()}}
const env={THREE,console,document:{getElementById:id=>ids[id],querySelector:()=>nav,querySelectorAll:()=>[],createElement:()=>new El('canvas')},devicePixelRatio:1,ResizeObserver:class{observe(){}},performance:{now:()=>0},requestAnimationFrame:f=>{frames.set(++num,f);return num},cancelAnimationFrame:id=>frames.delete(id),matchMedia:()=>({matches:reduced})}
vm.createContext(env)
const run=code=>vm.runInContext(code,env)
run(read('model.js')+'\n'+read('app.js'))
function frame(t){for(const [i,f] of [...frames]){frames.delete(i);f(t)}}
function click(id){ids[id].onclick()}
if(reduced){
run('enter(3)');click('toggle');assert(!run('running'));click('motorStep');assert.equal(run('state.turn'),.125)
click('swap');click('motorStep');assert.equal(run('state.turn'),0)
click('lead');assert(ids.motorStep.disabled);click('motorStep');assert.equal(run('state.turn'),0)
run('enter(0)');click('advance');assert.equal(run('state.turn'),0)
run('enter(2)');click('one');assert.equal(run('state.turn'),1)
console.log('reduced motion passed')
 process.exit(0)
}
run('enter(0)')
{
 const shell=scene.children.find(p=>p.userData.id===0)
 const paint=shell.children.map(m=>m.material)
 click('cover')
 assert(shell.visible && shell.children.every(m=>m.material.transparent && !m.material.depthWrite && m.material.opacity<.2 && !m.castShadow))
 click('cover')
 assert(shell.children.every((m,i)=>m.material===paint[i] && m.material.depthWrite))
 // Side-on rays must pass through each wheel opening but hit the sill between them.
 for(const x of [-5.5,0,5.5]){
  const ray=new THREE.Raycaster(new THREE.Vector3(x,1.45,10),new THREE.Vector3(0,0,-1))
  assert.equal(ray.intersectObject(shell,true).length>0,x===0)
 }
}
for(size of [[815,440],[340,320],[460,390],[1280,675],[740,245],[390,680]]){
 for(const page of [0,1,2,5]){
 run('enter('+page+')')
 let x=0,y=0
 scene.traverseVisible(m=>{if(!m.isMesh||!m.parent.userData.start)return
 const vertices=m.geometry.attributes.position
 for(let i=0;i<vertices.count;i++){
 const v=new THREE.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(m.matrixWorld).project(camera)
 x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y))
 }})
 assert(x<=1&&y<=1,'clipped model at '+size+' page '+page)
 }
}
run('enter(0)');click('run');frame(50);assert(run('state.roll>0'));click('explode');frame(2000);assert.equal(run('state.split'),100)
run('enter(2)');for(let i=0;i<3;i++){click('one');frame(1600)}assert.equal(run('state.roll'),1)
click('detach');click('one');frame(1600);assert.equal(run('state.roll'),1)
run('enter(3)');click('toggle');assert(run('state.active'));click('lead');assert(!run('state.active'));click('swap');click('lead');frame(50);assert(run('state.turn<0'));click('tabcar')
run('enter(4)');click('align');assert.equal(ids.ruler.value,50)
run('enter(5)')
const visibleCount=id=>scene.children.filter(p=>p.visible&&p.userData.id===id).length
assert.equal(visibleCount(2),4)
assert.equal(visibleCount(5),1)
assert.equal(visibleCount(4),2)
frame(50)
assert(run('state.turn>0&&state.roll===0'))
click('detailGear')
assert.equal(visibleCount(2),0)
click('detailGear')
assert.equal(visibleCount(2),4)
click('detailGear')
click('fixGear')
frame(80)
assert(run('!state.broken&&state.active&&state.roll>0'))
assert.equal(visibleCount(2),4)
click('test2')
assert(ids.detailGear.hidden)
click('fixWire')
assert(run('state.active'))
click('test1')
assert.equal(visibleCount(2),4)
assert(!ids.detailGear.hidden)
run('enter(6)');for(let i=0;i<5;i++){click('forward');frame(3000)}assert.equal(run('state.split'),0);click('forward');assert.equal(run('chapter'),0)
console.log('passed')

click('expand');assert(ids.viewer.open)
click('trace')
for(let i=0;i<6;i++){assert.equal(run('pathIndex'),i);click('trace')}
assert(run('state.active'))
click('explode');frame(1900);click('p5');assert.equal(run('state.focus'),5)
click('exit');assert(!ids.viewer.open);assert.equal(run('state.split'),100)
click('clearFocus');assert.equal(run('state.focus'),-1)
console.log('viewer passed')
click('expand')
run('enter(2)');click('changeGear');assert.equal(run('state.teeth'),24)
for(let i=0;i<2;i++){click('one');frame(1500)}
assert.equal(run('state.roll'),1)
click('exit');assert.equal(run('state.turn'),2)
click('expand');run('enter(4)')
for(const [id,n] of [['measureSide',11],['measureTop',10],['measureFront',8]]){
 click(id);click('align');assert(ids.caption.textContent.includes(n+' 厘米'))
}
run('enter(1)');run("car.view('side')");run('slide(63)')
const pos=camera.position.clone()
click('exit');assert.equal(run('state.split'),63);assert(pos.equals(camera.position))
console.log('gears, measurement, position passed')
run('enter(3)');click('tabboard');click('empty')
function pin(i){ids['pin'+i].onclick({stopPropagation(){}})}
pin(0);pin(5);assert(!run('wire'))
pin(0);pin(1);pin(2);pin(4);pin(3);pin(5)
assert(run('wire&&reverse&&!state.active'))
click('toggle');frame(60);assert(run('state.active&&state.turn<0'))
click('tabmotor');assert(run('state.motorView&&reverse'))
click('openMotor');assert(run('!state.active&&state.openMotor&&!closed'))
click('openMotor');click('toggle');click('motorStep')
assert(run('state.paused&&!running'))
click('hold');click('tabcar');click('gearGap')
const oldRoll=run('state.roll'),oldTurn=run('state.turn')
frame(110);assert.equal(run('state.roll'),oldRoll);assert(run('state.turn')<oldTurn)
click('gearGap');frame(170);assert(run('state.roll')<oldRoll)
click('tabboard');pin(2);assert(run('!state.active&&!wire'))
pin(2);pin(4);assert(run('state.active'))
click('swap');assert(run('!reverse'))
console.log('wiring + motor tests passed')
for(const teeth of [24,36]){
 run('enter(2,'+teeth+')')
 for(let n=0;n<=2;n++){
   if(n)click('addGear')
   const gears=scene.children.filter(p=>p.visible&&p.userData.id===4).sort((a,b)=>a.position.x-b.position.x)
   assert.equal(gears.length,n+2)
   let initial=gears.map(p=>p.rotation.z)
   click('tooth')
   frame(275)
   assert(Math.abs(run('state.roll')-.5/teeth)<1e-8)
   assert(ids.tooth.disabled)
   frame(550)
   assert(!ids.tooth.disabled)
   gears.forEach((g,i)=>{
     g.traverse(m=>{
       if(m.geometry?.type==='RingGeometry'){
         assert.equal(m.geometry.drawRange.count,6*Math.round(360*.0375/g.userData.radius))
       }
     })
     if(i){
       const prev=gears[i-1]
       assert(Math.abs(g.position.x-prev.position.x-g.userData.radius-prev.userData.radius)<1e-8)
       assert(Math.abs((g.rotation.z-initial[i])*g.userData.radius+(prev.rotation.z-initial[i-1])*prev.userData.radius)<1e-8)
     }
   })
   assert(Math.abs(run('state.roll')-1/teeth)<1e-8)
 }
}
console.log('pitch and angular velocities passed')
run('enter(2)')
const small=scene.children.find(g=>g.visible&&g.userData.id===4&&g.userData.radius<.5)
const host=ids.model
host.getBoundingClientRect=()=>({left:0,top:0,width:size[0],height:size[1]})
host.setPointerCapture=()=>{}
function point(a){
 const v=small.position.clone().add(new THREE.Vector3(.42*Math.cos(a),.42*Math.sin(a),0)).project(camera)
 return {clientX:(v.x+1)*size[0]/2,clientY:(1-v.y)*size[1]/2,pointerId:2}
}
host.onpointerdown(point(0))
host.onpointermove(point(Math.PI/2))
host.onpointerup(point(Math.PI/2))
assert(Math.abs(run('state.turn')-.25)<.0001)
assert(Math.abs(run('state.roll')-1/12)<.0001)
run('enter(1)');click('p5');click('inspect');assert(run('state.motorView'))
click('openMotor');assert(!ids.labels.hidden)
for(let i=0;i<6;i++){run('state.describeMotor('+i+')');assert.equal(run('state.detail'),i)}
click('tabsymbol');assert(ids.labels.hidden)
console.log('hand rotation + nested motor passed')
