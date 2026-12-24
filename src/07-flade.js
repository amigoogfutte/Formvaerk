document.querySelectorAll('[data-ui]').forEach(e=>e.innerHTML=ui(e.dataset.ui));document.querySelectorAll('[data-ti]').forEach(e=>e.innerHTML=ti(e.dataset.ti));
/* ---------- beskeder, menuer og dialoger ---------- */
let toastT;
function toast(t,handling){if(TOUCH)t=t.replace(/Klik /g,'Tryk ').replace(/klik /g,'tryk ');const e=$('toast');e.innerHTML=`<span>${esc(t)}</span>${handling?`<button>${esc(handling[0])}</button>`:''}`;if(handling)e.querySelector('button').onclick=()=>{e.classList.remove('on');handling[1]();};e.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>e.classList.remove('on'),handling?6000:2600);}
let MODAL=null;
function modal(titel,html,{bred=0,luk=true,ved}={}){
 modalLuk();const m=$('modal');m.innerHTML=`<div class="mw" role="dialog" aria-modal="true" aria-label="${esc(titel)}" ${bred?`style="max-width:${bred}px"`:''}><header><h2>${esc(titel)}</h2>${luk?`<button class="ib" data-luk aria-label="Luk">${ui('close')}</button>`:''}</header><div class="mb">${html}</div></div>`;
 m.classList.add('on');MODAL={luk,ved,fokus:document.activeElement};m.onclick=e=>{if(luk&&(e.target===m||e.target.closest('[data-luk]')))modalLuk();};
 const f=m.querySelector('[data-fokus]')||m.querySelector('.mb button.pri');if(f&&!TOUCH)f.focus();return m.querySelector('.mb');
}
function modalLuk(v){if(!MODAL)return;const x=MODAL;MODAL=null;$('modal').classList.remove('on');$('modal').innerHTML='';x.ved&&x.ved(v);x.fokus&&x.fokus.focus&&x.fokus.focus({preventScroll:true});}
// Spørg med knapper. Første valg er det anbefalede; Esc og ✕ giver -1.
function choose(titel,tekst,valg,farlig=-1){return new Promise(res=>{let svar=-1;const b=modal(titel,`<p>${esc(tekst)}</p><div class="acts end">${valg.map((o,i)=>`<button class="btn ${i===0?'pri':''} ${i===farlig?'rød':''}" data-v="${i}">${esc(o)}</button>`).reverse().join('')}</div>`,{bred:440,ved:()=>res(svar)});b.onclick=e=>{const k=e.target.closest('[data-v]');if(k){svar=+k.dataset.v;modalLuk();}};});}
const ask=(titel,tekst,ja='OK',farlig=false)=>choose(titel,tekst,[ja,'Annuller'],farlig?0:-1).then(v=>v===0);
function menu(anker,punkter){ // punkter: [ikon,tekst,funktion,genvej?,rød?] eller null = streg
 lukFlyout();const m=$('flyout');m.className='menu on';m.innerHTML=punkter.map((p,i)=>p?`<button data-i="${i}" class="${p[4]?'rød':''}">${ui(p[0])}<span>${esc(p[1])}</span>${p[3]?`<kbd>${esc(p[3])}</kbd>`:''}</button>`:'<hr>').join('');
 m.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;lukFlyout();punkter[+b.dataset.i][2]();};placér(m,anker);
}
function placér(m,anker){const r=anker.getBoundingClientRect?anker.getBoundingClientRect():{left:anker.x,right:anker.x,top:anker.y,bottom:anker.y},w=m.offsetWidth,h=m.offsetHeight;let x=r.left,y=r.bottom+4;if(x+w>innerWidth-8)x=Math.max(8,Math.min(r.right,innerWidth-8)-w);if(y+h>innerHeight-8)y=Math.max(8,r.top-h-4);m.style.left=x+'px';m.style.top=y+'px';}
function lukFlyout(){$('flyout').className='';$('flyout').innerHTML='';document.querySelectorAll('#dock .on').forEach(b=>b.classList.remove('on'));}
document.addEventListener('pointerdown',e=>{if($('flyout').classList.contains('on')&&!e.target.closest('#flyout')&&!e.target.closest('#dock'))lukFlyout();},true);

