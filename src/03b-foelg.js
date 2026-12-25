/* ---------- rundinger, der følger med kanten ----------
   En runding hører til det trin, der lavede kanten. Er der bagefter trukket i fladen, sidder kanten et andet sted.
   Rundes den alligevel først, er den flade del af toppen blevet mindre, og så griber trækket kun fat i midten.
   Derfor holdes sådan en kant skarp, til det sidste træk i den er færdigt, og bliver først rundet dér, hvor den er endt. */
let SKARP=null; // null: rund alt med det samme · 'alt': alt skarpt · Map fid → {top,bot,cr:Set('pi:ci')}: de kanter, der venter
const skarpSide=(fid,s)=>SKARP==='alt'||!!(SKARP&&SKARP.get(fid)&&SKARP.get(fid)[s]);
const skarptHjørne=(fid,pi,ci)=>SKARP==='alt'||!!(SKARP&&SKARP.get(fid)&&SKARP.get(fid).cr.has(pi+':'+ci));
// Profil uden de hjørner, der venter.
function udenHjørner(fid,p,pi){if(!SKARP||!hasCr(p))return p;const cr={...p.cr};for(const k in cr)if(skarptHjørne(fid,pi,+k))delete cr[k];return {...p,cr,_owner:p._owner||p};}
function trinProfil(f,sk){return SKARP&&(SKARP==='alt'||SKARP.has(f.id))&&(sk.profiles||[]).some(hasCr)?sketchCS(sk.profiles.map((p,pi)=>udenHjørner(f.id,p,pi))):R.cs[sk.id];}

const lok=(I,p)=>{const w=v3.sub(p,I.o);return [v3.dot(w,I.u),v3.dot(w,I.v),v3.dot(w,I.n)];};
const iCS=(cs,p)=>{let c=false;for(const q of cs.toPolygons())if(inPoly(q,p))c=!c;return c;};
const rand=(cs,b)=>G(cs.subtract(G(cs.offset(-b,'Miter',2))));
const søjle=(cs,a,b)=>G(G(cs.extrude(b-a)).translate([0,0,a]));
// Et trins profil, ender og hjørner i trinnets eget koordinatsystem.
function kantKrop(f,i){
 const L=featLocal(f);if(!L||f.op==='intersect'||(L.cut&&f.ext==='all'))return null;let fr,cs,z0=L.z0,z1=L.z1;
 if(f.type==='extrude'){const sk=feat(f.sketch);cs=trinProfil(f,sk);fr=sketchBasis(sk);}
 else if(f.type==='box'){const w=Math.abs(N(f.w)),d=Math.abs(N(f.d)),c=f.center;cs=profileCS({type:'rect',x:N(f.x)+(c?0:w/2),y:N(f.y)+(c?0:d/2),w,h:d,r:0,a:0});fr={o:[0,0,0],u:[1,0,0],v:[0,1,0],n:[0,0,1]};}
 else{const r=Math.abs(N(f.d))/2,o=[N(f.x),N(f.y),N(f.z)];cs=G(W.CrossSection.circle(r,seg(r)));fr=f.axis==='x'?{o,u:[0,0,-1],v:[0,1,0],n:[1,0,0]}:f.axis==='y'?{o,u:[1,0,0],v:[0,0,-1],n:[0,1,0]}:{o,u:[1,0,0],v:[0,1,0],n:[0,0,1]};}
 if(!cs)return null;const m=edgeMods(f.id,true);if(m&&m.v)cs=vertRound(cs,m.v);
 return {fid:f.id,s:L.cut?-1:1,o:fr.o,u:fr.u,v:fr.v,n:fr.n,m:m||{},fra:i,spejl:-1,top:[{z:z1,cs,fp:null}],bot:[{z:z0,cs,fp:null}],
  C:cornerList(L).map(c=>{const p=f.type==='box'?f:L.owner.profiles[c.pi];return {k:c.pi+':'+c.ci,pt:c.pt.slice(),z0,z1,r:N(p.cr&&p.cr[c.ci]),t:p.ct&&p.ct[c.ci]};})};
}
const kopi=(I,mat,x)=>{const T=(p,w)=>[0,1,2].map(r=>mat[r]*p[0]+mat[4+r]*p[1]+mat[8+r]*p[2]+(w?mat[12+r]:0));return {...I,o:T(I.o,1),u:T(I.u),v:T(I.v),n:T(I.n),top:I.top.map(e=>({...e})),bot:I.bot.map(e=>({...e})),C:I.C.map(c=>({...c,pt:c.pt.slice()})),...x};};
const tilLokal=(I,m)=>G(m.transform(frameInv(I)));

