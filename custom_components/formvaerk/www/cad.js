// Samlet af src/build.py – ret i src/cad/, ikke her.
import {OcctKernel} from './lib/occt/index.js';
/* Bygger emnet én gang til med rigtige flader (plan, cylinder, kegle, kugle, spline) i CAD-kernen OpenCascade.
   Appens egen visning er lavet af trekanter. En STEP-fil skal have rigtige flader, ellers kan andre
   tegneprogrammer ikke vælge et hul som et hul eller en runding som en runding.
   Hvert trin sammenlignes med trekantmodellen. Passer rumfang og ydermål ikke, bruges trekantmodellen
   til netop det trin, så filen altid viser det samme emne som på skærmen. */
const N=v=>{const n=typeof v==='number'?v:parseFloat(String(v??'').replace(',','.'));return Number.isFinite(n)?n:0;};
const V=(x,y,z=0)=>({x,y,z}),VA=a=>({x:a[0],y:a[1],z:a[2]});
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>{const l=len(a)||1;return a.map(c=>c/l);};
const area2=pl=>{let a=0;for(let i=0;i<pl.length;i++){const p=pl[i],q=pl[(i+1)%pl.length];a+=p[0]*q[1]-q[0]*p[1];}return a/2;};
const inPoly=(poly,[x,y])=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[e,f]=poly[j];if((b>y)!==(f>y)&&x<(e-a)*(y-b)/(f-b)+a)c=!c;}return c;};
const TAU=2*Math.PI;

/* ---------- omrids: en liste af stykker – l: linje, a: bue gennem tre punkter, o: hel cirkel, b: bezier ---------- */
const lige=(a,b)=>({t:'l',a,b}),længde2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function hjørner(pts,rads,kinds,lodret){
 pts=pts.filter((p,i)=>længde2(p,pts[(i+1)%pts.length])>1e-7);const n=pts.length,P=[];
 for(let i=0;i<n;i++){
  const C=pts[i],A=pts[(i-1+n)%n],B=pts[(i+1)%n],la=længde2(A,C),lb=længde2(B,C),da=[(A[0]-C[0])/la,(A[1]-C[1])/la],db=[(B[0]-C[0])/lb,(B[1]-C[1])/lb];
  const th=Math.acos(Math.max(-1,Math.min(1,da[0]*db[0]+da[1]*db[1])));let r=N(rads[i]),ch=kinds&&kinds[i]==='chamfer';
  if(th>Math.PI-1e-3||th<1e-3){P.push({ind:C,ud:C});continue;}
  if(lodret){ // "lodrette hjørner" rundes ens hele vejen; skrå hjørner får samme bredde som i appens egen model
   if(lodret.t==='chamfer'){if(r>0)throw new Error('hjørner');ch=true;r=(lodret.r/Math.sin(th/2)-lodret.r)/Math.cos(th/2);}
   else{if(ch&&r>0)throw new Error('hjørner');r=Math.max(r,lodret.r);}
  }
  if(!(r>0)){P.push({ind:C,ud:C});continue;}
  let t=ch?r:r/Math.tan(th/2);const m=Math.min(la,lb)/2;if(t>m*0.998){t=m;if(!ch)r=t*Math.tan(th/2);}
  const T1=[C[0]+da[0]*t,C[1]+da[1]*t],T2=[C[0]+db[0]*t,C[1]+db[1]*t];if(ch){P.push({ind:T1,ud:T2,l:true});continue;}
  const bx=da[0]+db[0],by=da[1]+db[1],bl=Math.hypot(bx,by),cd=r/Math.sin(th/2)-r;P.push({ind:T1,ud:T2,m:[C[0]+bx/bl*cd,C[1]+by/bl*cd]});
 }
 const S=[];for(let i=0;i<n;i++){const p=P[i],q=P[(i+1)%n];if(p.m)S.push({t:'a',a:p.ind,m:p.m,b:p.ud});else if(p.l)S.push(lige(p.ind,p.ud));if(længde2(p.ud,q.ind)>1e-6)S.push(lige(p.ud,q.ind));else q.ind=p.ud;}
 // Når to buer mødes, skal de have præcis samme endepunkt.
 for(let i=0;i<S.length;i++)S[(i+1)%S.length].a=S[i].b;return S;
}
const drejet=(p,pts)=>{const a=N(p.a)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),x=N(p.x),y=N(p.y);return pts.map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]);};
function omrids(p,lodret){
 const cr=p.cr||{},ct=p.ct||{};
 switch(p.type){
  case 'rect':{const w=Math.abs(N(p.w))/2,h=Math.abs(N(p.h))/2;if(!(w>0&&h>0))return null;const base=Math.max(0,N(p.r)),har=Object.values(cr).some(v=>N(v)>0),b=har?base:base>0.01?Math.min(base,w,h):0;
   return hjørner(drejet(p,[[-w,-h],[w,-h],[w,h],[-w,h]]),[0,1,2,3].map(i=>N(cr[i])>0?N(cr[i]):b),ct,lodret);}
  case 'poly':{const pts=(p.pts||[]).map(q=>[N(q[0]),N(q[1])]);return pts.length<3?null:hjørner(pts,pts.map((_,i)=>N(cr[i])),ct,lodret);}
  case 'polygon':{const d=Math.abs(N(p.d)),n=Math.max(3,Math.round(N(p.n)||6));if(!(d>0))return null;const pts=drejet(p,Array.from({length:n},(_,i)=>[d/2*Math.cos(TAU*i/n),d/2*Math.sin(TAU*i/n)]));return hjørner(pts,pts.map(()=>0),null,lodret);}
  case 'circle':{const d=Math.abs(N(p.d));return d>0?[{t:'o',c:[N(p.x),N(p.y)],r:d/2}]:null;}
  case 'slot':{const L=Math.abs(N(p.len)),r=Math.abs(N(p.w))/2;if(!(r>0))return null;if(L<1e-9)return [{t:'o',c:[N(p.x),N(p.y)],r}];
   const [a,b,c,d,m1,m2]=drejet(p,[[-L/2,-r],[L/2,-r],[L/2,r],[-L/2,r],[L/2+r,0],[-L/2-r,0]]);return [lige(a,b),{t:'a',a:b,m:m1,b:c},lige(c,d),{t:'a',a:d,m:m2,b:a}];}
 }
 return null;
}
// Punkter langs omridset, til at afgøre hvad der ligger inde i hvad.
function punkter(S){
 const o=[];for(const s of S){
  if(s.t==='o'){for(let i=0;i<64;i++)o.push([s.c[0]+s.r*Math.cos(TAU*i/64),s.c[1]+s.r*Math.sin(TAU*i/64)]);}
  else if(s.t==='l')o.push(s.a);
  else if(s.t==='a'){const [cx,cy,r,a0,sw]=bue(s);for(let i=0;i<16;i++)o.push([cx+r*Math.cos(a0+sw*i/16),cy+r*Math.sin(a0+sw*i/16)]);}
  else for(let i=0;i<8;i++)o.push(bezier(s.p,i/8));
 }return o;
}
function bue(s){const [ax,ay]=s.a,[bx,by]=s.m,[cx,cy]=s.b,d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by)),A=ax*ax+ay*ay,B=bx*bx+by*by,C=cx*cx+cy*cy,ux=(A*(by-cy)+B*(cy-ay)+C*(ay-by))/d,uy=(A*(cx-bx)+B*(ax-cx)+C*(bx-ax))/d;
 const a0=Math.atan2(ay-uy,ax-ux),pos=d>0;let sw=Math.atan2(cy-uy,cx-ux)-a0;if(pos)while(sw<=0)sw+=TAU;else while(sw>=0)sw-=TAU;return [ux,uy,Math.hypot(ax-ux,ay-uy),a0,sw];}
function bezier(p,t){let q=p;while(q.length>1)q=q.slice(1).map((b,i)=>[q[i][0]*(1-t)+b[0]*t,q[i][1]*(1-t)+b[1]*t]);return q[0];}
const krydser=(A,B)=>{for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length];for(let j=0;j<B.length;j++){const c=B[j],d=B[(j+1)%B.length],o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(o(a,b,c)*o(a,b,d)<=1e-12&&o(c,d,a)*o(c,d,b)<=1e-12)return true;}}return false;};