/* ---------- start, rediger og afslut et trin ---------- */
const ED={id:null,før:null,ny:false};
function addFeat(type,extra={}){const f={id:uid(),type,name:nameFor(type),...structuredClone(DEF[type]),...extra},at=endIdx();P.features.splice(at,0,f);if(P.rollback!=null)P.rollback=at+1;return f;}
function nameFor(type){const l=TYPES[type].label;let n=1;while(P.features.some(f=>f.name===l+' '+n))n++;return l+' '+n;}
function nytTrin(type,extra={}){
 const tom=!R.info;pickLuk();if(sel)færdig(true,true);const før=last,f=addFeat(type,extra);if(f.type==='extrude')autoOp(f);FS=null;sel=f.id;Object.assign(ED,{id:f.id,før,ny:true});commit();rebuild();renderPanel();renderRibbon();if(tom&&R.info)view(VIEWS.iso);return f;
}
function openStep(id){if(sel===id){if(smal())$('panel').classList.remove('min');return;}færdigAlt();FS=null;sel=id;Object.assign(ED,{id,før:last,ny:false});rebuild();renderPanel();renderRibbon();}
function færdig(ok,stille){
 if(!sel)return;const f=feat(sel),ny=ED.ny;sel=null;ED.id=null;ED.ny=false;
 if(ok)commit();else if(ED.før!=null&&last!==ED.før){const nu=last,i=undoS.lastIndexOf(ED.før);undoS=i>=0?undoS.slice(0,i):[];P=JSON.parse(ED.før);last=ED.før;redoS=[nu];saveLocal();markDirty();if(!ny)toast('Ændringerne er annulleret',['Hent dem igen',redo]);}
 else if(ED.før!=null){P=JSON.parse(ED.før);last=ED.før;}
 rebuild();renderPanel();if(!stille)renderRibbon();updateStatus();undoUI();if(ok&&!stille)måskeTilpas();
}
function færdigAlt(){if(CM.on)kantLuk(true);if(MS.on)målLuk();pickLuk();if(sel)færdig(true,true);}
function lastOf(types,pred=()=>true){const a=P.features.slice(0,endIdx());for(let i=a.length-1;i>=0;i--)if(types.includes(a[i].type)&&!a[i].off&&pred(a[i]))return a[i];return null;}
// Kan værktøjet bruges nu? Tom tekst = ja, ellers forklaringen.
function mangler(k){
 const krop=!!R.info,sk=P.features.slice(0,endIdx()).filter(f=>f.type==='sketch'&&!f.off&&R.cs[f.id]!==undefined&&(f.profiles||[]).length).length;
 if(['save','saveas'].includes(k)&&!P.features.length)return 'Der er ikke noget at gemme endnu';
 if(['hole','pull','fillet','chamfer','text','mirror','measure','section','print'].includes(k)&&!krop)return 'Lav først et emne, fx med Skitse eller Kasse';
 if(k==='extrude'&&!sk&&!(FS&&FS.info))return 'Tegn først en skitse';if(k==='revolve'&&!sk)return 'Tegn først en skitse';if(k==='loft'&&sk<2)return 'Tegn først to skitser – fx en på hver sin flade';
 if((k==='pattern'||k==='cpattern')&&!lastOf(TOOLTYPES))return 'Lav først det hul eller den form, der skal gentages';return '';
}
function run(k){
 lukFlyout();const m=mangler(k);
 if(m){if(k==='extrude'||k==='revolve'){toast('Tegn først en skitse');return run('sketch');}toast(m);return;}
 if(SK.open&&!['undo','redo','help'].includes(k)){if(['settings','projects','new','open','print','share','save','saveas'].includes(k))return toast('Gør først skitsen færdig');return;}
 const vs=sel&&feat(sel);
 switch(k){
  case 'sketch':if(FS)return sketchOnFace();return PICK.on&&PICK.cmd==='sketch'?pickLuk():pickStart('sketch');
  case 'hole':case 'text':case 'pull':if(FS)return påFlade(k);return PICK.on&&PICK.cmd===k?pickLuk():pickStart(k);
  case 'extrude':{if(FS&&FS.info&&!vs)return createPull();const s=vs&&vs.type==='sketch'?vs:lastOf(['sketch'],f=>R.skPolys[f.id]&&!R.brugt.has(f.id))||lastOf(['sketch'],f=>R.skPolys[f.id]);if(!s)return toast('Skitsen er tom – tegn en form i den');return ekstrudér(s);}
  case 'revolve':{const s=vs&&vs.type==='sketch'?vs:lastOf(['sketch'],f=>R.skPolys[f.id]&&!R.brugt.has(f.id))||lastOf(['sketch'],f=>R.skPolys[f.id]);if(!s)return toast('Skitsen er tom – tegn en form i den');
   let u0=1/0,u1=-1/0,v0=1/0,v1=-1/0;for(const q of R.skPolys[s.id])for(const p of q){u0=Math.min(u0,p[0]);u1=Math.max(u1,p[0]);v0=Math.min(v0,p[1]);v1=Math.max(v1,p[1]);}const vOk=u0>=-1e-6||u1<=1e-6,hOk=v0>=-1e-6||v1<=1e-6;return nytTrin('revolve',{sketch:s.id,ax:!vOk&&hOk?'u':'v'});}
  case 'loft':{const l=P.features.slice(0,endIdx()).filter(x=>x.type==='sketch'&&!x.off&&R.skPolys[x.id]),u=l.filter(x=>!R.brugt.has(x.id)),v=u.length>=2?u:l;return nytTrin('loft',{a:v[v.length-2].id,b:v[v.length-1].id});}
  case 'box':case 'cyl':case 'sphere':{const pos={},r=x=>Math.round(x*100)/100;if(FS&&FS.info&&FS.n[2]>0.999){pos.x=Math.round(FS.seed[0]);pos.y=Math.round(FS.seed[1]);pos.z=r(FS.seed[2]);}else if(R.info){const b=R.info.bb;pos.x=r((b.min[0]+b.max[0])/2);pos.y=r((b.min[1]+b.max[1])/2);pos.z=r(b.max[2]);}
   if(R.info){const b=R.info.bb,s=Math.min(b.max[0]-b.min[0],b.max[1]-b.min[1]),q=x=>Math.max(1,Math.round(x));if(k==='box')Object.assign(pos,{w:q(s*.5),d:q(s*.5),h:q(s*.3)});if(k==='cyl')Object.assign(pos,{d:q(s*.5),d2:q(s*.5),h:q(s*.4)});if(k==='sphere')pos.d=q(s*.5);}
   if(k==='sphere')pos.z=(pos.z||0)+(pos.d||30)/2;return nytTrin(k,pos);}
  case 'fillet':return CM.on&&CM.kind==='round'?kantLuk(true):kantStart('round');case 'chamfer':return CM.on&&CM.kind==='chamfer'?kantLuk(true):kantStart('chamfer');
  case 'pattern':case 'cpattern':{const t=vs&&TOOLTYPES.includes(vs.type)?vs:lastOf(TOOLTYPES);return nytTrin(k,{ref:t.id});}
  case 'mirror':return nytTrin('mirror');
  case 'measure':return MS.on?målLuk():målStart();
  case 'section':SEC.on=!SEC.on;$('secp').hidden=!SEC.on;applySection();return renderRibbon();
  case 'print':return printDialog();case 'projects':return openProjects();case 'new':return nytProjekt();case 'open':return åbnFil();
  case 'save':return gem();case 'saveas':return gemSom();case 'share':return openShare();case 'undo':return undo();case 'redo':return redo();case 'fit':return view(null);case 'settings':return indstillinger();case 'help':return hjælp();
 }
}
function ekstrudér(s){const sag=s.plane==='F'?sagUnder(s):0;return nytTrin('extrude',{sketch:s.id,dist:10,start:sag>0.01?-Math.round((sag+0.3)*100)/100:0});}

/* ---------- værktøjslinje ---------- */
function bygRibbon(){
 $('ribbon').innerHTML=GRP.map(([g,ks])=>`<div class="grp"><div class="btns">${ks.map(k=>`<button class="tb" data-cmd="${k}">${ti(k)}<span>${CMD[k].l}</span></button>`).join('')}</div><h3>${g}</h3></div>`).join('');
 const dk=[['sketch','Tegn'],['extrude','Giv form',1],['fillet','Bearbejd',2],['measure','Kontrol',4],['steps','Trin','trin']];
 $('dock').innerHTML=dk.map(([i,l,g])=>`<button data-dock="${g===undefined?'sketch':g}">${i==='steps'?ui('steps'):ti(i)}<span>${l}</span></button>`).join('');
}
$('dock').onclick=e=>{const b=e.target.closest('[data-dock]');if(!b)return;const g=b.dataset.dock,åben=b.classList.contains('on');lukFlyout();if(åben)return;
 if(g==='sketch')return run('sketch');if(g==='trin'){$('side').classList.toggle('op');frit();return;}
 let ks=[...GRP[+g][1]];if(+g===2)ks.push(...GRP[3][1]);if(+g===4)ks.push('fit','print');const m=$('flyout');m.className='tools on';m.innerHTML=ks.map(k=>`<button class="tb ${mangler(k)?'na':''}" data-cmd="${k}">${cmdIc(k)}<span>${CMD[k].l}</span></button>`).join('');m.style.left='';m.style.top='';b.classList.add('on');};
document.addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b){tipLuk();run(b.dataset.cmd);}});
function renderRibbon(){
 if(!P)return;const vs=sel&&feat(sel),akt=PICK.on?PICK.cmd:CM.on?(CM.kind==='chamfer'?'chamfer':'fillet'):MS.on?'measure':vs&&vs.type!=='fillet'?vs.type:null;
 const n=P.features.length,uSk=!n||sel?null:lastOf(['sketch'],f=>R.skPolys[f.id]&&R.brugt&&!R.brugt.has(f.id)),næste=!n?'sketch':uSk&&!R.info?'extrude':null;
 document.querySelectorAll('#ribbon [data-cmd]').forEach(b=>{const k=b.dataset.cmd;b.classList.toggle('on',k===akt||k==='section'&&SEC.on);b.classList.toggle('na',!!mangler(k));b.classList.toggle('næste',k===næste);});
 document.querySelectorAll('#bar [data-cmd=print]').forEach(b=>b.classList.toggle('na',!R.info));
 $('app').classList.toggle('tom',!n&&!PICK.on);if(!n&&!PICK.on&&!SK.open)visStart();else $('start').hidden=true;
}
function undoUI(){const s=SK.open;$('bundo').disabled=s?!SK.undo.length:!undoS.length;$('bredo').disabled=s?!SK.redo.length:!redoS.length;}