// Flytter kanterne efter et træk i en flade. ramt(fid,kant) kaldes for hver kant, trækket har fat i.
function følgTræk(I,f,fr,tool,ramt){
 const d=N(f.dist),cut=f.op==='cut'||((!f.op||f.op==='auto')&&d<0),flyt=cut?d<0:d>0,dn=v3.dot(fr.n,I.n);
 if(Math.abs(dn)>0.9999){
  const sd=I.s*dn>0?'top':'bot',zp=lok(I,fr.o)[2],reg=G(new W.CrossSection(fr.cs.toPolygons().map(pl=>pl.map(q=>lok(I,[0,1,2].map(i=>fr.o[i]+fr.u[i]*q[0]+fr.v[i]*q[1])).slice(0,2))),'NonZero')),stor=G(reg.offset(0.02,'Miter',2)),ny=[];
  for(const e of I[sd]){ny.push(e);if(Math.abs(e.z-zp)>0.02)continue;
   let b=rand(e.cs,0.2);if(e.fp)b=G(b.intersect(e.fp));if(G(b.intersect(stor)).area()<0.02)continue;ramt(I,sd);if(!flyt)continue;
   const rest=G(b.subtract(stor)).area()>0.02,z=e.z+dn*d;
   if(!rest){e.z=z;continue;}
   ny.push({z,cs:e.cs,fp:e.fp?G(e.fp.intersect(stor)):stor});e.fp=G((e.fp||G(e.cs.offset(1,'Miter',2))).subtract(stor));}
  I[sd]=ny;if(flyt)for(const c of I.C){const k=sd==='top'?'z1':'z0';if(Math.abs(c[k]-zp)<0.02&&iCS(G(reg.offset(0.05,'Miter',2)),c.pt))c[k]+=dn*d;}
 }else if(Math.abs(dn)<1e-4){
  const T=tilLokal(I,tool),vokser=(I.s>0)!==cut,b=T.boundingBox();
  for(const sd of ['top','bot']){const sg=sd==='top'?1:-1;for(const e of I[sd]){if(e.z<b.min[2]-0.05||e.z>b.max[2]+0.05)continue;
   let q=G(T.slice(e.z-sg*0.02));if(q.isEmpty())continue;const over=G(T.slice(e.z+sg*0.03));if(!over.isEmpty())q=G(q.subtract(G(over.offset(0.01,'Miter',2))));
   if(q.area()<0.01||G(G(q.offset(0.03,'Miter',2)).intersect(rand(e.cs,0.2))).area()<0.02)continue;ramt(I,sd);if(!flyt)continue;
   e.cs=G(G(vokser?e.cs.add(q):e.cs.subtract(q)).simplify(0.002));if(e.fp&&vokser)e.fp=G(e.fp.add(G(q.offset(0.05,'Miter',2))));}}
  for(const c of I.C){const z=(c.z0+c.z1)/2;if(z<b.min[2]||z>b.max[2])continue;const q=G(T.slice(z));if(q.isEmpty()||!iCS(G(q.offset(0.05,'Miter',2)),c.pt))continue;ramt(I,'c:'+c.k);if(flyt){c.pt[0]+=v3.dot(fr.n,I.u)*d;c.pt[1]+=v3.dot(fr.n,I.v)*d;}}
 }
}
const flytMat=v=>[1,0,0,0,0,1,0,0,0,0,1,0,...v,1];
function drejMat(akse,gr,c){const g=gr*Math.PI/180,C=Math.cos(g),S=Math.sin(g),M=akse==='x'?[1,0,0,0,C,S,0,-S,C]:akse==='y'?[C,0,-S,0,1,0,S,0,C]:[C,S,0,-S,C,0,0,0,1],t=[0,1,2].map(r=>c[r]-(M[r]*c[0]+M[3+r]*c[1]+M[6+r]*c[2]));return [M[0],M[1],M[2],0,M[3],M[4],M[5],0,M[6],M[7],M[8],0,...t,1];}
function spejlMat(n,o){const M=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)M.push((r===c?1:0)-2*n[r]*n[c]);return [M[0],M[1],M[2],0,M[3],M[4],M[5],0,M[6],M[7],M[8],0,...n.map(v=>2*v*o),1];}

