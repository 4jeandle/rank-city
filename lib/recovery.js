import {catalog} from './game.js'
import {stress} from './experiment.js'

export const LIMIT=3
export function rezone(base,edits){
 if(!Array.isArray(edits)||edits.length>LIMIT)throw Error('교체권은 3장입니다')
 const available=new Set(catalog(base).filter(t=>t.s<8).map(t=>t.id))
 const b={...base.b},used=new Set()
 for(const {i,id} of edits){
  if(!Number.isInteger(i)||used.has(i)||!available.has(b[i]?.id)||!available.has(id)||id===b[i].id)
   throw Error('아직 교체하지 않은 상업 부지를 선택하세요')
  used.add(i)
  b[i]={...b[i],id}
 }
 return {...base,b}
}

export function report(base,pins,edits){
 const city=rezone(base,edits)
 const before=stress(base,pins),after=stress(city,pins)
 const gain=after.after-before.after
 const goal=Math.max(250,Math.round(before.total*.04))
 const normalFloor=before.normal.net-Math.round(Math.abs(before.normal.net)*.1)
 const diversity=after.normal.stats[1]-before.normal.stats[1]
 const goals=[gain>=goal,after.normal.net>=normalFloor,diversity>=0]
 return {before,after,city,gain,goal,normalFloor,diversity,goals,won:goals.every(Boolean)}
}

export function offers(base,pins,edits,i){
 if(edits.length>=LIMIT||edits.some(e=>e.i===i)||!base.b[i])return []
 const current=stress(rezone(base,edits),pins)
 if(!current.losses.some(t=>t.i===i))return []
 return catalog(base).filter(r=>r.s<8&&r.id!==base.b[i].id).map(r=>{
  const draft=rezone(base,[...edits,{i,id:r.id}])
  const next=stress(draft,pins)
  return {r,delta:next.after-current.after,regular:next.normal.net-current.normal.net,
   diversity:next.normal.stats[1]-current.normal.stats[1]}
 }).sort((a,b)=>b.delta-a.delta||b.regular-a.regular||a.r.s-b.r.s)
}

// Trial settlement is applied once, only when the player chooses to continue.
export function settle(base,pins,edits){
 const {city,after,gain}=report(base,pins,edits)
 const closing={...city,recovery:{gain,changes:edits.length,pins:[...pins],net:after.after}}
 const next={...city,w:city.w+1,last:after.after,cash:city.cash+after.after,news:[],
  recovery:{...closing.recovery}}
 return [closing,next]
}
