'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import Recovery from './Recovery'
import {scene} from '../lib/scene.js'
import {raster} from '../lib/view.js'
import {sample,sectors} from '../lib/game.js'
import {address,categoryURL,plan,stress,evidence} from '../lib/experiment.js'

const cash=(n:number)=>(n<0?'−':'')+'₡ '+Math.abs(n).toLocaleString('en-US')
const blank:number[]=[]
function Island({city,night,chosen,inspect,onTile,losses,peak,heat}:any){
 const ref=useRef<HTMLCanvasElement>(null)
 const pick=useRef<any>(null)
 useEffect(()=>{
 const el=ref.current
 const shapes=scene(city,inspect)
 const risks=new Map<number,number>(losses.map(t=>[t.i,t.loss/peak]))
 const items=shapes.map(p=>{
 if(p.id<0)return p
 if(chosen.includes(p.id))return {...p,c:p.y<.2?'#ffbf20':p.c}
 if(heat&&!night&&risks.has(p.id)&&p.y>.16){
 const risk=risks.get(p.id)!
 return {...p,c:risk>=.66?'#ee5941':risk>=.33?'#ffae48':'#51b8b0'}
 }
 if(!night)return p
 if(p.y<.16)return {...p,c:'#405e66'}
 return {...p,c:({'#48758b':'#ffcc72','#71bbdc':'#ffdb8a','#377caa':'#284764','#fff9e9':'#506a82','#e4dfd0':'#879092'})[p.c]||p.c}
 })
 for(const id of chosen){
 const tile=items.filter(p=>p.id===id),base=tile[0]
 if(!base)continue
 const y=Math.max(...tile.map(p=>p.y+p.h/2))
 items.push({...base,w:.045,h:.61,d:.045,y:y+.31,c:'#25384a'},{...base,w:.4,h:.38,d:.4,y:y+.69,k:1,c:'#ffb000'})
 }
 function paint(){if(el.clientWidth&&el.clientHeight)pick.current=raster(el,items,{preview:true,a:Math.PI/4,x:0,y:0,zoom:1})}
 const observer=new ResizeObserver(paint);observer.observe(el);paint()
 return ()=>observer.disconnect()
 },[city,night,chosen,inspect,heat,losses,peak])
 return <canvas ref={ref} aria-label={city.name+' 부지 선택'} onClick={e=>{
 const rect=e.currentTarget.getBoundingClientRect()
 const id=pick.current?.(e.clientX-rect.left,e.clientY-rect.top)
 if(id>=0)onTile(id)
 }}/>
}

