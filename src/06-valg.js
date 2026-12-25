/* ---------- valg på emnet ---------- */
function holeAt(fi,ev){ // punkt i fladens plan under musen, hvis det ligger i et hul
 const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(...fi.n),new THREE.Vector3(...fi.o));const q=new THREE.Vector3();if(!ray.ray.intersectPlane(pl,q))return null;
 const w=[q.x-fi.o[0],q.y-fi.o[1],q.z-fi.o[2]],p2=[v3.dot(w,fi.u),v3.dot(w,fi.v)];
 const h=fi.loops.find(l=>l.hole&&inPoly(l.pl,p2));return h?{loop:h,pt:[q.x,q.y,q.z]}:null;
}
function toggleHole(fills,fi,hh){const i=fills.findIndex(fp=>{const w=v3.sub(fp,fi.o);return inPoly(hh.loop.pl,[v3.dot(w,fi.u),v3.dot(w,fi.v)]);});if(i>=0)fills.splice(i,1);else fills.push(hh.pt);}
function fitCylinder(hit){
 const g=bodyMesh.geometry,pa=g.attributes.position,na=g.attributes.normal,ids=[hit.face.a,hit.face.b,hit.face.c];
 const P=ids.map(i=>[pa.getX(i),pa.getY(i),pa.getZ(i)]),Nn=ids.map(i=>v3.norm([na.getX(i),na.getY(i),na.getZ(i)]));
 let best=null;for(let i=0;i<3;i++)for(let j=i+1;j<3;j++){const cr=v3.cross(Nn[i],Nn[j]),l=Math.hypot(...cr);if(!best||l>best.l)best={i,j,l,cr};}
 if(!best||best.l<0.01)return null;
 let a=v3.norm(best.cr);if(a[2]<-0.01||(Math.abs(a[2])<=0.01&&(a[0]+a[1])<0))a=a.map(c=>-c);
 a=a.map(c=>Math.abs(c)<0.003?0:c);a=v3.norm(a);
 const pr=(v)=>v3.sub(v,a.map(c=>c*v3.dot(v,a)));
 const pA=P[best.i],pB=P[best.j],nA=v3.norm(pr(Nn[best.i])),nB=v3.norm(pr(Nn[best.j]));
 // pA - s*nA = pB - t*nB (i planet vinkelret på aksen)
 const d=pr(v3.sub(pB,pA)),k=v3.dot(nA,nB),den=1-k*k;if(den<1e-8)return null;
 const s=(-v3.dot(d,nA)+k*v3.dot(d,nB))/den;
 let c=v3.sub(pA,nA.map(x=>x*s));
 const hp=[hit.point.x,hit.point.y,hit.point.z];c=v3.sub(c,a.map(x=>x*v3.dot(v3.sub(c,hp),a)));
 const rv=v3.sub(hp,c),Rr=Math.hypot(...rv);if(!(Rr>0.05&&Rr<1e5))return null;
 const sn=hit.normal?[hit.normal.x,hit.normal.y,hit.normal.z]:Nn[0];
 return {a,c,R:Rr,e1:v3.norm(rv),convex:v3.dot(sn,rv)>0};
}
// Find den feature (cylinder, hul eller cirkel i en skitse), som den runde flade kommer fra.
// Én trekant giver kun et skøn. Her rettes midte og radius ind efter hele den runde flade.
function finFit(f,g){
 if(!f||!g||!lastMesh)return f;const {pos,idx}=lastMesh,e1=f.e1,e2=v3.cross(f.a,e1),q=[];
 for(const t of g.tris)for(let k=0;k<3;k++){const i=idx[t*3+k]*3,w=[pos[i]-f.c[0],pos[i+1]-f.c[1],pos[i+2]-f.c[2]];q.push([v3.dot(w,e1),v3.dot(w,e2)]);}
 let sx=0,sy=0;for(const p of q){sx+=p[0];sy+=p[1];}const mx=sx/q.length,my=sy/q.length;let uu=0,vv=0,uv=0,a=0,b=0;
 for(const p of q){const u=p[0]-mx,v=p[1]-my,z=u*u+v*v;uu+=u*u;vv+=v*v;uv+=u*v;a+=u*z;b+=v*z;}
 const d=uu*vv-uv*uv;if(Math.abs(d)<1e-9)return f;const cx=(a*vv-b*uv)/(2*d),cy=(b*uu-a*uv)/(2*d),R=Math.sqrt(cx*cx+cy*cy+(uu+vv)/q.length);
 if(!(R>0.05)||q.some(p=>Math.abs(Math.hypot(p[0]-mx-cx,p[1]-my-cy)-R)>Math.max(0.05,R*0.01)))return f;
 const hp=f.c.map((v,i)=>v+e1[i]*f.R),c=f.c.map((v,i)=>v+e1[i]*(mx+cx)+e2[i]*(my+cy));return {...f,c,R,e1:v3.norm(v3.sub(hp,c))};
}
function matchCircle(fit){
 if(!fit)return null;const end=endIdx(),tol=Math.max(0.2,fit.R*0.04);
 const same=(A,B,Rad)=>{A=v3.norm(A);if(Math.abs(v3.dot(A,fit.a))<0.995)return false;const w=v3.sub(fit.c,B),off=v3.sub(w,A.map(x=>x*v3.dot(w,A)));return Math.hypot(...off)<tol&&Math.abs(Rad-fit.R)<tol;};
 const pn=(pl,fr)=>pl==='F'&&fr?fr.n:pl==='XZ'?[0,-1,0]:pl==='YZ'?[1,0,0]:[0,0,1];
 let hitm=null;
 P.features.forEach((f,i)=>{if(hitm||i>=end||f.off||R.st[f.id]!=='ok')return;
  if(f.type==='cyl'&&Math.abs(N(f.d)-N(f.d2??f.d))<1e-9){const A=f.axis==='x'?[1,0,0]:f.axis==='y'?[0,1,0]:[0,0,1];if(same(A,[N(f.x),N(f.y),N(f.z)],N(f.d)/2))hitm={f,get:()=>N(f.d)/2,set:r=>{f.d=Math.round(r*2*100)/100;f.d2=f.d;}};}
  if(f.type==='hole'){if(same(pn(f.plane),p2w(f.plane,N(f.u),N(f.v),N(f.offset)),N(f.d)/2))hitm={f,get:()=>N(f.d)/2,set:r=>{f.d=Math.round(r*2*100)/100;}};}
  if(f.type==='extrude'){const sk=feat(f.sketch);if(!sk)return;(sk.profiles||[]).forEach(p=>{if(hitm||p.type!=='circle')return;
   if(same(pn(sk.plane,sk.frame),p2w(sk.plane,N(p.x),N(p.y),N(sk.offset),sk.frame),N(p.d)/2))hitm={f:sk,get:()=>N(p.d)/2,set:r=>{p.d=Math.round(r*2*100)/100;}};});}
 });
 return hitm;
}
// Hvor langt der er fra skitseplanet og ind til emnet under profilen (til runde flader).
function sagUnder(f){
 if(!bodyMesh||f.plane!=='F'||!f.frame)return 0;const cs=sketchCS(f.profiles);if(!cs){gc();return 0;}
 const pl=cs.toPolygons(),b=cs.bounds();gc();const pts=[];pl.forEach(q=>q.forEach(p=>pts.push(p)));
 for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const p=[b.min[0]+(b.max[0]-b.min[0])*i/10,b.min[1]+(b.max[1]-b.min[1])*j/10];let c=false;for(const q of pl)if(inPoly(q,p))c=!c;if(c)pts.push(p);}
 const n=new THREE.Vector3(...f.frame.n),dir=n.clone().negate();let sag=0;
 for(const [x,y] of pts){const w=p2w('F',x,y,N(f.offset)+0.001,f.frame);ray.set(new THREE.Vector3(...w),dir);ray.far=1e4;const h=ray.intersectObject(bodyMesh,false)[0];if(h&&h.distance<200)sag=Math.max(sag,h.distance);}
 ray.far=Infinity;return sag;
}
function featLocal(f){
 if(!f)return null;
 if(f.type==='extrude'){const sk=feat(f.sketch);if(!sk||sk.type!=='sketch')return null;const b=sketchBasis(sk),d=N(f.dist),a=Math.abs(d),rev=(f.dir==='reverse')!==(d<0),st=N(f.start);
  let z0,z1;if(f.dir==='sym'){z0=-a/2;z1=a/2;}else if(st&&st<a){[z0,z1]=rev?[-a,-st]:[st,a];}else [z0,z1]=rev?[-a,0]:[0,a];
  return {f,owner:sk,cut:f.op==='cut',b,z0,z1,loops:R.skPolys[sk.id]||[],toW:(x,y,z)=>[0,1,2].map(i=>b.o[i]+b.u[i]*x+b.v[i]*y+b.n[i]*z),toL:p=>{const w=v3.sub(p,b.o);return [v3.dot(w,b.u),v3.dot(w,b.v),v3.dot(w,b.n)];}};}
 if(f.type==='box'){const w=Math.abs(N(f.w)),d=Math.abs(N(f.d)),h=Math.abs(N(f.h)),x0=N(f.x)-(f.center?w/2:0),y0=N(f.y)-(f.center?d/2:0),z0=N(f.z)-(f.center===true?h/2:0);
  return {f,owner:f,cut:f.op==='cut',b:{n:[0,0,1]},loops:[[[x0,y0],[x0+w,y0],[x0+w,y0+d],[x0,y0+d]]],z0,z1:z0+h,toW:(x,y,z)=>[x,y,z],toL:p=>p.slice()};}
 if(f.type==='cyl'&&Math.abs(N(f.d)-N(f.d2??f.d))<1e-9){const r=Math.abs(N(f.d))/2,h=Math.abs(N(f.h)),c=[N(f.x),N(f.y),N(f.z)];
  const A=f.axis==='x'?{u:[0,1,0],v:[0,0,1],n:[1,0,0]}:f.axis==='y'?{u:[0,0,1],v:[1,0,0],n:[0,1,0]}:{u:[1,0,0],v:[0,1,0],n:[0,0,1]};
  const ring=Array.from({length:64},(_,k)=>[r*Math.cos(k/64*2*Math.PI),r*Math.sin(k/64*2*Math.PI)]);
  return {f,owner:f,cut:f.op==='cut',b:A,loops:[ring],z0:0,z1:h,toW:(x,y,z)=>[0,1,2].map(i=>c[i]+A.u[i]*x+A.v[i]*y+A.n[i]*z),toL:p=>{const w=v3.sub(p,c);return [v3.dot(w,A.u),v3.dot(w,A.v),v3.dot(w,A.n)];}};}
 return null;
}
function cornerList(L){ // [{pi,ci,pt}] for et feature
 if(L.C)return L.C;
 if(L.f.type==='box'){const w=Math.abs(N(L.f.w)),d=Math.abs(N(L.f.d));return cornerPts({type:'rect',x:L.loops[0][0][0]+w/2,y:L.loops[0][0][1]+d/2,w,h:d,a:0}).map((pt,ci)=>({pi:-1,ci,pt}));}
 if(L.f.type==='extrude'){const out=[];(L.owner.profiles||[]).forEach((p,pi)=>{const c=cornerPts(p);if(c&&c.length>=3)c.forEach((pt,ci)=>out.push({pi,ci,pt}));});return out;}
 return [];
}
function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dy*t);}
let FS=null;const faceG=new THREE.Group(),hovG=new THREE.Group();scene.add(faceG);scene.add(hovG);
const fMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const matFace=fMat(ACC,0.42),matFill=fMat(ACC,0.78),matHov=fMat(ACC,0.2);
function faceInfo(){const f=sel&&feat(sel);if(f&&f.type==='pull')return R.pull[f.id]||null;return FS&&FS.info||null;}
function computeFS(){
 if(!FS||!lastMesh){FS=null;return;}if(FS.curved)return;
 try{const i=faceRegion(lastMesh.pos,3,lastMesh.idx,FS);FS.info={u:i.u,v:i.v,n:i.n,o:i.o,loops:i.loops,area:i.area};}catch(e){FS=null;}gc();
}
function drawFace(){
 disposeGroup(faceG);const f=sel&&feat(sel);
 if(f&&f.type==='loft'&&R.loftPath[f.id])faceG.add(tyk(R.loftPath[f.id],ACC,2.6));
 if(FS&&FS.curved&&!f&&bodyMesh){
  const g=grupper(),h=FS.gi!=null&&g&&g.alle[FS.gi];if(h&&h.rund)faceG.add(new THREE.Mesh(gruppeGeo(h),matFace));
  faceG.add(kugle(V(FS.seed),ACC,4));return dirty();}
 const fi=faceInfo();
 if(fi){const mat=new THREE.Matrix4().makeBasis(V(fi.u),V(fi.v),V(fi.n)).setPosition(...fi.o),w=p=>[0,1,2].map(i=>fi.o[i]+fi.u[i]*p[0]+fi.v[i]*p[1]);
  if(!(f&&f.type==='pull'))faceG.add(polyMesh(fi.loops.filter(l=>!l.filled).map(l=>l.pl),mat,matFace));
  for(const l of fi.loops){if(l.filled)faceG.add(polyMesh([area2(l.pl)>0?l.pl:[...l.pl].reverse()],mat,matFill));faceG.add(tyk([...l.pl,l.pl[0]].map(w),ACC,l.hole&&!l.filled?1.6:2.2,l.hole&&!l.filled?1.4:0));}}
 // målstreger fra hul/tekst ind til fladens kanter
 const pi=f&&posInfo(f);if(pi&&pi.bb){const [x,y]=pi.get(),w=q=>p2w('F',q[0],q[1],0.02,f.frame);
  faceG.add(tyk([w([pi.bb[0],y]),w([x,y])],ACC,1.6));faceG.add(tyk([w([x,pi.bb[1]]),w([x,y])],ACC,1.6));faceG.add(kugle(V(w([x,y])),ACC,4));}
 dirty();
}
/* ---- placering på en flade: afstand til venstre og nederste kant ---- */
function fladeMål(body,f){
 const c=f.type==='text'?[N(f.du),N(f.dv)]:[N(f.u),N(f.v)],sd=p2w('F',c[0],c[1],0,f.frame),m=body.getMesh();
 const r=faceRegion(m.vertProperties,m.numProp,m.triVerts,{n:f.frame.n,seed:sd,fills:[]}),fr=f.frame,ud=[];
 for(const l of r.loops)if(!l.hole)for(const p of l.pl){const w=[0,1,2].map(i=>r.o[i]+r.u[i]*p[0]+r.v[i]*p[1]-fr.o[i]);ud.push([v3.dot(w,fr.u),v3.dot(w,fr.v)]);}
 const xs=ud.map(p=>p[0]),ys=ud.map(p=>p[1]);return {bb:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)],mid:centroid(ud)};
}
function posInfo(f){if(!f||!f.frame||(f.type!=='hole'&&f.type!=='text')||f.wrap)return null;const k=f.type==='text'?['du','dv']:['u','v'],b=R.flade&&R.flade[f.id];
 return {bb:b&&b.bb,mid:b&&b.mid,get:()=>[N(f[k[0]]),N(f[k[1]])],set:(x,y)=>{if(x!=null)f[k[0]]=r2(x);if(y!=null)f[k[1]]=r2(y);}};}

