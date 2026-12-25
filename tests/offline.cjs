const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
async function run(){
 const root=path.resolve('dist')
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname
  const file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname))
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  const mime={html:'text/html',js:'application/javascript',mjs:'application/javascript',css:'text/css',webmanifest:'application/manifest+json',png:'image/png',wasm:'application/wasm'}
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'})
  fs.createReadStream(file).pipe(res)
 })
 await new Promise((yes,no)=>server.on('error',no).listen(0,'127.0.0.1',yes))
 let b
 try{
  b=await chromium.launch({headless:true,channel:'chrome'})
  const ctx=await b.newContext({viewport:{width:360,height:800}})
  const page=await ctx.newPage()
  page.setDefaultTimeout(20000)
  await page.goto('http://127.0.0.1:'+server.address().port)
  await page.locator('.choices').waitFor()
  const boot=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>x.name))
  assert.ok(!boot.some(f=>/jspdf|pdf\.min|EditorWorkspace/.test(f)))
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await ctx.setOffline(true)
  await page.reload()
  await page.locator('.choices button').nth(6).click()
  await page.evaluate(()=>Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:()=>Promise.reject(Error('Denied'))}))
  await page.getByRole('button',{name:'Camera'}).click()
  await page.getByText(/Camera unavailable/).waitFor()
  await page.getByText('Cancel').click()
  await page.locator('input[type=file]').first().setInputFiles('public/icon-192.png')
  await Promise.all([page.waitForEvent('download'),page.getByText('Save PDF').click()])
  console.log('PASS offline restart, denied camera, offline PDF export')
 }finally{await b?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
