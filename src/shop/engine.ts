import { frame,positive } from './core'
import { downloadFile } from '../utils/exportHelpers'
export type Sheet={width:number;height:number;draw:(ctx:CanvasRenderingContext2D,index:number)=>Promise<void>|void}
export const fail=(e:unknown)=>e instanceof Error?e.message:String(e)
export function canvas(w:number,h:number){
 const c=document.createElement('canvas')
 if(!Number.isFinite(w*h)||w*h>18000000||Math.max(w,h)>12000||Math.min(w,h)<1)throw Error('Choose a smaller page or lower DPI.')
 c.width=Math.round(w);c.height=Math.round(h)
 const ctx=c.getContext('2d')!;ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
 return c
}
export function fit(ctx:CanvasRenderingContext2D,src:HTMLCanvasElement|ImageBitmap|HTMLImageElement,x:number,y:number,w:number,h:number,fill=false,offsetX=0,offsetY=0){
 const [dx,dy,dw,dh]=frame(src.width,src.height,w,h,fill)
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
 ctx.drawImage(src,x+dx*(1+offsetX),y+dy*(1+offsetY),dw,dh);ctx.restore()
}
export async function render(s:Sheet,index:number,dpi:number){
 const factor=dpi/25.4
 const c=canvas(s.width*factor,s.height*factor)
 const ctx=c.getContext('2d')!;ctx.scale(c.width/s.width,c.height/s.height)
 await s.draw(ctx,index);return c
}
export async function printPages(urls:string[],w:number,h:number){
 const wrap=document.createElement('div'),style=document.createElement('style')
 wrap.id='job-print';wrap.hidden=true
 style.textContent='@page{size:'+w+'mm '+h+'mm;margin:0}@media print{html,body{margin:0!important;padding:0!important;background:white!important}body>:not(#job-print){display:none!important}#job-print{display:block!important}#job-print img{display:block;width:'+w+'mm;height:'+h+'mm;break-after:page}#job-print img:last-child{break-after:auto}}'
 for(const url of urls){const img=new Image();img.src=url;await img.decode();wrap.append(img)}
 const clean=()=>{wrap.remove();style.remove();window.removeEventListener('afterprint',clean)}
 document.head.append(style);document.body.append(wrap);window.addEventListener('afterprint',clean)
 try{window.print()}catch(e){clean();throw e}
}
export async function deliver(pages:number,w:number,h:number,make:(i:number)=>Promise<HTMLCanvasElement>,name:string,printing:boolean,quality=.94,cancel=()=>false){
 positive(pages,100,true)
 const native=window.ShopAndroid
 const direct=printing&&!native
 const pdf=direct?null:new (await import('jspdf')).jsPDF({unit:'mm',format:[w,h],orientation:w>h?'landscape':'portrait',compress:true})
 const images:string[]=[]
 let bytes=0
 for(let i=0;i<pages;i++){
   if(cancel())throw Error('Cancelled')
   const c=await make(i)
   const jpg=c.toDataURL('image/jpeg',quality)
   if(jpg==='data:,')throw Error('Reduce the paper size or resolution.')
   bytes+=jpg.length
   if(bytes>68000000)throw Error('Split this job into smaller page ranges.')
   if(pdf){if(i)pdf.addPage([w,h],w>h?'landscape':'portrait');pdf.addImage(jpg,'JPEG',0,0,w,h)}
   else images.push(jpg)
   c.width=1;await new Promise(resolve=>setTimeout(resolve,0))
 }
 if(cancel())throw Error('Cancelled')
 if(!pdf){await printPages(images,w,h);return 'Check your print dialog.'}
 const blob=pdf.output('blob')
 if(native)await androidSave(blob,name+'.pdf',printing)
 else await downloadFile(blob,name+'.pdf')
 return 'PDF · '+(blob.size/1000).toFixed(1)+' KB'
}
export async function androidSave(b:Blob,name:string,print=false){
 if(b.size>24000000)throw Error('For Android, use a smaller batch under 24 MB.')
 const d=new FileReader()
 await new Promise<void>((ok,no)=>{d.onload=()=>ok();d.onerror=no;d.readAsDataURL(b)})
 window.ShopAndroid?.save(name,String(d.result).split(',')[1],print)
}
export type Point=[number,number]
export const full=():Point[]=>[[0,0],[1,0],[1,1],[0,1]]
export type Page={source:(edge:number)=>Promise<HTMLCanvasElement>;turn:number;quad:Point[];copies:number;kind:'scan'|'pdf';offsetX:number;offsetY:number}
function normal(source:Page['source'],kind:Page['kind']):Page{return {source,kind,turn:0,quad:full(),copies:1,offsetX:0,offsetY:0}}
type PDFHandle={numPages:number;destroy():Promise<void>;getPage(n:number):Promise<{getViewport(o:{scale:number}):{width:number;height:number};render(o:object):{promise:Promise<void>};cleanup():void}>}
export async function importPages(file:File,dispose:Set<()=>void>,password:()=>Promise<string|null>){
 if(file.size>45000000)throw Error('Use a file under 45 MB.')
 if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
   const url='/pdf/pdf.min.mjs'
   const lib=await import(/* @vite-ignore */url)
   lib.GlobalWorkerOptions.workerSrc='/pdf/pdf.worker.min.mjs'
   const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,standardFontDataUrl:location.origin+'/pdf/standard_fonts/',wasmUrl:location.origin+'/pdf/wasm/',enableXfa:false})
   const close=()=>void task.destroy();dispose.add(close)
   task.onPassword=async(set:(s:string|Error)=>void)=>{const pw=await password();set(pw===null?Error('Opening cancelled'):pw)}
   try{
    const doc:PDFHandle=await task.promise
    if(doc.numPages>100)throw Error('Select a PDF of 100 pages or fewer.')
    return Array.from({length:doc.numPages},(_,i)=>normal(async edge=>{
      const page=await doc.getPage(i+1),v=page.getViewport({scale:1}),viewport=page.getViewport({scale:edge/Math.max(v.width,v.height)})
      const c=canvas(viewport.width,viewport.height)
      await page.render({canvas:c,viewport}).promise;page.cleanup();return c
    },'pdf'))
   }catch(e){close();dispose.delete(close);throw e}
 }
 if(!/image\/(jpeg|png|webp)/.test(file.type)&&!(/\.(jpe?g|webp|png)$/i.test(file.name)))throw Error('Choose JPG, PNG, WebP or PDF.')
 const source=async(edge:number)=>{
   const bitmap=await createImageBitmap(file)
   try{const k=Math.min(1,edge/Math.max(bitmap.width,bitmap.height)),c=canvas(bitmap.width*k,bitmap.height*k);c.getContext('2d')!.drawImage(bitmap,0,0,c.width,c.height);return c}finally{bitmap.close()}
 }
 const check=await source(64);check.width=1;return [normal(source,'scan')]
}
export async function original(page:Page,edge:number) {
 const c=await page.source(edge)
 if(!page.turn)return c
 const r=page.turn%2,rot=canvas(r?c.height:c.width,r?c.width:c.height),ctx=rot.getContext('2d')!
 ctx.translate(rot.width/2,rot.height/2);ctx.rotate(page.turn*Math.PI/2);ctx.drawImage(c,-c.width/2,-c.height/2)
 c.width=1;return rot
}
// Map the unit square into four ordered scan corners using a projective transform.
export function rectify(src:HTMLCanvasElement,points:Point[]){
 const w=src.width,h=src.height
 const [a,b,c,d]=points.map(([x,y])=>[x*(w-1),y*(h-1)])
 const dist=(u:number[],v:number[])=>Math.hypot(u[0]-v[0],u[1]-v[1])
 const W=Math.round(Math.max(dist(a,b),dist(d,c)))+1,H=Math.round(Math.max(dist(a,d),dist(b,c)))+1
 if(W<2||H<2)throw Error('Move the corners farther apart.')
 const q=[a,b,c,d]
 for(let i=0;i<4;i++){const u=q[i],v=q[(i+1)%4],z=q[(i+2)%4];if((v[0]-u[0])*(z[1]-v[1])-(v[1]-u[1])*(z[0]-v[0])<=0)throw Error('Adjust the corners in clockwise order.')}
 const x1=b[0]-c[0],x2=d[0]-c[0],x3=a[0]-b[0]+c[0]-d[0],y1=b[1]-c[1],y2=d[1]-c[1],y3=a[1]-b[1]+c[1]-d[1],det=x1*y2-x2*y1
 const g=(x3*y2-x2*y3)/det,k=(x1*y3-x3*y1)/det
 const dest=canvas(W,H),ctx=dest.getContext('2d')!,img=ctx.createImageData(W,H)
 const input=src.getContext('2d')!.getImageData(0,0,w,h).data,output=img.data
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const u=x/(W-1),v=y/(H-1),den=1+g*u+k*v
  // Bilinear resampling keeps diagonal edges and small text smooth.
  const xx=Math.max(0,Math.min(w-1,(a[0]*(1-u-v)+b[0]*(1+g)*u+d[0]*(1+k)*v)/den))
  const yy=Math.max(0,Math.min(h-1,(a[1]*(1-u-v)+b[1]*(1+g)*u+d[1]*(1+k)*v)/den))
  const left=Math.min(w-2,Math.floor(xx)),top=Math.min(h-2,Math.floor(yy))
  const dx=xx-left,dy=yy-top
  for(let channel=0;channel<4;channel++){
    const i=4*(top*w+left)+channel,j=i+4*w
    output[4*(y*W+x)+channel]=(1-dy)*(input[i]*(1-dx)+input[i+4]*dx)+dy*(input[j]*(1-dx)+input[j+4]*dx)
  }
 }
 ctx.putImageData(img,0,0);return dest
}
export async function raster(page:Page,edge:number,mode:string){
 let c=await original(page,edge)
 if(page.quad.some(([x,y],i)=>x!==full()[i][0]||y!==full()[i][1]))c=rectify(c,page.quad)
 if(mode!=='color'){
   const ctx=c.getContext('2d')!,img=ctx.getImageData(0,0,c.width,c.height),data=img.data
   for(let i=0;i<data.length;i+=4){const l=.299*data[i]+.587*data[i+1]+.114*data[i+2];data[i]=data[i+1]=data[i+2]=mode==='bw'?(l>166?255:0):l}
   ctx.putImageData(img,0,0)
 }
 return c
}
export function autoCorners(src:HTMLCanvasElement):Point[]{
 const {width:w,height:h}=src,px=src.getContext('2d')!.getImageData(0,0,w,h).data
 const score=[Infinity,Infinity,Infinity,Infinity],ans=full()
 const bg=[0,w-1,w*(h-1),w*h-1].reduce((v,i)=>v+px[4*i]+px[4*i+1]+px[4*i+2],0)/12
 for(let y=0;y<h;y+=2)for(let x=0;x<w;x+=2){
   const i=(y*w+x)*4,l=(px[i]+px[i+1]+px[i+2])/3
   if(l<Math.max(155,bg+28))continue
   const u=x/w,v=y/h
   ;[u+v,1-u+v,2-u-v,1+u-v].forEach((n,j)=>{if(n<score[j]){score[j]=n;ans[j]=[u,v]}})
 }
 if(score[0]===Infinity)throw Error('Use a darker surface or set corners manually.')
 return ans
}
