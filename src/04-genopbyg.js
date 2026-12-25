/* ---------- genopbygning ---------- */
let rbT=0;
function schedule(){clearTimeout(rbT);rbT=setTimeout(rebuild,40);}
// Det valgte trin vises farvet. Ved udskæring kun den del, der faktisk bliver skåret væk.
function skygge(før,tool,op){if(op!=='cut'||!før||!tool)return tool;const x=G(før.intersect(tool));return x.isEmpty()?tool:x;}
// Når emnet skal gemmes som CAD-fil, samles målene for hvert trin op her (se src/cad/byg.js).
let FANG=null;
const maskeAf=m=>{const g=m.getMesh();if(g.numProp===3)return {pos:Float32Array.from(g.vertProperties),idx:Uint32Array.from(g.triVerts)};const n=g.vertProperties.length/g.numProp,p=new Float32Array(n*3);for(let i=0;i<n;i++)for(let k=0;k<3;k++)p[i*3+k]=g.vertProperties[i*g.numProp+k];return {pos:p,idx:Uint32Array.from(g.triVerts)};};
function samlTrin(f,tool,op,body){
 const kasse=m=>{const b=m.boundingBox();return [...b.min,...b.max];},t={op},M={};if(tool){t.vol=tool.volume();t.bb=kasse(tool);M.t=maskeAf(tool);}
 if(body&&!body.isEmpty()){t.kvol=body.volume();t.kbb=kasse(body);M.k=maskeAf(body);}
 if(f.type==='text')t.txt=tekstBaner(f);if(f.type==='loft'){const s=loftSetup(f);t.loft={la:s.la,lb:s.lb,ba:s.ba,bb:s.bb,gA:s.gA,gB:s.gB,Pc:s.Pc};}
 if(FANG.nu&&FANG.nu.length)t.rund=FANG.nu.map(({I,c,sd,e,cs,mod,væk})=>{const b={o:I.o,u:I.u,v:I.v,n:I.n};return c?{...b,pt:c.pt.slice(),z0:c.z0,z1:c.z1,r:c.r,t:c.t}:{...b,z:e.z,pl:cs.toPolygons(),fp:e.fp?e.fp.toPolygons():null,væk:væk.map(x=>x.toPolygons()),r:mod.r,t:mod.t};});
 FANG.nu=null;FANG.trin[f.id]=t;FANG.maske[f.id]=M;
}
function rebuild(){
 if(!W)return;
 const t0=performance.now();
 const st={},cs={},refs={},tools={};let body=null,ghost=null;R.cs=cs;R.pull={};R.loftPath={};R.skPolys={};R.flade={};
 const end=endIdx();
 const SP=sporKanter(false),kf={};SKARP=ventende(SP);const vent=(i,b)=>SKARP&&b?rundVentende(b,SP,i,(fid,s,t)=>{kf[fid+':'+s]=t;},FANG&&(FANG.nu=[])):b;
 P.features.forEach((f,i)=>{
  if(i>=end||f.off)return;
  try{
   if(f.type==='sketch'){cs[f.id]=sketchCS(f.profiles||[]);R.skPolys[f.id]=cs[f.id]?cs[f.id].toPolygons():null;if(body)try{refs[f.id]=projectBody(body,f.plane,f.frame)}catch(e){}st[f.id]=cs[f.id]?'ok':'Skitsen er tom';if(!cs[f.id])st[f.id]='tom';return;}
   if(f.type==='pattern'||f.type==='cpattern'){
    const t=tools[f.ref];if(!t)throw new Error('Vælg det trin, der skal gentages');
    const copies=[];
    if(f.type==='pattern'){const nx=Math.max(1,Math.round(N(f.nx))),ny=Math.max(1,Math.round(N(f.ny)));if(nx*ny>400)throw new Error('For mange kopier (maks 400)');
     for(let a=0;a<nx;a++)for(let b=0;b<ny;b++){if(!a&&!b)continue;{const v=[0,0,0];v[{x:0,y:1,z:2}[f.a1||'x']]+=a*N(f.dx);v[{x:0,y:1,z:2}[f.a2||'y']]+=b*N(f.dy);copies.push(G(t.tool.translate(v)));}}}
    else{const n=Math.max(1,Math.round(N(f.count)));if(n>400)throw new Error('For mange kopier (maks 400)');const ang=N(f.angle)||360;const step=Math.abs(Math.abs(ang)-360)<1e-6?ang/n:ang/Math.max(1,n-1);
     const c=f.axis==='x'?[0,N(f.cx),N(f.cy)]:f.axis==='y'?[N(f.cx),0,N(f.cy)]:[N(f.cx),N(f.cy),0];
     for(let k=1;k<n;k++)copies.push(G(G(G(t.tool.translate(c.map(v=>-v))).rotate(axisRot(f.axis,step*k))).translate(c)));}
    const før=body;let u=null;for(const c of copies){body=apply(body,c,t.op);u=u?G(u.add(c)):c;}
    body=vent(i,body);
    if(f.id===sel)ghost=skygge(før,u,t.op);if(FANG)samlTrin(f,null,t.op,body);
    st[f.id]='ok';return;
   }
   if(f.type==='fillet'){const t=feat(f.ref);if(!t||!FILLETABLE.includes(t.type))throw new Error('Vælg en ekstrudering, kasse eller cylinder');if(!(N(f.size)>0))throw new Error('Størrelsen skal være større end 0');if(!f.top&&!f.bottom&&!f.vertical)throw new Error('Vælg hvilke kanter');
    if(P.features.indexOf(t)>i)throw new Error('Trinnet skal ligge før kanterne');const ts=st[t.id];if(ts&&ts!=='ok')throw new Error(t.name+': '+ts);if(f.id===sel&&tools[t.id])ghost=tools[t.id].tool;st[f.id]='ok';return;}
   if(f.type==='mirror'){
    if(!body)throw new Error('Der er ikke noget emne at spejle endnu');
    const n=f.plane==='XY'?[0,0,1]:f.plane==='XZ'?[0,1,0]:[1,0,0],o=N(f.offset);
    const mm=G(G(G(body.translate(n.map(v=>-v*o))).mirror(n)).translate(n.map(v=>v*o)));
    const nyt=f.id===sel?G(mm.subtract(body)):null;body=G(body.add(mm));if(nyt)ghost=nyt;if(FANG)samlTrin(f,null,'join',body);st[f.id]='ok';return;
   }
   if(f.id===sel&&f.frame&&!f.wrap&&body&&(f.type==='hole'||f.type==='text'))try{R.flade[f.id]=fladeMål(body,f)}catch(e){}
   const tool=SP&&SP.gemt[f.id]||makeTool(f,body);if(!tool)throw new Error('Ukendt trin');
   tools[f.id]={tool,op:f.type==='text'?(f.mode==='emboss'?'join':'cut'):f.type==='pull'&&(!f.op||f.op==='auto')?(N(f.dist)>=0?'join':'cut'):(f.op||'cut')};
   if(f.type==='hole'){tools[f.id].op='cut';if(!body)throw new Error('Der er ikke noget at bore i endnu');}
   const before=body;body=vent(i,apply(body,tool,tools[f.id].op));
   if(f.id===sel)ghost=skygge(before,tool,tools[f.id].op);if(FANG&&(body||before))samlTrin(f,tool,tools[f.id].op,body);
   st[f.id]=(tools[f.id].op!=='join'&&!before)?'Der er ikke noget emne at skære i endnu':'ok';
  }catch(e){st[f.id]=String(e&&e.message||e);}
 });
 if(FANG)FANG.vent=SKARP;SKARP=null;for(const k in kf){const [fid,side]=k.split(':'),s=side==='top'?'top':'bottom';if(side==='c')continue;P.features.forEach((x,i)=>{if(i<end&&!x.off&&x.type==='fillet'&&x.ref===fid&&x[s])st[x.id]=kf[k];});}R.kf=kf;
 R.st=st;R.refs=refs;
 // En tegning, der er brugt i et senere trin, skjules af sig selv (øjet i listen bestemmer, hvis det er brugt).
 const brugt=new Set();P.features.forEach((f,i)=>{if(i>=end||f.off)return;if(f.sketch)brugt.add(f.sketch);if(f.type==='loft'){brugt.add(f.a);brugt.add(f.b);}});R.brugt=brugt;
 const aktiv=sel&&feat(sel),skl=[];
 P.features.forEach((f,i)=>{if(f.type!=='sketch'||i>=end||f.off||!cs[f.id])return;const hl=f.id===sel||!!aktiv&&(aktiv.sketch===f.id||aktiv.a===f.id||aktiv.b===f.id);if(!hl&&!skitseVises(f))return;skl.push({pl:R.skPolys[f.id],f,hl});});
 let mesh=null,info=null,gmesh=null;
 if(body&&!body.isEmpty()){mesh=body.getMesh();const bb=body.boundingBox();info={vol:body.volume(),bb,tri:body.numTri()};}
 if(ghost&&!ghost.isEmpty())gmesh=ghost.getMesh();
 const gop=aktiv&&tools[aktiv.ref||aktiv.id]?tools[aktiv.ref||aktiv.id].op:'join';
 gc();
 R.info=info;R.ms=performance.now()-t0;R.skl=skl;
 setBody(mesh);setGhost(gmesh,gop);setSketchLines(skl);
 if(FS)computeFS();
 drawFace();updateGizmo();
 renderSteps();renderRibbon();updateStatus();PANEL.upd&&PANEL.upd();
 if(SK.open)skDraw();
}
const skitseVises=f=>f.show===true||(f.show!==false&&!(R.brugt&&R.brugt.has(f.id)));
