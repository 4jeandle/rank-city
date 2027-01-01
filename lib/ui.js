import {rail,topBar,reportHTML} from './dashboard.js'
import {mergeHistory,sample,initial,calc,advance,change,parallel,catalog,demand,price,colors,sectors} from './game.js'
import {scene} from './scene.js'
import {raster} from './view.js'
import {icon} from './icons.js'
const glyph=['coffee','bag','ai','car','film','case','book','shop','tree']
const metrics=['경제','다양성','만족도','AI 의존도','회복력']
import {won,wonDelta,fullWon} from './won.js'
const percent=n=>(n>0?'+':'')+n
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const button=(act,label,ic='',style='',title='')=>'<button class="'+style+'" data-act="'+esc(act)+'" title="'+esc(title||label)+'" aria-label="'+esc(title||label)+'">'+(ic?icon(ic):'')+label+'</button>'
const line=(l,v)=>'<div class="row"><span>'+l+'</span><b>'+v+'</b></div>'
const badge=s=>'<i style="--ink:'+colors[s]+'">'+icon(glyph[s])+'</i>'
export function start(root,bridge,cloud,lab=null){
 root.innerHTML='<canvas id="flat"></canvas><div id="hud"></div><div id="notice"></div>'
 const $=s=>root.querySelector(s),canvas=$('#flat'),hud=$('#hud'),toast=$('#notice')
 let g=initial(),log=[g],index=0,panel='',sector=0,sel=-1,choice='',timer,interval,pick,flat=!bridge,live,status='연결 확인 중',locked=false,comparison,friend,account
 let slot='rank.city.3'
 try{if(localStorage.getItem('rank.last')==='quick'&&localStorage.getItem('rank.quick'))slot='rank.quick';else if(localStorage.getItem('rank.last')==='rescue'&&localStorage.getItem('rank.rescue'))slot='rank.rescue'}catch{}
 let retryTimer;let cam={a:Math.PI/4,zoom:1,x:0,y:0},dead=false
 const state=()=>({log:log.map(({data,...s})=>s),data:g.data})
 function restore(o){
 if(!o?.data||!Array.isArray(o.data.rows)||!Array.isArray(o.log)||!o.log.length||o.log.length>5000)throw Error('도시 형식 오류')
 for(const w of o.data.weeks)if(!/^\d{4}-\d{2}-\d{2}$/.test(w))throw Error()
 for(const x of o.data.sources)if(![x.from,x.to].every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)))throw Error()
 for(const r of o.data.rows)if(!Number.isInteger(r.s)||r.s<0||r.s>7||typeof r.name!=='string'||(r.rank!==null&&!Number.isInteger(r.rank))||!Object.values(r.h).every(Number.isInteger)||r.counts&&!r.counts.every(Number.isInteger))throw Error()
 const ids=new Set([...o.data.rows].map(r=>r.id).concat(['p0','p1']))
 for(const v of o.log){
 if(![v.w,v.theme,v.cash,v.last,v.seed??0].every(Number.isSafeInteger)||!Array.isArray(v.news)||typeof v.name!=='string')throw Error()
 for(const [i,b] of Object.entries(v.b))if(!Number.isInteger(+i)||+i<0||+i>63||![1,2,3].includes(b.l)||!ids.has(b.id))throw Error()
 }
 const arr=o.log.map(s=>({...s,data:o.data}));calc(arr.at(-1));log=arr;index=arr.length-1;g=arr[index]}
 try{const saved=localStorage.getItem(slot);if(saved)restore(JSON.parse(saved))}catch{}
 function say(t){toast.textContent=t;toast.className='show';clearTimeout(timer);timer=setTimeout(()=>toast.className='',2800)}
 function save(){if(locked)return;try{localStorage.setItem(slot,JSON.stringify(state()));localStorage.setItem('rank.last',slot==='rank.quick'?'quick':slot==='rank.rescue'?'rescue':'main');return true}catch{say('저장 공간을 확인하세요')}}
 let cached,shown,marker,folded=false
 function draw(anim=-1){
 if(root.hidden)return
 if(shown!==(comparison||g)||marker!==sel){shown=comparison||g;marker=sel;cached=scene(shown,sel)}
 const items=cached
 cam.preview=true
 canvas.hidden=!flat
 if(bridge)bridge(flat?null:{compact:true,items,cam:{...cam},anim,select:tile,fail:()=>{flat=true;draw()}})
 if(flat&&canvas.clientWidth&&canvas.clientHeight)pick=raster(canvas,items,cam)
 }
 function tile(i){
 if(i<0||locked||comparison||interval)return
 if(index!==log.length-1){say('현재 주차로 돌아가면 편집할 수 있습니다');return}
 folded=false;sel=i
 if(g.b[i]){choice='';panel='detail'}
 else if(choice)panel='confirm'
 else panel='catalog'
 render()
 }
 function event(a){return sectors[a.event]+' '+(a.shock>0?'거리 축제':'소비 위축')}
 function source(){return g.data.live?'출처 GenRank.com · '+(g.hist?g.data.weeks[g.w-1]:'한국 4주 집계'):'테스트 데이터 · 가상 브랜드'}
 function render(anim=-1){
 if(dead)return
 const city=comparison||g,a=calc(city),b=a.list.find(t=>t.i===sel),pool=catalog(g),r=pool.find(t=>t.id===choice)
 const past=index<log.length-1
 let title='',body=''
 function cite(t){
 const src=g.data.sources.find(s=>s.s===t.s)
 if(!g.data.live||!src)return ''
 return '<p><a target="_blank" rel="noreferrer" href="https://www.genrank.com/ko-kr/c/'+encodeURIComponent(src.key)+'">출처 GenRank.com · '+esc(src.name)+' ↗</a><br>'+esc(g.hist?g.data.weeks[g.w-1]:src.from+' ~ '+src.to)+'</p>'
 }
 function info(t){
 if(g.hist&&t.s!==8&&g.data.observed&&!g.data.observed[t.s]?.includes(g.data.weeks[g.w-1]))return '<p>해당 업종 미측정 · 가상 수요 0</p>'+cite(t)
 return t.s===8?'<p>시민 만족도를 높이고 인근 상가에 유동 인구를 더합니다.</p>':line(g.data.live?'GenRank 순위':'테스트 순위',(g.hist?t.h[g.data.weeks[g.w-1]]:t.rank)?(g.hist?t.h[g.data.weeks[g.w-1]]:t.rank)+'위':'10위 밖')+(g.hist?'':line('언급 빈도',t.counts?t.counts.join(' / '):Math.round(t.f*100)+'%'))+line('가상 수요',demand(g,t)+' / 100')+cite(t)
 }
 if(panel==='catalog'){
 if(!pool.some(t=>t.s===sector))sector=pool[0].s
 title='건설 메뉴'
 body=cite({s:sector})+'<div class="cats">'+sectors.map((t,i)=>pool.some(x=>x.s===i)?button('cat'+i,t,'',i===sector?'active':''):'').join('')+'</div><h3>'+sectors[sector]+'</h3>'+pool.filter(t=>t.s===sector).map(t=>'<button class="brand" data-act="pick'+esc(t.id)+'">'+badge(t.s)+'<div>'+esc(t.name)+'<small>'+(t.s===8?'공공 시설':'가상 수요 '+demand(g,t))+'</small></div><b>'+won(price(t,g))+'</b></button>').join('')+'<p>건물을 고른 뒤 잔디 부지를 눌러 입점하세요.</p>'
 }else if(panel==='detail'&&b){
 title=esc(b.r.name)
 body='<h3>'+badge(b.r.s)+sectors[b.r.s]+' · Lv. '+b.l+'</h3>'+info(b.r)+'<hr>'+line('주간 매출',won(b.gross))+line('운영비','− '+won(b.cost))+line('가상 순수익',wonDelta(b.net))+(b.r.s!==8&&b.l<3&&pool.some(t=>t.id===b.id)?button('up','업그레이드 · '+won(Math.round(price(b.r,g)*b.l*.6)),'chart','primary full'):'')+button('remove','철거하기','','full danger')
 }else if(panel==='confirm'&&r){
 title=esc(r.name)
 const temp=change({...g,cash:1e9},sel,'build',r.id),item=calc(temp).list.find(x=>x.i===sel)
 body=info(r)+line('예상 주간 순수익',wonDelta(item.net))+line('건설 비용',won(price(r,g)))+button('build','이곳에 건설','hammer','primary full')+button('catalog','다시 선택','','full')
 }else if(panel==='remove'){
 title='건물을 철거할까요?';body='<p>철거 후 건설비는 반환되지 않습니다.</p>'+button('demolish','철거 확정','','full danger')+button('detail','취소','','full')
 }else if(panel==='new'){
 title='새 도시 만들기'
 body='<label>도시 이름<input id="name" maxlength="14" value="새봄시"></label><label>도시 테마<select id="theme"><option>초록 해안</option><option>가을 항구</option><option>겨울 만</option></select></label><label>시작 부지<select id="empty"><option>기존 상권에서 시작</option><option>빈 부지 64개</option></select></label><label>추천 데이터<select id="mode">'+(live?'<option value="live">GenRank 한국 · 최신</option>'+(live.weeks.length>1?'<option value="history">GenRank 한국 · 과거 재생 ('+live.weeks.length+'주)</option>':''):'')+'<option value="test">가상 시나리오 · 테스트</option></select></label><p>'+esc(status)+' · 초기 자금 12.5억 원 · 시작하면 기기 저장 도시가 교체됩니다.</p>'+button('create','경영 시작','play','primary full')+button('challenge','주간 공통 도전 · 테스트 4.2억 원','time','full')
 }else if(panel==='news'){
 title='CITY TIMES'
 body='<small>제 '+g.w+'호 · '+source()+'</small><h3>가상 경제  /  '+event(a)+'</h3><p>이번 주 해당 업종 매출 '+percent(Math.round(a.shock*a.stats[3]/70*100))+'% · AI 의존도에 비례합니다.</p>'+line('지난주 순수익',wonDelta(g.last))+line('이번 주 예상',wonDelta(a.net))+(g.recovery&&g.w<=2?'<hr><h3>1주차 상권 복구 기록</h3>'+line('교체한 점포',Number(g.recovery.changes)+'곳')+line('위기 손익 변화',wonDelta(Number(g.recovery.gain)))+line('추천 중단 주간 정산',wonDelta(Number(g.recovery.net))):'')+'<hr><h3>추천 데이터</h3>'+(g.news.length?g.news.map(x=>'<p>'+esc(x)+'</p>').join(''):'<p>이번 주 관측 순위 변동이 없습니다. 최신 모드에서는 한 회차 동안 같은 추천 자료를 사용합니다.</p>')+button('info','출처와 규칙','info','full')
 }else if(panel==='info'){
 title='데이터와 게임 규칙'
 body='<b>'+source()+'</b><p>'+esc(g.data.warning||'')+'</p>'+line('보유 자금',fullWon(g.cash))+line('주간 순수익',fullWon(a.net))+'<p>12주 안에 주간 순수익 2억 원과 다양성 85를 함께 달성하세요. 다른 업종을 이웃하게 하고 공원을 지으면 유리합니다.</p><p>수요는 순위의 제곱근 역수 55%와 언급률 45%로 계산합니다. 과거 모드는 관측된 주의 10위 이내만 반영합니다. 자료가 없는 업종은 첫 관측 때 열리며, 미측정 또는 10위 밖은 가상 수요 0입니다.</p><p>경제는 순수익, 다양성은 업종과 브랜드 분포, 만족도는 공원과 다양성을 반영합니다. 평균 수요가 높으면 AI 의존도와 이벤트 영향이 커지고 회복력이 낮아집니다.</p><p>AI 추천은 실제 매출이나 점유율을 뜻하지 않습니다. 모든 경제 수치와 인과관계는 게임 규칙입니다.</p>'+ (g.data.live?'<a target="_blank" href="https://www.genrank.com/ko-kr">출처 GenRank.com ↗</a><p>조회 '+esc(g.data.at)+'</p>'+g.data.sources.map(x=>'<p>'+esc(x.name)+' · '+x.from+' ~ '+x.to+(x.stale?' (이전 캐시)':'')+'</p>').join(''):'<p>가상 데이터 사용 중 · '+esc(status)+'</p>')+button('reload','API 다시 확인','turn','full')+button('new','데이터 선택 · 새 도시','city','full')
 }else if(panel==='menu'){
 title=esc(g.name)
 body=(lab&&slot!=='rank.city.3'?button('ordinary','일반 도시로 돌아가기','city','full'):'')+button('new','새 도시 만들기','city','full')+button('world','AI 평행세계','world','full')+button('news','CITY TIMES','news','full')+button('info','데이터와 게임 규칙','info','full')+(bridge?button('quality',flat?'3D 켜기':'저사양 모드','focus','full'):'')+button('share','저장 및 공유','share','full')
 }else if(panel==='world'){
 title='AI 평행세계'
 body='<p>같은 상업 부지와 레벨에서 언급률이 높은 후보를 우선 배치합니다. 중복 입점에는 감점을 적용합니다.</p>'+(Object.keys(g.data.models).length&&!g.hist?[[null,'직접 설계'],['','전체 순위'],...Object.entries(g.data.models)].map(([k,v])=>{
 const z=k===null?g:parallel(g,k),t=calc(z)
 return '<button class="brand" data-act="sim'+esc(k??'self')+'"><div>'+esc(v)+'<small>다양성 '+t.stats[1]+' · '+new Set(t.list.map(q=>q.r.s)).size+'개 업종·시설</small></div><b>'+wonDelta(t.net)+'</b></button>'}).join('')+'<p>'+sectors.map((s,i)=>s+' '+a.list.filter(x=>x.r.s===i).length).join(' · ')+'</p><p>'+[...new Set(a.list.map(x=>esc(x.r.name)))].join(', ')+'</p>':'<p>GenRank 최신 모드의 모델별 측정값이 필요합니다.</p>'+button('new','데이터 선택','','full'))
 }else if(panel==='share'){
 title='저장 및 공유'
 body=button('save','이 기기에 저장','save','full')+button('photo','도시 통계 이미지 저장','share','full')+button('export','타임랩스 파일 저장','time','full')+'<label>친구 도시와 비교<input type="file" accept=".json" id="import"></label>'+(friend?metrics.map((m,i)=>line(m,a.stats[i]+' / '+friend[i])).join(''):'')+(cloud?(account?button('sync','계정에 저장','','full')+button('load','계정 도시 불러오기','','full')+button('publish','도시 이름과 전체 기록 공개 · 링크 복사','','full')+button('leave','로그아웃','','full'):'<input type="email" id="email" placeholder="이메일">'+button('login','저장·공개용 로그인 링크 받기','','full')):'<p>계정 저장과 공개 링크는 Supabase 연결 후 이용 가능합니다.</p>')
 }
 const completed=g.w<=12&&a.net>=20000&&a.stats[1]>=85
 const history=comparison?[city]:log.slice(Math.max(0,index-11),index+1)
 if(panel==='economy'||panel==='insight'){
 title=panel==='insight'?'AI 분석':'경제 분석'
 body=reportHTML(city,history,panel==='insight')+(panel==='insight'&&!locked?button('world','AI 평행세계','world','full')+(lab?button('experiment','추천 중단 실험','shield','full'):''):'')+button('info','데이터와 게임 규칙','info','full')
 }
 const active=panel==='detail'||panel==='confirm'?'catalog':panel==='world'?'insight':panel||'close'
 const helper=locked?'공개 도시 열람 중':comparison?'평행세계 미리보기':choice&&r?'빈 부지를 선택하세요 · '+esc(r.name):past?'기록 열람 중':completed?'12주 도시 목표 달성!':g.w>12?'자유 경영 · '+a.list.length+' / 64':'12주 목표 · 순수익 2억 원과 다양성 85점'
 hud.innerHTML='<div class="rcTop">'+topBar(city,history,false,past,locked)+'</div><nav class="rcRail" aria-label="도시 메뉴">'+rail(active,false,!!lab)+'</nav>'+
 '<div class="rcHero"><small>'+esc(g.name)+'　/　'+source()+'</small><h1>'+helper+'</h1>'+(choice||comparison?button('close','취소','close'):'')+'</div>'+
 '<div class="rcTools">'+(locked?'':button('share','저장·공유','share'))+'</div>'+
 '<div class="bearing">'+button('out','','minus','','축소')+button('in','','plus','','확대')+button('rotate','','turn','','회전')+button('home','','focus','','원위치')+'</div>'+
 (locked?'':'<div class="timeline">'+button('replay','','time','','타임랩스')+'<b>'+g.w+'주차</b><input aria-label="도시 타임머신" type="range" min="0" max="'+(log.length-1)+'" value="'+index+'"></div>')+
 '<button class="rcNews" data-act="news"><b>'+icon('news',17)+' CITY TIMES</b><span>'+event(a)+' · 가상 매출 '+percent(Math.round(a.shock*a.stats[3]/70*100))+'%</span><strong>뉴스 열기 ↗</strong></button>'+
 '<button class="rcFold" aria-expanded="'+!!(body&&!folded)+'" aria-label="'+(body&&!folded?'분석 접기':'분석 펼치기')+'" data-act="fold">'+(body&&!folded?'›':'‹')+'</button>'+
 (body&&!folded?'<section class="rcSide"><div class="heading"><h2>'+title+'</h2>'+button('close','','close','','닫기')+'</div>'+body+'</section>':'')
 draw(anim)
 }

 function reset(){sel=-1;choice='';panel='';comparison=null;clearInterval(interval);interval=null}
 function seek(i){index=i;g=log[i];render()}
 async function reload(){
 if(location.protocol==='file:'){status='오프라인 실행본';return}
 try{
 const res=lab?.seed?Response.json(lab.seed):await fetch('/api/market',{signal:AbortSignal.timeout(45000)}),d=await res.json()
 if(dead)return;if(!res.ok)throw Error(d.error)
 live=d;status='GenRank 연결됨'
 const wait=Math.max(0,66000-(Date.now()-Date.parse(d.at)))
 if(!retryTimer)retryTimer=setTimeout(async()=>{
 try{
 const response=await fetch('/api/history',{signal:AbortSignal.timeout(45000)})
 if(!response.ok)throw Error()
 const h=await response.json()
 if(dead)return
 live=mergeHistory(d,h)
 status='과거 자료 '+live.weeks.length+'주 연결됨'
 lab?.data(live,status)
 if(panel==='new'&&!root.hidden&&live.weeks.length>1&&$('#mode')&&!$('#mode').querySelector('option[value=history]'))$('#mode').add(new Option('GenRank 한국 · 과거 재생 ('+live.weeks.length+'주)','history'))
 }catch{status='과거 자료 대기 중 · 최신 자료는 사용 가능합니다';lab?.data(live,status)}
 finally{retryTimer=undefined}
 },wait)
 if(!dead&&!locked&&!g.data.live&&!localStorage.getItem(slot)&&!panel&&g.w===1&&!interval&&(!lab||root.hidden)){g=initial(d);log=[g];index=0;save();render()}
 else if(!g.data.live)say('실제 데이터 준비 완료 · 새 도시에서 선택')
 }catch(e){status=e.message}
 if(!dead)lab?.data(live,status);if(panel==='info'&&!root.hidden)render();if(live?.warning&&!dead)say(live.warning)
 }
 function file(blob,ext){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='RankCity-W'+g.w+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 function photo(){
 const c=document.createElement('canvas');c.width=1520;c.height=1100
 const ctx=c.getContext('2d');ctx.fillStyle='#acddea';ctx.fillRect(0,0,c.width,c.height)
 const cv=flat?canvas:document.querySelector('#webgl canvas')
 const k=Math.min(1520/cv.width,950/cv.height)
 ctx.drawImage(cv,(1520-cv.width*k)/2,60,cv.width*k,cv.height*k)
 ctx.fillStyle='#152c41';ctx.font='bold 38px sans-serif';ctx.fillText('RANK CITY    '+g.name+'    /    WEEK '+g.w,50,62)
 ctx.font='bold 24px sans-serif';ctx.fillText('가상 자금 '+won(g.cash)+'   ·   주간 순수익 '+wonDelta(calc(g).net),50,1020,1420);ctx.fillText(metrics.map((m,i)=>m+' '+calc(g).stats[i]).join('     ')+'    ·    '+source(),50,1052,1420)
 c.toBlob(b=>file(b,'png'))
 }
 async function action(t){
 try{
 if(interval){clearInterval(interval);interval=null}
 if(locked&&t==='local'){location.hash='';location.reload();return}
 if(locked&&!['fold','insight','economy','info','news','rotate','in','out','home','close','photo'].includes(t))throw Error('공개 도시 읽기 전용')
 if(t==='fold'){if(!panel){panel='economy';folded=false}else folded=!folded;render();return}
 if(t==='quick'&&lab){reset();lab.open(true);return}
 if(!['rotate','in','out','home'].includes(t))folded=false
 if(t==='experiment'&&lab){reset();lab.open();return}
 if(t==='ordinary'){slot='rank.city.3';const old=localStorage.getItem(slot);if(old)restore(JSON.parse(old));else{g=initial(live||sample);log=[g];index=0}reset();save();render();return}
 if(/^cat[0-8]$/.test(t)){sector=+t.slice(3);panel='catalog';choice='';if(g.b[sel])sel=-1}
 else if(t.startsWith('pick')){choice=t.slice(4);panel=sel>=0?'confirm':''}
 else if(t.startsWith('sim')){comparison=t==='simself'?null:parallel(g,t.slice(3))}
 else if(t==='next'){
 const n=advance(g);reset();g=n;log.push(g);index++;save();say('주간 정산 '+wonDelta(g.last)+(g.news.length?' · 순위 변화 '+g.news.length+'건':''))
 }else if(['up','build','demolish'].includes(t)){
 if(index!==log.length-1)throw Error('현재 주차로 돌아가세요')
 const n=sel
 g=change(g,sel,t==='demolish'?'remove':t,t==='up'?g.b[sel].id:choice)
 log[index]=g;save();reset();render(n);return
 }else if(t==='close')reset()
 else if(t==='replay'){
 reset();seek(0);interval=setInterval(()=>{if(index>=log.length-1){clearInterval(interval);interval=null}else seek(index+1)},780);return
 }else if(t==='latest'){reset();seek(log.length-1);return}
 else if(t==='save'){if(save())say('이 기기에 저장했습니다')}
 else if(t==='photo'){photo();return}
 else if(t==='export'){file(new Blob([JSON.stringify(state())],{type:'application/json'}),'json');return}
 else if(t==='create'){
 const mode=$('#mode').value
 g=initial(mode==='test'?sample:live,$('#name').value.trim()||'새봄시',+$('#theme').value,mode==='history',!!+$('#empty').selectedIndex)
 log=[g];index=0;reset();save();cam={a:Math.PI/4,zoom:1,x:0,y:0}
 }else if(t==='reload'){say('연결 확인 중');await reload();say(status)}
 else if(t==='challenge'){const seed=Math.floor((Date.now()+9*3600000+4*86400000)/604800000);g=initial(sample,'주간 챌린지 '+seed,seed%3);g.seed=seed%8;g.cash=42000;log=[g];index=0;reset();save()}
 else if(t==='quality'){flat=!flat;reset()}
 else if(t==='rotate')cam.a+=Math.PI/2
 else if(t==='home')cam={a:Math.PI/4,zoom:1,x:0,y:0}
 else if(t==='in'||t==='out')cam.zoom=Math.min(3,Math.max(.62,cam.zoom*(t==='in'?1.2:1/1.2)))
 else if(['login','leave','load','sync','publish'].includes(t)){
 const result=await cloud(t,state(),$('#email')?.value)
 if(t==='load'){restore(result);reset();save()}
 else if(t==='publish'){const url=location.origin+location.pathname+'#city='+result;try{await navigator.clipboard.writeText(url);say('공개 링크 복사 완료')}catch{prompt('공개 링크',url)}}
 else say('처리 완료'+(t==='login'?' · 이메일을 확인하세요':''))
 account=await cloud('user')
 }else {comparison=null;panel=t;if(t==='catalog'&&!catalog(g).some(x=>x.s===sector))sector=catalog(g)[0].s}
 if(['rotate','in','out','home'].includes(t)){draw();return}
 render()
 }catch(e){say(e.message)}
 }
 hud.onclick=e=>{const t=e.target.closest('[data-act]');if(t)action(t.dataset.act)}
 hud.oninput=e=>{if(e.target.type==='range'){
 const slider=e.target;index=+slider.value;g=log[index];reset();draw();slider.previousElementSibling.textContent=g.w+'주차'
 }}
 hud.onchange=async e=>{
 if(e.target.type==='range')render()
 if(e.target.id==='import')try{
 const f=e.target.files[0];if(f.size>5000000)throw Error()
 const o=JSON.parse(await f.text());friend=calc({...o.log.at(-1),data:o.data}).stats;render()
 const play=button('watch','친구 도시 타임랩스 보기','play','full')
 $('section').insertAdjacentHTML('beforeend',play)
 $('[data-act="watch"]').onclick=ev=>{ev.stopPropagation();try{watch(o)}catch{say('도시 형식 오류')}}
 }catch{say('올바른 도시 파일을 골라주세요')}
 }
 function watch(o){reset();restore(o);locked=true;seek(0);interval=setInterval(()=>{if(index===log.length-1){clearInterval(interval);interval=null}else seek(index+1)},800)}
 const fingers=new Map()
 let moved=false
 function down(e){if(root.hidden||e.target.tagName!=='CANVAS')return
 fingers.set(e.pointerId,[e.clientX,e.clientY]);moved=fingers.size>1;e.target.setPointerCapture(e.pointerId)}
 function move(e){
 const p=fingers.get(e.pointerId);if(!p)return
 const x=e.clientX,y=e.clientY,dx=x-p[0],dy=y-p[1]
 if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return
 moved=true
 const q=[...fingers.values()].find(v=>v!==p)
 if(q)cam.zoom=Math.max(.62,Math.min(3,cam.zoom*Math.hypot(x-q[0],y-q[1])/(Math.hypot(p[0]-q[0],p[1]-q[1])||1)))
 else if(e.shiftKey||e.buttons===2)cam.a+=dx*.01
 else{cam.x+=dx;cam.y+=dy}
 fingers.set(e.pointerId,[x,y]);draw()
 }
 function up(e){if(!fingers.delete(e.pointerId))return
 if(!moved&&flat&&e.type==='pointerup'){const box=canvas.getBoundingClientRect();tile(pick(e.clientX-box.left,e.clientY-box.top))}}
 function wheel(e){if(!root.hidden&&e.target.tagName==='CANVAS'){e.preventDefault();cam.zoom=Math.max(.62,Math.min(3,cam.zoom*Math.exp(-e.deltaY*.001)));draw()}}
 function resize(){draw()}
 function key(e){if(!root.hidden&&e.key==='Escape')action('close')}
 function block(e){if(e.target.tagName==='CANVAS')e.preventDefault()}
 const handlers={pointerdown:down,pointermove:move,pointerup:up,pointercancel:up,wheel,resize,keydown:key,contextmenu:block}
 for(const [k,v] of Object.entries(handlers))window.addEventListener(k,v,{passive:false})
 render()
 if(lab){
 let has=false
 try{has=!!localStorage.getItem(slot)}catch{}
 lab.ready((city,history)=>{
 reset()
 if(city){slot=city.quick?'rank.quick':'rank.rescue';g=city;log=history||[g];index=log.length-1;save();cam={a:Math.PI/4,zoom:1,x:0,y:0}}
 requestAnimationFrame(()=>{if(!dead){render(city?-2:-1);if(history)say('1주차 정산 '+wonDelta(city.last)+' · 2주차 경영 시작')}})
 },has)
 }
 if(cloud)cloud('user').then(u=>{account=u})
 if(cloud&&location.hash.startsWith('#city=')){
 locked=true;cloud('read',null,location.hash.slice(6)).then(o=>{restore(o);render()}).catch(()=>{locked=false;say('도시를 찾지 못했습니다')})
 }else reload()
 return ()=>{dead=true;clearTimeout(retryTimer);clearInterval(interval);clearTimeout(timer);for(const [k,v] of Object.entries(handlers))window.removeEventListener(k,v)}
}
