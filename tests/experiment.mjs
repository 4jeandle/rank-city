import test from 'node:test'
import assert from 'node:assert/strict'
import {plan,stress} from '../lib/experiment.js'
import {sample,calc} from '../lib/game.js'

test('same parcels and levels, independent policies and no state mutation',()=>{
 const a=plan(sample,'',false), b=plan(sample,'',true)
 assert.equal(a.cash,b.cash)
 assert.deepEqual(Object.keys(a.b),Object.keys(b.b))
 for(const [i,x] of Object.entries(a.b)){
 assert.equal(x.l,b.b[i].l)
 if(x.id.startsWith('p'))assert.deepEqual(x,b.b[i])
 }
 assert.notDeepEqual(a.b,b.b)
 assert.deepEqual(a,plan(sample,'',false))
})
test('support covers only lost gross revenue on selected plots',()=>{
 const c=plan(sample,'',false),baseline=stress(c),top=baseline.losses.slice(0,3)
 const result=stress(c,top.map(x=>x.i))
 assert.equal(result.after-baseline.after,top.reduce((s,t)=>s+t.loss,0))
 assert.equal(result.total,baseline.total)
 assert.ok(result.after<=calc(c).net)
 assert.ok(result.losses.every(x=>x.loss>=0&&x.loss<=x.gross))
 assert.deepEqual(stress(c,[top[0].i,top[0].i]),stress(c,[top[0].i]))
})
test('different measured model ratios change tenants with the policy fixed',()=>{
 const data={...sample,rows:sample.rows.map((r,i)=>({...r,ratios:{m:i===0?1:0,n:i===1?1:0}}))}
 const a=plan(data,'m',true),b=plan(data,'n',true)
 assert.notDeepEqual(a.b,b.b)
 assert.equal(stress(a).unique,1)
 assert.throws(()=>plan(data,'unmeasured',false))
})
test('reset data at midnight in Korea, not at UTC midnight',async()=>{
 const {koreanDay}=await import('../lib/market.ts')
 assert.equal(koreanDay(Date.parse('2026-12-31T14:59:59Z')),'2026-12-31')
 assert.equal(koreanDay(Date.parse('2026-12-31T15:00:00Z')),'2027-01-01')
})
test('small samples are moderated more, without rewriting GenRank counts',async()=>{
 const {evidence}=await import('../lib/experiment.js')
 const a={counts:[5,5],f:1},b={counts:[100,100],f:1}
 assert.ok(evidence(a,'').adjusted<evidence(b,'').adjusted)
 assert.equal(evidence(a,'').raw,1)
 assert.deepEqual(a.counts,[5,5])
})
test('historical points merge by category and id without changing live measurements',async()=>{
 const {mergeHistory}=await import('../lib/game.js')
 const base={...sample,sources:[{s:0,key:'coffee'}]}
 const h={sources:base.sources,weeks:['2026-12-06'],rows:[{s:0,id:'0-0',h:{'2026-12-06':3}}]}
 const result=mergeHistory(base,h)
 assert.equal(result.rows[0].rank,1)
 assert.equal(result.rows[0].h['2026-12-06'],3)
 assert.deepEqual(base.rows[0].h,{})
 assert.throws(()=>mergeHistory(base,{...h,sources:[]}))
})
test('late sector opens only when measured, ranks beyond 10 are excluded',async()=>{
 const {mergeHistory,catalog,initial,advance}=await import('../lib/game.js')
 const sources=[{s:0,key:'x'},{s:1,key:'y'}]
 const data=mergeHistory({...sample,sources},{sources,weeks:['2026-12-27'],rows:[
 {s:0,id:'0-0',h:{'2026-12-20':2,'2026-12-27':67}},
 {s:1,id:'1-0',h:{'2026-12-27':3}}]})
 const g=initial(data,'항구',0,true)
 assert.deepEqual(data.weeks,['2026-12-20','2026-12-27'])
 assert.equal(catalog(g)[0].id,'0-0')
 assert.equal(catalog(advance(g))[0].id,'1-0')
 assert.ok(advance(g).news.some(x=>x.includes('미측정')))
})