/* Bygger emnet én gang med skarpe kanter og ser, hvor de ender.
   alle: følg alle kanter (når man skal pege på dem). Ellers kun dem, der skal rundes. → {krop:[...], sidst:Map, gemt} eller null. */
function sporKanter(alle){
 const end=endIdx(),F=P.features,L=[];let sidsteTræk=-1;F.forEach((f,i)=>{if(i<end&&!f.off&&f.type==='pull')sidsteTræk=i;});if(sidsteTræk<0)return null;
 const skal=f=>FILLETABLE.includes(f.type)&&(alle||!!edgeMods(f.id,true)||(f.type==='box'?hasCr(f):f.type==='extrude'&&((feat(f.sketch)||{}).profiles||[]).some(hasCr)));
 if(!F.some((f,i)=>i<sidsteTræk&&!f.off&&skal(f)))return null;
 const cs0=R.cs,sk0=R.skPolys,før=SKARP,sidst=new Map(),gemt={},tools={};R.cs={};R.skPolys={};SKARP='alt';let body=null;
 const ramt=i=>(I,k)=>{const n=I.fid+':'+k;sidst.set(n,i);if(k[0]==='c')for(const s of ['top','bot'])sidst.set(I.fid+':'+s,i);};
 try{F.forEach((f,i)=>{if(i>=end||f.off||f.type==='fillet')return;try{
   if(f.type==='sketch'){R.cs[f.id]=sketchCS(f.profiles||[]);R.skPolys[f.id]=R.cs[f.id]?R.cs[f.id].toPolygons():null;return;}
   if(f.type==='pattern'||f.type==='cpattern'){const t=tools[f.ref];if(!t)return;for(const m of kopiMat(f)){body=apply(body,G(t.tool.transform(m)),t.op);if(t.I)L.push(kopi(t.I,m,{fra:i,kopi:1}));}return;}
   if(f.type==='mirror'){if(!body)return;const n=f.plane==='XY'?[0,0,1]:f.plane==='XZ'?[0,1,0]:[1,0,0],m=spejlMat(n,N(f.offset));body=G(body.add(G(body.transform(m))));for(const I of L.slice())L.push(kopi(I,m,{fra:i,spejl:i}));return;}
   const træk=f.type==='pull',tool=makeTool(f,body),op=trinOp(f);if(['text','loft','sphere','revolve'].includes(f.type))gemt[f.id]=tool;
   if(træk)for(const I of L)følgTræk(I,f,R.pull[f.id].fr,tool,ramt(i));
   const I=skal(f)?kantKrop(f,i):null;if(I)L.push(I);tools[f.id]={tool,op,I:I&&kopi(I,flytMat([0,0,0]))};body=apply(body,tool,op);
  }catch(e){}});
 }finally{R.cs=cs0;R.skPolys=sk0;SKARP=før;}
 // Kopier laves af det skarpe trin, så rundingen må vente, til de er på plads.
 for(const I of L)if(I.kopi)for(const [k,i] of sidst)if(k.startsWith(I.fid+':'))sidst.set(k,Math.max(i,I.fra));
 return {krop:L,sidst,gemt};
}
const trinOp=f=>f.type==='hole'?'cut':f.type==='text'?(f.mode==='emboss'?'join':'cut'):f.type==='pull'&&(!f.op||f.op==='auto')?(N(f.dist)>=0?'join':'cut'):(f.op||'cut');
// Alle kopier i en række eller ring som flytninger.
function kopiMat(f){
 const ud=[];if(f.type==='pattern'){const nx=Math.max(1,Math.round(N(f.nx))),ny=Math.max(1,Math.round(N(f.ny)));if(nx*ny>400)return ud;for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){if(!a&&!b)continue;const v=[0,0,0];v[{x:0,y:1,z:2}[f.a1||'x']]+=a*N(f.dx);v[{x:0,y:1,z:2}[f.a2||'y']]+=b*N(f.dy);ud.push(flytMat(v));}return ud;}
 const n=Math.max(1,Math.round(N(f.count)));if(n>400)return ud;const ang=N(f.angle)||360,step=Math.abs(Math.abs(ang)-360)<1e-6?ang/n:ang/Math.max(1,n-1),c=f.axis==='x'?[0,N(f.cx),N(f.cy)]:f.axis==='y'?[N(f.cx),0,N(f.cy)]:[N(f.cx),N(f.cy),0];for(let k=1;k<n;k++)ud.push(drejMat(f.axis||'z',step*k,c));return ud;
}
// Hvilke kanter venter? → Map til SKARP
function ventende(S){const M=new Map();if(!S)return null;for(const k of S.sidst.keys()){const j=k.indexOf(':'),fid=k.slice(0,j),h=k.slice(j+1);let m=M.get(fid);if(!m)M.set(fid,m={top:false,bot:false,cr:new Set()});if(h[0]==='c')m.cr.add(h.slice(2));else m[h]=true;}return M.size?M:null;}

