// Paints every picture of the Jap Mala looks. All sizes are in the page's own units (a phone 390 wide).
const lg=(g,x0,y0,x1,y1,s)=>{const q=g.createLinearGradient(x0,y0,x1,y1);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const rg=(g,x,y,r,s)=>{const q=g.createRadialGradient(x,y,0,x,y,r);s.forEach(([o,c])=>q.addColorStop(o,c));return q};
const rgba=(h,a)=>{const [r,g,b]=hex(h);return `rgba(${r},${g},${b},${a})`};
// Backgrounds: 840 wide (phones see the middle 390), 100 above the page and 640 below; K = pixels per unit
const BW=840,BT=100,BH=640,K=1.6,OX=(BW-390)/2,CX=BW/2;
const bg=f=>{const c=mkc(BW*K,(BT+BH)*K),g=c.getContext('2d');g.scale(K,K);g.translate(0,BT);f(g);return c};
const back=(g,fill)=>{g.fillStyle=fill;g.fillRect(0,-BT,BW,BT+BH)};

function peepal(g,x,y,s,a,c0,c1,vein){g.save();g.translate(x,y);g.rotate(a);g.fillStyle=lg(g,-s*.4,0,s*.5,s,[[0,c0],[1,c1]]);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-s*.12,-s*.10,-s*.62,-s*.02,-s*.50,s*.42);g.bezierCurveTo(-s*.42,s*.75,-s*.10,s*.80,-s*.03,s*1.02);g.quadraticCurveTo(0,s*1.22,s*.05,s*1.40);g.quadraticCurveTo(s*.03,s*1.15,s*.05,s*1.0);g.bezierCurveTo(s*.12,s*.80,s*.42,s*.75,s*.50,s*.42);g.bezierCurveTo(s*.62,-s*.02,s*.12,-s*.10,0,0);g.fill();
 if(vein){g.strokeStyle=vein;g.lineWidth=.8;g.beginPath();g.moveTo(0,-s*.12);g.quadraticCurveTo(s*.02,s*.5,0,s*1.05);for(const q of [.12,.3,.48,.64])for(const k of [-1,1]){g.moveTo(0,s*q);g.quadraticCurveTo(k*s*.22,s*(q+.02),k*s*(.42-.25*Math.abs(q-.3)),s*(q-.03))}g.stroke()}g.restore()}