function lavBygger(K){
 const wire=S=>K.makeWire(S.map(s=>s.t==='o'?K.makeCircleEdge(V(...s.c),V(0,0,1),s.r):s.t==='l'?K.makeLineEdge(V(...s.a),V(...s.b)):s.t==='a'?K.makeArcEdge(V(...s.a),V(...s.m),V(...s.b)):K.makeBezierEdge(s.p.map(q=>V(...q)))));
 const faste=s=>K.getSubShapes(s,'solid');
 const samlet=s=>{const l=faste(s);return l.length===1?l[0]:s;};
 // Rumfang og ydermål. Bløde flader (forbindelser) er meget langsomme at måle præcist, så de måles på et fint net.
 const blød=s=>K.getSubShapes(s,'face').some(f=>K.surfaceType(f)==='bspline');
 function net(s){const m=K.tessellate(s,{linearDeflection:0.02,angularDeflection:0.15}),p=m.positions,t=m.indices,b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];let v=0;
  for(let i=0;i<p.length;i++){const k=i%3;if(p[i]<b[k])b[k]=p[i];if(p[i]>b[k+3])b[k+3]=p[i];}
  for(let i=0;i<t.length;i+=3){const a=t[i]*3,c=t[i+1]*3,d=t[i+2]*3;v+=p[a]*(p[c+1]*p[d+2]-p[c+2]*p[d+1])+p[a+1]*(p[c+2]*p[d]-p[c]*p[d+2])+p[a+2]*(p[c]*p[d+1]-p[c+1]*p[d]);}return {v:Math.abs(v/6),b};}
 const vol=s=>blød(s)?net(s).v:faste(s).reduce((a,x)=>a+Math.abs(K.getVolume(x)),0);
 const mål=s=>{if(blød(s))return net(s).b;const b=K.getBoundingBox(s);return [b.xmin??b.min?.x,b.ymin??b.min?.y,b.zmin??b.min?.z,b.xmax??b.max?.x,b.ymax??b.max?.y,b.zmax??b.max?.z];};
 const flyt=(s,x,y,z)=>x||y||z?K.translate(s,x,y,z):s;
 const mat=(s,b)=>K.transform(s,[b.u[0],b.v[0],b.n[0],b.o[0],b.u[1],b.v[1],b.n[1],b.o[1],b.u[2],b.v[2],b.n[2],b.o[2]]);
 const rot=(s,akse,vinkel,c=[0,0,0])=>K.rotate(s,{point:VA(c),direction:VA(akse)},vinkel);
 function pæn(s){const a=vol(s);try{const u=samlet(K.unifySameDomain(s));if(Math.abs(vol(u)-a)<=Math.max(1e-4,a*1e-6)&&K.isValid(u))return u;}catch(e){}return samlet(s);}
 function læg(a,l){return pæn(K.fuseAll([a,...l]));}
 function skær(a,l){return pæn(K.cutAll(a,l));}
 function fælles(a,b){return pæn(K.common(a,b));}

 /* Et sæt former føres gennem rummet (træk eller drejning). Huller, der ligger helt inde i én form, bliver til huller i fladen. */
 function før(profiler,sweep,lodret){
  const L=profiler.map(p=>({hul:!!p.hole,S:p.S||omrids(p,lodret)})).filter(p=>p.S&&p.S.length);L.forEach(p=>p.pl=punkter(p.S));
  const pos=L.filter(p=>!p.hul),neg=L.filter(p=>p.hul);if(!pos.length)throw new Error('tom');
  const inde=new Map(),løse=[];
  for(const h of neg){
   const rører=pos.filter(p=>krydser(p.pl,h.pl)||inPoly(p.pl,h.pl[0])||inPoly(h.pl,p.pl[0]));if(!rører.length)continue;
   const fri=neg.every(q=>q===h||!(krydser(q.pl,h.pl)||inPoly(q.pl,h.pl[0])||inPoly(h.pl,q.pl[0])));
   if(rører.length===1&&fri&&!krydser(rører[0].pl,h.pl)&&inPoly(rører[0].pl,h.pl[0]))inde.set(h,rører[0]);else løse.push(h);
  }
  const flade=p=>{const f=K.makeFace(wire(p.S)),h=[...inde].filter(([,q])=>q===p).map(([q])=>wire(q.S));return h.length?K.addHolesInFace(f,h):f;};
  let s=pos.map(p=>sweep(flade(p)));s=s.length>1?læg(s[0],s.slice(1)):s[0];
  if(løse.length)s=skær(s,løse.map(p=>sweep(flade(p))));return samlet(s);
 }
 function kanter(s,z){return K.getSubShapes(s,'edge').filter(e=>{const {first,last}=K.curveParameters(e);for(const t of [0,0.37,0.71,1])if(Math.abs(K.curvePointAtParam(e,first+(last-first)*t).z-z)>1e-5)return false;return true;});}
 function rund(s,z,m){const l=faste(s).map(x=>{const e=kanter(x,z);return e.length?samlet(m.t==='chamfer'?K.chamfer(x,e,m.r):K.fillet(x,e,m.r)):x;});return l.length===1?l[0]:K.makeCompound(l);}
 function rundtTræk(profiler,h,m){
  const g=(z0,z1)=>flyt(før(profiler,f=>K.extrude(f,0,0,z1-z0),m&&m.v),0,0,z0);
  if(!m||(!m.top&&!m.bot))return g(0,h);const t=m.top?m.top.r:0,b=m.bot?m.bot.r:0;
  if(t+b<h-1e-3){let s=g(0,h);if(m.top)s=rund(s,h,m.top);if(m.bot)s=rund(s,0,m.bot);return s;}
  // Mødes rundingerne midt på, laves de hver for sig på et længere stykke. Det fælles af de to er emnet.
  const H=Math.max(t,b)+5;if(!m.bot)return fælles(rund(g(-H,h),h,m.top),g(0,h));if(!m.top)return fælles(rund(g(0,h+H),0,m.bot),g(0,h));
  return fælles(rund(g(-H,h),h,m.top),rund(g(0,h+H),0,m.bot));
 }

 /* ---------- kanter, der først rundes, når et senere træk har flyttet dem ---------- */
 function rundSenere(krop,L){
  const afstand=(p,pl)=>{let d=Infinity;for(const q of pl)for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t));}return d;},i=(pl,p)=>{let c=false;for(const q of pl)if(inPoly(q,p))c=!c;return c;};
  const lok=(m,q)=>{const w=sub(q,m.o);return [dot(w,m.u),dot(w,m.v),dot(w,m.n)];},på=(m,q)=>{const p=lok(m,q);if(m.pt)return Math.hypot(p[0]-m.pt[0],p[1]-m.pt[1])<5e-3&&p[2]>m.z0-0.01&&p[2]<m.z1+0.01;return Math.abs(p[2]-m.z)<5e-3&&afstand(p,m.pl)<0.02;};
  const fri=(m,q)=>{const p=lok(m,q);return !!m.pt||((!m.fp||i(m.fp,p))&&!m.væk.some(v=>i(v,p)));};
  // En kant kan ligge langs flere trin på én gang (fx når emnet er spejlet), så hvert punkt må høre til sit eget.
  const vælg=(s,M)=>K.getSubShapes(s,'edge').filter(e=>{const {first,last}=K.curveParameters(e),P=[0.02,0.31,0.5,0.77,0.98].map(t=>{const q=K.curvePointAtParam(e,first+(last-first)*t);return [q.x,q.y,q.z];});return P.every(q=>M.some(m=>på(m,q)))&&M.some(m=>på(m,P[2])&&fri(m,P[2]));});
  const slib=(s,e,m)=>m.t==='chamfer'?K.chamfer(s,e,m.r):K.fillet(s,e,m.r);
  const G=new Map();for(const m of L){const k=[m.pt?0:1,m.t,m.r].join();if(!G.has(k))G.set(k,[]);G.get(k).push(m);}
  for(const [,M] of [...G].sort((a,b)=>a[0]<b[0]?-1:1)){
   const e=vælg(krop,M);if(!e.length)continue;
   try{const ny=pæn(slib(krop,e,M[0]));if(!K.isValid(ny))throw new Error('ugyldig');krop=ny;}
   catch(fejl){ // Mødes to rundinger midt på, laves hver kant for sig på et løst stykke, og det overskydende skæres af.
    if(M[0].pt)throw fejl;const af=[];
    for(const fl of K.getSubShapes(krop,'face')){
     if(K.surfaceType(fl)!=='plane')continue;const b=K.uvBounds(fl),n0=K.surfaceNormal(fl,(b.uMin+b.uMax)/2,(b.vMin+b.vMax)/2),q=K.pointOnSurface(fl,(b.uMin+b.uMax)/2,(b.vMin+b.vMax)/2),n=[n0.x,n0.y,n0.z],m=M.find(m=>Math.abs(dot(n,m.n))>0.9999&&Math.abs(lok(m,[q.x,q.y,q.z])[2]-m.z)<5e-3);if(!m||!vælg(fl,M).length)continue;
     const W=K.getSubShapes(fl,'wire'),br=W.map(w=>{const k=mål(w);return Math.hypot(k[3]-k[0],k[4]-k[1],k[5]-k[2]);}),yder=W[br.indexOf(Math.max(...br))],f0=W.length>1?K.makeFace(yder):fl,træk=l=>K.extrude(f0,-n[0]*l,-n[1]*l,-n[2]*l),lang=samlet(træk(m.r+5)),x=vælg(lang,M);if(!x.length)continue;
     af.push(K.cut(træk(m.r),slib(lang,x,m)));}
    if(!af.length)throw fejl;krop=skær(krop,af);
   }
  }
  return krop;
 }

 /* ---------- den flade, der trækkes i ---------- */
 function findFlade(krop,f){
  const n=norm(f.n);let bedst=null;
  for(const fl of K.getSubShapes(krop,'face')){
   if(K.surfaceType(fl)!=='plane')continue;const b=K.uvBounds(fl),m=K.surfaceNormal(fl,(b.uMin+b.uMax)/2,(b.vMin+b.vMax)/2),nn=[m.x,m.y,m.z];
   if(Math.abs(dot(nn,n))<0.9995)continue;const q=K.pointOnSurface(fl,(b.uMin+b.uMax)/2,(b.vMin+b.vMax)/2);if(Math.abs(dot(sub([q.x,q.y,q.z],f.seed),n))>0.03)continue;
   const {u,v}=K.uvFromPoint(fl,VA(f.seed)),k=K.classifyPointOnFace(fl,u,v);if(k==='in'||k==='on'){bedst=fl;if(k==='in')break;}
  }
  if(!bedst)throw new Error('fladen');
  const wires=K.getSubShapes(bedst,'wire'),br=wires.map(w=>{const k=mål(w);return Math.hypot(k[3]-k[0],k[4]-k[1],k[5]-k[2]);}),ny=br.indexOf(Math.max(...br)),indre=wires.filter((_,i)=>i!==ny);
  const luk=[];indre.forEach((w,i)=>{const hf=K.makeFace(w);for(const p of f.fills||[]){const {u,v}=K.uvFromPoint(hf,VA(p));if(K.classifyPointOnFace(hf,u,v)!=='out'){luk.push(i);break;}}});
  return luk.length?K.removeHolesFromFace(bedst,luk):bedst;
 }

 /* ---------- tekst ---------- */
 const lukket=S=>{const a=S[0].a||S[0].p[0],z=S[S.length-1],b=z.b||z.p[z.p.length-1];return længde2(a,b)>1e-6?[...S,lige(b,a)]:S;};
 const sti=(L,T)=>lukket(L.map(c=>{const p=[];for(let i=0;i<c.length;i+=2)p.push(T([c[i],c[i+1]]));return p.length===2?lige(p[0],p[1]):{t:'b',p};}).filter(s=>s.t==='b'||længde2(s.a,s.b)>1e-7));
 function tekst(f,txt){
  const a=N(f.rot)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),T=([x,y])=>{x-=txt.c[0];y-=txt.c[1];return [x*c-y*s+N(f.du),x*s+y*c+N(f.dv)];};
  const dyb=Math.abs(N(f.depth))||0.5,cut=f.mode!=='emboss',z0=cut?-dyb:-Math.min(0.6,dyb),z1=cut?0.8:dyb,ud=[];
  for(const t of txt.l){const yder=sti(t[0],T),huller=t.slice(1).map(l=>sti(l,T));
   if(f.wrap){const s=rundtOm(f,[yder],z0,z1);ud.push(huller.length?skær(s,huller.map(h=>rundtOm(f,[h],z0-0.3,z1+0.3))):s);}
   else{const fl=K.makeFace(wire(yder)),m=huller.length?K.addHolesInFace(fl,huller.map(wire)):fl;ud.push(mat(flyt(K.extrude(m,0,0,z1-z0),0,0,z0),f.frame));}}
  return ud;
 }
 // Et bogstav lagt rundt om en cylinder: to stykker cylinderflade med sider imellem.
 function rundtOm(f,ringe,z0,z1){
  ringe=ringe.map(S=>area2(punkter(S))>0?S.slice().reverse().map(s=>s.t==='l'?lige(s.b,s.a):{t:'b',p:s.p.slice().reverse()}):S);
  const w=f.wrap,R=Math.abs(N(f.radius))||w.R,a=norm(w.a),e1=norm(w.e1),e2=cross(a,e1),pkt=(p,r)=>{const t=p[0]/R,c=Math.cos(t),s=Math.sin(t);return VA([0,1,2].map(i=>w.c[i]+a[i]*p[1]+(e1[i]*c+e2[i]*s)*r));};
  const kant=(s,r)=>{if(s.t==='l'&&Math.abs(s.a[0]-s.b[0])<1e-7)return K.makeLineEdge(pkt(s.a,r),pkt(s.b,r));const n=s.t==='l'?Math.max(3,Math.ceil(Math.abs(s.a[0]-s.b[0])/R/0.08)+1):7,q=[];for(let i=0;i<=n;i++)q.push(pkt(s.t==='l'?[s.a[0]+(s.b[0]-s.a[0])*i/n,s.a[1]+(s.b[1]-s.a[1])*i/n]:bezier(s.p,i/n),r));return K.interpolatePoints(q,false);};
  const pl=ringe.flatMap(S=>punkter(S)),y0=Math.min(...pl.map(p=>p[1]))-5,y1=Math.max(...pl.map(p=>p[1]))+5,o=[0,1,2].map(i=>w.c[i]+a[i]*y0),sider=[],flader=[];
  const vend=norm(e1.map(c=>-c)); // cylinderens samling lægges modsat teksten
  for(const [r,k] of [[R+z0,0],[R+z1,1]]){
   const rør=mat(K.makeCylinder(r,y1-y0),{u:vend,v:cross(a,vend),n:a,o}),cf=K.getSubShapes(rør,'face').find(x=>K.surfaceType(x)==='cylinder');
   const W=ringe.map(S=>K.makeWire(S.map(s=>kant(s,r))));flader.push(K.healFace(K.makeFaceOnSurface(cf,W[0]),1e-3));sider.push(W);
  }
  for(let i=0;i<ringe.length;i++)flader.push(...K.getSubShapes(K.loft([sider[0][i],sider[1][i]],false,true),'face'));
  const s=samlet(K.sewAndSolidify(flader,1e-3));return K.getVolume(s)<0?K.reverseShape(s):s;
 }

 /* ---------- forbindelse mellem to tegninger ---------- */
 function forbind(f,S){
  const bez=(P,t)=>{const m=1-t;return [0,1,2].map(i=>m*m*m*P[0][i]+3*m*m*t*P[1][i]+3*m*t*t*P[2][i]+t*t*t*P[3][i]);},bezD=(P,t)=>{const m=1-t;return norm([0,1,2].map(i=>3*m*m*(P[1][i]-P[0][i])+6*m*t*(P[2][i]-P[1][i])+3*t*t*(P[3][i]-P[2][i])));};
  const drej=(v,k,g)=>{const c=Math.cos(g),s=Math.sin(g),kv=cross(k,v),kd=dot(k,v);return [0,1,2].map(i=>v[i]*c+kv[i]*s+k[i]*kd*(1-c));};
  const M=200,NP=96;let U=S.ba.u.slice(),W=S.ba.v.slice(),T=len(sub(S.Pc[1],S.Pc[0]))<1e-12?norm(sub(S.Pc[3],S.Pc[0])):bezD(S.Pc,0);const R=[{C:S.Pc[0],U,V:W}];
  for(let k=1;k<=M;k++){const Tn=bezD(S.Pc,k/M),ax=cross(T,Tn),sl=len(ax);if(sl>1e-9){const g=Math.atan2(sl,dot(T,Tn)),kk=ax.map(c=>c/sl);U=drej(U,kk,g);W=drej(W,kk,g);}T=Tn;R.push({C:bez(S.Pc,k/M),U,V:W});}
  const fe=R[M],A=S.la.map(p=>[p[0]-S.gA[0],p[1]-S.gA[1]]),B=S.lb.map(p=>{const q=sub([0,1,2].map(i=>S.bb.o[i]+S.bb.u[i]*p[0]+S.bb.v[i]*p[1]),S.Pc[3]);return [dot(q,fe.U),dot(q,fe.V)];});
  const kurve=pl=>{const L=[0];for(let i=1;i<=pl.length;i++)L.push(L[i-1]+længde2(pl[i-1],pl[i%pl.length]));const tot=L[pl.length];
   const knæk=[];pl.forEach((p,i)=>{const a=pl[(i-1+pl.length)%pl.length],b=pl[(i+1)%pl.length],g=Math.abs(Math.atan2((p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]),(p[0]-a[0])*(b[0]-p[0])+(p[1]-a[1])*(b[1]-p[1])));if(g>0.44)knæk.push(L[i]/tot);});
   return {knæk,p:t=>{t=((t%1)+1)%1*tot;let lo=0,hi=pl.length;while(hi-lo>1){const m=(lo+hi)>>1;if(L[m]<=t)lo=m;else hi=m;}const a=pl[lo],b=pl[(lo+1)%pl.length],g=(t-L[lo])/((L[lo+1]-L[lo])||1);return [a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g];}};};
  const ka=kurve(A),kb=kurve(B),vendt=Math.sign(area2(A))!==Math.sign(area2(B)),A96=Array.from({length:NP},(_,i)=>ka.p(i/NP));let B96=Array.from({length:NP},(_,i)=>kb.p(i/NP));if(vendt)B96.reverse();
  let bs=0,bd=Infinity;for(let s=0;s<NP;s++){let d=0;for(let i=0;i<NP;i+=2){const a=A96[i],b=B96[(i+s)%NP];d+=(a[0]-b[0])**2+(a[1]-b[1])**2;}if(d<bd){bd=d;bs=s;}}
  const tilB=t=>vendt?(NP-1-bs)/NP-t:t+bs/NP,fraB=u=>(((vendt?(NP-1-bs)/NP-u:u-bs/NP)%1)+1)%1;
  let sk=[...ka.knæk,...kb.knæk.map(fraB)].map(t=>t>1-1e-5?0:t).sort((a,b)=>a-b).filter((t,i,l)=>!i||t-l[i-1]>2e-4);
  const tw=N(f.tw)*Math.PI/180,nS=17,snit=[];
  for(let k=0;k<nS;k++){const s=k/(nS-1),fr=R[Math.round(s*M)],s1=Math.round(s*M)/M,e=s1*s1*(3-2*s1),g=tw*s1,c=Math.cos(g),sn=Math.sin(g),cB=Math.cos(g-tw),sB=Math.sin(g-tw);
   const q=t=>{const a=ka.p(t),b=kb.p(tilB(t)),x=(a[0]*c-a[1]*sn)*(1-e)+(b[0]*cB-b[1]*sB)*e,y=(a[0]*sn+a[1]*c)*(1-e)+(b[0]*sB+b[1]*cB)*e;return VA([0,1,2].map(i=>fr.C[i]+fr.U[i]*x+fr.V[i]*y));};
   if(!sk.length){snit.push(K.makeWire([K.interpolatePoints(Array.from({length:32},(_,i)=>q(i/32)),true)]));continue;}
   snit.push(K.makeWire(sk.map((t0,i)=>{const t1=i+1<sk.length?sk[i+1]:sk[0]+1,n=Math.max(3,Math.min(16,Math.round((t1-t0)*48))),p=[];for(let j=0;j<=n;j++)p.push(q(j===n?(i+1<sk.length?sk[i+1]:sk[0]):t0+(t1-t0)*j/n));return K.interpolatePoints(p,false);})));}
  return samlet(K.loft(snit,true,false));
 }

 /* ---------- reserve: samme emne lavet af plane flader fra trekantmodellen ---------- */
 // Punkter, der ligger oven i hinanden, samles til ét, så trekanter uden bredde forsvinder.
 function rens({pos,idx}){
  const E=1e-5,M=new Map(),til=[],P=[],k=(a,b,c)=>a+'_'+b+'_'+c;
  for(let i=0;i<pos.length;i+=3){const p=[pos[i],pos[i+1],pos[i+2]],g=p.map(v=>Math.round(v/E/2));let f=-1;
   for(let a=-1;a<2&&f<0;a++)for(let b=-1;b<2&&f<0;b++)for(let c=-1;c<2&&f<0;c++)for(const j of M.get(k(g[0]+a,g[1]+b,g[2]+c))||[])if(Math.abs(P[j*3]-p[0])<E&&Math.abs(P[j*3+1]-p[1])<E&&Math.abs(P[j*3+2]-p[2])<E){f=j;break;}
   if(f<0){f=P.length/3;P.push(...p);const n=k(...g),l=M.get(n);if(l)l.push(f);else M.set(n,[f]);}til.push(f);}
  const T=[];for(let i=0;i<idx.length;i+=3){const [a,b,c]=[til[idx[i]],til[idx[i+1]],til[idx[i+2]]];if(a!==b&&b!==c&&c!==a)T.push(a,b,c);}
  return {pos:P,idx:T};
 }
 function kantet(net0){
  const {pos,idx}=rens(net0);
  const nt=idx.length/3,P=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]],nr=[],par=Int32Array.from({length:nt},(_,i)=>i),find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
  for(let t=0;t<nt;t++){const c=cross(sub(P(idx[t*3+1]),P(idx[t*3])),sub(P(idx[t*3+2]),P(idx[t*3])));nr.push(len(c)>1e-10?norm(c):null);}
  const nv=pos.length/3,E=new Map();for(let t=0;t<nt;t++)for(let k=0;k<3;k++)E.set(idx[t*3+k]*nv+idx[t*3+(k+1)%3],t);
  for(const [k,t] of E){const a=Math.floor(k/nv),b=k%nv,o=E.get(b*nv+a);if(o===undefined||o<t)continue;const n=nr[t],m=nr[o];if(!n||!m||(dot(n,m)>1-1e-8&&[0,1,2].every(i=>Math.abs(dot(sub(P(idx[o*3+i]),P(a)),n))<2e-5)))par[find(o)]=find(t);}
  const ud=new Map();for(const [k,t] of E){const a=Math.floor(k/nv),b=k%nv,o=E.get(b*nv+a),g=find(t);if(o!==undefined&&find(o)===g)continue;let m=ud.get(g);if(!m)ud.set(g,m=new Map());let l=m.get(a);if(!l)m.set(a,l=[]);l.push(b);}
  const flader=[],hj=new Map(),punkt=i=>{let v=hj.get(i);if(!v)hj.set(i,v=K.makeVertex(...P(i)));return v;},ke=new Map(),kant=(a,b)=>{const k=a<b?a*nv+b:b*nv+a;let e=ke.get(k);if(!e)ke.set(k,e=K.makeEdge(punkt(a),punkt(b)));return e;};
  for(const [g,m] of ud){let n=null;for(let t=0;t<nt&&!n;t++)if(find(t)===g)n=nr[t];if(!n)continue;const [u,v]=(()=>{const a=Math.abs(n[2])<0.9?[0,0,1]:[1,0,0],q=norm(cross(n,a));return [q,cross(n,q)];})();
   const ringe=[];for(const a0 of [...m.keys()])while(m.get(a0)&&m.get(a0).length){const r=[a0];let c=m.get(a0).pop(),x=0;while(c!==a0&&x++<1e5){r.push(c);const l=m.get(c);if(!l||!l.length)throw new Error('kantet');c=l.pop();}ringe.push(r);}
   const L=ringe.map(r=>({r,a:area2(r.map(i=>[dot(P(i),u),dot(P(i),v)]))})).filter(x=>x.r.length>2).sort((a,b)=>Math.abs(b.a)-Math.abs(a.a));if(!L.length)continue;
   const W=L.map(x=>K.makeWire(x.r.map((i,k)=>kant(i,x.r[(k+1)%x.r.length]))));let fl=null;try{fl=K.makeFace(W[0]);if(W.length>1)fl=K.addHolesInFace(fl,W.slice(1));}catch(e){fl=null;}
   // Er fladen ikke helt plan (afrundede tal), bruges dens trekanter, som altid er plane.
   if(fl)flader.push(fl);else for(let t=0;t<nt;t++)if(find(t)===g&&nr[t])flader.push(K.makeFace(K.makeWire([0,1,2].map(k=>kant(idx[t*3+k],idx[t*3+(k+1)%3])))));}
  return samlet(K.sewAndSolidify(flader,1e-4));
 }

 /* ---------- hele emnet, trin for trin ----------
    trin[id] = {vol,bb,kvol,kbb,txt,loft}: tal fra trekantmodellen. hent(id,'t'|'k') giver trekanterne for værktøj eller emne. */
 async function byg(features,trin,hent,meld=()=>{}){
  const feat=id=>features.find(f=>f.id===id),noter=[],T={};let krop=null;
  // Trekantmodellen er en anelse mindre end den rigtige, fordi cirkler er kantede. Derfor en lille tolerance.
  const passer=(s,v,bb,tv)=>{if(!K.isValid(s))return 'ugyldig';const w=vol(s);if(Math.abs(w-v)>Math.max(0.05,v*tv))return `rumfang ${w.toFixed(2)} mod ${v.toFixed(2)}`;const m=mål(s);for(let i=0;i<6;i++)if(Math.abs(m[i]-bb[i])>0.06+Math.abs(bb[3+i%3]-bb[i%3])*0.004)return `ydermål ${m[i].toFixed(3)} mod ${bb[i].toFixed(3)}`;return '';};
  const kantMål=fid=>{let m=null;for(const x of features)if(x.type==='fillet'&&x.ref===fid&&Math.abs(N(x.size))>0){m=m||{};const v={r:Math.abs(N(x.size)),t:x.kind};if(x.top)m.top=v;if(x.bottom)m.bot=v;if(x.vertical)m.v=v;}return m&&(m.top||m.bot||m.v)?m:null;};
  const basis=(sk)=>{const off=N(sk.offset);if(sk.plane==='F'&&sk.frame)return {...sk.frame,o:sk.frame.o.map((c,i)=>c+sk.frame.n[i]*off)};if(sk.plane==='XZ')return {o:[0,-off,0],u:[1,0,0],v:[0,0,1],n:[0,-1,0]};if(sk.plane==='YZ')return {o:[off,0,0],u:[0,1,0],v:[0,0,1],n:[1,0,0]};return {o:[0,0,off],u:[1,0,0],v:[0,1,0],n:[0,0,1]};};
  const AKSE={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
  function værktøj(f){
   switch(f.type){
    case 'extrude':{const sk0=feat(f.sketch),sk=f.profiler?{...sk0,profiles:f.profiler}:sk0,b=basis(sk);
     if(f.op==='cut'&&f.ext==='all'){const m=mål(krop),L=Math.max(...m.map(Math.abs))*2+Math.abs(N(sk.offset))+(sk.frame?len(sk.frame.o):0)+10;return [mat(flyt(rundtTræk(sk.profiles,2*L,null),0,0,-L),b)];}
     const d=N(f.dist),a=Math.abs(d),m=kantMål(f.id),bag=(f.dir==='reverse')!==(d<0),st=N(f.start);let s;
     if(f.dir==='sym')s=flyt(rundtTræk(sk.profiles,a,m),0,0,-a/2);else if(st&&st<a)s=flyt(rundtTræk(sk.profiles,a-st,m),0,0,bag?-a:st);else s=flyt(rundtTræk(sk.profiles,a,m),0,0,bag?-a:0);return [mat(s,b)];}
    case 'revolve':{const sk=feat(f.sketch),ang=Math.max(-360,Math.min(360,N(f.angle)||360)),s=ang<0?-1:1,dir=f.ax==='u'?[-s,0,0]:[0,s,0];return [mat(før(sk.profiles,fl=>K.revolve(fl,{point:V(0,0,0),direction:VA(dir)},Math.abs(ang)*Math.PI/180)),basis(sk))];}
    case 'box':{const w=Math.abs(N(f.w)),d=Math.abs(N(f.d)),h=Math.abs(N(f.h)),c=f.center;let s=rundtTræk([{type:'rect',x:c?0:w/2,y:c?0:d/2,w,h:d,r:0,a:0,cr:f.cr,ct:f.ct}],h,kantMål(f.id));return [flyt(s,N(f.x),N(f.y),N(f.z)-(c===true?h/2:0))];}
    case 'cyl':{const r1=Math.abs(N(f.d))/2,r2=Math.abs(N(f.d2===''||f.d2==null?f.d:f.d2))/2,h=Math.abs(N(f.h)),m=kantMål(f.id);let s=Math.abs(r1-r2)<1e-9?rundtTræk([{type:'circle',x:0,y:0,d:2*r1}],h,m&&{top:m.top,bot:m.bot}):K.makeCone(r1,r2,h);
     if(f.axis==='x')s=rot(s,[0,1,0],Math.PI/2);else if(f.axis==='y')s=rot(s,[1,0,0],-Math.PI/2);return [flyt(s,N(f.x),N(f.y),N(f.z))];}
    case 'sphere':return [flyt(K.makeSphere(Math.abs(N(f.d))/2),N(f.x),N(f.y),N(f.z))];
    case 'hole':{const r=Math.abs(N(f.d))/2,m=mål(krop),dyb=f.through?Math.hypot(m[3]-m[0],m[4]-m[1],m[5]-m[2])*2+2:Math.abs(N(f.depth)),ck=Math.abs(N(f.csk))/2,cb=Math.abs(N(f.cb))/2,cbd=Math.abs(N(f.cbd)),dele=[flyt(K.makeCylinder(r,dyb+0.05),0,0,-dyb)];
     if(ck>r)dele.push(flyt(K.makeCone(r,ck+0.05,ck-r+0.05),0,0,-(ck-r)));if(cb>r&&cbd>0)dele.push(flyt(K.makeCylinder(cb,cbd+0.05),0,0,-cbd));
     const b=basis({plane:f.plane,offset:f.plane==='F'?0:f.offset,frame:f.frame}),s=dele.length>1?læg(dele[0],dele.slice(1)):dele[0];return [mat(flyt(s,N(f.u),N(f.v),0),b)];}
    case 'pull':{const d=N(f.dist),n=norm(f.n);return [K.extrude(findFlade(krop,f),n[0]*d,n[1]*d,n[2]*d)];}
    case 'text':return tekst(f,trin[f.id].txt);
    case 'loft':return [forbind(f,trin[f.id].loft)];
   }
   throw new Error('ukendt');
  }
  const brug=(op,l)=>{if(!krop)return op==='join'?(l.length>1?læg(l[0],l.slice(1)):l[0]):null;if(op==='join')return læg(krop,l);if(op==='cut')return skær(krop,l);return fælles(krop,l.length>1?læg(l[0],l.slice(1)):l[0]);};
  const aktive=features.filter(f=>f.type!=='sketch'&&f.type!=='fillet'&&trin[f.id]);let i=0;
  for(const f of aktive){
   const t=trin[f.id];meld(++i/aktive.length,f.name);await 0;
   let dele=null,op=t.op,fejl='';
   if(f.type==='mirror'){
    try{const n=f.plane==='XY'?[0,0,1]:f.plane==='XZ'?[0,1,0]:[1,0,0],ny=læg(krop,[K.mirror(krop,VA(n.map(c=>c*N(f.offset))),VA(n))]);fejl=passer(ny,t.kvol,t.kbb,0.02);if(!fejl){krop=ny;continue;}}catch(e){fejl=String(e&&e.message||e);}
   }else if(f.type==='pattern'||f.type==='cpattern'){
    const org=T[f.ref];if(!org)continue;dele=[];op=org.op;
    if(f.type==='pattern'){const I={x:0,y:1,z:2};for(let a=0;a<Math.max(1,Math.round(N(f.nx)));a++)for(let b=0;b<Math.max(1,Math.round(N(f.ny)));b++){if(!a&&!b)continue;const v=[0,0,0];v[I[f.a1||'x']]+=a*N(f.dx);v[I[f.a2||'y']]+=b*N(f.dy);for(const s of org.dele)dele.push(flyt(s,...v));}}
    else{const n=Math.max(1,Math.round(N(f.count))),ang=N(f.angle)||360,step=Math.abs(Math.abs(ang)-360)<1e-6?ang/n:ang/Math.max(1,n-1),c=f.axis==='x'?[0,N(f.cx),N(f.cy)]:f.axis==='y'?[N(f.cx),0,N(f.cy)]:[N(f.cx),N(f.cy),0];for(let k=1;k<n;k++)for(const s of org.dele)dele.push(rot(s,AKSE[f.axis||'z'],step*k*Math.PI/180,c));}
    if(!dele.length)continue;
   }else{
    try{dele=værktøj(f);if(f.type!=='pull'){const sum=dele.length>1?K.makeCompound(dele):dele[0];fejl=passer(sum,t.vol,t.bb,0.035);}}catch(e){fejl=String(e&&e.message||e);}
    if(fejl){noter.push({id:f.id,navn:f.name,del:'værktøj',fejl});dele=[kantet(await hent(f.id,'t'))];fejl='';}
    T[f.id]={dele,op};
   }
   if(f.type!=='mirror')try{let ny=brug(op,dele);if(ny&&t.rund)ny=rundSenere(ny,t.rund);if(!ny||t.kvol==null){krop=t.kvol==null?null:ny;continue;}fejl=passer(ny,t.kvol,t.kbb,t.rund?0.002:0.02);if(!fejl){krop=ny;continue;}}catch(e){fejl=String(e&&e.message||e);}
   noter.push({id:f.id,navn:f.name,del:'emne',fejl});krop=kantet(await hent(f.id,'k'));
  }
  if(krop&&!faste(krop).length)throw new Error('flader');
  return {krop,noter};
 }
 return {byg,vol,faste,kantet};
}

