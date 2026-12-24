/* ---------- Home Assistant: login (samme login som de andre apps) ---------- */
const HA=location.pathname.startsWith('/formvaerk-app/');
let inFrame=false;try{inFrame=window.self!==window.top}catch(e){inFrame=true}
const APP_BASE=location.origin+'/formvaerk-app/';
const CLIENT_ID=APP_BASE,REDIRECT_URI=APP_BASE+'index.html';
const authGet=()=>lsGet('fv_auth',null),authSet=a=>lsSet('fv_auth',a);
function fetchT(url,opts,ms){const ac=new AbortController();const t=setTimeout(()=>ac.abort(),ms||20000);return fetch(url,Object.assign({},opts||{},{signal:ac.signal})).finally(()=>clearTimeout(t));}
async function tokenRequest(params){
 const r=await fetchT('/auth/token',{method:'POST',body:new URLSearchParams(params)});
 if(!r.ok){const e=new Error('auth '+r.status);e.status=r.status;throw e;}
 const j=await r.json();
 return {access_token:j.access_token,refresh_token:j.refresh_token||params.refresh_token,expires:Date.now()+(j.expires_in||1800)*1000,clientId:params.client_id};
}
async function parentToken(){
 try{if(!inFrame)return null;const ha=window.parent.document.querySelector('home-assistant');const a=ha&&ha.hass&&ha.hass.auth;if(!a)return null;
  if(a.expired)await Promise.race([a.refreshAccessToken(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),15000))]);return a.accessToken||null;}catch(e){return null;}
}
async function getToken(force){
 const pt=await parentToken();if(pt)return pt;
 let a=authGet();
 if(!a){const h=lsGet('hassTokens',null);if(h&&h.refresh_token&&h.clientId)a={access_token:h.access_token,refresh_token:h.refresh_token,expires:h.expires||0,clientId:h.clientId,borrowed:true};}
 if(!a)return null;
 if(!force&&a.access_token&&a.expires>Date.now()+30000)return a.access_token;
 try{const n=await tokenRequest({grant_type:'refresh_token',refresh_token:a.refresh_token,client_id:a.clientId});if(!a.borrowed)authSet(n);return n.access_token;}
 catch(e){if(e.status===400||e.status===403){if(!a.borrowed)authSet(null);return null;}throw e;}
}
function startLogin(){
 const st=uid();lsSet('fv_state',st);
 location.href='/auth/authorize?response_type=code&client_id='+encodeURIComponent(CLIENT_ID)+'&redirect_uri='+encodeURIComponent(REDIRECT_URI)+'&state='+encodeURIComponent(st);
}
async function handleLoginReturn(){
 if(!HA)return;
 const q=new URLSearchParams(location.search);const code=q.get('code');if(!code)return;
 history.replaceState(null,'',location.pathname+location.hash);
 const expected=lsGet('fv_state',null);lsSet('fv_state',null);
 if(expected&&q.get('state')!==expected){toast('Login mislykkedes – prøv igen');return;}
 try{authSet(await tokenRequest({grant_type:'authorization_code',code,client_id:CLIENT_ID}));toast('Logget ind');}catch(e){toast('Login mislykkedes – prøv igen');}
}
async function api(path,opts={},retried){
 const t=await getToken(retried);
 if(!t){const e=new Error('login');e.login=true;throw e;}
 const r=await fetchT(path,Object.assign({},opts,{headers:Object.assign({},opts.headers||{},{Authorization:'Bearer '+t})}));
 if(r.status===401&&!retried)return api(path,opts,true);
 if(r.status===401){authSet(null);const e=new Error('login');e.login=true;throw e;}
 return r;
}