/* ---- hvad peger musen på? ---- */
const HOV={key:null,raf:0,e:null};
function hoverOff(){HOV.key=null;disposeGroup(hovG);vp.style.cursor='';dirty();}
function skitseVed(){let best=null;for(const {pl,f} of R.skl||[]){if(!SET_VIS.skitser)break;const b=sketchBasis(f),den=V(b.n).dot(ray.ray.direction);if(Math.abs(den)<1e-4)continue;const t=V(b.o).sub(ray.ray.origin).dot(V(b.n))/den;if(t<0)continue;const q=ray.ray.at(t,new THREE.Vector3()),w=[q.x-b.o[0],q.y-b.o[1],q.z-b.o[2]],p=[v3.dot(w,b.u),v3.dot(w,b.v)];let c=false;for(const o of pl)if(inPoly(o,p))c=!c;if(c&&(!best||t<best.t))best={t,f,pl};}return best;}
function målVed(e){ // → {k:'kant'|'flade'|'skitse'|'plan', …}
 if(PICK.on&&PICK.cmd==='sketch'){ray.setFromCamera(ndc(e),camera);const pm=ray.intersectObjects(planG.children,false)[0],h=rayHit(e);if(h&&(!pm||h.distance<pm.distance+0.01))return fladeVed(h);return pm?{k:'plan',id:'p'+pm.object.userData.plan,plan:pm.object.userData.plan,m:pm.object}:null;}
 if(CM.on){const k=kantVed(e,CM.L,CM.mesh,TOUCH?22:13);return k?{k:'kant',id:k}:null;}
 const h=rayHit(e);
 if(!PICK.on&&bodyMesh&&bodyG.visible){EL=EL||emFeatures();const k=kantVed(e,EL,bodyMesh,TOUCH?11:6);if(k)return {k:'kant',id:k};}
 if(!PICK.on){ray.setFromCamera(ndc(e),camera);const s=skitseVed();if(s&&(!h||s.t<=h.distance+0.05))return {k:'skitse',id:'s'+s.f.id,f:s.f,pl:s.pl};}
 return h?fladeVed(h):null;
}
function fladeVed(h){const g=grupper(),a=g&&g.af[h.faceIndex];return a?{k:'flade',id:'f'+a.i,g:a,h}:null;}
function hover(){
 HOV.raf=0;const e=HOV.e;if(!e||GZ.drag||!R.info&&!PICK.on&&!(R.skl||[]).length)return;
 if(MS.on){const m=målPunkt(e);drawMeasure(m);målTekst(m);return;}
 const gz=gzVed(e);if(gz){if(HOV.key!=='gz'+gz.id){hoverOff();HOV.key='gz'+gz.id;gzHot(gz.id);}vp.style.cursor='grab';return;}gzHot(null);
 const t=målVed(e);if(!t){if(HOV.key)hoverOff();return;}
 if(HOV.key===t.id)return;disposeGroup(hovG);HOV.key=t.id;vp.style.cursor='pointer';
 if(t.k==='flade'){if(!(FS&&FS.gi===t.g.i&&!sel)){const m=new THREE.Mesh(gruppeGeo(t.g),matHov);hovG.add(m);}}
 else if(t.k==='kant')for(const l of kantLinjer(t.id,CM.on?CM.L:EL))hovG.add(tyk(l,ACC,CM.on&&CM.picks.includes(t.id)?4.4:3.4));
 else if(t.k==='skitse')hovG.add(polyMesh(t.pl,planM(t.f),matHov));
 else if(t.k==='plan'){const m=new THREE.Mesh(t.m.geometry.clone(),fMat(PLG[t.plan].c,0.24));m.matrixAutoUpdate=false;m.matrix.copy(t.m.matrixWorld);hovG.add(m);}
 dirty();
}
cv.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||e.buttons)return;HOV.e=e;if(!HOV.raf)HOV.raf=requestAnimationFrame(hover);});
cv.addEventListener('pointerleave',()=>{HOV.e=null;if(MS.on)drawMeasure();if(HOV.key)hoverOff();gzHot(null);});

