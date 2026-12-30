import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,change,advance,calc,demand,parallel,sample,price} from '../lib/game.js'
import {scene} from '../lib/scene.js'
import {market} from '../lib/market.ts'
test('deterministic city, budget and geometry',()=>{
 const g=initial(),a=calc(g)
 assert.deepEqual(scene(g),scene(initial()))
 assert.deepEqual(advance(g),advance(initial()))
 assert.equal(advance(g).cash,g.cash+a.net)
 assert.equal(a.net,a.list.reduce((n,t)=>n+t.gross-t.cost,0))
 assert.ok(a.stats.every(n=>n>=0&&n<=100))
})
test('build, upgrade, remove, reject overspending and overlap',()=>{
 const g=initial(sample,'A',0,false,true)
 const b=change(g,0,'build','0-0')
 assert.equal(g.cash-b.cash,price(sample.rows[0]))
 assert.throws(()=>change(b,0,'build','0-1'))
 assert.throws(()=>change({...g,cash:0},0,'build','0-1'))
 const up=change(b,0,'up','0-0')
 assert.equal(up.b[0].l,2)
 assert.equal(change(up,0,'remove').b[0],undefined)
})
test('industry mix improves diversity',()=>{
 let g=change(initial(sample,'B',0,false,true),1,'build','0-0')
 assert.ok(calc(change(g,2,'build','1-0')).stats[1]>calc(change(g,2,'build','0-0')).stats[1])
})
test('historical ranks do not use future frequency',()=>{
 const r={...sample.rows[0],h:{a:4,b:1}}
 const g=initial({...sample,rows:[r],weeks:['a','b']},'C',0,true,true)
 assert.equal(demand(g,r),50)
 assert.equal(demand(advance(g),r),100)
 assert.throws(()=>advance(advance(g)))
})
test('API key guard, matrix, time series, model choices, cache and quota (synthetic responses)',async()=>{
 delete process.env.GENRANK_API_KEY
 assert.equal((await market()).status,503)
 process.env.GENRANK_API_KEY='fixture'
 let calls=0
 globalThis.fetch=async url=>{
 calls++
 const r={name:'샘플',id:'a',rank:1,total:{mentions:3,trials:6},cells:[{model_id:'A',mentions:3,trials:6}]}
 return Response.json(url.includes('/matrix')?{rows:[r],surfaces:[{model_id:'A',name:'A'}],window:{from_week:'2026-11-01',to_week:'2026-11-22'}}:url.includes('/history')?{weeks:[{week_start:'2026-11-22'}],points:[{entity_id:'a',rank:1,week_start:'2026-11-22'}]}:{categories:[{name_ko:'커피',brands:3,questions:2,key:'fixture'}]})
 }
 const d=await (await market()).json()
 assert.equal(d.rows[0].f,.5)
 assert.equal(d.rows[0].h['2026-11-22'],1)
 assert.equal(parallel(initial(d),'A').b[8].id,'0-a')
 await market()
 assert.equal(calls,3)
 const other=await import('../lib/market.ts?retry')
 globalThis.fetch=async()=>new Response('',{status:429,headers:{'Retry-After':'90'}})
 assert.equal((await other.market()).status,429)
 assert.ok(Number((await other.market()).headers.get('Retry-After'))>=89)
})