// Runder profilens hjørner dér, hvor de er endt.
function csMedHjørner(cs,H,warn){
 if(!H.length)return cs;const ud=[];
 for(const pl of cs.toPolygons()){const rads=pl.map(()=>0),kinds=[];let n=0;pl.forEach((q,i)=>{const c=H.find(c=>Math.hypot(c.pt[0]-q[0],c.pt[1]-q[1])<0.03);if(c&&!rads.some((r,j)=>r&&Math.hypot(pl[j][0]-q[0],pl[j][1]-q[1])<0.05)){rads[i]=c.r;kinds[i]=c.t;n++;}});ud.push(n?roundPoly(pl,rads,kinds,warn):pl);}
 return G(new W.CrossSection(ud,'NonZero'));
}
// Retningen væk fra materialet i et hjørne.
function udad(cs,p){for(const pl of cs.toPolygons()){const i=pl.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<0.03);if(i<0)continue;const a=pl[(i-1+pl.length)%pl.length],b=pl[(i+1)%pl.length],x=v3.norm([a[0]-p[0],a[1]-p[1],0]),y=v3.norm([b[0]-p[0],b[1]-p[1],0]);return v3.norm([-x[0]-y[0],-x[1]-y[1],0]);}return [0,0,0];}
// De stykker af omridset, hvor der sidder noget andet lige udenfor (fx en ribbe). Her er der ingen fri kant at runde.
function dækkede(cs,naboer,r,fri){
 const N2=naboer.toPolygons(),ud=[];const ind=p=>{let c=false;for(const q of N2)if(inPoly(q,p))c=!c;return c;};
 for(const pl of cs.toPolygons()){const n=pl.length,nr=pl.map((a,i)=>{const b=pl[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [-(b[1]-a[1])/l,(b[0]-a[0])/l];});
  const mit=pl.map((_,i)=>{const p=nr[(i-1+n)%n],c=nr[i],d=Math.max(0.2,1+p[0]*c[0]+p[1]*c[1]);return [(p[0]+c[0])/d,(p[1]+c[1])/d];});
  for(let i=0;i<n;i++){const a=pl[i],b=pl[(i+1)%n],k=nr[i],A=[a[0]-k[0]*0.05,a[1]-k[1]*0.05],B=[b[0]-k[0]*0.05,b[1]-k[1]*0.05],dx=B[0]-A[0],dy=B[1]-A[1],T=[0,1];if(dx*dx+dy*dy<1e-10)continue;
   for(const q of N2)for(let j=0;j<q.length;j++){const c=q[j],e=q[(j+1)%q.length],ex=e[0]-c[0],ey=e[1]-c[1],den=dx*ey-dy*ex;if(Math.abs(den)<1e-12)continue;const t=((c[0]-A[0])*ey-(c[1]-A[1])*ex)/den,s=((c[0]-A[0])*dy-(c[1]-A[1])*dx)/den;if(t>0&&t<1&&s>=0&&s<=1)T.push(t);}
   T.sort((x,y)=>x-y);for(let j=1;j<T.length;j++){const s=T[j-1],e=T[j];if(e-s<1e-6)continue;const m=(s+e)/2;if(ind([A[0]+dx*m,A[1]+dy*m])!==fri)continue;
    const P=(t,w)=>[a[0]+(b[0]-a[0])*t+w*(mit[i][0]*(1-t)+mit[(i+1)%n][0]*t),a[1]+(b[1]-a[1])*t+w*(mit[i][1]*(1-t)+mit[(i+1)%n][1]*t)];ud.push(G(W.CrossSection.hull([[P(s,-0.1),P(e,-0.1),P(e,r*1.03),P(s,r*1.03)]])));}}}
 return ud.length?G(W.CrossSection.union(ud)):null;
}
/* Runder de kanter, der har ventet til og med trin i. fejl(fid,kant,tekst) kaldes, når målet ikke kan lade sig gøre. */
function rundVentende(body,S,i,fejl,ud){
 const L=[];for(const I of S.krop){
  if(I.fra>i||(I.spejl>=0&&[...S.sidst].every(([k,l])=>!k.startsWith(I.fid+':')||l<I.spejl)))continue;
  const nu=k=>S.sidst.get(I.fid+':'+k)===i,H=I.C.filter(c=>c.r>0),kant=['top','bot'].filter(s=>I.m[s]&&nu(s)),hj=H.filter(c=>nu('c:'+c.k));if(kant.length||hj.length)L.push({I,H,kant,hj});}
 if(!L.length)return body;
 for(const {I,hj} of L){if(!hj.length)continue;let m=tilLokal(I,body);const nn=I.s>0;
  for(const c of hj){const e=I.top[0],w=[],rd=csMedHjørner(e.cs,[c],w),af=G(e.cs.subtract(rd)),til=G(rd.subtract(e.cs)),tæt=q=>G(q.offset(0.05,'Miter',2));if(ud)ud.push({I,c});if(w.length)fejl(I.fid,'c:'+c.k,'Hjørnet kan ikke få '+fmt(c.r,2)+' mm');
   if(af.area()>1e-4){const K=søjle(G(G(G(e.cs.offset(0.02,'Miter',2)).subtract(rd)).intersect(tæt(af))),c.z0-(nn?0.02:0),c.z1+(nn?0.02:0)),v=udad(e.cs,c.pt);
    if(iCS(G(m.slice((c.z0+c.z1)/2)),[c.pt[0]+v[0]*0.08,c.pt[1]+v[1]*0.08])!==nn)m=nn?G(m.subtract(K)):G(m.add(K));}
   if(til.area()>1e-4){const K=søjle(G(tæt(til).intersect(rd)),c.z0,c.z1);m=nn?G(m.add(K)):G(m.subtract(K));}}
  body=G(m.transform(frameMat(I)));}
 // Alle kanter måles på emnet, som det ser ud, før den første bliver rundet.
 const K=[];for(const {I,H,kant} of L){if(!kant.length)continue;const m=tilLokal(I,body),nn=I.s>0;
  for(const sd of kant)for(const e of I[sd]){const mod=I.m[sd],r=mod.r,sg=sd==='top'?1:-1,cs=csMedHjørner(e.cs,H);let rk;
   try{rk=roundedExtrude(cs,r+1,{[sd]:mod});}catch(x){fejl(I.fid,sd,String(x&&x.message||x));continue;}
   // Den runde form er 1 mm længere end det, der skæres af. Ellers kan der opstå et papirtyndt snit tværs gennem emnet.
   const a=sg>0?e.z-r-1:e.z,lo=sg>0?e.z-r:e.z-0.02,hi=sg>0?e.z+0.02:e.z+r;let k=G(søjle(G(cs.offset(0.02,'Miter',2)),lo,hi).subtract(G(rk.translate([0,0,a]))));
   if(e.fp)k=G(k.intersect(søjle(e.fp,lo-1,hi+1)));
   const væk=[],dk=dækkede(cs,G(m.slice(e.z-sg*r/2)),r,nn);if(dk)væk.push(dk);
   if(nn){const over=G(G(m.slice(e.z+sg*0.03)).intersect(G(cs.offset(0.1,'Miter',2))));if(over.area()>0.01)væk.push(over);}
   if(væk.length)k=G(k.subtract(søjle(væk.length>1?G(væk[0].add(væk[1])):væk[0],lo-1,hi+1)));
   if(ud)ud.push({I,sd,e,cs,mod,væk});if(!k.isEmpty())K.push([G(k.transform(frameMat(I))),nn]);}}
 for(const [k,nn] of K)body=nn?G(body.subtract(k)):G(body.add(k));
 return K.length?G(body.simplify(2e-4)):body;
}
