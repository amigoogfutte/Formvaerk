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

export function lavBygger(K){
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