/* ---- klik ---- */
let down=null,klikEnd=null;
cv.addEventListener('pointerdown',e=>{down=e.isPrimary?{x:e.clientX,y:e.clientY}:null;});
cv.addEventListener('pointerup',e=>{if(!down)return;const mv=Math.hypot(e.clientX-down.x,e.clientY-down.y)>(e.pointerType==='touch'?9:4);down=null;if(mv||e.button!==0)return;klik(e);});
function klik(e){
 lukFlyout();
 if(document.activeElement&&document.activeElement!==document.body)document.activeElement.blur();
 if(MS.on){const m=målPunkt(e);if(!m)return;if(MS.pts.length>=2)MS.pts=[];MS.pts.push(m.p.clone());drawMeasure();renderPanel();updateStatus();return;}
 if(CM.on){const k=kantVed(e,CM.L,CM.mesh,TOUCH?22:13);if(k)kantVælg(k);else toast('Klik tættere på en kant eller et hjørne');return;}
 const f=sel&&feat(sel);
 if(!PICK.on&&f){
  if(f.type==='pull'&&R.pull[f.id]){rayHit(e);const fi=R.pull[f.id],hh=holeAt({...fi,o:plus(fi.o,fi.n,N(f.dist))},e);if(hh){hh.pt=plus(hh.pt,fi.n,-N(f.dist));f.fills=f.fills||[];toggleHole(f.fills,R.pull[f.id],hh);commit();rebuild();renderPanel();return;}}
  // Klik på samme flade flytter hullet eller teksten derhen.
  const pi=posInfo(f);if(pi){const h=rayHit(e);if(h){const w=v3.sub(h.point.toArray(),f.frame.o);if(Math.abs(v3.dot(w,f.frame.n))<0.02&&h.face.normal.dot(V(f.frame.n))>0.99){const s=trinlængde();pi.set(Math.round(v3.dot(w,f.frame.u)/s)*s,Math.round(v3.dot(w,f.frame.v)/s)*s);commit();rebuild();renderPanel();return;}}}
 }
 if(!PICK.on&&FS&&FS.info&&!f){rayHit(e);const hh=holeAt(FS.info,e);if(hh){const h=rayHit(e);const inde=!h||h.distance>ray.ray.origin.distanceTo(V(hh.pt))-0.02;if(inde){toggleHole(FS.fills,FS.info,hh);computeFS();drawFace();updateGizmo();renderPanel();return;}}}
 const t=målVed(e);hoverOff();
 if(PICK.on){if(!t)return;if(t.k==='plan'){const p=t.plan;pickLuk();nySkitse({plane:p});return;}if(t.k==='flade'){const c=PICK.cmd;pickLuk();vælgFlade(t);if(FS)påFlade(c);}return;}
 if(!t){if(sel)færdig(true);else if(FS){FS=null;drawFace();renderPanel();}return;}
 if(sel)færdig(true,true);
 if(t.k==='kant'){kantStart('round',t.id);return;}
 if(t.k==='skitse'){FS=null;openStep(t.f.id);return;}
 if(t.k==='flade'){const h=rayHit(e),t2=h&&fladeVed(h);if(t2)vælgFlade(t2);}
}
const trinlængde=()=>{const p=mmPrPx();return p<0.06?0.1:p<0.35?0.5:p<1.2?1:5;};
function vælgFlade(t){
 const h=t.h,seed=h.point.toArray();
 if(t.g.rund){const sn=h.normal?h.normal.clone().normalize():h.face.normal.clone();let n=v3.norm(sn.toArray().map(c=>Math.abs(c)<0.02?0:c));const fit=finFit(fitCylinder(h),t.g);FS={curved:true,seed,n,fills:[],info:null,fit,gi:t.g.i,circ:matchCircle(fit)};}
 else{const n=v3.norm(t.g.n.map(c=>Math.abs(c)<2e-4?0:c)).map(c=>Math.round(c*1e7)/1e7);FS={seed,n,fills:[],gi:t.g.i};computeFS();if(!FS){toast('Fladen kunne ikke vælges – prøv et andet sted på den');}}
 drawFace();updateGizmo();renderPanel();updateStatus();
}

