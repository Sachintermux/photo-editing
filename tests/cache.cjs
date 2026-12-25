// Exercise the generated worker against the real build with no listening port.
const fs=require('node:fs')
const vm=require('node:vm')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const origin='https://shop.test'
const resources=new Map(),events={}
const cache={
 async addAll(paths){for(const p of paths)resources.set(p,fs.readFileSync('dist'+p))},
 async match(p){return resources.get(p)}
}
const caches={open:async()=>cache,keys:async()=>[]}
const self={addEventListener:(key,fn)=>events[key]=fn,clients:{claim(){}}}
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),{self,caches,URL,location:{origin},fetch(){throw Error('Offline')}})
async function run(){
 for(const key of ['install','activate']){
  let job
  events[key]({waitUntil:p=>job=p})
  await job
 }
 assert.ok(resources.has('/index.html'))
 assert.ok(!Array.from(resources.keys()).some(p=>/ort-wasm|customer|\.pdf$/i.test(p)))
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await b.newPage({serviceWorkers:'block',viewport:{width:360,height:800}})
  page.setDefaultTimeout(14000)
  const seen=[]
  await page.route('**/*',async route=>{
   const request={url:route.request().url(),method:route.request().method()}
   let job
   events.fetch({request,respondWith:p=>job=p})
   const body=await job
   if(!body)return route.abort()
   seen.push(request.url)
   const mime={js:'application/javascript',css:'text/css',mjs:'application/javascript',png:'image/png'}
   await route.fulfill({body,contentType:mime[request.url.split('.').pop()]||'text/html'})
  })
  await page.goto(origin+'/')
  await page.locator('.choices').waitFor()
  assert.ok(!seen.some(p=>/jspdf|pdf\.min|EditorWorkspace/.test(p)))
  await page.reload()
  await page.locator('.choices button').nth(6).click()
  await page.evaluate(()=>Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>Promise.reject(Error('Denied'))}))
  await page.getByRole('button',{name:'Camera'}).click()
  await page.getByText(/Camera unavailable/).waitFor()
  await page.getByText('Cancel').click()
  await page.locator('input[type=file]').first().setInputFiles('public/icon-192.png')
  await Promise.all([page.waitForEvent('download'),page.getByText('Save PDF').click()])
  console.log('PASS worker cache simulation, denied camera and PDF export')
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
