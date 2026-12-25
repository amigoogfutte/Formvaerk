/* ---------- geometri ---------- */
let garb=[];
const G=o=>{if(o)garb.push(o);return o};
function gc(){for(const o of garb){try{o.delete()}catch(e){}}garb=[];}
function seg(r){const L={low:1.6,normal:0.7,high:0.3}[P.quality]||0.7;return Math.max(16,Math.min(192,Math.round(2*Math.PI*Math.abs(r)/L)));}

// Skarpe hjørnepunkter for rektangel og linjeprofil (bruges til hjørne-afrunding).
function cornerPts(p){
 if(p.type==='poly')return (p.pts||[]).map(q=>[N(q[0]),N(q[1])]);
 if(p.type!=='rect')return null;
 const w=Math.abs(N(p.w))/2,h=Math.abs(N(p.h))/2,a=N(p.a)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=N(p.x),y=N(p.y);
 return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]);
}
const CRW=new WeakMap();
function hasCr(p){return p.cr&&Object.values(p.cr).some(v=>N(v)>0);}
function roundPoly(pts,rads,kinds,warn){
 const n=pts.length,out=[];
 for(let i=0;i<n;i++){
  let r=N(rads[i]);const P=pts[i];if(!(r>0)){out.push(P);continue;}
  const A=pts[(i-1+n)%n],B=pts[(i+1)%n],la=Math.hypot(A[0]-P[0],A[1]-P[1]),lb=Math.hypot(B[0]-P[0],B[1]-P[1]);
  if(la<1e-9||lb<1e-9){out.push(P);continue;}
  const da=[(A[0]-P[0])/la,(A[1]-P[1])/la],db=[(B[0]-P[0])/lb,(B[1]-P[1])/lb];
  const th=Math.acos(Math.max(-1,Math.min(1,da[0]*db[0]+da[1]*db[1])));
  if(th<1e-3||th>Math.PI-1e-3){out.push(P);continue;}
  const ch=kinds&&kinds[i]==='chamfer';let t=ch?r:r/Math.tan(th/2);const tm=Math.min(la,lb)*0.499;if(t>tm){t=tm;r=t*Math.tan(th/2);if(warn)warn.push(i);}
  const T1=[P[0]+da[0]*t,P[1]+da[1]*t],T2=[P[0]+db[0]*t,P[1]+db[1]*t];
  if(ch){out.push(T1,T2);continue;}
  let bx=da[0]+db[0],by=da[1]+db[1];const bl=Math.hypot(bx,by);bx/=bl;by/=bl;
  const cd=r/Math.sin(th/2),C=[P[0]+bx*cd,P[1]+by*cd];
  const a1=Math.atan2(T1[1]-C[1],T1[0]-C[0]);let sw=Math.atan2(T2[1]-C[1],T2[0]-C[0])-a1;
  while(sw>Math.PI)sw-=2*Math.PI;while(sw<-Math.PI)sw+=2*Math.PI;
  const k=Math.max(2,Math.ceil(seg(r)*Math.abs(sw)/(2*Math.PI)));
  for(let j=0;j<=k;j++){const g=a1+sw*j/k;out.push([C[0]+r*Math.cos(g),C[1]+r*Math.sin(g)]);}
 }
 return out;
}
function profileCS(p){
 if((p.type==='rect'||p.type==='poly')&&hasCr(p)){const pts=cornerPts(p);if(!pts||pts.length<3)return null;
  const base=p.type==='rect'?Math.max(0,N(p.r)):0,rads=pts.map((_,i)=>p.cr[i]!=null&&N(p.cr[i])>0?N(p.cr[i]):base),kinds=pts.map((_,i)=>p.ct&&p.ct[i]),warn=[];
  const out=G(new W.CrossSection([roundPoly(pts,rads,kinds,warn)],'NonZero'));CRW.set(p._owner||p,warn);return out;}
 const C=W.CrossSection, x=N(p.x), y=N(p.y);
 switch(p.type){
  case 'rect':{const w=Math.abs(N(p.w)),h=Math.abs(N(p.h));if(!(w>0&&h>0))return null;const r=Math.max(0,Math.min(N(p.r),w/2-0.001,h/2-0.001));
   let c=r>0.01?G(G(C.square([w-2*r,h-2*r],true)).offset(r,'Round',2,seg(r))):G(C.square([w,h],true));if(N(p.a))c=G(c.rotate(N(p.a)));return G(c.translate([x,y]));}
  case 'circle':{const d=Math.abs(N(p.d));if(!(d>0))return null;return G(G(C.circle(d/2,seg(d/2))).translate([x,y]));}
  case 'polygon':{const d=Math.abs(N(p.d)),n=Math.max(3,Math.round(N(p.n)||6));if(!(d>0))return null;return G(G(G(C.circle(d/2,n)).rotate(N(p.a))).translate([x,y]));}
  case 'slot':{const L=Math.abs(N(p.len)),w=Math.abs(N(p.w));if(!(w>0))return null;const s=seg(w/2);
   return G(G(G(G(C.hull([G(C.circle(w/2,s)),G(G(C.circle(w/2,s)).translate([L,0]))])).translate([-L/2,0])).rotate(N(p.a))).translate([x,y]));}
  case 'poly':{if(!p.pts||p.pts.length<3)return null;return G(new C([p.pts.map(q=>[N(q[0]),N(q[1])])],'NonZero'));}
 }
 return null;
}
function sketchCS(profiles){
 let s=null,h=null;
 for(const p of profiles){const c=profileCS(p);if(!c)continue;if(p.hole)h=h?G(h.add(c)):c;else s=s?G(s.add(c)):c;}
 if(!s)return null;
 return h?G(s.subtract(h)):s;
}
function frameMat(fr){const {u,v,n,o}=fr;return [u[0],u[1],u[2],0, v[0],v[1],v[2],0, n[0],n[1],n[2],0, o[0],o[1],o[2],1];}
function frameInv(fr){const {u,v,n,o}=fr;return [u[0],v[0],n[0],0, u[1],v[1],n[1],0, u[2],v[2],n[2],0, -v3.dot(u,o),-v3.dot(v,o),-v3.dot(n,o),1];}
function planeXf(m,plane,off,frame){m=G(m.translate([0,0,N(off)]));if(plane==='F'){if(!frame)throw new Error('Skitsen mangler sin flade');return G(m.transform(frameMat(frame)));}if(plane==='XZ')m=G(m.rotate([90,0,0]));else if(plane==='YZ')m=G(m.rotate([90,0,90]));return m;}
function p2w(plane,u,v,off,fr){if(plane==='F'&&fr){const {u:a,v:b,n,o}=fr;return [0,1,2].map(i=>o[i]+a[i]*u+b[i]*v+n[i]*off);}return plane==='XY'?[u,v,off]:plane==='XZ'?[u,-off,v]:[off,u,v];}
function axisRot(axis,deg){return axis==='x'?[deg,0,0]:axis==='y'?[0,deg,0]:[0,0,deg];}
function apply(body,tool,op){
 if(!body)return op==='join'?tool:null;
 if(op==='cut')return G(body.subtract(tool));
 if(op==='intersect')return G(body.intersect(tool));
 return G(body.add(tool));
}
function projectBody(body,plane,frame){let m=body;if(plane==='F'){if(!frame)return [];m=G(m.transform(frameInv(frame)));}else if(plane==='XZ')m=G(m.rotate([-90,0,0]));else if(plane==='YZ')m=G(G(m.rotate([0,0,-90])).rotate([-90,0,0]));return G(m.project()).toPolygons();}

