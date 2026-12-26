import {useState,useRef,useEffect} from 'react'
import {Camera,FilePlus2,Printer,RotateCw,ArrowLeft,ArrowRight,Trash2} from 'lucide-react'
import {encodeExport,downloadFile} from '../utils/exportHelpers'
import {original,raster,render,importPages,deliver,fail,fit,autoCorners,full,canvas,Page,Point,Sheet} from './engine'
import ScanCamera from './Camera'
import {password} from './password'
import {positive,rangeOf} from './core'
type Props={job:number;hi:boolean}
export default function Desk({job,hi}:Props){
 const L=(a:string,b:string)=>hi?b:a
 const cards=job===1||job===2,photo=job===3,form=job===7
 const [pages,setPages]=useState<Page[]>([]), [index,select]=useState(0),[side,setSide]=useState(cards?'pair':'single')
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState('')
 const [range,setRange]=useState(''),[paper,setPaper]=useState(photo?'101.6,152.4':'210,297')
 const [w,setW]=useState(form?300:102),[h,setH]=useState(form?100:152),[limit,setLimit]=useState(50)
 const [fill,setFill]=useState(false),[land,setLand]=useState(false),[mode,setMode]=useState('color'),[detail,setDetail]=useState(225)
 const [low,setLow]=useState(false)
 const [manual,setManual]=useState(false),[measure,setMeasure]=useState(0),[output,setOutput]=useState(0)
 const [camera,setCamera]=useState(false)
 const viewer=useRef<HTMLCanvasElement>(null),file=useRef<HTMLInputElement>(null)
 const disposal=useRef(new Set<()=>void>()),cancel=useRef(false),replace=useRef(false),drag=useRef(-1)
 const current=pages[index]
 const [A,B]=paper==='custom'?[w,h]:paper.split(',').map(Number)
 const W=land?B:A,H=land?A:B
 const explicitLayout=useRef(false)
 const [axis,setAxis]=useState('width')
 const horizontal=side==='horizontal'
 const pair=cards&&side!=='single'
 const cropSource=useRef<{source:Page['source'];turn:number;image:Promise<HTMLCanvasElement>} | null>(null)
 let chosen:number[]=[],problem=''
 try{chosen=rangeOf(range,pages.length)}catch(e){problem=fail(e)}
 const selected=chosen.flatMap(i=>Array.from({length:pages[i].copies},()=>pages[i]))
 const count=pair?Math.ceil(selected.length/2):selected.length
 const row=selected[pair?output*2:output]
 function update(patch:Partial<Page>){setPages(pages.map((item,i)=>i===index?{...item,...patch}:item));setError('');setStatus('')}
 function pick(i:number){select(i);setManual(false);const k=selected.indexOf(pages[i]);setOutput(k<0?0:Math.floor(k/(pair?2:1)))}
 function pickOutput(n:number){
   setOutput(n)
   const page=selected[pair?n*2:n]
   if(page)select(pages.indexOf(page))
 }
 function move(step:number){
   const to=index+step,list=[...pages];[list[index],list[to]]=[list[to],list[index]]
   setPages(list);select(to);setRange('');setOutput(pair?Math.floor(to/2):to)
 }
 // Both sides of many ID cards appear on the same page. Use independent crops of the same source.
 function copySide(){
   if(!current||pages.length>=100)return
   const list=[...pages]
   list.splice(index+1,0,{...current,quad:full()})
   setPages(list);select(index+1);setRange('');setManual(true);setError('');setStatus('')
   if(!pair)setSide('pair')
   explicitLayout.current=true
   setOutput(Math.floor((index+1)/2))
 }
 function remove(){
   const list=pages.filter((_,i)=>i!==index)
   setPages(list);select(0);setOutput(0);setManual(false);setRange('');setError('');setStatus('')
   if(!list.length)cleanup()
 }
 function cleanup(){disposal.current.forEach(f=>f());disposal.current.clear()}
 useEffect(()=>{const onPaste=(e:ClipboardEvent)=>{if(!busy&&e.clipboardData?.files.length)void add(Array.from(e.clipboardData.files))};window.addEventListener('paste',onPaste);return()=>window.removeEventListener('paste',onPaste)})
 useEffect(()=>()=>cleanup(),[])
 async function add(files:File[],captured=false){
   if(!files.length||busy)return
   setBusy(true);setError('');setStatus('');cancel.current=false
   const batch=new Set<()=>void>()
   try{
     const list:Page[]=[]
     for(const f of files){
       if(cancel.current)throw Error('Cancelled')
       const more=await importPages(f,batch,()=>password(L('Customer PDF password · retry if incorrect','ग्राहक PDF पासवर्ड डालें। गलत होने पर दोबारा कोशिश करें।')))
       list.push(...more)
       if(list.length+(form?0:pages.length-Number(replace.current))>100)throw Error('Limit each job to 100 pages.')
     }
     if(form&&list.length!==1)throw Error('Choose a single image or one-page PDF.')
     if(replace.current&&list.length!==1)throw Error('Choose one replacement page.')
     if(cancel.current)throw Error('Cancelled')
     const next=form?list:replace.current?pages.map((p,i)=>i===index?list[0]:p):[...pages,...list]
     if(form)cleanup()
     batch.forEach(f=>disposal.current.add(f))
     const target=form?0:replace.current?index:pages.length
     const layout=explicitLayout.current?side:cards&&next.every(x=>x.kind!=='pdf')?'pair':'single'
     setSide(layout);setPages(next);select(target);setOutput(layout==='single'?target:Math.floor(target/2))
     setManual(captured);setRange('')
   }catch(e){batch.forEach(f=>f());setError(fail(e))}finally{setBusy(false);replace.current=false}
 }
 function source(camera=false,sub=false){replace.current=sub;if(camera)setCamera(true);else file.current?.click()}
 function model(dpi:number):Sheet{
   positive(W,620);positive(H,620)
   if(W<20||H<30)throw Error('Choose a larger paper size.')
   return {width:W,height:H,draw:async(ctx,k)=>{
     const subset=pair?selected.slice(k*2,k*2+2):selected.slice(k,k+1)
     // Use the same physical cells in the preview, browser print and PDF.
     const margin=photo?0:6, gap=pair?6:0
     const columns=horizontal?2:1,rows=pair&&!horizontal?2:1
     const cellW=(W-2*margin-gap*(columns-1))/columns
     const cellH=(H-2*margin-gap*(rows-1))/rows
     for(const [j,page] of subset.entries()){
       const img=await raster(page,Math.min(4400,Math.ceil(Math.max(W,H)*(photo&&dpi===90?160:dpi)/25.4)),mode)
       if(photo&&dpi===90){
         const effective=25.4*(fill?Math.min:Math.max)(img.width/W,img.height/H)
         setLow(effective<140)
       }
       let cw=cellW,ch=cellH
       if(cards&&measure>0){
         const size=axis==='width'?measure:measure*img.width/img.height
         if(size>cw||size*img.height/img.width>ch)throw Error('The measured size does not fit this sheet.')
         cw=size;ch=size*img.height/img.width
       }
       if(pair&&measure===0)cw=Math.min(100,cw)
       const left=margin+(j%columns)*(cellW+gap)+(cellW-cw)/2
       const top=margin+Math.floor(j/columns)*(cellH+gap)+(cellH-ch)/2
       fit(ctx,img,left,top,cw,ch,photo&&fill,page.offsetX,page.offsetY)
       img.width=1
     }
   }}
 }
 async function formImage(){
   positive(w,6000,true);positive(h,6000,true)
   const src=await raster(current,Math.max(1200,w,h),mode),c=canvas(w,h)
   fit(c.getContext('2d')!,src,0,0,w,h,fill,current.offsetX,current.offsetY);return c
 }
 useEffect(()=>{
   const dst=viewer.current
   if(!manual||!current)cropSource.current=null
   if(!dst||!current)return
   let live=true
   // Avoid re-decoding a PDF or resetting the pointer target while dragging a corner.
   if(!manual){dst.width=1;dst.height=1}
   if(manual&&(cropSource.current?.source!==current.source||cropSource.current.turn!==current.turn)){
     cropSource.current={source:current.source,turn:current.turn,image:original(current,1100)}
   }
   const show=async()=>{
     if(!manual&&!form&&!row)return
     const c=manual?await cropSource.current!.image:form?await formImage():await render(model(90),output,90)
     if(!live)return
     if(dst.width!==c.width||dst.height!==c.height){dst.width=c.width;dst.height=c.height}
     const ctx=dst.getContext('2d')!
     ctx.clearRect(0,0,c.width,c.height)
     ctx.drawImage(c,0,0)
     if(manual){
       ctx.strokeStyle='#7c40ff';ctx.fillStyle='#fff';ctx.lineWidth=Math.max(2,c.width/220)
       const pts=current.quad.map(([x,y])=>[x*c.width,y*c.height])
       ctx.beginPath();pts.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.stroke()
       for(const [x,y] of pts){ctx.beginPath();ctx.arc(x,y,Math.max(c.width,c.height)/45,0,Math.PI*2);ctx.fill();ctx.stroke()}
     }
   }
   const t=setTimeout(()=>void show().catch(e=>{if(live){cropSource.current=null;setError(fail(e))}}),manual?0:100)
   return ()=>{live=false;clearTimeout(t)}
 },[pages,index,manual,W,H,side,output,fill,mode,range,w,h,measure,axis])
 function corner(e:React.PointerEvent<HTMLCanvasElement>){
   if(!manual||busy||!e.isPrimary)return
   const r=e.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))
   if(e.type==='pointerdown'){
     e.currentTarget.setPointerCapture(e.pointerId)
     const dist=current.quad.map(([a,b])=>Math.hypot(x-a,y-b));drag.current=dist.indexOf(Math.min(...dist))
   }
   if(drag.current>=0){
     const quad=current.quad.map((p,i):Point=>i===drag.current?[x,y]:p)
     const convex=quad.every(([ax,ay],i)=>{
       const [bx,by]=quad[(i+1)%4],[cx,cy]=quad[(i+2)%4]
       return (bx-ax)*(cy-ay)-(by-ay)*(cx-ax)>0.0001
     })
     if(convex)update({quad})
   }
 }
 async function send(print:boolean){
   if(busy||problem||manual)return
   setError('');setStatus('');setBusy(true);cancel.current=false
   try{
     if(form){
       positive(limit,24000)
       const blob=await encodeExport(await formImage(),'jpeg',1,1,.98,limit*1000)
       await downloadFile(blob,'form-photo.jpg');setStatus(w+' × '+h+' px · '+blob.size+' bytes')
     }else{
       const res=await deliver(count,W,H,i=>{setStatus((i+1)+' / '+count);return render(model(detail),i,detail)},cards?'id-copy':photo?'photos':'documents',print,detail<200?.72:.96,()=>cancel.current)
       setStatus(res)
     }
   }catch(e){setStatus('');setError(fail(e))}finally{setBusy(false)}
 }
 const input={type:'file',hidden:true,onChange:(e:React.ChangeEvent<HTMLInputElement>)=>{void add(Array.from(e.target.files||[]));e.target.value=''}}
 const ask=<div className="actions"><button className={job===6?"button secondary":"button primary"} disabled={busy} onClick={()=>source()}><FilePlus2 size={17}/>{L(pages.length&&!form?'Add files':'Choose files',pages.length&&!form?'फाइल जोड़ें':'फाइल चुनें')}</button>
 <button className={job===6?"button primary":"button secondary"} disabled={busy} onClick={()=>source(true)}><Camera size={17}/>{L('Camera','कैमरा')}</button></div>
 return <main className="deskwrap" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();replace.current=false;void add(Array.from(e.dataTransfer.files))}}>
 <input {...input} ref={file} multiple={!form} accept="image/jpeg,image/png,image/webp,application/pdf"/>
 {camera&&<ScanCamera close={()=>setCamera(false)} take={f=>void add([f],true)}/>}
 <section className="board">
  <div className="barline"><strong>{manual?L('Perspective crop · Drag corners','चारों कोने सेट करें'):L('Print preview','प्रिंट प्रीव्यू')}</strong><small>{form?w+' × '+h+' px':W+' × '+H+' mm'}</small></div>
  <div className="deskpaper">{current?<canvas style={{touchAction:manual?'none':'pan-y'}} ref={viewer} onPointerDown={corner} onPointerMove={corner} onLostPointerCapture={()=>drag.current=-1} aria-label="Page preview"/>:<div className="blank">
    <FilePlus2 size={37}/><h2>{L(cards?'Open a PDF or scan both sides':'Start with your files',cards?'PDF या दोनों तरफ का स्कैन चुनें':'अपनी फाइलें चुनें')}</h2>
    <p className="muted">{L('Drop or paste files here · JPG, PNG, WebP, PDF','यहाँ फाइल डालें या पेस्ट करें')}</p>{ask}</div>}</div>
  {current&&!manual&&!form&&<div className="barline"><button disabled={output===0||busy} className="icon-button" aria-label="Previous page" onClick={()=>pickOutput(output-1)}><ArrowLeft size={17}/></button>
   {L('Sheet','शीट')} {count?output+1:0} / {count}<button disabled={output>=count-1||busy} aria-label="Next page" className="icon-button" onClick={()=>pickOutput(output+1)}><ArrowRight size={17}/></button></div>}
  {current&&<div className="strip">{pages.map((_,i)=><button key={i} disabled={busy} aria-pressed={index===i} onClick={()=>pick(i)}>{pair?(i%2?L('Back','पीछे'):L('Front','सामने'))+' '+(1+Math.floor(i/2)):L('Page ','पेज ')+(i+1)}</button>)}</div>}
 </section>
 <section><fieldset className="settings" disabled={busy}>
 <h2>{L('Job settings','प्रिंट सेटिंग')}</h2>
 {cards&&<div className="note">{L('Use customer originals. Keep all edges and QR codes visible. Enter the measured width or height for exact-size copies.','ग्राहक की असली कॉपी लें। किनारे और QR पूरा रखें। सही साइज़ के लिए चौड़ाई या ऊँचाई डालें।')}</div>}
 {current&&<>{ask}<div className="actions">
 <button className="icon-button" title="Move earlier" aria-label="Move earlier" disabled={!index} onClick={()=>move(-1)}><ArrowLeft size={16}/></button>
 <button className="icon-button" title="Move later" aria-label="Move later" disabled={index===pages.length-1} onClick={()=>move(1)}><ArrowRight size={16}/></button>
 <button className="icon-button" title="Rotate page" aria-label="Rotate page" onClick={()=>update({turn:(current.turn+1)%4,quad:full()})}><RotateCw size={16}/></button>
 <button className="icon-button" title="Replace page" aria-label="Replace page" onClick={()=>source(false,true)}><FilePlus2 size={16}/></button>
 <button className="icon-button" title="Remove page" aria-label="Remove page" onClick={remove}><Trash2 size={16}/></button></div>
 <div className="actions"><button className="button secondary" onClick={()=>{setManual(!manual);setError('')}}>{manual?L('Apply corners','लागू करें'):L('Crop & straighten','किनारे सेट करें')}</button>
 {manual&&<><button className="button secondary" onClick={async()=>{try{update({quad:autoCorners(await original(current,650))})}catch(e){setError(fail(e))}}}>Auto</button><button onClick={()=>update({quad:full()})}>Reset</button></>}</div>
 {cards&&!manual&&pages.length<100&&(index%2===0&&index===pages.length-1)&&
 <button className="button secondary" onClick={copySide}>{L('Crop back from same page','इसी पेज से पीछे की तरफ़ क्रॉप करें')}</button>}
 </>}
 {cards&&<><label>{L('Layout','लेआउट')}<select value={side} onChange={e=>{
   explicitLayout.current=true
   setSide(e.target.value);setOutput(0);setError('');setStatus('')
 }}>
   <option value="horizontal">{L('Horizontal · side by side','क्षैतिज · अगल-बगल')}</option>
   <option value="pair">{L('Vertical · top and bottom','लंबवत · ऊपर और नीचे')}</option>
   <option value="single">{L('One per page / Front only','हर पेज पर एक / सिर्फ़ सामने')}</option>
 </select></label>
 <div className="columns"><label>{L('Size by','माप')}
 <select value={axis} onChange={e=>{setAxis(e.target.value);setMeasure(0);setError('');setStatus('')}}>
 <option value="width">{L('Width (mm)','चौड़ाई (mm)')}</option>
 <option value="height">{L('Height (mm)','ऊँचाई (mm)')}</option>
 </select></label>
 <label>{L('Size · 0 for fit','फिट के लिए 0')}<input type="number" min={0} step="any" value={measure} onChange={e=>{setMeasure(Math.max(0,+e.target.value));setError('');setStatus('')}}/></label></div>
 {pair&&count>0&&selected.length%2!==0&&<p className="note">{L('Last back missing. Add the back or select front only.','पीछे का स्कैन जोड़ें या Front only चुनें।')}</p>}</>}
 {!form&&<><label>{L('Paper','पेपर')}<select value={paper} onChange={e=>setPaper(e.target.value)}>
 <option value="210,297">A4</option><option value="148,210">A5</option><option value="215.9,279.4">Letter</option><option value="101.6,152.4">4 × 6 in</option><option value="127,177.8">5 × 7 in</option><option value="152.4,203.2">6 × 8 in</option><option value="custom">Custom mm</option></select></label>
 <label className="check"><input type="checkbox" checked={land} onChange={e=>setLand(e.target.checked)}/>{L('Landscape','लैंडस्केप')}</label></>}
 {form&&<div className="actions"><button className="button secondary" onClick={()=>{setW(300);setH(100)}}>Signature</button><button className="button secondary" onClick={()=>{setW(413);setH(531)}}>Photo</button></div>}
 {(form||paper==='custom')&&<div className="columns"><label>{L('Width','चौड़ाई')} {form?'(px)':'(mm)'}<input type="number" value={w} onChange={e=>setW(+e.target.value)}/></label><label>{L('Height','ऊँचाई')} {form?'(px)':'(mm)'}<input type="number" value={h} onChange={e=>setH(+e.target.value)}/></label></div>}
 {form&&<label>{L('Maximum JPG size (KB)','अधिकतम साइज़ (KB)')}<input type="number" value={limit} onChange={e=>setLimit(+e.target.value)}/></label>}
 {(photo||form)&&<><label className="check"><input type="checkbox" checked={fill} onChange={e=>setFill(e.target.checked)}/>{L('Fill and crop instead of fit','पूरी जगह भरें और क्रॉप करें')}</label>
 {fill&&current&&<div className="columns">{(['offsetX','offsetY'] as const).map(k=><label key={k}>{k==='offsetX'?'Horizontal':'Vertical'}<input type="range" min="-1" max="1" step=".01" value={current[k]} onChange={e=>update({[k]:+e.target.value})}/></label>)}</div>}</>}
 {photo&&current&&low&&<p className="note">{L('Low resolution. Check the photo before printing.','फोटो का रिज़ॉल्यूशन कम है। प्रिंट से पहले जाँचें।')}</p>}
 {photo&&current&&<label>{L('Copies of selected photo','चुनी हुई फोटो की कॉपी')}<input type="number" value={current.copies} min="1" max="100" onChange={e=>{update({copies:Math.min(100,Math.max(1,Math.floor(+e.target.value)))});setOutput(0)}}/></label>}
 {!cards&&<label>{L('Colour','रंग')}<select value={mode} onChange={e=>setMode(e.target.value)}><option value="color">Colour</option><option value="grey">Grayscale</option><option value="bw">Black & white</option></select></label>}
 {!form&&<><label>{L('Page range · blank for all','पेज नंबर · सभी के लिए खाली छोड़ें')}<input placeholder="1-3, 5" value={range} onChange={e=>{setRange(e.target.value);setOutput(0)}}/></label>
 <label>{L('Output quality','क्वालिटी')}<select value={detail} onChange={e=>setDetail(+e.target.value)}><option value={300}>Print · 300 DPI</option><option value={225}>Balanced · 225 DPI</option><option value={144}>Compressed · 144 DPI</option></select></label>
 <p className="muted">{L('Exports a new image-based PDF. Text layers and signatures are not retained. Print at 100% scale.','नई इमेज PDF बनेगी। डिजिटल सिग्नेचर और टेक्स्ट लेयर सुरक्षित नहीं रहेंगे। 100% पर प्रिंट करें।')}</p></>}
 <div className="actions send"><button className="button primary" disabled={!current||!!problem||manual||pair&&selected.length%2!==0} onClick={()=>send(false)}>{form?'Save JPG':'Save PDF'}</button>
 {!form&&<button className="button secondary" disabled={!current||!!problem||manual||pair&&selected.length%2!==0} onClick={()=>send(true)}><Printer size={17}/>{L('Print','प्रिंट')}</button>}</div>
 </fieldset>
 {busy&&<button className="button secondary" onClick={()=>{cancel.current=true}}>Cancel</button>}
 {(error||problem)&&<p className="form-error" role="alert">{problem||error}</p>}
 {status&&<p className="note" role="status">{status}</p>}</section></main>
}