/* ---- forklaringer, når musen hviler på et værktøj ---- */
let tipT=null;
function tipLuk(){clearTimeout(tipT);$('tip').classList.remove('on');}
document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=e.target.closest('[data-cmd],[data-tip]');if(!b||b.closest('#flyout')||b.closest('#cmdk'))return;clearTimeout(tipT);tipT=setTimeout(()=>{
 const t=$('tip'),c=b.dataset.cmd&&CMD[b.dataset.cmd];if(!b.isConnected)return;const m=c&&mangler(b.dataset.cmd);t.innerHTML=c?`<b>${esc(c.l)}${c.k?`<kbd>${esc(c.k)}</kbd>`:''}</b><p>${esc(c.d)}</p>${m?`<p class="mg">${esc(m)}.</p>`:''}`:`<p>${esc(b.dataset.tip)}</p>`;t.classList.add('on');placér(t,b);},c0(b));});
const c0=b=>$('tip').classList.contains('on')?60:b.dataset.cmd?480:350;
document.addEventListener('pointerout',e=>{const b=e.target.closest('[data-cmd],[data-tip]');if(b&&!b.contains(e.relatedTarget))tipLuk();});
document.addEventListener('pointerdown',tipLuk,true);

/* ---------- søg efter værktøj (Ctrl+K) ---------- */
let KI=0,KL=[];
function søg(åbn=true){const d=$('cmdk');if(!åbn){d.classList.remove('on');return;}lukFlyout();d.classList.add('on');const i=$('cmdi');i.value='';søgVis('');i.focus();}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
function søgVis(q){
 const ord=norm(q).split(/\s+/).filter(Boolean);
 KL=Object.entries(CMD).map(([k,c])=>{const l=norm(c.l),h=l+' '+norm(c.s)+' '+norm(c.d);let p=0;for(const o of ord){if(!h.includes(o))return null;p+=l.startsWith(o)?0:l.includes(o)?1:norm(c.s).split(' ').some(x=>x.startsWith(o))?2:4;}return {k,c,p};}).filter(Boolean);
 if(ord.length)KL.sort((a,b)=>a.p-b.p);KL=KL.slice(0,ord.length?9:40);KI=0;
 $('cmdl').innerHTML=KL.map((x,i)=>`<button data-ki="${i}" class="${i?'':'on'} ${mangler(x.k)?'na':''}">${cmdIc(x.k)}<span><b>${esc(x.c.l)}</b><small>${esc(mangler(x.k)||x.c.d)}</small></span>${x.c.k?`<kbd>${esc(x.c.k)}</kbd>`:''}</button>`).join('')||'<p>Ingen værktøjer passer. Prøv fx “bor”, “rund” eller “skrue”.</p>';
}
$('cmdi').oninput=e=>søgVis(e.target.value);
$('cmdi').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();søg(false);}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();KI=(KI+(e.key==='ArrowDown'?1:KL.length-1))%Math.max(1,KL.length);[...$('cmdl').children].forEach((b,i)=>{b.classList.toggle('on',i===KI);if(i===KI)b.scrollIntoView({block:'nearest'});});}else if(e.key==='Enter'&&KL[KI]){e.preventDefault();søg(false);run(KL[KI].k);}e.stopPropagation();};
$('cmdk').onclick=e=>{const b=e.target.closest('[data-ki]');if(b){søg(false);run(KL[+b.dataset.ki].k);}else if(e.target===$('cmdk'))søg(false);};

/* ---------- modeltræ og tidslinje ---------- */
const VIS=[['krop','cube','Emnet'],['skitser','pencil','Skitser'],['planer','planes','Planer'],['gitter','grid','Gitter']];
function renderSteps(){
 const end=endIdx(),L=P.features,vis={krop:bodyVisible,skitser:SET_VIS.skitser,planer:SET_VIS.planer,gitter:SET.gitter};
 $('vis').innerHTML=VIS.map(([k,i,l])=>`<button data-vis="${k}" class="${vis[k]?'on':''}" data-tip="${vis[k]?'Skjul':'Vis'} ${l.toLowerCase()}" aria-pressed="${!!vis[k]}">${ui(i)}<span>${l}</span></button>`).join('');
 $('trinantal').textContent=L.length||'';
 $('trin').innerHTML=L.map((f,i)=>{const s=R.st[f.id],bad=ermat(s);return `<div class="row ${f.id===sel?'sel':''} ${bad?'bad':''} ${i>=end||f.off?'dim':''}" data-id="${f.id}">${ti(f.type==='fillet'&&f.kind==='chamfer'?'chamfer':f.type)}<span class="nm"><b>${esc(f.name)}</b><small>${bad?esc(s):esc(f.off?'slået fra':trinInfo(f))}</small></span>${f.type==='sketch'?`<button class="ib" data-eye aria-label="Vis eller skjul">${ui(skitseVises(f)?'eye':'eyeoff')}</button>`:''}<button class="ib" data-mere aria-label="Flere valg">${ui('more')}</button></div>`;}).join('')||'<p class="tomt">Her kommer hvert trin, du laver. Klik på et trin for at rette målene.</p>';
 let h='';L.forEach((f,i)=>{if(i===end)h+=MARK;const s=R.st[f.id];h+=`<button class="tf ${f.id===sel?'sel':''} ${ermat(s)?'bad':''} ${i>=end?'dim':''} ${f.off?'off':''}" data-id="${f.id}" data-tip="${esc(f.name)} · ${esc(ermat(s)?s:trinInfo(f))}">${ti(f.type==='fillet'&&f.kind==='chamfer'?'chamfer':f.type)}</button>`;});if(end>=L.length)h+=MARK;
 $('tlf').innerHTML=h;$('tltxt').textContent=!L.length?'':P.rollback==null?pl(L.length,'trin','trin'):`Viser ${end} af ${L.length} trin`;
 $('tltxt').classList.toggle('acc',P.rollback!=null);
}
const MARK='<i class="mark" data-tip="Træk for at gå tilbage i tiden"></i>';
$('vis').onclick=e=>{const b=e.target.closest('[data-vis]');if(!b)return;const k=b.dataset.vis;tipLuk();
 if(k==='krop'){bodyVisible=!bodyVisible;bodyG.visible=bodyVisible;bund.visible=bodyVisible&&SET.skygge&&!!R.info;}else if(k==='skitser')SET_VIS.skitser=!SET_VIS.skitser;else if(k==='planer'){SET_VIS.planer=!SET_VIS.planer;planG.visible=SET_VIS.planer;const m=Math.max(60,bounds().getSize(new THREE.Vector3()).length());planG.children.forEach(c=>c.scale.set(m,m,1));}else{SET.gitter=!SET.gitter;gitter.visible=SET.gitter;saveSet();}
 setSketchLines(R.skl||[]);renderSteps();dirty();};
function trinMenu(f,anker){const i=P.features.indexOf(f);menu(anker,[[f.type==='sketch'?'pencil':'gear',f.type==='sketch'?'Rediger tegningen':'Ret målene',()=>f.type==='sketch'?openSketch(f):openStep(f.id)],['pencil','Omdøb',()=>{openStep(f.id);setTimeout(()=>{const n=$('trinnavn');n&&(n.focus(),n.select());},40);}],null,['up','Flyt tidligere',()=>flytTrin(f,i-1)],['down','Flyt senere',()=>flytTrin(f,i+1)],['flag','Gå tilbage hertil',()=>spol(i+1)],null,['power',f.off?'Slå til':'Slå fra',()=>{færdigAlt();const g=feat(f.id);g.off=!g.off;commit();rebuild();}],['trash','Slet',()=>sletTrin(f),'Delete',true]]);}
$('trin').onclick=e=>{const r=e.target.closest('[data-id]');if(!r)return;const f=feat(r.dataset.id);
 if(e.target.closest('[data-eye]')){f.show=!skitseVises(f);commit();rebuild();return;}if(e.target.closest('[data-mere]'))return trinMenu(f,e.target.closest('[data-mere]'));
 openStep(f.id);$('side').classList.remove('op');};
