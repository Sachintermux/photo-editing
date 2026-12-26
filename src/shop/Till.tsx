import {useState} from 'react'
import {dayKey,price,read,services} from './core'
import {canvas,deliver} from './engine'
type Ticket={id:number;date:string;service:number;qty:number;rate:number;done:boolean;paid:boolean}
export default function Till({hi}:{hi:boolean}){
 const L=(en:string,h:string)=>hi?h:en, list=services.slice(0,8)
 const [orders,setOrders]=useState<Ticket[]>(()=>read('orders',[]))
 const [rates,setRates]=useState<number[]>(()=>read('rates',[0,0,0,0,0,0,0,0]))
 const [index,choose]=useState(0),[qty,setQty]=useState(1),[day,date]=useState(dayKey()),[err,error]=useState('')
 const today=orders.filter(o=>o.date===day)
 function persist(next:Ticket[],r=rates){
   try{
     const disk=read<Ticket[]>('orders',[])
     if(JSON.stringify(disk)!==JSON.stringify(orders)){
       setOrders(disk);setRates(read('rates',rates))
       error('Orders changed in another tab. Check the list and retry.')
       return
     }
     const sequence=Math.max(read('orderSequence',0),orders[0]?.id||0,next[0]?.id||0)
     localStorage.setItem('orderSequence',String(sequence))
     localStorage.setItem('rates',JSON.stringify(r))
     localStorage.setItem('orders',JSON.stringify(next))
     setOrders(next);error('')
   }
   catch{error('Device storage full or unavailable. Save a receipt separately.')}
 }
 const update=(ticket:Ticket)=>persist(orders.map(o=>o.id===ticket.id?ticket:o))
 const valid=Number.isInteger(qty)&&qty>=1&&qty<=10000&&rates[index]>=0&&rates[index]<=100000
 async function receipt(o:Ticket,print:boolean){
   try{await deliver(1,80,105,async()=>{
     const c=canvas(800,1050),ctx=c.getContext('2d')!
     ctx.fillStyle='#212032'
     const rows=['Easy Photo Editing','Receipt #'+o.id,o.date,'',list[o.service].en,o.qty+' × ₹'+o.rate.toFixed(2),'Total   ₹'+price(o.qty,o.rate).toFixed(2),o.paid?'Paid':'Due']
     rows.forEach((s,i)=>{ctx.font=i===0||i===6?'bold 53px sans-serif':'39px sans-serif';ctx.fillText(s,60,120+i*109,680)})
     return c
   },'receipt-'+o.id,print)}catch(e){error(String(e))}
 }
 return <main className="bill">
 <h2>{L('New order','नया ऑर्डर')}</h2>
 <label>{L('Service','सर्विस')}<select value={index} onChange={e=>choose(+e.target.value)}>{list.map((s,i)=><option key={s.en} value={i}>{hi?s.hi:s.en}</option>)}</select></label>
 <div className="columns">
 <label>{L('Quantity','मात्रा')}<input type="number" min={1} value={qty} onChange={e=>setQty(+e.target.value)}/></label>
 <label>{L('Rate per item','प्रति पीस दर')} (₹)<input type="number" value={rates[index]} min={0} step=".01" onChange={e=>setRates(rates.map((r,i)=>i===index?Math.round(+e.target.value*100)/100:r))}/></label>
 </div>
 <button className="button primary" disabled={!valid} onClick={()=>{date(dayKey());persist([{id:Math.max(read('orderSequence',0),orders[0]?.id||0)+1,date:dayKey(),service:index,qty,rate:rates[index],done:false,paid:false},...orders])}}>{L('Save rate & add order','दर और ऑर्डर सेव करें')} · ₹{valid?price(qty,rates[index]).toFixed(2):'—'}</button>
 <p className="muted">{L('Local to this device. No customer names, photos or file paths are stored.','इसी डिवाइस पर हिसाब रहेगा। ग्राहक का नाम या फोटो सेव नहीं होगा।')}</p>
 <label>{L('Order date','ऑर्डर का दिन')}<input type="date" value={day} onChange={e=>date(e.target.value)}/></label>
 <div className="note">{today.length} {L('orders','ऑर्डर')} · {L('Paid','मिला')} ₹{today.reduce((sum,o)=>sum+(o.paid?price(o.qty,o.rate):0),0).toFixed(2)} · {L('Due','बाकी')} ₹{today.reduce((sum,o)=>sum+(!o.paid?price(o.qty,o.rate):0),0).toFixed(2)}</div>
 {err&&<p role="alert">{err}</p>}
 {today.map(o=><div key={o.id} className="row"><strong>#{o.id} · {hi?list[o.service].hi:list[o.service].en} × {o.qty} · ₹{price(o.qty,o.rate).toFixed(2)}</strong>
 <button className="button secondary" onClick={()=>update({...o,done:!o.done})}>{o.done?'✓ Done':'In queue'}</button>
 <button className="button secondary" onClick={()=>update({...o,paid:!o.paid})}>{o.paid?'✓ Paid':'Due'}</button>
 <button onClick={()=>receipt(o,false)}>PDF</button><button onClick={()=>receipt(o,true)}>Print</button>
 <button onClick={()=>{if(confirm('Remove this order from totals?'))persist(orders.filter(t=>t.id!==o.id))}}>Remove</button></div>)}
 </main>
}
