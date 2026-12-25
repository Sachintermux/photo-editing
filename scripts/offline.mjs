import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files = readdirSync('dist',{recursive:true}).map(p=>'/'+p.replaceAll('\\','/'))
 .filter(p=>statSync('dist'+p).isFile() && !p.startsWith('/assets/ort') && p!='/sw.js' && !p.endsWith('.map') && !p.startsWith('/_'))
const hash=createHash('sha256')
for(const file of files.sort()) hash.update(file).update(readFileSync('dist'+file))
writeFileSync('dist/sw.js',`
const version = 'easy-photo-${hash.digest('hex').slice(0,16)}'
const files = ${JSON.stringify(files)}
self.addEventListener('install', event => event.waitUntil(caches.open(version).then(c=>c.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('easy-photo-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
  const u = new URL(event.request.url)
  const path = u.pathname==='/'?'/index.html':u.pathname
  if(event.request.method==='GET'&&u.origin===location.origin&&files.includes(path))
    event.respondWith(caches.open(version).then(c=>c.match(path)).then(hit=>hit||fetch(event.request)))
})
`)
