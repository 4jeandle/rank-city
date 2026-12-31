import test from 'node:test'
import assert from 'node:assert/strict'
import {won,wonDelta,fullWon} from '../lib/won.js'
import {initial,advance,calc} from '../lib/game.js'
test('fictional KRW labels keep exact ledger values',()=>{
 for(const [v,label] of [[0,'0원'],[1,'1만 원'],[9999,'9,999만 원'],[10000,'1억 원'],[10865,'1억 865만 원'],[13500,'1.35억 원'],[125000,'12.5억 원'],[-10001,'−1억 1만 원']])assert.equal(won(v),label)
 assert.equal(wonDelta(795),'+795만 원')
 assert.equal(wonDelta(-795),'−795만 원')
 assert.equal(wonDelta(0),'0원')
 assert.equal(fullWon(10865),'108,650,000원')
})
test('weekly settlement is still in units of ten thousand won',()=>{
 const g=initial()
 assert.equal(fullWon(g.cash),'1,250,000,000원')
 assert.equal(advance(g).cash-g.cash,calc(g).net)
})
