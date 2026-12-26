import {useEffect,useRef,useState} from 'react'
import {calculateGrid} from '../utils/gridCalculator'
import {renderLayoutSheetCanvas} from '../utils/exportHelpers'
import {canvas,deliver,fail,fit,importPages} from './engine'
import {password} from './password'
import Camera from './Camera'
import Perspective from './Perspective'
import './studio.css'

type Artwork = HTMLCanvasElement | ImageBitmap
type Slot = 'logo' | 'front' | 'back'
const themes = [
  ['Botanical','#18483b'],
  ['Gallery','#9b4731'],
  ['Blueprint','#174a82'],
  ['Classic','#3c325a'],
] as const
import {paginate,positive,read} from './core'
import {bars} from './barcode'
import QR from './qr'

const designs=[
 ['Visiting card',90,50,'Nirmal Electronics','Chargers & accessories','Dalsinghsarai, Bihar'],
 ['Product label',60,35,'NIRMAL','12V • DC adapter','Made in India'],
 ['School ID',54,86,'SCHOOL NAME','Student name','Class  •  Roll no.'],
 ['Certificate',277,190,'Certificate of Achievement','Recipient name','For outstanding performance'],
 ['Invitation',127,178,'You are invited','Celebration','Venue • Date • Time'],
 ['Poster',190,277,'Grand opening','Special offers','Address • Contact'],
 ['Letterhead',190,277,'Business name','Address • Contact',''],
 ['Sticker',45,30,'Thank you','For shopping with us','']
] as const
export default function Studio({hi}:{hi:boolean}){
 const L=(a:string,b:string)=>hi?b:a
 const [remember,setRemember]=useState(false)
 const [type,setType]=useState(0),[text,setText]=useState<string[]>(designs[0].slice(3) as string[])
 const [color,setColor]=useState('#18483b'),[w,width]=useState(90),[h,height]=useState(50),[copies,setCopies]=useState(10)
 const saved=read('paperDefaults',{gap:3,margin:5,bleed:0})
 const [gap,setGap]=useState<number>(saved.gap),[margin,setMargin]=useState<number>(saved.margin),[bleed,setBleed]=useState<number>(saved.bleed)
 const [approved,approve]=useState(false)
 const [barcode,setBarcode]=useState('')
 const [qr,setQr]=useState(''),[logo,setLogo]=useState<Artwork>(),[art,setArt]=useState<Artwork>(),[back,setBack]=useState<Artwork>()
 const [marks,setMarks]=useState(true),[busy,setBusy]=useState(false),[msg,report]=useState(''),[page,setPage]=useState(0),[valid,ok]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null)
 const [theme,setTheme] = useState(0)
 const [arrange,setArrange] = useState('duplex')
 const [paper,setPaper] = useState('auto')
 const [camera,setCamera] = useState<Slot>()
 const [crop,setCrop] = useState<Slot>()
 const pictures={front:art,back,logo}
 const setters={front:setArt,back:setBack,logo:setLogo}
 const [detail,setDetail]=useState<'front'|'back'|null>(null)
 const paired = !!back && arrange!=='duplex'
 const sideBySide = paired && arrange==='horizontal'
 const cw=w+2*bleed, ch=h+2*bleed
 const groupW = sideBySide ? 2*cw+gap : cw
 const groupH = paired&&!sideBySide ? 2*ch+gap : ch
 const wide=paper==='auto'?groupW>210-2*margin:paper==='landscape'
 const W=wide?297:210,H=wide?210:297
 const grid=calculateGrid({pageWidthMm:W,pageHeightMm:H,photoWidthMm:groupW,photoHeightMm:groupH,spacingHorizontalMm:gap,spacingVerticalMm:gap,marginLeftMm:margin,marginRightMm:margin,marginTopMm:margin,marginBottomMm:margin,desiredCount:Math.min(250,copies)})
 const sheets=grid.maxCapacity?Math.ceil(copies/grid.maxCapacity):0
 const duplex=!!back&&!paired
 const total=sheets*(duplex?2:1)
 function card(dpi:number,reverse:boolean){
  if(w<20||h<20||bleed<0||gap<0||margin<0||!grid.maxCapacity||grid.maxCapacity>250)throw Error('Check the dimensions or margins.')
  positive(copies,250,true)
  const k=dpi/25.4,c=canvas((w+bleed*2)*k,(h+bleed*2)*k),ctx=c.getContext('2d')!
  ctx.scale(k,k)
  const uploaded=reverse?back:art
  if(uploaded){fit(ctx,uploaded,0,0,w+2*bleed,h+2*bleed);return c}
  const portrait=h>w,unit=Math.min(h,w*.64),pad=unit*.09
  const style=type===0?theme:3
  const bg=style===0?'#f4faf5':style===1?'#fff8ee':'#ffffff'
  ctx.fillStyle=bg
  ctx.fillRect(0,0,cw,ch)
  ctx.translate(bleed,bleed)
  ctx.fillStyle=ctx.strokeStyle=color
  ctx.lineWidth=unit*.012
  if(style===0){
    // Two offset bands. Extend both to the bleed edge.
    ctx.fillRect(-bleed,-bleed,cw,bleed+unit*.052)
    ctx.fillRect(-bleed,h-unit*.052,cw,bleed+unit*.052)
    ctx.save()
    ctx.globalAlpha=.06
    for(const [x,y] of [[0,h],[w,0]]){
      ctx.beginPath();ctx.arc(x,y,unit*.44,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
  }else if(style===1){
    ctx.fillRect(-bleed,-bleed,bleed+pad*.6,ch)
    ctx.fillRect(w-pad*.6,-bleed,bleed+pad*.6,ch)
    ctx.fillRect(w*.37,pad*.6,w*.26,.35)
    ctx.fillRect(w*.37,h-pad*.6,w*.26,.35)
  }else if(style===2){
    for(const [x,y] of [[0,0],[w,h]]){
      ctx.save()
      ctx.translate(x,y)
      if(x)ctx.rotate(Math.PI)
      ctx.beginPath();ctx.moveTo(-bleed,-bleed);ctx.lineTo(unit*.55,-bleed)
      ctx.lineTo(unit*.36,pad*.73);ctx.lineTo(-bleed,pad*.73);ctx.fill()
      ctx.fillRect(-bleed,0,pad*.65,h*.5)
      ctx.restore()
    }
  }else ctx.strokeRect(pad*.5,pad*.5,w-pad,h-pad)
  if(type===6){ctx.fillStyle=color;ctx.fillRect(0,0,w,4)}
  const icon=unit*.38,dx=logo&&!portrait?icon+pad:0,dq=qr&&!portrait?icon+pad:0
  if(logo)fit(ctx,logo,portrait?(w-icon)/2:pad,portrait?pad:(h-icon)/2,icon,icon)
  if(qr){
    const code=new QR(0,0);code.addData(Array.from(new TextEncoder().encode(qr),b=>String.fromCharCode(b)).join(''));code.make()
    const n=code.getModuleCount(),s=icon/(n+8)
    if(s<.23)throw Error('QR too dense. Shorten the link or enlarge the card.')
    ctx.fillStyle='white'
    ctx.fillRect(portrait?(w-icon)/2:w-icon-pad,portrait?h-icon-pad:(h-icon)/2,icon,icon)
    ctx.fillStyle='#121212'
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))ctx.fillRect((portrait?(w-icon)/2:w-icon-pad)+(x+4)*s,(portrait?h-icon-pad:(h-icon)/2)+(y+4)*s,s+.015,s+.015)
  }
  if(barcode){
    if(qr||logo||type===6)throw Error('Use a separate label for a barcode.')
    const widths=bars(barcode),step=(w-2*pad)/(20+widths.reduce((sum,v)=>sum+v,0))
    if(step<.25)throw Error('Use a shorter barcode or wider label.')
    ctx.fillStyle='white'
    ctx.fillRect(pad,h*.55,w-2*pad,h*.22)
    ctx.fillStyle='#000'
    let left=pad+10*step
    widths.forEach((v,i)=>{if(i%2===0)ctx.fillRect(left,h*.55,v*step,h*.22);left+=v*step})
    ctx.font='2.5px monospace';ctx.textAlign='center';ctx.fillText(barcode,w/2,h*.78+3)
  }
  const lines=text.flatMap((val,i)=>val.split('\n').filter(Boolean).map(line=>({line,i})))
  const start=portrait&&logo?icon+pad:0,end=barcode?h*.55:type===6?h*.34:h-(portrait&&qr?icon+pad:0)
  const pitch=Math.min(unit*.169,(end-start-pad*2)/Math.max(1,lines.length))
  const area=w-dx-dq-2*pad
  if(pitch<2||area<6)throw Error('Too much content for this layout.')
  ctx.textAlign='center';ctx.textBaseline='middle'
  lines.forEach(({line,i},j)=>{
    let font=Math.min(pitch*.77,unit*(i===0?.122:.076))
    const fontStyle=()=>{ctx.font=(i===0?'bold ':'')+font+(style===1&&i===0?'px Georgia,serif':'px sans-serif')}
    fontStyle()
    while(ctx.measureText(line).width>area&&font>=1.7){font*=.94;fontStyle()}
    if(font<1.7)throw Error('Shorten line '+(j+1)+' or use a larger design.')
    ctx.fillStyle=i===0?color:'#252436';if(style===2)ctx.textAlign='left'
    ctx.fillText(line,pad+dx+(style===2?0:area/2),(start+end)/2+(j-(lines.length-1)/2)*pitch)
  })
  return c
 }
 async function sheet(i:number,dpi:150|300){
   const reverse=duplex&&i%2===1
   const item=card(dpi,reverse)
   const n=paginate(copies,grid.maxCapacity)[Math.floor(i/(duplex?2:1))]
   const fronts=grid.cells.slice(0,n).map(o=>({...o,widthMm:cw,heightMm:ch,xMm:reverse?W-o.xMm-cw:o.xMm}))
   const backs=paired?fronts.map(o=>({...o,xMm:o.xMm+(sideBySide?cw+gap:0),yMm:o.yMm+(sideBySide?0:ch+gap)})):[]
   const cells=[...fronts,...backs]
   const result=await renderLayoutSheetCanvas(item,W,H,dpi,cells,marks&&!bleed)
   if(paired){
     const ctx=result.getContext('2d')!,rear=card(dpi,true)
     const px=(v:number)=>Math.round(v*dpi/25.4)
     for(const o of backs)ctx.drawImage(rear,px(o.xMm),px(o.yMm),px(cw),px(ch))
   }
   if(bleed&&marks){const ctx=result.getContext('2d')!;ctx.scale(dpi/25.4,dpi/25.4);ctx.strokeStyle='#888';ctx.lineWidth=.08
    for(const o of cells)ctx.strokeRect(o.xMm+bleed,o.yMm+bleed,w,h)}
   return result
 }
 useEffect(()=>{
   let live=true
   approve(false);ok(false);report('')
   if(page>=total&&page){setPage(0);return}
   const timer=setTimeout(()=>{
     async function preview(){
       if(detail)return card(150,detail==='back'&&!!back)
       return sheet(page,150)
     }
     preview().then(c=>{
    if(!live||!ref.current)return
    const dst=ref.current;dst.width=c.width;dst.height=c.height;dst.getContext('2d')!.drawImage(c,0,0);ok(true)
   }).catch(e=>{if(live)report(fail(e))})},125)
   return()=>{live=false;clearTimeout(timer)}
 },[page,w,h,gap,copies,margin,bleed,logo,back,art,text,color,qr,marks,type,barcode,arrange,paper,theme,detail])
 async function save(print:boolean){
   setBusy(true)
   try{
    if(remember)localStorage.setItem('paperDefaults',JSON.stringify({gap,margin,bleed}))
    report(await deliver(total,W,H,i=>sheet(i,300),'design',print))}catch(e){report(fail(e))}finally{setBusy(false)}
 }
 async function loadArtwork(slot:Slot,file:File){
   const dispose=new Set<()=>void>()
   setBusy(true)
   approve(false)
   report('')
   try{
     const pages=await importPages(file,dispose,()=>password('PDF password'))
     const limit=slot==='front'?2:1
     if(pages.length>limit)throw Error('Choose up to '+limit+' PDF page(s).')
     const edge=slot==='logo'?1400:3200
     const images:Artwork[]=[]
     for(const p of pages){
       images.push(slot==='logo'&&p.kind==='scan'?await createImageBitmap(file):await p.source(edge))
     }
     setDetail(null)
     setters[slot](images[0])
     if(images[1])setBack(images[1])
     setPage(0)
   }catch(e){report(fail(e))}
   finally{dispose.forEach(close=>close());setBusy(false)}
 }
 function uploader(label:string,slot:Slot){
   const value=pictures[slot]
   return <div className="art-upload">
     <label>{label}
       <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={e=>{
         const f=e.target.files?.[0]
         e.target.value=''
         if(f)void loadArtwork(slot,f)
       }}/>
     </label>
     <div className="actions">
       <button type="button" onClick={()=>setCamera(slot)}>{L('Camera','कैमरा')}</button>
       {value&&<>
         <button type="button" onClick={()=>setCrop(slot)}>{L('Perspective crop','परस्पेक्टिव क्रॉप')}</button>
         <button type="button" onClick={()=>{setDetail(null);setters[slot](undefined)}}>Remove {label}</button>
       </>}
     </div>
   </div>
 }
 return <main className="deskwrap">
 {camera&&<Camera close={()=>setCamera(undefined)} take={file=>void loadArtwork(camera,file)}/>}
 {crop&&pictures[crop]&&<Perspective image={pictures[crop]!} onClose={()=>setCrop(undefined)} onApply={c=>{setters[crop](c);setCrop(undefined)}}/>}
 <div className="board"><div className="barline">A4 · {sheets} {L(sheets===1?'sheet':'sheets','शीट')} · {grid.maxCapacity} / {L('sheet','शीट')}<small>{w} × {h} mm</small></div>
 <div className="actions p-2">
   <button className="button secondary" aria-pressed={!detail} onClick={()=>setDetail(null)}>{L('Sheet view','पूरी शीट')}</button>
   <button className="button secondary" aria-pressed={detail==='front'} onClick={()=>setDetail('front')}>{L('Zoom front','सामने बड़ा देखें')}</button>
   {back&&<button className="button secondary" aria-pressed={detail==='back'} onClick={()=>setDetail('back')}>{L('Zoom back','पीछे बड़ा देखें')}</button>}
 </div>
 <div className="deskpaper"><canvas ref={ref} style={{width:detail?'100%':undefined,objectFit:'contain',visibility:valid?'visible':'hidden'}}/></div>
 {detail?<small className="block p-2 text-center">{L('Detail view · PDF and print use the full sheet','PDF और प्रिंट में पूरी शीट मिलेगी')}</small>:<div className="barline"><button disabled={!page} onClick={()=>setPage(page-1)}>‹ Prev</button>{page+1} / {total} {duplex?(page%2?'Back':'Front'):paired?'Front + back':''}<button disabled={page+1>=total} onClick={()=>setPage(page+1)}>Next ›</button></div>}
 {msg&&<p className="note" role="status">{msg}</p>}
 <label className="check p-3"><input type="checkbox" checked={approved} disabled={!valid} onChange={e=>approve(e.target.checked)}/>{L('I checked the proof','मैंने प्रूफ जाँच लिया है')}</label>
 <div className="actions p-3"><button className="button primary" disabled={busy||!valid||!approved} onClick={()=>save(false)}>Save PDF</button><button className="button secondary" disabled={busy||!valid||!approved} onClick={()=>save(true)}>{L('Print','प्रिंट')}</button></div></div>
 <fieldset className="settings" disabled={busy}><label>{L('Design','डिज़ाइन')}<select value={type} onChange={e=>{const i=+e.target.value,d=designs[i];setDetail(null);setType(i);width(d[1]);height(d[2]);setText(d.slice(3) as string[]);setCopies(i>=3&&i<=6?1:10);setPage(0);setLogo(undefined);setBack(undefined);setArt(undefined);setBarcode('');setQr('');setPaper('auto');setArrange('duplex')}}>{designs.map(([label],i)=><option key={label} value={i}>{label}</option>)}</select></label>
 <div className="studio-uploads">
   <h2>{L('Upload a ready design','अपना डिज़ाइन अपलोड करें')}</h2>
   <small>JPG, PNG, WebP or PDF · A two-page PDF loads both sides.</small>
   {uploader('Use finished artwork','front')}
   {uploader('Back artwork','back')}
 </div>
 {back&&<label>{L('Arrange both sides','दोनों साइड की दिशा')}
   <select value={arrange} onChange={e=>{setArrange(e.target.value);setPage(0)}}>
     <option value="duplex">Duplex · Separate sheets</option>
     <option value="horizontal">Horizontal · Side by side</option>
     <option value="vertical">Vertical · One above the other</option>
   </select>
 </label>}
 {!type&&!art&&<div>
   <h2>{L('Card style','कार्ड डिज़ाइन')}</h2>
   <div className="studio-themes">
   {themes.map(([title,tint],id)=><button key={title} aria-pressed={theme===id} onClick={()=>{setTheme(id);setColor(tint)}}>
     <span style={{color:tint}}>Aa</span>{title}
   </button>)}
   </div>
 </div>}
 <label>A4 orientation<select value={paper} onChange={e=>setPaper(e.target.value)}>
   <option value="auto">Auto</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option>
 </select></label>
 <div className="actions">
   <button className="button secondary" aria-pressed={w>=h} onClick={()=>{width(Math.max(w,h));height(Math.min(w,h))}}>Horizontal card</button>
   <button className="button secondary" aria-pressed={h>w} onClick={()=>{width(Math.min(w,h));height(Math.max(w,h))}}>Vertical card</button>
 </div>
 <div className="columns">{([['Width (mm)',w,width],['Height (mm)',h,height],['Copies',copies,setCopies],['Gap (mm)',gap,setGap],['Margin (mm)',margin,setMargin],['Bleed (mm)',bleed,setBleed]] as const).map(([key,v,set])=><label key={key}>{key}<input type="number" value={v} min="0" step={key==="Copies"?1:"any"} onChange={e=>set(+e.target.value)}/></label>)}</div>
 <label className="check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Remember gap, margin & bleed on export</label>
 <label className="check"><input type="checkbox" checked={marks} onChange={()=>setMarks(!marks)}/>Cut marks</label>
 {!art&&<>{text.map((s,i)=><label key={i}>{['Title','Subtitle','Details'][i]}<textarea rows={i===2?3:1} value={s} onChange={e=>setText(text.map((t,k)=>i===k?e.target.value:t))}/></label>)}
 <label>Accent<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <label>Code 39 barcode<input value={barcode} maxLength={32} onChange={e=>setBarcode(e.target.value.toUpperCase())}/></label>
 <label>QR link or text<input value={qr} maxLength={170} onChange={e=>setQr(e.target.value)}/></label>{uploader('Logo / portrait','logo')}</>}

 <p className="muted">Use full-bleed artwork with the same proportions. Duplex back positions mirror left to right. Check flip direction and alignment on one proof first.</p></fieldset></main>
}
