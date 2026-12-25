// Exercise board state without a browser. Layout and native events need manual checks.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const root=__dirname+'/../topics/geometry/'
const html=fs.readFileSync(root+'index.html','utf8')
const element=()=>({
  children:[],clientWidth:640,style:{},setAttribute(k,v){this[k]=v},
  append(x){this.children.push(x)},replaceChildren(...xs){this.children=xs}
})
const els=Object.fromEntries([...html.matchAll(/id="(\w+)"/g)].map(m=>[m[1],element()]))
assert.doesNotMatch(html,/<select|id="(kids|pro|example)"/)
assert.match(html,/href="\.\/studio\/index.html"[^>]*>打开专业画板/)
assert.doesNotMatch(html,/id="(tools|lesson|clear|overlayOption)"[^>]*hidden/)
let saved
const context=vm.createContext({
  document:{getElementById:id=>els[id],createElement:element},
  window:{addEventListener(){}},structuredClone,
  localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v}
})
const run=code=>vm.runInContext(code,context)
run(fs.readFileSync(root+'board.js','utf8'))
const values=()=>els.values.children.map(p=>p.textContent).join(' ')
const plot=(name,...points)=>{
  els.tools.children.find(b=>b.textContent===name).onclick()
  if(points.length) els.draw.onclick()
  for(const p of points)run('select('+JSON.stringify(p)+')')
}
assert.equal(els.tools.children.length,9)
assert.equal(els.move['aria-pressed'],true)
assert.match(els.hint.textContent,/拖动 C/)
assert.match(values(),/面积 24 /)
run('select([280,120]);state.points[grab]=[400,120];commit()')
assert.match(values(),/面积 24 /)
plot('圆')
assert.match(values(),/半径 4 格，直径 8 格/)
plot('中点')
assert.match(values(),/AC = CB/)
els.overlay.checked=true
els.clear.onclick()
plot('量角',[40,40],[40,80],[120,80])
assert.match(values(),/90°/)
plot('中点',[40,80],[120,80])
assert.equal(run('positions()[3].join()'),'80,80')
els.save.onclick()
els.clear.onclick()
els.undo.onclick()
assert.match(values(),/中点/)
els.redo.onclick()
assert.equal(run('state.points.length'),0)
els.load.onclick()
els.overlay.checked=true
assert.match(values(),/90°/)
plot('垂线',[40,80],[120,80],[160,160])
assert.match(els.board.innerHTML,/x1="160" y1="-740" x2="160" y2="1060"/)
plot('平行线',[40,80],[120,80],[160,160])
assert.match(els.board.innerHTML,/y1="160" x2="1060" y2="160"/)
assert.match(values(),/90°/)
// Reproduce the initial triangle → circle switch and one unfinished center pick.
els.overlay.checked=false
plot('三角形')
const active=()=>els.tools.children.filter(b=>b['aria-pressed']).map(b=>b.textContent)
plot('圆')
assert.deepEqual(active(),['圆'])
assert.match(els.board.innerHTML,/r="160"/)
assert.doesNotMatch(els.board.innerHTML,/<polygon/)
assert.match(values(),/^圆心 A · 半径 4 格/)
els.draw.onclick()
run('select([280,120])')
assert.match(values(),/^圆心 C · 再选/)
plot('三角形')
assert.deepEqual(active(),['三角形'])
assert.match(els.board.innerHTML,/<polygon/)
assert.doesNotMatch(values(),/圆心/)
els.undo.onclick()
assert.deepEqual(active(),['圆'])
assert.match(values(),/^圆心 A/)
els.redo.onclick()
assert.deepEqual(active(),['三角形'])
for(const [name,expected] of Object.entries({
  点:/^共 1 个点/,线段:/^线段 AB/,直线:/^直线 AB/,中点:/^中点 C/,
  量角:/^∠ABC/,平行线:/^平行线 ABC/,垂线:/^垂线 ABC/
})){
  plot(name)
  assert.deepEqual(active(),[name])
  assert.match(values(),expected)
}
// Edited parallel lines used to survive the switch to perpendicular.
plot('平行线')
els.draw.onclick()
run('select([120,320]);select([440,240]);select([240,120])')
assert.equal(els.values.children.length,2)
const parallelDrawing=els.board.innerHTML
plot('垂线')
assert.deepEqual(active(),['垂线'])
assert.equal(values(),'垂线 ABC')
assert.doesNotMatch(els.hint.textContent,/继续画|叠加/)
assert.match(els.board.innerHTML,/x1="320" y1="-780" x2="320" y2="1020"/)
assert.equal(els.board.innerHTML.match(/<line /g).length,2)
els.undo.onclick()
assert.deepEqual(active(),['平行线'])
assert.equal(els.board.innerHTML,parallelDrawing)
els.redo.onclick()
assert.deepEqual(active(),['垂线'])
assert.equal(values(),'垂线 ABC')
els.move.onclick()
run('select([320,120]);state.points[grab]=[360,160];commit()')
plot('圆')
assert.match(values(),/^圆心 A/)
els.load.onclick()
assert.equal(els.overlay.checked,false)
plot('平行线')
assert.equal(values(),'平行线 ABC')
els.clear.onclick()
plot('圆')
assert.match(values(),/^圆心 A/)
els.overlay.checked=true
els.overlay.onchange()
els.clear.onclick()
plot('三角形',[160,360],[480,360],[280,120])
plot('圆',[280,120])
assert.match(values(),/^圆心 C · 再选/)
run('select([360,120])')
assert.match(values(),/^圆心 C · 半径 2 格/)
assert.match(values(),/三角形 ABC/)
els.overlay.checked=false
els.overlay.onchange()
assert.deepEqual(active(),['圆'])
assert.equal(els.move['aria-pressed'],true)
assert.match(els.hint.textContent,/拖动 B/)
assert.match(values(),/半径 4 格/)
els.undo.onclick()
assert.deepEqual(active(),['圆'])
assert.equal(els.draw['aria-pressed'],true)
assert.match(values(),/三角形 ABC/)
els.redo.onclick()
assert.deepEqual(active(),['圆'])
assert.equal(els.move['aria-pressed'],true)
// Check all ordered tool pairs after completing an extra construction.
const shapes=els.tools.children.map(b=>b.textContent).filter(n=>n!=='移动')
for(const from of shapes){
  for(const to of shapes){
    if(from===to) continue
    plot(from)
    els.reset.onclick()
    const count=from==='点'?1:['线段','直线','中点','圆'].includes(from)?2:3
    plot(from,...[[40,40],[80,80],[120,40]].slice(0,count))
    assert.ok(run('state.custom'))
    plot(to)
    assert.deepEqual(active(),[to])
    assert.equal(run('JSON.stringify(state)'),run('JSON.stringify(sample(tool))'),from+' → '+to)
    assert.equal(run('pending.length'),0)
    assert.equal(els.move['aria-pressed'],true)
    assert.match(els.question.textContent,/？$/)
  }
}
console.log('Geometry checks passed, including 72 edited tool switches')
