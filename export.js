const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const formats={xml:'EndNote XML',ris:'RIS',bib:'BibTeX'}
function serialize(rows,fmt){
 const tag=(k,v)=>v?'<'+k+'>'+xml(v)+'</'+k+'>':''
 const bib=s=>String(s).replace(/[{}]/g,'').replace(/[&%#$ _]/g,c=>c===' '?c:'\\'+c)
 const output=rows.map(r=>{
 const {doi,title,date,authors,vol,issue,num,abstract,kw}=r,y=date.slice(0,4),url='https://doi.org/'+doi
 if(fmt==='ris')return ['TY  - JOUR','TI  - '+title,...authors.map(a=>'AU  - '+a),'JO  - Med-X','PY  - '+y,'DA  - '+date.replaceAll('-','/'),'VL  - '+vol,'IS  - '+issue,'SP  - '+num,'DO  - '+doi,'UR  - '+url,...kw.map(k=>'KW  - '+k),abstract&&'AB  - '+abstract,'ER  - '].filter(Boolean).join('\r\n')+'\r\n'
 if(fmt==='bib')return '@article{MedX'+doi.split('/')[1]+',\n'+Object.entries({title:'{'+bib(title)+'}',author:authors.map(bib).join(' and '),journal:'Med-X',year:y,volume:vol,number:issue,pages:num,doi,url}).filter(([,v])=>v).map(([k,v])=>'  '+k+' = {'+v+'}').join(',\n')+'\n}\n'
 return '<record><ref-type name="Journal Article">17</ref-type><contributors><authors>'+authors.map(a=>tag('author',a)).join('')+'</authors></contributors><titles>'+tag('title',title)+tag('secondary-title','Med-X')+'</titles><periodical><full-title>Med-X</full-title></periodical>'+tag('pages',num)+tag('volume',vol)+tag('number',issue)+(kw.length?'<keywords>'+kw.map(k=>tag('keyword',k)).join('')+'</keywords>':'')+'<dates>'+tag('year',y)+'</dates>'+tag('abstract',abstract)+'<urls><related-urls>'+tag('url',url)+'</related-urls></urls>'+tag('electronic-resource-num',doi)+'</record>'
 }).join('\n')
 return fmt==='xml'?'<?xml version="1.0" encoding="UTF-8"?>\n<xml><records>\n'+output+'\n</records></xml>\n':output
}
function download(rows,fmt){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([serialize(rows,fmt)],{type:fmt==='xml'?'application/xml;charset=utf-8':'application/octet-stream'}))
 a.download='Med-X-'+rows.length+'.'+fmt
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}