$('trin').ondblclick=e=>{const r=e.target.closest('[data-id]'),f=r&&feat(r.dataset.id);if(f&&f.type==='sketch'&&!e.target.closest('button'))openSketch(f);};
for(const id of ['trin','tlf'])$(id).addEventListener('contextmenu',e=>{const r=e.target.closest('[data-id]');if(!r)return;e.preventDefault();trinMenu(feat(r.dataset.id),{x:e.clientX,y:e.clientY});});
function spol(v){færdigAlt();const n=P.features.length;P.rollback=v>=n?null:Math.max(0,v);commit();rebuild();renderPanel();}
document.querySelectorAll('[data-tl]').forEach(b=>b.onclick=()=>{const n=P.features.length,e=endIdx(),t=b.dataset.tl;spol(t==='start'?0:t==='slut'?n:t==='tilbage'?e-1:e+1);});
let TD=null;
$('tlf').addEventListener('pointerdown',e=>{if(e.button)return;const m=e.target.closest('.mark'),c=e.target.closest('.tf');if(!m&&!c)return;TD={m:!!m,id:c&&c.dataset.id,x:e.clientX,on:false,pid:e.pointerId};$('tlf').setPointerCapture(e.pointerId);});
const tlPlads=x=>{const c=[...$('tlf').querySelectorAll('.tf')];let i=0;for(const b of c){const r=b.getBoundingClientRect();if(x>r.left+r.width/2)i++;}return i;};
$('tlf').addEventListener('pointermove',e=>{if(!TD)return;if(!TD.on&&Math.abs(e.clientX-TD.x)<6)return;if(!TD.on){TD.on=true;tipLuk();if(TD.m)færdigAlt();}
 const i=tlPlads(e.clientX);if(TD.m){const n=P.features.length,v=i>=n?null:i;if(v!==P.rollback){P.rollback=v;rebuild();}}else{TD.i=i;$('tlf').querySelectorAll('.tf').forEach((b,j)=>{b.classList.toggle('før',j===i);b.classList.toggle('efter',i===P.features.length&&j===i-1);});}});
const tlEnd=()=>{const t=TD;TD=null;if(!t)return;if(!t.on){if(t.id)openStep(t.id);return;}if(t.m){commit();return;}const f=feat(t.id),i=P.features.indexOf(f);if(t.i!=null)flytTrin(f,t.i>i?t.i-1:t.i);renderSteps();};
$('tlf').addEventListener('pointerup',tlEnd);$('tlf').addEventListener('pointercancel',()=>{TD=null;renderSteps();});
$('tlf').ondblclick=e=>{const b=e.target.closest('[data-id]'),f=b&&feat(b.dataset.id);if(f&&f.type==='sketch')openSketch(f);};
const refs=f=>[f.sketch,f.ref,f.a,f.b].filter(x=>x&&feat(x));
function flytTrin(f,j){const L=P.features,i=L.indexOf(f);if(j<0||j>=L.length||j===i)return;const uden=L.filter(x=>x!==f),før=Math.max(-1,...refs(f).map(id=>uden.findIndex(x=>x.id===id))),br=uden.findIndex(x=>refs(x).includes(f.id));
 if(j<=før)return toast(`${f.name} bruger ${uden[før].name} og skal ligge efter den`);if(br>=0&&j>br)return toast(`${uden[br].name} bruger ${f.name}, så den kan ikke flyttes længere frem`);
 færdigAlt();uden.splice(j,0,feat(f.id));P.features=uden;commit();rebuild();}
async function sletTrin(f){
 const id=f.id;let væk=[id];for(let i=0;i<væk.length;i++)P.features.forEach(x=>{if(!væk.includes(x.id)&&[x.sketch,x.ref,x.a,x.b].includes(væk[i]))væk.push(x.id);});
 if(væk.length>1){const n=væk.slice(1).map(x=>feat(x).name).join(', '),v=await choose(`Slet ${f.name}?`,`${n} bygger på dette trin.`,['Slet det hele','Slet kun dette trin','Annuller'],0);if(v===1)væk=[id];else if(v!==0)return;}
 if(CM.on)kantLuk(false);if(sel)færdig(true,true);const e=P.rollback;if(e!=null)P.rollback=e-P.features.slice(0,e).filter(x=>væk.includes(x.id)).length;P.features=P.features.filter(x=>!væk.includes(x.id));if(P.rollback!=null&&P.rollback>=P.features.length)P.rollback=null;
 commit();rebuild();renderPanel();renderRibbon();toast(væk.length>1?`${væk.length} trin slettet`:`${f.name} slettet`,['Fortryd',undo]);
}

