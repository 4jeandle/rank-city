import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,advance,calc} from '../lib/game.js'
import {plan,stress} from '../lib/experiment.js'
import {offers,report,rezone,settle} from '../lib/recovery.js'
const base=plan(sample,'',false)
const ids=stress(base).losses.map(t=>t.i)
const pins=ids.slice(0,3)
const edits=ids.slice(3,7).map(i=>({i,id:offers(base,pins,[],i)[0].r.id}))
test('recovery quotes track both citywide nets and diversity across edits',()=>{
 const original=structuredClone(base),moves=[]
 for(const {i} of edits.slice(0,3)){
 const prev=report(base,pins,moves).after
 const choice=offers(base,pins,moves,i)[0]
 moves.push({i,id:choice.r.id})
 const {after,city}=report(base,pins,moves)
 assert.equal(after.after-prev.after,choice.delta)
 assert.equal(after.normal.net-prev.normal.net,choice.regular)
 assert.equal(after.normal.stats[1]-prev.normal.stats[1],choice.diversity)
 assert.deepEqual(city.b[i],{...base.b[i],id:choice.r.id})
 }
 assert.deepEqual(base,original)
 assert.deepEqual(rezone(base,[]),original)
 assert.deepEqual(offers(base,pins,moves,ids[7]),[])
})
test('reject invalid swaps and duplicate or excess addresses',()=>{
 for(const set of [edits,[edits[0],edits[0]],[{i:ids[0],id:'p1'}],[{i:ids[0],id:base.b[ids[0]].id}],[{i:90,id:edits[0].id}]])assert.throws(()=>rezone(base,set))
})
test('one crisis week settles once with or without changes',()=>{
 for(const moves of [[],edits.slice(0,3)]){
 const [first,second]=settle(base,pins,moves)
 const net=stress(first,pins).after
 assert.equal(second.w,2)
 assert.equal(second.cash,base.cash+net)
 assert.equal(second.last,net)
 assert.equal(advance(second).cash,base.cash+net+calc(second).net)
 assert.deepEqual(settle(base,pins,moves),[first,second])
 }
})
test('recovery goals check baseline against same support policy',()=>{
 const r=report(base,pins,[])
 assert.deepEqual(r.goals,[false,true,true])
 assert.equal(r.goal,Math.max(250,Math.round(r.before.total*.04)))
 assert.equal(r.gain,0)
})
