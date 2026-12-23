import {save} from './png.mjs';import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
// orthographic; 1 unit = S px; image centre x = 0
const W=1620,H=1935,S=1012.5,Y0=1.62,PIT=.14,cp=Math.cos(PIT),sp=Math.sin(PIT);
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const ell=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k0=Math.hypot(x/a,y/b,z/c),k1=Math.hypot(x/a/a,y/b/b,z/c/c);return k1<1e-6?-Math.min(a,b,c):k0*(k0-1)/k1};
const cap=(x,y,z,A,B,r1,r2)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];let h=(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz);h=Math.max(0,Math.min(1,h));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(r1+(r2-r1)*h)};
function body(X,y,z){const x=Math.sqrt(X*X+.0005);
 // torso
 let d=ell(x,y,z,0,.88,0,.205,.20,.125);
 d=smin(d,ell(x,y,z,.105,.93,.055,.115,.085,.075),.07);
 d=smin(d,ell(x,y,z,0,.62,.005,.148,.21,.108),.12);
 d=smin(d,ell(x,y,z,0,.36,-.01,.215,.15,.15),.14);
 // neck, head
 d=smin(d,cap(x,y,z,[0,1.02,-.015],[0,1.17,.0],.066,.057),.07);
 d=smin(d,cap(x,y,z,[0,1.045,-.03],[.19,.99,-.02],.05,.055),.09);
 let hd=ell(x,y,z,0,1.315,.005,.112,.135,.128);hd=smin(hd,ell(x,y,z,0,1.235,.03,.082,.085,.09),.07);
 hd=smin(hd,cap(x,y,z,[0,1.315,.125],[0,1.268,.147],.010,.017),.028); // nose
 hd=smin(hd,ell(x,y,z,.034,1.308,.112,.026,.013,.014),.018); // lids
 hd=smin(hd,ell(x,y,z,0,1.225,.121,.030,.009,.012),.016); // lips
 hd=smin(hd,ell(x,y,z,.116,1.295,-.005,.014,.036,.022),.014); // ear
 hd=smin(hd,ell(x,y,z,0,1.36,-.03,.118,.11,.125),.03);
 hd=smin(hd,ell(x,y,z,0,1.485,-.03,.058,.052,.058),.028); // jata
 d=smin(d,hd,.045);
 // arms
 d=smin(d,ell(x,y,z,.232,.965,-.01,.078,.075,.075),.07);
 d=smin(d,cap(x,y,z,[.255,.95,-.01],[.345,.655,-.01],.058,.045),.05);
 let f=cap(x,y,z,[.345,.655,-.01],[.47,.385,.27],.046,.030);
 f=smin(f,ell(x,y,z,.495,.345,.325,.040,.026,.055),.04);
 f=smin(f,cap(x,y,z,[.50,.345,.36],[.525,.318,.42],.013,.009),.018);
 f=smin(f,cap(x,y,z,[.478,.36,.36],[.482,.382,.405],.011,.009),.014);
 d=smin(d,f,.05);
 // legs
 let g=cap(x,y,z,[.13,.27,.02],[.50,.225,.26],.118,.082);
 d=smin(d,g,.09);
 const s1=cap(X,y,z,[.50,.21,.26],[-.10,.185,.40],.078,.050),s2=cap(X,y,z,[-.50,.21,.26],[.12,.255,.39],.078,.048);
 d=smin(d,s1,.045);d=smin(d,s2,.035);
 d=smin(d,ell(X,y,z,.215,.272,.36,.085,.036,.045),.04);
 d=smin(d,ell(X,y,z,-.20,.17,.41,.085,.036,.045),.04);
 return d}
function petals(x,y,z){let d=9;for(const [n,r,y0,ph,len,tilt] of [[14,.55,.055,0,.16,.8],[14,.48,.10,.5,.14,1.1],[16,.60,-.02,.5,.17,.42]]){
  const a=Math.atan2(x,z),st=2*Math.PI/n,k=Math.round(a/st-ph)+ph,b=k*st,cx=Math.cos(b),sx=Math.sin(b);
  const lx=x*cx-z*sx,lz=x*sx+z*cx-r,ly=y-y0,ct=Math.cos(tilt),s=Math.sin(tilt);const u=lz*ct+ly*s,v=-lz*s+ly*ct;
  const w=.105*Math.max(.12,1-Math.pow(Math.abs((u+.02)/len),2.4));
  d=Math.min(d,ell(lx,v+Math.pow(lx/.105,2)*-.03,u,0,0,0,Math.max(.02,w),.018,len)*.55)}
 return Math.min(d,ell(x,y,z,0,.06,0,.56,.075,.52))}
