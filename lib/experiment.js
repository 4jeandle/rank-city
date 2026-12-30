import {initial,calc,demand,catalog} from './game.js'

// The same parcels, starting cash, tenant pool and levels are used on both sides.
export function evidence(r,model){
 const pair=model?r.byModel?.[model]:r.counts
 const raw=model?r.ratios[model]:r.f
 if(!pair)return {raw,adjusted:raw}
 return {raw,adjusted:(pair[0]+2.4)/(pair[1]+12)}
}
export function plan(data,model,mix,adjust=false){
 const base=initial(data,mix?'누리시':'해온시')
 const pool=catalog(base).filter(r=>r.s<8&&(!model||Number.isFinite(r.ratios[model])))
 if(!pool.length)throw Error('비교 가능한 브랜드가 없습니다')
 const signal=r=>{
 const {raw,adjusted}=evidence(r,model)
 const rate=adjust?adjusted:raw
 return model?rate:.55/Math.sqrt(r.rank)+.45*rate
 }
 const counts=new Map(), industries=Array(8).fill(0)
 const b={}
 for(const [i,x] of Object.entries(base.b)){
 if(x.id==='p0'||x.id==='p1'){b[i]=x;continue}
 const merit=r=>signal(r)/(1+(counts.get(r.id)||0)*(mix?.95:.045)+industries[r.s]*(mix?.23:0))
 const winner=pool.reduce((a,r)=>merit(r)>merit(a)?r:a)
 counts.set(winner.id,(counts.get(winner.id)||0)+1)
 industries[winner.s]++
 b[i]={...x,id:winner.id}
 }
 return {...base,b}
}

export function stress(city,protectedTiles=[]){
 const normal=calc(city)
 const shops=normal.list.filter(t=>t.r.s!==8)
 const branches=new Map()
 for(const t of shops)branches.set(t.r.id,(branches.get(t.r.id)||0)+1)
 const losses=shops.map(t=>{
 const reliance=Math.min(.92,.65*demand(city,t.r)/100+.045*(branches.get(t.r.id)-1))
 const loss=Math.round(t.gross*reliance)
 return {...t,loss,saved:protectedTiles.includes(t.i)?loss:0}
 }).sort((a,b)=>b.loss-a.loss||a.i-b.i)
 const total=losses.reduce((s,t)=>s+t.loss,0),saved=losses.reduce((s,t)=>s+t.saved,0)
 return {normal,losses,total,saved,after:normal.net-total+saved,unique:branches.size}
}
export const address=i=>'ABCDEFGH'[i%8]+(1+(i>>3))
export const categoryURL=key=>'https://www.genrank.com/ko-kr/c/'+encodeURIComponent(key)
