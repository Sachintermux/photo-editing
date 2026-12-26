import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {autoCorners,canvas,fail,full,Point,rectify} from './engine'

interface Props {
  image: CanvasImageSource
  onApply: (c: HTMLCanvasElement)=>void
  onClose: ()=>void
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v))
export default function Perspective({image,onApply,onClose}:Props){
  const preview=useRef<HTMLCanvasElement>(null)
  const [points,change]=useState(full)
  const [error,report]=useState('')
  const surface=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const drag=useRef(-1)
  const hi=document.documentElement.lang==='hi'
  function dimensions(){
    if(image instanceof HTMLImageElement)return [image.naturalWidth,image.naturalHeight]
    if(image instanceof HTMLCanvasElement||image instanceof ImageBitmap)return [image.width,image.height]
    throw Error('Unsupported image')
  }
  useEffect(()=>{
    const el=dialog.current!
    el.showModal()
    const [w,h]=dimensions(),k=Math.min(1,1500/Math.max(w,h))
    const c=preview.current!
    c.width=Math.round(w*k);c.height=Math.round(h*k)
    c.getContext('2d')!.drawImage(image,0,0,c.width,c.height)
    return ()=>el.close()
  },[image])
  function move(index:number,x:number,y:number){
    report('')
    change(prev=>prev.map((p,i):Point=>i===index?[clamp(x),clamp(y)]:p))
  }
  function apply(){
    try{
      const [w,h]=dimensions()
      const k=Math.min(1,Math.sqrt(16000000/(w*h)),8000/Math.max(w,h))
      const src=canvas(w*k,h*k)
      const ctx=src.getContext('2d')!
      ctx.clearRect(0,0,src.width,src.height)
      ctx.drawImage(image,0,0,src.width,src.height)
      onApply(rectify(src,points))
    }catch(e){report(fail(e))}
  }
  return createPortal(<dialog className="perspective" ref={dialog} onCancel={onClose} aria-label="Perspective crop">
    <h2>{hi?'चार कोनों से क्रॉप करें':'Perspective crop'}</h2>
    <p>{hi?'चारों बिंदु किनारों पर खींचें।':'Drag the four handles to the corners. Use arrow keys for fine adjustments.'}</p>
    <div className="quad" ref={surface} onLostPointerCapture={()=>drag.current=-1}
      onPointerMove={e=>{
        if(drag.current<0)return
        const r=e.currentTarget.getBoundingClientRect()
        move(drag.current,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
      }}>
      <canvas ref={preview}/>
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>
        <polygon points={points.map(p=>p.join(',')).join(' ')} fill="#6d42e52b" stroke="#aa83ff" strokeWidth="2" vectorEffect="non-scaling-stroke"/>
      </svg>
      {points.map(([x,y],i)=><button key={i} type="button" aria-label={'Corner '+(i+1)}
        style={{left:x*100+'%',top:y*100+'%'}}
        onPointerDown={e=>{drag.current=i;e.currentTarget.setPointerCapture(e.pointerId)}}
        onKeyDown={e=>{
          if(!e.key.startsWith('Arrow'))return
          e.preventDefault()
          const step=e.shiftKey?.02:.002
          move(i,x+(e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0),
            y+(e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0))
        }}/>)}
    </div>
    {error&&<p role="alert">{error}</p>}
    <div className="actions">
      <button type="button" className="button secondary" onClick={onClose}>Cancel</button>
      <button type="button" onClick={()=>{change(full());report('')}}>Reset</button>
      <button type="button" onClick={()=>{try{change(autoCorners(preview.current!));report('')}catch(e){report(fail(e))}}}>Auto</button>
      <button type="button" className="button primary" onClick={apply}>Apply crop</button>
    </div>
  </dialog>,document.body)
}
