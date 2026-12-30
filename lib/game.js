export const sectors=['카페·외식','패션·쇼핑','기술·전자','자동차','문화·엔터','여행·관광','교육','생활 서비스','공원·광장']
export const colors=['#ed764c','#dd7897','#3586ce','#57719a','#936ac9','#16a89e','#dfa12c','#5a9b53','#65a74b']
export const sample={live:false,weeks:[],models:{},sources:[],rows:['모닝빈 브레드빌 달빛커피 소담키친','코튼룸 메종포레 어반웨어 레이어','노바텍 픽셀웍스 루멘 모노랩','로드온 오토웨이 아크모터스 비스타','시네큐브릿지 플레이온 무브홀 리듬','블루호텔 오션스테이 트립데이 에어베이','스텝업 새봄학원 코드런 북하우스','그린마트 데일리홈 이지워시 프레시숍'].flatMap((a,s)=>a.split(' ').map((name,j)=>({name,s,id:s+'-'+j,rank:j+1,f:[.86,.64,.4,.27][j]-s*.014,ratios:{},h:{}})))}
export const parks=['시민공원','분수광장'].map((name,j)=>({name,id:'p'+j,s:8}))
export function catalog(g){
 const week=g.data.weeks[g.w-1]
 const shops=g.data.rows.filter(r=>g.hist?r.h[week]:r.rank)
 if(g.hist)shops.sort((a,b)=>a.s-b.s||a.h[week]-b.h[week])
 return [...shops,...parks]
}
export function initial(data=sample,name='해온시',theme=0,hist=false,empty=false){
 let g={data,name,theme,hist,w:1,cash:125000,b:{},news:[],last:0}
 if(!empty)for(const [i,s,j=0,l=1] of [[2,6],[3,8],[5,5],[8,0],[10,1],[11,2,1],[12,5,1],[14,8],[17,8],[18,3],[19,2,0,2],[20,2,2],[21,4],[23,7],[24,1,1],[26,5,2],[27,2,1,2],[28,8,1],[29,1,2],[30,0,1],[33,6,1],[34,7,1],[35,4,1],[36,5,0,2],[37,3,1],[39,8],[40,8],[42,0,2],[43,1],[44,6,2],[45,8],[46,7,2],[49,3,2],[51,8,1],[52,0],[54,5,1],[58,8],[60,7],[61,1,1]]){
 const a=catalog(g).filter(r=>r.s===s),r=a[j%a.length]
 if(r)g.b[i]={id:r.id,l}
 }
 return g
}
export function demand(g,r){
 if(r.s===8)return 0
 const rank=g.hist?r.h[g.data.weeks[g.w-1]]:r.rank
 if(!rank)return 0
 return Math.round(100*(g.hist?1/Math.sqrt(rank):.55/Math.sqrt(rank)+.45*Math.min(1,r.f)))
}
export const price=(r,g)=>r.s===8?3200:Math.round(([9500,12000,18000,14500,13000,15500,9800,8400][r.s]+4000/Math.sqrt((g?.hist?r.h[g.data.weeks[g.w-1]]:r.rank)||10))/100)*100
export function calc(g){
 const rows=Object.fromEntries([...g.data.rows,...parks].map(r=>[r.id,r]))
 const list=Object.entries(g.b).map(([k,b])=>({...b,i:+k,r:rows[b.id]}))
 const biz=list.filter(x=>x.r.s!==8),n=biz.length,p=list.length-n
 const even=key=>n?1-biz.reduce((sum,x)=>sum+biz.filter(y=>key(x)===key(y)).length,0)/n/n:0
 const div=Math.min(100,Math.round(100*(.6*even(x=>x.r.s)/.875+.4*even(x=>x.r.name)/.96875)*(.75+.25*new Set(biz.map(x=>x.r.name)).size/(n||1))))
 const dep=n?Math.round(biz.reduce((t,x)=>t+demand(g,x.r),0)/n):0
 const happy=Math.min(100,Math.round(26+div*.41+Math.min(25,p*3)+Math.min(4,n)-Math.max(0,n-42)))
 const res=Math.round(div*.6+(100-dep)*.4)
 const event=(g.w*5+3+(g.seed??0))%8,shock=g.w%3===0?-.42:.22
 let net=0
 for(const x of list){
 const s=x.r.s,near=list.filter(y=>x!==y&&Math.abs(x.i%8-y.i%8)+Math.abs((x.i>>3)-(y.i>>3))===1)
 const comp=near.filter(y=>y.r.s===s).length,duplicates=list.filter(y=>y.id===x.id).length-1
 x.cost=s===8?105:Math.round(price(x.r,g)*.018*x.l)
 x.gross=s===8?0:Math.round(price(x.r,g)*.054*(.3+demand(g,x.r)/105)*(1+(x.l-1)*.67)*(.72+div*.003+near.length*.055)*(s===event?1+shock*dep/70:1)/(1+comp*.32+duplicates*.14))
 x.net=x.gross-x.cost
 net+=x.net
 }
 return {list,net,event,shock,stats:[Math.min(100,Math.max(0,Math.round(net/210))),div,happy,dep,res]}
}
export function change(g,i,op,id){
 const b={...g.b},old=b[i],r=catalog(g).find(x=>x.id===id)
 let cost
 if(!Number.isInteger(i)||i<0||i>=64)throw Error('부지를 선택하세요')
 if(op==='build'&&!old&&r){cost=price(r,g);b[i]={id,l:1}}
 else if(op==='remove'&&old){cost=0;delete b[i]}
 else if(op==='up'&&old&&old.l<3&&r&&r.id===old.id&&r.s!==8){cost=Math.round(price(r,g)*old.l*.6);b[i]={...old,l:old.l+1}}
 else throw Error('현재 진행할 수 없습니다')
 if(cost>0&&cost>g.cash)throw Error('자금이 부족합니다')
 return {...g,b,cash:g.cash-cost}
}
export function advance(g){
 const a=calc(g),news=[]
 if(g.hist){
 const [u,v]=g.data.weeks.slice(g.w-1,g.w+1)
 if(!v)throw Error('마지막 관측 주차입니다')
 for(const r of g.data.rows){
 const x=r.h[u],y=r.h[v]
 const observed=g.data.observed?.[r.s]
 if(x!==y)news.push(r.name+' '+(x?x+'위':observed&&!observed.includes(u)?'미측정':'권외')+' → '+(y?y+'위':observed&&!observed.includes(v)?'미측정':'권외'))
 }
 }
 return {...g,w:g.w+1,cash:g.cash+a.net,last:a.net,news}
}
export function parallel(g,model){
 const b={}
 for(const [i,x] of Object.entries(g.b)){
 const r=[...g.data.rows,...parks].find(z=>z.id===x.id)
 if(r.s===8){b[i]=x;continue}
 const pool=catalog(g).filter(z=>z.s!==8&&(!model||z.ratios[model]!=null))
 const score=z=>(model?z.ratios[model]:demand(g,z)/100)/(1+Object.values(b).filter(t=>t.id===z.id).length*.6)
 const top=pool.sort((a,c)=>score(c)-score(a))[0]
 if(top)b[i]={...x,id:top.id}
 }
 return {...g,b}
}
export function mergeHistory(base,past){
 if(!past.weeks?.length||base.sources.some(s=>!past.sources.some(t=>t.s===s.s&&t.key===s.key)))throw Error('측정 범위 불일치')
 const rows=new Map(base.rows.map(r=>[r.id,{...r,h:{}}]))
 const observed={}
 for(const r of past.rows){
 if(!base.sources.some(s=>s.s===r.s))continue
 const h=Object.fromEntries(Object.entries(r.h).filter(([w,n])=>/^\d{4}-\d{2}-\d{2}$/.test(w)&&Number.isInteger(n)&&n>=1&&n<=10))
 observed[r.s]=[...new Set([...(observed[r.s]||[]),...Object.keys(h)])].sort()
 const current=rows.get(r.id)
 if(current)current.h=h
 else if(Object.keys(h).length)rows.set(r.id,{...r,h})
 }
 const weeks=[...new Set(Object.values(observed).flat())].sort().slice(-12)
 return {...base,rows:[...rows.values()],weeks,observed}
}