const tapovan=dark=>bg(g=>{const R=rng(41),P=dark?['#17473f','#0f352f','#0a2622','#061b19']:['#fdf6d3','#d9ebc4','#a6cfa6','#6fa988'];
 back(g,lg(g,0,-BT,0,BH,[[0,P[1]],[.42,P[0]],[.75,P[2]],[1,P[3]]]));
 const sx=dark?OX+252:OX+285,sy=dark?186:60;
 back(g,rg(g,sx,sy,360,dark?[[0,'rgba(190,235,215,.42)'],[.25,'rgba(120,200,175,.20)'],[1,'rgba(120,200,175,0)']]:[[0,'rgba(255,246,196,1)'],[.3,'rgba(255,240,170,.6)'],[1,'rgba(255,240,170,0)']]));
 [[36,8,3.2,.34],[19,17,1.8,.55],[14,30,.8,.85]].forEach(([n,w,bl,al],L)=>{g.save();g.filter=`blur(${bl*K}px)`;const col=dark?['#235c50','#143f37','#08201d'][L]:['#a5caa0','#6d9f7c','#3d6d54'][L];
  for(let i=0;i<n;i++){let x=(i+R()*.8)*BW/n,ww=w*(.7+R()*.6);
   if(L==2){const side=i<7?-1:1,j=i%7;x=side<0?OX+8-j*(30+R()*9)-(j?6:0):OX+384+j*(30+R()*9)+(j?6:0);ww=j%2?15+R()*4:34+R()*6;if(j==1)x+=side*-44}
   const lt=dark?mx3(hex(col),[120,200,170],.16):mx3(hex(col),[255,250,205],.38),dk=mx3(hex(col),dark?[0,12,10]:[30,70,50],.30),rc=c=>`rgba(${c.map(v=>v|0).join()},${al})`;
   g.fillStyle=lg(g,x-ww*.45,0,x+ww*.45,0,x<sx?[[0,rc(dk)],[.55,rgba(col,al)],[1,rc(lt)]]:[[0,rc(lt)],[.45,rgba(col,al)],[1,rc(dk)]]);const b=(R()-.5)*14;
   g.beginPath();g.moveTo(x-ww*.7,BH);g.bezierCurveTo(x-ww*.35,BH*.7,x-ww*.4+b,BH*.3,x-ww*.32,-BT-5);g.lineTo(x+ww*.32,-BT-5);g.bezierCurveTo(x+ww*.4+b,BH*.3,x+ww*.35,BH*.7,x+ww*.8,BH);g.fill();
   if(L<2&&R()>.3){g.strokeStyle=g.fillStyle;g.lineWidth=ww*.35;g.beginPath();const y=R()*BH*.35+20;g.moveTo(x,y+40);g.quadraticCurveTo(x+20,y+10,x+(R()>.5?46:-46),y-16);g.stroke()}}
  g.restore();back(g,lg(g,0,BH*.35,0,BH,[[0,rgba(P[0],0)],[1,rgba(dark?'#1b5247':'#e2f0cf',L==2?0:.38)]]))});
 g.save();g.globalCompositeOperation=dark?'lighter':'soft-light';g.filter=`blur(${7*K}px)`;for(let i=0;i<9;i++){const a=(dark?.95:1.15)+i*.17+R()*.08,l=760,w=.018+R()*.035;g.fillStyle=rg(g,sx,sy,l,[[0,dark?'rgba(150,230,200,.17)':'rgba(255,255,220,.95)'],[.8,'rgba(255,255,220,0)']]);g.beginPath();g.moveTo(sx,sy);g.lineTo(sx+Math.cos(a-w)*l,sy+Math.sin(a-w)*l);g.lineTo(sx+Math.cos(a+w)*l,sy+Math.sin(a+w)*l);g.fill()}g.restore();
 if(dark){glow(g,sx,sy,62,'#cfeedd',.55);g.fillStyle='rgba(250,255,240,.92)';g.beginPath();g.arc(sx,sy,14,0,7);g.fill();g.fillStyle='rgba(170,205,190,.35)';for(const [x,y,r] of [[-4,-3,3.2],[4,2,2.4],[-1,5,2],[5,-5,1.6]]){g.beginPath();g.arc(sx+x,sy+y,r,0,7);g.fill()}}
 // leaves: thin out towards the middle, thick above the page and outside a phone's width
 for(let L=0;L<2;L++){g.save();g.filter=`blur(${(L?.35:3)*K}px)`;for(let i=0;i<(L?560:620);i++){const d=100+R()*(CX-96),x=CX+(R()>.5?1:-1)*d,edge=cl((d-100)/95),low=(L?58:104)*Math.pow(edge,.8)-(1-edge)*40,y=-BT-10+R()*(low+BT+10);const lit=R();const c=dark?(L?['#1d5a43','#0d3428']:['#1a5243','#123d33']):(L?(lit>.45?['#9fce5e','#4f8f3e']:['#5f9f48','#2f6b35']):['#8fbf7a','#5e9a68']);
   peepal(g,x,y,(L?15:20)*(.7+R()*.6),(R()-.5)*1.5,c[0],c[1],L?(dark?'rgba(150,220,180,.16)':'rgba(240,255,200,.5)'):null)}g.restore()}
 for(let i=0;i<260;i++){const x=R()*BW,h=18+R()*42*(cl(Math.abs(x-CX)/195)*.8+.35),y=BH+4;g.strokeStyle=rgba(dark?['#134436','#0c3027','#1d5b45'][i%3]:['#4e8a55','#3b7350','#76ab62'][i%3],.8);g.lineWidth=1.2+R()*2;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(R()-.5)*10,y-h*.6,x+(R()-.5)*34,y-h);g.stroke()}
 g.fillStyle=rg(g,CX,322,170,dark?[[0,'rgba(5,24,22,.55)'],[.6,'rgba(5,24,22,.35)'],[1,'rgba(5,24,22,0)']]:[[0,'rgba(255,253,236,.86)'],[.55,'rgba(255,253,236,.55)'],[1,'rgba(255,253,236,0)']]);g.fillRect(CX-180,140,360,360);
 for(let i=0;i<(dark?100:74);i++){const x=R()*BW,y=60+R()*(BH-90),r=dark?2.6+R()*4:3+R()*7;if(Math.hypot(x-CX,(y-300)*1.1)<105||(y<116&&x>OX&&x<OX+390))continue;glow(g,x,y,r*(dark?2.4:1),dark?'#d8ff8f':'#fffbd6',dark?.75*R()+.2:.55)}
});

