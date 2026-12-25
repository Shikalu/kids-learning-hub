'use strict'
const get=id=>document.getElementById(id)
const input=get('query')
const groups=[...new Set(sites.map(s=>s.group))]
let selected=''
function element(tag,text){
  const node=document.createElement(tag)
  if(text) node.textContent=text
  return node
}
function link(s){
  const a=element('a')
  a.href=s.url
  a.target='_blank'
  a.rel='noopener noreferrer'
  const title=element('h3',s.name)
  const arrow=element('span','↗')
  arrow.setAttribute('aria-hidden','true')
  title.append(arrow)
  const caption=element('div')
  caption.className='caption'
  caption.append(element('small',s.source))
  if(s.tag) caption.append(element('span',s.tag))
  if(s.status && s.status!=='待复查') caption.append(element('span',s.status))
  a.append(title,caption,element('strong',s.question),element('p',s.task))
  const item=element('li')
  item.append(a)
  return item
}
const filters=['',...groups].map(group=>{
  const btn=element('button',group||'全部')
  btn.onclick=()=>{selected=group;render()}
  get('filters').append(btn)
  return btn
})
function render(){
  const words=input.value.trim().toLowerCase().split(/\s+/)
  const matches=sites.filter(s=>{
    const text=[s.group,s.name,s.source,s.question,s.task,s.tags,s.tag,s.url].join(' ').toLowerCase()
    return (!selected||s.group===selected) && words.every(word=>text.includes(word))
  })
  filters.forEach((button,i)=>button.setAttribute('aria-pressed',selected===(groups[i-1]||'')))
  const catalog=get('catalog')
  catalog.replaceChildren()
  const pending=get('pending')
  const waiting=matches.filter(s=>s.status==='待复查')
  const ready=matches.filter(s=>s.status!=='待复查')
  for(const [i,group] of groups.entries()){
    const entries=ready.filter(s=>s.group===group)
    if(!entries.length) continue
    const section=element('section')
    section.className='tone'+i%5
    const heading=element('h2',group)
    heading.append(element('small',entries.length+' 个网站'))
    const list=element('ul')
    list.append(...entries.map(link))
    section.append(heading,list)
    catalog.append(section)
  }
  pending.hidden=!waiting.length
  pending.querySelector('summary').textContent='待复查 · '+waiting.length+' 个网站（可能打不开）'
  pending.querySelector('ul').replaceChildren(...waiting.map(link))
  pending.open=!!waiting.length && !ready.length
  get('count').textContent=matches.length?'找到 '+matches.length+' 个网站'+(waiting.length?'，其中 '+waiting.length+' 个待复查':''):'没有找到，换个词或清除筛选试试。'
  get('reset').hidden=!selected && !input.value
}
input.oninput=render
get('reset').onclick=()=>{selected='';input.value='';render();input.focus()}
render()
