import {fullWon} from '../../../../lib/won.js'
import {lookup} from '../../../../lib/brief'
import {pathFor,splits} from '../../../../lib/opening.js'
import {categoryURL,address} from '../../../../lib/experiment.js'
export const preferredRegion='icn1'
export const dynamic='force-dynamic'
export const maxDuration=60
export async function generateMetadata({params}:any){
 const {title,description}=await lookup(params)
 if(!title)return {title:'자료 대기 중 | RANK CITY',robots:{index:false}}
 return {title:title+' | RANK CITY',description,openGraph:{title,description}}
}
export default async function Brief({params}:any){
 const {title,kind,row,src,ev,live,turn,all,status}=await lookup(params)
 if(!live)return <div className="brief"><article>{status} · <a href="/">게임으로 돌아가기</a></article></div>
 const {comparable,count}=splits(turn.rows,live)
 const best=turn.options.slice().sort((a,b)=>b.delta-a.delta)[0]
 return <div className="brief"><article>
 <small>RANK CITY　/　{kind.toUpperCase()}</small>
 <h1>{title}</h1>
 <p><a href={categoryURL(src.key)}>GenRank.com · 한국 {src.name} ↗</a><br/>{src.from} ~ {src.to} 측정 · {live.at.slice(0,10)} 수집 (UTC){src.stale?' · 이전 응답':''}</p>
 {kind==='mission'?<><h2>가상의 {address(turn.i)} 부지에 한 곳만 연다면?</h2><p>새봄시에는 이미 {row.name} 매장이 {turn.options[0].count}곳 있습니다. 같은 브랜드가 늘면 손님을 나눠 갖습니다.</p><p>순위의 제곱근 역수 55%와 전체 언급률 45%로 가상 수요를 계산합니다. 인접한 같은 업종 한 곳마다 0.32, 같은 브랜드의 다른 지점 한 곳마다 0.14를 1에 더한 수로 가상 매출을 나눕니다. 운영비를 빼고 주변 점포의 변화까지 합산합니다. 건설비는 자금에서만 차감합니다.</p></>:
 <><h2>실제 측정 · {row.name}</h2><p>{src.name} {row.rank}위 · 답변 {row.counts[1]}건 중 {row.counts[0]}건에서 언급됐습니다. {ev&&<>관측된 AI {ev.total}곳의 최고와 최저 언급률 차이는 {ev.gap}%p입니다. 모델마다 답변 수가 다를 수 있습니다.</>}</p>
 <div className="opTally">{Object.keys(row.byModel).map(k=>{const [n,d]=row.byModel[k];return <span key={k}>{live.models[k]||k}<b>{n}/{d}건 · {(100*n/d).toFixed(1)}%</b></span>})}</div></>}
 {comparable.length>0&&<><h2>종합 1위가 모든 AI에서 앞설까?</h2>
 <p>후보 {turn.rows.length}곳을 모두 측정한 AI {comparable.length}곳 중 {count}곳에서 {turn.rows[0].name}보다 언급률이 높은 후보가 있었습니다. 동률은 역전에서 제외하고, 이번 후보만 비교했습니다.</p>
 <details><summary>모델별 언급 수와 답변 수 보기</summary>{comparable.map(m=><p key={String(m.name)}><strong>{String(m.name)}</strong><br/>{turn.rows.map((r,j)=>r.name+' '+m.values[j].join('/')).join(' · ')}</p>)}</details></>}
 <h2>가상 실험 · {address(turn.i)}에 한 곳씩 열어 보면</h2>
 <p>게임에서 경쟁 매장 수를 설정해 도시 전체의 주간 순수익 변화를 계산했습니다. 모든 원화 금액은 가상이며 실제 매출과 무관합니다.</p>
 <div className="opTally">{turn.options.map(o=><span key={o.r.id}><a href={pathFor('brand',o.r.id)}>{o.r.name} · 기존 {o.count}곳</a><b>{o.delta>0?'+':''}{fullWon(o.delta)} / 주</b></span>)}</div>
 <p>가장 유리한 {best.r.name} 입점과 추천 1위 입점의 차이는 주당 {fullWon(best.delta-turn.options[0].delta)}입니다.</p>
 <a className="opGo" href={'/?district='+encodeURIComponent(src.key)}>이 상권으로 게임 시작 →</a>
 <a href={pathFor('mission',src.key)}>도전 질문과 계산법</a><a href="/">홈</a>
 <h2>다른 상권 둘러보기</h2>{all.map(g=><a key={g.s} href={pathFor('district',g.src.key)}>{g.src.name}</a>)}
 </article></div>
}