/* ---- vælg et sted: bruges når et værktøj mangler en flade eller et plan ---- */
const PICK={on:false,cmd:null};
function pickStart(cmd){færdigAlt();PICK.on=true;PICK.cmd=cmd;FS=null;
 if(cmd==='sketch'){const b=bounds(),s=b.getSize(new THREE.Vector3()),m=Math.max(60,Math.max(s.x,s.y,s.z)*1.25);planG.children.forEach(c=>{c.scale.set(m,m,1);});planG.visible=true;if(!R.info)view(VIEWS.iso);}
 drawFace();updateGizmo();renderPanel();renderRibbon();updateStatus();}
function pickLuk(){if(!PICK.on)return;PICK.on=false;PICK.cmd=null;planG.visible=SET_VIS.planer;hoverOff();renderPanel();renderRibbon();updateStatus();}
function påFlade(c){if(c==='sketch')sketchOnFace();else if(c==='hole')hulPåFlade();else if(c==='text')textOnFace();else if(c==='pull'){if(FS.info)createPull();else toast('Træk flade virker på plane flader. Runde flader ændres med den orange pil.');}}
function sketchOnFace(){
 if(!FS)return;const fr=sketchFrame(FS.n,FS.seed),f={plane:'F',frame:fr,offset:0,onCurved:!!FS.curved};FS=null;drawFace();nySkitse(f);
}
function hulPåFlade(){
 if(!FS)return;const fr=sketchFrame(FS.n,FS.seed),w=v3.sub(FS.seed,fr.o),s=trinlængde(),q=x=>r2(Math.round(x/s)*s);
 let u=q(v3.dot(w,fr.u)),v=q(v3.dot(w,fr.v));if(FS.curved){u=r2(v3.dot(w,fr.u));v=q(v3.dot(w,fr.v));}
 const før=[...P.features].reverse().find(f=>f.type==='hole'),arv=før?{d:før.d,csk:før.csk,cb:før.cb,cbd:før.cbd,skr:før.skr}:{};
 nytTrin('hole',{plane:'F',frame:fr,offset:0,u,v,...arv});
}
function textOnFace(){
 if(!FS)return;let extra;
 if(FS.curved){const ft=FS.fit;if(!ft)return toast('Kunne ikke finde midten af den runde flade her');
  const rd=v=>v.map(x=>Math.round(x*1e6)/1e6);extra={wrap:{c:rd(ft.c),a:rd(ft.a),e1:rd(ft.e1),R:Math.round(ft.R*1000)/1000},radius:Math.round(ft.R*100)/100,size:Math.max(2,Math.min(12,Math.round(ft.R*0.5))),mode:ft.convex?'cut':'emboss'};}
 else{const fr=sketchFrame(FS.n,FS.seed),b=FS.info.loops.find(l=>!l.hole).pl,xs=b.map(p=>p[0]),ys=b.map(p=>p[1]),br=Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));extra={frame:Object.assign(fr,{o:FS.seed.map(x=>Math.round(x*1e4)/1e4)}),size:Math.max(2,Math.min(20,Math.round(br*0.3)))};}
 nytTrin('text',extra);if(!TOUCH)setTimeout(()=>{const i=document.querySelector('#panel [data-f=text]');if(i){i.focus();i.select();}},60);
}
function createPull(dist){if(!FS||!FS.info)return pickStart('pull');nytTrin('pull',{seed:FS.seed.map(r2),n:FS.n.slice(),fills:FS.fills.map(p=>p.map(r2)),...(dist!=null?{dist}:{})});}