// The tower stands at x 118 of the phone, its foot at y 492
const TW={cx:118,top:200,base:492,r0:100,r1:36,tiers:12};
const stambh=(dark,odisha)=>bg(g=>{const R=rng(77),by=TW.base;
 back(g,dark?lg(g,0,-BT,0,by,[[0,'#050b2a'],[.5,'#0c2352'],[.8,'#1c4a78'],[1,'#3f7e95']]):lg(g,0,-BT,0,by,[[0,'#86b2e2'],[.46,'#c9ddf0'],[.76,'#fde3cd'],[1,'#ffc79d']]));
 if(dark){for(let i=0;i<640;i++){const x=R()*BW,y=-BT+R()*(by*.8+BT),r=R(),px=x-OX;if((y<116&&px>0&&px<390)||(px>205&&px<395&&y>150&&y<318))continue;g.fillStyle=`rgba(255,250,230,${.25+r*.7})`;g.beginPath();g.arc(x,y,.4+r*r*1.1,0,7);g.fill();if(r>.95)glow(g,x,y,8,'#dfeaff',.8)}
  g.save();g.filter=`blur(${30*K}px)`;g.globalAlpha=.14;g.strokeStyle='#a9c4ff';g.lineWidth=84;g.beginPath();g.moveTo(OX+140,-BT-20);g.quadraticCurveTo(OX+300,160,OX+470,440);g.stroke();g.restore()}
 else{g.save();g.filter=`blur(${9*K}px)`;for(let i=0;i<26;i++){g.fillStyle=`rgba(255,${238+R()*15|0},${225+R()*25|0},.55)`;g.beginPath();g.ellipse(R()*BW,60+R()*280,50+R()*70,6+R()*10,0,0,7);g.fill()}g.restore();const q=rg(g,OX+330,by-6,220,[[0,'rgba(255,246,205,1)'],[.12,'rgba(255,236,170,.9)'],[1,'rgba(255,210,150,0)']]);g.fillStyle=q;g.fillRect(OX+100,by-240,470,480)}
 [[312,150,.62],[392,118,.45],[246,92,.30],[-70,120,.4],[-150,84,.3],[480,96,.3],[560,132,.4]].forEach(([px,h])=>{const x=px+OX,w=h*odisha.width/odisha.height,c=mkc(w*K*2|0,h*K*2|0),q=c.getContext('2d');q.drawImage(odisha,0,0,c.width,c.height);q.globalCompositeOperation='source-atop';q.fillStyle=rgba(dark?'#123358':'#e9a988',dark?.80:.62);q.fillRect(0,0,c.width,c.height);g.drawImage(c,x-w/2,by-h+4,w,h);if(dark)glow(g,x,by-h*.18,h*.25,'#ff9a3a',.45)});
 g.save();g.filter=`blur(${1.2*K}px)`;for(let i=0;i<125;i++){const x=i*7-5,h=8+R()*16;g.fillStyle=dark?'#0c2740':'#c98f78';g.beginPath();g.ellipse(x,by+2,9,h,0,0,7);g.fill()}g.restore();
 g.fillStyle=dark?lg(g,0,by,0,BH,[[0,'#16355a'],[.12,'#0f2848'],[1,'#070f2a']]):lg(g,0,by,0,BH,[[0,'#f3c9a4'],[.15,'#e9d3c4'],[1,'#c3d4e6']]);g.fillRect(0,by,BW,BH-by);
 for(let i=0;i<100;i++){const y=by+22+Math.pow(R(),1.3)*(BH-by-22);g.strokeStyle=dark?`rgba(150,200,235,${.05+R()*.13})`:`rgba(255,255,255,${.2+R()*.4})`;g.lineWidth=.8+R();const x=R()*BW;g.beginPath();g.moveTo(x,y);g.lineTo(x+20+R()*60,y);g.stroke()}
});

