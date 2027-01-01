import Play from './Play'
import {snapshot} from '../lib/snapshot'
import {groups} from '../lib/opening.js'
export const dynamic='force-dynamic'
export const preferredRegion='icn1'
export const maxDuration=60
export default async function Page({searchParams}:any){
 const q=await searchParams
 const {live,status}=await snapshot()
 const first=live?groups(live).find(c=>c.src?.key===q.district)?.s:undefined
 return <Play challenge={q.picks?{picks:q.picks,week:q.week}:null} seed={live} message={status} first={first} experiment={!!q.trial||q.mode==='lab'}/>
}
