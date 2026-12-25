/* ---------- gem som fil ----------
   Projektet gemmes hele tiden i Home Assistant. Her laves en almindelig fil, som andre programmer kan åbne.
   Standard er STEP med rigtige flader. Den laves i src/cad/, der kører i sin egen tråd. */
const FILER={
 step:{e:'step',n:'STEP',b:'CAD-fil (STEP)',d:'Den almindelige CAD-fil med rigtige flader, huller og rundinger. Til Fusion, SolidWorks, Inventor, FreeCAD, Onshape og AutoCAD. Kan også åbnes igen her med alle trin.',kerne:1,krop:1},
 step203:{e:'step',i:'STEP',n:'STEP, ældre udgave',b:'CAD-fil (STEP AP203)',d:'Til ældre CAD-programmer.',kerne:1,krop:1},
 brep:{e:'brep',n:'BREP',b:'BREP-fil',d:'FreeCAD, CadQuery og Gmsh.',kerne:1,krop:1},
 dxf:{e:'dxf',n:'DXF-tegning',b:'DXF-tegning',d:'AutoCAD, LibreCAD og laserskærer.',kerne:1,flad:1},
 svg:{e:'svg',n:'SVG-tegning',b:'SVG-tegning',d:'Inkscape, Illustrator og laserskærer.',kerne:1,flad:1},
 '3mf':{e:'3mf',n:'3MF',b:'3MF-fil',d:'3D-print. Husker målene.',krop:1},
 stl:{e:'stl',n:'STL',b:'STL-fil',d:'3D-print og de fleste programmer.',krop:1},
 obj:{e:'obj',n:'OBJ',b:'OBJ-fil',d:'Blender, Rhino og 3ds Max.',krop:1},
 dae:{e:'dae',n:'Collada',b:'Collada-fil',d:'SketchUp og Blender.',krop:1},
 dxf3:{e:'dxf',i:'DXF',n:'DXF i 3D',b:'DXF-fil i 3D',d:'AutoCAD og SketchUp Pro.',krop:1},
 glb:{e:'glb',n:'GLB',b:'GLB-fil',d:'Visning på nettet og Blender.',krop:1},
 json:{e:'json',i:'JSON',n:'Formværk-projekt',b:'Formværk-projekt',d:'Sikkerhedskopi. Kun til Formværk.'}
};
const FILGRP=[['Tegn videre i 3D',['step','step203','brep','json']],['Flad tegning (2D)',['dxf','svg']],['3D-model af små trekanter – til print og visning',['3mf','stl','obj','dae','dxf3','glb']]];

/* Hvor blev projektet gemt sidst? Browserens adgang til selve filen kan kun ligge i IndexedDB. */
const idb=(m,f)=>new Promise(res=>{try{const q=indexedDB.open('formvaerk',1);q.onupgradeneeded=()=>q.result.createObjectStore('filer');q.onerror=()=>res(null);q.onsuccess=()=>{try{const t=q.result.transaction('filer',m),r=f(t.objectStore('filer'));t.oncomplete=()=>{res(r&&r.result);q.result.close();};t.onabort=t.onerror=()=>{res(null);q.result.close();};}catch(e){res(null);q.result.close();}};}catch(e){res(null);}});
const FILMEM={};
async function filInfo(pid){return FILMEM[pid]||(FILMEM[pid]=await idb('readonly',s=>s.get(pid))||lsGet('fv_filer',{})[pid]||null);}
async function husFil(pid,i){FILMEM[pid]=i;const l=lsGet('fv_filer',{}),u={navn:i.navn,fmt:i.fmt,visning:i.visning};delete l[pid];l[pid]=u;const k=Object.keys(l);while(k.length>60)delete l[k.shift()];lsSet('fv_filer',l);await idb('readwrite',s=>s.put(i,pid));}