/* ---------- trækpile ---------- */
const GZ={grp:new THREE.Group(),h:[],drag:null,hot:null};scene.add(GZ.grp);
const matGz=new THREE.MeshBasicMaterial({color:ACC,depthTest:false,transparent:true,toneMapped:false}),matGzH=new THREE.MeshBasicMaterial({color:0xffb27a,depthTest:false,transparent:true,toneMapped:false}),matGzP=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,depthTest:false});
function faceCenter(fi){const c=centroid((fi.loops.find(l=>!l.hole)||fi.loops[0]).pl);return [0,1,2].map(i=>fi.o[i]+fi.u[i]*c[0]+fi.v[i]*c[1]);}
const plus=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
function håndtag(){ // → [{id,O,D,base,set(v),fmt(v),felt}]
 const f=sel&&feat(sel);if(CM.on||MS.on||SK.open||PICK.on)return [];
 const mm=v=>fmt(v,2)+' mm';
 if(f){if(endIdx()<=P.features.indexOf(f)||f.off)return [];
  if(f.type==='pull'&&R.pull[f.id]){const fi=R.pull[f.id],d=N(f.dist),s=d<0?-1:1;return [{id:'d',O:plus(faceCenter(fi),fi.n,d),D:fi.n,s,base:d,k:1,set:v=>{f.dist=v||0.5;},fmt:mm,felt:'dist',v:d}];}
  if(f.type==='extrude'&&!(f.op==='cut'&&f.ext==='all')){const sk=feat(f.sketch),pl=sk&&R.skPolys[sk.id];if(!pl)return [];let o=null,ba=0;for(const q of pl){const a=area2(q);if(a>ba){ba=a;o=q;}}if(!o)return [];
   const b=sketchBasis(sk),c=centroid(o),C=[0,1,2].map(i=>b.o[i]+b.u[i]*c[0]+b.v[i]*c[1]),d=N(f.dist),sym=f.dir==='sym',r=f.dir==='reverse'?-1:1,n=b.n.map(x=>x*r);
   return [{id:'d',O:plus(C,n,sym?Math.abs(d)/2:d),D:n,s:d<0&&!sym?-1:1,base:d,k:sym?2:1,set:v=>{f.dist=v||0.5;autoOp(f);},fmt:mm,felt:'dist',v:d}];}
  if(f.type==='box'){const w=N(f.w),d=N(f.d),h=N(f.h),c=!!f.center,x0=N(f.x)-(c?w/2:0),y0=N(f.y)-(c?d/2:0),z0=N(f.z)-(f.center===true?h/2:0),pos=v=>Math.max(0.1,v);
   return [{id:'w',O:[x0+w,y0+d/2,z0+h/2],D:[1,0,0],base:w,k:c?2:1,set:v=>f.w=pos(v),fmt:mm},{id:'dy',O:[x0+w/2,y0,z0+h/2],D:[0,-1,0],base:d,k:c?2:1,set:v=>{const n=pos(v);if(!c)f.y=r2(N(f.y)-(n-N(f.d)));f.d=n;},fmt:mm},{id:'h',O:[x0+w/2,y0+d/2,z0+h],D:[0,0,1],base:h,k:f.center===true?2:1,set:v=>f.h=pos(v),fmt:mm}];}
  if(f.type==='cyl'){const A=f.axis==='x'?[1,0,0]:f.axis==='y'?[0,1,0]:[0,0,1],U=f.axis==='z'?[0.7071,-0.7071,0]:f.axis==='x'?[0,-1,0]:[1,0,0],o=[N(f.x),N(f.y),N(f.z)],h=N(f.h),d=N(f.d),lige=erLige(f);
   return [{id:'h',O:plus(o,A,h),D:A,base:h,k:1,set:v=>f.h=Math.max(0.1,v),fmt:mm},{id:'d',O:plus(plus(o,A,lige?h/2:0),U,d/2),D:U,base:d,k:2,set:v=>{v=Math.max(0.1,v);if(erLige(f))f.d2=v;f.d=v;},fmt:v=>'Ø '+mm(v)}];}
  if(f.type==='sphere'){const U=[0.7071,-0.7071,0];return [{id:'d',O:plus([N(f.x),N(f.y),N(f.z)],U,N(f.d)/2),D:U,base:N(f.d),k:2,set:v=>f.d=Math.max(0.1,v),fmt:v=>'Ø '+mm(v)}];}
  return [];}
 if(FS&&FS.info)return [{id:'ny',O:faceCenter(FS.info),D:FS.info.n,base:0,k:1,ny:true,fmt:mm,felt:'ny',v:0}];
 if(FS&&FS.curved&&FS.circ){const c=FS.circ,r=c.get(),sg=FS.fit.convex?1:-1,D=FS.fit.e1.map(x=>x*sg);return [{id:'circ',O:plus(FS.fit.c,FS.fit.e1,r),D,base:r*2,k:2*sg,set:v=>c.set(Math.max(0.1,v)/2),fmt:v=>'Ø '+mm(v),felt:'circ',v:r*2,efter:()=>{FS.seed=plus(FS.fit.c,FS.fit.e1,c.get());FS.gi=null;}}];}
 return [];
}
// Ved ekstrudering på en flade: ud = læg til, ind = skær væk – indtil man selv vælger.
function autoOp(f){if(!f.opA)return;const sk=feat(f.sketch);if(!sk||sk.plane!=='F')return;const ind=(N(f.dist)<0)!==(f.dir==='reverse');f.op=ind&&f.dir!=='sym'?'cut':'join';}
function updateGizmo(){
 disposeGroup(GZ.grp);GZ.h=håndtag();const F=$('gval');
 GZ.h.forEach(h=>{const g=new THREE.Group();g.position.set(...h.O);g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V(h.D).multiplyScalar(h.s||1));g.userData.id=h.id;
  const add=(ge,y,m)=>{const x=new THREE.Mesh(ge,m);x.position.y=y;x.renderOrder=12;g.add(x);return x;};const m=GZ.hot===h.id||GZ.drag&&GZ.drag.id===h.id?matGzH:matGz;
  add(new THREE.CylinderGeometry(1.5,1.5,34,14),17,m);add(new THREE.ConeGeometry(6.2,17,24),42,m);add(new THREE.SphereGeometry(3.2,16,12),0,m);h.pick=add(new THREE.CylinderGeometry(13,13,60,10),27,matGzP);GZ.grp.add(g);});
 const h=GZ.h.find(x=>x.felt);F.hidden=!h||(h.ny&&TOUCH);if(h&&document.activeElement!==$('gvali'))$('gvali').value=talTekst(h.v);$('gvalp').textContent=h&&h.felt==='circ'?'Ø':'';dirty();
}
function gzSkala(){for(const g of GZ.grp.children)g.scale.setScalar(mmPrPx(g.position)*(TOUCH?1.25:1));GZ.grp.updateMatrixWorld(true);for(const g of [mG,faceG])for(const m of g.children)if(m.userData.px)m.scale.setScalar(m.userData.px*mmPrPx(m.position));}
function gzVed(e){if(!GZ.h.length)return null;ray.setFromCamera(ndc(e),camera);let b=null;for(const h of GZ.h){const x=h.pick&&ray.intersectObject(h.pick,false)[0];if(x&&(!b||x.distance<b.d))b={d:x.distance,h};}return b&&b.h;}
function gzHot(id){if(GZ.hot===id)return;GZ.hot=id;GZ.grp.children.forEach(g=>g.children.forEach(m=>{if(m.material!==matGzP)m.material=g.userData.id===id?matGzH:matGz;}));dirty();}
function lineParam(e,o,d){ray.setFromCamera(ndc(e),camera);const rr=ray.ray,O=V(o),D=V(d),w0=O.clone().sub(rr.origin),b=D.dot(rr.direction),x=D.dot(w0),y=rr.direction.dot(w0),den=1-b*b;return den<1e-5?null:(b*y-x)/den;}
let gzRaf=0;
vp.addEventListener('pointerdown',e=>{
 if(e.target!==cv||e.button!==0||GZ.drag)return;const h=gzVed(e);if(!h)return;const D=v3.norm(h.D),t0=lineParam(e,h.O,D);if(t0==null)return;
 e.stopPropagation();e.preventDefault();controls.enabled=false;ANI=null;GZ.drag={id:h.id,O:h.O,D,t0,base:h.base,k:h.k,last:null,ny:h.ny,pid:e.pointerId};try{vp.setPointerCapture(e.pointerId);}catch(x){}vp.style.cursor='grabbing';gzHot(h.id);
},true);
vp.addEventListener('pointermove',e=>{
 const g=GZ.drag;if(!g||e.pointerId!==g.pid)return;const t=lineParam(e,g.O,g.D);if(t==null)return;
 const s=e.shiftKey?0.1:trinlængde();let v=Math.round((g.base+(t-g.t0)*g.k)/s)*s;v=Math.round(v*1000)/1000;if(v===g.last)return;g.last=v;
 if(g.ny){if(!v)return;const før=last;const nf=addFeat('pull',{seed:FS.seed.map(r2),n:FS.n.slice(),fills:FS.fills.map(p=>p.map(r2)),dist:v});FS=null;sel=nf.id;ED.id=nf.id;ED.før=før;ED.ny=true;g.ny=false;g.id='d';renderPanel();}
 const h=GZ.h.find(x=>x.id===g.id);if(h&&h.set)h.set(v);else if(sel)feat(sel).dist=v||0.5;
 g.txt=(h||{fmt:x=>fmt(x,2)+' mm'}).fmt(v);
 if(!gzRaf)gzRaf=requestAnimationFrame(()=>{gzRaf=0;rebuild();});
});
const gzEnd=e=>{const g=GZ.drag;if(!g||e.pointerId!==g.pid)return;GZ.drag=null;controls.enabled=true;vp.style.cursor='';gzHot(null);const h=GZ.h.find(x=>x.id===g.id);if(h&&h.efter&&g.last!=null)h.efter();if(g.last!=null)commit();rebuild();if(FS&&FS.curved&&bodyMesh)genfindRund();};
vp.addEventListener('pointerup',gzEnd);vp.addEventListener('pointercancel',gzEnd);
// Efter en ny diameter har fladen andre trekanter – find den igen, så den stadig lyser op.
function genfindRund(){ray.set(V(plus(FS.seed,FS.n,FS.fit.convex?5:0.5)),V(FS.n).negate());const h=ray.intersectObject(bodyMesh,false)[0],t=h&&fladeVed(h);if(t){FS.gi=t.g.i;drawFace();}}
$('gvali').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();gvalSæt(true);}else if(e.key==='Escape'){e.stopPropagation();e.target.blur();updateGizmo();}});
$('gvali').addEventListener('focus',e=>e.target.select());$('gvali').addEventListener('blur',()=>gvalSæt(false));
$('gvali').addEventListener('input',()=>{const h=GZ.h.find(x=>x.felt),v=parseTal($('gvali').value);if(h&&!h.ny&&h.set&&isFinite(v)&&v){h.set(v);rebuild();}});
function gvalSæt(ok){const h=GZ.h.find(x=>x.felt);if(!h)return;const v=parseTal($('gvali').value);if(!isFinite(v)){updateGizmo();return;}
 if(h.ny){if(v){createPull(r2(v));if(ok)færdig(true);}return;}if(v&&v!==h.v){h.set(v);h.efter&&h.efter();commit();rebuild();}else commit();if(ok&&sel)færdig(true);else if(ok)$('gvali').blur();}

