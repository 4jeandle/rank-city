import {createClient} from '@supabase/supabase-js'
const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const db=url&&key?createClient(url,key):null
export const cloud=db?async(op:string,payload?:any,value?:string)=>{
 if(op==='user')return (await db.auth.getSession()).data.session?.user
 if(op==='login'||op==='leave'){
 const {error}=op==='login'?await db.auth.signInWithOtp({email:value,options:{emailRedirectTo:location.origin}}):await db.auth.signOut()
 if(error)throw error
 return
 }
 if(op==='read'){
 const {data,error}=await db.from('shared_cities').select('payload').eq('id',value).single()
 if(error)throw error
 return data.payload
 }
 const user=(await db.auth.getUser()).data.user
 if(!user)throw Error('로그인이 필요합니다')
 if(op==='load'){
 const {data,error}=await db.from('cities').select('payload').eq('owner',user.id).single()
 if(error)throw Error('저장한 도시가 없습니다')
 return data.payload
 }
 if(op==='publish'){
 const {data,error}=await db.from('shared_cities').insert({owner:user.id,payload}).select('id').single()
 if(error)throw error
 return data.id
 }
 const {error}=await db.from('cities').upsert({owner:user.id,payload},{onConflict:'owner'})
 if(error)throw error
}:null
