'use client'
import Experiment from './Experiment'
import {useState,useEffect,useRef} from 'react'
import {Canvas} from '@react-three/fiber'
import {PCFShadowMap} from 'three'
import {Boundary,Model} from './CityModel'
import {create} from 'zustand'
import {motion} from 'motion/react'
import {start} from '../lib/ui.js'
import {cloud} from '../lib/cloud'
const useCity=create<{view:any}>(()=>({view:null}))
export default function Page(){
 const root=useRef<HTMLElement>(null),v=useCity(s=>s.view)
 const [lab,setLab]=useState(true),[live,setLive]=useState(null),[status,setStatus]=useState('추천 자료 확인 중'),[canResume,setResume]=useState(false)
 const enter=useRef<any>(null)
 useEffect(()=>{
 if(location.hash.startsWith('#city='))setLab(false)
 const handlers={ready:(fn:any,has:boolean)=>{enter.current=fn;setResume(has)},data:(d:any,msg:string)=>{setLive(d);setStatus(msg)},open:()=>{setResume(true);setLab(true)}}
 return start(root.current,document.createElement('canvas').getContext('webgl2')?view=>useCity.setState({view}):null,cloud,handlers)
 },[])
 function launch(city:any,history?:any[]){if(enter.current){enter.current(city,history);setLab(false)}}

 return <>{lab&&<Experiment live={live} status={status} canResume={canResume} onEnter={launch}/>}{!lab&&v&&<Boundary fail={v.fail}><motion.div initial={{opacity:0}} animate={{opacity:1}} id="webgl"><Canvas shadows={{type:PCFShadowMap}} frameloop="demand" dpr={[1,1.75]} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true,toneMapping:0}}><Model v={v}/></Canvas></motion.div></Boundary>}<main ref={root} className="relative" hidden={lab}/></>
}
