'use client'
import {useMemo,useState} from 'react'
import {sample,sectors,calc} from '../lib/game.js'
import {play,groups,signal,pathFor,splits} from '../lib/opening.js'
import {address,categoryURL} from '../lib/experiment.js'
import {Miniature} from './Recovery'

const f=(n:number)=>(n>0?'+':'')+n.toLocaleString('en-US')
export default function Opening({live,status,first,onEnter,canResume,lab}:any){
 const [fixed,lock]=useState(null),[picks,set]=useState<string[]>([]),[step,next]=useState(0)
 const [msg,tell]=useState(''),[shown,show]=useState(false)
 const data=fixed||(live&&groups(live).length?live:sample)
 const {turns,city,rounds,margin,ai}=useMemo(()=>play(data,first,picks),[data,picks,first])
 const {options,i,selected,s,src}=turns[step],last=step===rounds.length-1
 const row=(selected||options[0]).r,ev=signal(row,data)
 const score=selected?selected.net-options[0].net:0
 const {comparable,count}=splits(turns[step].rows,data)
 const name=src?.name||sectors[s]
 const best=options.slice().sort((a,b)=>b.net-a.net)[0]
 function restart(){lock(null);set([]);next(0);tell('');show(false)}
 function choose(id:string){lock(data);set([...picks,id]);tell('');show(false)}
 function enter(){
 let previous=true;try{previous=!!localStorage.getItem('rank.quick')}catch{}
 if(previous&&!window.confirm('이전에 저장한 도전 도시를 교체할까요? 일반 도시와 실험 도시는 유지됩니다.'))return
 onEnter({...city,quick:true})
 }
 async function share(){
 const url=new URL('/',location.origin)
 if(!src){tell('실제 자료로 도전할 때 기록을 공유할 수 있어요.');return}
 url.searchParams.set('district',rounds[0].src.key)
 const text='RANK CITY · '+(src?src.to+' 주 기준 GenRank.com':'테스트')+' / AI 1위만 고른 도시와 내 도시의 가상 주간 순수익 차이 '+f(margin)+' ₡. 같은 상권에 도전해 보세요! '+url.href
 try{await navigator.clipboard.writeText(text);tell('기록과 도전 주소를 복사했어요. 측정 주가 바뀌면 후보도 바뀝니다.')}catch{window.prompt('도전 기록 복사',text)}
 }
 return <div className="opening">
 <div className="opNav"><b><svg width="26" height="28" viewBox="0 0 30 32" fill="none" stroke="#f8652f" strokeWidth="4"><path d="M3 29V11L10 7V29M13 29V6L20 3V29M22 13L27 10V29"/></svg>RANK CITY</b><button onClick={lab}>위기 실험</button><button onClick={()=>onEnter(null)}>{canResume?'이어하기':'자유 경영'} ↗</button></div>
 <div className="opGrid">
 <div className="opWorld">
 <div className="opHero"><small>WEEKLY CHALLENGE　 /　 {step+1} OF {rounds.length}</small>
 <h1>{selected&&last?(margin>0?'AI 1위를 이겼어요!':margin===0?'AI 1위와 무승부!':'AI 1위의 승리!'):'AI 1위보다 더 벌 수 있을까?'}</h1>
 <p>{selected&&last?'같은 도시에서 1위 브랜드만 입점시킨 경우와 비교했어요.':'가게를 '+rounds.length+'번 골라 1위만 고른 도시와 겨뤄요. 같은 가게가 많으면 손님이 나뉘어요.'}</p></div>
 <Miniature city={city} hot={[]} edits={selected?[{i}]:[]} select={()=>show(!shown)} focus={i} review={!!selected}/>
 <button className="opLabel" onClick={()=>show(!shown)}>{address(i)}　{selected?row.name+' 개점':'입점 예정지'}　{shown?'−':'＋'}</button>
 {shown&&<p className="opHint">새봄시 · 보유 ₡ {city.cash.toLocaleString('en-US')} · 주간 순수익 ₡ {calc(city).net.toLocaleString('en-US')}<br/>건설비는 자금에서 한 번 차감하며 승부는 도시 전체의 주간 순수익으로 정해요.</p>}
 </div>
 <div className="opBoard">
 <div className="opPaper">
 <div className="opLine"><strong>{name} · {address(i)}</strong><span>{rounds.map((_,k)=><i key={k} className={k<=step?'on':''}/>)}</span></div>
 {!selected?<><h2>어느 가게를 열까요?</h2><p>브랜드를 누르면 바로 문을 열어요.</p>
 <div className="opChoices">{options.map(o=><button key={o.r.id} onClick={()=>choose(o.r.id)}><b>{o.r.rank}위</b><span><strong>{o.r.name}</strong><small>도시 내 {o.count}곳 · 건설비 ₡ {(city.cash-o.next.cash).toLocaleString('en-US')}</small></span><em>→</em></button>)}</div>
 <p>순위는 {src?'GenRank.com 한국 지수':'테스트 값'}예요. 매장 수와 수익은 게임에서 계산해요.</p></>:
 <div aria-live="polite">
 <h2>{row.name} 입점</h2>
 <p>{score>0?'1위 대신 이 가게를 열어 주간 순수익이 '+score.toLocaleString('en-US')+' ₡ 더 높아요.':score<0?'1위를 고른 경우보다 주간 순수익이 '+(-score).toLocaleString('en-US')+' ₡ 적어요.':best.net>selected.net?best.r.name+'을 열면 매주 '+(best.net-selected.net).toLocaleString('en-US')+' ₡ 더 벌 수 있었어요.':'이 자리에서 가장 많이 버는 선택이에요.'}</p>
 {last?<div className="opTally"><span>내 도시 <b>₡ {calc(city).net.toLocaleString('en-US')}</b></span><span>1위만 고른 도시 <b>₡ {calc(ai).net.toLocaleString('en-US')}</b></span><strong>주간 차이　{f(margin)} ₡</strong></div>:<div className="opTally"><small>입점 전과 비교한 도시 순수익 변화</small>{options.map(o=><span key={o.r.id}>{o===selected?'✓ ':''}{o.r.name}<b>{f(o.delta)} ₡ / 주</b></span>)}</div>}
 {ev&&<div className="opFact"><strong>{row.name} 언급률 차이 {ev.gap}%p</strong><br/>{ev.high.name} {ev.high.mentions}/{ev.high.answers}건 · {ev.low.name} {ev.low.mentions}/{ev.low.answers}건<br/>{comparable.length>0&&<>후보 {options.length}곳 중 종합 1위가 다른 후보에 밀린 AI는 {comparable.length}곳 중 {count}곳이에요.<br/></>}<a href={pathFor('brand',row.id)} target="_blank" rel="noreferrer">모델 {ev.total}곳의 응답 근거 ↗</a></div>}
 <button className="opGo" onClick={()=>last?enter():next(step+1)}>{last?'이 도시 계속 키우기':'다음 가게 고르기'} →</button>
 <div className="opSub">{last&&<button onClick={restart}>처음부터</button>}<button onClick={()=>{set(picks.slice(0,-1));tell('')}}>다시 고르기</button>{last&&src&&<button onClick={share}>친구에게 도전</button>}</div>
 {msg&&<p>{msg}</p>}</div>}
 </div>
 <div className="opBy">{src?<><a href={categoryURL(src.key)} target="_blank" rel="noreferrer">출처 GenRank.com · {src.from} ~ {src.to} ↗</a>{src.stale?' · 이전 자료':''}<br/><a href={pathFor('district',src.key)} target="_blank" rel="noreferrer">이 상권 분석</a>　·　<a href={pathFor('mission',src.key)} target="_blank" rel="noreferrer">게임 계산법</a></>:<>테스트 데이터 · {live?'실제 자료 준비됨':status} <button onClick={()=>live?restart():location.reload()}>{live?'다시 시작':'재시도'}</button></>}<br/>매주 새 지수로 도전 · 실제 매출과 무관합니다.　<a href="https://github.com/4jeandle/rank-city">GitHub ↗</a></div>
 </div></div></div>
}