/* ---------- kanter: afrund og affas ---------- */
const CM={on:false,kind:'round',r:3,picks:[],failed:[],base:null,L:null,mesh:null,valg:'skarp',max:0};
const emG=new THREE.Group();scene.add(emG);
function emFeatures(){const end=endIdx();return P.features.filter((f,i)=>i<end&&!f.off&&R.st[f.id]==='ok'&&FILLETABLE.includes(f.type)).map(featLocal).filter(Boolean).map(kantSpor()).map(L=>{L.sider=['top','bot'].filter(s=>sideOk(L,s));return L;});}
 // Er der trukket i en flade efter trinnet, sidder dets kanter et andet sted. Her findes de, hvor de er nu.
function kantSpor(){
 let S=null;try{S=sporKanter(true);}catch(e){}const M=new Map();
 if(S)for(const I of S.krop){if(I.kopi||I.spejl>=0)continue;const E={};for(const s of ['top','bot'])E[s]=I[s].map(e=>{const pl=e.cs.toPolygons(),fp=e.fp&&e.fp.toPolygons(),i=p=>{let c=false;for(const q of fp)if(inPoly(q,p))c=!c;return c;};
   if(!fp)return {z:e.z,pl,l:pl.map(q=>[...q,q[0]])};const l=[];for(const q of pl){let k=null;for(let j=0;j<q.length;j++){const a=q[j],b=q[(j+1)%q.length];if(i([(a[0]+b[0])/2,(a[1]+b[1])/2])){if(!k)l.push(k=[a]);k.push(b);}else k=null;}}return {z:e.z,pl,l};}).filter(e=>e.l.length);
  M.set(I.fid,{E,z0:E.bot.length?E.bot[0].z:I.bot[0].z,z1:E.top.length?E.top[E.top.length-1].z:I.top[0].z,C:I.C.map(c=>({pi:+c.k.split(':')[0],ci:+c.k.split(':')[1],pt:c.pt,z0:c.z0,z1:c.z1})),loops:I.top[0].cs.toPolygons(),toW:(x,y,z)=>[0,1,2].map(i=>I.o[i]+I.u[i]*x+I.v[i]*y+I.n[i]*z),toL:p=>lok(I,p)});}
 if(S)gc();
 return L=>{const m=M.get(L.f.id);return Object.assign(L,m||{E:{top:[{z:L.z1,l:L.loops.map(q=>[...q,q[0]])}],bot:[{z:L.z0,l:L.loops.map(q=>[...q,q[0]])}]}});};
}
const sideZ=(L,s)=>s==='top'?L.z1:L.z0,sideNavn=s=>s==='top'?'top':'bottom';
// På et trin, der skærer væk, kan kun lommens bund få runde kanter – ikke selve åbningen.
function sideOk(L,s){if(!L.cut)return true;if(L.f.ext==='all'||!bodyMesh)return false;const z=sideZ(L,s),sg=s==='top'?1:-1,pl=L.loops.find(p=>area2(p)>0);if(!pl)return false;
 const a=pl[0],b=pl[1],c=centroid(pl),m=[(a[0]+b[0])/2,(a[1]+b[1])/2],p=[m[0]+(c[0]-m[0])*0.15,m[1]+(c[1]-m[1])*0.15],o=V(L.toW(p[0],p[1],z-sg*0.1)),d=V(L.toW(p[0],p[1],z)).sub(o).normalize();
 ray.set(o,d);const h=ray.intersectObject(bodyMesh,false)[0];return !!h&&h.distance<0.25;}
