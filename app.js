const $=id=>document.getElementById(id)
const [q,year,type,sort,list,all,batch,menu,detail]=['q','year','type','sort','list','all','batch','menu','detail'].map($)
const types={Review:'综述','Research article':'研究论文',Correction:'更正',Editorial:'社论',Perspective:'观点',Commentary:'评论'}
const selected=new Set()
let rows=[],current
const author=a=>a.split(', ').reverse().join(' ')
const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-‐‑–—]/g,'-')
papers.forEach((r,i)=>{
 r.id=i;r.y=r.date.slice(0,4)
 r.index=normalize([r.title,...r.authors,...r.authors.map(author),r.doi,r.abstract,...r.kw].join(' '))
})
for(const y of [...new Set(papers.map(r=>r.y))].sort().reverse())year.add(new Option(y+' 年',y))
for(const t of new Set(papers.map(r=>r.type)))type.add(new Option(types[t]||t,t))
const meta=r=>'<em class="'+(r.type==='Research article'?'research':'')+'">'+xml(types[r.type]||r.type)+'</em><time>'+xml(r.date)+'</time>'
const icon='<svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>'
const buttons=()=>Object.entries(formats).map(([k,v])=>'<button data-format="'+k+'">'+v+'</button>').join('')
menu.innerHTML=buttons()
function update(){
 const n=rows.filter(r=>selected.has(r)).length
 all.checked=!!n&&n===rows.length;all.indeterminate=n>0&&n<rows.length;all.disabled=!rows.length
 batch.innerHTML=icon+'导出已选'+(selected.size?' ('+selected.size+')':'')
 batch.disabled=!selected.size
 menu.hidden=true;batch.setAttribute('aria-expanded','false')
}
function show(r,open=false){
 current=r
 list.querySelector('.active')?.classList.remove('active')
 if(!r){detail.innerHTML='<div class="empty">暂无文献详情</div>';return}
 $('a'+r.id).classList.add('active')
 detail.innerHTML='<div class="row bar"><h2>文献详情</h2><button class="close">关闭</button></div><div class="body">'+meta(r)+'<h3>'+xml(r.title)+'</h3><div class="muted">'+xml(r.authors.map(author).join(', '))+'</div><small>Med-X · '+r.y+' · 第 '+r.vol+' 卷 · 文章编号 '+r.num+'</small><small>DOI: '+xml(r.doi)+'</small><div class="actions"><a class="primary" target="_blank" rel="noopener" href="https://link.springer.com/article/'+r.doi+'">查看原文</a><button class="outline" id="single" aria-expanded="false">'+icon+'导出引用</button></div><div id="choices" hidden>'+buttons()+'</div><h4>摘要</h4><p lang="en">'+xml(r.abstract||'出版社页面未提供摘要，请查看原文。')+'</p>'+(r.kw.length?'<h4>关键词</h4><p>'+xml(r.kw.join(' · '))+'</p>':'')+'</div>'
 showExtras(r,detail);detail.scrollTop=0
 if(open&&matchMedia('(max-width:850px)').matches){detail.classList.add('show');detail.querySelector('.close').focus()}
}
function render(){
 const terms=normalize(q.value.trim().replace(/^https?:\/\/(dx\.)?doi.org\//i,'')).split(/\s+/)
 rows=papers.filter(r=>matchesTopic(r)&&(!year.value||r.y===year.value)&&(!type.value||r.type===type.value)&&terms.every(t=>r.index.includes(t))).sort((a,b)=>sort.selectedIndex===2?a.title.localeCompare(b.title):(sort.selectedIndex?-1:1)*b.date.localeCompare(a.date))
 $('count').textContent=rows.length+' 篇'
 list.innerHTML=rows.map(r=>'<article id="a'+r.id+'"><input aria-label="选择 '+xml(r.title).replaceAll('"','&quot;')+'" type="checkbox" '+(selected.has(r)?'checked':'')+'><div>'+meta(r)+'<button class="title" lang="en">'+xml(r.title)+'</button><div class="by muted">'+xml(r.authors.slice(0,3).map(author).join(', '))+(r.authors.length>3?' 等':'')+'</div><small>DOI: '+xml(r.doi)+'</small></div></article>').join('')||'<div class="empty">未找到匹配文献，请更换关键词或重置筛选。</div>'
 update();show(rows[0])
}
list.onclick=e=>{
 const el=e.target.closest('article');if(!el)return
 const r=papers[+el.id.slice(1)]
 if(e.target.tagName==='INPUT'){e.target.checked?selected.add(r):selected.delete(r);update()}else show(r,true)
}
all.onchange=()=>{rows.forEach(r=>all.checked?selected.add(r):selected.delete(r));list.querySelectorAll('input').forEach(i=>i.checked=all.checked);update()}
detail.onclick=e=>{
 if(e.target.closest('.close')){detail.classList.remove('show');$('a'+current.id).querySelector('button').focus()}
 if(e.target.closest('#single')){$('choices').hidden=!$('choices').hidden;$('single').setAttribute('aria-expanded',!$('choices').hidden)}
 if(e.target.dataset.format)download([current],e.target.dataset.format)
}
document.onclick=e=>{
 if(e.target.closest('#batch')){menu.hidden=!menu.hidden;batch.setAttribute('aria-expanded',!menu.hidden);return}
 if(menu.contains(e.target)&&e.target.dataset.format)download([...selected],e.target.dataset.format)
 menu.hidden=true;batch.setAttribute('aria-expanded','false')
}
document.onkeydown=e=>{if(e.key==='Escape'){menu.hidden=true;detail.classList.remove('show')}}
const form=document.querySelector('form')
form.onsubmit=e=>{e.preventDefault();render()}
form.onreset=()=>{selected.clear();setTimeout(render)}
q.oninput=year.onchange=type.onchange=sort.onchange=render
setupTopicUI();render()
function draw(){
 const c=document.querySelector('canvas'),w=c.clientWidth,h=c.clientHeight
 c.width=w*2;c.height=h*2
 const ctx=c.getContext('2d');ctx.scale(2,2)
 for(let j=0;j<53;j++){
 for(let i=0;i<210;i++){
 const t=i/209,u=j/52,x=w*(.29+.72*t),y=h*(.62+.26*Math.sin(t*7.7+u*2.7)+.29*Math.cos(t*3.9+u*3.4)+.17*u)
 ctx.fillStyle='rgba(111,222,255,'+(t*t*(.25+.62*Math.sin(u*Math.PI)))+')'
 ctx.beginPath();ctx.arc(x,y,.65+t*.65,0,2*Math.PI);ctx.fill()
 }}
}
draw();window.onresize=draw
