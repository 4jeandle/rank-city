import {snapshot} from '../lib/snapshot'
import {groups,pathFor} from '../lib/opening.js'
export const dynamic='force-dynamic'
export const preferredRegion='icn1'
export default async function sitemap(){
 const {live}=await snapshot()
 const paths=live?groups(live).flatMap(g=>[pathFor('district',g.src.key),pathFor('mission',g.src.key),...g.rows.map(r=>pathFor('brand',r.id))]):[]
 return ['/','/?mode=lab',...paths].map(path=>({url:'https://rank-city.vercel.app'+path}))
}
