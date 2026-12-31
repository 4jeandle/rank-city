import {groups,play,signal} from './opening.js'
import {snapshot} from './snapshot'
import {notFound} from 'next/navigation'
export async function lookup(params:any){
 const {kind,slug}=await params
 const {live,status}=await snapshot()
 if(!live)return {status}
 const all=groups(live)
 const group=all.find(g=>kind==='brand'?g.rows.some(r=>r.id===slug):g.src.key===slug)
 if(!group||!['brand','district','mission'].includes(kind))notFound()
 const {src,rows,s}=group
 const turn=play(live,s,[]).turns[0]
 const row=kind==='brand'?rows.find(r=>r.id===slug):rows[0]
 const ev=signal(row,live)
 const title=kind==='brand'?row.name+'의 AI 언급률과 입점 효과':kind==='district'?src.name+' 상권에서 1위를 이겨라':src.name+' 가게, 경쟁점이 많아도 1위가 유리할까?'
 const description=src.to+' 주 기준 GenRank.com 한국 '+src.name+' 지수로 '+row.name+' 등 '+rows.length+'개 브랜드의 입점 효과를 같은 가상 부지에서 비교합니다.'
 return {title,description,kind,row,src,turn,ev,all,live}
}
