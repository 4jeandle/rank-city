import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,calc,sample,advance} from '../lib/game.js'
import {play,setup} from '../lib/opening.js'
import {ledger,reportHTML,topBar,shopHTML,rail} from '../lib/dashboard.js'
import {stress} from '../lib/experiment.js'
import {wonDelta} from '../lib/won.js'

test('challenge metrics use the decision before the last store, leaving save state untouched',()=>{
 const {base,rounds}=setup(sample,0)
 const {city}=play(sample,0,[rounds[0].rows[1].id])
 const snapshot=JSON.stringify(city)
 const {sales,shares,growth}=ledger(city,[base,city])
 const before=calc(base).list.reduce((n,t)=>n+t.gross,0)
 assert.ok(Math.abs(shares.reduce((s,v)=>s+v.pct,0)-100)<1e-8)
 assert.equal(growth,(sales-before)/before*100)
 assert.ok(reportHTML(city,[base,city],true,true).includes(wonDelta(-stress(city).total)))
 assert.equal(JSON.stringify(city),snapshot)
})
test('empty plot and a week of zero sales never produce fictitious growth',()=>{
 const g=initial(sample,'빈 도시',0,false,true),history=[g,advance(g)]
 assert.equal(ledger(g,history).growth,null)
 assert.equal(ledger(g).pop,0)
 assert.doesNotMatch(reportHTML(g,history)+topBar(g,history)+rail('catalog'),/Infinity|NaN|undefined/)
})
test('brand names in shared UI are escaped',()=>{
 const g=initial(structuredClone(sample))
 const shop=calc(g).list.find(t=>t.r.s!==8)
 shop.r.name='<img onerror="alert(1)">'
 assert.match(shopHTML(g,shop.i),/&lt;img/)
 assert.doesNotMatch(reportHTML(g,[g]),/<img/)
})
test('rank comparisons require two observed weeks and exclude future snapshots',()=>{
 const g=initial(structuredClone(sample))
 g.data.weeks=['2026-11-01','2026-11-08','2026-11-15']
 g.data.rows.forEach(r=>{r.h={'2026-11-01':3,'2026-11-08':2,'2026-11-15':1}})
 g.hist=true;g.w=2
 const html=reportHTML(g,[g],true)
 assert.match(html,/3위 → 2위/)
 assert.doesNotMatch(html,/11-15/)
})

import {start} from '../lib/ui.js'
test('free play HUD can restore a saved city, build, upgrade, remove and settle without camera writes',()=>{
 const nodes={'#hud':{},'#flat':{},'#notice':{}},root={querySelector:s=>nodes[s]}
 const hud=nodes['#hud'],key='rank.city.3'
 const {data,...record}=initial(sample,'저장 도시',0,false,true)
 const mem=new Map([[key,JSON.stringify({data,log:[record]})]])
 globalThis.window=new EventTarget()
 globalThis.location={protocol:'file:'}
 globalThis.localStorage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 let view
 const stop=start(root,v=>view=v,null)
 const act=id=>hud.onclick({target:{closest:()=>({dataset:{act:id}})}})
 const city=()=>JSON.parse(mem.get(key)).log.at(-1)
 try{
 assert.match(hud.innerHTML,/저장 도시/)
 const prior=view.items
 act('in');act('rotate')
 assert.equal(view.items,prior)
 assert.deepEqual(city(),record)
 view.select(0);act('pick0-0');act('build')
 assert.equal(city().b[0].l,1)
 view.select(0);act('up')
 assert.equal(city().b[0].l,2)
 view.select(0);act('remove');act('demolish')
 assert.deepEqual(city().b,{})
 act('next')
 assert.equal(city().w,2)
 act('economy');assert.match(hud.innerHTML,/주간 매출 추이/)
 act('fold');assert.doesNotMatch(hud.innerHTML,/주간 매출 추이/)
 act('fold');assert.match(hud.innerHTML,/주간 매출 추이/)
 }finally{stop();delete globalThis.window;delete globalThis.location;delete globalThis.localStorage}
})