// 0..240 wide, y 150..515 of the page
const tower=dark=>{const k=2,c=mkc(240*k,365*k),g=c.getContext('2d');g.scale(k,k);g.translate(0,-150);
 const {cx,top,base,r0,r1,tiers}=TW,S=dark?['#0d1830','#3d5274','#7f95b3','#a9bbd0']:['#9a6a4a','#d7a67c','#f6dcb8','#fff3dc'],R=rng(9);
 const hh=(base-top)/tiers,cyl=(x0,x1)=>lg(g,x0,0,x1,0,[[0,S[0]],[.22,S[1]],[.48,S[2]],[.72,S[1]],[1,S[0]]]);
 for(let i=0;i<3;i++){const w=r0+18-i*6,y=base+14-i*8;g.fillStyle=cyl(cx-w,cx+w);g.fillRect(cx-w,y-4,w*2,11);g.fillStyle=rgba(S[3],.35);g.fillRect(cx-w,y-4,w*2,1.4)}
 for(let i=0;i<tiers;i++){const y1=base-i*hh,y0=y1-hh,a=mix(r0,r1,i/tiers)*.86,b=mix(r0,r1,(i+1)/tiers)*.86;
  const q=(i+1)%3==0,cr=mix(r0,r1,(i+.12)/tiers),ch=q?6.5:3.6;
  g.fillStyle=cyl(cx-cr,cx+cr);g.beginPath();g.ellipse(cx,y1-1,cr,cr*.13,0,0,Math.PI);g.lineTo(cx-cr,y1-ch);g.ellipse(cx,y1-ch,cr,cr*.13,0,Math.PI,0,true);g.fill();
  g.fillStyle=cyl(cx-cr*1.15,cx+cr*1.15);g.beginPath();g.ellipse(cx,y1-ch,cr,cr*.13,0,0,7);g.fill();g.strokeStyle=rgba(S[3],q?.8:.45);g.lineWidth=q?1.2:.7;g.beginPath();g.ellipse(cx,y1-ch,cr,cr*.13,0,0,Math.PI);g.stroke();
  g.fillStyle=cyl(cx-a,cx+a);g.beginPath();g.moveTo(cx-a,y1-ch);g.lineTo(cx-b,y0);g.lineTo(cx+b,y0);g.lineTo(cx+a,y1-ch);g.ellipse(cx,y1-ch,a,a*.13,0,0,Math.PI);g.fill();
  for(let m=0;m<7;m++){const an=((m+.5)/7-.5)*2.7,x=cx+Math.sin(an)*(a+b)/2*.97,w=Math.cos(an)*a*.17;if(w<1.5)continue;g.fillStyle=rgba(S[0],.55);g.beginPath();g.moveTo(x-w/2,y1-6);g.lineTo(x-w/2,y1-hh*.52);g.quadraticCurveTo(x,y1-hh*.86,x+w/2,y1-hh*.52);g.lineTo(x+w/2,y1-6);g.fill();g.strokeStyle=rgba(S[3],.28);g.lineWidth=.7;g.stroke()}}
 g.fillStyle=cyl(cx-36,cx+36);g.beginPath();g.ellipse(cx,top-3,37,8,0,0,7);g.fill();for(let i=-5;i<=5;i++){g.fillStyle=lg(g,cx+i*6-4,0,cx+i*6+4,0,[[0,S[0]],[.5,S[2]],[1,S[0]]]);g.beginPath();g.ellipse(cx+i*6,top-11,4.2,8,0,0,7);g.fill()}
 g.fillStyle=lg(g,cx-14,0,cx+14,0,[[0,'#8a5210'],[.4,'#ffe28a'],[1,'#a8650f']]);g.beginPath();g.ellipse(cx,top-26,13,9,0,0,7);g.fill();g.fillRect(cx-5,top-38,10,8);g.beginPath();g.ellipse(cx,top-38,10,3,0,0,7);g.fill();
 for(let i=0;i<900;i++){const y=top+R()*(base-top),w=mix(r1,r0,(y-top)/(base-top))*.84;g.fillStyle=R()>.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.07)';g.fillRect(cx+(R()*2-1)*w,y,1.5,1)}
 return c};