/* ---------- panelet til højre ---------- */
const PANEL={upd:null,set:null,tegn:()=>{if(sel)renderPanel();}};
const talFelt=(k,l,v,{enhed='mm',sg=0,big=0,auto=0,ph=''}={})=>`<div class="nf ${big?'big':''}"><span class="l" data-skub>${esc(l)}</span><span class="ni">${sg?`<button class="pm" data-pm tabindex="-1" aria-label="Skift fortegn">±</button>`:''}<input data-f="${k}" data-tal inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="${esc(l)}" value="${talTekst(v)}" placeholder="${auto?'auto':ph}">${enhed?`<i>${enhed}</i>`:''}<span class="stp"><button data-stp="1" tabindex="-1" aria-label="Op">${ui('chev')}</button><button data-stp="-1" tabindex="-1" aria-label="Ned">${ui('chev')}</button></span></span></div>`;
const segFelt=(k,l,v,o)=>`<div class="sf">${l?`<span class="l">${esc(l)}</span>`:''}<div class="sg" role="radiogroup" aria-label="${esc(l||'')}">${o.map(([a,b])=>`<button role="radio" aria-checked="${String(v)===a}" class="${String(v)===a?'on':''}" data-f="${k}" data-v="${a}">${esc(b)}</button>`).join('')}</div></div>`;
const selFelt=(k,l,v,o)=>`<label class="nf"><span class="l">${esc(l)}</span><select data-f="${k}">${o.map(([a,b])=>`<option value="${esc(a)}" ${String(v)===a?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
const chkFelt=(k,l,v)=>`<label class="cf"><span class="l">${esc(l)}</span><input type="checkbox" data-f="${k}" ${v?'checked':''}><i></i></label>`;
function refsFor(f,t){const i=P.features.indexOf(f);return P.features.slice(0,i).filter(x=>t==='sk'?x.type==='sketch':t==='fr'?FILLETABLE.includes(x.type):TOOLTYPES.includes(x.type)).map(x=>[x.id,x.name]);}
function felt(f,s){const v=f[s.k];
 if(s.t==='seg')return segFelt(s.k,s.l,s.bool?!!v:v??s.o[0][0],s.o);
 if(s.t==='sel')return selFelt(s.k,s.l,v,typeof s.o==='function'?s.o(f):s.o);
 if(s.t==='chk')return chkFelt(s.k,s.l,v);
 if(s.t==='txt')return `<div class="tf0"><span class="l">${esc(s.l)}</span><input type="text" data-f="${s.k}" value="${esc(v)}" autocomplete="off"></div>`;
 if(s.t==='sk'||s.t==='ft'||s.t==='fr'){const l=refsFor(f,s.t);return selFelt(s.k,s.l,v,feat(v)?l:[['','Vælg …'],...l]);}
 return talFelt(s.k,s.l,v,{enhed:s.t==='deg'?'°':s.t==='int'?'stk':'mm',sg:s.sg,big:s.big,auto:s.auto})+(s.h?`<p class="fh">${esc(s.h)}</p>`:'');
}
function felter(f,liste){let h='',g=null;const vis=liste.filter(s=>!s.v||s.v(f));
 for(let i=0;i<vis.length;i++){const s=vis[i];if((s.grp||null)!==g){if(g)h+='</div></div>';g=s.grp||null;if(g){const kort=vis.filter(x=>x.grp===g&&x.t==='len').length===3&&g==='Placering';h+=`<div class="fg"><h4>${esc(g)}</h4><div class="${kort?'g3':''}">`;}}h+=felt(f,s);}
 return h+(g?'</div></div>':'');}
const pHoved=(ic0,titel,under,knapper='')=>`<header class="ph">${ic0}<div><b>${titel}</b>${under?`<small>${under}</small>`:''}</div>${knapper}<button class="ib kunsmal" data-min aria-label="Fold sammen">${ui('chev')}</button></header>`;
const pFod=(ok='Færdig',annuller=true)=>`<footer class="pf">${annuller?'<button class="btn" data-annuller>Annuller</button>':''}<button class="btn pri" data-ok>${ui('check')}${ok}</button></footer>`;
const handl=(c,ik,l,d)=>`<button class="hl" data-h="${c}">${ik}<span><b>${esc(l)}</b><small>${esc(d)}</small></span></button>`;
function renderPanel(){
 const el=$('panel'),f=sel&&feat(sel);PANEL.upd=null;PANEL.set=null;PANEL.h={};el.dataset.tilstand='';
 if(PICK.on){const c=CMD[PICK.cmd],sk=PICK.cmd==='sketch';el.innerHTML=pHoved(ti(PICK.cmd),c.l,sk?'Hvor vil du tegne?':'Vælg en flade')+`<div class="pb"><p class="fh stor">${sk?'Klik på et af de tre planer eller på en flade på emnet.':'Klik på den flade på emnet, hvor '+({hole:'hullet skal bores',text:'teksten skal stå',pull:'du vil trække'}[PICK.cmd])+'.'}</p>${sk?`<div class="plv">${PLANES.map(([p,l])=>`<button data-h="pl${p}"><i class="p${p}"></i><b>${l}</b></button>`).join('')}</div>`:''}</div><footer class="pf"><button class="btn" data-annuller>Annuller</button></footer>`;
  for(const [p] of PLANES)PANEL.h['pl'+p]=()=>{pickLuk();nySkitse({plane:p});};PANEL.annuller=pickLuk;visArk(true);return renderCtx();}
 if(CM.on){kantPanel(el);visArk(true);return renderCtx();}
 if(MS.on){målPanel(el);visArk(true);return renderCtx();}
 if(f){trinPanel(el,f);visArk(!(smal()&&f.type==='sketch'));return renderCtx();}
 if(FS){fladePanel(el);visArk(!smal());return renderCtx();}
 infoPanel(el);visArk(false);renderCtx();
}
// På telefon og tablet hedder det at trykke.
function trykTekst(el){if(!TOUCH)return;const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(/[Kk]lik/.test(n.data))n.data=n.data.replace(/\bKlik\b/g,'Tryk').replace(/\bklik\b/g,'tryk').replace(/klikke/g,'trykke');}
function visArk(på){trykTekst($('panel'));$('panel').classList.toggle('vis',på);if(på)$('side').classList.remove('op');if(!på)$('panel').classList.remove('min');frit();}
function trinPanel(el,f){
 const T=TYPES[f.type],adv=T.f.filter(s=>s.adv&&(!s.v||s.v(f))),hoved=T.f.filter(s=>!s.adv);
 let krop='';
 if(f.type==='sketch')krop=`<div class="hls">${handl('red',ui('pencil'),'Rediger tegningen','Åbn skitsen og ret mål og former')}${handl('eks',ti('extrude'),'Ekstrudér','Giv tegningen højde')}${handl('dre',ti('revolve'),'Drej','Lav den rund om en akse')}</div>`;
 if(f.type==='hole'){const ht=N(f.csk)>0?'csk':N(f.cb)>0?'cb':'lige';krop=selFelt('_skrue','Til skrue',f.skr||'',SKRUER.map(s=>[s[0],s[1]]))+segFelt('_htype','Type',ht,[['lige','Lige'],['csk','Undersænket'],['cb','Forsænket']]);}
 let felterne=hoved;const pi=posInfo(f);if(pi&&pi.bb)felterne=hoved.filter(s=>!['u','v','du','dv'].includes(s.k));
 krop+=felter(f,felterne);
 if(pi&&pi.bb){const [x,y]=pi.get();krop+=`<div class="fg"><h4>Placering på fladen</h4><div>${talFelt('_px','Fra venstre',x-pi.bb[0])}${talFelt('_py',f.frame&&Math.abs(f.frame.n[2])>0.9||!f.frame&&f.plane==='XY'?'Fra forkanten':'Fra bunden',y-pi.bb[1])}<button class="btn fuld" data-h="midt">${ui('center')}Midt på fladen</button></div></div>`;}
 if(f.type==='pull'){const l=R.pull[f.id],hs=l?l.loops.filter(x=>x.hole):[],n=hs.filter(x=>x.filled).length;if(hs.length)krop+=`<p class="fh">${pl(hs.length,'hul','huller')} i fladen${n?`, ${n} lukket`:' følger med åbent'}. Klik inde i et hul for at ${n?'åbne eller ':''}lukke det.</p>`;}
 const smallKn=`<button class="ib" data-h="mere" aria-label="Flere valg">${ui('more')}</button>`;
 el.innerHTML=pHoved(ti(f.type==='fillet'&&f.kind==='chamfer'?'chamfer':f.type),`<input id="trinnavn" value="${esc(f.name)}" aria-label="Navn på trinnet">`,ED.ny?'Nyt trin':T.label,smallKn)+`<div class="pb"><div id="pfejl"></div>${krop}${adv.length?`<details class="adv" ${PANEL.adv?'open':''}><summary>Flere valg</summary>${felter(f,adv)}</details>`:''}${T.tip?`<p class="fh">${esc(T.tip)}</p>`:''}</div>`+pFod('Færdig');
 const d=el.querySelector('details');if(d)d.ontoggle=()=>{PANEL.adv=d.open;};
 $('trinnavn').oninput=e=>{const g=feat(sel);if(g){g.name=e.target.value;renderSteps();}};$('trinnavn').onchange=()=>commit();
 Object.assign(PANEL.h,{red:()=>openSketch(feat(sel)),eks:()=>run('extrude'),dre:()=>run('revolve'),midt:()=>{const g=feat(sel),q=posInfo(g);if(q&&q.mid){q.set(...q.mid);commit();rebuild();}},mere:()=>trinMenu(feat(sel),el.querySelector('[data-h=mere]'))});
 PANEL.set=sætFelt;PANEL.annuller=()=>færdig(false);PANEL.ok=()=>færdig(true);
 PANEL.upd=()=>{const g=sel&&feat(sel);if(!g)return;const s=R.st[g.id],e=$('pfejl');if(e)e.innerHTML=ermat(s)?`<div class="fejl">${ui('warn')}<span>${esc(s)}</span></div>`:g.off?`<div class="fejl grå">${ui('power')}<span>Trinnet er slået fra.</span></div>`:P.features.indexOf(g)>=endIdx()?`<div class="fejl grå">${ui('flag')}<span>Trinnet ligger efter det sted, du er spolet tilbage til.</span></div>`:'';
  el.querySelectorAll('[data-tal]').forEach(i=>{if(document.activeElement===i)return;const k=i.dataset.f;let v=g[k];if(k==='_px'||k==='_py'){const q=posInfo(g);if(!q||!q.bb)return;v=q.get()[k==='_px'?0:1]-q.bb[k==='_px'?0:1];}i.value=talTekst(v);});
  el.querySelectorAll('.sg [data-f=op]').forEach(b=>{const på=b.dataset.v===(g.op||'join');b.classList.toggle('on',på);b.setAttribute('aria-checked',på);});};
 PANEL.upd();
}
function sætFelt(k,v,slut){
 const f=feat(sel);if(!f)return;const s=TYPES[f.type].f.find(x=>x.k===k);
 if(k==='_px'||k==='_py'){const q=posInfo(f);if(q&&q.bb)q.set(k==='_px'?v+q.bb[0]:null,k==='_py'?v+q.bb[1]:null);}
 else if(k==='_skrue'){f.skr=v;const r=SKRUER.find(x=>x[0]===v);if(r&&r[0]){f.d=r[2];if(r[0][0]==='T'&&!N(f.cb)&&!N(f.csk))f.csk=r[3];if(N(f.csk))f.csk=r[3];if(N(f.cb)){f.cb=r[4];f.cbd=r[5];}}}
 else if(k==='_htype'){const r=SKRUER.find(x=>x[0]===f.skr&&x[0]),d=N(f.d);f.csk=v==='csk'?(r?r[3]:r2(d*2)):0;f.cb=v==='cb'?(r?r[4]:r2(d*1.8)):0;if(v==='cb')f.cbd=r?r[5]:r2(d);}
 else{if(s&&s.bool)v=v==='true'?true:v==='false'?false:v;
  if(f.type==='cyl'&&k==='d'&&erLige(f))f.d2=v;if(f.type==='hole'&&['d','csk','cb','cbd'].includes(k))f.skr='';
  if(f.type==='box'&&k==='center'){const c0=f.center,w=N(f.w)/2,d=N(f.d)/2,h=N(f.h)/2;if(!!c0!==!!v){const t=v?1:-1;f.x=r2(N(f.x)+t*w);f.y=r2(N(f.y)+t*d);}f.z=r2(N(f.z)-(c0===true?h:0)+(v===true?h:0));}
  if(k==='op')f.opA=false;f[k]=v;if((k==='dist'||k==='dir')&&f.type==='extrude')autoOp(f);if(k==='op'&&v!=='cut'&&f.ext==='all')f.ext='dist';}
 if(slut){commit();rebuild();}else schedule();
}
function fladePanel(el){
 const rund=FS.curved,hs=FS.info?FS.info.loops.filter(l=>l.hole):[],fl=hs.filter(l=>l.filled).length;
 el.innerHTML=pHoved(ti(rund?'cyl':'pull'),rund?'Rund flade':'Flade',rund?(FS.fit?'Ø'+fmt(FS.circ?FS.circ.get()*2:FS.fit.R*2,2)+' mm':''):fmt(FS.info.area/100,2)+' cm²')+`<div class="pb"><div class="hls">${rund?'':handl('pull',ti('pull'),'Træk flade','Gør emnet længere eller kortere her')}${handl('sketch',ti('sketch'),'Tegn her',rund?'Tegn på et plan, der rører fladen':'Tegn en form på fladen')}${handl('hole',ti('hole'),'Bor hul','Hullet kommer, hvor du trykkede')}${rund&&!FS.fit?'':handl('text',ti('text'),rund?'Tekst rundt om':'Tekst','Indgraveret eller ophøjet')}</div>
 ${rund?(FS.circ?`<p class="fh">Træk i pilen for at ændre diameteren.</p>`:''):`<p class="fh">Træk i pilen for at flytte fladen.${hs.length?` ${pl(hs.length,'hul','huller')} i fladen følger med ${fl?`(${fl} lukkes)`:'åbent'} – klik inde i et hul for at lukke det.`:''}</p>`}</div><footer class="pf"><button class="btn" data-annuller>Fravælg</button></footer>`;
 for(const k of ['pull','sketch','hole','text'])PANEL.h[k]=()=>påFlade(k);PANEL.annuller=()=>{FS=null;drawFace();updateGizmo();renderPanel();updateStatus();};
}
function kantPanel(el){
 const n=CM.picks.length,ch=CM.kind==='chamfer',nF=CM.failed.length,har=CM.picks.some(k=>{const p0=P;P=JSON.parse(CM.base);const v=nuværendeKant(k);P=p0;return v>0;}),h=CM.L.reduce((m,L)=>Math.max(m,L.z1-L.z0),1),mx=Math.max(5,Math.min(50,Math.ceil(h/2)));
 el.innerHTML=pHoved(ti(ch?'chamfer':'fillet'),ch?'Affas kanter':'Afrund kanter',n?pl(n,'kant valgt','kanter valgt'):'Ingen valgt endnu')+`<div class="pb">${segFelt('_kind','','x'+CM.kind,[['xround','Rund'],['xchamfer','Skrå']])}${n?'':`<p class="fh stor">Klik på de kanter og hjørner, du vil ${ch?'affase':'afrunde'}. De bliver orange.</p>`}<button class="btn fuld" data-h="alle">${ui('cube')}Vælg hele emnet</button>${talFelt('_r',ch?'Størrelse':'Radius',CM.r,{big:1})}<input type="range" data-f="_r" min="0.5" max="${mx}" step="0.5" value="${CM.r}" aria-label="Størrelse">
 ${nF?`<div class="fejl"><div>${ui('warn')}<span><b>${pl(nF,'kant kan','kanter kan')} ikke få ${fmt(CM.r,2)} mm</b><small>${esc(CM.failed.slice(0,4).map(emName).join(', '))}${nF>4?' …':''}</small></span></div><p>Hvad skal vi gøre med ${nF===1?'den':'dem'}? Resten får ${fmt(CM.r,2)} mm.</p>${segFelt('_valg','',CM.valg,[['skarp','Hold skarp'],['max','Størst mulig']])}</div>`:''}
 ${n?`<div class="acts">${har?`<button class="btn" data-h="skarp">Gør skarp igen</button>`:''}<button class="btn" data-h="ryd">Fravælg alle</button></div>`:''}</div>`+pFod(n?'Færdig':'Luk',!!n);
 PANEL.h={alle:kantAlle,ryd:()=>{CM.picks=[];kantVis();},skarp:()=>{CM.r=0;kantVis();kantLuk(true);CM.r=3;}};PANEL.annuller=()=>kantLuk(false);PANEL.ok=()=>kantLuk(true);
 let t;PANEL.set=(k,v,slut)=>{if(k==='_kind'){CM.kind=v.slice(1);return kantVis();}if(k==='_valg'){CM.valg=v;return kantVis();}CM.r=Math.max(0.05,v);el.querySelectorAll('[data-f=_r]').forEach(i=>{if(i!==document.activeElement)i.value=i.type==='range'?CM.r:talTekst(CM.r);});clearTimeout(t);const nf=CM.failed.length;t=setTimeout(()=>{if(!CM.on)return;kantVis(slut);if(!slut&&CM.failed.length!==nf){const a=document.activeElement,tal=a&&a.dataset&&a.dataset.f==='_r'&&a.type!=='range',p=tal&&a.selectionStart;renderPanel();if(tal){const i=el.querySelector('input[data-tal][data-f=_r]');i.focus();try{i.setSelectionRange(p,p);}catch(x){}}}},slut?0:90);};
}
/* ---- mål ---- */
function målStart(){færdigAlt();FS=null;MS.on=true;MS.pts=[];drawFace();drawMeasure();updateGizmo();renderPanel();renderRibbon();updateStatus();}
function målLuk(){MS.on=false;MS.pts=[];disposeGroup(mG);$('mlabel').hidden=true;dirty();renderPanel();renderRibbon();updateStatus();updateGizmo();}
function målPanel(el){const [a,b]=MS.pts;el.innerHTML=pHoved(ti('measure'),'Mål afstand',!a?'Vælg det første punkt':!b?'Vælg det andet punkt':'Klik igen for en ny måling')+`<div class="pb">${b?`<div class="stormål">${fmt(a.distanceTo(b),2)}<i>mm</i></div><dl class="kv"><dt><i class="px"></i>Vandret X</dt><dd>${fmt(Math.abs(b.x-a.x),2)} mm</dd><dt><i class="py"></i>Dybde Y</dt><dd>${fmt(Math.abs(b.y-a.y),2)} mm</dd><dt><i class="pz"></i>Lodret Z</dt><dd>${fmt(Math.abs(b.z-a.z),2)} mm</dd></dl>`:'<p class="fh stor">Klik på to punkter på emnet. Hjørner fanges af sig selv – punktet bliver orange, når det rammer et hjørne.</p>'}</div>`+pFod('Færdig',false);PANEL.ok=målLuk;PANEL.annuller=målLuk;}
function målTekst(m){const e=$('mlabel');if(MS.pts.length===1&&m){e.hidden=false;e.textContent=fmt(MS.pts[0].distanceTo(m.p),2)+' mm';MS.lp=MS.pts[0].clone().add(m.p).multiplyScalar(.5);}else if(MS.pts.length!==2)e.hidden=true;placeLabels();}

/* ---- emnet: størrelse, vægt og udseende ---- */
const MAT=[['PLA',1.24],['PETG',1.27],['ABS',1.04],['Nylon',1.15],['Aluminium',2.7],['Stål',7.85],['Fyrretræ',0.52],['Eg',0.72]];
const FARVER=['#9fb3c6','#eceff2','#2f353c','#e8702a','#c8362f','#f0b429','#3f9b57','#2f6fd6','#7b55b8','#c9a77c'];
const passer=()=>{if(!R.info)return true;const b=R.info.bb,s=[0,1,2].map(i=>b.max[i]-b.min[i]),t=[SET.px,SET.py].sort((x,y)=>x-y),u=[s[0],s[1]].sort((x,y)=>x-y);return u[0]<=t[0]&&u[1]<=t[1]&&s[2]<=SET.pz;};
const vægt=()=>{const g=R.info.vol/1000*(MAT.find(m=>m[0]===SET.mat)||MAT[0])[1];return g>=1000?fmt(g/1000,2)+' kg':fmt(g,g<10?1:0)+' g';};
function infoPanel(el){
 el.dataset.tilstand='info';const i=R.info;
 el.innerHTML=pHoved(ui('cube'),'Emnet',i?'':'Intet emne endnu')+`<div class="pb">${i?`<div class="dim">${['Bredde','Dybde','Højde'].map((l,k)=>`<div><small><i class="p${'xyz'[k]}"></i>${l}</small><b id="dm${k}"></b></div>`).join('')}</div><dl class="kv"><dt>Rumfang</dt><dd id="dvol"></dd><dt><select id="dmat" aria-label="Materiale">${MAT.map(m=>`<option ${m[0]===SET.mat?'selected':''}>${m[0]}</option>`).join('')}</select></dt><dd id="dvægt"></dd></dl><button class="pas" data-cmd="print" id="dpas"></button>
 <div class="fg"><h4>Udseende</h4><div class="farver">${FARVER.map(c=>`<button data-farve="${c}" style="background:${c}" class="${(P.color||FARVE)===c?'on':''}" aria-label="Farve ${c}"></button>`).join('')}<label data-tip="Vælg en anden farve"><input type="color" id="dfarve" value="${esc(P.color||FARVE)}" aria-label="Egen farve"></label></div>${segFelt('_look','',P.look||'plast',[['plast','Plast'],['metal','Metal']])}</div>
 <div class="fg"><h4>Runde flader</h4>${segFelt('_kval','',P.quality||'normal',[['low','Grov'],['normal','Normal'],['high','Fin']])}</div>`:''}
 <ul class="tips"><li>${ti('pull')}<span><b>Klik på en flade</b> for at trække, tegne, bore eller skrive.</span></li><li>${ti('fillet')}<span><b>Klik på en kant</b> for at runde den.</span></li><li>${ti('sketch')}<span><b>Klik på en skitse</b> for at give den højde.</span></li></ul></div>`;
 PANEL.upd=()=>{const j=R.info;if(!j||!$('dm0')){if(!!j!==!!$('dm0'))renderPanel();return;}[0,1,2].forEach(k=>$('dm'+k).textContent=fmt(j.bb.max[k]-j.bb.min[k],1));$('dvol').textContent=fmt(j.vol/1000,2)+' cm³';$('dvægt').textContent=vægt();const p=passer();$('dpas').className='pas '+(p?'':'nej');$('dpas').innerHTML=`${ti('print')}<span>${p?'Kan være på printeren':'For stor til printeren'}<small>${SET.px} × ${SET.py} × ${SET.pz} mm</small></span>`;};PANEL.upd();
 PANEL.set=(k,v)=>{if(k==='_look'){P.look=v;setLook();commit();renderPanel();}if(k==='_kval'){P.quality=v;commit();rebuild();renderPanel();}};
 if(i){$('dmat').onchange=e=>{SET.mat=e.target.value;saveSet();PANEL.upd();};$('dfarve').oninput=e=>{P.color=e.target.value;setLook();};$('dfarve').onchange=()=>{commit();renderPanel();};
  el.querySelector('.farver').onclick=e=>{const b=e.target.closest('[data-farve]');if(b){P.color=b.dataset.farve;setLook();commit();renderPanel();}};}
}
/* ---- fælles styring af felter ---- */
function bindFelter(el,C){
el.addEventListener('input',e=>{const i=e.target.closest('[data-f]');if(!i||!C.set)return;if(i.dataset.tal!=null){const v=parseTal(i.value),tom=i.value.trim()===''&&i.placeholder==='auto';i.closest('.ni').classList.toggle('ugyldig',!isFinite(v)&&!tom);if(isFinite(v)||tom)C.set(i.dataset.f,tom?'':r2(v),false);}else if(i.type==='range')C.set(i.dataset.f,+i.value,false);else if(i.type==='text')C.set(i.dataset.f,i.value,false);});
el.addEventListener('change',e=>{const i=e.target.closest('[data-f]');if(!i||!C.set)return;if(i.tagName==='SELECT'){C.set(i.dataset.f,i.value,true);C.tegn&&C.tegn();}else if(i.type==='checkbox'){C.set(i.dataset.f,i.checked,true);C.tegn&&C.tegn();}else if(i.dataset.tal!=null){const v=parseTal(i.value),tom=i.value.trim()===''&&i.placeholder==='auto';i.closest('.ni').classList.remove('ugyldig');if(isFinite(v)||tom){C.set(i.dataset.f,tom?'':r2(v),true);i.value=tom?'':talTekst(r2(v));}else C.upd&&setTimeout(()=>C.upd&&C.upd());}else if(i.type==='text')C.set(i.dataset.f,i.value,true);else if(i.type==='range')C.set(i.dataset.f,+i.value,true);});
const skridt=(i,d,e)=>{const v=parseTal(i.value),s=e&&e.shiftKey?10:e&&e.altKey?0.1:1;let n=Math.round(((isFinite(v)?v:0)+d*s)*1000)/1000;if(!i.closest('.ni').querySelector('.pm'))n=Math.max(0,n);i.value=talTekst(n);C.set&&C.set(i.dataset.f,n,false);};
let stpT=null;const stpStop=()=>{if(!stpT)return;clearTimeout(stpT.t);const i=stpT.i;stpT=null;if(i.isConnected)C.set&&C.set(i.dataset.f,parseTal(i.value)||0,true);};
el.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-stp]');if(b){e.preventDefault();const i=b.closest('.ni').querySelector('input'),d=+b.dataset.stp;skridt(i,d,e);const gå=ms=>{stpT={i,t:setTimeout(()=>{if(i.isConnected){skridt(i,d,e);gå(70);}},ms)};};gå(420);return;}
 const l=e.target.closest('[data-skub]');if(l&&e.pointerType!=='touch'){const i=l.parentElement.querySelector('input'),v0=parseTal(i.value)||0,x0=e.clientX;let flyt=false;l.setPointerCapture(e.pointerId);const mv=q=>{const dx=q.clientX-x0;if(!flyt&&Math.abs(dx)<4)return;flyt=true;let n=Math.round((v0+Math.round(dx/4)*(q.shiftKey?0.1:0.5))*1000)/1000;if(!i.closest('.ni').querySelector('.pm'))n=Math.max(0,n);i.value=talTekst(n);C.set&&C.set(i.dataset.f,n,false);};const op=()=>{l.removeEventListener('pointermove',mv);l.removeEventListener('pointerup',op);if(flyt)C.set&&C.set(i.dataset.f,parseTal(i.value)||0,true);else{i.focus();i.select();}};l.addEventListener('pointermove',mv);l.addEventListener('pointerup',op);}});