/* ---------- synkronisering af projektet ---------- */
const SY={status:HA?'idle':'off',last:0,busy:false,timer:null,again:false};
const basisAll=()=>lsGet('fv_basis',{});
const getBasis=id=>basisAll()[id]??null;
const setBasis=(id,v)=>{const b=basisAll();if(v==null)delete b[id];else b[id]=v;lsSet('fv_basis',b);};
const isDirty=()=>lsGet('fv_dirty',null)===P?.id;
const setDirty=v=>lsSet('fv_dirty',v?P.id:null);
function syncUI(){
 const e=$('sync'),k=SY.last?new Date(SY.last).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'}):'';
 const [c,txt]={off:['','Gemt i browseren'],idle:['busy','Forbinder …'],busy:['busy','Gemmer …'],ok:[isDirty()?'busy':'ok',isDirty()?'Gemmer …':'Gemt '+k],login:['login','Log ind for at gemme'],offline:['offline','Offline – gemt her'],error:['error',SY.msg||'Kunne ikke gemme']}[SY.status]||['',''];
 e.className='sync '+c;e.querySelector('span').textContent=txt;
}
function setSync(st,msg){SY.status=st;SY.msg=msg||'';syncUI();}
function markDirty(){if(!HA||!P)return;setDirty(true);syncUI();clearTimeout(SY.timer);SY.timer=setTimeout(push,1500);}
function makeThumb(){try{return R.info&&!SK.open?billede(320,200,{type:'image/jpeg',q:0.78}):'';}catch(e){return '';}}
async function push(force){
 if(!HA||!P)return;
 if(SY.busy){SY.again=true;return;}
 if(!isDirty()&&!force)return;
 clearTimeout(SY.timer);SY.busy=true;setSync('busy');
 const id=P.id,snap=JSON.parse(JSON.stringify(P));delete snap.thumb;snap.thumb=makeThumb();
 try{
  const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(id),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({projekt:snap,basis:force==='overwrite'?null:getBasis(id)})});
  if(r.status===409){
   SY.busy=false;
   const v=await choose('Projektet er ændret på en anden enhed','Der er en nyere udgave i Home Assistant, end den du har åben. Hvilken vil du beholde?',['Behold min udgave','Hent den anden udgave']);
   if(v===-1){setSync('error','To udgaver – vælg hvilken');return;}
   if(v===0)return push('overwrite');
   setDirty(false);return openProject(id,true);
  }
  if(!r.ok)throw new Error('Serveren svarede '+r.status);
  const j=await r.json();setBasis(id,j.opdateret);
  if(P.id===id&&JSON.stringify(P)===last&&!SY.again)setDirty(false);
  SY.last=Date.now();setSync('ok');
 }catch(e){
  if(e.login)setSync('login');else if(e.name==='AbortError'||e instanceof TypeError){setSync('offline');SY.timer=setTimeout(push,15000);}else{setSync('error',e.message);SY.timer=setTimeout(push,30000);}
 }finally{SY.busy=false;if(SY.again){SY.again=false;setTimeout(push,200);}}
}
async function flush(){if(HA&&isDirty()){clearTimeout(SY.timer);await push();}}
function setProject(p,basis,isNew){
 delete p.thumb;CM.on=false;disposeGroup(emG);MS.on=false;MS.pts=[];disposeGroup(mG);PICK.on=false;planG.visible=SET_VIS.planer;FS=null;sel=null;ED.id=null;P=p;last=JSON.stringify(P);undoS=[];redoS=[];
 if(basis!=null)setBasis(P.id,basis);
 saveLocal();lsSet('fv_lastId',P.id);syncName();
 rebuild();renderPanel();renderRibbon();undoUI();view(VIEWS.iso,0);
 if(isNew){setDirty(true);push();}else{setDirty(false);syncUI();}
}
async function openProject(id,silent){
 try{
  const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(id));
  if(r.status===404){toast('Projektet findes ikke længere');return false;}
  if(!r.ok)throw new Error('Serveren svarede '+r.status);
  const d=await r.json();setProject(d,d.opdateret,false);SY.last=Date.now();setSync('ok');
  if(!silent)toast('Åbnet: '+(d.name||'projekt'));return true;
 }catch(e){if(e.login)setSync('login');else setSync('offline');toast('Kunne ikke hente projektet');return false;}
}
// Hent ændringer fra andre enheder, når appen kommer frem igen.
async function checkRemote(){
 if(!HA||!P||isDirty()||SY.busy||SK.open||CM.on||MODAL)return;
 try{const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(P.id));if(!r.ok)return;const d=await r.json();
  if(d.opdateret>(getBasis(P.id)||0)&&!isDirty()){const p0=camera.position.clone(),t0=controls.target.clone();setProject(d,d.opdateret,false);camera.position.copy(p0);controls.target.copy(t0);controls.update();toast('Hentet ændringer fra '+(d.opdateretAf||'en anden enhed'));}
  SY.last=Date.now();if(SY.status!=='ok')setSync('ok');
 }catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkRemote();else flush();});
addEventListener('pagehide',()=>{flush();});
$('sync').onclick=()=>{if(SY.status==='login')startLogin();else if(SY.status==='off')toast('Projekter gemmes i Home Assistant, når Formværk åbnes derfra');else if(isDirty())push();else openProjects();};

