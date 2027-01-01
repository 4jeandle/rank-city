'use client'
import Opening from './Opening'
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
export default function Play({challenge,seed,message,first,experiment}:any){
 const [quick,setQuick]=useState(!experiment)
 const root=useRef<HTMLElement>(null),v=useCity(s=>s.view)
 const [lab,setLab]=useState(true),[live,setLive]=useState(seed),[status,setStatus]=useState(message),[canResume,setResume]=useState(false)
 const session=useRef<any>({})
 const enter=useRef<any>(null)
 useEffect(()=>{
 if(location.hash.startsWith('#city='))setLab(false)
 const handlers={seed,ready:(fn:any,has:boolean)=>{enter.current=fn;setResume(has)},data:(d:any,msg:string)=>{setLive(d);setStatus(msg)},open:(home=false)=>{setQuick(home);setResume(true);setLab(true)}}
 return start(root.current,document.createElement('canvas').getContext('webgl2')?view=>useCity.setState({view}):null,cloud,handlers)
 },[])
 function launch(city:any,history?:any[]){if(enter.current){enter.current(city,history);setLab(false)}}

 return <>{lab&&quick?<Opening session={session} challenge={challenge} live={live} status={status} first={first} onEnter={launch} canResume={canResume} lab={()=>setQuick(false)}/>:lab&&<Experiment home={()=>setQuick(true)} live={live} status={status} canResume={canResume} onEnter={launch}/>}{!lab&&v&&<Boundary fail={v.fail}><motion.div initial={{opacity:0}} animate={{opacity:1}} id="webgl"><Canvas shadows={{type:PCFShadowMap}} frameloop="demand" dpr={[1,1.75]} gl={{alpha:true,antialias:true,preserveDrawingBuffer:true,toneMapping:0}}><Model v={v}/></Canvas></motion.div></Boundary>}<main ref={root} className="relative" hidden={lab}/></>
}
