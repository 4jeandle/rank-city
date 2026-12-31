import test from 'node:test'
import assert from 'node:assert/strict'
import {play,groups,signal} from '../lib/opening.js'
import {sample,calc} from '../lib/game.js'
test('every district has one deterministic baseline and valid budget',()=>{
 for(const group of groups(sample)){
 const choices=[]
 for(let n=0;n<3;n++){
 const {turns,city}=play(sample,group.s,choices)
 const turn=turns.at(-1)
 if(!n)assert.equal(turn.s,group.s)
 assert.ok(!city.b[turn.i])
 for(const o of turn.options){
 assert.equal(o.delta,calc(o.next).net-calc(city).net)
 assert.ok(o.next.cash>=0)
 }
 choices.push(turn.rows[0].id)
 }
 const a=play(sample,group.s,choices)
 assert.deepEqual(a.city,a.ai)
 assert.equal(a.margin,0)
 assert.deepEqual(a,play(sample,group.s,choices))
 }
})
test('only candidate ids advance the city and the source is immutable',()=>{
 const original=structuredClone(sample)
 const first=play(sample,0,[]).turns[0]
 const other=first.options[2]
 assert.equal(play(sample,0,[other.r.id]).margin,other.delta-first.options[0].delta)
 assert.throws(()=>play(sample,0,['p0']))
 assert.deepEqual(sample,original)
})
test('observed zero is different from no model trials',()=>{
 const data={models:{a:'A',b:'B',c:'C'}}
 assert.equal(signal({byModel:{a:[1,4],b:[0,0]}},data),null)
 const x=signal({byModel:{a:[1,4],b:[0,0],c:[0,9]}},data)
 assert.equal(x.total,2)
 assert.equal(x.gap,25)
 assert.equal(x.low.name,'C')
})
test('a partial response plays only supported rounds',()=>{
 const one={...sample,rows:sample.rows.slice(0,2)}
 assert.equal(play(one,6,[]).rounds.length,1)
 assert.equal(play(one,6,['0-1']).city.b[53].id,'0-1')
})
import {splits} from '../lib/opening.js'
test('only count a reversal when the first brand strictly loses on rates',()=>{
 const rows=[{byModel:{a:[2,10],b:[1,2],c:[1,2]}},{byModel:{a:[1,2],b:[2,4]}}]
 const x=splits(rows,{models:{a:'A',b:'B',c:'C'}})
 assert.equal(x.count,1)
 assert.equal(x.comparable.length,2)
 assert.deepEqual(x.comparable[1].winners,rows)
})
