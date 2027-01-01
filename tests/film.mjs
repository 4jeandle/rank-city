import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,calc} from '../lib/game.js'
import {available,worlds,film,profile,ticket,opponent} from '../lib/film.js'
import {play} from '../lib/opening.js'
import {scene} from '../lib/scene.js'

const data={...sample,live:true,models:{a:'GPT',b:'Claude',c:'Gemini',d:'Absent'},
 sources:Array.from({length:8},(_,s)=>({s,key:'s'+s,to:'2026-12-27'})),
 rows:sample.rows.map((r,i)=>({...r,ratios:{a:i===0?1:0,b:i===8?1:0,c:i===4?1:0},h:{}}))}
test('same land, different measured signals, no missing models',()=>{
 const ids=available(data)
 assert.deepEqual(ids,['a','c','b'])
 const a=worlds(data,ids)
 assert.deepEqual(a.map(w=>w.top.id),['0-0','1-0','2-0'])
 for(const w of a)assert.deepEqual(w.stores.map(t=>t.i),a[0].stores.map(t=>t.i))
 assert.deepEqual(available(sample),[])
 assert.deepEqual(worlds(data,['a','d']),[])
})
test('observations retain addresses, rank moves change height and missing ranks stay missing',()=>{
 const weeks=['2026-12-06','2026-12-13','2026-12-20']
 const raw={...data,weeks,rows:data.rows.map((r,i)=>({...r,h:i===0?{[weeks[0]]:3,[weeks[1]]:1}:i===1?{[weeks[0]]:1,[weeks[1]]:3,[weeks[2]]:1}:i===2?{[weeks[1]]:4,[weeks[2]]:2}:{}}))}
 const [a,b,c]=film(raw)
 const first=a.stores.find(t=>t.rank===3)
 assert.equal(b.stores[0].i,first.i)
 assert.ok(b.city.towers[first.i]>a.city.towers[first.i])
 assert.equal(b.stores[2].old,undefined)
 assert.equal(c.stores.length,2)
 assert.ok(scene(b.city,-1).every(p=>Number.isFinite(p.h)))
 assert.deepEqual(film({...raw,live:false}),[])
})
test('shared results are recomputed in the correct sector, not accepted as scores',()=>{
 const first=3
 const ids=play(data,first,[]).rounds.map((r,i)=>r.rows[i].id)
 const a=play(data,first,ids)
 assert.equal(ticket(a),'123')
 assert.equal(profile(a).alternatives,2)
 const b=opponent(data,first,'2026-12-27',ticket(a))
 assert.deepEqual(profile(a),profile(b))
 assert.equal(calc(b.city).net-calc(b.ai).net,a.margin)
 for(const code of ['124','11','1111','1.2',''])assert.equal(opponent(data,first,'2026-12-27',code),null)
 assert.equal(opponent(data,first,'2026-12-20','123'),null)
 assert.equal(opponent(data,undefined,'2026-12-27','123'),null)
})
