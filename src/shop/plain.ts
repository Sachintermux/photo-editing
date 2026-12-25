// Flood fill only connected pixels. Leave isolated highlights on the subject alone.
export function cleanPaper(image:HTMLImageElement,tolerance:number) {
  const canvas=document.createElement('canvas')
  const w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight
  if(w*h>16000000)throw Error('Image too large')
  const ctx=canvas.getContext('2d')!
  ctx.drawImage(image,0,0)
  const frame=ctx.getImageData(0,0,w,h),p=frame.data
  const queue=new Uint32Array(w*h)
  let end=0
  function add(i:number){
    const j=i*4
    if(!p[j+3]||Math.max(Math.abs(p[j]-p[0]),Math.abs(p[j+1]-p[1]),Math.abs(p[j+2]-p[2]))>tolerance)return
    p[j+3]=0
    queue[end++]=i
  }
  add(0)
  for(let index=0;index<end;index++){
    const n=queue[index]
    if(n%w)add(n-1)
    if(n%w!==w-1)add(n+1)
    if(n>=w)add(n-w)
    if(n+w<w*h)add(n+w)
  }
  ctx.putImageData(frame,0,0)
  return canvas
}
