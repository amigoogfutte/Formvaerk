/* ---------- småting ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>(Math.round(n*10**d)/10**d).toLocaleString('da-DK',{maximumFractionDigits:d});
const uid=()=>Math.random().toString(36).slice(2,9);
const N=v=>{v=+v;return isFinite(v)?v:0};
const r2=v=>Math.round(v*1000)/1000;
const pl=(n,en,flere)=>`${n} ${n===1?en:flere}`;
const TOUCH=matchMedia('(pointer:coarse)').matches;
const smal=()=>matchMedia('(max-width:820px),(max-height:480px)').matches;
const rolig=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// Tal i felter: komma eller punktum, og små regnestykker som 20+5 eller 100/3.
function parseTal(s){
 s=String(s).replace(/,/g,'.').replace(/×/g,'*').replace(/:/g,'/').replace(/\s|mm|°/g,'');if(s==='')return NaN;
 let i=0;const led=()=>{let v=fak();while(s[i]==='+'||s[i]==='-'){const o=s[i++],b=fak();v=o==='+'?v+b:v-b;}return v;};
 const fak=()=>{let v=tal();while(s[i]==='*'||s[i]==='/'){const o=s[i++],b=tal();v=o==='*'?v*b:v/b;}return v;};
 const tal=()=>{if(s[i]==='-'){i++;return -tal();}if(s[i]==='+'){i++;return tal();}if(s[i]==='('){i++;const v=led();if(s[i]!==')')return NaN;i++;return v;}
  const m=/^\d*\.?\d+|^\d+\.?/.exec(s.slice(i));if(!m)return NaN;i+=m[0].length;return +m[0];};
 const v=led();return i===s.length&&isFinite(v)?v:NaN;
}
const talTekst=v=>v===''||v==null?'':String(Math.round(N(v)*1e4)/1e4).replace('.',',');
const lsGet=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const SET=Object.assign({tema:'auto',px:260,py:260,pz:260,gitter:true,skygge:true,mat:'PLA'},lsGet('fv_set',{}));
const saveSet=()=>lsSet('fv_set',SET);

/* ---------- værktøjer: navn, forklaring og søgeord ---------- */
const CMD={
 sketch:{l:'Skitse',k:'S',d:'Tegn en flad form med mål – på et plan eller direkte på emnet.',s:'tegn tegning form streg linje cirkel firkant'},
 extrude:{l:'Ekstrudér',k:'E',d:'Giv en tegning højde, så den bliver til en klods – eller skær den ud af emnet.',s:'højde tykkelse træk op klods udsparing lomme udskæring'},
 revolve:{l:'Drej',d:'Drej en tegning rundt om en akse, så den bliver rund – som på en drejebænk.',s:'rotere rund drejebænk skål akse'},
 loft:{l:'Forbind',d:'Lav en glidende overgang mellem to tegninger, fx fra rund til firkantet.',s:'loft overgang sweep bue rør tragt'},
 box:{l:'Kasse',d:'En firkantet klods med bredde, dybde og højde.',s:'klods firkant terning boks'},
 cyl:{l:'Cylinder',d:'En rund stang eller skive. Med to diametre bliver det en kegle.',s:'rør stang skive kegle rund'},
 sphere:{l:'Kugle',d:'En kugle – også god til at skære en skål ud.',s:'bold rund skål'},
 hole:{l:'Hul',k:'H',d:'Klik på en flade og bor et hul – frit mål eller klar til en M-skrue eller træskrue.',s:'bor bore skrue undersænket forsænket gevind bolt'},
 pull:{l:'Træk flade',k:'Q',d:'Flyt en flade ud eller ind. Huller i fladen følger med.',s:'forlæng press pull tykkere kortere længere'},
 fillet:{l:'Afrund',k:'K',d:'Gør kanter og hjørner runde. Vælg én, flere eller hele emnet.',s:'rund radius kant hjørne runding fillet'},
 chamfer:{l:'Affas',d:'Skær kanter og hjørner skråt af.',s:'fas skrå kant affasning chamfer'},
 text:{l:'Tekst',k:'T',d:'Skriv på en flade eller rundt om en cylinder – indgraveret eller ophøjet.',s:'skrift bogstaver gravér gravering navn skilt'},
 pattern:{l:'Rækker',d:'Gentag et hul eller en form i lige rækker.',s:'mønster gentag kopier gitter kopi'},
 cpattern:{l:'I ring',d:'Gentag et hul eller en form rundt i en cirkel.',s:'mønster cirkulært gentag kopier rundt'},
 mirror:{l:'Spejl',d:'Spejl hele emnet, så de to halvdele bliver ens.',s:'symmetri spejling kopi'},
 measure:{l:'Mål',k:'M',d:'Mål afstanden mellem to punkter. Fanger selv hjørnerne.',s:'afstand tommestok målebånd længde'},
 section:{l:'Snit',d:'Skær emnet over på skærmen, så du kan se indeni.',s:'gennemskåret indeni tværsnit'},
 print:{l:'3D-print',k:'P',d:'Tjek mål og vægt, og gem filen til din 3D-printer.',s:'stl 3mf eksport printer creality gem fil'},
 projects:{l:'Projekter',d:'Se og åbn dine projekter i Home Assistant.',s:'åbn hent gemte filer',u:'folder'},
 new:{l:'Nyt projekt',d:'Start forfra, evt. fra en skabelon.',s:'ny tom skabelon',u:'new'},
 open:{l:'Åbn fil',k:'Ctrl+O',d:'Åbn en STEP-fil eller et projekt, som er gemt fra Formværk.',s:'hent indlæs importér json step stp cad',u:'import'},
 save:{l:'Gem',k:'Ctrl+S',d:'Gem emnet som CAD-fil. Næste gang gemmes i samme fil.',s:'step cad fil disk',u:'save'},
 saveas:{l:'Gem som',k:'Ctrl+Skift+S',d:'Vælg navn, sted og filtype: STEP, DXF, STL, OBJ og flere.',s:'eksportér eksport backup step stp dxf svg stl obj brep glb dae 3mf json fusion autocad solidworks inventor freecad sketchup laser',u:'save'},
 share:{l:'Del og enheder',d:'Link og QR-kode til telefon, tablet og PC.',s:'qr link telefon',u:'share'},
 undo:{l:'Fortryd',k:'Ctrl+Z',d:'Gå ét skridt tilbage.',s:'tilbage',u:'undo'},
 redo:{l:'Gentag',k:'Ctrl+Y',d:'Lav det igen, du lige har fortrudt.',s:'frem',u:'redo'},
 fit:{l:'Vis hele emnet',k:'F',d:'Zoom, så hele emnet kan ses.',s:'zoom tilpas centrér',u:'fit'},
 settings:{l:'Indstillinger',d:'Lyst eller mørkt udseende, printerens størrelse og visning.',s:'tema mørk lys printer gitter skygge',u:'gear'},
 help:{l:'Hjælp',k:'?',d:'Mus, fingre, genveje og korte opskrifter.',s:'genveje hvordan vejledning',u:'help'}
};
const cmdIc=k=>IT[k]?ti(k):ui(CMD[k].u||'cube');
const GRP=[['Tegn',['sketch']],['Giv form',['extrude','revolve','loft','box','cyl','sphere']],['Bearbejd',['hole','pull','fillet','chamfer','text']],['Gentag',['pattern','cpattern','mirror']],['Kontrollér',['measure','section']]];

