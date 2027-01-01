'use client'
import {memo,useMemo,useRef,useEffect,useState} from 'react'
import {Canvas} from '@react-three/fiber'
import {Model,Boundary} from './CityModel'
import {film,worlds,available} from '../lib/film.js'
import {address,categoryURL} from '../lib/experiment.js'
import {scene} from '../lib/scene.js'
import {raster} from '../lib/view.js'
import {colors} from '../lib/game.js'

const cam={a:Math.PI/4,x:0,y:0,zoom:1,preview:true}
const Stage=memo(function Stage({city,focus,select,run}:any){
 const [flat,low]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null),pick=useRef<any>(null),last=useRef<any>(null)
 const click=useRef(select)
 click.current=select
 const view=useMemo(()=>{
 const previous=last.current
 const changed=previous?.city!==city||previous?.run!==run
 const transition:any={}
 if(city.towers&&previous?.city.towers&&previous.run===run){
 for(const id in city.towers)transition[id]=previous.city.b[id]?.id===city.b[id].id?previous.city.towers[id]/city.towers[id]:0
 }
 return {items:scene(city,focus),cam,compact:true,select:(n:number)=>click.current(n),anim:!changed?-1:city.towers&&previous?.run===run?-3:-2,transition,speed:city.towers&&!city.roofs?2:.41}
 },[city,focus,run])
 useEffect(()=>{last.current={city,run}},[city,run])
 useEffect(()=>{
 if(!flat)return
 const el=ref.current
 function draw(){if(el?.clientWidth&&el.clientHeight)pick.current=raster(el,view.items,cam)}
 const observer=new ResizeObserver(draw);observer.observe(el);draw()
 return ()=>observer.disconnect()
 },[flat,view])
 return <div className="screen3">{flat?<canvas ref={ref} onClick={e=>{const box=e.currentTarget.getBoundingClientRect();select(pick.current?.(e.clientX-box.left,e.clientY-box.top))}}/>:
 <Boundary fail={()=>low(true)}><Canvas frameloop="demand" dpr={[1,1.5]} gl={{alpha:true,antialias:true,toneMapping:0}} fallback={<button onClick={()=>low(true)}>간편 지도</button>}><Model v={view}/></Canvas></Boundary>}</div>
})

