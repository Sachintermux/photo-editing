import { lazy, Suspense, useEffect, useState } from 'react';
import { Aperture, ArrowUpRight, ChevronLeft, FileText, ContactRound, Images, LockKeyhole, Moon, Printer, ReceiptText, Search, Sun, UserRound, X, ScanLine, Home, BriefcaseBusiness } from 'lucide-react';
import { usePhotoStore } from '../store/usePhotoStore';
import { PHOTO_PRESETS } from '../constants/presets';
import { services, read } from './core';
import './shop.css';

const Editor = lazy(() => import('../App').then(m => ({default:m.App})));
const Desk = lazy(() => import('./Desk'));
const Till = lazy(() => import('./Till'));
const Studio = lazy(() => import('./Studio'));
const icons = [UserRound, ContactRound, ContactRound, Images, BriefcaseBusiness, FileText, ScanLine, FileText, ReceiptText];

function Artwork({id}:{id:number}) {
  const Icon=icons[id];
  return <div aria-hidden="true" className={'product art'+id}>
    {id===0 ? <div className="contact">{Array.from({length:6},(_,i)=><i key={i}><UserRound size={36} strokeWidth={1.5}/></i>)}</div> :
     id===1||id===2 ? <><div className="sample backcard"/><div className="sample"><UserRound size={29}/><span>SAMPLE</span></div></> :
     id===3 ? <><div className="photo sun"/><div className="photo hills"/></> :
     id===4 ? <><div className="sample brandcard backcard"/><div className="sample brandcard"><Aperture size={27}/>STUDIO</div></> :
     id===5 ? <div className="pdfpaper"><i>PDF</i></div> : <Icon size={31}/>}
  </div>
}

