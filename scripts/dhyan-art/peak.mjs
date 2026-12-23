import {save} from './png.mjs';import {Worker,isMainThread,workerData} from 'node:worker_threads';
const W=2160,H=1860,F=3075,HZ=1845; // horizon row
const P=new Uint8Array(512);{let s=7;const a=[...Array(256).keys()];for(let i=255;i>0;i--){s=(s*16807)%2147483647;const j=s%(i+1);[a[i],a[j]]=[a[j],a[i]]}for(let i=0;i<512;i++)P[i]=a[i&255]}
const R=new Float32Array(256).map((_,i)=>P[i]/255);
let dx=0,dz=0;
function noise(x,z){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fz*fz*fz*(fz*(fz*6-15)+10),du=30*fx*fx*(fx*(fx-2)+1),dv=30*fz*fz*(fz*(fz-2)+1);
 const X=ix&255,Z=iz&255,a=R[P[X+P[Z]]],b=R[P[X+1+P[Z]]],c=R[P[X+P[Z+1]]],d=R[P[X+1+P[Z+1]]];const k1=b-a,k2=c-a,k3=a-b-c+d;dx=du*(k1+k3*v);dz=dv*(k2+k3*u);return a+k1*u+k2*v+k3*u*v}
function fbm(x,z,o){let a=0,b=1,ax=0,az=0;for(let i=0;i<o;i++){const n=noise(x,z);ax+=dx;az+=dz;a+=b*n/(1+ax*ax+az*az);b*=.5;const t=1.6*x-1.2*z;z=1.2*x+1.6*z;x=t}return a}
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function h(x,z,o){const px=x-.12,pz=z-9.6,ca=.83,sa=.56,u=Math.abs(px*ca+pz*sa),v=Math.abs(-px*sa+pz*ca);
 const d=.55*Math.max(u,v)+.45*Math.hypot(px,pz);const q=Math.max(0,1-d/3.0);
 const f=fbm(x*.62+3.1,z*.62+1.7,o);
 let y=3.35*(1.18*q-.18*q*q*q)*(.93+.10*f)+.30*q*(f-.5);y+=.05*Math.sin(y*17)*Math.min(1,q*2);
 const flank=.95*sm(.6,3.4,Math.abs(px))*sm(6.4,8.6,z);y+=flank*(.25+1.15*f);
 y+=.42*sm(4.6,7.5,z)*f+ .16*sm(4.2,5.2,z)-.1*(1-sm(4.0,4.6,z));
 return y}
const L=[-.62,.30,-.72];{const m=Math.hypot(...L);for(let i=0;i<3;i++)L[i]/=m}
const N=2,sab=isMainThread?new SharedArrayBuffer(W*H*16):workerData.sab,id=isMainThread?-1:workerData.id,buf=new Float32Array(sab),cam=.16;
if(id>=0)for(let c=id;c<W;c+=N){const rx=(c-W/2)/F;let tStart=4.1;
 for(let r=Math.min(H-1,HZ);r>=0;r--){const ry=(HZ-r)/F;let t=tStart,hit=false;
  for(let i=0;i<420&&t<15;i++){const y=cam+ry*t,d=y-h(rx*t,t,5);if(d<.002*t){hit=true;break}t+=Math.max(.006,d*.32)}
  if(!hit){break}
  tStart=Math.max(4.1,t-.04);
  const x=rx*t,z=t,y=cam+ry*t,e=.0016*t,hx=h(x+e,z,11)-h(x-e,z,11),hz=h(x,z+e,11)-h(x,z-e,11);
  let nx=-hx,ny=2*e,nz=-hz;const m=Math.hypot(nx,ny,nz);nx/=m;ny/=m;nz/=m;
  let sh=1;for(let s=.03,i=0;i<34&&s<3.2;i++){const yy=y+L[1]*s+.01,dd=yy-h(x+L[0]*s,z+L[2]*s,5);sh=Math.min(sh,9*dd/s+.15);if(sh<0){sh=0;break}s+=Math.max(.03,Math.min(.25,dd))}sh=Math.max(0,Math.min(1,sh));
  const lam=Math.max(0,nx*L[0]+ny*L[1]+nz*L[2]),n1=noise(x*9,z*9+y*3),str=noise(y*26+n1*1.2,x*1.3);
  const snow=sm(.34,.62,ny+.22*(n1-.5)+.20*sm(1.0,2.8,y)-.16*(str-.5))*sm(.42,1.05,y+.35*(n1-.5));
  const rk=.62+.55*str*.6+.25*n1;let ar=.245*rk,ag=.19*rk,ab=.20*rk;
  const low=1-sm(.1,.7,y);ar=ar*(1-low*.35);ag=ag*(1-low*.2);
  ar+=(.93-ar)*snow;ag+=(.94-ag)*snow;ab+=(.98-ab)*snow;
  const amb=.62+.38*ny,k=lam*sh*1.45;
  let cr=ar*(k*1.0+amb*.22),cg=ag*(k*.60+amb*.24),cb=ab*(k*.42+amb*.46);
  const fog=(1-Math.exp(-Math.max(0,t-5)*.045))*(1-.55*sm(.3,2.4,y))+.34*Math.exp(-Math.max(0,y)*5.5)*sm(4.5,8,t);
  cr+=(.80-cr)*fog;cg+=(.55-cg)*fog;cb+=(.68-cb)*fog;
  const tm=v=>Math.pow(Math.min(1,v*(1.05)/(1+.18*v)),1/1.75);
  const p=(r*W+c)*4;buf[p]=tm(cr);buf[p+1]=tm(cg);buf[p+2]=tm(cb);buf[p+3]=1}}
if(isMainThread){let k=0;for(let i=0;i<N;i++)new Worker(new URL(import.meta.url),{workerData:{sab,id:i},argv:process.argv.slice(2)}).on('exit',()=>{if(++k===N){save(process.argv[2],W,H,buf);console.log('peak ok')}})}
