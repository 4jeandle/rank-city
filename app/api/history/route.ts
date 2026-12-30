import {unstable_cache} from 'next/cache'
import {market,timeline,koreanDay} from '../../../lib/market'
export const maxDuration=60
export const preferredRegion='icn1'
const current=unstable_cache(timeline,['rankcity-history-v4'],{revalidate:86400})
export async function GET(){return market(()=>current(koreanDay(Date.now())), "history")}
