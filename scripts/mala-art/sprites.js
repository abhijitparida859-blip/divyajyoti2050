const _gc=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return _gc.call(this,k,{willReadFrequently:true,...o})};
// Beads, flowers and flames of the Jap Mala looks, painted with Canvas 2D (see README.md).
const mkc=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const h3=(x,y,z)=>{let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,1274126177);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296};
const sm=t=>t*t*t*(t*(t*6-15)+10),mix=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x;
function n3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z);
 return mix(mix(mix(h3(X,Y,Z),h3(X+1,Y,Z),u),mix(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),mix(mix(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),mix(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w)}
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mx3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const GEM=[['#ff9a9a','#dc2626','#6f1414'],['#ffffff','#dfe5ee','#8b96a8'],['#ffc59a','#ea580c','#7c2d12'],['#a8f7c4','#16a34a','#0d3f22'],['#fff3a0','#eab308','#7a4a10'],['#ffffff','#a9d3ff','#3c6db8'],['#aab4ff','#4f46e5','#1b1860'],['#ffd58a','#b45309','#451a03'],['#a9f5e0','#0d9488','#0f4a45']];
const _b={};
function bead(kind,lit=false,gi=0,S=220){const key=kind+lit+(kind=='navaratna'?gi%9:gi%3)+S;if(_b[key])return _b[key];
 const c=mkc(S),g=c.getContext('2d'),im=g.createImageData(S,S),D=im.data,L=[-.45,-.62,.64],sd=gi%3*7.3;
 const rud=kind=='rudraksha';
 const H=(x,y,z)=>{ // height on the sphere, x = along the thread
  if(rud){const a=Math.atan2(y,z)+.32+sd,gr=Math.pow(Math.abs(Math.sin(a*2.5)),.32),f=5.2;
   let r=0,am=.62,q=f;let X=x*.6+y*.8,Y=-y*.48+x*.36+z*.8,Z=x*.71-y*.53-z*.46;for(let o=0;o<3;o++){r+=am*(1-Math.abs(2*n3(X*q+sd,Y*q+3,Z*q)-1)*1.7);am*=.5;q*=2.05;const t=X;X=Y*.8+Z*.6;Y=Z*.8-t*.6;Z=t*.8+Y*.3}
   return cl(gr*1.25-.25)*.62+cl(r)*.55}
  if(kind=='tulasi')return .1*n3(x*3+sd,y*16,z*16)+.05*n3(x*20,y*20,z*20);
  if(kind=='rakta_chandan')return .05*n3(x*2,y*20+sd,z*20);
  if(kind=='kamal_gatta')return .10*n3(x*9+sd,y*9,z*9);
  return 0};
 const P={rudraksha:['#2a0e04','#8d451c','#e2975a'],tulasi:['#6b4c27','#c9a269','#f7e3b8'],rakta_chandan:['#3f0c06','#a5321a','#ee8154'],kamal_gatta:['#130809','#44262c','#94707a'],sphatika:['#4f9ccf','#cdeafc','#ffffff'],navaratna:[GEM[gi%9][2],GEM[gi%9][1],GEM[gi%9][0]]}[kind].map(hex);
 const e=.012;
 for(let j=0;j<S;j++)for(let i=0;i<S;i++){let x=(i+.5)/S*2-1,y=(j+.5)/S*2-1;x*=1.05;y*=1.05;
  let R=1;if(rud){const a=Math.atan2(y,x);R=.955+.05*n3(Math.cos(a)*7+9,Math.sin(a)*7+9,sd)}
  if(kind=='kamal_gatta')y*=1.10;const r=Math.hypot(x,y)/R;if(r>1.012)continue;const rr=Math.min(r,.999),nx=x/R*rr/r||0,ny=y/R*rr/r||0,nz=Math.sqrt(1-rr*rr);
  const h=H(nx,ny,nz),k=rud?1.1:.9;let bx=(H(nx+e,ny,nz)-h)/e*k*.16,by=(H(nx,ny+e,nz)-h)/e*k*.16;
  let ax=nx-bx,ay=ny-by,az=nz;const l=Math.hypot(ax,ay,az);ax/=l;ay/=l;az/=l;
  const d=cl(ax*L[0]+ay*L[1]+az*L[2]),hz=2*(ax*L[0]+ay*L[1]+az*L[2])*az-L[2],sp=Math.pow(cl(hz),rud?16:kind=='sphatika'||kind=='navaratna'?70:34);
  let col;
  if(kind=='sphatika'){const inv=cl(.5+(nx*.5+ny*.7)*.75);col=mx3(P[0],P[1],cl(.25+inv*.9));col=mx3(col,[255,255,255],Math.pow(cl(inv),3)*.75);const rim=Math.pow(rr,7);col=mx3(col,hex('#2f7fb4'),rim*.6)}
  else{const t=cl((rud?.10+h*.62:.42+h*1.6)*(.30+.95*d));col=t<.5?mx3(P[0],P[1],t*2):mx3(P[1],P[2],(t-.5)*2)}
  let s=sp*(rud?.34:kind=='sphatika'?1:kind=='navaratna'?.95:.5);
  if(lit){const t=cl(.35+.75*d);col=[col[0]*1.32+52*t,col[1]*1.26+34*t,col[2]*(kind=='sphatika'?1.05:1.0)+4*t];s+=sp*.4}
  const rimL=Math.pow(cl(1-nz),3)*cl(nx*.5+ny*.6)*.35;
  const o=(j*S+i)*4,A=cl((1.012-r)/.024);
  for(let q=0;q<3;q++)D[o+q]=cl(col[q]+255*s+[120,150,120][q]*rimL,0,255);D[o+3]=255*A}
 g.putImageData(im,0,0);return _b[key]=c}
function dbead(g,x,y,d,ang,kind,lit,gi){const s=bead(kind,lit,gi,d>46?300:d>16?120:48);g.save();g.translate(x,y);
 g.rotate(ang);g.drawImage(s,-d/2,-d/2,d,d);g.restore()}
// glow
const _g={};function glow(g,x,y,r,col,a=1){const k=col;if(!_g[k]){const c=mkc(128),t=c.getContext('2d'),q=t.createRadialGradient(64,64,0,64,64,64);const [R,G,B]=hex(col);[[0,1],[.18,.62],[.42,.24],[.7,.07],[1,0]].forEach(([s,v])=>q.addColorStop(s,`rgba(${R},${G},${B},${v})`));t.fillStyle=q;t.fillRect(0,0,128,128);_g[k]=c}
 g.save();g.globalAlpha*=a;g.globalCompositeOperation=g._add===false?'source-over':'lighter';g.drawImage(_g[k],x-r,y-r,2*r,2*r);g.restore()}
// flame + diya
function flame(g,x,y,h,t=0){const w=h*.42,sw=Math.sin(t*5+x)*w*.18;g.save();g.translate(x,y);
 const f=(k,c0,c1)=>{const q=g.createLinearGradient(0,0,0,-h*k);q.addColorStop(0,c1);q.addColorStop(1,c0);g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w*k,-h*.10*k,-w*.62*k,-h*.55*k,sw*k,-h*k);g.bezierCurveTo(w*.62*k,-h*.55*k,w*k,-h*.10*k,0,0);g.fill()};
 f(1,'#ff8a1f','#ffb43a');f(.78,'#ffd65a','#ffe58a');f(.5,'#fffbe0','#fff6c4');g.restore()}
function diya(g,x,y,w,lit,t=0,cols=['#f2c56b','#a8651f','#5a2d0c']){const h=w*.36;if(lit)glow(g,x,y-w*.35,w*1.5,'#ff9a2e',.55);
 const q=g.createLinearGradient(x-w/2,y,x+w/2,y+h);q.addColorStop(0,cols[0]);q.addColorStop(.55,cols[1]);q.addColorStop(1,cols[2]);g.fillStyle=q;g.beginPath();g.moveTo(x-w/2,y);g.bezierCurveTo(x-w*.42,y+h*1.25,x+w*.42,y+h*1.25,x+w/2,y);g.closePath();g.fill();
 g.fillStyle=lit?'#ffdf94':cols[1];g.beginPath();g.ellipse(x,y,w/2,h*.30,0,0,7);g.fill();g.fillStyle=lit?'#c4701c':'#2c1608';g.beginPath();g.ellipse(x,y+h*.03,w*.39,h*.19,0,0,7);g.fill();if(lit)flame(g,x,y+h*.05,w*.8,t)}
// flowers (top view), S px sprites
const _f={};
function flower(k,v=0,S=150){const key=k+v+S;if(_f[key])return _f[key];const c=mkc(S),g=c.getContext('2d'),R=rng(97+v*31+k.length*7);g.translate(S/2,S/2);const u=S/2;
 const petal=(r0,r1,w,c0,c1,c2,tip=.5,vein=0)=>{const q=g.createLinearGradient(r0,0,r1,0);q.addColorStop(0,c0);q.addColorStop(.55,c1);q.addColorStop(1,c2);g.fillStyle=q;g.beginPath();g.moveTo(r0,0);g.bezierCurveTo(mix(r0,r1,.25),-w,mix(r0,r1,.85),-w*(1.25-tip),r1,0);g.bezierCurveTo(mix(r0,r1,.85),w*(1.25-tip),mix(r0,r1,.25),w,r0,0);g.shadowColor='rgba(30,10,0,.35)';g.shadowBlur=S*.025;g.shadowOffsetY=S*.008;g.fill();g.shadowColor='transparent';if(vein){g.strokeStyle=vein;g.lineWidth=S*.008;g.beginPath();g.moveTo(r0,0);g.lineTo(r1*.93,0);g.stroke()}};
 if(k=='genda'){const pal=v%2?['#e27a00','#ffab1a','#ffd257']:['#c94f00','#f97b10','#ffa840'];
  for(let r=0;r<6;r++){const n=[20,18,15,12,8,5][r],rr=u*[.92,.79,.64,.49,.33,.18][r];for(let i=0;i<n;i++){g.save();g.rotate(i/n*6.283+r*.37+R()*.12);const w=rr*.30+u*.03;petal(rr*.35,rr*(1+R()*.05),w,pal[0],pal[1],pal[2],.05);g.restore()}}}
 if(k=='kamal'){for(let r=0;r<4;r++){const n=[9,8,7,5][r],rr=u*[.97,.80,.60,.42][r];for(let i=0;i<n;i++){g.save();g.rotate(i/n*6.283+r*.35);petal(rr*.1,rr,rr*.27,'#fff0f3',['#f7a3bf','#f58fb1','#f7a9c2','#fbc6d6'][r],['#d63a78','#e0528a','#ea6d9b','#f08fb0'][r],.42,'rgba(190,40,100,.28)');g.restore()}}
  g.fillStyle='#e9b53a';g.beginPath();g.arc(0,0,u*.17,0,7);g.fill();g.fillStyle='#a4741a';for(let i=0;i<8;i++){g.beginPath();g.arc(Math.cos(i*.785)*u*.10,Math.sin(i*.785)*u*.10,u*.022,0,7);g.fill()}}
 if(k=='safed'){for(let i=0;i<5;i++){g.save();g.rotate(i/5*6.283-.3);petal(u*.05,u*.94,u*.37,'#fff6cf','#ffffff','#e9eef2',.12,'rgba(150,160,150,.25)');g.restore()}
  g.fillStyle='#f2c12e';g.beginPath();g.arc(0,0,u*.15,0,7);g.fill();g.fillStyle='#c98a10';g.beginPath();g.arc(u*.03,u*.03,u*.07,0,7);g.fill()}
 if(k=='bel'){g.strokeStyle='#5d7d2c';g.lineWidth=S*.03;g.lineCap='round';g.beginPath();g.moveTo(0,u*.95);g.lineTo(0,u*.18);g.stroke();
  for(const a of [-2.62,-.52,-1.571]){g.save();g.translate(0,u*.2);g.rotate(a);const l=a==-1.571?u*1.14:u*.86;petal(0,l,l*.36,'#2f6b22',v%2?'#4f9a33':'#418a2c','#8ccf5a',.5,'rgba(220,245,180,.65)');g.strokeStyle='rgba(215,240,175,.35)';g.lineWidth=S*.006;for(let q=.25;q<.8;q+=.18)for(const s of [-1,1]){g.beginPath();g.moveTo(l*q,0);g.lineTo(l*(q+.14),s*l*.17);g.stroke()}g.restore()}}
 if(k=='gudhal'){for(let i=0;i<5;i++){g.save();g.rotate(i/5*6.283-.3);petal(u*.04,u*.96,u*.44,'#7d0616','#d3142f','#ff5a5f',.02,'rgba(120,0,20,.35)');g.restore()}g.strokeStyle='#ffd45e';g.lineWidth=S*.03;g.beginPath();g.moveTo(0,0);g.lineTo(u*.5,-u*.32);g.stroke();g.fillStyle='#ffd45e';for(let i=0;i<9;i++){g.beginPath();g.arc(u*(.28+i*.028)+R()*u*.06,-u*(.18+i*.018)-R()*u*.06,u*.035,0,7);g.fill()}}
 if(k=='tulsi'){for(let r=0;r<2;r++)for(let i=0;i<4;i++){g.save();g.rotate(i*1.571+r*.785);petal(0,u*(r?.62:.95),u*(r?.24:.33),'#2c6a2a',r?'#6fb646':'#4b9437',r?'#b4e07a':'#86c653',.4,'rgba(225,250,190,.6)');g.restore()}}
 if(k=='gulab'){for(let r=0;r<5;r++){const n=[6,6,5,4,3][r],rr=u*[.94,.76,.58,.40,.24][r];for(let i=0;i<n;i++){g.save();g.rotate(i/n*6.283+r*.6);petal(rr*.1,rr,rr*.55,'#9c0c3a',['#e4305f','#d92a59','#cf2453','#c11c4b','#a8123f'][r],['#ff8fa8','#ff7f9c','#f96a8b','#ee5279','#d93866'][r],-.05);g.restore()}}}
 if(k=='neel'){for(let i=0;i<5;i++){g.save();g.rotate(i/5*6.283-.3);petal(u*.04,u*.94,u*.40,'#e9ecff',v%2?'#4a5be0':'#3546c4',v%2?'#7d8cf5':'#5f70ea',.08,'rgba(20,20,90,.35)');g.restore()}g.fillStyle='#fff7d0';g.beginPath();g.ellipse(0,0,u*.13,u*.20,.4,0,7);g.fill()}
 return _f[key]=c}
function dfl(g,x,y,d,a,k,v=0,sh=.35){const s=flower(k,v,d>60?260:150);g.save();g.translate(x,y);if(sh){g.shadowColor=`rgba(40,15,0,${sh})`;g.shadowBlur=d*.22;g.shadowOffsetY=d*.16}g.rotate(a);g.drawImage(s,-d/2,-d/2,d,d);g.restore()}
