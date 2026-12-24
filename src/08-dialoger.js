/* ---------- startside og skabeloner ---------- */
const TOPF=z=>({o:[0,0,z],u:[1,0,0],v:[0,1,0],n:[0,0,1]});
const hul=(id,name,plane,offset,u,v,d,x={})=>({id,type:'hole',name,plane,offset,u,v,d,depth:10,through:true,csk:0,cb:0,cbd:3,...x});
const SKAB=[
 ['vinkel','Vinkelbeslag','Til hylder og hjørner',()=>[
  {id:'s1',type:'sketch',name:'Vinkel',plane:'XZ',offset:0,profiles:[{type:'poly',pts:[[0,0],[60,0],[60,4],[4,4],[4,60],[0,60]],cr:{0:6,3:5}}]},
  {id:'e1',type:'extrude',name:'Beslag',sketch:'s1',dist:30,dir:'sym',ext:'dist',start:0,op:'join'},
  hul('h1','Skruehul 1','XY',4,24,0,4.5,{csk:9,skr:'M4'}),hul('h2','Skruehul 2','XY',4,48,0,4.5,{csk:9,skr:'M4'}),hul('h3','Skruehul 3','YZ',4,0,24,4.5,{csk:9,skr:'M4'}),hul('h4','Skruehul 4','YZ',4,0,48,4.5,{csk:9,skr:'M4'})]],
 ['skilt','Skilt med tekst','Skriv dit eget navn',()=>[
  {id:'s1',type:'sketch',name:'Skilt',plane:'XY',offset:0,profiles:[{type:'rect',x:0,y:0,w:100,h:34,r:7,a:0}]},
  {id:'e1',type:'extrude',name:'Plade',sketch:'s1',dist:3,dir:'normal',ext:'dist',start:0,op:'join'},
  hul('h1','Hul venstre','XY',3,-43,0,4,{csk:8}),hul('h2','Hul højre','XY',3,43,0,4,{csk:8}),
  {id:'t1',type:'text',name:'Tekst',text:'Værksted',font:'sans-fed',size:12,mode:'emboss',depth:1.2,du:0,dv:0,rot:0,frame:TOPF(3)}]],
 ['boks','Boks','Til skruer og småting',()=>[
  {id:'s1',type:'sketch',name:'Yderside',plane:'XY',offset:0,profiles:[{type:'rect',x:0,y:0,w:100,h:70,r:10,a:0}]},
  {id:'e1',type:'extrude',name:'Boks',sketch:'s1',dist:40,dir:'normal',ext:'dist',start:0,op:'join'},
  {id:'f1',type:'fillet',name:'Runde kanter',ref:'e1',kind:'round',size:2,top:false,bottom:true,vertical:false,em:true},
  {id:'s2',type:'sketch',name:'Inderside',plane:'XY',offset:2.4,profiles:[{type:'rect',x:0,y:0,w:95.2,h:65.2,r:7.6,a:0}]},
  {id:'e2',type:'extrude',name:'Hulrum',sketch:'s2',dist:45,dir:'normal',ext:'dist',start:0,op:'cut'}]],
 ['roer','Rørholder','Klik røret på plads',()=>[
  {id:'s1',type:'sketch',name:'Profil',plane:'XZ',offset:0,profiles:[{type:'circle',x:0,y:18,d:32},{type:'rect',x:0,y:2.5,w:76,h:5,r:0,a:0},{type:'rect',x:0,y:7,w:22,h:12,r:0,a:0},{type:'circle',x:0,y:18,d:25,hole:true},{type:'rect',x:0,y:34,w:19,h:16,r:0,a:0,hole:true}]},
  {id:'e1',type:'extrude',name:'Holder',sketch:'s1',dist:18,dir:'sym',ext:'dist',start:0,op:'join'},
  hul('h1','Skruehul venstre','XY',5,-29,0,5.5,{csk:10,skr:'T5'}),hul('h2','Skruehul højre','XY',5,29,0,5.5,{csk:10,skr:'T5'})]],
 ['boes','Afstandsbøsning','Præcis afstand til en bolt',()=>[
  {id:'c1',type:'cyl',name:'Bøsning',x:0,y:0,z:0,d:22,d2:22,h:18,axis:'z',op:'join'},
  {id:'f1',type:'fillet',name:'Skrå kanter',ref:'c1',kind:'chamfer',size:1.5,top:true,bottom:true,vertical:false,em:true},
  hul('h1','Hul til M8','XY',18,0,0,9,{skr:'M8'})]],
 ['knop','Drejeknap','Med greb hele vejen rundt',()=>[
  {id:'c1',type:'cyl',name:'Knap',x:0,y:0,z:0,d:44,d2:44,h:18,axis:'z',op:'join'},
  {id:'f1',type:'fillet',name:'Rund top',ref:'c1',kind:'round',size:4,top:true,bottom:false,vertical:false,em:true},
  {id:'c2',type:'cyl',name:'Greb',x:24.5,y:0,z:-1,d:9,d2:9,h:22,axis:'z',op:'cut'},
  {id:'p1',type:'cpattern',name:'Rundt om',ref:'c2',count:12,angle:360,axis:'z',cx:0,cy:0},
  {id:'h1',type:'hole',name:'Hul til aksel',plane:'F',offset:0,frame:{o:[0,0,0],u:[-1,0,0],v:[0,1,0],n:[0,0,-1]},u:0,v:0,d:6,depth:12,through:false,csk:0,cb:0,cbd:3}]],
 ['leje','Lejebeslag','Nav, ribber og skruehuller',()=>[
  {id:'s1',type:'sketch',name:'Bundplade',plane:'XY',offset:0,profiles:[{type:'rect',x:0,y:0,w:80,h:50,r:6,a:0}]},
  {id:'e1',type:'extrude',name:'Plade',sketch:'s1',dist:8,dir:'normal',ext:'dist',start:0,op:'join'},
  {id:'c1',type:'cyl',name:'Nav',x:0,y:0,z:0,d:26,d2:26,h:30,axis:'z',op:'join'},
  hul('h1','Akselhul','XY',30,0,0,12),hul('h2','Skruehul','XY',8,30,17,5.5,{csk:11.2,skr:'M5'}),
  {id:'p1',type:'pattern',name:'Skruehuller',ref:'h2',nx:2,dx:-60,a1:'x',ny:2,dy:-34,a2:'y'},
  {id:'s2',type:'sketch',name:'Ribbe',plane:'XZ',offset:0,profiles:[{type:'poly',pts:[[12,8],[25,8],[12,24]]}]},
  {id:'e2',type:'extrude',name:'Ribbe',sketch:'s2',dist:4,dir:'sym',ext:'dist',start:0,op:'join'},
  {id:'cp1',type:'cpattern',name:'Ribber',ref:'e2',count:4,angle:360,axis:'z',cx:0,cy:0}]],
 ['skaal','Skål','Drejet rundt om en akse',()=>[
  {id:'s1',type:'sketch',name:'Snit gennem skålen',plane:'XZ',offset:0,profiles:[{type:'poly',pts:[[0,0],[24,0],[28,2],[40,18],[46,34],[43,34],[37,19],[26,5],[22,3],[0,3]],cr:{3:14,6:14}}]},
  {id:'r1',type:'revolve',name:'Skål',sketch:'s1',ax:'v',angle:360,op:'join'}]]
];
const demo=()=>emptyProject('Lejebeslag (eksempel)',SKAB.find(s=>s[0]==='leje')[3]());
function visStart(){
 const s=$('start');if(!s.hidden)return;s.hidden=false;
 s.innerHTML=`<div class="stw"><h1>Hvad vil du lave?</h1><div class="st3">
  <button data-cmd="sketch">${ti('sketch')}<b>Tegn selv</b><small>Tegn en form, og giv den højde</small></button>
  <button data-cmd="box">${ti('box')}<b>Kasse</b><small>Start med en firkantet klods</small></button>
  <button data-cmd="cyl">${ti('cyl')}<b>Cylinder</b><small>Start med noget rundt</small></button></div>
  <h2>Eller begynd med en skabelon, og ret målene</h2><div class="stg">${SKAB.map(([k,n,d])=>`<button data-skab="${k}"><img src="skabeloner/${k}.webp" alt="" loading="lazy" width="220" height="140"><b>${n}</b><small>${d}</small></button>`).join('')}</div>
  <p class="stf"><button class="lk" data-cmd="projects">${ui('folder')}Åbn et af dine projekter</button><button class="lk" data-cmd="open">${ui('import')}Importér en fil</button><button class="lk" data-cmd="help">${ui('help')}Sådan gør du</button></p></div>`;
}
$('start').addEventListener('click',e=>{const b=e.target.closest('[data-skab]');if(!b)return;const s=SKAB.find(x=>x[0]===b.dataset.skab);if(P.name==='Uden navn')P.name=s[1];P.features=s[3]();commit();syncName();rebuild();renderPanel();renderRibbon();view(VIEWS.iso,0);toast(smal()?'Tryk på Trin for at rette målene':'Klik på et trin til venstre for at rette målene');});
async function nytProjekt(){
 if(!HA&&P.features.length&&!await ask('Nyt projekt?','Det nuværende forsvinder herfra, hvis du ikke har gemt det som fil.','Nyt projekt'))return;
 færdigAlt();if(!P.features.length){view(VIEWS.iso);return toast('Du er allerede i et tomt projekt');}await flush();setProject(emptyProject(),null,true);
}

