import {unstable_cache} from 'next/cache'
import {cache} from 'react'
import {latest,koreanDay,market} from './market'
const current=unstable_cache(latest,['rankcity-current-v4'],{revalidate:86400})
export const response=()=>market(()=>current(koreanDay(Date.now())))
export const snapshot=cache(async()=>{
 const res=await response()
 const json=await res.json()
 return res.ok?{live:json,status:'GenRank 연결됨'}:{live:null,status:json.error}
})
