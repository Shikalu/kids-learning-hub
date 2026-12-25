// Units are centimetres. X points towards the nose, Z along the axles.
function buildCar(host, pick, paintLabels) {
  const T=THREE, scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,10,-10,.1,200)
  let renderer
  try {
    renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  } catch {
    host.innerHTML='<img src="../assets/home/electric-car.svg" alt="小车分解示意"><strong>三维视图需要 WebGL。可以先试试电路图和量尺寸。</strong>'
    host.onclick=()=>pick()
    return {draw(){},view(){}}
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  host.append(renderer.domElement)
  // Local studio reflections: the white strips appear in polished parts,
  // while rough surfaces see a blurred version of the same surroundings.
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  if(renderer.capabilities && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'))){
    const studio=new T.Scene()
    studio.background=new T.Color(0x333e48)
    const panel=new T.PlaneGeometry(1,1)
    function softbox(x,y,z,w,h,tint,energy){
      const material=new T.MeshBasicMaterial({color:tint})
      material.color.multiplyScalar(energy)
      const light=new T.Mesh(panel,material)
      light.position.set(x,y,z)
      light.scale.set(w,h,1)
      light.lookAt(0,0,0)
      studio.add(light)
    }
    softbox(0,-8,0,42,42,0xfff4db,.43)
    softbox(-3,8,1,16,5,0xfff8eb,3.2)
    softbox(4,3,8,16,1.6,0xe1f2ff,3.8)
    softbox(-8,1,-3,3,12,0xe2eeff,4)
    softbox(2,5,-8,12,3,0xffeed3,4.8)
    softbox(8,1,0,2,9,0xfffbeb,2.2)
    const generator=new T.PMREMGenerator(renderer)
    scene.environment=generator.fromScene(studio,.025,.1,60).texture
    generator.dispose()
    panel.dispose()
    studio.children.forEach(p=>p.material.dispose())
  }
  scene.add(new T.HemisphereLight(0xfff9ef,0xb7cedf,scene.environment ? .56 : 1.45))
  const sun=new T.DirectionalLight(0xfff2db,2.12)
  sun.position.set(9,17,8)
  scene.add(sun)
  const rim=new T.DirectionalLight(0xd2e6ff,1.65)
  rim.position.set(-10,6,-3)
  scene.add(rim)
  if(renderer.shadowMap){
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFSoftShadowMap
    sun.castShadow=true
    const size=host.clientWidth<600?512:1024
    sun.shadow.mapSize.set(size,size)
    Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:45})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.00025
    sun.shadow.normalBias=.028
  }
  const orange=0xe95727, ivory=0xffebbe, dark=0x253341, steel=0x9eafb0, glass=0x225260, gold=0xf3aa23
  const parts=[],wheels=[],wires=[],guides=[],charges=[]
  function group(parent,x=0,y=0,z=0){
    const g=new T.Group()
    parent.add(g);g.position.set(x,y,z);return g
  }
  function part(id,x,y,z,offset,step){
    const g=group(scene,x,y,z)
    g.userData={id,start:g.position.clone(),delta:new T.Vector3(...offset),step}
    parts.push(g)
    const geometry=new T.BufferGeometry().setFromPoints([g.position,g.position.clone().add(g.userData.delta)])
    const line=new T.Line(geometry,new T.LineDashedMaterial({color:0x62786f,dashSize:.22,gapSize:.15}))
    line.computeLineDistances();scene.add(line);guides.push(line)
    return g
  }
  const finishes=new Map()
  function finish(color,metalness,roughness,coat=0){
    finishes.set(color,{metalness,roughness,coat})
  }
  finish(orange,.22,.33,.64)
  finish(ivory,.09,.32,.54)
  finish(glass,.35,.15,.94)
  finish(dark,.02,.68)
  for(const c of [0x303e46,0x111e26,0x485461])finish(c,0,.84)
  for(const c of [steel,0x607880,0x53666c,0x465c65,0x627883,0x62767f,0x65818a])finish(c,.88,.28)
  for(const c of [gold,0xb66e0e,0xc17c11,0xd09132,0xd39343,0xa57537,0xca8d42])finish(c,.71,.31)
  for(const c of [0xec7827,0xb54817,0xce5e22,0xd87730])finish(c,.86,.23)
  for(const c of [0xc7442d,0x2865a0,0x399684,0x4781b5,0xd04b24])finish(c,.37,.34)
  const paint=new Map([[orange,0xed4817],[steel,0xc6d0d6],[glass,0x143446],
    [dark,0x212a32],[0x303e46,0x282f36],[0x485461,0x333b42],[0xb54817,0xdc672e],[0xec7827,0xfa8c46]])
  // Materials are per mesh so fading one assembly never dims another.
  function surface(color){
    const {metalness,roughness,coat}=finishes.get(color)||{metalness:.08,roughness:.45}
    const spec={color:paint.get(color)??color,metalness:scene.environment?metalness:metalness*.32,roughness}
    return coat?new T.MeshPhysicalMaterial({...spec,clearcoat:coat,clearcoatRoughness:.24}):new T.MeshStandardMaterial(spec)
  }
  function mesh(parent,geo,color,x,y,z){
    const m=new T.Mesh(geo,surface(color))
    m.castShadow=m.receiveShadow=true
    m.position.set(x,y,z);parent.add(m);return m
  }
  const boxes=new Map()
  function rounded(w,h,d,r){
    const key=[w,h,d,r].join(',')
    if(boxes.has(key))return boxes.get(key)
    const n=r?5:1, geo=new T.BoxGeometry(w,h,d,n,n,n)
    if(r){
      const half=new T.Vector3(w,h,d).multiplyScalar(.5)
      const inner=half.clone().addScalar(-r), lo=inner.clone().negate()
      const pos=geo.attributes.position, normal=geo.attributes.normal
      const p=new T.Vector3(),q=new T.Vector3(),v=new T.Vector3()
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i)
        for(const axis of ['x','y','z']){
          const t=p[axis]/half[axis]
          p[axis]=Math.sign(t)*(inner[axis]+r*(Math.abs(t)-.2)/.8)
        }
        q.copy(p).clamp(lo,inner)
        v.subVectors(p,q).normalize()
        q.addScaledVector(v,r)
        pos.setXYZ(i,q.x,q.y,q.z)
        normal.setXYZ(i,v.x,v.y,v.z)
      }
    }
    boxes.set(key,geo)
    return geo
  }
  const box=(g,c,x,y,z,w,h,d)=>mesh(g,rounded(w,h,d,Math.min(w,h,d)<.1?0:Math.min(.105,w*.24,h*.24,d*.24)),c,x,y,z)
  function disk(g,c,x,y,z,r,d){
    const m=mesh(g,new T.CylinderGeometry(r,r,d,48),c,x,y,z)
    m.rotation.x=Math.PI/2;return m
  }
  function ring(parent,color,x,y,z,radius,thickness){
    return mesh(parent,new T.TorusGeometry(radius,thickness,8,48),color,x,y,z)
  }
  function profile(g,c,points,z,d,bevel=.04){
    const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    return mesh(g,new T.ExtrudeGeometry(path,{depth:d,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3}),c,0,0,z-d/2)
  }
  const shell=part(0,0,1.05,0,[0,8,0],0)
  // Both the opening and its raised lip follow the axle, in shell coordinates.
  const axleX=[-5.5,5.5], axleY=-shell.position.y
  function wheelArc(x,r,bottom){
    const a=Math.asin((bottom-axleY)/r)
    return Array.from({length:41},(_,i)=>{
      const angle=Math.PI-a-(Math.PI-2*a)*i/40
      return [x+r*Math.cos(angle),axleY+r*Math.sin(angle)]
    })
  }
  const body=[[-7.85,0],...axleX.flatMap(x=>wheelArc(x,2.26,0)),[7.85,0],[7.85,.85],[7.3,1.35],[3,1.65],[.8,3.45],[-3,3.45],[-5.3,1.68],[-7.85,1.5]]
  const skin=profile(shell,orange,body,0,5.86,.13)
  for(const s of [-1,1]){
    profile(shell,glass,[[-4.68,1.8],[-2.93,3.19],[-1.77,3.19],[-1.77,1.8]],s*3.07,.035)
    profile(shell,glass,[[-1.41,1.8],[-1.41,3.19],[.69,3.19],[2.39,1.8]],s*3.07,.035)
    // Stop the belt line at each arch, including the two short bumper ends.
    const gap=Math.sqrt(2.39**2-(.27-axleY)**2)
    for(const [a,b] of [[-7.825,-5.5-gap],[-5.5+gap,5.5-gap],[5.5+gap,7.825]]){
      box(shell,ivory,(a+b)/2,.4,s*3.08,b-a,.26,.06)
    }
    box(shell,dark,-.93,1.42,s*3.1,.69,.12,.08)
    box(shell,orange,2.18,1.89,s*3.29,.55,.3,.51)
    box(shell,ivory,7.99,.87,s*2.03,.12,.61,1.24)
    box(shell,0x942d25,-8,.85,s*2,.09,.55,1.41)
    box(shell,dark,-7,1.88,s*1.99,.25,.65,.2)
  }
  box(shell,dark,-7.04,2.24,0,1,.17,6.35)
  box(shell,dark,7.99,.31,0,.19,.51,2.99)
  for(const x of [-8,8])box(shell,steel,x,-.13,0,.37,.31,6.32)
  function panel(c,x1,y1,x2,y2,z,width){
    box(shell,c,(x1+x2)/2,(y1+y2)/2,z,Math.hypot(x2-x1,y2-y1),.055,width).rotation.z=Math.atan2(y2-y1,x2-x1)
  }
  panel(glass,1.07,3.43,3,1.86,0,5.59)
  panel(glass,-5.22,1.93,-3.2,3.47,0,5.59)
  for(const z of [-.53,.53]){
    panel(ivory,-3,3.6,.83,3.6,z,.81)
    panel(ivory,3.05,1.81,7.34,1.51,z,.81)
    panel(ivory,7.34,1.51,7.98,.92,z,.81)
    box(shell,ivory,8,.7,z,.05,.45,.81)
  }
  // Lamp surrounds, radiator slats, door seams and wheel arches.
  for(const s of [-1,1]){
    box(shell,dark,7.985,.87,s*2.03,.08,.76,1.42)
    for(let i=-1;i<=1;i++)box(shell,0xfffcda,8.06,.88,2.03*s+i*.34,.05,.47,.24)
    for(const x of axleX){
      const lip=[...wheelArc(x,2.36,-.09),...wheelArc(x,2.17,-.09).reverse()]
      profile(shell,0xa73720,lip,3.04*s,.18,.025)
    }
    for(const x of [-1.63,2.58])box(shell,0xa03c24,x,1.09,3.08*s,.032,1.12,.035)
    box(shell,0x142b33,-1.22,1.72,s*3.1,7.14,.09,.08)
    box(shell,dark,2.0,1.9,3.3*s,.12,.22,.43)
    box(shell,0x4b8290,-1.54,2.98,s*3.14,1.92,.055,.02)
    box(shell,0x20333a,-7.02,2.33,3.09*s,1.16,.42,.12)
  }
  // Recessed grille, side markers and bright trim around the lamp lenses.
  for(const side of [-1,1]){
    for(const y of [.54,1.2])box(shell,steel,8.05,y,side*2.03,.046,.042,1.3)
    box(shell,0xfba329,7.56,.84,3.086*side,.32,.14,.06)
    box(shell,steel,-.93,1.44,3.15*side,.54,.07,.03)
    box(shell,0x981e12,-8.06,.83,side*2,.07,.43,1.22)
    box(shell,ivory,-8.11,.85,side*2,.03,.07,.98)
  }
  for(const y of [.19,.32,.45])box(shell,0x65818a,8.095,y,0,.06,.037,2.82)
  panel(0x467a82,1.25,3.34,1.42,3.20,0,5.48)
  panel(0x467a82,1.53,3.11,1.59,3.06,0,5.48)
  // X-ray mode uses unlit tints. Clearcoat highlights would otherwise
  // obscure the mechanism even at low opacity.
  const shellPaint=new Map()
  shell.traverse(m=>{
    if(!m.isMesh)return
    const tint=new T.MeshBasicMaterial({color:m.material.color,transparent:true,
      depthWrite:false,opacity:m===skin ? .14 : .09,toneMapped:false})
    shellPaint.set(m,{solid:m.material,tint})
  })
  function setOpacity(material,opacity){
    const transparent=opacity<1
    if(material.transparent!==transparent){
      material.transparent=transparent
      material.depthWrite=!transparent
      // Three.js compiles opaque materials with a forced alpha of one.
      material.needsUpdate=true
    }
    material.opacity=opacity
  }
  const base=part(1,0,.61,0,[0,0,0],5)
  box(base,0x286357,2.51,0,-.44,10.12,.35,4.93)
  box(base,0x286357,-6.17,0,-.49,2.72,.35,4.8)
  for(const x of axleX){
    for(const side of [-1,1]){
      const z=1.7*side
      disk(base,steel,x,-.61,z,.35,.67)
      disk(base,dark,x,-.61,z+side*.32,.24,.09)
      for(const dx of [-.72,.72]){
        disk(base,steel,x+dx,.2,z,.14,.1).rotation.x=0
        box(base,dark,x+dx,.26,z,.18,.025,.04)
      }
    }
    const shaft=part(3,x,0,0,[0,-3.4,0],2)
    disk(shaft,steel,0,0,0,.17,8.8)
    disk(shaft,0x53666c,0,0,.8,.19,.4)
    box(shaft,gold,0,.16,0,.08,.04,2.3)
    for(const s of [-1,1]){
      box(base,0x32685d,x,-.49,1.7*s,.6,.92,.52)
      const wheel=part(2,x,0,4*s,[Math.sign(x)*6.8+s*2.8,-1.3-s*1.85,s*3.2],1)
      wheels.push(wheel)
      // Rounded rubber shoulders and two staggered rows of tread. Batch
      // the blocks so a rotating tyre still takes only one tread draw call.
      const section=[[1.28,-.79],[1.67,-.815],[1.78,-.795],[1.87,-.73],[1.925,-.61],
        [1.95,-.4],[1.95,.4],[1.925,.61],[1.87,.73],[1.78,.795],[1.67,.815],[1.28,.79]]
      mesh(wheel,new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),64),dark,0,0,0).rotation.x=Math.PI/2
      const tread=new T.InstancedMesh(rounded(.086,.199,.677,.024),surface(0x303e46),80)
      const block=new T.Object3D()
      for(let i=0;i<80;i++){
        const side=i%2?1:-1,a=(Math.floor(i/2)+side*.1)*Math.PI/20
        block.position.set(1.957*Math.cos(a),1.957*Math.sin(a),side*.368)
        block.rotation.set(.22*side,0,a,'ZXY')
        block.updateMatrix()
        tread.setMatrixAt(i,block.matrix)
      }
      tread.receiveShadow=true
      wheel.add(tread)
      for(const side of [-1,1]){
        disk(wheel,0x111e26,0,0,.81*side,1.53,.08)
        ring(wheel,0x485461,0,0,.804*side,1.71,.028)
        ring(wheel,0x485461,0,0,.808*side,1.61,.015)
        ring(wheel,steel,0,0,.91*side,1.19,.031)
        ring(wheel,steel,0,0,.992*side,.595,.038)
        ring(wheel,steel,0,0,.87*side,1.3,.061)
        disk(wheel,ivory,0,0,.86*side,1.26,.08)
        disk(wheel,orange,0,0,.94*side,.59,.15)
        disk(wheel,steel,0,0,1.04*side,.28,.13)
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3
          disk(wheel,dark,.91*Math.cos(a),.91*Math.sin(a),.91*side,.20,.036)
          ring(wheel,steel,.91*Math.cos(a),.91*Math.sin(a),.921*side,.203,.019)
          disk(wheel,steel,.43*Math.cos(a),.43*Math.sin(a),1.02*side,.066,.081)
        }
        box(wheel,gold,0,1.5,.88*side,.14,.25,.04)
      }
    }
  }
  const gearMarks=[]
  const ink=new T.MeshBasicMaterial({color:0x102d42,toneMapped:false})
  const cream=new T.MeshBasicMaterial({color:0xfff9de,toneMapped:false})
  function gear(n,x,color){
    const g=part(4,x,0,2.62,[0,-3.4,.5],2)
    const pts=[],r=n*.0375
    g.userData.radius=r
    for(let i=0;i<n;i++)for(const [t,h] of [[-.5,-.086],[-.29,-.086],[-.14,.075],[.14,.075],[.29,-.086]]){
      const a=(i+t)*2*Math.PI/n
      pts.push([(r+h)*Math.cos(a),(r+h)*Math.sin(a)])
    }
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)))
    if(n>12){
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3
        const hole=new T.Path()
        hole.absarc(Math.cos(a)*r*.54,Math.sin(a)*r*.54,.163*r,0,2*Math.PI,true)
        shape.holes.push(hole)
      }
    }
    mesh(g,new T.ExtrudeGeometry(shape,{depth:.34,bevelThickness:.012,bevelSize:.009,bevelSegments:2}),color,0,0,-.17)
    // Mark a single tooth on both faces. Use the tooth's own outline so
    // the marker never crosses the gap into the neighbouring gear.
    const index=Math.round(n/4), start=index*2*Math.PI/n
    const marks=group(g)
    marks.rotation.z=start-Math.PI/2
    const width=Math.min(.112,r*.137)
    const tip=pts.slice(index*5+1,index*5+5).map(([x,y])=>
      new T.Vector2(x,y).rotateAround(new T.Vector2(),Math.PI/2-start))
    const pointer=new T.ShapeGeometry(new T.Shape([
      new T.Vector2(width,r*.29),new T.Vector2(width,r*.77),
      ...tip,new T.Vector2(-width,r*.77),new T.Vector2(-width,r*.29)
    ]))
    const trail=new T.RingGeometry(r*.735,r*.81,360)
    const sweep=group(marks)
    for(const side of [-1,1]){
      if(n>12)ring(g,0xc17c11,0,0,.18*side,r*.78,.021)
      function decal(parent,geometry,material,z){
        const face=new T.Mesh(geometry,material)
        face.position.z=z*side
        if(side<0)face.rotation.y=Math.PI
        parent.add(face)
        return face
      }
      const arc=decal(sweep,trail,cream,.204)
      if(side<0){arc.rotation.y=0;arc.scale.z=-1}
      decal(marks,pointer,ink,.212)
      decal(marks,new T.CircleGeometry(width*.66,32),cream,.215).position.y=r*.69
    }
    gearMarks.push({g,marks,sweep,trail})
    disk(g,n>12?0xb66e0e:dark,0,0,0,r*.31,.41)
    disk(g,steel,0,0,0,n>12?.19:.113,.49)
    box(g,dark,0,0,.247,n>12?.25:.15,.035,.02)
    return g
  }
  const large=gear(36,-5.5,gold),small=gear(12,-3.7,0xd04b24)
  const medium=gear(24,-5.05,gold)
  const idlers=[gear(18,0,0x399684),gear(18,0,0x4781b5)]
  const motor=part(5,-3.7,0,0,[-2.2,4.5,0],3)
  disk(motor,steel,0,0,0,1,3.41)
  disk(motor,dark,0,0,-1.79,.91,.36)
  disk(motor,steel,0,0,2.21,.12,1.12)
  for(const z of [-1.56,1.56])ring(motor,0x62767f,0,0,z,.987,.055)
  disk(motor,0x607880,0,0,1.72,.91,.09)
  disk(motor,steel,0,0,1.79,.77,.08)
  disk(motor,0xa57537,0,0,1.87,.32,.16)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    disk(motor,dark,.58*Math.cos(a),.58*Math.sin(a),1.84,.118,.04)
  }
  for(const sign of [-1,1])box(motor,0xd39343,sign*.35,.3,-2,.26,.11,.51)
  const rotor=box(motor,dark,0,0,2.76,.23,.047,.059)
  const battery=part(6,.26,.97,0,[0,3.25,0],3)
  box(battery,dark,0,0,0,5.55,.36,3.42)
  for(const s of [-1,1]){
    box(battery,0x394652,s*2.73,.61,0,.1,1.22,3.43)
    box(battery,ivory,s*1.95,1.515,s*.78,.48,.025,.089)
    box(battery,ivory,s*1.95,1.515,s*.78,.089,.025,.48)
    box(battery,ivory,-s*1.95,1.49,s*.78,.38,.025,.09)
    disk(battery,0x247566,0,.8,s*.78,.69,4.91).rotation.set(0,0,Math.PI/2)
    disk(battery,gold,s*2,.8,s*.78,.71,.91).rotation.set(0,0,Math.PI/2)
    disk(battery,steel,s*2.5,.8,s*.78,.26,.19).rotation.set(0,0,Math.PI/2)
  }
  const sw=part(7,5.2,1.17,0,[.7,3.2,0],3)
  box(sw,dark,0,0,0,2,.7,1.52)
  const rocker=box(sw,orange,0,.44,0,1.51,.41,1.21)
  for(const x of [-.81,.81])disk(sw,steel,x,.36,0,.063,.06).rotation.x=0
  const indicator=disk(sw,ivory,.46,.69,0,.118,.04)
  indicator.rotation.x=0
  function wire(color,points){
    const w=part(8,0,0,0,[0,5.3,-.6],4)
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    mesh(w,new T.TubeGeometry(curve,36,.112,10),color,0,0,0)
    // Conventional current follows both red wires and returns via the dark one.
    const lights=[]
    for(let i=0;i<Math.ceil(curve.getLength()/2);i++){
      const dot=mesh(w,new T.SphereGeometry(.146,10,8),0xffdc53,0,0,0)
      dot.material.emissive.setHex(0x9c7115)
      lights.push(dot)
    }
    charges.push({curve,lights})
    for(const [x,y,z] of [points[0],points[points.length-1]]){
      mesh(w,new T.SphereGeometry(.14,12,8),0xca8d42,x,y,z)
    }
    wires.push(w)
  }
  wire(0xc03424,[[2.77,1.47,.78],[3.5,1.6,1.26],[4.55,1.25,.6]])
  wire(0xc03424,[[5.6,1.4,-.5],[4.7,1.14,-2.32],[-2,1.12,-2.42],[-3.4,.26,-1.95]])
  wire(dark,[[-4.1,.3,-1.94],[-3.12,1.22,-1.9],[2.69,1.48,-1.38],[2.78,1.46,-.78]])
  // Alternate routes really exchange motor terminals while preserving battery polarity.
  wire(0xc03424,[[5.6,1.4,-.5],[4.7,1.14,-2.32],[-2,1.2,-2.66],[-4.1,.3,-1.94]])
  wire(dark,[[-3.4,.26,-1.95],[-2.6,1.32,-1.91],[2.69,1.48,-1.38],[2.78,1.46,-.78]])
  for(const s of [-1,1])box(base,0x286357,-3.71,0,s*1.99,2.42,.35,.28)
  // Single-loop brushed DC motor. Z is the shaft axis, from terminals to output.
  function component(name,x,y,z,dx,dy,dz){
    const p=part(9,x,y,z,[dx,dy,dz],0)
    p.userData.name=name
    return p
  }
  const housing=component('外壳',0,0,0,0,0,-6)
  const sleeve=mesh(housing,new T.CylinderGeometry(1.7,1.7,4.6,56,1,true),steel,0,0,0)
  sleeve.rotation.x=Math.PI/2
  sleeve.material.side=T.DoubleSide
  for(const z of [-2.3,2.3])ring(housing,0x607880,0,0,z,1.7,.062)
  for(const z of [-2.08,2.08])ring(housing,steel,0,0,z,1.694,.029)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    box(housing,dark,1.70*Math.cos(a),1.70*Math.sin(a),-1.62,.024,.13,.53).rotation.z=a
  }
  const armature=component('转子',0,0,.32,0,0,.5)
  const spindle=component('输出轴',0,0,0,0,0,4.6)
  disk(spindle,steel,0,0,.55,.135,5.7)
  box(spindle,gold,0,.125,2.97,.082,.045,.84)
  // Two insulated leads from the winding to the split ring.
  const leads=[]
  for(const sign of [-1,1]){
    const lead=mesh(armature,new T.CylinderGeometry(.045,.045,.54,10),0xce5e22,sign*.315,0,-1.41)
    lead.rotation.x=Math.PI/2
    leads.push(lead)
  }
  disk(armature,0x465c65,0,0,0,.51,2.48)
  box(armature,0x627883,0,0,0,1.65,.54,2.24)
  const windings=[]
  for(let i=0;i<8;i++){
    const x=.91+i*.023,z=1.16+i*.03
    const path=new T.CatmullRomCurve3([[-x,0,z-.16],[-x,0,-z+.16],[-x+.16,0,-z],[x-.16,0,-z],
      [x,0,-z+.16],[x,0,z-.16],[x-.16,0,z],[-x+.16,0,z]].map(v=>new T.Vector3(...v)),true,'catmullrom',.12)
    const loop=mesh(armature,new T.TubeGeometry(path,96,.057,14,true),i%2?0xec7827:0xb54817,0,(i-3.5)*.115,0)
    windings.push(loop)
  }
  const comm=component('换向器',0,0,-1.56,0,0,-.56)
  disk(comm,dark,0,0,0,.36,.8)
  for(const sign of [-1,1]){
    const mag=component('永磁体',0,0,.35,0,sign*1.65,0)
    const start=sign>0?.77:Math.PI+.77
    const arc=new T.Shape()
    arc.absarc(0,0,1.64,start,start+1.6,false)
    arc.absarc(0,0,1.32,start+1.6,start,true)
    arc.closePath()
    mesh(mag,new T.ExtrudeGeometry(arc,{depth:2.82,bevelThickness:.02,bevelSize:.022,bevelSegments:3}),sign>0?0xc7442d:0x2865a0,0,0,-1.41)
    const shoe=mesh(comm,new T.CylinderGeometry(.42,.42,.72,32,1,false,sign>0?.07:Math.PI+.07,Math.PI-.14),0xd87730,0,0,0)
    shoe.rotation.x=Math.PI/2
    const brush=component('电刷和接线端',sign*.72,0,-1.56,sign*.42,0,-1.7)
    box(brush,dark,0,0,0,.6,.33,.42)
    box(brush,0xd09132,sign*.36,0,-.56,.15,.29,1.54)
    box(brush,sign>0?0xca3c29:dark,sign*.36,0,-1.24,.23,.37,.48)
  }
  const shadowCanvas=document.createElement('canvas')
  shadowCanvas.width=shadowCanvas.height=128
  const ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  gradient.addColorStop(0,'#21363285');gradient.addColorStop(.66,'#21363245');gradient.addColorStop(1,'#21363200')
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
  const shadow=new T.Mesh(new T.PlaneGeometry(25,15),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false}))
  shadow.rotation.x=-Math.PI/2;shadow.position.y=-2.04;scene.add(shadow)
  const contacts=wheels.map(wheel=>{
    const patch=new T.Mesh(new T.PlaneGeometry(3.55,2.86),shadow.material.clone())
    patch.material.opacity=1.35
    patch.position.set(wheel.position.x,-2.025,wheel.position.z)
    patch.rotation.x=-Math.PI/2
    scene.add(patch)
    return patch
  })
  let yaw=0,pitch=0,diagonal=true,zoom=1,drag,state
  // Cache local bounds. Rotating wheels and gears keep their circular extents.
  for(const p of parts){
    p.userData.bounds=new T.Box3().setFromObject(p).translate(p.position.clone().negate())
  }
  const bounds=new T.Box3(),box3=new T.Box3(),center=new T.Vector3()
  let previousWidth,previousHeight
  function defaultAngles(height){
    const t=state.split/100
    const low=height<310
    if(state.motorView)return state.openMotor?[1.24,.36]:[1.07,.44]
    if(state.path===1)return [.22,1.25]
    if(state.focus===4)return [.17,.12]
    if(state.focus===5)return [.85,.32]
    if(state.focus===8||state.focus===6)return [.29,.87]
    if(state.cover===2&&!t)return [.48,.90]
    return [(low?.34:.62)*(1-t)+.4*t,(low?.21:.40)*(1-t)+.24*t]
  }
  function fit(width,height,focus,gearView){
    if(width!==previousWidth||height!==previousHeight){
      renderer.setSize(width,height,false)
      previousWidth=width;previousHeight=height
    }
    const [azimuth,elevation]=defaultAngles(height)
    const a=diagonal?azimuth:yaw
    const b=Math.min(1.569,Math.max(-1.569,diagonal?elevation:pitch))
    camera.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(60)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    bounds.makeEmpty()
    for(const p of parts){
      if(!p.visible||focus>=0&&p.userData.id!==focus&&!p.userData.inPath)continue
      box3.copy(p.userData.bounds).translate(p.position).applyMatrix4(camera.matrixWorldInverse)
      bounds.union(box3)
    }
    bounds.getCenter(center)
    const size=bounds.getSize(new T.Vector3())
    const top=state.clean?12:height<300?40:56
    const bottom=state.clean?12:height<300?12:36
    const pad=state.labels||state.openMotor?(width>=570?84:40):Math.min(24,width*.045)
    const scale=Math.max(size.x/Math.max(1,width-pad*2),size.y/Math.max(1,height-top-bottom),.005)/zoom
    camera.left=center.x-width*scale/2
    camera.right=center.x+width*scale/2
    camera.top=center.y+(height+top-bottom)*scale/2
    camera.bottom=camera.top-height*scale
    camera.updateProjectionMatrix()
  }
  const axles=parts.filter(p=>p.userData.id===3)
  const anchors=[shell,base,wheels[0],axles[1],large,motor,battery,sw,wires[1]]
  const motorPieces=[spindle,armature,parts.find(p=>p.userData.name==='永磁体'&&p.userData.delta.y>0),
    comm,parts.find(p=>p.userData.name==='电刷和接线端'&&p.userData.delta.x>0),housing]
  function projectLabels(width,height){
    if(state.motorView&&state.openMotor){
      const pts=motorPieces.map((p,id)=>{
        const v=p.userData.bounds.getCenter(new T.Vector3()).add(p.position).project(camera)
        return {id,x:(1+v.x)*width/2,y:(1-v.y)*height/2}
      }).filter(p=>p.x>0&&p.x<width&&p.y>0&&p.y<height)
      paintLabels(pts,width,height,false,true)
      return
    }
    if(!state.labels||!host.clientWidth){paintLabels([]);return}
    const points=[]
    anchors.forEach((p,id)=>{
      if(state.split<100&&state.focus<0&&state.split<[0,40,36,58,58,77,77,77,96][id])return
      if(!p.visible||state.focus>=0&&state.focus!==id)return
      const v=p.userData.bounds.getCenter(new T.Vector3()).add(p.position)
      if(id===8)v.set(4.7,1.14,-2.32).add(p.position)
      if(id===3)v.z=-2
      if(id===1)v.x=5.4
      if(id===6)v.x+=1.6
      if(id===0)v.x=-4.2
      v.project(camera)
      if(Math.abs(v.x)<1&&Math.abs(v.y)<1)points.push({id,x:(1+v.x)*width/2,y:(1-v.y)*height/2})
    })
    paintLabels(points,width,height,diagonal&&state.split===100&&state.focus<0)
  }
  function draw(s=state){
    if(!s)return
    state=s
    if(!host.clientWidth)return
    const {split,cover,focus,turn,roll,active,broken,gearView}=s
    const k=split/100
    // In portrait, use the spare vertical space for more separation.
    const width=host.clientWidth,height=host.clientHeight
    if(!height)return
    const spread=Math.max(1,Math.min(2.3,1.56*height/width))
    parts.forEach((p,i)=>{
      const {id,start,step,delta}=p.userData
      if(id===9){
        p.visible=!!s.motorView
        p.position.copy(start).addScaledVector(delta,s.openMotor?1:0)
        if(p===housing)p.traverse(m=>{
          if(!m.material)return
          m.castShadow=!!s.openMotor
          setOpacity(m.material,s.openMotor ? 1 : .1)
        })
        guides[i].visible=false
        return
      }
      const t=Math.max(0,Math.min(1,5*k-step))
      const progress=t*t*(3-2*t)
      p.position.copy(start).addScaledVector(delta,progress)
      if(spread>1){
        const lift=id===2?(start.z>0?-4.2:1.6):id===8?6.35:delta.y
        p.position.y+=lift*(spread-1)*progress
      }
      p.visible=gearView?id===4:id!==0||cover!==2
      if(p===medium)p.visible=gearView&&s.teeth===24
      if(p===large&&s.teeth===24)p.visible=false
      if(idlers.includes(p))p.visible=gearView&&idlers.indexOf(p)<s.idlers
      if(id===8){
        const index=wires.indexOf(p)
        const link=index>2?index-2:index
        const used=index===0||(index>2)===!!s.reversed
        p.visible=p.visible&&used&&(s.links?s.links[link]:true)
      }
      if(s.motorView)p.visible=false
      const guide=guides[i]
      guide.visible=focus<0&&p.visible&&progress===1&&id!==8&&!gearView&&!s.labels
      if(guide.visible){
        const pos=guide.geometry.attributes.position
        if(pos.getY(1)!==Math.fround(p.position.y)){
          pos.setY(1,p.position.y)
          pos.needsUpdate=true
          guide.geometry.computeBoundingSphere()
          guide.computeLineDistances()
        }
      }
      const inPath=s.path===1&&[6,7,8,5].includes(id)||s.path===4&&[3,4].includes(id)||s.path===5&&[3,2].includes(id)
      p.userData.inPath=inPath
      const fade=(id===0&&cover===1)||(focus>=0&&id!==focus&&!inPath)
      const opacity=fade ? (focus<0 ? .14 : .045) : 1
      if(p.userData.opacity===opacity)return
      p.userData.opacity=opacity
      p.traverse(m=>{
        if(!m.material)return
        m.castShadow=!fade && !m.isInstancedMesh
        if(p===shell){
          const {solid,tint}=shellPaint.get(m)
          m.material=fade?tint:solid
          tint.opacity=m===skin ? opacity : opacity*.65
        }else setOpacity(m.material,opacity)
      })
    })
    const angle=turn*2*Math.PI
    const output=roll*2*Math.PI
    spindle.rotation.z=comm.rotation.z=armature.rotation.z=angle
    for(const lead of leads)lead.visible=!s.openMotor
    for(const loop of windings)loop.material.emissive.setHex(s.current?0x572102:0)
    // External pitch circles touch. Position from the fixed output shaft.
    if(gearView){
      let prev=s.teeth===24?medium:large
      for(const next of [...idlers.slice(0,s.idlers),small]){
        next.position.x=prev.position.x+prev.userData.radius+next.userData.radius
        prev=next
      }
    }
    if(broken){
      small.position.x+=.48
      motor.position.x+=.48
    }
    for(const {curve,lights} of charges){
      lights.forEach((dot,i)=>{
        dot.visible=s.current
        if(dot.visible)curve.getPointAt((s.phase+i/lights.length)%1,dot.position)
      })
    }

    rocker.rotation.z=s.switchClosed?-.25:.25
    indicator.position.y=s.switchClosed?.54:.78
    indicator.material.color.setHex(s.switchClosed?0xffde5b:ivory)
    rotor.rotation.z=turn*Math.PI*2
    small.rotation.z=angle+(s.idlers%2?0:Math.PI/12)
    idlers[0].rotation.z=(s.idlers%2?-1:1)*output*s.teeth/18+Math.PI/18
    idlers[1].rotation.z=-output*s.teeth/18
    medium.rotation.z=large.rotation.z=(s.idlers%2?1:-1)*output
    for(const {g,marks,sweep,trail} of gearMarks){
      marks.visible=gearView
      if(!gearView||!g.visible)continue
      // Remove the initial meshing offset. The arc runs back to the
      // stationary starting point, even when dragged in reverse.
      const phase=g===idlers[0] ? Math.PI/18 : g===small && !(s.idlers%2) ? Math.PI/12 : 0
      const degrees=Math.round((g.rotation.z-phase)*180/Math.PI)%360
      sweep.rotation.z=Math.PI/2-Math.max(0,degrees)*Math.PI/180
      trail.setDrawRange(0,Math.abs(degrees)*6)
    }
    for(const p of [...wheels,...axles])p.rotation.z=large.rotation.z
    shadow.visible=!s.motorView&&focus<0&&!gearView&&(diagonal||pitch>0)&&!split
    for(const contact of contacts)contact.visible=shadow.visible
    sun.castShadow=!split && !gearView && !s.openMotor && focus<0
    fit(width,height,focus,gearView)
    renderer.render(scene,camera)
    projectLabels(width,height)
  }
  function orbit(dx,dy){
    if(diagonal){
      const angles=defaultAngles(host.clientHeight)
      yaw=angles[0];pitch=angles[1]
      diagonal=false
    }
    yaw+=dx;pitch=Math.max(-1.569,Math.min(1.569,pitch+dy));draw()
  }
  const fingers=new Map()
  // Use a ray on the gear plane so zoom and oblique views retain the same angle.
  const plane=new T.Plane(new T.Vector3(0,0,1),-2.62)
  let dial=null
  function dialPoint(e){
    const rect=host.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
    return ray.ray.intersectPlane(plane,new T.Vector3())
  }
  let pinch=0
  function distance(){
    const [a,b]=fingers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  function magnify(factor){
    zoom=Math.max(.55,Math.min(4,zoom*factor));draw()
  }
  host.onpointerdown=e=>{
    host.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    dial=null
    if(fingers.size===1&&state.gearView&&state.nudge){
      const point=dialPoint(e)
      if(point&&Math.hypot(point.x-small.position.x,point.y)<.555)
        dial=Math.atan2(point.y,point.x-small.position.x)
    }
    if(fingers.size===2)pinch=distance()
    drag=fingers.size===1?[e.clientX,e.clientY,0]:null
  }
  host.onpointermove=e=>{
    if(!fingers.has(e.pointerId))return
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===2){
      const next=distance()
      if(pinch&&next)magnify(next/pinch)
      pinch=next
      return
    }
    if(!drag)return
    const x=e.clientX-drag[0],y=e.clientY-drag[1]
    drag=[e.clientX,e.clientY,drag[2]+Math.abs(x)+Math.abs(y)]
    if(drag[2]<6)return
    if(dial===null){orbit(-x*.01,y*.01);return}
    const point=dialPoint(e)
    if(!point||Math.hypot(point.x-small.position.x,point.y)<.08)return
    const a=Math.atan2(point.y,point.x-small.position.x)
    const delta=Math.atan2(Math.sin(a-dial),Math.cos(a-dial))
    dial=a
    if(state.gearView)state.nudge(delta/(2*Math.PI))
  }
  host.onpointercancel=host.onlostpointercapture=e=>{fingers.delete(e.pointerId);drag=null}
  host.onpointerup=e=>{
    fingers.delete(e.pointerId)
    if(drag&&drag[2]<6){
      const rect=host.getBoundingClientRect(),ray=new T.Raycaster()
      ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
      const hit=ray.intersectObjects(parts.filter(p=>p.visible&&(p!==shell||state.cover!==1)&&(state.focus<0||p.userData.id===state.focus)),true)[0]
      if(hit&&state.motorView&&state.openMotor){
        const index=motorPieces.findIndex(p=>p.userData.name===hit.object.parent.userData.name)
        if(index>=0)state.describeMotor(index)
      }else pick(hit?.object.parent.userData.id)
    }
    drag=null
  }
  host.onkeydown=e=>{
    const d={ArrowUp:[0,.15],ArrowDown:[0,-.15],ArrowLeft:[-.15,0],ArrowRight:[.15,0]}[e.key]
    if(d){e.preventDefault();orbit(...d)}
  }
  function view(name){
    if(name==='plus'||name==='minus')zoom=Math.max(.6,Math.min(3,zoom*(name==='plus'?1.18:1/1.18)))
    else {zoom=1;diagonal=name==='view';yaw=0;pitch=({view:0,side:0,topView:1.569,bottom:-1.569})[name]}
    draw()
  }
  new ResizeObserver(()=>draw()).observe(host)
  return {draw,view}
}
