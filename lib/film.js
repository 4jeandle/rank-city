import {initial,calc} from './game.js'
import {plan} from './experiment.js'
import {play} from './opening.js'

export function available(data){
 if(!data?.live)return []
 const keys=Object.keys(data.models).filter(k=>data.rows.some(r=>r.rank&&r.ratios[k]>0))
 const pick=[/GPT/i,/Gemini/i,/Claude/i].map(re=>keys.find(k=>re.test(data.models[k]))).filter(Boolean)
 return [...new Set([...pick,...keys])]
}
export function worlds(data,keys){
 const common=data.rows.filter(r=>r.rank&&keys.every(k=>Number.isFinite(r.ratios[k])))
 if(!keys.length||keys.some(k=>!common.some(r=>r.ratios[k]>0)))return []
 const dataset={...data,rows:common}
 const palette=['#e76c44','#177f89','#edb52a','#8466bb','#3a85c9','#d75883','#779945','#a46947','#bb4553','#547998','#279f72','#a79642']
 const visible=new Map()
 return keys.map(k=>{
 const city=plan(dataset,k,false)
 const stores=calc(city).list.filter(t=>t.r.s!==8)
 const freq=new Map()
 for(const {r} of stores)freq.set(r.id,(freq.get(r.id)||0)+1)
 const top=stores.slice().sort((a,b)=>freq.get(b.id)-freq.get(a.id))[0].r
 const towers={},roofs={},seen=new Set()
 for(const t of stores){
 if(!visible.has(t.id))visible.set(t.id,palette[visible.size%palette.length])
 roofs[t.i]=visible.get(t.id)
 towers[t.i]=seen.has(t.id)?.46+t.l*.12:.87+Math.min(1.44,freq.get(t.id)*.1)
 seen.add(t.id)
 }
 return {key:k,city:{...city,towers,roofs},stores,unique:freq.size,top,count:freq.get(top.id),pool:common.length}
 })
}

// Stable parcels for incumbents. A missing measurement never counts as a fall.
export function film(data){
 if(!data?.live)return []
 const frames=[]
 const slots=[[40,41,48,49],[10,11,18,19],[26,27,34,35],[4,5,12,13],[28,29,36,37],[22,23,30,31],[16,17,24,25],[44,45,52,53]]
 const base=initial(data,'주간 도시',0,true,true)
 for(const i of [2,7,15,20,33,38,43,46,50,56,60,62])base.b[i]={id:i===43?'p1':'p0',l:1}
 for(const week of data.weeks.slice(-12)){
 const index=data.weeks.indexOf(week),prior=frames.at(-1)
 const city={...base,w:index+1,towers:{},b:{...base.b}},stores=[]
 for(const src of data.sources){
 const sector=src.s
 const top=data.rows.filter(r=>r.s===sector&&r.h[week]>0&&r.h[week]<=4)
 .sort((a,b)=>a.h[week]-b.h[week]||a.id.localeCompare(b.id)).slice(0,4)
 const previous=prior?.stores.filter(t=>t.r.s===sector)||[]
 const used=new Map(previous.filter(t=>top.some(r=>r.id===t.r.id)).map(t=>[t.r.id,t.i]))
 const free=slots[sector].filter(i=>![...used.values()].includes(i))
 for(const r of top){
 const rank=r.h[week],i=used.get(r.id)??free.shift()
 const old=prior?r.h[prior.week]:null
 city.b[i]={id:r.id,l:1}
 city.towers[i]=.42+(4-rank)*.47
 stores.push({i,r,rank,old,src})
 }
 }
 if(stores.length)frames.push({week,city,stores})
 }
 return frames
}

export function profile(result){
 const {city,ai,turns,margin}=result
 const a=calc(city),b=calc(ai)
 const alternatives=turns.filter(t=>t.selected&&t.selected.r.id!==t.rows[0].id).length
 const diversity=a.stats[1]-b.stats[1]
 const title=!alternatives?'추천을 믿는 시장':margin>0&&diversity>0?'수익과 다양성을 잡은 시장':margin>0?'빈틈을 찾은 시장':diversity>0?'다양성을 키운 시장':'새 브랜드에 도전한 시장'
 return {title,alternatives,diversity,net:a.net,baseline:b.net}
}
export function ticket(result){
 return result.turns.map(t=>t.options.indexOf(t.selected)+1).join('')
}
export function opponent(data,first,week,choices){
 if(!data.live||typeof choices!=='string'||!/^([1-3]){1,3}$/.test(choices))return null
 const {rounds}=play(data,first,[])
 if(rounds[0].s!==first||choices.length!==rounds.length||rounds.some(t=>t.src?.to!==week))return null
 const picks=rounds.map((t,i)=>t.rows[Number(choices[i])-1]?.id)
 return picks.every(Boolean)?play(data,first,picks):null
}
