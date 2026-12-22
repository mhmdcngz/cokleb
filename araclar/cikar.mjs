// node cikar.mjs <proje> <plan.json> : Edge'i arka planda açar, videolardan WebP kareleri çıkarır
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
const [,, proj, planFile] = process.argv; const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
const page = `<!doctype html><meta charset=utf-8><script>
const plan=${JSON.stringify(plan)};const post=(u,b)=>fetch(u,{method:'POST',body:b});
(async()=>{try{for(const s of plan.scenes){const v=document.createElement('video');v.muted=true;v.preload='auto';
v.src=URL.createObjectURL(await (await fetch('/v/'+s.file)).blob());await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=()=>j(new Error('video '+s.file))});
await post('/log',s.name+' '+v.videoWidth+'x'+v.videoHeight+' '+v.duration);
for(let i=0;i<s.times.length;i++){const t=Math.min(s.times[i],v.duration-0.03);if(Math.abs(v.currentTime-t)>0.001){await new Promise(r=>{v.onseeked=r;v.currentTime=t})}
await new Promise(r=>setTimeout(r,15));
for(const o of plan.sizes){const c=new OffscreenCanvas(o.w,o.h);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(v,0,0,o.w,o.h);
const b=await c.convertToBlob({type:'image/webp',quality:o.q});await post('/f/'+o.dir+'/'+s.name+'-'+String(i).padStart(3,'0')+'.webp',b)}}}
await post('/done','ok')}catch(e){await post('/done','HATA '+e.message)}})()</script>`;
const srv = http.createServer((q, r) => {
  if (q.method === 'GET') { if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(page); }
    if (q.url.startsWith('/v/')) { r.setHeader('content-type','video/mp4'); return fs.createReadStream(path.join(proj, 'videolar', path.basename(q.url))).pipe(r); } r.statusCode = 404; return r.end(); }
  const ch = []; q.on('data', d => ch.push(d)); q.on('end', () => { const b = Buffer.concat(ch); r.end();
    if (q.url.startsWith('/f/')) { const [, , d, f] = q.url.split('/'); const dir = path.join(proj, 'kareler', path.basename(d)); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, path.basename(f)), b); }
    else { console.log(b.toString()); if (q.url === '/done') { br.kill(); srv.close(); setTimeout(() => process.exit(b.toString() === 'ok' ? 0 : 1), 500); } } }); });
let br; srv.listen(0, '127.0.0.1', () => { br = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--no-first-run', '--user-data-dir=' + path.join(path.dirname(planFile), 'edge-profil-' + Date.now()), '--disable-background-timer-throttling', 'http://127.0.0.1:' + srv.address().port + '/'], { stdio: 'ignore' }); });
setTimeout(() => { console.log('süre doldu'); br.kill(); process.exit(3); }, 240000);
