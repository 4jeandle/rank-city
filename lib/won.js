// One ledger unit is 10,000 fictional won. Never round values used in comparisons.
export function won(value, signed=false){
 const n=Math.abs(value)
 const prefix=value<0?'−':signed&&value>0?'+':''
 if(!n)return '0원'
 if(n<10000)return prefix+n.toLocaleString('ko-KR')+'만 원'
 if(n%100===0)return prefix+(n/10000).toLocaleString('ko-KR',{maximumFractionDigits:2})+'억 원'
 return prefix+Math.floor(n/10000).toLocaleString('ko-KR')+'억 '+(n%10000).toLocaleString('ko-KR')+'만 원'
}
export const wonDelta=value=>won(value,true)
export const krwDigits=value=>(BigInt(value)*10000n).toLocaleString('ko-KR')
export const fullWon=value=>krwDigits(value)+'원'