const PY=338,PR=166; // middle and radius of the brass plate
const pushp=dark=>bg(g=>{const R=rng(12);back(g,dark?lg(g,0,-BT,0,BH,[[0,'#3a0f22'],[.55,'#571631'],[1,'#2a0a19']]):lg(g,0,-BT,0,BH,[[0,'#fff3df'],[.55,'#fffaf0'],[1,'#fdeedd']]));
 g.save();g.filter=`blur(${12*K}px)`;for(let i=0;i<24;i++){g.strokeStyle=dark?(i%2?'rgba(255,120,150,.10)':'rgba(20,0,10,.35)'):(i%2?'rgba(255,255,255,.9)':'rgba(235,190,150,.28)');g.lineWidth=12+R()*18;const x=R()*BW*1.2-60;g.beginPath();g.moveTo(x,-BT-20);g.bezierCurveTo(x+80,BH*.3,x-90,BH*.6,x+60,BH+20);g.stroke()}g.restore();
 g.save();g.translate(CX,PY);g.strokeStyle=dark?'rgba(255,205,150,.34)':'rgba(214,96,60,.34)';g.lineWidth=1.2;for(let i=0;i<24;i++){g.save();g.rotate(i/24*6.283);g.beginPath();g.moveTo(178,0);g.bezierCurveTo(186,-20,206,-14,214,0);g.bezierCurveTo(206,14,186,20,178,0);g.stroke();g.beginPath();g.moveTo(184,0);g.lineTo(203,0);g.stroke();g.fillStyle=dark?'rgba(255,215,160,.6)':'rgba(214,96,60,.55)';g.beginPath();g.arc(219,0,1.8,0,7);g.fill();g.rotate(6.283/48);g.beginPath();g.arc(188,0,1.5,0,7);g.fill();g.restore()}g.restore();
 g.fillStyle=dark?rg(g,CX,PY,300,[[0,'rgba(255,170,90,.28)'],[1,'rgba(255,170,90,0)']]):rg(g,CX,PY,300,[[0,'rgba(255,214,140,.55)'],[1,'rgba(255,214,140,0)']]);g.fillRect(CX-300,PY-300,600,600)});
const plate=()=>{const k=2,c=mkc(420*k),g=c.getContext('2d');g.scale(k,k);g.translate(210,204);const R=PR;g.save();g.shadowColor='rgba(70,30,5,.5)';g.shadowBlur=30*k;g.shadowOffsetY=16*k;g.fillStyle='#b8791f';g.beginPath();g.arc(0,0,R,0,7);g.fill();g.restore();
 const cone=(r,s)=>{const q=g.createConicGradient(-2.2,0,0);s.forEach((x,i)=>q.addColorStop(i/(s.length-1),x));g.fillStyle=q;g.beginPath();g.arc(0,0,r,0,7);g.fill()};
 cone(R,['#fff0b4','#d99a35','#8d5512','#e5ad48','#ffeaa0','#c98527','#83500f','#e9b653','#fff0b4']);cone(R-4,['#d99c3a','#a56c1e','#d59a3e','#f6d47e','#c98c30','#986019','#d3973a','#f9da8b','#d99c3a']);
 cone(R-19,['#fbdf93','#dba548','#b9802b','#dcab50','#fae093','#d79f42','#b17827','#dba94e','#fbdf93']);g.fillStyle=rg(g,-40,-60,R,[[0,'rgba(255,246,205,.55)'],[.6,'rgba(255,225,140,.10)'],[1,'rgba(120,60,0,.20)']]);g.beginPath();g.arc(0,0,R-19,0,7);g.fill();
 g.strokeStyle='rgba(110,60,8,.42)';g.lineWidth=.8;for(const r of [R-20,R-22.5,66]){g.beginPath();g.arc(0,0,r,0,7);g.stroke()}return c};

