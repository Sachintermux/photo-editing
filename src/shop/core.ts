export const services=[
 ['Passport photos','पासपोर्ट फोटो','Crop, edit & print sheets','साइज़, एडिट और प्रिंट','पासपोर्ट photo 35 45 31.5 39 background camera'],
 ['Aadhaar print','आधार प्रिंट','e-Aadhaar or scanned copy','ई-आधार या स्कैन कॉपी','adhar aadhar uid आधार pdf pan'],
 ['Voter ID & cards','वोटर और आईडी','Front and back on one page','आगे और पीछे एक पेज पर','voter e-epic epic pan driving licence id photocopy पैन वोटर कार्ड'],
 ['Photo prints','फोटो प्रिंट','4 × 6, 5 × 7 & custom','एक या कई फोटो','batch तस्वीर फोटो album'],
 ['Visiting cards','विज़िटिंग कार्ड','Cards, labels & designs','कार्ड, लेबल और डिज़ाइन','business template logo sticker label qr code poster school id certificate invitation letterhead barcode स्टीकर'],
 ['PDF & documents','PDF और दस्तावेज़','Merge, split & compress','जोड़ें, अलग करें, छोटा करें','scan reorder pages merge split document print pdf'],
 ['Scan a page','पेज स्कैन','Crop & straighten','किनारे ठीक करें','scanner camera b&w स्कैन'],
 ['Form photos','फॉर्म के लिए फोटो','Signature & KB limits','हस्ताक्षर और KB सीमा','signature resize kb pixel online form upload sign साइन'],
 ['Orders & rates','ऑर्डर और दरें','Queue, receipts & sales','बिल और कमाई','billing daily receipt price queue हिसाब']
].map(([en,hi,sub,hsub,tags])=>({en,hi,sub,hsub,tags}));
export function read<T>(key:string,fallback:T):T{
  try{return JSON.parse(localStorage.getItem(key)??'null')??fallback}catch{return fallback}
}
export function positive(value:number,max:number,integer=false){
  if(!Number.isFinite(value)||value<=0||value>max||(integer&&!Number.isInteger(value)))throw Error('Enter a valid value up to '+max);
  return value;
}
export function frame(w:number,h:number,W:number,H:number,fill=false){
  const k=(fill?Math.max:Math.min)(W/w,H/h);
  return [(W-w*k)/2,(H-h*k)/2,w*k,h*k] as const
}
export function rangeOf(raw:string,total:number){
  if(!raw.trim())return Array.from({length:total},(_,i)=>i);
  const out:number[]=[];
  for(const item of raw.split(',')){
    const m=item.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if(!m||+m[1]<1||+(m[2]||m[1])>total||+m[1]>+(m[2]||m[1]))throw Error('Check the page range, e.g. 1-3, 5');
    for(let i=+m[1];i<=+(m[2]||m[1]);i++)out.push(i-1);
    if(out.length>100)throw Error('Choose at most 100 pages');
  }
  return out;
}
export function price(qty:number,rate:number){
  positive(qty,10000,true);
  if(rate<0||!Number.isFinite(rate)||rate>100000)throw Error('Check the unit price');
  return Math.round(rate*100)*qty/100
}
export function dayKey(d=new Date()){return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-')}
export function paginate(count:number,cap:number){
  positive(count,1000,true);positive(cap,10000,true);
  return Array.from({length:Math.ceil(count/cap)},(_,i)=>Math.min(count-i*cap,cap))
}
