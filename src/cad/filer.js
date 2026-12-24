/* Filerne: STEP og BREP fra CAD-kernen, tegninger (DXF, SVG) med rigtige cirkler og buer, og trekantformater. */
const tal=(v,d=5)=>{const s=(Math.abs(v)<0.5*10**-d?0:v).toFixed(d);return s.includes('.')?s.replace(/0+$/,'').replace(/\.$/,'.0'):s;};
const ascii=s=>String(s).replace(/æ/g,'ae').replace(/ø/g,'oe').replace(/å/g,'aa').replace(/Æ/g,'Ae').replace(/Ø/g,'Oe').replace(/Å/g,'Aa').normalize('NFD').replace(/[^\x20-\x7e]/g,'');
const xml=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- STEP ----------
   Projektet lægges med som en kommentar i toppen. Andre programmer springer den over,
   men Formværk kan åbne filen igen med alle trin og mål. */
const MÆRKE='FORMVAERK-PROJEKT';
export function stepFil(K,krop,{navn,farve,udgave='AP214',projekt='',version=''}){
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
export function grænser(L){const b=[Infinity,Infinity,-Infinity,-Infinity],p=(x,y)=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);};
 for(const s of L){if(s.t==='l'){p(...s.a);p(...s.b);}else if(s.t==='o'){p(s.c[0]-s.r,s.c[1]-s.r);p(s.c[0]+s.r,s.c[1]+s.r);}else if(s.t==='a'){for(let i=0;i<=24;i++){const a=s.a0+(s.a1-s.a0)*i/24;p(s.c[0]+s.r*Math.cos(a),s.c[1]+s.r*Math.sin(a));}}else if(s.t==='p')s.p.forEach(q=>p(...q));else if(s.t==='x'){p(...s.a);p(s.a[0]+s.h*0.62*s.s.length,s.a[1]+s.h);}}return b;}
const ryk=(L,x,y)=>L.map(s=>{const m=q=>[q[0]+x,q[1]+y];return s.t==='l'?{...s,a:m(s.a),b:m(s.b)}:s.t==='p'?{...s,p:s.p.map(m)}:s.t==='x'?{...s,a:m(s.a)}:{...s,c:m(s.c)};});
/* hvad: 'tre' (europæisk opstilling: oppefra ligger under forfra, fra venstre ligger til højre), en enkelt visning, eller 's:<id>' for en skitse. */
export function tegning(K,krop,hvad,features){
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
export function dxfTegning(L){
 return dxf(g=>{for(const s of L){
  if(s.t==='l')g(0,'LINE',8,s.lag,10,tal(s.a[0]),20,tal(s.a[1]),30,'0.0',11,tal(s.b[0]),21,tal(s.b[1]),31,'0.0');
  else if(s.t==='o')g(0,'CIRCLE',8,s.lag,10,tal(s.c[0]),20,tal(s.c[1]),30,'0.0',40,tal(s.r));
  else if(s.t==='a')g(0,'ARC',8,s.lag,10,tal(s.c[0]),20,tal(s.c[1]),30,'0.0',40,tal(s.r),50,tal(TILDXF(s.a0)),51,tal(TILDXF(s.a1)));
  else if(s.t==='x')g(0,'TEXT',8,s.lag,10,tal(s.a[0]),20,tal(s.a[1]),30,'0.0',40,tal(s.h),1,ascii(s.s));
  else{const luk=s.p.length>3&&Math.hypot(s.p[0][0]-s.p[s.p.length-1][0],s.p[0][1]-s.p[s.p.length-1][1])<1e-5,p=luk?s.p.slice(0,-1):s.p;g(0,'POLYLINE',8,s.lag,66,1,10,'0.0',20,'0.0',30,'0.0',70,luk?1:0);for(const q of p)g(0,'VERTEX',8,s.lag,10,tal(q[0]),20,tal(q[1]),30,'0.0');g(0,'SEQEND',8,s.lag);}
 }},[...new Set(L.map(s=>s.lag))],grænser(L));
}
export function svgTegning(L,navn){
 const b=grænser(L),m=5,w=b[2]-b[0]+2*m,h=b[3]-b[1]+2*m,X=v=>tal(v-b[0]+m,4),Y=v=>tal(b[3]-v+m,4),G={};
 for(const s of L){(G[s.lag]=G[s.lag]||[]).push(s.t==='l'?`<path d="M${X(s.a[0])} ${Y(s.a[1])}L${X(s.b[0])} ${Y(s.b[1])}"/>`:s.t==='o'?`<circle cx="${X(s.c[0])}" cy="${Y(s.c[1])}" r="${tal(s.r,4)}"/>`:
  s.t==='a'?(p=>`<path d="M${X(p(s.a0)[0])} ${Y(p(s.a0)[1])}A${tal(s.r,4)} ${tal(s.r,4)} 0 ${s.a1-s.a0>Math.PI?1:0} 0 ${X(p(s.a1)[0])} ${Y(p(s.a1)[1])}"/>`)(a=>[s.c[0]+s.r*Math.cos(a),s.c[1]+s.r*Math.sin(a)]):
  s.t==='x'?`<text x="${X(s.a[0])}" y="${Y(s.a[1])}" font-size="${tal(s.h,3)}" font-family="sans-serif" fill="#111" stroke="none">${xml(s.s.replace('hoejre','højre').replace('skraat','skråt'))}</text>`:`<path d="M${s.p.map(q=>X(q[0])+' '+Y(q[1])).join('L')}"/>`);}
 const orden=['SKJULT','TANGENT','MIDTE','SYNLIG','TEKST'].filter(l=>G[l]);
 return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${tal(w,3)}mm" height="${tal(h,3)}mm" viewBox="0 0 ${tal(w,3)} ${tal(h,3)}">\n<title>${xml(navn)}</title>\n${orden.map(l=>`<g id="${l}" fill="none" stroke="${LAG[l][2]}" stroke-width="${LAG[l][3]}" stroke-linecap="round" stroke-linejoin="round"${l==='SKJULT'?' stroke-dasharray="2 1"':l==='MIDTE'?' stroke-dasharray="7 1.5 1 1.5"':''}>${G[l].join('')}</g>`).join('\n')}\n</svg>\n`;
}
