'use client'
import {useEffect,useMemo,useState} from 'react'
import {sample,sectors,calc,demand} from '../lib/game.js'
import {setup,play,groups,signal,pathFor,splits} from '../lib/opening.js'
import {address,categoryURL} from '../lib/experiment.js'
import Cinema from './Cinema'
import {profile,opponent,ticket} from '../lib/film.js'
import {postcard} from '../lib/postcard.js'
import {Miniature} from './Recovery'

import {won,wonDelta as f} from '../lib/won.js'
import {rail,topBar,ledger,bars,reportHTML,shopHTML} from '../lib/dashboard.js'
import {icon} from '../lib/icons.js'
function Shop({n}:{n:number}){
 const c=['#078e80','#f06a3e','#5389d6'][n]
 return <svg aria-hidden="true" viewBox="0 0 70 64" width="64" height="60">
 <path fill="#dce7e5" d="M0 45l30-13 40 10-32 20z"/>
 <path fill="#fff1cc" d="M8 21l31 8v29L8 48z"/><path fill="#d4bd91" d="M39 29l21-10v28L39 58z"/>
 <path fill={c} d="M6 14L29 5l33 7v10L39 33 6 24z"/>
 <path fill="#fff" opacity=".4" d="M6 14L29 5l33 7-23 10z"/><path fill="#163c53" opacity=".24" d="M39 22l23-10v10L39 33z"/>
 <path fill="#2f5669" d="M11 31l12 4v15l-12-4zm15 5 9 3v16l-9-3zm17 1 14-7v12l-14 7z"/>
 <path fill="#96c9d6" d="M12 32l9 3-9 7zm32 6 12-6-12 13z"/>
 <path fill={c} d="M8 24l31 8-5 8-31-9z"/><path stroke="#fff6df" strokeWidth="4" d="M13 25l-5 7m14-5-5 8m14-5-5 7"/>
 <path stroke="#80583e" strokeWidth="2" d="M60 49V35"/><path fill="#51a86b" d="M60 41l-6-3 1-9 5-6 6 8v7z"/>
 </svg>
}
export default function Opening({session,challenge,live,status,first,onEnter,canResume,lab}:any){
 const [fixed,lock]=useState(session.current.fixed??null),[picks,set]=useState<string[]>(session.current.picks??[]),[step,next]=useState(session.current.step??0)
 const [msg,tell]=useState(''),[skip,hide]=useState(session.current.skip??false)
 useEffect(()=>{session.current={fixed,picks,step,skip}},[fixed,picks,step,skip])
 const [tab,setTab]=useState('brands'),[lot,inspect]=useState(-1),[fold,collapse]=useState(false),[flat,quality]=useState(false)
 function open(t:string){setTab(t);collapse(false);if(t!=='detail')inspect(-1)}
 function dispatch(e:any){const t=e.target.closest('[data-act]')?.dataset.act;if(!t)return;if(t==='free')onEnter(null);else open(t)}
 const data=fixed||(live&&groups(live).length?live:sample)
 const [link,preview]=useState('')
 const [mode,watch]=useState('')
 const result=useMemo(()=>play(data,first,picks),[data,picks,first])
 const {turns,city,rounds,margin,ai}=result
 const friend=useMemo(()=>challenge?opponent(data,first,challenge.week,challenge.picks):null,[data,first,challenge])
 const {options,i,selected,s,src}=turns[step],last=step===rounds.length-1
 const card=selected&&last?profile(result):null
 const row=(selected||options[0]).r,ev=signal(row,data)
 const score=selected?selected.net-options[0].net:0
 const {comparable,count}=splits(turns[step].rows,data)
 const name=src?.name||sectors[s]
 const best=options.slice().sort((a,b)=>b.net-a.net)[0]
 function restart(){preview('');lock(null);set([]);next(0);tell('');open('brands')}
 function choose(id:string){preview('');lock(data);set([...picks,id]);tell('');open('brands')}
 function enter(){
 let previous=true;try{previous=!!localStorage.getItem('rank.quick')}catch{}
 if(previous&&!window.confirm('이전에 저장한 도전 도시를 교체할까요? 일반 도시와 실험 도시는 유지됩니다.'))return
 onEnter({...city,quick:true})
 }
 async function share(){
 const url=new URL('/',location.origin)
 if(!src){tell('실제 자료로 도전할 때 기록을 공유할 수 있어요.');return}
 url.searchParams.set('district',rounds[0].src.key)
 url.searchParams.set('week',rounds[0].src.to)
 url.searchParams.set('picks',ticket(result))
 preview(url.href)
 const text='RANK CITY · '+card.title+' · '+(src?src.to+' 주 기준 GenRank.com':'테스트')+' / AI 1위만 고른 도시와 내 도시의 가상 주간 순수익 차이 '+f(margin)+'. 같은 상권에 도전해 보세요! '+url.href
 try{await navigator.clipboard.writeText(text);tell('기록과 도전 주소를 복사했어요. 같은 측정 주에만 승부를 비교해요.')}catch{window.prompt('도전 기록 복사',text)}
 }
 const history=useMemo(()=>[setup(data,first).base,...turns.filter(t=>t.selected).map(t=>t.selected.next)],[result])
 const edits=useMemo(()=>selected?[{i}]:[],[selected,i])
 const hot=useMemo(()=>[],[])
 const {a,shares}=ledger(city,history)
 const feedback=selected?row.name+' 입점 · 주간 순수익 '+f(selected.delta):sectors[a.event]+(a.shock>0?' 거리 축제':' 소비 위축')+' · 해당 업종 가상 매출 '+(a.shock>0?'+':'')+Math.round(a.shock*a.stats[3]/70*100)+'%'
 if(mode)return <Cinema data={live} start={mode} back={()=>watch('')} status={status}/>

 return <div className={'rcShell'+(fold?' folded':'')} onClick={dispatch}>
 <div className="rcTop" dangerouslySetInnerHTML={{__html:topBar(city,history,true)}}/>
 <nav className="rcRail" aria-label="도시 메뉴" dangerouslySetInnerHTML={{__html:rail(tab,true)}}/>
 <div className="rcMap">
 <Miniature city={city} hot={hot} edits={edits} simple={flat} interactive select={(id:number)=>{if(id>=0&&city.b[id]){inspect(id);open('detail')}else if(id>=0)open('brands')}} focus={lot>=0?lot:i} review={!!selected||lot>=0}/>
 <div className="rcHero"><small>{city.name}　/　주간 챌린지</small>
 <h1>{card?(margin>0?'AI 1위를 이겼어요!':margin===0?'AI 1위와 무승부!':'AI 1위의 승리!'):'AI 1위보다 더 벌 수 있을까?'}</h1>
 <p>가게 {rounds.length}곳을 열고 AI 추천 1위만 고른 도시와 순수익을 겨뤄요.</p></div>
 {live?.live&&<div className="rcExplore"><button onClick={()=>watch('ai')}><span dangerouslySetInnerHTML={{__html:icon('world',17)}}/> AI 도시 비교</button><button onClick={()=>watch('time')}><span dangerouslySetInnerHTML={{__html:icon('play',13)}}/> 타임랩스</button></div>}
 <button className="rcSpot" onClick={()=>open('brands')}><i/>{address(i)} · {selected?row.name:'입점 예정지'}</button>
 </div>
 <button className="rcFold" aria-expanded={!fold} aria-label={fold?'분석 펼치기':'분석 접기'} onClick={()=>collapse(!fold)}>{fold?'‹':'›'}</button>
 {!fold&&<div className="rcSide" key={tab+step+!!selected}>
 {tab!=='brands'?<>
 <button className="rcBack" onClick={()=>open('brands')}>← 도전으로 돌아가기</button>
 {tab==='detail'&&<div dangerouslySetInnerHTML={{__html:shopHTML(city,lot)}}/>}
 {['economy','insight'].includes(tab)&&<><h2>{tab==='economy'?'경제 분석':'AI 분석'}</h2><div dangerouslySetInnerHTML={{__html:reportHTML(city,history,tab==='insight',true)}}/></>}
 {tab==='mission'&&<><h2>이번 주 챌린지</h2><p>{rounds.length}번 입점 후 도시 전체의 주간 순수익으로 겨뤄요. 같은 브랜드가 많으면 수요가 분산됩니다. 건설비는 보유 자금에서 한 번만 빠져요.</p><button className="opGo" onClick={()=>open('brands')}>입점 {picks.length} / {rounds.length} · 계속하기</button></>}
 {tab==='menu'&&<><h2>도시 설정</h2><button className="full" onClick={()=>quality(!flat)}>{flat?'3D 지도 켜기':'저사양 지도 켜기'}</button><button className="full" onClick={()=>hide(!skip)}>입점 안내 {skip?'켜기':'끄기'}</button><button className="full" onClick={restart}>챌린지 처음부터</button><button className="full" onClick={()=>onEnter(null)}>{canResume?'저장한 도시 이어하기':'자유 경영 시작'} ↗</button></>}
 {['insight','mission','menu'].includes(tab)&&<><hr/>{live?.live&&<><button className="full" onClick={()=>watch('ai')}>AI 도시 비교 ↗</button><button className="full" onClick={()=>watch('time')}>15초 타임랩스 ↗</button></>}<button className="full" onClick={lab}>추천 중단 위기 실험 ↗</button></>}
 </>:<>
  {challenge&&<div className="rival">{friend?'친구의 기록 '+f(friend.margin)+(card?' · '+(margin===friend.margin?'무승부':margin>friend.margin?won(margin-friend.margin)+' 차이로 승리':won(friend.margin-margin)+' 차이로 패배'):' · 같은 조건으로 도전하세요'):'측정 주 또는 후보가 다른 기록이에요. 최신 자료로 새로 시작해요.'}</div>}

 <div className="opLine"><strong>{name} · {address(i)}</strong><span>{step+1} / {rounds.length}　{rounds.map((_,k)=><i key={k} className={k<=step?'on':''}/>)}</span></div>
 {!selected?<><h2>어느 가게를 열까요?</h2>
 {!skip&&<div className="rcGuide">{src?'AI 추천':'테스트'} 순위 · 가게를 누르면 바로 입점해요.<button onClick={()=>hide(true)}>안내 끄기</button></div>}
 <div className="rcOptions">{options.map((o,n)=><button key={o.r.id} onClick={()=>choose(o.r.id)}><Shop n={n}/><span><strong><b>{o.r.rank}위</b> {o.r.name}</strong><small>기존 {o.count}곳 · 건설비 {won(city.cash-o.next.cash)}</small></span>›</button>)}</div>
 <p className="rcTip">같은 가게가 많으면 손님이 나뉘어요. 추천 순위와 기존 매장 수를 함께 살펴보세요.</p>
 <button className="rcLink" data-act="economy">가상 매출 비중 <span>경제 분석 →</span></button>
 <div dangerouslySetInnerHTML={{__html:bars(shares.slice(0,3))}}/></>:
  <div aria-live="polite" className="rcResult">
 <h2>{card?card.title:row.name+' 입점'}</h2>
 {card&&<p>1위 외 선택 {card.alternatives}곳 · 1위 도시 대비 다양성 {card.diversity>0?'+':''}{card.diversity}점</p>}
 <p>{last?row.name+' · ':''}{score>0?'1위 대신 이 가게를 열어 주간 순수익이 '+won(score)+' 더 높아요.':score<0?'1위를 고른 경우보다 주간 순수익이 '+won((-score))+' 적어요.':best.net>selected.net?best.r.name+'을 열면 매주 '+won((best.net-selected.net))+' 더 벌 수 있었어요.':'이 자리에서 가장 많이 버는 선택이에요.'}</p>
 {last?<div className="opTally"><span>내 도시 <b>{won(calc(city).net)}</b></span><span>1위만 고른 도시 <b>{won(calc(ai).net)}</b></span><strong>주간 차이　{f(margin)}</strong></div>:<div className="opTally"><small>입점 전과 비교한 도시 순수익 변화</small>{options.map(o=><span key={o.r.id}>{o===selected?'✓ ':''}{o.r.name}<b>{f(o.delta)} / 주</b></span>)}</div>}
 <p>{src?"GenRank":"테스트"} {row.rank}위 → 가상 수요 {demand(city,row)}점 · 매장 주간 매출 {won(a.list.find(t=>t.i===i).gross)}</p>
 <button className="opGo" onClick={()=>last?enter():next(step+1)}>{last?'이 도시 계속 키우기':'다음 가게 고르기'} →</button>
 {ev&&<details className="opFact"><summary>AI 모델별 추천 근거</summary><strong>{row.name} 언급률 차이 {ev.gap}%p</strong><br/>{ev.high.name} {ev.high.mentions}/{ev.high.answers}건 · {ev.low.name} {ev.low.mentions}/{ev.low.answers}건<br/>{comparable.length>0&&<>후보 {options.length}곳 중 종합 1위가 다른 후보에 밀린 AI는 {comparable.length}곳 중 {count}곳이에요.<br/></>}<a href={pathFor('brand',row.id)} target="_blank" rel="noreferrer">모델 {ev.total}곳의 응답 근거 ↗</a></details>}
 {last&&<div className="cardTools"><button onClick={async()=>{try{await postcard(result);tell('결과 카드 PNG를 만들었어요.')}catch{tell('이미지 저장에 실패했어요. 다시 시도해 주세요.')}}}>결과 카드 저장 ↓</button>{src&&<button onClick={share}>친구에게 도전 ↗</button>}</div>}
 <div className="opSub">{last&&<button onClick={restart}>처음부터</button>}<button onClick={()=>{set(picks.slice(0,-1));tell('')}}>다시 고르기</button></div>
 {msg&&<p>{msg}</p>}
 {link&&card&&<a className="challengeLink" target="_blank" rel="noreferrer" href={link}>도전 링크 열기 ↗</a>}</div>}
 <div className="opBy">{src?<><a href={categoryURL(src.key)} target="_blank" rel="noreferrer">출처 GenRank.com · {src.from} ~ {src.to} ↗</a>{src.stale?' · 이전 자료':''}<br/><a href={pathFor('district',src.key)} target="_blank" rel="noreferrer">이 상권 분석</a>　·　<a href={pathFor('mission',src.key)} target="_blank" rel="noreferrer">게임 계산법</a></>:<>테스트 데이터 · {live?'실제 자료 준비됨':status} <button onClick={()=>live?restart():location.reload()}>{live?'다시 시작':'재시도'}</button></>}<br/>매주 새 지수로 도전 · 가상 원화 · 실제 매출과 무관합니다.　<a href="https://github.com/4jeandle/rank-city">GitHub ↗</a></div>

 </>}
 </div>}
 <button className="rcNews" data-act="economy"><b><span dangerouslySetInnerHTML={{__html:icon('news',17)}}/> CITY TIMES</b><span>{feedback}</span><strong>{data.live?'GenRank.com':'테스트 데이터'} · 가상 경제</strong></button>
 </div>
}