function edgeMods(fid,alt){ // alt: tag også dem med, der venter (se 03b-foelg.js)
 let m=null;const end=endIdx();
 P.features.forEach((x,i)=>{if(i>=end||x.off||x.type!=='fillet'||x.ref!==fid)return;const r=Math.abs(N(x.size));if(!(r>0))return;const v={r,t:x.kind},top=x.top&&(alt||!skarpSide(fid,'top')),bot=x.bottom&&(alt||!skarpSide(fid,'bot'));if(!top&&!bot&&!x.vertical)return;m=m||{};if(top)m.top=v;if(bot)m.bot=v;if(x.vertical)m.v=v;});
 return m;
}
function vertRound(cs,v){
 if(!v)return cs;const r=v.r,j=v.t==='chamfer'?'Square':'Round',s=seg(r);
 let c=G(G(cs.offset(-r,j,2,s)).offset(r,j,2,s));c=G(G(c.offset(r,j,2,s)).offset(-r,j,2,s));
 if(c.isEmpty())throw new Error('Afrundingen er for stor til formen');return c;
}
// Afrunding/affasning af top- og bundkanter: profilen ekstruderes i lag, og hvert lag skubbes
// indad langs hjørnernes vinkelhalveringslinje, så siden følger en kvartcirkel (eller en ret linje).
function bandPts(e,bottom){
 if(!e)return [];const r=e.r,n=e.t==='chamfer'?1:Math.max(4,Math.round(seg(r)/4)),o=[];
 for(let k=0;k<=n;k++){const f=Math.PI/2*k/n;o.push(e.t==='chamfer'?[r*k/n,r*(1-k/n)]:[r-r*Math.cos(f),r-r*Math.sin(f)]);}
 return bottom?o:o.reverse();
}
// Kan omridset rykkes d mm ind, uden at det forsvinder eller falder fra hinanden?
function kanRykkes(cs,d){if(!(d>0))return true;const c=G(cs.offset(-d*0.998,'Miter',4));return !c.isEmpty()&&c.toPolygons().filter(p=>area2(p)>0).length===cs.toPolygons().filter(p=>area2(p)>0).length&&c.toPolygons().length===cs.toPolygons().length;}
// Største afrunding, som kanten kan få (bruges når den ønskede er for stor).
function maxKant(cs,h){let lo=0,hi=h;for(let i=0;i<16;i++){const m=(lo+hi)/2;if(kanRykkes(cs,m))lo=m;else hi=m;}return Math.floor(Math.min(lo,h)*0.995*100)/100;}
function roundedExtrude(cs,h,mods){
 if(!mods)return G(cs.extrude(h));
 const rt=mods.top?mods.top.r:0,rb=mods.bot?mods.bot.r:0;
 if(rt>h+1e-9||rb>h+1e-9)throw new Error('Afrundingen ('+fmt(Math.max(rt,rb),2)+' mm) er større end emnets tykkelse ('+fmt(h,2)+' mm)');
 cs=vertRound(cs,mods.v);
 if(!rt&&!rb)return G(cs.extrude(h));
 // Indrykning i højden z: den største af bund- og topafrunding. Overlapper de (fx 3+3 mm på 5 mm), mødes de i en pæn overgang.
 const band=(e,q)=>{if(!e||q>=e.r)return 0;return e.t==='chamfer'?e.r-q:e.r-Math.sqrt(Math.max(0,e.r*e.r-(e.r-q)*(e.r-q)));};
 const dz=z=>Math.max(band(mods.bot,z),band(mods.top,h-z));
 const zs=new Set([0,h]);
 for(const [z] of bandPts(mods.bot,true))if(z<=h)zs.add(z);
 for(const [z] of bandPts(mods.top,false))if(h-z>=0)zs.add(h-z);
 if(rt+rb>h){const lo=Math.max(0,h-rt),hi=Math.min(h,rb);for(let k=0;k<=24;k++)zs.add(lo+(hi-lo)*k/24);}
 const Z=[...zs].sort((x,y)=>x-y).filter((z,i,a)=>i===0||z-a[i-1]>1e-6).map(z=>[z,dz(z)]);
 const dmax=Math.max(...Z.map(q=>q[1]));if(!kanRykkes(cs,dmax))throw new Error('Afrundingen ('+fmt(Math.max(rt,rb),2)+' mm) er for stor til formens bredde');
 const N=Z.length-1;
 const key=(x,y)=>Math.round(x*1e5)+','+Math.round(y*1e5),mit=new Map();
 for(const poly of cs.toPolygons()){
  const n=poly.length;if(n<3)continue;const nr=[];
  for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;nr.push([-dy/l,dx/l]);}
  for(let i=0;i<n;i++){const p=nr[(i-1+n)%n],c=nr[i],d=Math.max(0.2,1+p[0]*c[0]+p[1]*c[1]);mit.set(key(poly[i][0],poly[i][1]),[(p[0]+c[0])/d,(p[1]+c[1])/d]);}
 }
 let miss=0;
 const m=G(G(cs.extrude(1,N-1)).warp(v=>{const k=Math.max(0,Math.min(N,Math.round(v[2]*N)));const [z,d]=Z[k];const mv=mit.get(key(v[0],v[1]));if(mv&&d){v[0]+=mv[0]*d;v[1]+=mv[1]*d;}else if(!mv)miss++;v[2]=z;}));
 if(m.isEmpty()||!(m.volume()>0))throw new Error('Afrundingen er for stor til formen');
 return G(m.simplify(1e-3));
}
/* ---- flader: find en plan flade på emnet ud fra et punkt og en normal ---- */
const v3={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm:a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]}};
function frameOf(n){const a=Math.abs(n[2])<0.9?[0,0,1]:[1,0,0];const u=v3.norm(v3.cross(n,a));return [u,v3.cross(n,u)];}
const area2=pl=>{let a=0;for(let i=0;i<pl.length;i++){const p=pl[i],q=pl[(i+1)%pl.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
function inPoly(poly,[x,y]){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[e,f]=poly[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c;}return c;}
// Finder fladens præcise retning ud fra alle trekanter i fladen (de største tæller mest),
// så en tynd, skæv trekant under musen ikke giver en skæv flade.
function refineNormal(pos,stride,idx,n0,seed){
 const P3=i=>[pos[i*stride],pos[i*stride+1],pos[i*stride+2]];let acc=[0,0,0];
 for(let pass=0;pass<2;pass++){
  acc=[0,0,0];const n=v3.norm(n0),d=v3.dot(n,seed);
  for(let t=0;t<idx.length;t+=3){const A=P3(idx[t]),B=P3(idx[t+1]),C=P3(idx[t+2]);
   const cr=v3.cross(v3.sub(B,A),v3.sub(C,A)),l=Math.hypot(...cr);if(l<1e-12)continue;
   if(v3.dot(cr,n)/l<0.995)continue;
   const tol=0.02+0.03*pass;if(Math.abs(v3.dot(A,n)-d)>tol||Math.abs(v3.dot(B,n)-d)>tol||Math.abs(v3.dot(C,n)-d)>tol)continue;
   acc=[acc[0]+cr[0],acc[1]+cr[1],acc[2]+cr[2]];}
  if(Math.hypot(...acc)>0)n0=v3.norm(acc);
 }
 let n=v3.norm(n0).map(c=>Math.abs(c)<2e-4?0:c);n=v3.norm(n);
 return n.map(c=>Math.round(c*1e7)/1e7);
}
// Skitseplan ud fra et punkt og en normal: lodret akse følger verdens Z, hvor det kan lade sig gøre.
function sketchFrame(n,p){
 n=v3.norm(n);let v,u;
 if(Math.abs(n[2])<0.99){v=v3.norm(v3.sub([0,0,1],n.map(c=>c*n[2])));u=v3.cross(v,n);}
 else{u=v3.norm(v3.sub([1,0,0],n.map(c=>c*n[0])));v=v3.cross(n,u);}
 const rd=a=>a.map(c=>Math.round(c*1e7)/1e7),d=v3.dot(n,p);
 return {u:rd(u),v:rd(v),n:rd(n),o:rd(n.map(c=>c*d))};
}
function faceRegion(pos,stride,idx,f){
 const n=v3.norm(f.n),o=f.seed,d=v3.dot(n,o),[u,v]=frameOf(n),tol=1e-3*Math.max(1,Math.abs(d)/100);
 const P3=i=>[pos[i*stride],pos[i*stride+1],pos[i*stride+2]],pr=p=>{const w=v3.sub(p,o);return [v3.dot(w,u),v3.dot(w,v)];};
 const tris=[];
 for(let t=0;t<idx.length;t+=3){const A=P3(idx[t]),B=P3(idx[t+1]),C=P3(idx[t+2]);
  if(Math.abs(v3.dot(A,n)-d)>tol||Math.abs(v3.dot(B,n)-d)>tol||Math.abs(v3.dot(C,n)-d)>tol)continue;
  const cr=v3.cross(v3.sub(B,A),v3.sub(C,A));if(v3.dot(cr,n)<=0)continue;
  tris.push([pr(A),pr(B),pr(C)]);}
 if(!tris.length)throw new Error('Fladen findes ikke længere, fordi emnet er ændret');
 const parts=G(new W.CrossSection(tris,'NonZero')).decompose().map(G);
 const part=parts.find(pt=>{const pl=pt.toPolygons();let c=false;for(const q of pl)if(inPoly(q,[0,0]))c=!c;return c;})||parts.find(pt=>pt.toPolygons().some(q=>inPoly(q,[0,0])));
 if(!part)throw new Error('Fladen findes ikke længere, fordi emnet er ændret');
 const fills=(f.fills||[]).map(pr);
 const loops=part.toPolygons().map(pl=>{const hole=area2(pl)<0;return {pl,hole,filled:hole&&fills.some(q=>inPoly(pl,q))};});
 const cs=G(new W.CrossSection(loops.filter(l=>!l.filled).map(l=>l.pl),'NonZero'));
 return {cs,u,v,n,o,loops,area:cs.area()};
}
// Trekantnettet har kun 7 cifre. Hjørnerne flyttes hen, hvor emnets sider præcist er, så der ikke bliver hårfine trin i siden.
function præcis(cs,body,fr){
 const pkt=new Map(),k=(x,y)=>x+'_'+y;for(const pl of G(G(body.transform(frameInv(fr))).slice(-0.004)).toPolygons())for(const q of pl){const n=k(Math.round(q[0]*1e3),Math.round(q[1]*1e3)),l=pkt.get(n);if(l)l.push(q);else pkt.set(n,[q]);}
 let n=0;const ud=cs.toPolygons().map(pl=>pl.map(q=>{const x=Math.round(q[0]*1e3),y=Math.round(q[1]*1e3);let b=q,d=1e-5;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const p of pkt.get(k(x+i,y+j))||[]){const e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<d){d=e;b=p;}}if(b!==q)n++;return b;}));
 return n?G(new W.CrossSection(ud,'NonZero')):cs;
}
function pullTool(f,body){
 if(!body)throw new Error('Der er ikke noget emne endnu');
 const mesh=body.getMesh(),nf=Object.assign({},f,{n:refineNormal(mesh.vertProperties,mesh.numProp,mesh.triVerts,f.n,f.seed)}),fr=faceRegion(mesh.vertProperties,mesh.numProp,mesh.triVerts,nf);
 const dist=N(f.dist);if(!dist)throw new Error('Afstanden må ikke være 0');fr.cs=præcis(fr.cs,body,fr);const a=Math.abs(dist),e=0.01;
 const cut=f.op==='cut'||((!f.op||f.op==='auto')&&dist<0);
 // Ved skæring gøres fladen en anelse større, så der ikke står papirtynde vægge tilbage langs kanterne.
 const reg=cut?G(fr.cs.offset(0.02,'Miter',2)):fr.cs;
 let m=G(reg.extrude(a+(cut?2*e:e)));m=G(m.translate([0,0,dist>0?-e:-a]));
 const {u,v,n,o}=fr;m=G(m.transform([u[0],u[1],u[2],0, v[0],v[1],v[2],0, n[0],n[1],n[2],0, o[0],o[1],o[2],1]));
 R.pull[f.id]={u,v,n,o,loops:fr.loops,fr};
 return m;
}
/* ---- tekst ---- */
const FONTS={},FONTP={};
function getFont(name){
 if(FONTS[name])return FONTS[name];
 if(!FONTP[name])FONTP[name]=fetch('lib/fonts/'+name+'.json').then(r=>r.json()).then(j=>{FONTS[name]=new Font(j);schedule();}).catch(()=>{delete FONTP[name];toast('Skrifttypen kunne ikke hentes');});
 return null;
}
function textCS(f){
 const font=getFont(f.font||'sans-fed');if(!font)throw new Error('vent');
 const txt=String(f.text||'').trim();if(!txt)throw new Error('Skriv en tekst');
 const size=Math.abs(N(f.size))||6;let cs=null;
 for(const sh of font.generateShapes(txt,size)){
  const ex=sh.extractPoints(8),polys=[ex.shape,...ex.holes].map(a=>a.map(p=>[p.x,p.y])).filter(a=>a.length>2);
  if(!polys.length)continue;const c=G(new W.CrossSection(polys,'EvenOdd'));cs=cs?G(cs.add(c)):c;
 }
 if(!cs||cs.isEmpty())throw new Error('Teksten har ingen tegn, der kan laves');
 const b=cs.bounds();cs=G(cs.translate([-(b.min[0]+b.max[0])/2,-(b.min[1]+b.max[1])/2]));
 if(N(f.rot))cs=G(cs.rotate(N(f.rot)));
 return G(cs.translate([N(f.du),N(f.dv)]));
}
// Bogstavernes præcise kurver til CAD-filen: [[yderkant, hul, hul …], …] og teksten midte.
function tekstBaner(f){
 const font=getFont(f.font||'sans-fed');if(!font)throw new Error('vent');const size=Math.abs(N(f.size))||6,k=s=>s.curves.map(c=>(c.v3?[c.v0,c.v1,c.v2,c.v3]:c.v0?[c.v0,c.v1,c.v2]:[c.v1,c.v2]).flatMap(p=>[p.x,p.y]));
 const b=[Infinity,Infinity,-Infinity,-Infinity],l=font.generateShapes(String(f.text||'').trim(),size).map(sh=>{for(const p of sh.extractPoints(8).shape){b[0]=Math.min(b[0],p.x);b[1]=Math.min(b[1],p.y);b[2]=Math.max(b[2],p.x);b[3]=Math.max(b[3],p.y);}return [k(sh),...sh.holes.map(k)];});
 return {l,c:[(b[0]+b[2])/2,(b[1]+b[3])/2]};
}
function textTool(f){
 const cs=textCS(f),dep=Math.abs(N(f.depth))||0.5,cut=f.mode!=='emboss';
 const z0=cut?-dep:-Math.min(0.6,dep),z1=cut?0.8:dep;
 let m=G(G(cs.extrude(z1-z0)).translate([0,0,z0]));
 if(f.wrap){
  const w=f.wrap,R0=Math.abs(N(f.radius))||w.R,a=w.a,e1=w.e1,e2=v3.cross(a,e1),c=w.c;
  if(!(R0>0))throw new Error('Radius mangler');
  m=G(m.refineToLength(Math.max(0.2,Math.min(1,R0*0.04))));
  m=G(m.warp(v=>{const th=v[0]/R0,r=R0+v[2],cs_=Math.cos(th),sn=Math.sin(th),ax=v[1];
   const x=c[0]+a[0]*ax+(e1[0]*cs_+e2[0]*sn)*r,y=c[1]+a[1]*ax+(e1[1]*cs_+e2[1]*sn)*r,z=c[2]+a[2]*ax+(e1[2]*cs_+e2[2]*sn)*r;v[0]=x;v[1]=y;v[2]=z;}));
  return m;
 }
 if(!f.frame)throw new Error('Teksten mangler en flade');
 return G(m.transform(frameMat(f.frame)));
}
/* ---- forbind (loft) ---- */
function sketchBasis(sk){
 const off=N(sk.offset);
 if(sk.plane==='F'&&sk.frame){const fr=sk.frame;return {o:fr.o.map((c,i)=>c+fr.n[i]*off),u:fr.u,v:fr.v,n:fr.n};}
 if(sk.plane==='XZ')return {o:[0,-off,0],u:[1,0,0],v:[0,0,1],n:[0,-1,0]};
 if(sk.plane==='YZ')return {o:[off,0,0],u:[0,1,0],v:[0,0,1],n:[1,0,0]};
 return {o:[0,0,off],u:[1,0,0],v:[0,1,0],n:[0,0,1]};
}
function outerLoop(cs){let best=null,ba=0;for(const pl of cs.toPolygons()){const a=area2(pl);if(a>ba){ba=a;best=pl;}}return best;}
function resample(pl,n){
 const L=[0];for(let i=1;i<=pl.length;i++){const a=pl[i-1],b=pl[i%pl.length];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}
 const tot=L[L.length-1],out=[];let j=0;
 for(let k=0;k<n;k++){const t=tot*k/n;while(L[j+1]<t)j++;const a=pl[j],b=pl[(j+1)%pl.length],f=(t-L[j])/((L[j+1]-L[j])||1);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}
 return out;
}
function centroid(pl){let a=0,x=0,y=0;for(let i=0;i<pl.length;i++){const p=pl[i],q=pl[(i+1)%pl.length],c=p[0]*q[1]-q[0]*p[1];a+=c;x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c;}a/=2;return Math.abs(a)<1e-12?pl[0]:[x/(6*a),y/(6*a)];}
const bez=(P,t)=>{const m=1-t;return [0,1,2].map(i=>m*m*m*P[0][i]+3*m*m*t*P[1][i]+3*m*t*t*P[2][i]+t*t*t*P[3][i]);};
const bezD=(P,t)=>{const m=1-t;return v3.norm([0,1,2].map(i=>3*m*m*(P[1][i]-P[0][i])+6*m*t*(P[2][i]-P[1][i])+3*t*t*(P[3][i]-P[2][i])));};
function rotAxis(v,k,ang){const c=Math.cos(ang),s=Math.sin(ang),kv=v3.cross(k,v),kd=v3.dot(k,v);return [0,1,2].map(i=>v[i]*c+kv[i]*s+k[i]*kd*(1-c));}
function loftSetup(f){
 const A=feat(f.a),B=feat(f.b);
 if(!A||A.type!=='sketch'||!B||B.type!=='sketch')throw new Error('Vælg to tegninger');
 if(A.id===B.id)throw new Error('Vælg to forskellige tegninger');
 const ca=R.cs[A.id],cb=R.cs[B.id];if(!ca||!cb)throw new Error('En af tegningerne er tom eller ligger efter dette trin');
 const la=outerLoop(ca),lb=outerLoop(cb);if(!la||!lb)throw new Error('Tegningerne skal have en lukket form');
 const ba=sketchBasis(A),bb=sketchBasis(B),w=(b,p)=>[0,1,2].map(i=>b.o[i]+b.u[i]*p[0]+b.v[i]*p[1]);
 const gA=centroid(la),gB=centroid(lb),cA=w(ba,gA),cB=w(bb,gB),dv=v3.sub(cB,cA),dist=Math.hypot(...dv);
 if(dist<1e-6)throw new Error('Tegningerne ligger oven i hinanden');
 // Skitser på en flade: løbet går ud af fladen og ind i den anden flade. Ellers følger det retningen mellem skitserne.
 const dA=A.plane==='F'?ba.n:(v3.dot(ba.n,dv)>=0?ba.n:ba.n.map(c=>-c)),dB=B.plane==='F'?bb.n.map(c=>-c):(v3.dot(bb.n,dv)>=0?bb.n:bb.n.map(c=>-c));
 const l1=f.l1===''||f.l1==null?dist*0.4:Math.max(0,N(f.l1)),l2=f.l2===''||f.l2==null?dist*0.4:Math.max(0,N(f.l2)),mv=[N(f.mx),N(f.my),N(f.mz)];
 const Pc=[cA,cA.map((c,i)=>c+dA[i]*l1+mv[i]),cB.map((c,i)=>c-dB[i]*l2+mv[i]),cB];
 return {A,B,la,lb,ba,bb,gA,gB,Pc,w};
}
function loftTool(f){
 const S=loftSetup(f),NP=96,M=Math.max(24,Math.min(120,Math.round(Math.hypot(...v3.sub(S.Pc[3],S.Pc[0]))/0.8)));
 // rammer langs løbet (parallel transport) fra skitse 1
 let U=S.ba.u.slice(),V=S.ba.v.slice(),T=bezD(S.Pc,0);
 const tA=v3.norm(S.Pc[1][0]===S.Pc[0][0]&&S.Pc[1][1]===S.Pc[0][1]&&S.Pc[1][2]===S.Pc[0][2]?v3.sub(S.Pc[3],S.Pc[0]):T);T=tA;
 const frames=[{C:S.Pc[0],U,V}];
 for(let k=1;k<=M;k++){const t=k/M,Tn=bezD(S.Pc,t),ax=v3.cross(T,Tn),sl=Math.hypot(...ax);
  if(sl>1e-9){const ang=Math.atan2(sl,v3.dot(T,Tn)),kk=ax.map(c=>c/sl);U=rotAxis(U,kk,ang);V=rotAxis(V,kk,ang);}
  T=Tn;frames.push({C:bez(S.Pc,t),U,V});}
 // skitse 2 udtrykt i den sidste ramme
 const fe=frames[M],toW=p=>S.w(S.bb,p),A2=resample(S.la,NP).map(p=>[p[0]-S.gA[0],p[1]-S.gA[1]]);
 let B2=resample(S.lb,NP).map(p=>{const q=v3.sub(toW(p),S.Pc[3]);return [v3.dot(q,fe.U),v3.dot(q,fe.V)];});
 if(Math.sign(area2(A2))!==Math.sign(area2(B2)))B2.reverse();
 let bs=0,bd=Infinity;for(let sft=0;sft<NP;sft++){let d=0;for(let i=0;i<NP;i+=2){const a=A2[i],b=B2[(i+sft)%NP];d+=(a[0]-b[0])**2+(a[1]-b[1])**2;}if(d<bd){bd=d;bs=sft;}}
 B2=B2.map((_,i)=>B2[(i+bs)%NP]);
 const tw=N(f.tw)*Math.PI/180,pos=new Float32Array((M+1)*NP*3);
 for(let k=0;k<=M;k++){const s=k/M,fr=frames[k],ang=tw*s,ca=Math.cos(ang),sa=Math.sin(ang),cb=Math.cos(ang-tw),sb=Math.sin(ang-tw),e=s*s*(3-2*s);
  for(let i=0;i<NP;i++){const a=A2[i],b=B2[i],x=(a[0]*ca-a[1]*sa)*(1-e)+(b[0]*cb-b[1]*sb)*e,y=(a[0]*sa+a[1]*ca)*(1-e)+(b[0]*sb+b[1]*cb)*e;
   const o=(k*NP+i)*3;for(let c=0;c<3;c++)pos[o+c]=fr.C[c]+fr.U[c]*x+fr.V[c]*y;}}
 const tri=[];
 for(let k=0;k<M;k++)for(let i=0;i<NP;i++){const a=k*NP+i,b=k*NP+(i+1)%NP,c=(k+1)*NP+i,d=(k+1)*NP+(i+1)%NP;tri.push(a,b,d,a,d,c);}
 const capA=THREE.ShapeUtils.triangulateShape(A2.map(p=>new THREE.Vector2(p[0],p[1])),[]),capB=THREE.ShapeUtils.triangulateShape(B2.map(p=>new THREE.Vector2(p[0],p[1])),[]);
 const sgn=area2(A2)>0;
 for(const [a,b,c] of capA){if(sgn)tri.push(a,c,b);else tri.push(a,b,c);}
 for(const [a,b,c] of capB){const o=M*NP;if(sgn)tri.push(o+a,o+b,o+c);else tri.push(o+a,o+c,o+b);}
 let idx=new Uint32Array(tri);
 const mk=ix=>G(new W.Manifold(new W.Mesh({numProp:3,vertProperties:pos,triVerts:ix})));
 let m;try{m=mk(idx);}catch(e){m=null;}
 if(!m||m.isEmpty()){throw new Error('Overgangen krydser sig selv – ret løbet eller formerne');}
 if(m.volume()<0){for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}m=mk(idx);}
 R.loftPath[f.id]=Array.from({length:41},(_,k)=>bez(S.Pc,k/40));
 return m;
}
function rækkevidde(body,sk){const b=body.boundingBox();let m=0;for(const v of [...b.min,...b.max])m=Math.max(m,Math.abs(v));return m*2+Math.abs(N(sk.offset))+(sk.frame?Math.hypot(...sk.frame.o):0)+10;}
function makeTool(f,body){
 const M=W.Manifold;
 switch(f.type){
  case 'extrude':case 'revolve':{
   const sk=feat(f.sketch);if(!sk||sk.type!=='sketch')throw new Error('Vælg en tegning');
   const cs=f.type==='extrude'&&R.cs[sk.id]?trinProfil(f,sk):R.cs[sk.id];if(!cs)throw new Error('Tegningen er tom, eller den ligger efter dette trin');
   if(f.type==='extrude'){
    if(f.op==='cut'&&f.ext==='all'){if(!body)throw new Error('Der er ikke noget emne at skære i endnu');const L=rækkevidde(body,sk);return planeXf(G(G(cs.extrude(2*L)).translate([0,0,-L])),sk.plane,sk.offset,sk.frame);}
    const d=N(f.dist);if(!d)throw new Error('Højden må ikke være 0');const a=Math.abs(d);
    let m=roundedExtrude(cs,a,edgeMods(f.id));const rev=(f.dir==='reverse')!==(d<0);
    const st=N(f.start);
    if(f.dir==='sym')m=G(m.translate([0,0,-a/2]));
    else if(st&&st<a){m=G(roundedExtrude(cs,a-st,edgeMods(f.id)).translate([0,0,rev?-a:st]));}
    else if(rev)m=G(m.translate([0,0,-a]));
    return planeXf(m,sk.plane,sk.offset,sk.frame);
   }
   const ang=Math.max(-360,Math.min(360,N(f.angle)||360)),om=f.ax==='u';let pc=om?G(cs.rotate(-90)):cs,b=pc.bounds();const vendt=b.max[0]<=1e-6;if(vendt){pc=G(pc.mirror([1,0]));b=pc.bounds();}
   if(b.min[0]<-1e-6)throw new Error('Tegningen krydser aksen, den skal drejes om. Flyt den helt over på den ene side.');
   let m=G(pc.revolve(Math.max(8,Math.round(seg(Math.max(Math.abs(b.max[0]),1))*Math.abs(ang)/360)),Math.abs(ang)));
   if(m.isEmpty())throw new Error('Tegningen skal ligge ved siden af aksen');
   if(ang<0)m=G(m.mirror([0,1,0]));
   if(vendt)m=G(m.rotate([0,0,180]));
   m=G(m.rotate([-90,0,0]));if(om)m=G(m.rotate([0,0,90]));return planeXf(m,sk.plane,sk.offset,sk.frame);
  }
  case 'pull':return pullTool(f,body);
  case 'text':return textTool(f);
  case 'loft':return loftTool(f);
  case 'box':{const w=Math.abs(N(f.w)),d=Math.abs(N(f.d)),h=Math.abs(N(f.h));if(!(w&&d&&h))throw new Error('Målene skal være større end 0');const em=edgeMods(f.id);
   const cr=udenHjørner(f.id,f,-1).cr||{};if(!em&&!hasCr({cr}))return G(G(M.cube([w,d,h],!!f.center)).translate([N(f.x),N(f.y),N(f.z)+(f.center==='xy'?h/2:0)]));
   const bcs=profileCS({type:'rect',x:f.center?0:w/2,y:f.center?0:d/2,w,h:d,r:0,a:0,cr,ct:f.ct||{},_owner:f});
   let m=roundedExtrude(bcs,h,em);if(f.center===true)m=G(m.translate([0,0,-h/2]));return G(m.translate([N(f.x),N(f.y),N(f.z)]));}
  case 'cyl':{const r1=Math.abs(N(f.d))/2,r2=Math.abs(N(f.d2===''||f.d2==null?f.d:f.d2))/2,h=Math.abs(N(f.h));if(!h||(!r1&&!r2))throw new Error('Målene skal være større end 0');
   const em=edgeMods(f.id);if(em&&Math.abs(r1-r2)>1e-9)throw new Error('Kun lige cylindre kan få runde kanter (samme diameter i top og bund)');
   let m=em?roundedExtrude(G(W.CrossSection.circle(r1,seg(r1))),h,{top:em.top,bot:em.bot}):G(M.cylinder(h,r1,r2,seg(Math.max(r1,r2))));if(f.axis==='x')m=G(m.rotate([0,90,0]));else if(f.axis==='y')m=G(m.rotate([-90,0,0]));return G(m.translate([N(f.x),N(f.y),N(f.z)]));}
  case 'sphere':{const r=Math.abs(N(f.d))/2;if(!r)throw new Error('Diameteren skal være større end 0');return G(G(M.sphere(r,seg(r))).translate([N(f.x),N(f.y),N(f.z)]));}
  case 'hole':{
   const r=Math.abs(N(f.d))/2;if(!r)throw new Error('Diameteren skal være større end 0');
   const off=N(f.offset),dep=f.through?(body?(()=>{const b=body.boundingBox();return Math.hypot(b.max[0]-b.min[0],b.max[1]-b.min[1],b.max[2]-b.min[2])*2+2})():100):Math.abs(N(f.depth));if(!dep)throw new Error('Dybden skal være større end 0');
   const s=seg(Math.max(r,N(f.csk)/2,N(f.cb)/2));
   let m=G(G(M.cylinder(dep+0.05,r,r,s)).translate([0,0,-dep]));
   const ck=Math.abs(N(f.csk))/2;if(ck>r){const hc=ck-r;m=G(m.add(G(G(M.cylinder(hc+0.05,r,ck+0.05,s)).translate([0,0,-hc]))));}
   const cb=Math.abs(N(f.cb))/2,cbd=Math.abs(N(f.cbd));if(cb>r&&cbd>0){m=G(m.add(G(G(M.cylinder(cbd+0.05,cb,cb,s)).translate([0,0,-cbd]))));}
   m=G(m.translate([N(f.u),N(f.v),0]));return planeXf(m,f.plane,f.plane==='F'?0:off,f.frame);
  }
 }
 return null;
}

