const patterns=[/커피|카페|베이커리|피자|버거/,/패션|의류|운동화|쇼핑몰/,/노트북|스마트폰|전자제품|태블릿/,/자동차|전기차|완성차/,/영화관|스트리밍|게임사|OTT/,/호텔|항공사|여행사/,/온라인 강의|교육 플랫폼|학습지|어학원/,/편의점|세탁|생활용품|대형마트/]
const cache=new Map<string,{time:number,value:any}>()
let blocked=0, recent:number[]=[]
const pending=new Map<string,Promise<any>>()
async function read(path:string){
 const prev=cache.get(path),now=Date.now()
 if(prev&&koreanDay(now)===koreanDay(prev.time))return prev.value
 recent=recent.filter(t=>now-t<61000)
 if(now<blocked||recent.length>=10){blocked=Math.max(blocked,(recent[0]||now)+61000);throw Error('429')}
 recent.push(now)
 const res=await fetch('https://www.genrank.com/api/v2/'+path,{headers:{Authorization:'Bearer '+process.env.GENRANK_API_KEY},cache:'no-store',signal:AbortSignal.timeout(6500),redirect:'error'})
 if(!res.ok){blocked=Date.now()+1000*(Number(res.headers.get('Retry-After'))||60);throw Error(String(res.status))}
 const value=await res.json()
 if(res.headers.has('X-GenRank-Stale'))value.stale=true
 cache.set(path,{time:now,value})
 return value
}
async function candidates(){
 const {categories}=await read('categories?language=ko')
 return patterns.map((p,s)=>({s,c:categories.filter(c=>p.test(c.name_ko)&&c.brands>=3&&c.questions>0&&!/대출|도박|담배|주류|카지노|베팅/.test(c.name_ko)).sort((a,b)=>a.name_ko.length-b.name_ko.length||b.brands-a.brands)[0]})).filter(x=>x.c)
}
export async function timeline(day:string){
 const cats=await candidates()
 const sources=cats.map(({s,c})=>({s,key:c.key}))
 const h=await history({sources,rows:[],models:{},live:true,at:new Date().toISOString(),weeks:[]})
 if(h.warning||!h.rows.length)throw Error('EMPTY')
 return {weeks:[...new Set(h.rows.flatMap(r=>Object.keys(r.h)))].sort().slice(-12),rows:h.rows,sources}
}
export async function latest(day:string){
 const rows:any[]=[],models:Record<string,string>={},sources:any[]=[]
 const cats=await candidates()
 for(const {s,c} of cats){
 const m=await read('categories/'+encodeURIComponent(c.key)+'/matrix?language=ko&limit=6')
 const before=rows.length
 for(const r of m.rows){
 if(!r.name||!r.rank||!r.total.trials||!Number.isFinite(r.total.mentions))continue
 const ratios={},byModel={}
 for(const cell of r.cells)if(cell.trials){ratios[cell.model_id]=cell.mentions/cell.trials;byModel[cell.model_id]=[cell.mentions,cell.trials]}
 rows.push({id:s+'-'+r.id,name:r.name,s,rank:r.rank,f:r.total.mentions/r.total.trials,counts:[r.total.mentions,r.total.trials],ratios,byModel,h:{}})
 }
 if(before===rows.length)continue
 for(const a of m.surfaces)models[a.model_id]=a.name
 sources.push({s,name:c.name_ko,from:m.window.from_week,to:m.window.to_week,stale:!!m.stale,key:c.key})
 }
 if(!rows.length)throw Error('EMPTY')
 return {rows,models,sources,live:true,at:new Date().toISOString(),weeks:[]}
}
export async function history(snapshot:Awaited<ReturnType<typeof latest>>){
 const {sources,rows}=structuredClone(snapshot)
 const dates:string[][]=[]
 let warning=''
 for(const src of sources){
 try{
 const h=await read('categories/'+encodeURIComponent(src.key)+'/history?language=ko&weeks=12&top=10')
 const weeks=h.weeks.map(w=>w.week_start)
 for(const p of h.points){
 if(!Number.isInteger(p.rank)||p.rank<1||p.rank>10)continue
 const id=src.s+'-'+p.entity_id
 let row=rows.find(r=>r.id===id)
 if(!row){
 const name=h.entities.find(e=>e.id===p.entity_id)?.name
 if(!name)continue
 rows.push(row={id,name,s:src.s,rank:null,h:{},ratios:{}})
 }
 row.h[p.week_start]=p.rank
 }
 dates.push(weeks)
 src.stale ||= !!h.stale
 }catch{warning='과거 자료 대기 중 · 잠시 후 다시 불러오세요';break}
 }
 return {...snapshot,rows,sources,warning,weeks:dates.length===sources.length?dates[0].filter(w=>dates.every(a=>a.includes(w))):[]}
}
export const koreanDay=(now:number)=>new Date(now+32400000).toISOString().slice(0,10)
async function collect(){
 return history(await latest(koreanDay(Date.now())))
}
export async function market(load:()=>Promise<any>=collect,group='current'){
 if(!process.env.GENRANK_API_KEY)return Response.json({error:'서버 API 키 미설정'},{status:503})
 try{
 if(!pending.has(group))pending.set(group,load().finally(()=>pending.delete(group)))
 return Response.json(await pending.get(group),{headers:{'Cache-Control':'public, max-age=60','Vercel-CDN-Cache-Control':'public, s-maxage='+Math.max(1,86400-(Math.floor(Date.now()/1000)+32400)%86400)}})
 }catch(e){
 const retry=Math.max(1,Math.ceil((blocked-Date.now())/1000))
 return Response.json({error:String(e).includes('429')?'호출 한도 대기 '+retry+'초':String(e).includes('EMPTY')?'추천 자료가 비어 있습니다':'GenRank 조회 실패 · '+(String(e).match(/\d{3}/)?.[0]||'잠시 후 재시도')},{status:blocked>Date.now()?429:502,headers:{'Retry-After':String(retry)}})
 }
}