/* Filerne: STEP og BREP fra CAD-kernen, tegninger (DXF, SVG) med rigtige cirkler og buer, og trekantformater. */
const tal=(v,d=5)=>{const s=(Math.abs(v)<0.5*10**-d?0:v).toFixed(d);return s.includes('.')?s.replace(/0+$/,'').replace(/\.$/,'.0'):s;};
const ascii=s=>String(s).replace(/æ/g,'ae').replace(/ø/g,'oe').replace(/å/g,'aa').replace(/Æ/g,'Ae').replace(/Ø/g,'Oe').replace(/Å/g,'Aa').normalize('NFD').replace(/[^\x20-\x7e]/g,'');
const xml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- STEP ----------
   Projektet lægges med som en kommentar i toppen. Andre programmer springer den over,
   men Formværk kan åbne filen igen med alle trin og mål. */
const MÆRKE='FORMVAERK-PROJEKT';
function stepFil(K,krop,{navn,farve,udgave='AP214',projekt='',version=''}){
 const d=K.createXCAFDocument();let s;
 try{const h=/^#?([0-9a-f]{6})$/i.exec(farve||''),c=h?[0,2,4].map(i=>{const v=parseInt(h[1].slice(i,i+2),16)/255;return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4;}):null;
  d.addShape(krop,{name:navn,...(c?{color:c}:{})});s=d.exportSTEP({unit:'mm',schema:udgave});}finally{d.close();}
 s=s.replace(/FILE_NAME\([\s\S]*?\);/,`FILE_NAME('${ascii(navn).replace(/'/g,"''")}','${new Date().toISOString().slice(0,19)}',(''),(''),'Open CASCADE','Formvaerk CAD ${version}','');`);
 // Bogstaver som æ, ø og å skal skrives på STEP's egen måde, ellers viser andre programmer dem forkert.
 s=s.replace(/[^\x00-\x7f]+/g,t=>'\\X2\\'+[...Array(t.length)].map((_,i)=>t.charCodeAt(i).toString(16).toUpperCase().padStart(4,'0')).join('')+'\\X0\\');
 if(projekt)s=s.replace(/^ISO-10303-21;\s*/,`ISO-10303-21;\n/* ${MÆRKE} 1\n${projekt.replace(/.{1,76}/g,'$&\n')}*/\n`);
 return s;
}

