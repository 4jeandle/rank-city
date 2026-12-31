import {ImageResponse} from 'next/og'
export const size={width:1200,height:630}
export const alt='RANK CITY — Weekly challenge'
export function poster(label='WEEKLY CHALLENGE',caption='Beat the #1 pick.'){
 const blocks=[]
 for(let d=0;d<=14;d++)for(let i=0;i<8;i++){
 const j=d-i
 if(j<0||j>7)continue
 const x=882+38*(i-j),y=195+d*20,h=18+(i*13+j*23)%5*15+(i>1&&j>1&&i<6&&j<6?85:0)
 const c=['#ed693d','#64afa5','#ffc765','#6bafd0'][(i*i+3*j)%4]
 blocks.push(<g key={i+'-'+j}><path fill={c} d={`M${x-30} ${y-h}l30 15v${h}l-30 -15z`}/><path fill="#3f6477" d={`M${x} ${y-h+15}l30 -15v${h}l-30 15z`}/><path fill="#fff7de" d={`M${x} ${y-h-15}l30 15 -30 15 -30 -15z`}/></g>)
 }
 return new ImageResponse(<div style={{display:'flex',width:'100%',height:'100%',background:'#163448',color:'#fffaf0'}}><svg width="1200" height="630" style={{position:'absolute'}}><path fill="#9cdbcb" d="M882 150l310 165 -310 165 -310 -165z"/>{blocks}</svg><div style={{display:'flex',flexDirection:'column',padding:'135px 60px'}}><div style={{color:'#ff9159',fontSize:26,letterSpacing:5}}>{label}</div><div style={{fontSize:98,fontWeight:900,marginTop:22}}>RANK CITY</div><div style={{fontSize:39,marginTop:18}}>{caption}</div><div style={{fontSize:27,marginTop:36,color:'#b4d9df'}}>One city. Three decisions.</div></div></div>,size)
}