const harKant=(fid,s)=>P.features.filter(x=>x.type==='fillet'&&x.ref===fid&&!x.off&&x[sideNavn(s)]).reduce((a,x)=>N(x.size),0);
function kantVed(e,LL,mesh,px){
 if(!mesh||!LL)return null;const pt=ndc(e);let h=null;for(const [dx,dy] of [[0,0],[5,0],[-5,0],[0,5],[0,-5]]){ray.setFromCamera(new THREE.Vector2(pt.x+dx*2/vw,pt.y+dy*2/vh),camera);h=ray.intersectObject(mesh,false).find(x=>!SEC.on||clip.distanceToPoint(x.point)>=0);if(h)break;}
 if(!h)return null;const p=h.point.toArray(),tol=px*mmPrPx(h.point);let best=null;const tag=(sc,key)=>{if(!best||sc<best.sc)best={sc,key};};
 for(const L of LL){const q=L.toL(p);
  for(const c of cornerList(L)){if(q[2]<(c.z0??L.z0)-tol||q[2]>(c.z1??L.z1)+tol)continue;const pr=L.f.type==='box'?L.f:L.owner.profiles[c.pi],cr=pr.cr&&N(pr.cr[c.ci])||0,d=Math.hypot(q[0]-c.pt[0],q[1]-c.pt[1]);if(d<tol+cr*0.55)tag(Math.max(0,d-cr*0.55)*0.9,'c:'+L.f.id+':'+c.pi+':'+c.ci);}
  for(const s of L.sider)for(const e of L.E[s]){let bd=Infinity;for(const l of e.l)for(let i=1;i<l.length;i++)bd=Math.min(bd,segDist(q,l[i-1],l[i]));const r=harKant(L.f.id,s)*0.6,dz=Math.abs(q[2]-e.z);if(bd<tol+r&&dz<tol+r)tag(Math.max(0,Math.max(dz,bd)-r),'e:'+L.f.id+':'+s);}}
 return best&&best.key;
}
function kantLinjer(key,LL){const [t,fid,a,b]=key.split(':'),L=(LL||[]).find(x=>x.f.id===fid);if(!L)return [];
 if(t==='c'){const c=cornerList(L).find(x=>x.pi===+a&&x.ci===+b);return c?[[L.toW(c.pt[0],c.pt[1],c.z0??L.z0),L.toW(c.pt[0],c.pt[1],c.z1??L.z1)]]:[];}
 return L.E[a].flatMap(e=>e.l.map(l=>l.map(q=>L.toW(q[0],q[1],e.z))));}
