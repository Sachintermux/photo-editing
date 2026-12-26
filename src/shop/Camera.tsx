import {useEffect,useRef,useState} from 'react'

export default function Camera({close,take}:{close:()=>void;take:(file:File)=>void}) {
  const ref=useRef<HTMLVideoElement>(null), [error,report]=useState(''), [ready,setReady]=useState(false)
  const activeRequest=useRef(0)
  const [saving,setSaving]=useState(false)
  const [rear,setRear]=useState(true)
  useEffect(()=>{
    setReady(false);report('')
    let active=true,stream:MediaStream|undefined
    async function open(){
      try{
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:rear?'environment':'user'},width:{ideal:2560},height:{ideal:1920}},audio:false})
        if(active&&ref.current)ref.current.srcObject=stream
        else stream.getTracks().forEach(t=>t.stop())
      }catch{if(active)report('Camera unavailable. Check permissions or choose a file.')}
    }
    void open()
    return()=>{active=false;activeRequest.current++;stream?.getTracks().forEach(t=>t.stop())}
  },[rear])
  function capture(){
    const v=ref.current!
    if(saving||!ready||!v.videoWidth)return
    const id=++activeRequest.current
    setSaving(true)
    const c=document.createElement('canvas')
    c.width=v.videoWidth;c.height=v.videoHeight
    c.getContext('2d')!.drawImage(v,0,0)
    c.toBlob(blob=>{if(activeRequest.current!==id)return;setSaving(false);if(blob){close();take(new File([blob],'scan.jpg',{type:'image/jpeg'}))}else report('Try again.')},'image/jpeg',.96)
  }
  return <div className="cover" role="dialog" aria-label="Camera">
    {error?<p role="alert">{error}</p>:<video ref={ref} autoPlay muted playsInline onPlaying={()=>setReady(true)} style={{maxHeight:'72vh',maxWidth:'96vw'}}/>}
    <div className="actions"><button onClick={close} className="button secondary">Cancel</button>
    <button disabled={saving} onClick={()=>setRear(!rear)}>Switch camera</button>
    <button className="button primary" disabled={!ready||saving} onClick={capture}>Capture</button></div>
  </div>
}