/* ---------- tegning set fra en side ---------- */
const VISNING={front:{n:'Set forfra',d:[0,-1,0],x:[1,0,0]},bag:{n:'Set bagfra',d:[0,1,0],x:[-1,0,0]},top:{n:'Set oppefra',d:[0,0,1],x:[1,0,0]},bund:{n:'Set nedefra',d:[0,0,-1],x:[1,0,0]},venstre:{n:'Set fra venstre',d:[-1,0,0],x:[0,-1,0]},højre:{n:'Set fra hoejre',d:[1,0,0],x:[0,1,0]},iso:{n:'Set skraat',d:[1,-1,0.82],x:[1,1,0]}};
function stykker(K,sh,lag){
 const ud=[];if(!sh||K.isNull(sh))return ud;
 for(const e of K.getSubShapes(sh,'edge')){let c;try{c=K.curveData(e);}catch(x){continue;}
  const p=t=>{const q=K.curvePointAtParam(e,t);return [q.x,q.y];},a=p(c.first),b=p(c.last);
  if(c.kind==='line'){if(Math.hypot(a[0]-b[0],a[1]-b[1])>1e-4)ud.push({lag,t:'l',a,b});}
  else if(c.kind==='circle'){const m=[c.center.x,c.center.y],r=c.radius;if(c.last-c.first>TAU-1e-6){ud.push({lag,t:'o',c:m,r});continue;}
   const q=p((c.first+c.last)/2),v=z=>Math.atan2(z[1]-m[1],z[0]-m[0]),mod=z=>((z%TAU)+TAU)%TAU;let a0=v(a),a1=v(b);if(mod(v(q)-a0)>mod(a1-a0))[a0,a1]=[a1,a0];ud.push({lag,t:'a',c:m,r,a0:mod(a0),sw:mod(a1-a0)});}
  else{const n=c.kind==='ellipse'?Math.max(12,Math.ceil((c.last-c.first)/TAU*72)):Math.max(16,Math.min(200,Math.ceil(K.curveLength(e)/0.5))),l=[];for(let i=0;i<=n;i++)l.push(p(c.first+(c.last-c.first)*i/n));
   if(l.some(z=>Math.hypot(z[0]-l[0][0],z[1]-l[0][1])>1e-3))ud.push({lag,t:'p',p:l});}
 }return ud;
}
const PRI={SYNLIG:0,TANGENT:1,SKJULT:2};
// Slår dele af samme linje eller cirkel sammen og fjerner det, der ligger under en synlig streg.
function rens(L){
 const nl=[],G=new Map(),læg=(k,o,iv)=>{let g=G.get(k);if(!g)G.set(k,g={...o,iv:[]});g.iv.push(iv);};
 for(let s of L){
  if(s.t==='p'){nl.push(s);continue;}
  if(s.t==='l'){let dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1];const l=Math.hypot(dx,dy);dx/=l;dy/=l;if(dx<-1e-7||(Math.abs(dx)<=1e-7&&dy<0)){dx=-dx;dy=-dy;}const af=s.a[0]*-dy+s.a[1]*dx,t=[s.a[0]*dx+s.a[1]*dy,s.b[0]*dx+s.b[1]*dy].sort((a,b)=>a-b);
   læg('l'+Math.round(dx*1e4)+'_'+Math.round(dy*1e4)+'_'+Math.round(af*500),{t:'l',d:[dx,dy],af},[t[0],t[1],PRI[s.lag]]);}
  else{if(s.t==='o')s={...s,a0:0,sw:TAU};const k='a'+Math.round(s.c[0]*500)+'_'+Math.round(s.c[1]*500)+'_'+Math.round(s.r*500),o={t:'a',c:s.c,r:s.r};if(s.a0+s.sw>TAU+1e-9){læg(k,o,[s.a0,TAU,PRI[s.lag]]);læg(k,o,[0,s.a0+s.sw-TAU,PRI[s.lag]]);}else læg(k,o,[s.a0,s.a0+s.sw,PRI[s.lag]]);}
 }
 const ud=[],LAG=Object.keys(PRI);
 for(const g of G.values()){
  const e=g.t==='l'?1e-3:1e-4,x=[...new Set(g.iv.flatMap(i=>[i[0],i[1]]))].sort((a,b)=>a-b),d=[];
  for(let i=0;i+1<x.length;i++){if(x[i+1]-x[i]<e)continue;const m=(x[i]+x[i+1])/2;let p=9;for(const v of g.iv)if(v[0]<=m&&v[1]>=m)p=Math.min(p,v[2]);if(p<9){const z=d[d.length-1];if(z&&z[2]===p&&x[i]-z[1]<e)z[1]=x[i+1];else d.push([x[i],x[i+1],p]);}}
  if(g.t==='a'&&d.length>1){const f=d[0],z=d[d.length-1];if(f[0]<e&&z[1]>TAU-e&&f[2]===z[2]){z[1]=TAU+f[1];d.shift();}}
  for(const [a,b,p] of d){const lag=LAG[p];if(g.t==='l'){const q=t=>[g.d[0]*t-g.d[1]*g.af,g.d[1]*t+g.d[0]*g.af];ud.push({lag,t:'l',a:q(a),b:q(b)});}else if(b-a>TAU-1e-3)ud.push({lag,t:'o',c:g.c,r:g.r});else ud.push({lag,t:'a',c:g.c,r:g.r,a0:a,a1:b});}
 }
 // Kurver, der ligger oven i hinanden, tegnes kun én gang; den synlige vinder.
 const set=new Set();nl.sort((a,b)=>PRI[a.lag]-PRI[b.lag]);for(const s of nl){const m=s.p[s.p.length>>1],k=[s.p[0],s.p[s.p.length-1]].map(q=>q.map(v=>Math.round(v*50)).join()).sort().join('|')+'|'+m.map(v=>Math.round(v*20)).join();if(!set.has(k)){set.add(k);ud.push(s);}}
 return ud;
}
/* CAD-kernens egen beregning af skjulte streger kan ikke se bløde flader (forbindelser). Derfor regnes de her på et fint net:
   kanterne deles i små stykker, og for hvert stykke ses efter, om noget af emnet ligger foran. Omridset er der, hvor fladen vender på siden af øjet. */