/* ---------- data til filen ---------- */
// Regner emnet én gang i fin opløsning og samler det, CAD-kernen skal bruge.
function cadOpgave(){
 const k0=P.quality;FANG={trin:{},maske:{}};let info=null,maske=null;
 try{P.quality='high';rebuild();info=R.info;maske=lastMesh&&info&&{pos:lastMesh.pos.slice(),idx:lastMesh.idx.slice()};}finally{P.quality=k0;}
 const f=FANG;FANG=null;rebuild();const end=endIdx();
 const F=JSON.parse(JSON.stringify(P.features.filter((x,i)=>i<end&&!x.off)));
 // Kanter, der først rundes efter et træk, tages ud her. Trækkets trin fortæller, hvor de skal rundes.
 if(f.vent)for(const [fid,v] of f.vent){for(const x of F)if(x.type==='fillet'&&x.ref===fid){if(v.top)x.top=false;if(v.bot)x.bottom=false;}
  const x=F.find(q=>q.id===fid),uden=(cr,pi)=>{const c={...cr};for(const k in c)if(v.cr.has(pi+':'+k))delete c[k];return c;};
  if(x&&x.type==='box'&&x.cr)x.cr=uden(x.cr,-1);if(x&&x.type==='extrude'&&v.cr.size){const sk=F.find(q=>q.id===x.sketch);if(sk)x.profiler=sk.profiles.map((p,pi)=>p.cr?{...p,cr:uden(p.cr,pi)}:p);}}
 return {features:F,trin:f.trin,hent:(id,h)=>f.maske[id]&&f.maske[id][h],maske,info:info&&{vol:info.vol,bb:info.bb}};
}
let CADW=null,CADU=0;
function cadTråd(){if(!CADW)CADW=new Worker('cad.js?v='+VERSION,{type:'module'});clearTimeout(CADU);CADU=setTimeout(cadStop,6e5);return CADW;}
function cadStop(){if(CADW)CADW.terminate();CADW=null;}
async function kernefil(fmt,visning,navn,meld,stop){
 const o=cadOpgave(),{thumb,ejer,ejerNavn,opdateret,opdateretAf,...ren}=P,w=cadTråd();
 return new Promise((ok,fejl)=>{
  stop(()=>{cadStop();fejl(new Error('stoppet'));});
  w.onerror=e=>{cadStop();fejl(new Error(e.message||'gammel'));};
  w.onmessage=({data:m})=>{
   if(m.t==='hent')w.postMessage({t:'svar',n:m.n,maske:o.hent(m.id,m.hvad)});
   else if(m.t==='trin')meld(m.hvad,m.p);else if(m.t==='klar')ok(m);else if(m.t==='fejl')fejl(new Error(m.fejl));};
  pakProjekt(ren).then(projekt=>w.postMessage({t:'fil',fmt,nøgle:JSON.stringify(o.features),features:o.features,trin:o.trin,valg:{navn,visning,farve:P.color,projekt,version:VERSION}}));
 });
}
const pak=async(b,c)=>new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(c)).arrayBuffer());
async function pakProjekt(d){if(typeof CompressionStream==='undefined')return '';const u=await pak(new TextEncoder().encode(JSON.stringify(d)),new CompressionStream('gzip'));let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s);}
async function pakUd(s){const b=atob(s.replace(/\s+/g,'')),u=Uint8Array.from(b,c=>c.charCodeAt(0));return JSON.parse(new TextDecoder().decode(await pak(u,new DecompressionStream('gzip'))));}

