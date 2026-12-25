// Check local routing and start the bundled Wasm with a simulated canvas.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
const read=name=>readFileSync(new URL('../topics/geometry/studio/'+name,import.meta.url),'utf8')
const redirect=read('index.html').match(/<script>\s*(if \(location.protocol.*)\n<\/script>/)[1]
for(const protocol of ['file:','https:','http:']){
  let url
  vm.runInNewContext(redirect,{location:{protocol,search:'',hash:'#test',replace:x=>url=x}})
  assert.equal(url,protocol==='file:'?'./offline.html#test':undefined)
}
const html=read('offline.html')
assert.ok(!html.includes(redirect))
assert.ok(!html.includes('<script type="module" src="app.js">'))
const encoded=html.match(/<script id="wasm" type="text\/plain">([^<]+)<\/script>/)[1]
const loader=html.split('<script>window.GEO_WASM = ')[1].split('</script>')[0]
const bundle=html.split('<script type="module">')[1].split('</script>')[0]
const context=vm.createContext({
  document:{addEventListener(){},getElementById:()=>({textContent:encoded,remove(){}}),
    createElement:()=>({getContext:()=>({measureText:t=>({width:t.length*55})})})},
  ResizeObserver:class {},addEventListener(){},matchMedia:()=>({matches:false}),window:{},navigator:{platform:'MacIntel'},console,atob,Blob,Response,DecompressionStream,
  TextDecoder,TextEncoder,performance,crypto
})
vm.runInContext('window.GEO_WASM = '+loader,context)
const core=bundle.slice(0,bundle.indexOf('const BUILD ='))
const result=await vm.runInContext('(async()=>{'+core+
  '\nawait loadKernel("",{});X.resize(800,600);call("newSpace");return call("state",{p:[0,0]}).is3D})()',context)
assert.equal(result,true)
console.log('Offline routing, bundled loader and 3D kernel passed')