function emTarget(key){const [t,fid,a,b]=key.split(':'),f=feat(fid);if(!f)return null;if(t==='c'){const pr=f.type==='box'?f:(feat(f.sketch)||{profiles:[]}).profiles[+a];return pr?{t,f,pr,ci:+b}:null;}return {t,f,side:a};}
function emName(key){const T=emTarget(key);if(!T)return '';return T.t==='c'?`hjørne ${T.ci+1} på ${T.f.name}`:`${T.side==='top'?'top':'bund'} på ${T.f.name}`;}
function kantStart(kind,key){
 if(CM.on&&!key){CM.kind=kind;kantVis();renderRibbon();return;}
 færdigAlt();const LL=emFeatures();if(!LL.length){toast(R.info?'Runde kanter virker på kasser, cylindre og ekstruderinger':'Lav først et emne – så kan kanterne rundes');return;}
 FS=null;Object.assign(CM,{on:true,kind,picks:[],failed:[],base:JSON.stringify(P),L:LL,valg:'skarp'});CM.mesh=new THREE.Mesh(bodyMesh.geometry.clone(),matBody);CM.mesh.updateMatrixWorld();
 drawFace();if(key)kantVælg(key);else{renderPanel();renderRibbon();updateStatus();updateGizmo();}
}
function nuværendeKant(k){const T=emTarget(k);if(!T)return 0;return T.t==='c'?N(T.pr.cr&&T.pr.cr[T.ci]):harKant(T.f.id,T.side);}
function kantVælg(k){const i=CM.picks.indexOf(k);if(i>=0)CM.picks.splice(i,1);else{if(!CM.picks.length){const nu=P&&nuværendeKant(k);if(nu)CM.r=nu;else{const L=CM.L.find(x=>x.f.id===k.split(':')[1]);if(L)CM.r=Math.min(CM.r,Math.max(0.5,Math.floor((L.z1-L.z0)/2*2)/2));}}CM.picks.push(k);}kantVis();}
function kantAlle(){CM.picks=[];for(const L of CM.L){for(const s of L.sider)CM.picks.push('e:'+L.f.id+':'+s);for(const c of cornerList(L))CM.picks.push('c:'+L.f.id+':'+c.pi+':'+c.ci);}kantVis();}
// Vis resultatet med det samme. Kanter, der ikke kan få målet, bliver røde og følger valget i panelet.
function kantVis(tegn=true){
 P=JSON.parse(CM.base);CM.failed=[];const r=CM.r,ej=k=>CM.failed.push(k);
 for(const k of CM.picks){const T=emTarget(k);if(!T||T.t!=='c')continue;const pr=T.pr;pr.cr=pr.cr||{};pr.ct=pr.ct||{};delete pr.cr[T.ci];delete pr.ct[T.ci];if(r>0){pr.cr[T.ci]=r;if(CM.kind==='chamfer')pr.ct[T.ci]='chamfer';}}
 for(const k of CM.picks){const T=emTarget(k);if(!T||T.t!=='c'||!(r>0))continue;const b=T.f.type==='box',t=b?{type:'rect',x:0,y:0,w:T.f.w,h:T.f.d,r:0,a:0,cr:T.f.cr,ct:T.f.ct}:T.pr;profileCS(t);const w=CRW.get(t);if(w&&w.includes(T.ci))ej(k);}
 if(CM.valg==='skarp')for(const k of CM.failed){const T=emTarget(k);delete T.pr.cr[T.ci];delete T.pr.ct[T.ci];}
 for(const k of CM.picks){const T=emTarget(k);if(!T||T.t!=='e')continue;const sd=sideNavn(T.side);P.features.forEach(x=>{if(x.type==='fillet'&&x.ref===T.f.id)x[sd]=false;});if(!(r>0))continue;
  let q=r;const mx=kantMax(T.f,T.side);if(r>mx+1e-6){ej(k);if(CM.valg==='skarp'||mx<0.05)continue;q=mx;}
  let ff=P.features.find(x=>x.type==='fillet'&&x.em&&x.ref===T.f.id&&x.kind===CM.kind&&N(x.size)===q);
  if(!ff){const i=P.features.findIndex(x=>x.id===T.f.id);let j=i+1;while(P.features[j]&&P.features[j].type==='fillet'&&P.features[j].ref===T.f.id)j++;ff={id:uid(),type:'fillet',name:'Kanter på '+T.f.name,ref:T.f.id,kind:CM.kind,size:q,top:false,bottom:false,vertical:false,em:true};P.features.splice(j,0,ff);if(P.rollback!=null)P.rollback++;}
  ff[sd]=true;}
 const ryd=()=>{const væk=x=>x.type==='fillet'&&x.em&&!x.top&&!x.bottom&&!x.vertical;if(P.rollback!=null)P.rollback-=P.features.slice(0,P.rollback).filter(væk).length;P.features=P.features.filter(x=>!væk(x));};ryd();
 gc();rebuild();
 // En kant, der er flyttet af et træk, kan vise sig at være for smal. Den holdes skarp og vises rød.
 const nej=CM.picks.filter(k=>{const [t,fid,...s]=k.split(':');return R.kf&&R.kf[fid+':'+(t==='c'?'c:':'')+s.join(':')];});
 if(nej.length){for(const k of nej){if(!CM.failed.includes(k))ej(k);const T=emTarget(k);if(T.t==='c'){if(CM.valg==='skarp'){delete T.pr.cr[T.ci];delete T.pr.ct[T.ci];}}else P.features.forEach(x=>{if(x.type==='fillet'&&x.ref===T.f.id)x[sideNavn(T.side)]=false;});}ryd();rebuild();}
 drawEM();if(tegn)renderPanel();updateStatus();renderRibbon();updateGizmo();
}
function kantMax(f,side){const L=featLocal(f);if(!L)return 0;const M=CM.L&&CM.L.find(x=>x.f.id===f.id);
 if(M&&side&&M.E[side].some(e=>e.pl)){const h=Math.abs(M.z1-M.z0);return Math.min(...M.E[side].map(e=>maxKant(G(new W.CrossSection(e.pl,'NonZero')),h)));}
 let cs;if(f.type==='extrude')cs=sketchCS(feat(f.sketch).profiles||[]);else if(f.type==='box')cs=profileCS({type:'rect',x:0,y:0,w:f.w,h:f.d,r:0,a:0,cr:f.cr||{},ct:f.ct||{}});else{const r=Math.abs(N(f.d))/2;cs=G(W.CrossSection.circle(r,seg(r)));}
 const m=cs?maxKant(cs,L.z1-L.z0):0;return m;}
function drawEM(){disposeGroup(emG);if(CM.on)for(const k of CM.picks)for(const l of kantLinjer(k,CM.L))emG.add(tyk(l,CM.failed.includes(k)?RØD:ACC,CM.failed.includes(k)?3.6:2.6));dirty();}
function kantLuk(ok){if(!CM.on)return;const n=CM.picks.length,k=CM.kind,r=CM.r;CM.on=false;disposeGroup(emG);CM.mesh&&CM.mesh.geometry.dispose();CM.mesh=null;
 if(ok&&n){commit();toast(r>0?`${pl(n,'kant','kanter')} ${k==='chamfer'?'affaset':'afrundet'}`:`${pl(n,'kant','kanter')} gjort skarpe`);}else P=JSON.parse(CM.base);
 CM.picks=[];CM.failed=[];CM.base=null;rebuild();renderPanel();renderRibbon();updateStatus();}
