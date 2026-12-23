// node webp.mjs <chrome.exe> <folder with yogi.png, peak.png, floor.png> <out folder>
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const [, , chrome, from, to] = process.argv;
const want = [['yogi', 810, 967, 0.86], ['peak', 1080, 924, 0.8], ['floor', 840, 1820, 0.72]].filter(([n]) => fs.existsSync(path.join(from, n + '.png')));
const page = `<!doctype html><body><script>(async()=>{for(const [n,w,h,q] of ${JSON.stringify(want)}){const i=new Image;i.src='/'+n+'.png';await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(i,0,0);const b=await new Promise(r=>c.toBlob(r,'image/webp',q));await fetch('/save/'+n,{method:'POST',body:b})}fetch('/end')})()</script>`;
let run;
const srv = http.createServer((q, r) => {
  if (q.url.startsWith('/save/')) {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => {
      const b = Buffer.concat(parts);
      fs.writeFileSync(path.join(to, path.basename(q.url) + '.webp'), b);
      console.log(q.url, b.length);
      r.end();
    });
  } else if (q.url === '/end') {
    r.end();
    run.kill();
    srv.close();
    process.exit(0);
  } else if (q.url.endsWith('.png')) r.end(fs.readFileSync(path.join(from, path.basename(q.url))));
  else r.setHeader('content-type', 'text/html').end(page);
});
srv.listen(0, '127.0.0.1', () => {
  run = spawn(chrome, ['--headless=new', '--disable-gpu', `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), 'dj'))}`, `http://127.0.0.1:${srv.address().port}/`]);
});
setTimeout(() => { run?.kill(); process.exit(1); }, 60000);