/* ---------- datamodel ----------
   Feltbeskrivelse: k=nøgle, l=navn, t=type (len, deg, int, seg, sel, chk, txt, sk, ft, fr), sg=må være negativ,
   v=vises kun når …, adv=ligger under "Flere valg", h=hjælpetekst */
const OPS=[['join','Læg til'],['cut','Skær væk'],['intersect','Fælles']];
const PLANES=[['XY','Oppefra'],['XZ','Forfra'],['YZ','Fra højre']];
const PLN={XY:'Oppefra (XY)',XZ:'Forfra (XZ)',YZ:'Fra højre (YZ)',F:'På en flade'};
const AX=[['x','X'],['y','Y'],['z','Z']];
const F_OP={k:'op',l:'Hvad skal den?',t:'seg',o:OPS};
const F_POS=[{k:'x',l:'X',t:'len',sg:1,grp:'Placering'},{k:'y',l:'Y',t:'len',sg:1,grp:'Placering'},{k:'z',l:'Z',t:'len',sg:1,grp:'Placering'}];
const erLige=f=>Math.abs(N(f.d)-N(f.d2===''||f.d2==null?f.d:f.d2))<1e-9;
const TYPES={
 sketch:{label:'Skitse',f:[{k:'plane',l:'Tegnet',t:'sel',o:f=>f.frame?[...PLANES.map(p=>[p[0],PLN[p[0]]]),['F',f.onCurved?'På en rund flade':'På en flade']]:PLANES.map(p=>[p[0],PLN[p[0]]])},{k:'offset',l:'Flyt planet',t:'len',sg:1}]},
 extrude:{label:'Ekstrudering',f:[{k:'sketch',l:'Tegning',t:'sk'},F_OP,{k:'ext',l:'Hvor langt',t:'seg',o:[['dist','Mål'],['all','Helt igennem']],v:f=>f.op==='cut'},{k:'dist',l:'Højde',t:'len',sg:1,big:1,v:f=>!(f.op==='cut'&&f.ext==='all')},{k:'dir',l:'Retning',t:'seg',o:[['normal','Frem'],['reverse','Tilbage'],['sym','Begge']],v:f=>!(f.op==='cut'&&f.ext==='all')},{k:'start',l:'Begynd forskudt',t:'len',sg:1,adv:1,h:'Minus begynder inde i emnet. På runde flader sættes den selv, så klodsen sidder fast.'}],tip:'Træk i pilen, eller skriv højden.'},
 revolve:{label:'Drejning',f:[{k:'sketch',l:'Tegning',t:'sk'},F_OP,{k:'ax',l:'Drej om',t:'seg',o:[['v','Lodret akse'],['u','Vandret akse']]},{k:'angle',l:'Vinkel',t:'deg',big:1}],tip:'Tegningen drejes om en af de to akser i skitsen. Tegn den ved siden af aksen – ikke hen over.'},
 loft:{label:'Forbindelse',f:[{k:'a',l:'Fra tegning',t:'sk'},{k:'b',l:'Til tegning',t:'sk'},F_OP,{k:'l1',l:'Lige ud ved start',t:'len',auto:1,grp:'Løbet'},{k:'l2',l:'Lige ind ved slut',t:'len',auto:1,grp:'Løbet'},{k:'mx',l:'Bøj midten X',t:'len',sg:1,grp:'Løbet'},{k:'my',l:'Bøj midten Y',t:'len',sg:1,grp:'Løbet'},{k:'mz',l:'Bøj midten Z',t:'len',sg:1,grp:'Løbet'},{k:'tw',l:'Drej undervejs',t:'deg',sg:1,adv:1}],tip:'Den orange streg viser løbet mellem de to tegninger.'},
 box:{label:'Kasse',f:[{k:'w',l:'Bredde (X)',t:'len',big:1},{k:'d',l:'Dybde (Y)',t:'len',big:1},{k:'h',l:'Højde (Z)',t:'len',big:1},F_OP,...F_POS,{k:'center',l:'Måles fra',t:'sel',o:[['xy','Midten af bunden'],['false','Et hjørne'],['true','Midten af kassen']],adv:1,bool:1}],tip:'Træk i pilene på kassen, eller skriv målene.'},
 cyl:{label:'Cylinder',f:[{k:'d',l:'Diameter',t:'len',big:1},{k:'h',l:'Højde',t:'len',big:1},F_OP,...F_POS,{k:'axis',l:'Peger mod',t:'seg',o:AX,adv:1},{k:'d2',l:'Diameter i toppen',t:'len',adv:1,h:'Et andet mål i toppen giver en kegle. 0 giver en spids.'}],tip:'Træk i pilene, eller skriv målene.'},
 sphere:{label:'Kugle',f:[{k:'d',l:'Diameter',t:'len',big:1},F_OP,...F_POS]},
 hole:{label:'Hul',f:[{k:'d',l:'Diameter',t:'len',big:1},{k:'through',l:'Dybde',t:'seg',o:[['true','Helt igennem'],['false','Mål']],bool:1},{k:'depth',l:'Hvor dybt',t:'len',v:f=>!f.through},{k:'csk',l:'Undersænkning Ø',t:'len',v:f=>N(f.csk)>0},{k:'cb',l:'Forsænkning Ø',t:'len',v:f=>N(f.cb)>0},{k:'cbd',l:'Forsænkning dybde',t:'len',v:f=>N(f.cb)>0},{k:'u',l:'Vandret',t:'len',sg:1,grp:'Placering'},{k:'v',l:'Lodret',t:'len',sg:1,grp:'Placering'},{k:'plane',l:'Bores',t:'sel',o:PLANES.map(p=>[p[0],PLN[p[0]]]),adv:1,v:f=>f.plane!=='F'},{k:'offset',l:'Starter i højden',t:'len',sg:1,adv:1,v:f=>f.plane!=='F'}],tip:'Klik et andet sted på fladen for at flytte hullet.'},
 pull:{label:'Træk flade',f:[{k:'dist',l:'Afstand',t:'len',sg:1,big:1},{k:'op',l:'Hvad skal den?',t:'sel',o:[['auto','Automatisk: ud lægger til, ind skærer væk'],...OPS],adv:1}],tip:'Træk i pilen, eller skriv afstanden. Minus trykker fladen ind.'},
 text:{label:'Tekst',f:[{k:'text',l:'Teksten',t:'txt'},{k:'mode',l:'Type',t:'seg',o:[['cut','Indgraveret'],['emboss','Ophøjet']]},{k:'size',l:'Størrelse',t:'len',big:1},{k:'depth',l:'Dybde / højde',t:'len'},{k:'font',l:'Skrift',t:'seg',o:[['sans','Almindelig'],['sans-fed','Fed']]},{k:'du',l:'Vandret',t:'len',sg:1,grp:'Placering'},{k:'dv',l:'Lodret',t:'len',sg:1,grp:'Placering'},{k:'rot',l:'Drej',t:'deg',sg:1,grp:'Placering'},{k:'radius',l:'Cylinderens radius',t:'len',adv:1,v:f=>!!f.wrap}],tip:'Klik et andet sted på fladen for at flytte teksten.'},
 fillet:{label:'Kanter',f:[{k:'ref',l:'På',t:'fr'},{k:'kind',l:'Type',t:'seg',o:[['round','Rund'],['chamfer','Skrå']]},{k:'size',l:'Størrelse',t:'len',big:1},{k:'top',l:'Kanter i toppen',t:'chk'},{k:'bottom',l:'Kanter i bunden',t:'chk'},{k:'vertical',l:'Lodrette hjørner',t:'chk'}]},
 pattern:{label:'Rækker',f:[{k:'ref',l:'Gentag',t:'ft'},{k:'nx',l:'Antal',t:'int',big:1,grp:'Første retning'},{k:'dx',l:'Afstand',t:'len',sg:1,big:1,grp:'Første retning'},{k:'a1',l:'Langs',t:'seg',o:AX,grp:'Første retning'},{k:'ny',l:'Antal',t:'int',grp:'Anden retning'},{k:'dy',l:'Afstand',t:'len',sg:1,grp:'Anden retning'},{k:'a2',l:'Langs',t:'seg',o:AX,grp:'Anden retning'}],tip:'Afstanden er fra midte til midte. Minus går den modsatte vej.'},
 cpattern:{label:'I ring',f:[{k:'ref',l:'Gentag',t:'ft'},{k:'count',l:'Antal i alt',t:'int',big:1},{k:'angle',l:'Fordelt over',t:'deg',sg:1},{k:'axis',l:'Rundt om',t:'seg',o:AX},{k:'cx',l:'Midten 1',t:'len',sg:1,adv:1},{k:'cy',l:'Midten 2',t:'len',sg:1,adv:1}]},
 mirror:{label:'Spejling',f:[{k:'plane',l:'Spejles',t:'seg',o:[['YZ','Side til side'],['XZ','For og bag'],['XY','Op og ned']]},{k:'offset',l:'Spejlets placering',t:'len',sg:1}]}
};
const DEF={
 sketch:{plane:'XY',offset:0,profiles:[]},extrude:{sketch:'',dist:10,dir:'normal',ext:'dist',start:0,op:'join',opA:true},revolve:{sketch:'',ax:'v',angle:360,op:'join'},
 box:{x:0,y:0,z:0,w:40,d:30,h:20,center:'xy',op:'join'},cyl:{x:0,y:0,z:0,d:30,d2:30,h:20,axis:'z',op:'join'},sphere:{x:0,y:0,z:15,d:30,op:'join'},
 hole:{plane:'XY',offset:10,u:0,v:0,d:5,depth:10,through:true,csk:0,cb:0,cbd:3},pattern:{ref:'',nx:3,dx:15,a1:'x',ny:1,dy:15,a2:'y'},
 cpattern:{ref:'',count:6,angle:360,axis:'z',cx:0,cy:0},loft:{a:'',b:'',l1:'',l2:'',mx:0,my:0,mz:0,tw:0,op:'join'},text:{text:'Tekst',font:'sans-fed',size:8,mode:'cut',depth:0.5,du:0,dv:0,rot:0},pull:{dist:10,op:'auto',seed:[0,0,0],n:[0,0,1],fills:[]},fillet:{ref:'',kind:'round',size:2,top:true,bottom:false,vertical:false},mirror:{plane:'YZ',offset:0}
};
const TOOLTYPES=['extrude','revolve','box','cyl','sphere','hole','pull','text','loft'];
const FILLETABLE=['extrude','box','cyl'];
/* Huller til skruer: fri-hul, undersænket hoved og cylinderhoved (mm).
   M-skruer: fri-hul middel efter ISO 273, undersænkning efter ISO 10642, forsænkning efter DIN 974-1. Træskruer: vejledende. */
