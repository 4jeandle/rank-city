import {initial,calc,change} from './game.js'
export const plots=[53,38,25]
export function groups(data){
 return [...new Set(data.rows.filter(r=>r.rank).map(r=>r.s))].map(s=>({
 s,src:data.sources.find(c=>c.s===s),rows:data.rows.filter(r=>r.rank&&r.s===s).sort((a,b)=>a.rank-b.rank).slice(0,3)
 })).filter(c=>c.rows.length>=2)
}
// A scenario adds competing branches. Their locations are simulated, never observed.
export function setup(data,first){
 const all=groups(data)
 const order=[...new Set([first,0,7,1,...all.map(a=>a.s)])]
 const rounds=order.map(s=>all.find(a=>a.s===s)).filter(Boolean).slice(0,3)
 const base=initial(data,'새봄시')
 for(const i of plots)delete base.b[i]
 const streets=[[2,10,18,26,34,42],[29],[16,17,33]]
 rounds.forEach(({rows},n)=>{
 for(const i of streets[n])base.b[i]={id:rows[0].id,l:1}
 })
 return {base,rounds}
}
export function play(data,first,picks){
 const {base,rounds}=setup(data,first)
 if(!rounds.length||picks.length>rounds.length)throw Error('도전할 수 있는 업종이 없습니다')
 let city=base,ai=base
 const turns=[]
 for(const [n,round] of rounds.entries()){
 const i=plots[n],old=calc(city).net
 const options=round.rows.map(r=>{
 const next=change(city,i,'build',r.id)
 const net=calc(next).net
 return {r,next,net,delta:net-old,count:Object.values(city.b).filter(x=>x.id===r.id).length}
 })
 const selected=options.find(o=>o.r.id===picks[n])
 if(n<picks.length&&!selected)throw Error('이 회차의 입점 후보가 아닙니다')
 turns.push({...round,i,options,selected})
 if(!selected)break
 city=selected.next
 ai=change(ai,i,'build',round.rows[0].id)
 }
 return {rounds,turns,city,ai,margin:calc(city).net-calc(ai).net}
}
export function signal(r,data){
 const cells=Object.entries(r.byModel||{}).filter(([k,p])=>data.models[k]&&p[1]>0)
 .map(([k,p])=>({name:data.models[k],mentions:p[0],answers:p[1],rate:p[0]/p[1]}))
 .sort((a,b)=>b.rate-a.rate)
 if(cells.length<2)return null
 const high=cells[0],low=cells.at(-1)
 return {high,low,gap:Math.round((high.rate-low.rate)*1000)/10,total:cells.length}
}
export const pathFor=(kind,slug)=>'/brief/'+kind+'/'+encodeURIComponent(slug)

// Only compare models that measured every candidate, without smoothing or tie breaking.
export function splits(rows,data){
 const comparable=[]
 for(const [k,name] of Object.entries(data.models)){
 const values=rows.map(r=>r.byModel?.[k])
 if(!values.every(p=>p&&p[1]>0))continue
 const high=Math.max(...values.map(([n,d])=>n/d))
 const winners=rows.filter((_,j)=>values[j][0]/values[j][1]===high)
 comparable.push({name,values,winners,upset:!winners.includes(rows[0])})
 }
 return {comparable,count:comparable.filter(x=>x.upset).length}
}
