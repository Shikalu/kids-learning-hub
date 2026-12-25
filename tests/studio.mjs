// Real Wasm with a text-width stub. No browser rendering in this test.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
globalThis.document={createElement:()=>({getContext:()=>({measureText:t=>({width:t.length*55})})})}
globalThis.window={GEO_WASM:()=>readFileSync(new URL('../topics/geometry/studio/geo.wasm', import.meta.url))}
const host=await import('../topics/geometry/studio/host.js')
const {loadKernel,call,hooks}=host
hooks.store=()=>{}
await loadKernel('',{})
const {X}=host
X.resize(800,600)
const state=()=>call('state',{p:[0,0]})
const objects=()=>JSON.parse(call('save')).objects
function click(x,y){
  X.mouse(0,x,y,0,1,0)
  X.mouse(2,x,y,0,1,0)
}
call('tool',{v:'segment'})
click(200,200)
click(400,300)
assert.equal(objects().length,3)
assert.equal(objects()[2].definition.lineThrough.kind,'segment')
call('tool',{v:'function'})
assert.equal(state().curve.enabled,true)
call('curveOK')
assert.equal(objects()[3].definition.function.expr,'x^2-2x')
call('newSpace')
assert.equal(state().is3D,true)
call('tool',{v:'point'})
click(200,200)
assert.equal(JSON.parse(call('save')).space.scenes[0].objects.length,1)
console.log('Wasm passed: segment, quadratic function, 3D point and serialization')