addEventListener('pointerup',stpStop);addEventListener('pointercancel',stpStop);
el.addEventListener('focusin',e=>{if(e.target.dataset&&e.target.dataset.tal!=null)e.target.select();});
el.addEventListener('keydown',e=>{const i=e.target;if(i.dataset&&i.dataset.tal!=null&&(e.key==='ArrowUp'||e.key==='ArrowDown')){e.preventDefault();skridt(i,e.key==='ArrowUp'?1:-1,e);}
 if(e.key==='Enter'&&(i.tagName==='INPUT')){e.preventDefault();const navn=i.id==='trinnavn';i.blur();if(!navn&&C.ok)C.ok();}else if(e.key==='Escape'&&!MODAL){e.preventDefault();e.stopPropagation();i.blur();C.annuller&&C.annuller();}});
el.addEventListener('click',e=>{
 const s=e.target.closest('.sg [data-f]');if(s){C.set&&C.set(s.dataset.f,s.dataset.v,true);if(s.isConnected&&C.tegn)C.tegn();return;}
 const pm=e.target.closest('[data-pm]');if(pm){const i=pm.parentElement.querySelector('input'),v=parseTal(i.value);if(isFinite(v)){i.value=talTekst(-v);C.set&&C.set(i.dataset.f,-v,true);}return;}
 const h=e.target.closest('[data-h]');if(h){C.h&&C.h[h.dataset.h]&&C.h[h.dataset.h]();return;}
 if(e.target.closest('[data-ok]')){C.ok&&C.ok();return;}if(e.target.closest('[data-annuller]')){C.annuller&&C.annuller();return;}
 if(e.target.closest('[data-min]')||(smal()&&e.target.closest('.ph')&&!e.target.closest('input,button'))){el.classList.toggle('min');frit();}});
}
bindFelter($('panel'),PANEL);

