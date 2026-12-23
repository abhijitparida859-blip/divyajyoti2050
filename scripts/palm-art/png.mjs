import zlib from 'node:zlib'; import fs from 'node:fs';
const T=new Uint32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc=b=>{let c=0xffffffff;for(const x of b)c=T[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0};
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(b.length+8);o.writeUInt32BE(d.length,0);b.copy(o,4);o.writeUInt32BE(crc(b),b.length+4);return o};
// rgba float (0..1, straight alpha) at 2x -> png at 1x
export function save(file,W,H,buf){const w=W>>1,h=H>>1,raw=Buffer.alloc((w*4+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=0,g=0,b=0,a=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const p=((y*2+j)*W+x*2+i)*4,A=buf[p+3];r+=buf[p]*A;g+=buf[p+1]*A;b+=buf[p+2]*A;a+=A}
  const o=y*(w*4+1)+1+x*4,q=v=>Math.max(0,Math.min(255,Math.round(v*255+Math.random()-.5)));if(a>0){raw[o]=q(r/a);raw[o+1]=q(g/a);raw[o+2]=q(b/a);raw[o+3]=Math.round(a/4*255)}}
 const hd=Buffer.alloc(13);hd.writeUInt32BE(w,0);hd.writeUInt32BE(h,4);hd[8]=8;hd[9]=6;
 fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))}