export default function Shop(){
  const [hi,setHi]=useState(()=>read('lang',false));
  const [dark,setDark]=useState(()=>read('dark',false));
  const [query,setQuery]=useState('');
  const [job,setJob]=useState(-1);
  const [cover,setCover]=useState(false);
  const [install,setInstall]=useState<any>(null);
  const L=(en:string,h:string)=>hi?h:en;
  const privateJob=job>=0&&job!==8;
  useEffect(()=>{
    document.documentElement.classList.toggle('dark',dark);
    document.documentElement.lang=hi?'hi':'en';
    try { localStorage.setItem('dark',JSON.stringify(dark));localStorage.setItem('lang',JSON.stringify(hi)); } catch { /* private browser */ }
  },[hi,dark]);
  useEffect(()=>{
    function search(e:KeyboardEvent){if(e.ctrlKey&&e.key.toLowerCase()==='k'&&document.getElementById('finder')){e.preventDefault();document.getElementById('finder')?.focus()}}
    function available(e:Event){e.preventDefault();setInstall(e)}
    window.addEventListener('keydown',search);window.addEventListener('beforeinstallprompt',available);
    return ()=>{window.removeEventListener('keydown',search);window.removeEventListener('beforeinstallprompt',available)}
  },[]);
  useEffect(()=>{
    if(!privateJob)return;
    let timer:number;
    const reset=()=>{window.clearTimeout(timer);timer=window.setTimeout(()=>setCover(true),120000)};
    const hide=()=>{if(document.hidden)setCover(true)};
    reset();document.addEventListener('visibilitychange',hide);
    window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',hide);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset)}
  },[privateJob,cover]);

  function start(id:number){
    setQuery('');setJob(id);window.scrollTo(0,0);
    if(id===0){
      const s=usePhotoStore.getState();s.setPreset(PHOTO_PRESETS[1]);
      s.setLayout({pageSizeId:'4x6',orientation:'landscape',duplicateCount:8,spacingHorizontalMm:2,spacingVerticalMm:2,
        marginLeftMm:5,marginRightMm:5,marginTopMm:5,marginBottomMm:5});
    }
  }
  function finish(){
    if(job<0)return;
    if(!confirm(L('Clear this job and return home? Saved files and receipts will remain.','यह काम साफ करके होम पर जाएँ? सेव की हुई फाइलें और रसीदें रहेंगी।')))return;
    usePhotoStore.getState().resetProject();
    window.location.replace(location.pathname);
  }
  useEffect(()=>{
    const back=()=>{if(job>=0) finish();else window.ShopAndroid?.exitApp()};
    window.addEventListener('shopback',back);return ()=>window.removeEventListener('shopback',back);
  });
  const matches=services.map((s,i)=>({...s,i})).filter(s=>[s.en,s.hi,s.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="shop">
    <header className="shopbar"><div>
      <button className="logo" onClick={finish}><Aperture size={30}/>Easy Photo Editing</button>
      {job<0?<><nav><button className="selected" onClick={()=>setQuery('')}><Home size={17}/>{L('Home','होम')}</button>
        <button onClick={()=>start(6)}><ScanLine size={17}/>{L('Scan','स्कैन')}</button>
        <button onClick={()=>start(8)}><ReceiptText size={17}/>{L('Orders & rates','ऑर्डर और दरें')}</button></nav>
        {install&&<button className="install" onClick={()=>{install.prompt();setInstall(null)}}>{L('Install','इंस्टॉल')}</button>}</>:null}
      <button className="lang" onClick={()=>setHi(!hi)}>{hi?'English':'हिन्दी'}</button>
      <button className="icon-button" aria-label="Switch theme" onClick={()=>setDark(!dark)}>{dark?<Sun size={19}/>:<Moon size={19}/>}</button>
    </div></header>
    {job<0?<main className="counter">
      <div className="find"><div><p><Printer size={16}/> {L('Print desk','प्रिंट डेस्क')}</p><h1>{L('What are you printing?','आज क्या प्रिंट करना है?')}</h1></div>
      <label><Search size={18}/><input id="finder" value={query} onChange={e=>setQuery(e.target.value)} placeholder={L('Find a service','सर्विस खोजें')} onKeyDown={e=>{if(e.key==='Enter'&&matches.length)start(matches[0].i)}}/><kbd>Ctrl K</kbd></label></div>
      <div className="choices">{matches.map(({i,en,hi:h,sub,hsub})=><button key={i} className={i>5?'quick':''} onClick={()=>start(i)}>
        <Artwork id={i}/><span className="service-text"><b>{L(en,h)}</b><small>{L(sub,hsub)}</small></span><ArrowUpRight size={19}/></button>)}</div>
      {!matches.length&&<button className="button secondary" onClick={()=>setQuery('')}>{L('No match · Show all','कुछ नहीं मिला · सभी देखें')}</button>}
      <footer><LockKeyhole size={14}/>{L('Files are processed on this device. Orders and rates stay on this device.','फाइलें इसी डिवाइस पर प्रोसेस होती हैं। दुकान के ऑर्डर और दरें इसी डिवाइस पर रहते हैं।')}</footer>
    </main>:<>
      <div className="jobtitle"><button onClick={finish} aria-label="Back to services"><ChevronLeft size={19}/></button><h1>{L(services[job].en,services[job].hi)}</h1>
        <button className="end" onClick={finish}><X size={16}/>{L('Finish & clear','काम खत्म करें')}</button></div>
      <Suspense fallback={<p className="loading">{L('Opening tools…','टूल खुल रहे हैं…')}</p>}>
        {job===0?<Editor/>:job===8?<Till hi={hi}/>:job===4?<Studio hi={hi}/>:<Desk job={job} hi={hi}/>}
      </Suspense>
      {cover&&<div className="cover"><LockKeyhole size={40}/><h2>{L('Preview hidden','प्रीव्यू छिपा है')}</h2><button className="button primary" onClick={()=>setCover(false)}>{L('Resume job','काम जारी रखें')}</button><button onClick={finish}>{L('Finish & clear','काम खत्म करें')}</button></div>}
    </>}
  </div>
}