function Cities({data}:any){
 const keys=useMemo(()=>available(data),[data])
 const [order,choose]=useState<string[]>(keys.slice(0,3)),[run,replay]=useState(0),[focus,pick]=useState(-1)
 const list=useMemo(()=>worlds(data,order),[order,data])
 const plots=list[0]?.stores.map(t=>t.i)||[]
 const diff=plots.filter(i=>new Set(list.map(t=>t.city.b[i].id)).size>1)
 const spot=plots.includes(focus)?focus:diff[0]??plots[0]
 function replace(index:number,k:string){
 const all=[...order],other=all.indexOf(k)
 if(other>=0)all[other]=all[index]
 all[index]=k;choose(all);replay(run+1)
 }
 return <>
 <h1>같은 땅, 다른 AI</h1>
 <p>모델별 언급률로 가게를 지어요. 건물을 눌러 같은 주소를 비교하세요.</p>
 <div className="threeUp">{order.map((k,j)=>{
 const world=list[j],store=world?.stores.find(t=>t.i===spot)
 const r=store?.r,src=data.sources.find(t=>t.s===r?.s)
 return <div className="world" key={j}>
 <select value={k} aria-label={(j+1)+'번째 도시 AI'} onChange={e=>replace(j,e.target.value)}>{keys.map(id=><option key={id} value={id}>{data.models[id]}</option>)}</select>
 {world&&<><Stage city={world.city} focus={spot} run={run} select={pick}/>
 <strong>{world.unique}개 브랜드 · <button className="flagBtn" onClick={()=>pick(world.stores.find(t=>t.id===world.top.id).i)}><i style={{background:world.city.roofs[world.stores.find(t=>t.id===world.top.id).i]}}/>{world.top.name} {world.count}곳</button></strong>
 {src&&<a href={categoryURL(src.key)} target="_blank" rel="noreferrer">{address(spot)}　{r.name} · 언급 {r.byModel[k].join('/')}건 ↗</a>}
 <div className="strips">{data.sources.map(s=>{
 const n=world.stores.filter(t=>t.r.s===s.s).length
 return n?<span key={s.s} style={{borderColor:colors[s.s]}}>{s.name} {n}</span>:null
 })}</div></>}
 </div>
 })}</div>
 {list.length?<><h2>{plots.length}곳 중 {diff.length}곳의 가게가 달라요</h2>
 <button className="filmAction" onClick={()=>replay(run+1)}>다시 건설 ↻</button>
 <p>지붕색은 브랜드를, 본점 높이는 매장 수를 나타내요.</p>
 <p>공통 후보 {list[0].pool}개 · 언급률이 높을수록 먼저 입점하고, 같은 브랜드가 늘수록 감점해요.</p>
 <p>GenRank.com 한국 · {data.sources[0].from} ~ {data.sources[0].to} 측정 · 주소와 매장 수는 가상입니다.</p></>:<p>함께 비교할 자료가 부족합니다. 다른 모델을 골라 주세요.</p>}
 </>
}
function History({data}:any){
 const frames=useMemo(()=>film(data),[data])
 const [index,go]=useState(0),[playing,set]=useState(true),[focus,pick]=useState(-1),[run,reset]=useState(0)
 const frame=frames[index]
 useEffect(()=>{
 if(!playing||!frames.length)return
 const timer=setTimeout(()=>{if(index===frames.length-1)set(false);else go(index+1)},15000/frames.length)
 return ()=>clearTimeout(timer)
 },[index,playing,frames])
 if(!frame)return <p>이 기간은 관측 자료가 없어요.</p>
 const stores=frame.stores
 const highlight=stores.slice().sort((a,b)=>Math.abs((b.old??b.rank)-b.rank)-Math.abs((a.old??a.rank)-a.rank))[0]
 const chosen=stores.find(t=>t.i===focus)??highlight
 function select(i:number){if(stores.some(t=>t.i===i)){pick(i);set(false)}}
 const arrivals=stores.filter(t=>t.old>4)
 return <>
 <h1>{frame.week} 주의 도시</h1>
 <p>업종별 상위 4곳이 입점해요. 1위가 가장 높고 순위가 내려가면 건물이 낮아져요.</p>
 <div className="historyRow">
 <Stage city={frame.city} focus={chosen.i} select={select} run={run}/>
 <div className="ticker">
 <small>{index+1} / {frames.length}　·　{address(chosen.i)}　{chosen.src.name}</small>
 <h2>{chosen.r.name}</h2>
 <strong>{chosen.old?chosen.old+'위 → ':''}{chosen.rank}위</strong>
 <p>{!index?'첫 관측 장면':chosen.old?chosen.old===chosen.rank?'직전 관측과 같은 순위':Math.abs(chosen.old-chosen.rank)+'계단 '+(chosen.old>chosen.rank?'상승':'하락'):'직전 순위 미확인'}</p>
 <a href={categoryURL(chosen.src.key)} target="_blank" rel="noreferrer">GenRank.com · {frame.week} 주 ↗</a>
 <div className="trends">{stores.filter(t=>t.r.s===chosen.r.s).map(t=><button key={t.i} aria-pressed={t.i===chosen.i} onClick={()=>select(t.i)}>{t.rank}위　{t.r.name}</button>)}</div>
 <p>표시 {stores.length}곳 · {index?'직전 5~10위에서 진입 '+arrivals.length+'곳':'건물을 누르면 해당 상권을 볼 수 있어요.'}</p>
 </div></div>
 <div className="filmControls"><button className="filmAction" onClick={()=>{
 if(!playing&&index===frames.length-1){go(0);reset(run+1)}
 pick(-1);set(!playing)
 }}>{playing?'일시정지':index===frames.length-1?'다시 재생':'재생'}</button>
 <span>{frames[0].week}</span>
 <input aria-label="도시 관측 주차" type="range" min={0} max={frames.length-1} value={index} onChange={e=>{set(false);go(Number(e.target.value))}}/>
 <span>{frames.at(-1).week}</span></div>
 <p>GenRank.com 한국 종합 순위 · 건물과 입점은 가상입니다. 미측정과 10위 밖은 구분할 수 없어요.</p>
 </>
}
export default function Cinema({data,back,status,start}:any){
 const [mode,tab]=useState(start)
 return <div className="cinema">
 <div className="opNav"><b>RANK CITY</b><button onClick={back}>← 도전으로</button></div>
 <div className="movie">
 <div className="reel"><button aria-pressed={mode==='ai'} onClick={()=>tab('ai')}>AI 도시 비교</button><button aria-pressed={mode==='time'} onClick={()=>tab('time')}>15초 타임랩스</button></div>
 {!data?.live?<p>실제 추천 자료가 있어야 열 수 있어요. {status}</p>:mode==='ai'?(available(data).length>1?<Cities data={data}/>:<p>비교할 모델이 부족합니다.</p>):data.weeks.length>=2?<History data={data}/>:<><h1>도시의 기록을 준비하고 있어요</h1><p>{status.includes('대기')?'과거 자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.':'호출 한도를 지키기 위해 최신 자료 수집 후 약 1분 뒤 자동으로 불러옵니다.'}</p>{status.includes('대기')&&<button className="filmAction" onClick={()=>location.reload()}>새로고침</button>}</>}
 </div></div>
}