const N=3,sab=isMainThread?new SharedArrayBuffer(W*H*16):workerData.sab,id=isMainThread?-1:workerData.id,buf=new Float32Array(sab);
const mapB=(x,y,z)=>body(x,y,z);
function nrm(f,x,y,z,e=.0012){let a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);const m=Math.hypot(a,b,c)||1;return[a/m,b/m,c/m]}
const mode=process.argv[3]||'glass';
if(id>=0)for(let r=id;r<H;r+=N)for(let c=0;c<W;c++){const sx=(c-W/2)/S,sy=Y0-r/S;
 // ray: origin on plane, dir = (0,-sp,-cp)
 let t=0,hit=0;const oy=sy*cp+1.5*sp,oz=-sy*sp+1.5*cp; const by=.6*(1-cp)+0; const f=(px,py,pz)=>{const b=py<.36?petals(px,py,pz):9;if(py<-.02)return b;const a=body(px,py,pz);return a<b?a:b};
 if(Math.abs(sx)>.8||(sy>.55&&Math.abs(sx)>.48)||(sy>1.08&&Math.abs(sx)>.22))continue;
 let x=sx,y,z,d,md=9;for(let i=0;i<110&&t<2.8;i++){y=oy-sp*t;z=oz-cp*t;d=f(x,y,z);md=Math.min(md,d);if(d<.0009){hit=1;break}t+=d*.85}
 if(!hit)continue;
 const isB=body(x,y,z)<petals(x,y,z)+.0005;const n=nrm(isB?body:petals,x,y,z);
 const vx=0,vy=sp,vz=cp,nv=Math.max(0,n[1]*vy+n[2]*vz);
 const lig=(a,b,e)=>{const m=Math.hypot(a,b,e);return Math.max(0,(n[0]*a+n[1]*b+n[2]*e)/m)};
 const key=lig(-.5,.75,.6),back=lig(.8,.25,-.45),back2=lig(-.85,.2,-.4),fr=Math.pow(1-nv,2.3);
 let ao=1;for(let i=1;i<=4;i++){const q=.035*i;ao-=(q-Math.max(0,f(x+n[0]*q,y+n[1]*q,z+n[2]*q)))*(2.6/i)}ao=Math.max(.15,Math.min(1,ao));
 const hl=(a,b,e,p)=>{const hx=a,hy=b+vy,hz=e+vz,m=Math.hypot(hx,hy,hz);return Math.pow(Math.max(0,(n[0]*hx+n[1]*hy+n[2]*hz)/m),p)};
 const spec=hl(-.42,.63,.5,60);
 let R,G,B,A=1;
 if(isB){ // translucent body: deep indigo inside, light at the rim, warm light from the heart
  const hz=Math.exp(-((x*x)*9+(y-.86)*(y-.86)*7)),cor=ao;
  const sq=spec*(y>1.1?.12:.30);R=.045+.10*key*cor+.60*fr+.20*back2+.34*hz*nv+sq;G=.07+.15*key*cor+.86*fr+.34*back+.17*hz*nv+sq;B=.20+.27*key*cor+1.05*fr+.46*back+.26*back2+.06*hz*nv+sq;
  const dk=.45+.55*ao;R*=dk;G*=dk;B*=dk}
 else{const tip=Math.min(1,Math.max(0,(Math.hypot(x,z)-.42)/.42));const k=(.42+1.0*key)*(.35+.65*ao)+.45*fr;R=(.98-.02*tip)*k+.4*spec;G=(.72-.34*tip)*k+.35*spec;B=(.66-.06*tip)*k+.35*spec;R+=.10*back2;B+=.15*back}
 const p=(r*W+c)*4,g=v=>Math.pow(Math.min(1,v),.86);buf[p]=g(R);buf[p+1]=g(G);buf[p+2]=g(B);buf[p+3]=A}
if(isMainThread){let k=0;for(let i=0;i<N;i++)new Worker(new URL(import.meta.url),{workerData:{sab,id:i},argv:process.argv.slice(2)}).on('exit',()=>{if(++k===N){save(process.argv[2],W,H,buf);console.log('yogi ok')}})}
