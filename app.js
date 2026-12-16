const names={morita:'森田剛史',ogata:'ケンオガタ',kondo:'近藤潔',hino:'日野亮'}
const colors={morita:'#875331',ogata:'#21824b',kondo:'#2463c6',hino:'#8994a3'}
const states={scheduled:'',changed:'変更',cancelled:'中止',postponed:'延期'}
const today=(now=Date.now())=>new Date(now+9*3600000).toISOString().slice(0,10)
const matching=(events,artist,area,from)=>events.filter(e=>
 e.event_date>=from && (!artist||e.artist_ids.includes(artist)) && (!area||area===e.prefecture)
).sort((a,b)=>a.event_date.localeCompare(b.event_date))
function safeUrl(value){
 try{const u=new URL(value);if(['http:','https:'].includes(u.protocol))return u.href}catch{}
 return null
}
const weekdays='日月火水木金土'
const stamp=s=>s?new Date(s).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):'未確認'
function add(parent,tag,text='',klass=''){
 const el=document.createElement(tag)
 el.textContent=text
 el.className=klass
 parent.append(el)
 return el
}
function card(parent,e){
 const box=add(parent,'details'), row=add(box,'summary')
 const [year,m,d]=e.event_date.split('-')
 const date=add(row,'time',year)
 date.dateTime=e.event_date
 add(date,'strong',Number(m)+'/'+d)
 add(date,'small',weekdays[new Date(e.event_date).getUTCDay()]+'曜日')
 const body=add(row,'div')
 for(const id of new Set(e.artist_ids)){
  const label=names[id]+(e.solo_artist_ids?.includes(id)?'（ソロ）':'')
  add(body,'span',label,'tag').style.setProperty('--color',colors[id])
 }
 add(body,'h3',(states[e.status]?'【'+states[e.status]+'】':'')+e.title)
 add(body,'small',e.prefecture+'　'+e.venue)
 const info=add(box,'div','','info')
 if(e.description)add(info,'div',e.description,'description')
 add(info,'div','開場 '+(e.open_time||'未発表')+'　開演 '+(e.start_time||'未発表'))
 add(info,'div','料金　'+(e.ticket_price||'未発表'))
 for(const [label,url] of [['告知元',e.source_url],['予約',e.ticket_url]]){
  const href=safeUrl(url)
  if(href)add(add(info,'div'),'a',label+' ↗').href=href
  else add(info,'div',label+'　未提供')
 }
 add(info,'small','情報確認　'+stamp(e.last_verified_at))
}
function start(data){
 const $=id=>document.getElementById(id)
 const results=$('results'), artist=$('artist'), area=$('area')
 if(window.sample)$('notice').textContent='プレビュー用の掲載候補です（公開前・要確認）'
 $('updated').textContent='データ更新　'+stamp(data.updated_at)+' JST'
 for(const [id,name] of Object.entries(names))artist.add(new Option(name,id))
 for(const p of new Set(data.events.map(e=>e.prefecture)))area.add(new Option(p,p))
 let calendar=false, month=today().slice(0,7), selected=''
 function render(){
  results.replaceChildren()
  $('list').setAttribute('aria-pressed',!calendar)
  $('month').setAttribute('aria-pressed',calendar)
  let events=matching(data.events,artist.value,area.value,calendar?month:today())
  if(calendar){
   events=events.filter(e=>e.event_date.startsWith(month))
   const first=new Date(month+'-01'), bar=add(results,'div','','bar')
   add(bar,'strong',month.replace('-','年')+'月')
   for(const [title,n] of [['前月',-1],['今日',0],['翌月',1]]){
    add(bar,'button',title).onclick=()=>{
     first.setUTCMonth(first.getUTCMonth()+n)
     month=n?first.toISOString().slice(0,7):today().slice(0,7)
     selected=n?'':today()
     render()
    }
   }
   const grid=add(results,'div','','grid')
   for(const w of weekdays)add(grid,'b',w)
   for(let i=0;i<first.getUTCDay();i++)add(grid,'span')
   const last=new Date(first)
   last.setUTCMonth(first.getUTCMonth()+1,0)
   for(let i=1;i<=last.getUTCDate();i++){
    const day=month+'-'+String(i).padStart(2,'0')
    const count=events.filter(e=>e.event_date===day).length
    const btn=add(grid,'button',i,count?'live':'')
    add(btn,'small',count?count+'件':'')
    if(day===today())btn.setAttribute('aria-current','date')
    btn.setAttribute('aria-pressed',selected===day)
    btn.onclick=()=>{selected=selected===day?'':day;render()}
   }
   if(selected){
    events=events.filter(e=>e.event_date===selected)
    add(results,'button','月全体を表示').onclick=()=>{selected='';render()}
   }
  }
  add(results,'p',(selected||'予定')+'　'+events.length+'件')
  events.forEach(e=>card(results,e))
 }
 $('list').onclick=()=>{calendar=false;selected='';render()}
 $('month').onclick=()=>{calendar=true;selected='';render()}
 artist.onchange=area.onchange=()=>{selected='';render()}
 render()
}
if(typeof document==='undefined')module.exports={today,matching,safeUrl,states}
else if(window.sample)start(window.sample)
else fetch('events.json',{cache:'no-store'}).then(r=>r.json()).then(start).catch(()=>{
 document.getElementById('results').textContent='予定を読み込めませんでした。'
})