function egenVisning(K,krop,d,x,iso){
 const y=cross(d,x),m=K.tessellate(krop,{linearDeflection:0.02,angularDeflection:0.12}),p=m.positions,nm=m.normals,ix=m.indices,n=p.length/3,Q=new Float64Array(n*3),G=new Float64Array(n),b=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<n;i++){const q=[p[i*3],p[i*3+1],p[i*3+2]];Q[i*3]=dot(q,x);Q[i*3+1]=dot(q,y);Q[i*3+2]=dot(q,d);G[i]=nm[i*3]*d[0]+nm[i*3+1]*d[1]+nm[i*3+2]*d[2];b[0]=Math.min(b[0],Q[i*3]);b[1]=Math.min(b[1],Q[i*3+1]);b[2]=Math.max(b[2],Q[i*3]);b[3]=Math.max(b[3],Q[i*3+1]);}
 const NG=Math.max(8,Math.min(220,Math.round(Math.sqrt(ix.length/3)))),cx=(b[2]-b[0])/NG||1,cy=(b[3]-b[1])/NG||1,celle=Array.from({length:NG*NG},()=>[]),gi=(v,o,c)=>Math.max(0,Math.min(NG-1,Math.floor((v-o)/c)));
 for(let t=0;t<ix.length;t+=3){const A=ix[t]*3,B=ix[t+1]*3,C=ix[t+2]*3,x0=gi(Math.min(Q[A],Q[B],Q[C]),b[0],cx),x1=gi(Math.max(Q[A],Q[B],Q[C]),b[0],cx),y0=gi(Math.min(Q[A+1],Q[B+1],Q[C+1]),b[1],cy),y1=gi(Math.max(Q[A+1],Q[B+1],Q[C+1]),b[1],cy);for(let i=x0;i<=x1;i++)for(let k=y0;k<=y1;k++)celle[k*NG+i].push(t);}
 const skjult=(q,e)=>{for(const t of celle[gi(q[1],b[1],cy)*NG+gi(q[0],b[0],cx)]){const A=ix[t]*3,B=ix[t+1]*3,C=ix[t+2]*3,ax=Q[A]-q[0],ay=Q[A+1]-q[1],bx=Q[B]-q[0],by=Q[B+1]-q[1],ex=Q[C]-q[0],ey=Q[C+1]-q[1],u=bx*ey-by*ex,v=ex*ay-ey*ax,w=ax*by-ay*bx,s=u+v+w;if(Math.abs(s)<1e-9||(u<0||v<0||w<0)&&(u>0||v>0||w>0))continue;if((u*Q[A+2]+v*Q[B+2]+w*Q[C+2])/s>q[2]+e)return true;}return false;};
 const pr=q=>[dot(q,x),dot(q,y),dot(q,d)],ud=[],mid=(a,c,t)=>[0,1,2].map(i=>a[i]+(c[i]-a[i])*t);
 const del=(l,lag,e,lige,rund)=>{let nu=null,st=null;const ny=[];
  // Et stykke er synligt, hvis punktet eller et punkt lige ved siden af er frit. Helt korte skift er regnefejl og fjernes.
  const sk=[];for(let i=0;i+1<l.length;i++){const q=mid(l[i],l[i+1],0.5),ux=l[i+1][0]-l[i][0],uy=l[i+1][1]-l[i][1],g=Math.hypot(ux,uy)||1,o=0.08;sk.push(skjult(q,e)&&skjult([q[0]-uy/g*o,q[1]+ux/g*o,q[2]],e)&&skjult([q[0]+uy/g*o,q[1]-ux/g*o,q[2]],e));}
  for(let i=0;i<sk.length;){let j=i,g=0;while(j<sk.length&&sk[j]===sk[i]){g+=Math.hypot(l[j+1][0]-l[j][0],l[j+1][1]-l[j][1]);j++;}if(g<0.6&&i>0&&j<sk.length)for(let k=i;k<j;k++)sk[k]=sk[i-1];i=j;}
  for(let i=0;i+1<l.length;i++){const s=sk[i];if(s!==st){if(nu)ny.push([st,nu]);nu=[l[i]];st=s;}nu.push(l[i+1]);}if(nu)ny.push([st,nu]);
  for(const [s,q] of ny){if(q.length===2&&ny.length>1&&!lige)continue;if(s&&(iso||lag==='TANGENT'))continue;const g=s?'SKJULT':lag,z=q.map(c=>[c[0],c[1]]);if(lige){if(Math.hypot(z[0][0]-z[z.length-1][0],z[0][1]-z[z.length-1][1])>1e-3)ud.push({lag:g,t:'l',a:z[0],b:z[z.length-1]});}
   else if(rund){const {c,r}=rund,v=w=>Math.atan2(w[1]-c[1],w[0]-c[0]),mod=w=>((w%TAU)+TAU)%TAU;if(Math.hypot(z[0][0]-z[z.length-1][0],z[0][1]-z[z.length-1][1])<1e-6){ud.push({lag:g,t:'o',c,r});continue;}let a0=v(z[0]),a1=v(z[z.length-1]);if(mod(v(z[z.length>>1])-a0)>mod(a1-a0))[a0,a1]=[a1,a0];a0=mod(a0);ud.push({lag:g,t:'a',c,r,a0,sw:mod(a1-a0),a1:a0+mod(a1-a0)});}
   else ud.push({lag:g,t:'p',p:z});}};
 const flader=K.getSubShapes(krop,'face'),naboer=new Map();for(const f of flader)for(const e of K.getSubShapes(f,'edge')){const c=K.hashCode(e,2147483647);let l=naboer.get(c);if(!l)naboer.set(c,l=[]);l.push(f);}
 for(const e of K.getSubShapes(krop,'edge')){let c,L;try{c=K.curveData(e);L=K.curveLength(e);}catch(q){continue;}if(!(L>1e-4))continue;const k=Math.max(c.kind==='line'?4:12,Math.min(240,Math.ceil(L/0.4))),l=[];for(let i=0;i<=k;i++){const q=K.curvePointAtParam(e,c.first+(c.last-c.first)*i/k);l.push(pr([q.x,q.y,q.z]));}
  const nb=naboer.get(K.hashCode(e,2147483647))||[];if(nb.length<2||K.isSame(nb[0],nb[1]))continue;const h=K.curvePointAtParam(e,(c.first+c.last)/2);let lag='SYNLIG';if(nb.length===2)try{const [a,z]=nb.map(f=>{const {u,v}=K.uvFromPoint(f,h),s=K.surfaceNormal(f,u,v);return [s.x,s.y,s.z];});if(Math.abs(dot(a,z))>0.996)lag='TANGENT';}catch(q){}
  del(l,lag,0.06,c.kind==='line',c.kind==='circle'&&Math.abs(dot([c.axis.x,c.axis.y,c.axis.z],d))>0.99999?{c:pr([c.center.x,c.center.y,c.center.z]).slice(0,2),r:c.radius}:null);}
 // Omrids af runde flader, kædet sammen til hele kurver.
 const S=[];for(let t=0;t<ix.length;t+=3){const z=[];for(let k=0;k<3;k++){const i=ix[t+k],j=ix[t+(k+1)%3];if((G[i]>0)!==(G[j]>0)&&Math.abs(G[i]-G[j])>1e-6){const f=G[i]/(G[i]-G[j]);z.push([0,1,2].map(c=>Q[i*3+c]+(Q[j*3+c]-Q[i*3+c])*f));}}if(z.length===2)S.push(z);}
 const nøgle=q=>Math.round(q[0]*400)+'_'+Math.round(q[1]*400)+'_'+Math.round(q[2]*400),E=new Map(),brugt=new Set();S.forEach((s,i)=>s.forEach(q=>{const k=nøgle(q);let l=E.get(k);if(!l)E.set(k,l=[]);l.push(i);}));
 S.forEach((s,i)=>{if(brugt.has(i))return;brugt.add(i);const l=[s[0],s[1]];for(const ende of [1,0])for(;;){const q=ende?l[l.length-1]:l[0],j=(E.get(nøgle(q))||[]).find(z=>!brugt.has(z));if(j===undefined)break;brugt.add(j);const r=S[j],næste=nøgle(r[0])===nøgle(q)?r[1]:r[0];if(ende)l.push(næste);else l.unshift(næste);}
  let g=0;for(let k=1;k<l.length;k++)g+=Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1]);if(g>0.4)del(l,'SYNLIG',0.15,false);});
 return ud;
}
// Hvor en cylinder- eller kugleflade lukker om sig selv, har CAD-kernen en søm. Den er ikke en kant og skal ikke tegnes.
function sømme(K,krop,x,y){
 const d=cross(x,y);
 const n=new Map(),ud=[];for(const f of K.getSubShapes(krop,'face'))for(const e of new Set(K.getSubShapes(f,'edge').map(e=>K.hashCode(e,2147483647)))){const o=n.get(e);if(o)o.n++;else n.set(e,{n:1,f});}
 for(const e of K.getSubShapes(krop,'edge')){const o=n.get(K.hashCode(e,2147483647));if(!o||o.n!==1)continue;try{const c=K.curveParameters(e),
  // Ligger sømmen netop i omridset, set herfra, er den også omridsets streg og skal blive.
  kant=[0.2,0.5,0.8].every(t=>{const q=K.curvePointAtParam(e,c.first+(c.last-c.first)*t),{u,v}=K.uvFromPoint(o.f,q),m=K.surfaceNormal(o.f,u,v);return Math.abs(dot([m.x,m.y,m.z],d))<0.01;}),k=K.curveType(e)==='line'?1:96,l=[];if(kant)continue;for(let i=0;i<=k;i++){const q=K.curvePointAtParam(e,c.first+(c.last-c.first)*i/k),p=[q.x,q.y,q.z];l.push([dot(p,x),dot(p,y)]);}if(Math.hypot(l[0][0]-l[k][0],l[0][1]-l[k][1])>1e-3||k>1)ud.push(l);}catch(q){}}
 return ud;
}
function udenSøm(L,S){
 if(!S.length)return L;const nær=(p,l)=>{for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(a[0]+dx*t-p[0],a[1]+dy*t-p[1])<0.015)return true;}return false;};
 const prøv=s=>{if(s.t==='l')return [0.02,0.35,0.7,0.98].map(t=>[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t]);if(s.t==='p')return [0.02,0.3,0.6,0.98].map(t=>s.p[Math.round((s.p.length-1)*t)]);if(s.t==='a')return [0.02,0.35,0.7,0.98].map(t=>[s.c[0]+s.r*Math.cos(s.a0+s.sw*t),s.c[1]+s.r*Math.sin(s.a0+s.sw*t)]);return null;};
 return L.filter(s=>{const q=prøv(s);return !q||!S.some(l=>q.every(p=>nær(p,l)));});
}
function visning(K,krop,navn){
 const v=VISNING[navn],d=norm(v.d),iso=navn==='iso',blød=K.getSubShapes(krop,'face').some(f=>K.surfaceType(f)==='bspline'),P=blød?{}:K.projectEdges(krop,V(0,0,0),VA(d),VA(norm(v.x)));
 const xa=norm(v.x),Sm=blød?[]:sømme(K,krop,xa,cross(d,xa)),uden=l=>udenSøm(l,Sm);
 const L=blød?egenVisning(K,krop,d,norm(v.x),iso):[...uden(stykker(K,P.visibleSharp,'SYNLIG')),...stykker(K,P.visibleOutline,'SYNLIG'),...uden(stykker(K,P.visibleSmooth,'TANGENT')),...(iso?[]:[...uden(stykker(K,P.hiddenSharp,'SKJULT')),...stykker(K,P.hiddenOutline,'SKJULT')])];
 const R=rens(L);if(!iso){const c=new Map();for(const s of R)if(s.t==='o'){const k=s.c.map(z=>Math.round(z*100)).join();if(!c.has(k)||c.get(k).r<s.r)c.set(k,s);}for(const s of c.values()){const l=s.r+Math.max(1,Math.min(4,s.r*0.25));R.push({lag:'MIDTE',t:'l',a:[s.c[0]-l,s.c[1]],b:[s.c[0]+l,s.c[1]]},{lag:'MIDTE',t:'l',a:[s.c[0],s.c[1]-l],b:[s.c[0],s.c[1]+l]});}}
 return R;
}
function grænser(L){const b=[Infinity,Infinity,-Infinity,-Infinity],p=(x,y)=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);};
 for(const s of L){if(s.t==='l'){p(...s.a);p(...s.b);}else if(s.t==='o'){p(s.c[0]-s.r,s.c[1]-s.r);p(s.c[0]+s.r,s.c[1]+s.r);}else if(s.t==='a'){for(let i=0;i<=24;i++){const a=s.a0+(s.a1-s.a0)*i/24;p(s.c[0]+s.r*Math.cos(a),s.c[1]+s.r*Math.sin(a));}}else if(s.t==='p')s.p.forEach(q=>p(...q));else if(s.t==='x'){p(...s.a);p(s.a[0]+s.h*0.62*s.s.length,s.a[1]+s.h);}}return b;}
