/* ---------- start ---------- */
async function start(){
 if(/[?&]debug\b/.test(location.search))window.__fv={get P(){return P},set P(v){P=v;last=JSON.stringify(P);},get R(){return R},get FS(){return FS},get sel(){return sel},CM,SK,GZ,MS,PICK,SET,VIEWS,run,view,rebuild:()=>{rebuild();renderPanel();renderRibbon();},billede,grupper,make3MF,get lastMesh(){return lastMesh},cadOpgave,SKAB,get edgePts(){return edgePts||[]},kanter:()=>edgePts?edgePts.length/6:0,toPX,proj:(x,y,z)=>{const s=skærm([x,y,z]),r=cv.getBoundingClientRect();return [r.left+s[0],r.top+s[1]];}};
 bygRibbon();try{await document.fonts.load('600 44px Geist');}catch(e){}
 gitter.visible=SET.gitter;setTema();await handleLoginReturn();
 P=loadLocal();if(P&&(!P.id||!Array.isArray(P.features)))P=P.features?Object.assign(P,{id:newPid()}):null;
 last=P?JSON.stringify(P):'';if(P)syncName();undoUI();
 try{const r=await fetch('lib/manifold.wasm');if(!r.ok)throw new Error('manifold.wasm mangler ('+r.status+')');W=await Module({wasmBinary:new Uint8Array(await r.arrayBuffer())});W.setup();}
 catch(e){$('load').innerHTML=`<p><b>3D-motoren kunne ikke starte</b><br>${esc(e.message||e)}</p><button class="btn pri" onclick="location.reload()">Prøv igen</button>`;return;}
 $('load').remove();$('app').classList.remove('henter');
 const vis=()=>{syncName();rebuild();renderPanel();renderRibbon();updateStatus();view(VIEWS.iso,0);};
 if(!HA){if(!P)P=demo();last=JSON.stringify(P);setSync('off');vis();return;}
 if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 // Vis det sidst åbne projekt med det samme, og hent så serverens udgave.
 const delt=hashProject();if(P)vis();
 try{
  if(delt){lsSet('fv_pending',null);if(!P||delt!==P.id){if(P&&isDirty())await push();if(await openProject(delt))return;}}
  if(P&&isDirty()){await push();return;}
  if(P){const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(P.id));if(r.ok){const d=await r.json();if(d.opdateret!==getBasis(P.id)&&!sel&&!SK.open)setProject(d,d.opdateret,false);SY.last=Date.now();setSync('ok');return;}if(r.status!==404)throw new TypeError('server');}
  const lr=await api('/api/formvaerk/projekter');if(!lr.ok)throw new TypeError('server');const list=(await lr.json()).projekter||[];
  if(list.length){await openProject(list[0].id,true);return;}
  if(P&&P.features.length){setDirty(true);await push();return;}setProject(emptyProject(),null,true);
 }catch(e){
  if(!P){P=emptyProject();last=JSON.stringify(P);vis();}setSync(e.login?'login':'offline');if(e.login)toast('Log ind for at gemme dine projekter i Home Assistant',['Log ind',startLogin]);
 }
}
new ResizeObserver(resize).observe(vp);{const o=new ResizeObserver(frit);o.observe($('panel'));o.observe($('side'));}
(function loop(t){requestAnimationFrame(loop);if(ANI)stepAni(t);stepOff();controls.update();if(needs)draw();})(0);
start();
