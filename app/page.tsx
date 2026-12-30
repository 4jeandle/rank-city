'use client'
import Experiment from './Experiment'
import {useState,useEffect,useLayoutEffect,useRef,Component} from 'react'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {OrthographicCamera} from '@react-three/drei'
import {Object3D,Color,InstancedMesh,PCFShadowMap} from 'three'
import {create} from 'zustand'
import {motion} from 'motion/react'
import {start} from '../lib/ui.js'
import {fit} from '../lib/view.js'
import {cloud} from '../lib/cloud'
const useCity=create<{view:any}>(()=>({view:null}))
const obj=new Object3D()
function Batch({items,k,v}:any){
 const ref=useRef<InstancedMesh>(null),elapsed=useRef(1)
 const invalidate=useThree(s=>s.invalidate)
 function matrices(t:number){
 const mesh=ref.current
 items.forEach((p,i)=>{
 const stage=v.anim===-2&&p.id>=0?Math.min(1,Math.max(0,t*2-(p.id%8+Math.floor(p.id/8))/14)):t
 const grow=(v.anim===-2&&p.id>=0)||(v.anim>=0&&p.id===v.anim)?1-(1-stage)**3:1
 obj.position.set(p.x,p.y*grow,p.z)
 obj.scale.set(p.w,p.h*grow,p.d)
 obj.updateMatrix()
 mesh.setMatrixAt(i,obj.matrix)
 if(t===0)mesh.setColorAt(i,new Color(p.c))
 })
 mesh.instanceMatrix.needsUpdate=true
 mesh.computeBoundingSphere()
 }
 useLayoutEffect(()=>{
 elapsed.current=v.anim===-1?1:0;matrices(0)
 if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true
 invalidate()
 },[items])
 useFrame((_,dt)=>{if(elapsed.current<1){elapsed.current=Math.min(1,elapsed.current+dt*(v.anim===-2?1.15:2.8));matrices(elapsed.current);invalidate()}})
 return <instancedMesh key={items.length} ref={ref} args={[undefined,undefined,items.length]} receiveShadow castShadow onClick={e=>{e.stopPropagation();if(e.delta<5)v.select(items[e.instanceId]?.id??-1)}}>
 {k===0?<boxGeometry/>:k===1?<dodecahedronGeometry args={[.54,0]}/>:<cylinderGeometry args={[.5,.5,1,12]}/>}
 <meshStandardMaterial flatShading roughness={.88}/>
 </instancedMesh>
}
function Model({v}:any){
 const {width,height}=useThree(s=>s.size),camera=useRef<any>(null)
 const {a,x,y,zoom}=v.cam,z=fit(width,height)*zoom
 useLayoutEffect(()=>{
 const c=camera.current
 c.position.set(Math.sin(a)*24.22,17.7,Math.cos(a)*24.22)
 c.lookAt(0,0,0)
 c.translateX(-x/z);c.translateY((y+height*.018)/z)
 c.zoom=z;c.updateProjectionMatrix()
 },[v,width,height])
 return <>
 <OrthographicCamera ref={camera} makeDefault near={.1} far={100}/>
 <hemisphereLight args={['#fffdfa','#e0ecff',1.68]}/>
 <directionalLight position={[-6,12,7]} intensity={2.05} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={.009}/>
 {[0,1,2].map(k=><Batch key={k} items={v.items.filter(p=>p.k===k)} k={k} v={v}/>)}
 </>
}
class Boundary extends Component<any,{bad:boolean}>{
 state={bad:false}
 static getDerivedStateFromError(){return {bad:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.bad?null:this.props.children}
}
export default function Page(){
 const root=useRef<HTMLElement>(null),v=useCity(s=>s.view)
 const [lab,setLab]=useState(true),[live,setLive]=useState(null),[status,setStatus]=useState('추천 자료 확인 중'),[canResume,setResume]=useState(false)
 const enter=useRef<any>(null)
 useEffect(()=>{
 if(location.hash.startsWith('#city='))setLab(false)
 const handlers={ready:(fn:any,has:boolean)=>{enter.current=fn;setResume(has)},data:(d:any,msg:string)=>{setLive(d);setStatus(msg)},open:()=>{setResume(true);setLab(true)}}
 return start(root.current,document.createElement('canvas').getContext('webgl2')?view=>useCity.setState({view}):null,cloud,handlers)
 },[])
 function launch(city:any){if(enter.current){enter.current(city);setLab(false)}}

 return <>{lab&&<Experiment live={live} status={status} canResume={canResume} onEnter={launch}/>}{!lab&&v&&<Boundary fail={v.fail}><motion.div initial={{opacity:0}} animate={{opacity:1}} id="webgl"><Canvas shadows={{type:PCFShadowMap}} frameloop="demand" dpr={[1,1.75]} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true,toneMapping:0}}><Model v={v}/></Canvas></motion.div></Boundary>}<main ref={root} className="relative" hidden={lab}/></>
}