const ryk=(L,x,y)=>L.map(s=>{const m=q=>[q[0]+x,q[1]+y];return s.t==='l'?{...s,a:m(s.a),b:m(s.b)}:s.t==='p'?{...s,p:s.p.map(m)}:s.t==='x'?{...s,a:m(s.a)}:{...s,c:m(s.c)};});
/* hvad: 'tre' (europæisk opstilling: oppefra ligger under forfra, fra venstre ligger til højre), en enkelt visning, eller 's:<id>' for en skitse. */
function tegning(K,krop,hvad,features){
 if(hvad.startsWith('s:')){const sk=features.find(f=>f.id===hvad.slice(2)),L=[];for(const p of sk.profiles||[]){const S=omrids(p);for(const s of S||[]){if(s.t==='o')L.push({lag:'SYNLIG',t:'o',c:s.c,r:s.r});else if(s.t==='l')L.push({lag:'SYNLIG',t:'l',a:s.a,b:s.b});else if(s.t==='a'){const [x,y,r,a0,sw]=bue(s);L.push({lag:'SYNLIG',t:'a',c:[x,y],r,a0:sw>0?a0:a0+sw,a1:sw>0?a0+sw:a0});}}}return L;}
 if(hvad!=='tre')return visning(K,krop,hvad);
 const V4=['front','top','venstre','iso'].map(n=>{const L=visning(K,krop,n);return {n,L,b:grænser(L)};}),[f,t,v,i]=V4,h=Math.max(2.5,Math.min(6,(f.b[2]-f.b[0])/22)),luft=Math.max(15,(f.b[2]-f.b[0])*0.22);
 const ud=[],sæt=(q,x,y)=>{ud.push(...ryk(q.L,x,y));ud.push({lag:'TEKST',t:'x',a:[q.b[0]+x,q.b[1]+y-h*2.4],h,s:VISNING[q.n].n});};
 sæt(f,0,0);sæt(t,0,f.b[1]-luft-t.b[3]);const hx=f.b[2]+luft-v.b[0];sæt(v,hx,0);sæt(i,f.b[2]+luft-i.b[0],f.b[1]-luft-i.b[3]);return ud;
}
const LAG={SYNLIG:[7,'CONTINUOUS','#111',0.35],TANGENT:[8,'CONTINUOUS','#8a8f96',0.18],SKJULT:[8,'HIDDEN','#6b7178',0.18],MIDTE:[1,'CENTER','#c43127',0.13],TEKST:[3,'CONTINUOUS','#111',0.18],EMNE:[7,'CONTINUOUS','#111',0.25]};
const TILDXF=v=>((v*180/Math.PI)%360+360)%360;
// DXF i den ældste, mest udbredte udgave (R12). Den kan alle tegneprogrammer læse.
function dxf(ent,brugte,b){
 const o=[],g=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(String(a[i]).padStart(3),a[i+1]);};
 g(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSBASE',10,'0.0',20,'0.0',30,'0.0',9,'$EXTMIN',10,tal(b[0]),20,tal(b[1]),30,tal(b[4]||0),9,'$EXTMAX',10,tal(b[2]),20,tal(b[3]),30,tal(b[5]||0),9,'$LTSCALE',40,'1.0',0,'ENDSEC',0,'SECTION',2,'TABLES');
 g(0,'TABLE',2,'LTYPE',70,3,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,'0.0',0,'LTYPE',2,'HIDDEN',70,0,3,'Hidden __ __ __',72,65,73,2,40,'3.0',49,'2.0',49,'-1.0',0,'LTYPE',2,'CENTER',70,0,3,'Center ____ _ ____',72,65,73,4,40,'11.0',49,'7.0',49,'-1.5',49,'1.0',49,'-1.5',0,'ENDTAB');
 g(0,'TABLE',2,'LAYER',70,brugte.length+1,0,'LAYER',2,'0',70,0,62,7,6,'CONTINUOUS');for(const l of brugte)g(0,'LAYER',2,l,70,0,62,LAG[l][0],6,LAG[l][1]);g(0,'ENDTAB');
 g(0,'TABLE',2,'STYLE',70,1,0,'STYLE',2,'STANDARD',70,0,40,'0.0',41,'1.0',50,'0.0',71,0,42,'2.5',3,'txt',4,'',0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 ent(g);g(0,'ENDSEC',0,'EOF');return o.join('\r\n')+'\r\n';
}
function dxfTegning(L){
 return dxf(g=>{for(const s of L){
  if(s.t==='l')g(0,'LINE',8,s.lag,10,tal(s.a[0]),20,tal(s.a[1]),30,'0.0',11,tal(s.b[0]),21,tal(s.b[1]),31,'0.0');
  else if(s.t==='o')g(0,'CIRCLE',8,s.lag,10,tal(s.c[0]),20,tal(s.c[1]),30,'0.0',40,tal(s.r));
  else if(s.t==='a')g(0,'ARC',8,s.lag,10,tal(s.c[0]),20,tal(s.c[1]),30,'0.0',40,tal(s.r),50,tal(TILDXF(s.a0)),51,tal(TILDXF(s.a1)));
  else if(s.t==='x')g(0,'TEXT',8,s.lag,10,tal(s.a[0]),20,tal(s.a[1]),30,'0.0',40,tal(s.h),1,ascii(s.s));
  else{const luk=s.p.length>3&&Math.hypot(s.p[0][0]-s.p[s.p.length-1][0],s.p[0][1]-s.p[s.p.length-1][1])<1e-5,p=luk?s.p.slice(0,-1):s.p;g(0,'POLYLINE',8,s.lag,66,1,10,'0.0',20,'0.0',30,'0.0',70,luk?1:0);for(const q of p)g(0,'VERTEX',8,s.lag,10,tal(q[0]),20,tal(q[1]),30,'0.0');g(0,'SEQEND',8,s.lag);}
 }},[...new Set(L.map(s=>s.lag))],grænser(L));
}
function svgTegning(L,navn){
 const b=grænser(L),m=5,w=b[2]-b[0]+2*m,h=b[3]-b[1]+2*m,X=v=>tal(v-b[0]+m,4),Y=v=>tal(b[3]-v+m,4),G={};
 for(const s of L){(G[s.lag]=G[s.lag]||[]).push(s.t==='l'?`<path d="M${X(s.a[0])} ${Y(s.a[1])}L${X(s.b[0])} ${Y(s.b[1])}"/>`:s.t==='o'?`<circle cx="${X(s.c[0])}" cy="${Y(s.c[1])}" r="${tal(s.r,4)}"/>`:
  s.t==='a'?(p=>`<path d="M${X(p(s.a0)[0])} ${Y(p(s.a0)[1])}A${tal(s.r,4)} ${tal(s.r,4)} 0 ${s.a1-s.a0>Math.PI?1:0} 0 ${X(p(s.a1)[0])} ${Y(p(s.a1)[1])}"/>`)(a=>[s.c[0]+s.r*Math.cos(a),s.c[1]+s.r*Math.sin(a)]):
  s.t==='x'?`<text x="${X(s.a[0])}" y="${Y(s.a[1])}" font-size="${tal(s.h,3)}" font-family="sans-serif" fill="#111" stroke="none">${xml(s.s.replace('hoejre','højre').replace('skraat','skråt'))}</text>`:`<path d="M${s.p.map(q=>X(q[0])+' '+Y(q[1])).join('L')}"/>`);}
 const orden=['SKJULT','TANGENT','MIDTE','SYNLIG','TEKST'].filter(l=>G[l]);
 return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${tal(w,3)}mm" height="${tal(h,3)}mm" viewBox="0 0 ${tal(w,3)} ${tal(h,3)}">\n<title>${xml(navn)}</title>\n${orden.map(l=>`<g id="${l}" fill="none" stroke="${LAG[l][2]}" stroke-width="${LAG[l][3]}" stroke-linecap="round" stroke-linejoin="round"${l==='SKJULT'?' stroke-dasharray="2 1"':l==='MIDTE'?' stroke-dasharray="7 1.5 1 1.5"':''}>${G[l].join('')}</g>`).join('\n')}\n</svg>\n`;
}

/* Kører i sin egen tråd, så tegningen kan bruges, mens filen laves. */
let KP=null;
async function kerne(){
 const r=await fetch('lib/occt/occt-5.28.0.bin');if(!r.ok)throw new Error('CAD-kernen kunne ikke hentes ('+r.status+')');
 let b=new Uint8Array(await r.arrayBuffer());
 // Nogle servere pakker selv filen ud undervejs. Derfor kigges der på indholdet og ikke på navnet.
 if(b[0]===0x1f&&b[1]===0x8b){if(typeof DecompressionStream==='undefined')throw new Error('gammel');b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 const K=await OcctKernel.init({wasm:b});return K;
}
const spørg=new Map();let nr=0;
const hent=(id,hvad)=>new Promise(ok=>{const n=++nr;spørg.set(n,ok);postMessage({t:'hent',n,id,hvad});});
let sidst={nøgle:null,krop:null,noter:[]};
onmessage=async({data:m})=>{
 if(m.t==='svar'){const f=spørg.get(m.n);spørg.delete(m.n);f&&f(m.maske);return;}
 if(m.t==='varm'){try{await(KP=KP||kerne());}catch(e){KP=null;}return;}
 try{
  postMessage({t:'trin',hvad:'Gør CAD-delen klar'});const K=await(KP=KP||kerne()),log=console.log;console.log=()=>{};
  try{
   const {fmt,valg}=m;
   if(sidst.nøgle!==m.nøgle){K.releaseAll();sidst={nøgle:null};const skitse=(fmt==='dxf'||fmt==='svg')&&valg.visning.startsWith('s:');
    if(!skitse){const B=lavBygger(K),r=await B.byg(m.features,m.trin,hent,(p,n)=>postMessage({t:'trin',hvad:n,p}));if(!r.krop)throw new Error('tomt');sidst={nøgle:m.nøgle,krop:r.krop,noter:r.noter};}}
   postMessage({t:'trin',hvad:'Skriver filen',p:1});let d;const krop=sidst.krop;
   if(fmt==='step'||fmt==='step203')d=stepFil(K,krop,{...valg,udgave:fmt==='step203'?'AP203':'AP214'});
   else if(fmt==='brep')d=K.toBREP(krop);
   else{const L=tegning(K,krop,valg.visning,m.features);if(!L.length)throw new Error('tegning');d=fmt==='svg'?svgTegning(L,valg.navn):dxfTegning(L);}
   postMessage({t:'klar',data:d,noter:sidst.noter||[]});
  }finally{console.log=log;}
 }catch(e){const s=String(e&&e.message||e);if(/gammel|kernen|WebAssembly|compile|memory|table index/i.test(s))KP=null;sidst={nøgle:null};postMessage({t:'fejl',fejl:s});}
};
