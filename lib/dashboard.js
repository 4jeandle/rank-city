import {calc,demand,sectors} from './game.js'
import {stress,address,categoryURL} from './experiment.js'
import {icon} from './icons.js'
import {won,wonDelta} from './won.js'

const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const totalSales=a=>a.list.reduce((s,t)=>s+t.gross,0)
export function ledger(g,history=[]){
 const a=calc(g),sales=totalSales(a),prev=history.at(-2)
 const before=prev?totalSales(calc(prev)):0
 const shops=a.list.filter(t=>t.r.s!==8),brands=new Map()
 for(const t of shops){
 const v=brands.get(t.id)||{name:t.r.name,value:0}
 v.value+=t.gross
 brands.set(t.id,v)
 }
 return {a,sales,pop:Math.round(shops.reduce((s,t)=>s+t.l,0)*(50+a.stats[2])),growth:before?(sales-before)/before*100:null,shares:[...brands.values()].sort((x,y)=>y.value-x.value).map(v=>({...v,pct:sales?100*v.value/sales:0}))}
}
export function topBar(g,history,quick=false,past=false,locked=false){
 const {a,sales,pop,growth}=ledger(g,history)
 const data=[
 ['coin','보유 자금',won(g.cash),'건설비는 한 번만 차감됩니다.'],
 ['shop','주간 매출',won(sales),'모든 매장의 가상 매출 합계입니다.'],
 ['chart','주간 순수익',wonDelta(a.net),'주간 매출에서 운영비를 뺀 금액입니다.'],
 ['people','가상 인구',pop.toLocaleString('ko-KR')+'명','상점 레벨 합 × (50 + 만족도). 표시 전용입니다.'],
 ['pie','매출 성장률',growth===null?'—':(growth>0?'+':'')+growth.toFixed(1)+'%',(quick?'직전 입점 전':'지난주')+' 대비 매출 변화율입니다. 기준 매출이 없으면 —로 표시해요.']]
 return '<button class="rcLogo" data-act="'+(quick?'brands':'close')+'">'+icon('city',31)+'RANK CITY</button>'+data.map(([ic,k,v,h])=>'<button class="rcMetric" data-act="economy" title="'+h+'">'+icon(ic,18)+'<span>'+k+'<strong>'+v+'</strong></span></button>').join('')+'<div class="rcTime">'+icon('time',17)+g.w+'주차'+(locked?'<button data-act="local">내 도시</button>':quick?'':'<button data-act="'+(past?'latest':'next')+'">'+icon('play',14)+(past?'현재로':'다음 주')+'</button>')+'</div>'
}
export function rail(active,quick=false,online=true){
 const links=[[quick?'free':'close','city','도시'],[quick?'brands':'catalog','shop','브랜드'],['economy','pie','경제'],['insight','ai','AI 분석'],...(online?[[quick?'mission':'quick','cup','챌린지']]:[]),['menu','gear','설정']]
 return links.map(([id,ic,k])=>'<button data-act="'+id+'" '+(id===active?'aria-current="page"':'')+'>'+icon(ic,22)+k+'</button>').join('')
}
export function bars(rows){
 return rows.map(({name,pct},i)=>'<div class="rcShareRow"><span>'+safe(name)+'</span><div><i style="width:'+Math.max(0,Math.min(100,pct))+'%;background:var(--plot'+i+',var(--dim))"></i></div><b>'+pct.toFixed(1)+'%</b></div>').join('')
}
function trend(label,values,unit,format){
 const max=Math.max(...values,1)
 return '<h3>'+label+'</h3>'+(values.length<2?'<p>'+unit+' 후 변화가 표시됩니다.</p>':'<div class="rcTrend">'+values.map((v,i)=>'<i title="'+(i+1)+'번째 · '+format(v)+'" style="height:'+100*v/max+'%"></i>').join('')+'</div><div class="row">첫 기록 '+format(values[0])+'<b>현재 '+format(values.at(-1))+'</b></div>')
}
export function reportHTML(g,history,ai=false,quick=false){
 const {a,sales,shares}=ledger(g,history)
 const recent=history.slice(-12).map(x=>calc(x))
 const unit=quick?'입점':'다음 주 정산'
 if(ai){
 const cost=stress(g).total
 const dates=g.data.weeks.filter(w=>!g.hist||w<=g.data.weeks[g.w-1]).slice(-2)
 const ranks=dates.length===2?[...new Map(a.list.filter(t=>t.r.s!==8&&dates.every(w=>t.r.h?.[w])).map(t=>[t.id,t.r])).values()]:[]
 return '<h3>AI 추천이 멈춘다면?</h3><p>가상 위기 실험 · 현재 매출을 100%로 두고, 추천 수요와 같은 브랜드의 매장 수에 따라 손실을 계산해요.</p>'+bars([{name:'현재',pct:sales?100:0},{name:'추천 중단',pct:sales?100*(1-cost/sales):0}])+'<div class="row">예상 매출 변화<b>'+wonDelta(-cost)+'</b></div><h3>추천 순위 변화</h3>'+(ranks.length?'<p>'+dates.join(' → ')+'</p>'+ranks.map(r=>'<div class="row">'+safe(r.name)+'<b>'+dates.map(w=>r.h[w]+'위').join(' → ')+'</b></div>').join(''):'<p>두 주 모두 순위가 관측된 입점 브랜드가 없습니다.</p>')+'<p>'+(g.data.live?'출처 <a href="https://www.genrank.com/ko-kr" target="_blank" rel="noreferrer">GenRank.com ↗</a>':'테스트 자료')+' · 매출과 의존도는 게임 계산값입니다.</p>'
 }
 return '<h3>도시 매출 비중 · 상위 5곳</h3>'+(sales?bars(shares.slice(0,5)):'<p>매장을 열면 점유율을 볼 수 있어요.</p>')+'<p>최근 '+recent.length+'개 기록 · '+(quick?'입점 순서':'주차')+' 기준</p>'+trend('주간 매출 추이',recent.map(totalSales),unit,n=>won(n))+trend('상권 다양성',recent.map(x=>x.stats[1]),unit,n=>n+'점')+'<h3>도시 평가</h3>'+['경제','다양성','만족도','AI 의존도','회복력'].map((k,i)=>'<div class="row">'+k+'<b>'+a.stats[i]+(i===3?'%':'점')+'</b></div>').join('')+'<details><summary>지표 계산법</summary><p>순수익은 매출에서 운영비를 뺀 금액입니다. 성장률은 직전 기록 대비 매출 변화율이며 비교 기준이 없으면 —로 표시합니다. 가상 인구는 상점 레벨 합 × (50 + 만족도)로 계산하며 경제에 영향을 주지 않습니다.</p><p>순수익이 높으면 경제 점수가 오릅니다. 업종과 브랜드가 고르게 분포하면 다양성과 만족도가 오르고, 평균 추천 수요가 높을수록 AI 의존도가 높아져 위기에 취약해져요.</p></details>'
}
export function shopHTML(g,id){
 const t=calc(g).list.find(x=>x.i===id)
 if(!t)return ''
 const r=t.r,src=g.data.sources.find(c=>c.s===r.s)
 return '<h3>'+address(id)+' · '+sectors[r.s]+' · Lv. '+t.l+'</h3><h2>'+safe(r.name)+'</h2>'+(r.s===8?'<p>근처 상권과 시민 만족도에 도움이 됩니다.</p>':'<p>'+(g.data.live?'GenRank':'테스트')+' '+r.rank+'위 · 가상 수요 '+demand(g,r)+'/100</p>')+['주간 매출','운영비','순수익'].map((k,i)=>'<div class="row">'+k+'<b>'+won([t.gross,t.cost,t.net][i])+'</b></div>').join('')+(src?'<p><a target="_blank" rel="noreferrer" href="'+categoryURL(src.key)+'">GenRank.com · '+src.to+' ↗</a></p>':'')
}
