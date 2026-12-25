import {useEffect,useRef,useState} from 'react'
import {calculateGrid} from '../utils/gridCalculator'
import {renderLayoutSheetCanvas} from '../utils/exportHelpers'
import {canvas,deliver,fail,fit} from './engine'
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
 const [qr,setQr]=useState(''),[logo,setLogo]=useState<ImageBitmap>(),[art,setArt]=useState<ImageBitmap>(),[back,setBack]=useState<ImageBitmap>()
 const [marks,setMarks]=useState(true),[busy,setBusy]=useState(false),[msg,report]=useState(''),[page,setPage]=useState(0),[valid,ok]=useState(false)
 const ref=useRef<HTMLCanvasElement>(null)
 const wide=w+2*bleed>210-2*margin
 const W=wide?297:210,H=wide?210:297
 const grid=calculateGrid({pageWidthMm:W,pageHeightMm:H,photoWidthMm:w+2*bleed,photoHeightMm:h+2*bleed,spacingHorizontalMm:gap,spacingVerticalMm:gap,marginLeftMm:margin,marginRightMm:margin,marginTopMm:margin,marginBottomMm:margin,desiredCount:Math.min(250,copies)})
 const sheets=grid.maxCapacity?Math.ceil(copies/grid.maxCapacity):0
 const total=sheets*(back?2:1)
 function card(dpi:number,reverse:boolean){
  if(w<20||h<20||bleed<0||gap<0||margin<0||!grid.maxCapacity||grid.maxCapacity>250)throw Error('Check the dimensions or margins.')
  positive(copies,250,true)
  const k=dpi/25.4,c=canvas((w+bleed*2)*k,(h+bleed*2)*k),ctx=c.getContext('2d')!
  ctx.scale(k,k)
  const uploaded=reverse?back:art
  if(uploaded){fit(ctx,uploaded,0,0,w+2*bleed,h+2*bleed);return c}
  const portrait=h>w,unit=Math.min(h,w*.64),pad=unit*.09
  ctx.fillStyle=color;ctx.fillRect(0,0,w+2*bleed,h+2*bleed);ctx.translate(bleed,bleed)
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle=color;ctx.lineWidth=unit*.012;ctx.strokeRect(pad*.5,pad*.5,w-pad,h-pad)
  if(type===6){ctx.fillStyle=color;ctx.fillRect(0,0,w,4)}
  const icon=unit*.38,dx=logo&&!portrait?icon+pad:0,dq=qr&&!portrait?icon+pad:0
  if(logo)fit(ctx,logo,portrait?(w-icon)/2:pad,portrait?pad:(h-icon)/2,icon,icon)
  if(qr){
    const code=new QR(0,0);code.addData(Array.from(new TextEncoder().encode(qr),b=>String.fromCharCode(b)).join(''));code.make()
    const n=code.getModuleCount(),s=icon/(n+8)
    if(s<.23)throw Error('QR too dense. Shorten the link or enlarge the card.')
    ctx.fillStyle='#121212'
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(code.isDark(y,x))ctx.fillRect((portrait?(w-icon)/2:w-icon-pad)+(x+4)*s,(portrait?h-icon-pad:(h-icon)/2)+(y+4)*s,s+.015,s+.015)
  }
  if(barcode){
    if(qr||logo||type===6)throw Error('Use a separate label for a barcode.')
    const widths=bars(barcode),step=(w-2*pad)/(20+widths.reduce((sum,v)=>sum+v,0))
    if(step<.25)throw Error('Use a shorter barcode or wider label.')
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
    const style=()=>{ctx.font=(i===0?'bold ':'')+font+'px sans-serif'}
    style()
    while(ctx.measureText(line).width>area&&font>=1.7){font*=.94;style()}
    if(font<1.7)throw Error('Shorten line '+(j+1)+' or use a larger design.')
    ctx.fillStyle=i===0?color:'#252436';ctx.fillText(line,pad+dx+area/2,(start+end)/2+(j-(lines.length-1)/2)*pitch)
  })
  return c
 }
 async function sheet(i:number,dpi:150|300){
   const reverse=!!back&&i%2===1
   const n=paginate(copies,grid.maxCapacity)[Math.floor(i/(back?2:1))]
   const item=card(dpi,reverse)
   const cells=grid.cells.slice(0,n).map(o=>reverse?{...o,xMm:W-o.xMm-o.widthMm}:o)
   const result=await renderLayoutSheetCanvas(item,W,H,dpi,cells,marks&&!bleed)
   if(bleed&&marks){const ctx=result.getContext('2d')!;ctx.scale(dpi/25.4,dpi/25.4);ctx.strokeStyle='#888';ctx.lineWidth=.08
    for(const o of cells)ctx.strokeRect(o.xMm+bleed,o.yMm+bleed,w,h)}
   return result
 }
 useEffect(()=>{
   let live=true
   approve(false);ok(false);report('')
   if(page>=total&&page){setPage(0);return}
   const timer=setTimeout(()=>{sheet(page,150).then(c=>{
    if(!live||!ref.current)return
    const dst=ref.current;dst.width=c.width;dst.height=c.height;dst.getContext('2d')!.drawImage(c,0,0);ok(true)
   }).catch(e=>{if(live)report(fail(e))})},125)
   return()=>{live=false;clearTimeout(timer)}
 },[page,w,h,gap,copies,margin,bleed,logo,back,art,text,color,qr,marks,type,barcode])
 async function save(print:boolean){
   setBusy(true)
   try{
    if(remember)localStorage.setItem('paperDefaults',JSON.stringify({gap,margin,bleed}))
    report(await deliver(total,W,H,i=>sheet(i,300),'design',print))}catch(e){report(fail(e))}finally{setBusy(false)}
 }
 function uploader(label:string,value:ImageBitmap|undefined,set:(v?:ImageBitmap)=>void){
   return <label>{label}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(f)try{set(await createImageBitmap(f))}catch{report('Invalid picture')}}}/>{value&&<button type="button" onClick={e=>{e.preventDefault();set(undefined)}}>Remove {label}</button>}</label>
 }
 return <main className="deskwrap"><div className="board"><div className="barline">A4 · {sheets} {L('sheets','शीट')} · {grid.maxCapacity} / {L('sheet','शीट')}<small>{w} × {h} mm</small></div>
 <div className="deskpaper"><canvas ref={ref} style={{visibility:valid?'visible':'hidden'}}/></div>
 <div className="barline"><button disabled={!page} onClick={()=>setPage(page-1)}>‹ Prev</button>{page+1} / {total} {back?(page%2?'Back':'Front'):''}<button disabled={page+1>=total} onClick={()=>setPage(page+1)}>Next ›</button></div>
 {msg&&<p className="note" role="status">{msg}</p>}
 <label className="check p-3"><input type="checkbox" checked={approved} disabled={!valid} onChange={e=>approve(e.target.checked)}/>{L('I checked the proof','मैंने प्रूफ जाँच लिया है')}</label>
 <div className="actions p-3"><button className="button primary" disabled={busy||!valid||!approved} onClick={()=>save(false)}>Save PDF</button><button className="button secondary" disabled={busy||!valid||!approved} onClick={()=>save(true)}>{L('Print','प्रिंट')}</button></div></div>
 <fieldset className="settings" disabled={busy}><label>{L('Design','डिज़ाइन')}<select value={type} onChange={e=>{const i=+e.target.value,d=designs[i];setType(i);width(d[1]);height(d[2]);setText(d.slice(3) as string[]);setCopies(i>=3&&i<=6?1:10);setPage(0);setLogo(undefined);setBack(undefined);setArt(undefined);setBarcode('');setQr('')}}>{designs.map(([label],i)=><option key={label} value={i}>{label}</option>)}</select></label>
 <div className="columns">{([['Width (mm)',w,width],['Height (mm)',h,height],['Copies',copies,setCopies],['Gap (mm)',gap,setGap],['Margin (mm)',margin,setMargin],['Bleed (mm)',bleed,setBleed]] as const).map(([key,v,set])=><label key={key}>{key}<input type="number" value={v} min="0" onChange={e=>set(+e.target.value)}/></label>)}</div>
 <label className="check"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/>Remember gap, margin & bleed on export</label>
 <label className="check"><input type="checkbox" checked={marks} onChange={()=>setMarks(!marks)}/>Cut marks</label>
 {!art&&<>{text.map((s,i)=><label key={i}>{['Title','Subtitle','Details'][i]}<textarea rows={i===2?3:1} value={s} onChange={e=>setText(text.map((t,k)=>i===k?e.target.value:t))}/></label>)}
 <label>Accent<input type="color" value={color} onChange={e=>setColor(e.target.value)}/></label>
 <label>Code 39 barcode<input value={barcode} maxLength={32} onChange={e=>setBarcode(e.target.value.toUpperCase())}/></label>
 <label>QR link or text<input value={qr} maxLength={170} onChange={e=>setQr(e.target.value)}/></label>{uploader('Logo / portrait',logo,setLogo)}</>}
 {uploader('Use finished artwork',art,setArt)}{uploader('Back artwork',back,setBack)}
 <p className="muted">Use full-bleed artwork with the same proportions. Back positions mirror left to right. Check flip direction and alignment on one proof first.</p></fieldset></main>
}
