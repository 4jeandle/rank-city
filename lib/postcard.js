import {raster} from './view.js'
import {scene} from './scene.js'
import {won,wonDelta} from './won.js'
import {profile} from './film.js'
import {address} from './experiment.js'

export function postcard(result){
 const {city,turns,margin}=result
 const info=profile(result)
 const canvas=document.createElement('canvas')
 canvas.width=1080;canvas.height=1350
 const ctx=canvas.getContext('2d')
 const ink='#143748',accent='#b6411c'
 const label=(value,y,size,color=ink)=>{
 ctx.textAlign='center';ctx.font='bold '+size+'px sans-serif';ctx.fillStyle=color
 ctx.fillText(value,540,y,992)
 }
 ctx.fillStyle='#bce5eb';ctx.fillRect(0,0,1080,1350)
 label('RANK CITY    /    MAYOR REPORT',78,30)
 label(info.title,175,67)
 const map=document.createElement('canvas')
 map.style.cssText='position:fixed;left:-2000px;top:0;width:955px;height:625px;visibility:hidden'
 document.body.appendChild(map)
 try{
 raster(map,scene(city,-1),{preview:true,a:Math.PI/4,x:0,y:0,zoom:1})
 ctx.drawImage(map,62,185,955,625)
 }finally{map.remove()}
 ctx.fillStyle='#fffdf5';ctx.fillRect(0,830,1080,520)
 label('추천 1위만 고른 도시 대비 가상 주간 순수익',907,32)
 label(wonDelta(margin),1000,74,margin>=0?'#097965':accent)
 label('내 도시 '+won(info.net)+'   /   1위 도시 '+won(info.baseline),1068,33)
 label('다양성 '+(info.diversity>0?'+':'')+info.diversity+'점 차이  ·  1위 외 선택 '+info.alternatives+'곳',1125,31)
 label(turns.map(t=>address(t.i)+' '+t.selected.r.name).join('  ·  '),1195,34)
 label(city.data.live?'출처 GenRank.com 한국  ·  '+turns[0].src.to+' 주 기준':'가상 브랜드 · 테스트 데이터',1260,26)
 label('rank-city.vercel.app     /     매장과 수익은 게임 속 가상 값입니다',1310,24)
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
 if(!blob){reject(Error('PNG'));return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='rank-city-mayor.png';a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);resolve(true)
 },'image/png'))
}
