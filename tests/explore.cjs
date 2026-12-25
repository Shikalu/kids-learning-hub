const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const source = fs.readFileSync(require.resolve('../topics/explore/sites.js'),'utf8')
const sites = vm.runInNewContext(source+'\nsites')
const urls = new Set()
for(const site of sites){
  for(const field of ['group','name','source','question','task','url','tags']){
    assert.ok(typeof site[field]==='string' && site[field].trim(),site.name+' 缺少 '+field)
  }
  const url = new URL(site.url)
  assert.equal(url.protocol,'https:')
  assert.ok(!urls.has(url.href),'重复网址 '+site.url)
  urls.add(url.href)
}
assert.ok(urls.size)
console.log('已检查 '+urls.size+' 个不同的网站地址')