export default function Experiment({home,onEnter,live,status,canResume}:any){
 const [source,setSource]=useState<any>(null),[models,setModels]=useState(['',''])
 const [pins,pin]=useState<number[]>(blank),[night,setNight]=useState(false)
 const [inspect,inspectAt]=useState(-1),[note,tell]=useState(''),[detail,open]=useState(false)
 const [heat,setHeat]=useState(false)
 const [adjust,setAdjust]=useState(true)
 const [mission,startMission]=useState<number|null>(null)
 const [shared,setShared]=useState(false)
 useEffect(()=>{const close=(e:KeyboardEvent)=>{if(e.key==='Escape')open(false)};window.addEventListener('keydown',close);return ()=>window.removeEventListener('keydown',close)},[])
 const [target,setTarget]=useState<number|null>(null),readLink=useRef(false)
 useEffect(()=>{
 if(readLink.current)return
 const params=new URLSearchParams(location.search)
 const version=params.get('trial')
 if(!version)return
 if(version!=='demo'&&!live&&status==='연결 확인 중')return
 if(version!=='demo'&&!live&&status==='추천 자료 확인 중')return
 readLink.current=true
 const snapshot=version==='demo'?sample:live
 if(!snapshot||version!=='demo'&&version!==snapshot.sources[0]?.to){tell('같은 측정 주를 불러올 수 없어 새 도전으로 시작합니다.');return}
 const pair=['a','b'].map(k=>params.get(k)||'')
 if(pair.some(k=>k&&!snapshot.rows.some(r=>r.rank&&Number.isFinite(r.ratios[k]))))return
 const ids=(params.get('support')||'').split('.').filter(Boolean).map(Number)
 if(ids.length>3||ids.some(i=>!Number.isInteger(i)||i<0||i>=64))return
 const weighted=params.get('raw')!=='1';setAdjust(weighted)
 const benchmark=pair.map((m,j)=>stress(plan(snapshot,m,j===1&&pair[0]===pair[1],weighted),ids))
 setSource(snapshot);setModels(pair);setTarget(benchmark[0].saved+benchmark[1].saved)
 },[live,status])
 function challenge(){
 const u=new URL('/',location.origin)
 u.searchParams.set('trial',data.live?data.sources[0].to:'demo')
 if(!adjust)u.searchParams.set('raw','1')
 if(models[0])u.searchParams.set('a',models[0])
 if(models[1])u.searchParams.set('b',models[1])
 u.searchParams.set('support',pins.join('.'))
 navigator.clipboard.writeText(u.href).then(()=>tell('도전 링크를 복사했어요. 친구가 같은 조건으로 내 기록에 도전할 수 있어요.')).catch(()=>window.prompt('도전 링크',u.href))
 }
 const data=source||live||sample
 const comparing=models[0]!==models[1]
 const labels=comparing?['추천 우선','추천 우선']:['추천 우선','다양성 우선']
 const pairOfCities=(weighted:boolean)=>[plan(data,models[0],false,weighted),{...plan(data,models[1],!comparing,weighted),name:'누리시'}]
 const cities=useMemo(()=>pairOfCities(adjust),[data,models,adjust])
 const alternative=useMemo(()=>pairOfCities(!adjust),[data,models,adjust])
 const shifted=cities.reduce((n,c,j)=>n+Object.keys(c.b).filter(i=>c.b[i].id!==alternative[j].b[i].id).length,0)
 const result=useMemo(()=>cities.map(c=>stress(c,pins)),[cities,pins])
 const [left,right]=result
 const priority=left.losses.map(t=>({i:t.i,loss:t.loss+(right.losses.find(z=>z.i===t.i)?.loss||0)})).sort((a,b)=>b.loss-a.loss)
 const possible=priority.slice(0,3).reduce((n,t)=>n+t.loss,0)
 const saved=left.saved+right.saved
 const changed=left.losses.filter(t=>cities[1].b[t.i]?.id!==t.id).length
 const biggest=left.losses.map(t=>({i:t.i,gap:Math.abs(t.loss-t.saved-(right.losses.find(z=>z.i===t.i)?.loss||0)+(right.losses.find(z=>z.i===t.i)?.saved||0))})).sort((a,b)=>b.gap-a.gap)[0]
 const focus=inspect<0?biggest.i:inspect
 const winner=left.total-left.saved===right.total-right.saved?'두 도시의 손실이 같아요':left.total-left.saved<right.total-right.saved?'A의 손실이 적어요':'B의 손실이 적어요'
 const modelOptions=Object.keys(data.models).filter(k=>data.rows.some(r=>r.rank&&Number.isFinite(r.ratios[k])))
 function freeze(){if(!source)setSource(data)}
 function choose(i:number){
 freeze()
 if(!priority.some(p=>p.i===i)){tell('상업 건물을 눌러 주세요. 공원과 빈 부지는 지원 대상에서 제외됩니다.');return}
 inspectAt(i);tell('')
 if(night){open(true);return}
 if(pins.includes(i))pin(pins.filter(p=>p!==i))
 else if(pins.length<3)pin([...pins,i])
 else tell('지원권을 모두 썼어요. 노란 표식이나 아래 주소를 눌러 회수하세요.')
 }
 function replay(){pin(blank);setNight(false);inspectAt(-1);tell('');open(false);setShared(false)}
 function fresh(){setTarget(null);replay();setModels(['','']);setSource(null)}
 const sourceText=data.live?'출처 GenRank.com · 한국 '+data.sources[0].to+' 주 기준':'가상 브랜드 · 테스트 데이터'
 async function share(){
 const can=document.createElement('canvas');can.width=1400;can.height=860
 const ctx=can.getContext('2d')!
 ctx.fillStyle='#183444';ctx.fillRect(0,0,1400,860)
 ctx.fillStyle='white';ctx.font='bold 32px sans-serif';ctx.fillText('RANK CITY     /     '+sourceText,55,68)
 ctx.font='bold 51px sans-serif';ctx.fillText('AI 추천이 끊긴 한 주, '+cash(saved)+' 방어',55,150)
 document.querySelectorAll<HTMLCanvasElement>('.duel canvas').forEach((el,i)=>{
 const k=Math.min(650/el.width,430/el.height)
 ctx.drawImage(el,350+i*700-el.width*k/2,400-el.height*k/2,el.width*k,el.height*k)
 ctx.textAlign='center';ctx.font='bold 29px sans-serif';ctx.fillStyle='#ffffff'
 ctx.fillText(labels[i]+'   ·   '+(data.models[models[i]]||'전체'),350+i*700,657)
 ctx.fillText(cash(result[i].normal.net)+' → '+cash(result[i].after),350+i*700,712)
 })
 ctx.font='24px sans-serif';ctx.fillStyle='#bee5e6';ctx.fillText('가상 주간 순수익   /   지원 부지 '+(pins.map(address).join(' · ')||'없음')+'   /   '+(data.live&&adjust?'답변 수 보정 · ':'')+'rank-city.vercel.app',700,800)
 can.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='rank-city-rescue.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);setShared(true)})
 }
 if(mission!==null)return <Recovery base={cities[mission]} pins={pins} side={mission?'B':'A'} back={()=>startMission(null)} onEnter={onEnter}/>
 return <div className={'lab'+(night?' dusk':'')}>
 <div className="mast"><button onClick={home} className="wordmark" title="첫 가게 도전으로"><svg width="30" height="32" viewBox="0 0 30 32" fill="none" stroke="#ee602d" strokeWidth="4"><path d="M3 29V11L10 7V29M13 29V6L20 3V29M22 13L27 10V29"/></svg>RANK CITY</button>
 <button className="origin" onClick={()=>open(true)}>{!live&&status==='추천 자료 확인 중'?'GenRank.com 연결 중 · 가상 미리보기':sourceText} ↗</button>
 <button className="resume" onClick={()=>onEnter(null)}>{canResume?'내 도시 이어하기':'자유 경영'} →</button></div>
 <div className="labbody">
 <div className="headline">
 {data.live&&!night?<button className="sampleSwitch" aria-pressed={adjust} onClick={()=>{freeze();setAdjust(!adjust);setTarget(null);replay()}}><em/> 답변 수 보정 {adjust?'켜짐':'꺼짐'} · 전환 시 두 도시 합계 {shifted}곳 변경</button>:<div className="eyebrow"><span/> {night?'AFTER THE BLACKOUT':'CITY EXPERIMENT  /  01'} <span/></div>}
 <h1>{night?'지원권으로 막은 손실  '+cash(saved):'AI 추천이 멈추면 어느 도시가 버틸까?'}</h1>
 <p>{night?'최적 선택 대비 '+(possible?Math.round(saved/possible*100):0)+'% · 이제 한 도시를 골라 입점 브랜드 세 곳을 바꿔 보세요.':heat?<span className="heatKey">예상 손실　<i/> 낮음　<i/> 중간　<i/> 높음　·　건물 3곳을 보호하세요</span>:'건물 세 곳을 눌러 두 도시의 같은 주소를 보호하세요. 추천을 끄면 한 주의 손익이 드러납니다.'}</p>
 </div>
 <div className="duel">{cities.map((c,j)=>{
 const a=result[j],shop=a.losses.find(t=>t.i===focus)
 return <article key={j}>
 <div className="cityTitle"><strong><b>{j?'B':'A'}</b>{labels[j]}</strong>
 {modelOptions.length>0?<select aria-label={(j?'B':'A')+' 도시 추천 모델'} value={models[j]} onChange={e=>{freeze();setTarget(null);replay();setModels(models.map((m,i)=>i===j?e.target.value:m))}}><option value="">전체 AI</option>{modelOptions.map(m=><option value={m} key={m}>{data.models[m]}</option>)}</select>:<span>{a.unique}개 브랜드</span>}</div>
 <Island heat={heat} losses={a.losses} peak={Math.max(1,left.losses[0]?.loss,right.losses[0]?.loss)} city={c} chosen={pins} night={night} inspect={focus} onTile={choose}/>
 <div className="plate"><small>{night?'추천 중단 후 순수익':'가상 주간 순수익'}</small><strong>{cash(night?a.after:a.normal.net)}</strong><span>{night?'손실 '+cash(a.total-a.saved):'다양성 '+a.normal.stats[1]+'점'}</span></div>
 <button className="tenant" onClick={()=>open(true)}>{shop&&address(focus)+' · '+shop.r.name+'  /  '+(night?'손실 '+cash(shop.loss-shop.saved):'예상 손실 '+cash(shop.loss))} ↗</button>
 </article>})}</div>
 <div className="verdict" aria-live="polite">{note||(target!=null?'친구의 기록 '+cash(target)+(night?(saved>target?' · '+cash(saved-target)+' 더 지켰어요!':saved===target?' · 무승부':' · '+cash(target-saved)+' 차이로 아쉬운 패배'):' · 같은 조건에서 더 많이 지켜 보세요.'):(night?winner+' · 손실 차이가 가장 큰 부지 '+address(biggest.i)+'  /  '+cash(biggest.gap):(comparing?'입점 정책을 고정하고 모델만 바꾸면 ':'같은 조건에서 입점 정책을 바꾸면 ')+left.losses.length+'곳 중 '+changed+'곳의 브랜드가 달라져요.'))}</div>
 <div className="orders">{night?<><button onClick={replay}>다시 도전</button><button onClick={challenge}>친구에게 도전</button><button onClick={share}>{shared?'이미지 다시 저장':'결과 이미지 저장'}</button>{cities.map((c,i)=><button className="act" key={i} onClick={()=>startMission(i)}>{i?'B':'A'} 상권 복구 →</button>)}</>:<>
 <div className="stamps"><b>상권 지원권</b>{[0,1,2].map(i=><button key={i} title={pins[i]!=null?'지원 회수':'지원 후보 살펴보기'} onClick={()=>{if(pins[i]!=null)choose(pins[i]);else{inspectAt(priority.filter(t=>!pins.includes(t.i))[i-pins.length]?.i??focus);open(true)}}}>{pins[i]!=null?address(pins[i])+' ×':'＋'}</button>)}</div>
 <button className="mapKey" aria-pressed={heat} onClick={()=>setHeat(!heat)}><i/>{heat?'일반 지도':'손실 지도'}</button>
 <button className="logic" onClick={()=>open(true)}>계산 근거</button>
 <button className="act" onClick={()=>{freeze();tell('');inspectAt(-1);setNight(true)}}>추천 끄기 <span>→</span></button></>}</div>
 <div className="fine">{!data.live&&live?<button onClick={fresh}>실제 자료로 다시 시작 ↗</button>:!data.live?(status==='서버 API 키 미설정'?'체험 모드':status)+' · ':''}추천 중단은 가상 사건입니다. 실제 매출과 무관합니다. <a href="https://github.com/4jeandle/rank-city" target="_blank" rel="noreferrer">GitHub ↗</a></div>
 </div>
 {detail&&<div className="veil" onClick={()=>open(false)}><div role="dialog" aria-modal="true" aria-label="부지 조사" className="report" onClick={e=>e.stopPropagation()}>
 <button className="dismiss" onClick={()=>open(false)} aria-label="닫기">×</button>
 <small>{sourceText}</small><h2>{address(focus)} 부지 조사</h2>
 {result.map((a,j)=>{
 const t=a.losses.find(x=>x.i===focus)
 if(!t)return null
 const r=t.r,src=data.sources.find(s=>s.s===r.s),counts=models[j]?r.byModel?.[models[j]]:r.counts
 return <div className="fact" key={j}><b>{j?'B':'A'} · {r.name}</b>  /  {sectors[r.s]}<p>종합 {r.rank}위 · {data.models[models[j]]||'전체'} 언급 {counts?counts[0]+' / '+counts[1]+'건':Math.round(r.f*100)+'%'}{counts&&<> · {(100*evidence(r,models[j]).raw).toFixed(1)}%<br/>게임용 보정 언급률 {(100*evidence(r,models[j]).adjusted).toFixed(1)}%</>}<br/>가상 매출 {cash(t.gross)} · 추천 중단 시 손실 {cash(t.loss)}</p>
 {src&&<a href={categoryURL(src.key)} target="_blank" rel="noreferrer">출처 GenRank.com · {src.name} · {src.from} ~ {src.to} ↗</a>}</div>})}
 {data.live&&<><h3>답변이 적을 때도 100%를 믿을까요?</h3><p>답변 수 보정은 언급률을 20% 쪽으로 완만하게 조정하는 게임 규칙입니다. (언급 수 + 2.4) ÷ (답변 수 + 12)로 계산해 적은 표본의 영향만 더 줄입니다. 원자료는 그대로 유지합니다. 현재 보정 {adjust?'켜짐':'꺼짐'} · 전환 시 두 도시 총 {shifted}곳이 바뀝니다.</p></>}<h3>한정된 세 장, 어디에 쓸까요?</h3>
 <p>두 도시는 같은 상업 부지와 레벨을 씁니다. {comparing?'모델이 달라 두 도시 모두 동일한 추천 우선 정책을 적용합니다.':'A는 추천 점수가 높은 브랜드를 우선하고 B는 기존 브랜드와 업종의 중복에 더 큰 감점을 줍니다.'} 개별 모델은 해당 언급률을 쓰며 전체 AI는 순위 점수 55%와 언급률 45%를 씁니다. 손익은 공통 기준으로 계산합니다.</p>
 <p>가상 수요 점수의 65%에 같은 브랜드의 다른 매장당 4.5%p를 더한 비율만큼 매출이 줄어듭니다(최대 92%). 지원권은 같은 주소 양쪽 매장의 손실을 한 주간 막습니다. ＋로 두 도시의 예상 손실 합이 큰 후보를 살펴볼 수 있습니다.</p>
 <button className="act" onClick={()=>{if(!night)choose(focus);open(false)}}>{night?'결과로 돌아가기':pins.includes(focus)?'이 부지 지원 회수':'이 부지 지원'}</button>
 </div></div>}
 </div>
}