const SKRUER=[['','Frit mål'],['M3','M3',3.4,6.7,6.5,3.4],['M4','M4',4.5,9,8,4.4],['M5','M5',5.5,11.2,10,5.4],['M6','M6',6.6,13.4,11,6.4],['M8','M8',9,17.9,15,8.6],['M10','M10',11,22.4,18,10.6],['T35','Træskrue 3,5',4,7,8,3],['T4','Træskrue 4,0',4.5,8,9,3.5],['T5','Træskrue 5,0',5.5,10,11,4],['T6','Træskrue 6,0',6.5,12,13,4.5]];
// Kort beskrivelse af et trin til listen, fx "8 mm" eller "Ø5,5 igennem".
function trinInfo(f){
 const m=v=>fmt(N(v),2);
 switch(f.type){
  case 'sketch':{const n=(f.profiles||[]).length;return n?pl(n,'form','former'):'tom';}
  case 'extrude':return f.op==='cut'&&f.ext==='all'?'skåret igennem':`${m(f.dist)} mm${f.op==='cut'?' væk':''}`;
  case 'revolve':return m(f.angle)+'°';case 'box':return `${m(f.w)} × ${m(f.d)} × ${m(f.h)}`;
  case 'cyl':return `Ø${m(f.d)}${erLige(f)?'':'–'+m(f.d2)} × ${m(f.h)}`;case 'sphere':return 'Ø'+m(f.d);
  case 'hole':return `Ø${m(f.d)} ${f.through?'igennem':'× '+m(f.depth)}`;case 'pull':return (N(f.dist)>0?'+':'')+m(f.dist)+' mm';
  case 'text':return '“'+String(f.text||'').slice(0,14)+'”';case 'fillet':return (f.kind==='chamfer'?'':'R')+m(f.size)+(f.kind==='chamfer'?' mm':'');
  case 'pattern':return `${m(f.nx)} × ${m(f.ny)}`;case 'cpattern':return m(f.count)+' stk.';case 'mirror':return {YZ:'side til side',XZ:'for og bag',XY:'op og ned'}[f.plane];
 }
 return '';
}

