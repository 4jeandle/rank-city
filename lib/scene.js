import {calc} from './game.js'
export const pos=i=>(i-3.5)*1.04+(Math.floor(i/2)-1.5)*.49
export function scene(g,sel){
 const items=[],map=new Map(calc(g).list.map(x=>[x.i,x]))
 let id=-1
 const add=(x,y,z,w,h,d,c,k=0)=>items.push({x,y:y+h/2,z,w,h,d,c,k,id})
 const white='#fff9e9',glass='#48758b',dark='#374e61',grass=['#a7d879','#e5bf77','#c2dbcf'][g.theme],road='#687888'
 let seed=31
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function tree(x,z,size=1,y=.11){
 const h=size*(.32+rand()*.28)
 add(x,y,z,.045,h*.62,.045,'#916747')
 add(x,y+h*.31,z,h*.62,h*.83,h*.62,['#449e65','#74bc52','#248966','#94c84a','#51ad76'][Math.floor(rand()*5)],1)
 }
 add(0,-.44,0,10.95,.22,10.95,'#528fa1')
 add(0,-.26,0,10.92,.26,10.92,'#d6c7ac')
 add(0,0,0,10.93,.045,10.93,'#f4e4c4')
 add(0,.045,0,10.68,.016,10.68,road)
 for(let j=-2;j<=2;j++)for(let a=0;a<2;a++){
 const lane=j*2.57
 const line=(u,v,y,w,d,h,c)=>a?add(v,y,u,d,h,w,c):add(u,y,v,w,h,d,c)
 for(let i=-20;i<=20;i++){
 const t=i*.25
 if(Math.abs(t-Math.round(t/2.57)*2.57)>.25)line(t,lane,.063,.135,.016,.006,'#f7e8bc')
 }
 for(let l=-2;l<=2;l++)for(let m=-2;m<=2;m++)line(l*2.57+(l===2?-.29:.29),lane+m*.075,.064,.087,.042,.006,white)
 for(let l=-2;l<2;l++){
 const t=l*2.57+.54+rand()*1.38,z=lane+(rand()>.5?.105:-.105),c=['#fbd148','#f86143',white,'#40b5ca',white][Math.floor(rand()*5)]
 line(t,z,.075,.218,.105,.078,c);line(t,z,.153,.133,.095,.05,dark);line(t,z,.203,.092,.098,.012,c)
 const u=l*2.57+.45,v=lane+(j===2?-.263:.263)
 line(u,v,.1,.024,.024,.29,dark);line(u,v,.39,.034,.095,.03,white)
 }
 }
 for(let i=0;i<64;i++){
 id=i
 const x=pos(i%8),z=pos(i>>3),b=map.get(i),s=b?.r.s,selected=sel===i
 const box=(u,v,y,w,d,h,c,k=0)=>add(x+u,y,z+v,w,h,d,c,k)
 box(0,0,.07,1.038,1.038,.04,selected?'#ff752e':!b||s===8?grass:'#e4dfd0')
 if(selected)box(0,0,.111,.91,.91,.01,'#ffd397')
 if(!b){
 for(let j=0;j<3;j++)tree(x+(rand()-.5)*.74,z+(rand()-.5)*.74,.48+rand()*.35)
 for(const a of [-1,1])for(const d of [-1,1]){
 box(a*.34,d*.41,.124,.16,.022,.008,white);box(a*.41,d*.34,.124,.022,.16,.008,white)
 }
 continue
 }
 if(s===8){
 box(0,0,.12,1,.15,.012,'#f4dcb0');box(0,0,.12,.15,1,.012,'#f4dcb0')
 for(const a of [-1,1])for(const d of [-1,1])tree(x+a*.29,z+d*.29,1.2)
 if(b.id==='p1'){
 box(0,0,.14,.49,.49,.08,white,2);box(0,0,.22,.42,.42,.02,'#42c7e5',2);box(0,0,.24,.07,.07,.21,'#b5f6ff',2)
 }
 continue
 }
 const variant=[...b.r.name].reduce((v,c)=>v+c.charCodeAt(0),0)%4
 const accent=g.roofs?.[i]??['#ed6847','#df8884','#5fb4dc','#4a7b98','#a48acb','#4ac3bc','#eca744','#80b764'][s]
 const h=g.towers?.[i]??([.36,.63,1.46,.45,.69,1.1,.56,.39][s]+variant*.085)*(.72+b.l*.28)*(.88+Math.min(1,b.gross/680)*.12)
 const w=s===2?.58:.75,d=s===5?.56:.69
 box(0,0,.125,.88,.82,.04,'#bec3bd')
 box(0,0,.165,w,d,h,s===2?'#377caa':s===4?accent:white)
 const top=.165+h
 for(let f=0;f<Math.floor(h/.205);f++){
 const y=.2+f*.205
 box(0,0,y,w+.012,d+.012,.124,s===2||s===5?'#71bbdc':glass)
 if(s===2||s===5)box(0,0,y+.12,w+.035,d+.035,.025,white)
 }
 for(let t=-1;t<=1;t++){
 box(t*w*.39,0,.17,.043,d+.025,h,s===2?white:accent)
 box(0,t*d*.39,.17,w+.025,.04,h,white)
 }
 box(0,0,top,w+.052,d+.052,.054,white)
 box(0,0,top+.054,w-.062,d-.062,.021,g.roofs?.[i]??(s===2||s===5?'#a3b5bb':accent))
 if(s===0||s===7){
 for(let t=-4;t<=4;t++)box(t*.082,.407,.383,.082,.19,.066,t%2?white:accent)
 box(0,0,top+.075,.82,.75,.13,accent)
 box(0,0,top+.205,.69,.62,.055,accent)
 }else if(s===4){
 box(0,0,top+.08,.52,.52,.32,'#ccb8ef',1)
 box(0,.358,.29,.58,.045,.38,dark);box(0,.391,.41,.42,.025,.12,'#ffce5a')
 }else if(s===6){
 box(0,0,top+.08,.83,.76,.08,accent);box(0,0,top+.16,.7,.54,.07,accent);box(0,0,top+.23,.6,.32,.065,accent)
 }else{
 box(-.09,-.06,top+.075,w*.55,d*.49,.135,'#e1e4dc')
 box(.18,.15,top+.075,.13,.14,.074,'#899da2')
 if(s===2){box(-.1,-.05,top+.21,.023,.023,.32,dark);box(-.1,-.05,top+.53,.033,.033,.05,'#ff7042')}
 if(s===3)for(let t=-1;t<=1;t++)box(t*.19,0,top+.22,.105,.31,.028,glass)
 }
 tree(x-.399,z+.398,.74);if(i%3)tree(x+.407,z-.41,.69)
 }
 id=-1
 for(const [x,z] of [[6,1],[-6,2],[1,6],[-3,-6]]){
 add(x,-.12,z,.32,.14,.78,white);add(x,0,z,.25,.14,.4,'#f2ac51');add(x,.14,z,.03,.51,.03,white)
 for(let j=0;j<6;j++)add(x,.18+j*.07,z+.04*(6-j),.025,.072,.08*(6-j),white)
 }
 return items
}