/* ---------- trekantformater ---------- */
const farveTal=()=>{const c=new THREE.Color(P.color||FARVE);return [c.r,c.g,c.b];}; // lineært, som GLB vil have det
const hexTal=()=>{const h=(/^#([0-9a-f]{6})$/i.exec(P.color||'')||[0,'9fb3c6'])[1];return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);};
const t5=v=>String(+v.toFixed(5));
function makeOBJ({pos,idx},navn){const l=['# Formværk CAD – mål i mm, Z peger op','o '+navn.replace(/\s+/g,'_')];for(let i=0;i<pos.length;i+=3)l.push(`v ${t5(pos[i])} ${t5(pos[i+1])} ${t5(pos[i+2])}`);for(let i=0;i<idx.length;i+=3)l.push(`f ${idx[i]+1} ${idx[i+1]+1} ${idx[i+2]+1}`);return l.join('\n')+'\n';}
function glatte({pos,idx}){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(idx,1));const c=toCreasedNormals(g,0.5);return {p:c.attributes.position.array,n:c.attributes.normal.array};}
function makeGLB(m,navn){
 const {p,n}=glatte(m),mn=[1/0,1/0,1/0],mx=[-1/0,-1/0,-1/0];for(let i=0;i<p.length;i++){const k=i%3;mn[k]=Math.min(mn[k],p[i]);mx[k]=Math.max(mx[k],p[i]);}
 const metal=P.look==='metal',j={asset:{version:'2.0',generator:'Formværk CAD '+VERSION},scene:0,scenes:[{nodes:[0]}],nodes:[{name:navn,mesh:0,rotation:[-Math.SQRT1_2,0,0,Math.SQRT1_2],scale:[0.001,0.001,0.001]}],meshes:[{name:navn,primitives:[{attributes:{POSITION:0,NORMAL:1},material:0}]}],materials:[{name:'Emne',pbrMetallicRoughness:{baseColorFactor:[...farveTal(),1],metallicFactor:metal?1:0,roughnessFactor:metal?0.35:0.6}}],
  accessors:[{bufferView:0,componentType:5126,count:p.length/3,type:'VEC3',min:mn,max:mx},{bufferView:1,componentType:5126,count:n.length/3,type:'VEC3'}],bufferViews:[{buffer:0,byteOffset:0,byteLength:p.byteLength,target:34962},{buffer:0,byteOffset:p.byteLength,byteLength:n.byteLength,target:34962}],buffers:[{byteLength:p.byteLength+n.byteLength}]};
 let s=new TextEncoder().encode(JSON.stringify(j));const l=Math.ceil(s.length/4)*4,b=new ArrayBuffer(12+8+l+8+p.byteLength+n.byteLength),d=new DataView(b),u=new Uint8Array(b);
 d.setUint32(0,0x46546C67,true);d.setUint32(4,2,true);d.setUint32(8,b.byteLength,true);d.setUint32(12,l,true);d.setUint32(16,0x4E4F534A,true);u.fill(32,20,20+l);u.set(s,20);d.setUint32(20+l,p.byteLength+n.byteLength,true);d.setUint32(24+l,0x004E4942,true);u.set(new Uint8Array(p.buffer,p.byteOffset,p.byteLength),28+l);u.set(new Uint8Array(n.buffer,n.byteOffset,n.byteLength),28+l+p.byteLength);return b;
}
function makeDAE({pos,idx},navn){
 const c=hexTal().map(v=>v.toFixed(4)).join(' '),id=new Date().toISOString().slice(0,19)+'Z';
 return `<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><authoring_tool>Formværk CAD ${VERSION}</authoring_tool></contributor><created>${id}</created><modified>${id}</modified><unit name="millimeter" meter="0.001"/><up_axis>Z_UP</up_axis></asset><library_effects><effect id="fx"><profile_COMMON><technique sid="common"><lambert><diffuse><color>${c} 1</color></diffuse></lambert></technique></profile_COMMON></effect></library_effects><library_materials><material id="mat" name="Emne"><instance_effect url="#fx"/></material></library_materials><library_geometries><geometry id="geo" name="${esc(navn)}"><mesh><source id="pos"><float_array id="posa" count="${pos.length}">${Array.from(pos,t5).join(' ')}</float_array><technique_common><accessor source="#posa" count="${pos.length/3}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source><vertices id="v"><input semantic="POSITION" source="#pos"/></vertices><triangles material="m" count="${idx.length/3}"><input semantic="VERTEX" source="#v" offset="0"/><p>${idx.join(' ')}</p></triangles></mesh></geometry></library_geometries><library_visual_scenes><visual_scene id="sc"><node id="n" name="${esc(navn)}"><instance_geometry url="#geo"><bind_material><technique_common><instance_material symbol="m" target="#mat"/></technique_common></bind_material></instance_geometry></node></visual_scene></library_visual_scenes><scene><instance_visual_scene url="#sc"/></scene></COLLADA>\n`;
}
// 3D-net til AutoCAD. Streger inde i en glat flade gøres usynlige, så man kun ser emnets kanter.
function makeDXF3({pos,idx}){
 const nt=idx.length/3,q=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]],nr=[],E=new Map(),nv=pos.length/3,o=[],g=(...a)=>{for(let i=0;i<a.length;i+=2)o.push(String(a[i]).padStart(3),a[i+1]);},d=v=>{const s=t5(v);return s.includes('.')||s.includes('e')?s:s+'.0';};
 for(let t=0;t<nt;t++){const [a,b,c]=[0,1,2].map(k=>q(idx[t*3+k]));nr.push(v3.norm(v3.cross(v3.sub(b,a),v3.sub(c,a))));for(let k=0;k<3;k++)E.set(idx[t*3+k]*nv+idx[t*3+(k+1)%3],t);}
 const b=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i=0;i<pos.length;i++){const k=i%3;b[k]=Math.min(b[k],pos[i]);b[k+3]=Math.max(b[k+3],pos[i]);}
 g(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$EXTMIN',10,d(b[0]),20,d(b[1]),30,d(b[2]),9,'$EXTMAX',10,d(b[3]),20,d(b[4]),30,d(b[5]),0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid line',72,65,73,0,40,'0.0',0,'ENDTAB',0,'TABLE',2,'LAYER',70,2,0,'LAYER',2,'0',70,0,62,7,6,'CONTINUOUS',0,'LAYER',2,'EMNE',70,0,62,7,6,'CONTINUOUS',0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'BLOCKS',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 for(let t=0;t<nt;t++){let f=0;const h=[0,1,2].map(k=>idx[t*3+k]);for(let k=0;k<3;k++){const n=E.get(h[(k+1)%3]*nv+h[k]);if(n!==undefined&&v3.dot(nr[n],nr[t])>0.88)f|=k===2?4|8:1<<k;}
  g(0,'3DFACE',8,'EMNE');[h[0],h[1],h[2],h[2]].forEach((i,k)=>{const p=q(i);g(10+k,d(p[0]),20+k,d(p[1]),30+k,d(p[2]));});g(70,f);}
 g(0,'ENDSEC',0,'EOF');return o.join('\r\n')+'\r\n';
}
async function lavFil(fmt,visning,navn,meld,stop){
 const F=FILER[fmt];
 if(fmt==='json')return {data:JSON.stringify(P,null,1),noter:[]};
 if(F.kerne)return kernefil(fmt,visning,navn,meld,stop);
 await new Promise(r=>setTimeout(r,30));const m=cadOpgave().maske;if(!m)throw new Error('tomt');
 return {data:{'3mf':()=>make3MF(m,navn),stl:()=>makeSTL(m),obj:()=>makeOBJ(m,navn),glb:()=>makeGLB(m,navn),dae:()=>makeDAE(m,navn),dxf3:()=>makeDXF3(m)}[fmt](),noter:[]};
}