/* ---------- gem til 3D-print ---------- */
const PR=Object.assign({fmt:'3mf',kval:'high',bund:true},lsGet('fv_print',{}));
function printDialog(){
 færdigAlt();if(!R.info)return toast('Lav først et emne');
 const b=modal('Gem til 3D-print',`<div class="prd"><canvas id="prc" width="520" height="340" aria-hidden="true"></canvas><div>
  <div class="dim">${['Bredde','Dybde','Højde'].map((l,k)=>`<div><small>${l}</small><b>${fmt(R.info.bb.max[k]-R.info.bb.min[k],1)}</b></div>`).join('')}</div>
  <p class="pas ${passer()?'':'nej'}">${ti('print')}<span>${passer()?'Kan være på printeren':'For stor til printeren'}<small>${SET.px} × ${SET.py} × ${SET.pz} mm <button class="lk" id="prs">Ret</button></small></span></p>
  <dl class="kv"><dt>Vægt i ${esc(SET.mat)}</dt><dd>${vægt()}</dd></dl>
  <div class="tf0"><span class="l">Filnavn</span><input type="text" id="prn" value="${esc(safeName())}"></div>
  <div id="prv"></div><p class="fh" id="prf"></p></div></div><div class="acts end"><button class="btn" data-luk>Annuller</button><button class="btn pri" id="prg" data-fokus>${ui('export')}${kanDele()?'Gem eller del filen':'Hent filen'}</button></div>`,{bred:760});
 const vis=()=>{$('prv').innerHTML=segFelt('fmt','Filtype',PR.fmt,[['3mf','3MF'],['stl','STL']])+segFelt('kval','Runde flader',PR.kval,[['normal','Normal'],['high','Fin']])+chkFelt('bund','Stil emnet på printpladen',PR.bund);$('prf').textContent=PR.fmt==='3mf'?'3MF husker, at målene er i millimeter. Virker i Creality Print, OrcaSlicer, Cura og PrusaSlicer.':'STL virker i alle programmer.';};vis();
 b.addEventListener('click',e=>{const s=e.target.closest('.sg [data-f]');if(s){PR[s.dataset.f]=s.dataset.v;lsSet('fv_print',PR);vis();}});b.addEventListener('change',e=>{if(e.target.dataset.f==='bund'){PR.bund=e.target.checked;lsSet('fv_print',PR);}});
 $('prs').onclick=()=>indstillinger();
 $('prg').onclick=()=>{const navn=(($('prn').value||'model').replace(/[^\p{L}\p{N} _.-]/gu,'').trim()||'model');const k0=P.quality;let m=null;
  try{if(k0!==PR.kval){P.quality=PR.kval;rebuild();}m=lastMesh&&{pos:lastMesh.pos.slice(),idx:lastMesh.idx.slice(),bb:R.info.bb};}finally{if(P.quality!==k0){P.quality=k0;rebuild();}}
  if(!m)return toast('Emnet kunne ikke beregnes');if(PR.bund){const c=m.bb,dx=-(c.min[0]+c.max[0])/2,dy=-(c.min[1]+c.max[1])/2,dz=-c.min[2];for(let i=0;i<m.pos.length;i+=3){m.pos[i]+=dx;m.pos[i+1]+=dy;m.pos[i+2]+=dz;}}
  saveFile(navn+'.'+PR.fmt,PR.fmt==='3mf'?make3MF(m,navn):makeSTL(m));modalLuk();};
 const pc=$('prc'),pw=Math.max(200,pc.clientWidth),ph=Math.max(140,pc.clientHeight),im=new Image();pc.width=pw*2;pc.height=ph*2;im.onload=()=>pc.getContext('2d').drawImage(im,0,0,pw*2,ph*2);im.src=billede(pw*2,ph*2,{gennemsigtig:true,iso:true});
}
// Tegn emnet uden gitter og hjælpelinjer til et lille billede.
function billede(w,h,{gennemsigtig=false,iso=false,type='image/webp',q=0.85}={}){
 if(!bodyMesh)return '';const skjul=[skG,ghostG,mG,faceG,hovG,emG,GZ.grp,gitter,planG],vis=skjul.map(o=>o.visible),p0=camera.position.clone(),as=camera.aspect,q0=camera.quaternion.clone(),n0=camera.near,f0=camera.far,sk=bund.visible;skjul.forEach(o=>o.visible=false);bodyG.visible=true;
 const pr=renderer.getPixelRatio();renderer.setPixelRatio(1);renderer.setSize(w,h,false);camera.aspect=w/h;const b=new THREE.Box3(V(R.info.bb.min),V(R.info.bb.max)),c=b.getCenter(new THREE.Vector3()),r=Math.max(1,b.getSize(new THREE.Vector3()).length()/2);
 const d=(iso?V(VIEWS.iso):camera.position.clone().sub(controls.target)).normalize(),hf=THREE.MathUtils.degToRad(camera.fov/2),dist=r/Math.sin(Math.min(hf,Math.atan(Math.tan(hf)*camera.aspect)))*0.98;camera.position.copy(c).addScaledVector(d,dist);camera.near=dist/500;camera.far=dist*40;camera.updateProjectionMatrix();camera.lookAt(c);camera.updateMatrixWorld();
 renderer.setViewport(0,0,w,h);renderer.clear();renderer.render(scene,camera);const t=document.createElement('canvas');t.width=w;t.height=h;const g=t.getContext('2d');if(!gennemsigtig){const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#f1f3f5');l.addColorStop(1,'#cfd5db');g.fillStyle=l;g.fillRect(0,0,w,h);}g.drawImage(cv,0,0);
 skjul.forEach((o,i)=>o.visible=vis[i]);bodyG.visible=bodyVisible;bund.visible=sk;camera.position.copy(p0);camera.quaternion.copy(q0);camera.near=n0;camera.far=f0;camera.aspect=as;renderer.setPixelRatio(pr);resize();return t.toDataURL(type,q);
}
const safeName=()=>(P.name||'model').replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'model';
const kanDele=()=>/iPhone|iPad|iPod|Android/.test(navigator.userAgent)&&!!navigator.canShare;
const MIME={json:'application/json',stl:'model/stl','3mf':'model/3mf',step:'model/step',brep:'model/brep',dxf:'image/vnd.dxf',svg:'image/svg+xml',obj:'model/obj',dae:'model/vnd.collada+xml',glb:'model/gltf-binary'};
// Giver filen videre: del-vinduet på telefon, ellers en almindelig hentning.
async function saveFile(name,data){
 const type=MIME[name.split('.').pop()]||'application/octet-stream',blob=new Blob([data],{type});
 if(kanDele()){const f=new File([blob],name,{type});let ok=false;try{ok=navigator.canShare({files:[f]});}catch(e){}
  if(ok){try{await navigator.share({files:[f]});return true;}catch(e){if(e&&e.name==='AbortError')return false;
   // Telefonen vil have et nyt tryk, når det har taget lidt tid at lave filen.
   if(e&&e.name==='NotAllowedError')return new Promise(res=>{let sv=false;const b=modal('Filen er klar',`<p>${esc(name)}</p><div class="acts end"><button class="btn pri" id="delnu">${ui('share')}Gem eller del</button></div>`,{bred:440,ved:()=>res(sv)});$('delnu').onclick=async()=>{try{await navigator.share({files:[f]});sv=true;}catch(x){if(x&&x.name!=='AbortError'){hentNed(blob,name);sv=true;}}modalLuk();};});}}}
 hentNed(blob,name);return true;
}
function hentNed(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);toast('Henter '+name);}
function makeSTL({pos,idx}){
 const n=idx.length/3,buf=new ArrayBuffer(84+50*n),dv=new DataView(buf),hdr='Formvaerk CAD STL';for(let i=0;i<hdr.length;i++)dv.setUint8(i,hdr.charCodeAt(i));dv.setUint32(80,n,true);
 let o=84;const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),nn=new THREE.Vector3(),t=new THREE.Vector3();
 for(let i=0;i<n;i++){A.fromArray(pos,idx[i*3]*3);B.fromArray(pos,idx[i*3+1]*3);C.fromArray(pos,idx[i*3+2]*3);nn.subVectors(B,A).cross(t.subVectors(C,A)).normalize();for(const v of [nn,A,B,C]){dv.setFloat32(o,v.x,true);dv.setFloat32(o+4,v.y,true);dv.setFloat32(o+8,v.z,true);o+=12;}o+=2;}
 return buf;
}
// 3MF er en zip-fil med tre små XML-filer. Den pakkes uden komprimering, så der ikke skal bruges et bibliotek.
function make3MF({pos,idx},navn){
 const t=v=>+v.toFixed(5),vs=[],ts=[];for(let i=0;i<pos.length;i+=3)vs.push(`<vertex x="${t(pos[i])}" y="${t(pos[i+1])}" z="${t(pos[i+2])}"/>`);for(let i=0;i<idx.length;i+=3)ts.push(`<triangle v1="${idx[i]}" v2="${idx[i+1]}" v3="${idx[i+2]}"/>`);
 const X='<?xml version="1.0" encoding="UTF-8"?>\n';
 return zip([['[Content_Types].xml',X+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],
  ['_rels/.rels',X+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'],
  ['3D/3dmodel.model',X+`<model unit="millimeter" xml:lang="da" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><metadata name="Title">${esc(navn)}</metadata><metadata name="Application">Formværk CAD</metadata><resources><object id="1" type="model" name="${esc(navn)}"><mesh><vertices>${vs.join('')}</vertices><triangles>${ts.join('')}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>`]]);
}
function zip(filer){
 const T=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^(n>>>1):n>>>1;return n;}),crc=b=>{let c=-1;for(let i=0;i<b.length;i++)c=T[(c^b[i])&255]^(c>>>8);return (c^-1)>>>0;},E=new TextEncoder(),ud=[],kat=[];let off=0;
 for(const [n,s] of filer){const nb=E.encode(n),d=E.encode(s),c=crc(d),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint16(12,0x5C21,true);h.setUint32(14,c,true);h.setUint32(18,d.length,true);h.setUint32(22,d.length,true);h.setUint16(26,nb.length,true);
  const k=new DataView(new ArrayBuffer(46));k.setUint32(0,0x02014b50,true);k.setUint16(4,20,true);k.setUint16(6,20,true);k.setUint16(8,0x800,true);k.setUint16(14,0x5C21,true);k.setUint32(16,c,true);k.setUint32(20,d.length,true);k.setUint32(24,d.length,true);k.setUint16(28,nb.length,true);k.setUint32(42,off,true);ud.push(new Uint8Array(h.buffer),nb,d);kat.push(new Uint8Array(k.buffer),nb);off+=30+nb.length+d.length;}
 const kl=kat.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,filer.length,true);e.setUint16(10,filer.length,true);e.setUint32(12,kl,true);e.setUint32(16,off,true);
 const alt=[...ud,...kat,new Uint8Array(e.buffer)],r=new Uint8Array(alt.reduce((a,b)=>a+b.length,0));let o=0;for(const b of alt){r.set(b,o);o+=b.length;}return r;
}

