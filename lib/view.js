export function fit(w,h){
 return Math.min((w>800?w-180:w-12)/15.65,(h>600?h-202:h-95)/9.85)
}
export function raster(canvas,items,cam){
 const {clientWidth:w,clientHeight:h}=canvas,ratio=Math.min(1.6,window.devicePixelRatio||1)
 const W=canvas.width=Math.round(w*ratio),H=canvas.height=Math.round(h*ratio),ctx=canvas.getContext('2d')
 const buffer=ctx.createImageData(W,H),pix=new Uint32Array(buffer.data.buffer),depth=new Float32Array(W*H).fill(-999),ids=new Int16Array(W*H).fill(-1)
 const a=cam.a,cs=Math.cos(a),sn=Math.sin(a),scale=(cam.preview?Math.min(w/15.8,h/9.8):fit(w,h))*cam.zoom*ratio
 function project(x,y,z){const t=x*sn+z*cs;return [W/2+cam.x*ratio+(x*cs-z*sn)*scale,H*.518+cam.y*ratio+(.59*t-.8074*y)*scale,t*.8074+y*.59]}
 function poly(points,color,light,id){
 const num=parseInt(color.slice(1),16)
 const col=0xff000000|(Math.min(255,(num&255)*light+7)<<16)|(Math.min(255,((num>>8)&255)*light+3)<<8)|Math.min(255,(num>>16)*light)
 let min=H,max=0
 for(const p of points){min=Math.min(min,p[1]);max=Math.max(max,p[1])}
 for(let y=Math.max(0,Math.ceil(min));y<Math.min(H,max);y++){
 let l=W+10000,r=-10000,zl=0,zr=0
 for(let j=0;j<points.length;j++){
 const p=points[j],q=points[(j+1)%points.length]
 if((p[1]<=y)===(q[1]<=y))continue
 const t=(y-p[1])/(q[1]-p[1]),x=p[0]+t*(q[0]-p[0]),z=p[2]+t*(q[2]-p[2])
 if(x<l){l=x;zl=z}if(x>r){r=x;zr=z}
 }
 const dz=(zr-zl)/(r-l||1)
 for(let x=Math.max(0,Math.ceil(l));x<Math.min(W,r);x++){
 const k=y*W+x,z=zl+(x-l)*dz
 if(depth[k]<z){depth[k]=z;pix[k]=col;ids[k]=id}
 }
 }
 }
 for(const {x,y,z,w,h,d,c,id,k} of items){
 const point=(u,v,t)=>project(x+u*w*.5,y+v*h*.5,z+t*d*.5)
 if(k){
 const ring=(i,v,r)=>point(r*Math.cos(i*Math.PI/4),v,r*Math.sin(i*Math.PI/4))
 for(let j=0;j<8;j++){
 const f=.83+.16*Math.sin(j*.785)
 if(k===1){
 poly([ring(j,-.52,.81),ring(j+1,-.52,.81),ring(j+1,.31,1),ring(j,.31,1)],c,f,id)
 poly([ring(j,.31,1),ring(j+1,.31,1),point(0,1,0)],c,f+.16,id)
 poly([ring(j,-.52,.81),ring(j+1,-.52,.81),point(0,-1,0)],c,.65,id)
 }else poly([ring(j,-1,1),ring(j+1,-1,1),ring(j+1,1,1),ring(j,1,1)],c,f,id)
 }
 if(k===2)poly(Array.from({length:8},(_,j)=>ring(j,1,1)),c,1,id)
 }else{
 const u=Math.sign(sn),v=Math.sign(cs)
 poly([point(-1,1,-1),point(1,1,-1),point(1,1,1),point(-1,1,1)],c,1.04,id)
 poly([point(u,-1,-1),point(u,1,-1),point(u,1,1),point(u,-1,1)],c,.76,id)
 poly([point(-1,-1,v),point(1,-1,v),point(1,1,v),point(-1,1,v)],c,.93,id)
 }
 }
 for(let i=W*4;i<pix.length;i++)if(depth[i]>-99&&depth[i-4*W]>depth[i]+.15){
 const j=i*4;buffer.data[j]*=.86;buffer.data[j+1]*=.9;buffer.data[j+2]*=.94
 }
 ctx.putImageData(buffer,0,0)
 return (x,y)=>ids[Math.floor(y*ratio)*W+Math.floor(x*ratio)]??-1
}