const garland=()=>{const k=2,c=mkc(130*k,44*k),g=c.getContext('2d');g.scale(k,k);for(let i=0;i<=13;i++){const u=i/13;for(const o of [-130,0,130])dfl(g,o+u*130,9+Math.sin(u*Math.PI)*12,13.5,i,'genda',i%2,.3)}for(const x of [0,130])for(let i=0;i<2;i++)dfl(g,x,15+i*11,12.5,i,i?'gulab':'genda',i%2,.3);return c};
const garlandSide=()=>{const k=2,c=mkc(18*k,124*k),g=c.getContext('2d');g.scale(k,k);for(let i=0;i<9;i++)dfl(g,9,10+i*12,13,i,i==8?'gulab':'genda',i%2,.3);return c};
const lamp=()=>{const k=3,c=mkc(110*k,90*k),g=c.getContext('2d');g.scale(k,k);diya(g,55,62,34,true,.3);return c};
const flameImg=()=>{const c=mkc(48,96),g=c.getContext('2d');flame(g,24,94,90,0);return c};
const tasselImg=()=>{const s=80,c=mkc(80,104),g=c.getContext('2d');g.translate(40,2);const p=['#ffcf5a','#d98a12','#8a3d08'];g.fillStyle=lg(g,-s*.3,0,s*.3,0,[[0,p[2]],[.45,p[0]],[1,p[1]]]);g.beginPath();g.ellipse(0,s*.12,s*.20,s*.16,0,0,7);g.fill();g.strokeStyle='#7a1f10';g.lineWidth=s*.09;g.beginPath();g.moveTo(-s*.17,s*.30);g.lineTo(s*.17,s*.30);g.stroke();for(let i=0;i<26;i++){const u=i/25*2-1;g.strokeStyle=[p[0],p[1],p[2],p[1]][i%4];g.lineWidth=s*.035;g.beginPath();g.moveTo(u*s*.15,s*.32);g.quadraticCurveTo(u*s*.30,s*.7,u*s*.34+Math.sin(i*9)*s*.03,s*(1.15+.05*Math.sin(i*5)));g.stroke()}return c};

// One row not counted, one row counted; three different beads (nine gems)
const beads=kind=>{const n=kind=='navaratna'?9:3,S=kind=='navaratna'?128:168,c=mkc(S*n,S*2),g=c.getContext('2d');for(let i=0;i<n;i++)for(let l=0;l<2;l++)g.drawImage(bead(kind,!!l,i,S*1.5|0),i*S+2,l*S+2,S-4,S-4);return c};
const FLOWERS=['genda','kamal','safed','bel','gudhal','tulsi','gulab','neel'];
const flowers=()=>{const S=112,c=mkc(S*FLOWERS.length,S*2),g=c.getContext('2d');FLOWERS.forEach((k,i)=>{for(let v=0;v<2;v++)dfl(g,(i+.5)*S,(v+.5)*S-6,88,0,k,v,.42)});return c};

async function paintAll(odishaUrl){const im=new Image();im.src=odishaUrl;await im.decode();const o={},w=(n,c,q=.82)=>{o[n]=c.toDataURL('image/webp',q)};
 for(const d of [1,0]){const m=d?'dark':'light';w(`bg-tapovan-${m}`,tapovan(!!d),.72);w(`bg-stambh-${m}`,stambh(!!d,im),.74);w(`bg-pushp-${m}`,pushp(!!d),.74);w(`tower-${m}`,tower(!!d),.84)}
 for(const k of ['rudraksha','tulasi','sphatika','kamal_gatta','rakta_chandan','navaratna'])w(`beads-${k}`,beads(k),.84);
 w('plate',plate(),.84);w('flowers',flowers(),.88);w('garland',garland(),.86);w('garland-side',garlandSide(),.86);w('diya',lamp(),.86);w('flame',flameImg(),.9);w('tassel',tasselImg(),.9);return o}
