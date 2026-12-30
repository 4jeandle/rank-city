const patterns=[/커피|카페|베이커리|피자|버거/,/패션|의류|운동화|쇼핑몰/,/노트북|스마트폰|전자제품|태블릿/,/자동차|전기차|완성차/,/영화관|스트리밍|게임사|OTT/,/호텔|항공사|여행사/,/온라인 강의|교육 플랫폼|학습지|어학원/,/편의점|세탁|생활용품|대형마트/]
const cache=new Map<string,{time:number,value:any}>()
let blocked=0, recent:number[]=[], pending:Promise<any>|undefined
async function read(path:string){
 const prev=cache.get(path),now=Date.now()
 if(prev&&now-prev.time<21600000)return prev.value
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
async function collect(){
 const {categories}=await read('categories?language=ko')
 const rows:any[]=[],models:Record<string,string>={},dates:string[][]=[],sources:any[]=[]
 const cats=patterns.map((p,s)=>({s,c:categories.filter(c=>p.test(c.name_ko)&&c.brands>=3&&c.questions>0&&!/대출|도박|담배|주류|카지노|베팅/.test(c.name_ko)).sort((a,b)=>a.name_ko.length-b.name_ko.length||b.brands-a.brands)[0]})).filter(x=>x.c)
 for(const {s,c} of cats){
 const m=await read('categories/'+encodeURIComponent(c.key)+'/matrix?language=ko&limit=6')
 const before=rows.length
 for(const r of m.rows){
 if(!r.name||!r.rank||!r.total.trials||!Number.isFinite(r.total.mentions))continue
 const ratios={}
 for(const cell of r.cells)if(cell.trials)ratios[cell.model_id]=cell.mentions/cell.trials
 rows.push({id:s+'-'+r.id,name:r.name,s,rank:r.rank,f:r.total.mentions/r.total.trials,counts:[r.total.mentions,r.total.trials],ratios,h:{}})
 }
 if(before===rows.length)continue
 for(const a of m.surfaces)models[a.model_id]=a.name
 sources.push({s,name:c.name_ko,from:m.window.from_week,to:m.window.to_week,stale:!!m.stale,key:c.key})
 }
 if(!rows.length)throw Error('EMPTY')
 let warning=''
 for(const src of sources){
 try{
 const h=await read('categories/'+encodeURIComponent(src.key)+'/history?language=ko&weeks=12&top=10')
 const weeks=h.weeks.map(w=>w.week_start)
 for(const p of h.points){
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
 return {rows,models,sources,warning,live:true,at:new Date().toISOString(),weeks:dates.length===sources.length?dates[0].filter(w=>dates.every(a=>a.includes(w))):[]}
}
export async function market(){
 if(!process.env.GENRANK_API_KEY)return Response.json({error:'서버 API 키 미설정'},{status:503})
 try{
 pending??=collect().finally(()=>{pending=undefined})
 return Response.json(await pending,{headers:{'Cache-Control':'private, max-age=60'}})
 }catch(e){
 const retry=Math.max(1,Math.ceil((blocked-Date.now())/1000))
 return Response.json({error:String(e).includes('429')?'호출 한도 대기 '+retry+'초':'GenRank 조회 실패 · '+String(e).match(/\d{3}/)?.[0]},{status:blocked>Date.now()?429:502,headers:{'Retry-After':String(retry)}})
 }
}