/* ---------- del og enheder ---------- */
let eksternAdr=null,eksternHentet=false;
const erLokal=h=>/(\.local|\.lan|\.home|\.internal)$|^localhost$|^(10|127)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.|^\[?f[cd]/i.test(h);
async function hentEksternAdr(){
 if(eksternHentet||!HA)return;eksternHentet=true;
 try{const r=await api('/api/formvaerk/link');if(r.ok){const j=await r.json();if(j.url)eksternAdr=String(j.url).replace(/\/+$/,'');}}catch(e){eksternHentet=false;}
}
const baseAdr=()=>!erLokal(location.hostname)?location.origin:(eksternAdr||location.origin);
const appLink=()=>baseAdr()+'/formvaerk-start';
const projLink=()=>appLink()+'?p='+encodeURIComponent(P.id);
async function kopier(t){try{await navigator.clipboard.writeText(t);return true;}catch(e){}
 try{const ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return ok;}catch(e){return false;}}
async function delLink(titel,tekst,url){
 if(navigator.share&&window.isSecureContext){try{await navigator.share({title:titel,text:tekst,url});return;}catch(e){if(e&&e.name==='AbortError')return;}}
 toast(await kopier(url)?'Linket er kopieret':'Markér linket, og kopiér det');
}
async function openShare(){
 færdigAlt();const b=modal('Del og enheder',`<div class="dl"><section><h3>Åbn Formværk på dine enheder</h3><div class="qrr"><div id="qr" class="qr" aria-label="QR-kode med linket"></div><div><p>Scan koden med kameraet, eller send linket.</p><div class="lnk" id="applink"></div><div class="acts"><button class="btn pri" id="shapp">${ui('share')}Del link</button><button class="btn" id="cpapp">${ui('copy')}Kopiér</button></div></div></div><div id="lokal" class="fejl grå" hidden>${ui('info')}<span>Linket virker kun hjemme på jeres eget net. Sæt en ekstern adresse i Home Assistant under Indstillinger → System → Netværk, så virker det også ude.</span></div>
 <ul class="tips"><li>${ui('phone')}<span><b>iPhone:</b> åbn i Safari, tryk Del, og vælg Føj til hjemmeskærm.</span></li><li>${ui('tablet')}<span><b>Android:</b> åbn i browseren, tryk ⋮, og vælg Føj til startskærm.</span></li><li>${ui('pc')}<span><b>Windows:</b> åbn i Edge eller Chrome, og tryk på installér-ikonet i adresselinjen.</span></li><li>${ui('house')}<span><b>Home Assistant:</b> Formværk ligger i sidemenuen.</span></li></ul></section>
 <section><h3>Del projektet “${esc(P.name)}”</h3><p>Alle med en bruger i jeres Home Assistant kan åbne linket og rette i projektet.</p><div class="lnk" id="projlink"></div><div class="acts"><button class="btn pri" id="shproj">${ui('share')}Del projekt-link</button><button class="btn" id="cpproj">${ui('copy')}Kopiér</button></div>
 <h3>Send en fil</h3><p>Til én uden adgang til jeres Home Assistant, eller til printeren.</p><div class="acts"><button class="btn" id="shstl">${ui('cube')}Fil til 3D-print</button><button class="btn" id="shjson">${ui('export')}Projektfil</button></div></section></div>`,{bred:880});
 const tegn=()=>{if(!$('applink'))return;const a=appLink();$('applink').textContent=a;$('projlink').textContent=HA?projLink():'Virker, når Formværk kører i Home Assistant';let lok=false;try{lok=erLokal(new URL(a).hostname)}catch(e){}$('lokal').hidden=!(HA&&lok);try{const q=qrcode(0,'M');q.addData(a);q.make();$('qr').innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true});}catch(e){$('qr').textContent='';}['shproj','cpproj'].forEach(i=>$(i).disabled=!HA);};tegn();
 const k=async t=>toast(await kopier(t)?'Linket er kopieret':'Markér linket, og kopiér det');
 $('shapp').onclick=()=>delLink('Formværk CAD','Formværk CAD – 3D-tegneprogram i Home Assistant',appLink());$('cpapp').onclick=()=>k(appLink());$('shproj').onclick=()=>delLink(P.name||'Formværk-projekt','Se “'+(P.name||'projektet')+'” i Formværk CAD',projLink());$('cpproj').onclick=()=>k(projLink());$('shstl').onclick=()=>printDialog();$('shjson').onclick=()=>run('save');
 await flush();await hentEksternAdr();tegn();
}
function hashProject(){const m=/^#p-([A-Za-z0-9_-]{3,64})$/.exec(location.hash);if(m){history.replaceState(null,'',location.pathname+location.search);lsSet('fv_pending',m[1]);return m[1];}return lsGet('fv_pending',null);}
addEventListener('hashchange',async()=>{const id=hashProject();if(!id||!W)return;lsSet('fv_pending',null);if(id!==P?.id){await flush();openProject(id);}});

/* ---------- projektoversigt ---------- */
let PJ=[];
async function openProjects(){
 færdigAlt();const b=modal('Projekter',`<div class="pjt"><button class="btn pri" id="pjnew">${ui('new')}Nyt projekt</button><button class="btn" id="pjimp">${ui('import')}Importér fil</button><input type="search" id="pjq" placeholder="Søg i projekter" aria-label="Søg i projekter" hidden></div><div id="pjl" class="pjl"></div>`,{bred:1040});
 $('pjnew').onclick=()=>{modalLuk();run('new');};$('pjimp').onclick=()=>$('fopen').click();$('pjq').oninput=()=>renderProjects();
 if(!HA){$('pjl').innerHTML='<p class="tomt">Projekter gemmes i Home Assistant, når Formværk åbnes derfra i sidemenuen. Her i browseren gemmes kun det projekt, du har åbent.</p>';return;}
 $('pjl').innerHTML='<p class="tomt">Henter projekter …</p>';b.addEventListener('click',pjKlik);await flush();
 try{const r=await api('/api/formvaerk/projekter');if(!r.ok)throw new Error(r.status);PJ=(await r.json()).projekter||[];renderProjects();}
 catch(e){if(!$('pjl'))return;$('pjl').innerHTML=e.login?'<p class="tomt">Du er ikke logget ind. <button class="btn pri" id="pjlogin">Log ind</button></p>':'<p class="tomt">Projekterne kunne ikke hentes. Tjek forbindelsen til Home Assistant, og prøv igen.</p>';if($('pjlogin'))$('pjlogin').onclick=startLogin;}
}
const nårTekst=t=>{if(!t)return '';const d=new Date(t),nu=new Date(),k=d.toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'});if(d.toDateString()===nu.toDateString())return 'i dag '+k;const g=new Date(nu);g.setDate(g.getDate()-1);if(d.toDateString()===g.toDateString())return 'i går '+k;return d.toLocaleDateString('da-DK',{day:'numeric',month:'short',...(d.getFullYear()!==nu.getFullYear()?{year:'numeric'}:{})});};
function renderProjects(){
 if(!$('pjl'))return;$('pjq').hidden=PJ.length<7;const q=norm($('pjq').value||''),l=PJ.filter(p=>norm(p.name||'').includes(q));
 $('pjl').innerHTML=l.map(p=>`<div class="pjc ${p.id===P.id?'cur':''}" data-pid="${esc(p.id)}"><button class="th" data-po aria-label="Åbn ${esc(p.name)}">${p.thumb&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.thumb)?`<img alt="" src="${p.thumb}">`:ti('box')}</button><div class="bd"><b>${esc(p.name)}</b><small>${p.id===P.id?'Åben nu · ':''}${esc(nårTekst(p.opdateret))}${p.opdateretAf?' · '+esc(p.opdateretAf):''}</small></div><button class="ib" data-pm2 aria-label="Flere valg">${ui('more')}</button></div>`).join('')||`<p class="tomt">${PJ.length?'Ingen projekter passer på søgningen.':'Ingen projekter endnu. Tryk Nyt projekt for at komme i gang.'}</p>`;
}
async function pjKlik(e){
 const c=e.target.closest('[data-pid]');if(!c)return;const id=c.dataset.pid,p=PJ.find(x=>x.id===id);if(!p)return;
 const åbn=async()=>{if(id===P.id)return modalLuk();await flush();if(await openProject(id))modalLuk();};
 if(e.target.closest('[data-pm2]')){menu(e.target.closest('[data-pm2]'),[['folder','Åbn',åbn],['copy','Lav en kopi',()=>pjKopi(id)],['trash','Slet',()=>pjSlet(id,p),'',true]]);return;}åbn();
}
async function pjKopi(id){try{await flush();const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(id));if(!r.ok)throw 0;const d=await r.json();for(const k of ['ejer','ejerNavn','opdateret','opdateretAf'])delete d[k];d.id=newPid();d.name=(d.name||'Projekt')+' (kopi)';const w=await api('/api/formvaerk/projekt/'+d.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({projekt:d,basis:null})});if(!w.ok)throw 0;toast('Kopieret');openProjects();}catch(err){toast('Projektet kunne ikke kopieres');}}
async function pjSlet(id,p){
 if(!await ask(`Slet ${p.name||'projektet'}?`,'Det forsvinder fra Home Assistant for alle og kan ikke hentes tilbage.','Slet projektet',true))return openProjects();
 try{const r=await api('/api/formvaerk/projekt/'+encodeURIComponent(id),{method:'DELETE'});if(!r.ok){let m='Projektet kunne ikke slettes';try{m=(await r.json()).message||m}catch(x){}toast(m);return openProjects();}
  setBasis(id,null);toast('Projektet er slettet');if(id===P.id){setDirty(false);PJ=PJ.filter(x=>x.id!==id);if(PJ.length)await openProject(PJ[0].id,true);else setProject(emptyProject(),null,true);}openProjects();}catch(err){toast('Projektet kunne ikke slettes');}
}