const KEY='formvaerk.project.v1',FARVE='#9fb3c6';
const newPid=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const emptyProject=(name='Uden navn',features=[])=>({v:1,id:newPid(),name,features,rollback:null,quality:'normal',color:FARVE});
function loadLocal(){try{const s=localStorage.getItem(KEY);return s?JSON.parse(s):null}catch(e){return null}}
function saveLocal(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}

const MS={on:false,pts:[]};
let P,sel=null,W=null,last='',undoS=[],redoS=[];
let R={st:{},cs:{},refs:{},pull:{},loftPath:{},skPolys:{},info:null,ms:0};
const feat=id=>P.features.find(f=>f.id===id);
const endIdx=()=>P.rollback==null?P.features.length:Math.min(P.rollback,P.features.length);
const ermat=s=>s&&s!=='ok'&&s!=='tom'&&s!=='vent';
function commit(){const now=JSON.stringify(P);if(now===last)return;undoS.push(last);if(undoS.length>120)undoS.shift();redoS=[];last=now;saveLocal();markDirty();undoUI();}
function restore(s){P=JSON.parse(s);last=s;if(sel&&!feat(sel)){sel=null;ED.id=null;}FS=null;saveLocal();markDirty();syncName();rebuild();renderPanel();undoUI();}
function undo(){if(SK.open)return skUndo();if(CM.on){kantLuk(false);return;}if(!undoS.length)return toast('Der er ikke mere at fortryde');redoS.push(last);restore(undoS.pop());}
function redo(){if(SK.open)return skRedo();if(!redoS.length)return toast('Der er ikke noget at gentage');undoS.push(last);restore(redoS.pop());}