/* ---------- Gem ---------- */
const rensNavn=t=>(t||'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim()||'model';
// Edge og Chrome på computer kan skrive direkte i en fil, man selv har valgt. Andre steder hentes eller deles filen.
const kanVælge=()=>typeof showSaveFilePicker==='function'&&!kanDele();
async function vælgSted(navn,F){try{return await showSaveFilePicker({id:'formvaerk',suggestedName:navn+'.'+F.e,types:[{description:F.b,accept:{[MIME[F.e]]:['.'+F.e]}}]});}catch(e){return e&&e.name==='AbortError'?false:null;}}
let GEMMER=false;
async function skrivFil(i,ny){
 if(GEMMER)return;GEMMER=true;const F=FILER[i.fmt],pid=P.id;let af=()=>{},vindue=null,sidst=['Regner emnet ud',0];
 const vis=()=>{if(!vindue)return;const t=$('lavt'),p=$('lavp');if(t){t.textContent=sidst[0];if(sidst[1])p.value=sidst[1];else p.removeAttribute('value');}};
 const ur=setTimeout(()=>{vindue=modal('Laver '+F.b.replace(/-fil$/,'-filen'),`<div class="lav"><progress id="lavp" max="1"></progress><span id="lavt" class="fh stor"></span></div><div class="acts end"><button class="btn" id="lavx">Stop</button></div>`,{bred:420,luk:false});$('lavx').onclick=()=>af();vis();},350);
 const luk=()=>{clearTimeout(ur);if(vindue&&$('lavp'))modalLuk();vindue=null;};
 try{
  const r=await lavFil(i.fmt,i.visning||'tre',i.navn,(t,p)=>{sidst=[t||'',p||0];vis();},f=>af=f);luk();
  if(i.h){const w=await i.h.createWritable();await w.write(new Blob([r.data]));await w.close();toast('Gemt i '+i.h.name);}
  else if(!await saveFile(i.navn+'.'+F.e,r.data))return;
  await husFil(pid,i);
  if(r.noter&&r.noter.length)setTimeout(()=>choose('Gemt, men nogle flader er kantede','Disse trin kunne ikke laves med helt runde flader i CAD-filen og er i stedet gemt som små plane flader: '+[...new Set(r.noter.map(n=>n.navn))].join(', ')+'. Målene passer.',['OK']),400);
 }catch(e){luk();const s=String(e&&e.message||e);
  // Fil-vælgeren har allerede lavet en tom fil. Den skal ikke ligge tilbage, når der ikke kom noget i den.
  if(ny&&i.h)try{if(!(await i.h.getFile()).size)await i.h.remove();}catch(x){}
  if(s==='stoppet')return toast('Stoppet');if(e&&(e.name==='NotFoundError'||e.name==='NotAllowedError'||e.name==='NoModificationAllowedError')){delete FILMEM[pid];return toast('Filen kunne ikke skrives',['Gem som',()=>gemSom()]);}
  if(s==='tomt')return toast('Der er ikke noget emne at gemme endnu');if(s==='tegning')return toast('Der er ikke noget at tegne i den visning');
  choose(F.b+' kunne ikke laves',/gammel|WebAssembly|compile|table index/i.test(s)?'Browseren er for gammel til at lave denne fil. Opdatér den, eller gem som STL eller OBJ.':/kernen|fetch|network|load/i.test(s)?'CAD-delen kunne ikke hentes fra Home Assistant. Tjek forbindelsen, og prøv igen.':'Der gik noget galt undervejs. Prøv igen, eller gem som STL eller OBJ.',['Vælg en anden type','Luk']).then(v=>{if(v===0)gemSom();});}
 finally{GEMMER=false;}
}
async function gem(){
 færdigAlt();const i=await filInfo(P.id);if(!i||!FILER[i.fmt])return gemSom();
 if(i.h){try{if(await i.h.queryPermission({mode:'readwrite'})!=='granted'&&await i.h.requestPermission({mode:'readwrite'})!=='granted')return gemSom();}catch(e){return gemSom();}}
 return skrivFil(i);
}
async function gemSom(){
 færdigAlt();const før=await filInfo(P.id),krop=!!R.info,sk=P.features.slice(0,endIdx()).filter(f=>f.type==='sketch'&&!f.off&&R.skPolys[f.id]);
 const kan=f=>krop||(!FILER[f].krop&&(!FILER[f].flad||sk.length>0));let fmt=før&&FILER[før.fmt]&&kan(før.fmt)?før.fmt:kan('step')?'step':'json',visning=før&&før.visning||(krop?'tre':'');
 const VIS=[...(krop?[['tre','Forfra, oppefra, fra venstre og skråt'],['front','Kun forfra'],['top','Kun oppefra'],['venstre','Kun fra venstre'],['højre','Kun fra højre'],['bag','Kun bagfra'],['bund','Kun nedefra'],['iso','Kun skråt']]:[]),...sk.map(f=>['s:'+f.id,'Skitsen “'+f.name+'”'])];if(!VIS.some(v=>v[0]===visning))visning=VIS.length?VIS[0][0]:'';
 const b=modal('Gem som',`<div class="gsn"><label class="l" for="gsnavn">Filnavn</label><input id="gsnavn" value="${esc(før?før.navn:safeName())}" spellcheck="false" autocomplete="off"><output id="gse"></output></div>
 <div class="gsl">${FILGRP.map(([t,l])=>`<section><h3>${t}</h3><div class="kort">${l.map(f=>{const F=FILER[f];return `<button data-fmt="${f}" class="${f==='step'?'stort':''}" ${kan(f)?'':'disabled'}><i>${(F.i||F.e).toUpperCase()}</i><b>${F.n}${f==='step'?'<em>Standard</em>':''}</b><small>${F.d}</small></button>`;}).join('')}</div></section>`).join('')}</div><div class="gsv" id="gsv"></div>
 <div class="acts end"><button class="btn" data-luk>Annuller</button><button class="btn pri" id="gsg" data-fokus></button></div>`,{bred:800});b.parentNode.classList.add('rul');
 const vis=()=>{b.querySelectorAll('[data-fmt]').forEach(x=>{const on=x.dataset.fmt===fmt;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on);});const F=FILER[fmt];$('gse').textContent='.'+F.e;$('gsg').innerHTML=ui('save')+(kanDele()?'Gem eller del':'Gem');
  $('gsv').innerHTML=F.flad?`<div class="nf"><label class="l" for="gsvis">Hvad skal med på tegningen?</label><select id="gsvis" style="width:min(320px,60%)">${VIS.map(([k,t])=>`<option value="${esc(k)}" ${k===visning?'selected':''}>${esc(t)}</option>`).join('')}</select></div><p class="fh">Tegningen er i 1:1 med mål i mm. Cirkler og buer er rigtige cirkler og buer.</p>`:F.krop&&!F.kerne?'<p class="fh">Runde flader bliver til små trekanter. Vælg STEP, hvis nogen skal tegne videre på emnet.</p>':'<p class="fh kunstor">Dit projekt gemmes stadig af sig selv i Home Assistant. Det her er en fil ved siden af.</p>';
  const on=b.querySelector('[data-fmt].on');if(on)on.scrollIntoView({block:'nearest'});};vis();
 b.addEventListener('click',e=>{const k=e.target.closest('[data-fmt]');if(k&&!k.disabled){fmt=k.dataset.fmt;vis();}});b.addEventListener('dblclick',e=>{if(e.target.closest('[data-fmt]:not(:disabled)'))$('gsg').click();});b.addEventListener('change',e=>{if(e.target.id==='gsvis')visning=e.target.value;});
 $('gsnavn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('gsg').click();}};if(!TOUCH)$('gsnavn').select();
 $('gsg').onclick=async()=>{const F=FILER[fmt];let navn=rensNavn($('gsnavn').value).replace(new RegExp('\\.'+F.e+'$','i'),''),h=null;
  if(kanVælge()){h=await vælgSted(navn,F);if(h===false)return;if(h)navn=h.name.replace(/\.[^.]+$/,'');}
  modalLuk();skrivFil({fmt,navn,visning,...(h?{h}:{})},true);};
}
$('bgemmer').onclick=e=>{e.stopPropagation();menu($('bgemmer'),[['save','Gem',()=>run('save'),'Ctrl+S'],['save','Gem som …',()=>run('saveas'),'Ctrl+Skift+S'],['cube','Gem til 3D-print',()=>run('print'),'P']]);};

/* ---------- Åbn ---------- */
async function åbnFil(){
 if(typeof showOpenFilePicker==='function'&&!kanDele()){let h=null;try{[h]=await showOpenFilePicker({id:'formvaerk',types:[{description:'CAD-fil eller projekt fra Formværk',accept:{'model/step':['.step','.stp'],'application/json':['.json']}}]});}catch(e){if(e&&e.name==='AbortError')return;}
  if(h)return læsFil(await h.getFile(),h);}
 $('fopen').click();
}
async function læsFil(file,h){
 let d=null,step=false;
 try{const t=await file.text();step=/^\s*ISO-10303-21/.test(t);if(step){const m=/\/\* FORMVAERK-PROJEKT 1\s([A-Za-z0-9+/=\s]+)\*\//.exec(t);if(!m)return choose('Filen er lavet i et andet program','Formværk kan åbne de STEP-filer, det selv har gemt. En STEP-fil fra et andet program har ikke de trin og mål, Formværk skal bruge for at rette i emnet.',['OK']);d=await pakUd(m[1]);}else d=JSON.parse(t);
  if(!Array.isArray(d.features)||d.features.some(f=>!f||!TYPES[f.type]))throw 0;}catch(err){return toast('Filen kunne ikke læses som et Formværk-projekt');}
 await flush();for(const k of ['ejer','ejerNavn','opdateret','opdateretAf','thumb'])delete d[k];d.id=newPid();const navn=file.name.replace(/\.(json|step|stp)$/i,'');if(!d.name||d.name==='Uden navn')d.name=navn;modalLuk();
 setProject(Object.assign({quality:'normal',color:FARVE,rollback:null},d),null,true);husFil(d.id,{fmt:step?'step':'json',navn,visning:'tre',...(h?{h}:{})});toast('Åbnet: '+file.name);
}
$('fopen').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)læsFil(f);};
