import {poster} from '../../../Poster'
import {krwDigits} from '../../../../lib/won.js'
import {lookup} from '../../../../lib/brief'
export const dynamic='force-dynamic'
export const preferredRegion='icn1'
export default async function Image({params}:any){
 const {kind,src,turn,row,ev}=await lookup(params)
 if(!src)return poster()
 const delta=turn.options.find(o=>o.r.id===row.id).delta
 return poster(kind.toUpperCase()+'  /  '+src.to,kind==='brand'?'AI gap: '+(ev?.gap??'—')+' pp':(delta>0?'+':'')+krwDigits(delta)+' KRW / wk')
}