/* ---------- indstillinger og hjælp ---------- */
function setTema(){const d=document.documentElement;if(SET.tema==='auto')delete d.dataset.theme;else d.dataset.theme=SET.tema==='mørk'?'dark':'light';temaSkift();}
const mørkt=()=>document.documentElement.dataset.theme==='dark'||(document.documentElement.dataset.theme!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches);
function temaSkift(){const m=mørkt();gitU.uInk.value.set(m?0x9aa6b3:0x5a6672);gitU.uA.value=m?0.42:0.5;matSkygge.opacity=m?0.42:0.2;matEdge.color.set(m?0x0d1013:0x1d2329);malTerning();if(SK.open)skDraw();dirty();const t=document.querySelector('meta[name=theme-color]');if(t)t.content=m?'#15171a':'#1e2227';}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>temaSkift());
function indstillinger(){
 const b=modal('Indstillinger',`<div class="ind">${segFelt('tema','Udseende',SET.tema,[['auto','Som enheden'],['lys','Lyst'],['mørk','Mørkt']])}<div class="fg"><h4>Printerens største emne</h4><div class="g3">${talFelt('px','Bredde',SET.px)}${talFelt('py','Dybde',SET.py)}${talFelt('pz','Højde',SET.pz)}</div></div>${chkFelt('skygge','Skygge under emnet',SET.skygge)}${chkFelt('gitter','Gitter på gulvet',SET.gitter)}</div><div class="acts end"><button class="btn pri" data-luk>Færdig</button></div>`,{bred:440});
 bindFelter(b,{set:(k,v)=>{if(k==='tema'){SET.tema=v;saveSet();setTema();b.querySelectorAll('.sg [data-f=tema]').forEach(x=>x.classList.toggle('on',x.dataset.v===v));return;}if(typeof v==='number'&&!(v>0))return;SET[k]=v;saveSet();gitter.visible=SET.gitter;bund.visible=SET.skygge&&bodyVisible&&!!R.info;renderSteps();PANEL.upd&&PANEL.upd();dirty();}});
}
function hjælp(){
 const g=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`,o=(t,...l)=>`<section><h3>${t}</h3><ol>${l.map(x=>`<li>${x}</li>`).join('')}</ol></section>`;
 modal('Sådan gør du',`<div class="hj"><div>${o('Lav et emne','Tryk <b>Skitse</b>, og vælg et plan.','Tegn en form. Skriv de præcise mål i felterne, der dukker op.','Tryk <b>Færdig</b>, og træk i pilen for at give den højde.')}${o('Bor et hul','Klik på den flade, hullet skal være i, og vælg <b>Bor hul</b>.','Vælg en skruestørrelse, eller skriv diameteren.','Klik et andet sted på fladen, eller skriv afstanden til kanterne.')}${o('Rund kanterne','Klik på en kant – eller tryk <b>Afrund</b> og vælg flere.','Skriv radius. Du ser resultatet med det samme.')}${o('Ret noget, du allerede har lavet','Klik på trinnet til venstre eller i tidslinjen i bunden.','Ret målet. Resten af emnet følger med.')}</div>
 <div><section><h3>${TOUCH?'Fingre':'Mus'}</h3><dl class="kv">${TOUCH?g('Drej','Én finger')+g('Flyt','To fingre')+g('Zoom','Knib med to fingre')+g('Vælg','Tryk'):g('Drej','Venstre knap')+g('Flyt','Højre knap')+g('Zoom','Hjulet')+g('Vælg','Klik')+g('Finere trin','Shift, mens du trækker')}</dl></section><section><h3>Genveje</h3><dl class="kv">${[['Søg efter værktøj','Ctrl+K'],...Object.values(CMD).filter(c=>c.k).map(c=>[c.l,c.k]),['Færdig','Enter'],['Annuller','Esc'],['Slet trin','Delete']].map(([a,b])=>g(a,`<kbd>${b}</kbd>`)).join('')}</dl></section><section><h3>Tal i felter</h3><p>Du kan skrive regnestykker som <b>20+5</b> og <b>100/3</b>, og både komma og punktum virker. Træk i navnet på feltet for at skrue op og ned.</p></section></div></div>`,{bred:860});
}

/* ---------- topbjælke ---------- */
function syncName(){const i=$('pname');if(document.activeElement!==i)i.value=P.name||'';document.title=(P.name?P.name+' – ':'')+'Formværk CAD';}
$('pname').oninput=e=>{P.name=e.target.value;document.title=P.name+' – Formværk CAD';};
$('pname').onchange=()=>{if(CM.on)kantLuk(false);P.name=$('pname').value.trim()||'Uden navn';$('pname').value=P.name;commit();};
$('pname').onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape')e.target.blur();e.stopPropagation();};
$('bfil').onclick=e=>{e.stopPropagation();const s=smal();menu($('bfil'),[['new','Nyt projekt',()=>run('new')],['folder','Projekter',()=>run('projects')],['import','Åbn fil …',()=>run('open'),TOUCH?'':'Ctrl+O'],null,['save','Gem',()=>run('save'),TOUCH?'':'Ctrl+S'],['save','Gem som …',()=>run('saveas'),TOUCH?'':'Ctrl+Skift+S'],['cube','Gem til 3D-print',()=>run('print'),TOUCH?'':'P'],null,...(s?[['search','Søg efter værktøj',()=>søg()]]:[]),['share','Del og enheder',()=>run('share')],['gear','Indstillinger',()=>run('settings')],['help','Hjælp',()=>run('help'),'?']]);};
$('bsoeg').onclick=()=>søg();$('bundo').onclick=undo;$('bredo').onclick=redo;$('bfit').onclick=()=>view(null);$('bhome').onclick=()=>view(VIEWS.iso);
$('secp').addEventListener('click',e=>{const b=e.target.closest('[data-ax]');if(b){SEC.ax=b.dataset.ax;$('secp').querySelectorAll('[data-ax]').forEach(x=>x.classList.toggle('on',x===b));applySection();}if(e.target.closest('[data-flip]')){SEC.flip=!SEC.flip;applySection();}if(e.target.closest('[data-secluk]'))run('section');});
$('spos').oninput=e=>{SEC.pos=+e.target.value;applySection();};

/* ---------- tastatur ---------- */
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase(),ctrl=e.ctrlKey||e.metaKey;
 if(ctrl&&k==='k'){e.preventDefault();if(!MODAL&&!SK.open)søg(!$('cmdk').classList.contains('on'));return;}
 if($('cmdk').classList.contains('on'))return;
 if(MODAL){if(k==='escape'){e.preventDefault();if(MODAL.luk)modalLuk();}else if(k==='tab'){const f=[...$('modal').querySelectorAll('button,input,select,a[href]')].filter(x=>!x.disabled&&x.offsetParent);if(!f.length)return;const a=f[0],z=f[f.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus();}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus();}}return;}
 if($('flyout').classList.contains('on')&&k==='escape'){lukFlyout();return;}
 const tag=e.target.tagName,felt=tag==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox'||tag==='SELECT'||tag==='TEXTAREA';
 if(ctrl&&k==='z'&&!felt){e.preventDefault();e.shiftKey?redo():undo();return;}if(ctrl&&k==='y'&&!felt){e.preventDefault();redo();return;}if(ctrl&&(k==='s'||k==='o')){e.preventDefault();run(k==='o'?'open':e.shiftKey?'saveas':'save');return;}
 if(SK.open)return skKey(e);if(felt||ctrl||e.altKey)return;
 if(k==='enter'&&tag!=='BUTTON'){if(PANEL.ok){e.preventDefault();PANEL.ok();}return;}
 if(k==='escape'){if(PICK.on)pickLuk();else if(CM.on)kantLuk(false);else if(MS.on)målLuk();else if(sel)færdig(false);else if(FS){FS=null;drawFace();updateGizmo();renderPanel();updateStatus();}return;}
 if((k==='delete'||k==='backspace')&&sel){e.preventDefault();sletTrin(feat(sel));return;}
 const h={s:'sketch',e:'extrude',h:'hole',q:'pull',k:'fillet',t:'text',m:'measure',f:'fit',p:'print','?':'help'}[k];if(h){e.preventDefault();run(h);}
});