/* ---------- genveje ved det valgte og hjælpelinjen ---------- */
function renderCtx(){
 const c=$('ctx'),f=sel&&feat(sel);let k=null;if(!PICK.on&&!CM.on&&!MS.on&&!SK.open){if(FS)k=FS.curved?['sketch','hole',...(FS.fit?['text']:[])]:['pull','sketch','hole','text'];else if(f&&f.type==='sketch'&&R.skPolys[f.id])k=['extrude','revolve','rediger'];}
 c.hidden=!k||!smal();if(c.hidden)return;c.innerHTML=k.map(x=>x==='rediger'?`<button data-rediger data-tip="Ret mål og former i tegningen">${ui('pencil')}<span>Rediger</span></button>`:`<button data-cmd="${x}">${ti(x)}<span>${x==='sketch'?'Tegn her':x==='hole'?'Bor hul':x==='pull'?'Træk':CMD[x].l}</span></button>`).join('')+`<button class="fv" data-fravælg aria-label="Fravælg">${ui('close')}</button>`;
}
$('ctx').addEventListener('click',e=>{if(e.target.closest('[data-fravælg]')){FS=null;sel=null;rebuild();renderPanel();updateStatus();return;}if(e.target.closest('[data-rediger]'))openSketch(feat(sel));});
function updateStatus(){
 const f=sel&&feat(sel),t=TOUCH?'Tryk':'Klik';let s='';
 if(PICK.on)s=PICK.cmd==='sketch'?`${t} på et plan eller en flade, hvor du vil tegne`:`${t} på en flade på emnet`;else if(CM.on)s=CM.picks.length?`${t} på flere kanter, eller skriv målet`:`${t} på en kant eller et hjørne`;
 else if(MS.on)s=MS.pts.length===1?`${t} på det andet punkt`:`${t} på det første punkt`;
 else if(f)s=posInfo(f)&&posInfo(f).bb?`${t} et andet sted på fladen for at flytte ${f.type==='text'?'teksten':'hullet'}`:GZ.h.length?'Træk i pilen, eller skriv målet':'';
 else if(FS)s=GZ.h.length?'Træk i pilen, eller vælg hvad du vil gøre':'Vælg hvad du vil gøre på fladen';else if(P&&P.rollback!=null)s='Du er spolet tilbage. Nye trin bliver sat ind her.';
 else if(R.info)s=TOUCH?'Tryk på en flade eller kant. Én finger drejer, to fingre flytter og zoomer.':'Klik på en flade eller kant. Venstre drejer · højre flytter · hjul zoomer';else if((R.skl||[]).length)s=`${t} på skitsen for at give den højde`;
 $('hint').textContent=s;$('hint').hidden=!s;
}
function placeLabels(){
 const sæt=(e,p,dx,dy)=>{const s=skærm(p);if(s[2]>1){e.style.visibility='hidden';return;}e.style.visibility='';const w=e.offsetWidth,h=e.offsetHeight;e.style.transform=`translate(${Math.round(Math.max(6,Math.min(vw-2*OFF.mx-w-6,s[0]+dx-w/2)))}px,${Math.round(Math.max(6,Math.min(vh-2*OFF.my-h-6,s[1]+dy)))}px)`;};
 const g=$('gval'),h=GZ.h.find(x=>x.felt),dg=GZ.drag;
 if(h&&!g.hidden){const D=v3.norm(h.D).map(x=>x*(h.s||1)),tip=plus(h.O,D,mmPrPx(V(h.O))*58),a=skærm(h.O),b=skærm(tip);sæt(g,tip,(b[0]>=a[0]-4?1:-1)*(g.offsetWidth/2+10),-g.offsetHeight/2-(Math.abs(b[0]-a[0])<12?6:0));}
 const l=$('glabel');if(dg&&dg.txt&&!h){const x=GZ.h.find(q=>q.id===dg.id);if(x){l.hidden=false;l.textContent=dg.txt;sæt(l,plus(x.O,v3.norm(x.D),mmPrPx(V(x.O))*62),0,-14);}}else l.hidden=true;
 const m=$('mlabel');if(MS.on&&!m.hidden||MS.on&&MS.pts.length===2){if(MS.pts.length===2){m.hidden=false;m.textContent=fmt(MS.pts[0].distanceTo(MS.pts[1]),2)+' mm';MS.lp=MS.pts[0].clone().add(MS.pts[1]).multiplyScalar(.5);}if(MS.lp)sæt(m,MS.lp,0,-34);}
}
const outerFrom=pls=>pls.reduce((b,p)=>area2(p)>(b?area2(b):0)?p:b,null)||pls[0];

for(const i of ['panel','gval'])$(i).addEventListener('change',()=>setTimeout(måskeTilpas,80));
