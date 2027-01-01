'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Canvas} from '@react-three/fiber'
import {Boundary,Model} from './CityModel'
import {scene} from '../lib/scene.js'
import {raster} from '../lib/view.js'
import {sectors,colors} from '../lib/game.js'
import {address,categoryURL,stress} from '../lib/experiment.js'
import {LIMIT,offers,report,settle} from '../lib/recovery.js'

const number=(v:number)=>v.toLocaleString('en-US')
const delta=(v:number)=>(v>0?'+':'')+number(v)
import {won as money,wonDelta} from '../lib/won.js'

export function Miniature({city,focus,hot,edits,select,review,interactive,simple}:any){
 const [mode,setMode]=useState(false),[angle,rotate]=useState(1)
 const canvas=useRef<HTMLCanvasElement>(null),pick=useRef<any>(null)
 const [pos,move]=useState({x:0,y:0,zoom:1})
 const touches=useRef(new Map<number,number[]>()),drag=useRef(false)
 const zoom=(scale:number)=>move(p=>({...p,zoom:Math.min(3,Math.max(.62,p.zoom*scale))}))
 const cam={a:Math.PI/4*angle,...pos,preview:true}
 const flat=mode||simple
 function pan(e:any){
 const t=touches.current,p=t.get(e.pointerId)
 if(!p)return
 const x=e.clientX,y=e.clientY,dx=x-p[0],dy=y-p[1]
 if(!drag.current&&Math.hypot(dx,dy)<4)return
 drag.current=true
 const other=[...t.entries()].find(([id])=>id!==e.pointerId)?.[1]
 if(other)zoom(Math.hypot(x-other[0],y-other[1])/Math.max(1,Math.hypot(p[0]-other[0],p[1]-other[1])))
 else move(o=>({...o,x:o.x+dx,y:o.y+dy}))
 t.set(e.pointerId,[x,y])
 }
 const items=useMemo(()=>{
 const shapes=scene(city,focus)
 const markers=new Map<number,string>()
 for(const t of hot)markers.set(t.i,'#ff6146')
 for(const e of edits)markers.set(e.i,'#00b690')
 if(!review)markers.set(focus,'#ffbc28')
 for(const [id,color] of markers){
 const parts=shapes.filter(p=>p.id===id),base=parts[0]
 if(!base)continue
 const y=Math.max(...parts.map(p=>p.y+p.h/2))
 const add=(height:number,w:number,h:number,c:string,k=0)=>shapes.push({...base,y:y+height,w,h,d:w,c,k})
 add(.24,.035,.48,'#203549')
 add(.55,.39,.39,'#fff9de',2)
 add(.55,.43,.28,color,2)
 add(.76,.21,.06,color,2)
 }
 return shapes
 },[city,focus,hot,edits,review])
 useEffect(()=>{
 if(!flat)return
 const el=canvas.current
 const paint=()=>{if(el.clientWidth&&el.clientHeight)pick.current=raster(el,items,cam)}
 const obs=new ResizeObserver(paint);obs.observe(el);paint()
 return ()=>obs.disconnect()
 },[flat,items,angle,pos])
 return <div className="maquette" onPointerDownCapture={e=>{
 if(!interactive||(e.target as HTMLElement).tagName!=='CANVAS')return
 touches.current.set(e.pointerId,[e.clientX,e.clientY]);drag.current=touches.current.size>1
 ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
 }} onPointerMove={pan} onPointerUp={e=>{touches.current.delete(e.pointerId)}} onPointerCancel={e=>{touches.current.delete(e.pointerId)}} onWheel={e=>{if(interactive)zoom(Math.exp(-e.deltaY*.001))}} onClickCapture={e=>{if(drag.current&&(e.target as HTMLElement).tagName==='CANVAS')e.stopPropagation()}}>
 {flat?<canvas ref={canvas} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();select(pick.current?.(e.clientX-r.left,e.clientY-r.top))}}/>:
 <Boundary fail={()=>setMode(true)}><Canvas shadows dpr={[1,1.6]} gl={{alpha:true,antialias:true,toneMapping:0}} frameloop="demand" fallback={<button onClick={()=>setMode(true)}>간편 지도로 보기</button>}><Model v={{cam,items,select,compact:true,anim:edits.at(-1)?.i??-1}}/></Canvas></Boundary>}
 <div className="bearing">{interactive&&<><button aria-label="축소" onClick={()=>zoom(1/1.2)}>−</button><button aria-label="확대" onClick={()=>zoom(1.2)}>＋</button><button aria-label="원위치" onClick={()=>{move({x:0,y:0,zoom:1});rotate(1)}}>◎</button></>}<button onClick={()=>rotate(angle-2)} aria-label="왼쪽 회전">↶</button><button onClick={()=>rotate(angle+2)} aria-label="오른쪽 회전">↷</button></div>
 </div>
}

