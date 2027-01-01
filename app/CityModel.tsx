'use client'
import {useMemo,useRef,useLayoutEffect,Component} from 'react'
import {Canvas,useFrame,useThree} from '@react-three/fiber'
import {OrthographicCamera} from '@react-three/drei'
import {Object3D,Color,InstancedMesh,PCFShadowMap} from 'three'
import {fit} from '../lib/view.js'
const obj=new Object3D()
function Batch({items,k,v}:any){
 const ref=useRef<InstancedMesh>(null),elapsed=useRef(1)
 const invalidate=useThree(s=>s.invalidate)
 function matrices(t:number){
 const mesh=ref.current
 items.forEach((p,i)=>{
 const stage=v.anim===-2&&p.id>=0?Math.min(1,Math.max(0,t*2-(p.id%8+Math.floor(p.id/8))/14)):t
 const grow=v.transition&&p.y>.16&&v.transition[p.id]!=null?1+(v.transition[p.id]-1)*(1-t)**3:(v.anim===-2&&p.id>=0)||(v.anim>=0&&p.id===v.anim)?1-(1-stage)**3:1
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
 useFrame((_,dt)=>{if(elapsed.current<1){elapsed.current=Math.min(1,elapsed.current+dt*(v.speed??(v.anim===-2?1.15:2.8)));matrices(elapsed.current);invalidate()}})
 return <instancedMesh key={items.length} ref={ref} args={[undefined,undefined,items.length]} receiveShadow castShadow onClick={e=>{e.stopPropagation();if(e.delta<5)v.select(items[e.instanceId]?.id??-1)}}>
 {k===0?<boxGeometry/>:k===1?<dodecahedronGeometry args={[.54,0]}/>:<cylinderGeometry args={[.5,.5,1,12]}/>}
 <meshStandardMaterial flatShading roughness={.88}/>
 </instancedMesh>
}
export function Model({v}:any){
 const batches=useMemo(()=>[0,1,2].map(k=>v.items.filter(p=>p.k===k)),[v.items])
 const invalidate=useThree(s=>s.invalidate)
 const {width,height}=useThree(s=>s.size),camera=useRef<any>(null)
 const {a,x,y,zoom}=v.cam,z=(v.compact?Math.min(width/15.95,height/10.4):fit(width,height))*zoom
 useLayoutEffect(()=>{
 const c=camera.current
 c.position.set(Math.sin(a)*24.22,17.7,Math.cos(a)*24.22)
 c.lookAt(0,0,0)
 c.translateX(-x/z);c.translateY((y+height*.018)/z)
 c.zoom=z;c.updateProjectionMatrix();invalidate()
 },[v,width,height])
 return <>
 <OrthographicCamera ref={camera} makeDefault near={.1} far={100}/>
 <hemisphereLight args={['#fffdfa','#e0ecff',1.68]}/>
 <directionalLight position={[-6,12,7]} intensity={2.05} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-normalBias={.009}/>
 {[0,1,2].map(k=><Batch key={k} items={batches[k]} k={k} v={v}/>)}
 </>
}
export class Boundary extends Component<any,{bad:boolean}>{
 state={bad:false}
 static getDerivedStateFromError(){return {bad:true}}
 componentDidCatch(){this.props.fail()}
 render(){return this.state.bad?null:this.props.children}
}