export default function Recovery({base,pins,side,back,onEnter}:any){
 const [edits,setEdits]=useState<{i:number,id:string}[]>([])
 const [chosen,pick]=useState<number|null>(null),[filter,by]=useState(-1)
 const [review,finish]=useState(false),[hint,tell]=useState('')
 const [candidate,setCandidate]=useState('')
 const result=useMemo(()=>report(base,pins,edits),[base,pins,edits])
 const {city,after,before,gain,goal,normalFloor,goals,won}=result
 const hot=useMemo(()=>after.losses.filter(t=>!edits.some(e=>e.i===t.i)).sort((a,b)=>(a.net-a.loss+a.saved)-(b.net-b.loss+b.saved)||a.i-b.i).slice(0,3),[result])
 const i=chosen??hot[0]?.i
 const now=after.losses.find(t=>t.i===i)
 const list=useMemo(()=>offers(base,pins,edits,i),[base,pins,edits,i])
 const options=list.filter(x=>filter===-1||x.r.s===filter)
 const selected=options.find(x=>x.r.id===candidate)??options[0]
 const ready=review||edits.length===LIMIT
 const src=base.data.sources.find(s=>s.s===selected?.r.s)
 function select(n:number){
 if(ready||n==null||n<0)return
 if(edits.some(e=>e.i===n)){tell('이미 교체한 건물입니다. 되돌리기로 취소할 수 있어요.');return}
 if(!after.losses.some(t=>t.i===n)){tell('상업 건물을 선택하세요. 공원과 빈 부지는 유지됩니다.');return}
 tell('');pick(n);by(-1);setCandidate('')
 }
 function update(next:typeof edits){
 setEdits(next);finish(false);pick(null);setCandidate('');by(-1);tell('')
 }
 function enter(){
 const history=settle(base,pins,edits)
 onEnter(history[1],history)
 }
 const nextStats=[['중단 손익',before.after,after.after],['평시 손익',before.normal.net,after.normal.net],['다양성',before.normal.stats[1],after.normal.stats[1]]]
 const stars=goals.filter(Boolean).length
 return <div className="rebuild">
 <div className="rcBar"><button onClick={back}>← 실험 결과</button><b>RANK CITY <span>/ 02</span></b><div>교체권 {LIMIT-edits.length} / {LIMIT}</div></div>
 <div className="rcGrid">
 <div className="rcField">
 <div className="rcLead"><small>{side} 도시 · {base.name} / 가상 위기 시뮬레이션</small>
 <h1>{ready?(won?'세 가지 목표를 모두 달성했어요':'재설계 결과를 확인하세요'):'세 곳을 바꿔 상권을 살려 보세요'}</h1>
 <p>{ready?'같은 주차와 지원 부지로 다시 계산했습니다.':'지도에서 건물을 고르세요. 빨간 표식은 추천 중단 후 순수익이 가장 낮은 점포입니다.'}</p></div>
 <Miniature city={city} focus={ready?-1:i} hot={hot} edits={edits} review={ready} select={select}/>
 <div className="mapKey"><span>● 저수익</span><span>● 선택</span><span>● 교체 완료</span></div>
 <div className="rcMeters" aria-live="polite">{nextStats.map(([label,prev,next],k)=><div key={k}><small>{label}</small><b>{k===2?next+'점':money(Number(next))}</b><em className={next<prev?'debit':''}>{k===2?delta(Number(next)-Number(prev))+'점':wonDelta(Number(next)-Number(prev))}</em></div>)}</div>
 <div className="rcFoot">{base.data.live?'출처 GenRank.com · '+base.data.sources[0].to+' 주 기준':'테스트 데이터'} · 지원 부지 {pins.map(address).join(', ')||'없음'} · 가상 원화 · 교체 비용 면제</div>
 </div>
 <div className="rcPanel">
 <div className="rcGoals"><div><strong>복구 목표</strong><b>{stars} / 3</b></div>
 {['중단 손익 '+money(goal)+' 이상 개선','평시 손익 '+money(normalFloor)+' 이상 유지','다양성 '+before.normal.stats[1]+'점 이상 유지'].map((t,k)=><span key={k} className={goals[k]?'met':''}>{goals[k]?'✓':'○'} {t}</span>)}</div>
 {ready?<div className="rcSummary">
 <small>추천 중단 후 순수익</small>
 <h2>{money(before.after)} → {money(after.after)}</h2>
 <p>{gain>=0?'같은 위기에서 '+money(gain)+'만큼 더 지켰습니다.':'기존 배치보다 손익이 '+money(-gain)+' 줄었습니다.'}</p>
 {edits.map(e=><div key={e.i}><b>{address(e.i)}</b> {before.losses.find(t=>t.i===e.i)?.r.name} → {after.losses.find(t=>t.i===e.i)?.r.name}</div>)}
 <p>1주차 위기 손익을 한 번 반영합니다. 2주차는 자금 {money(base.cash+after.after)}로 시작합니다. 기존 실험 도시 저장은 교체되고 일반 도시는 유지됩니다.</p>
 <button className="rcMain" onClick={enter}>이 배치로 2주차 시작 →</button>
 <button onClick={()=>update(edits.length===LIMIT?edits.slice(0,-1):edits)}>수정하기</button><button onClick={()=>update([])}>처음부터</button>
 </div>:<>
 <div className="rcPick">
 <div className="rcQuick">{hot.map(t=><button key={t.i} className={t.i===i?'picked':''} onClick={()=>select(t.i)}>{address(t.i)} · {wonDelta(t.net-t.loss+t.saved)}</button>)}</div>
 <h2>{address(i)}　{now?.r.name}</h2>
 <p>{hint||('점포 손익 '+money(now.net-now.loss+now.saved)+' · 같은 브랜드 '+after.losses.filter(t=>t.id===now.id).length+'곳'+(pins.includes(i)?' · 지원 부지':''))}</p>
 <label>입점 후보<select value={filter} onChange={e=>{by(Number(e.target.value));setCandidate('')}}><option value={-1}>모든 업종</option>{sectors.map((s,n)=>list.some(x=>x.r.s===n)?<option value={n} key={s}>{s}</option>:null)}</select></label>
 <small>교체 시 도시 전체 손익 변화 · 중단 / 평시</small>
 <div className="rcList">{options.map(o=><button key={o.r.id} aria-pressed={selected===o} onClick={()=>setCandidate(o.r.id)}>
 <span><i style={{background:colors[o.r.s]}}/>{o.r.name}</span><b>{wonDelta(o.delta)}</b><span>{wonDelta(o.regular)}</span></button>)}</div>
 {selected&&<div className="rcFact">{sectors[selected.r.s]} · {selected.r.rank}위 · 언급 {selected.r.counts?.join('/')??Math.round(selected.r.f*100)+'%'} · 다양성 {delta(selected.diversity)}점
 {src&&<a href={categoryURL(src.key)} target="_blank" rel="noreferrer">GenRank.com ↗</a>}</div>}
 </div>
 <div className="rcActions">
 <button className="rcMain" disabled={!selected} onClick={()=>update([...edits,{i,id:selected.r.id}])}>{selected?.r.name} 입점 →</button>
 <button disabled={!edits.length} onClick={()=>update(edits.slice(0,-1))}>한 단계 취소</button>
 <button onClick={()=>finish(true)}>{edits.length?'결과 보기':'교체 없이 경영'}</button>
 </div></>}
 </div>
 </div>
 </div>
}
