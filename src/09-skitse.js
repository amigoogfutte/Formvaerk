/* ---------- skitse ---------- */
const SK={open:false,f:null,isNew:false,profiles:[],sel:-1,tool:'rect',view:{s:4,cx:0,cy:0},draft:null,drag:null,cur:null,pan:null,undo:[],redo:[],last:'[]',ref:null,flade:null,cand:[],hits:[],ed:null,anker:null,midt:false,n:6,w:6,r:3,snap:'auto',ptr:new Map()};
const skc=$('skc'),ctx=skc.getContext('2d'),SKP={set:null,h:{}};
const PN={rect:'Rektangel',circle:'Cirkel',polygon:'Mangekant',slot:'Langhul',poly:'Linjer'},PI_={rect:'rect',circle:'circle',polygon:'hex',slot:'slot',poly:'line'};
const PF={rect:[['w','Bredde'],['h','Højde'],['a','Drejet','°',1]],circle:[['d','Diameter']],polygon:[['d','Diameter'],['n','Sider',''],['a','Drejet','°',1]],slot:[['len','Midte til midte'],['w','Bredde'],['a','Drejet','°',1]],poly:[]};
const ST={select:['cursor','Vælg','V','Vælg, flyt og ret former'],poly:['line','Linjer','L','Klik punkt for punkt. Klik på det første punkt for at lukke formen.'],rect:['rect','Rektangel','R','Klik i to hjørner, eller træk'],circle:['circle','Cirkel','C','Klik i midten, og træk ud'],polygon:['hex','Mangekant','P','Sekskant, trekant osv.'],slot:['slot','Langhul','O','Aflangt hul til at justere en skrue i'],corner:['corner','Hjørne','F','Klik på et hjørne for at runde det']};
$('skt').innerHTML=Object.entries(ST).map(([k,[i,l,t,d]])=>`<button class="tb" data-st="${k}" data-tip="${esc(d)} (${t})">${ui(i)}<span>${l}</span></button>`).join('');
function nySkitse(x={}){
 const f={id:uid(),type:'sketch',name:nameFor('sketch'),plane:'XY',offset:0,profiles:[],...x};
 if(f.plane!=='F'&&R.info&&x.offset==null){const b=R.info.bb;f.offset=f.plane==='XY'&&b.max[2]>0?0:0;}
 openSketch(f,true);
}
function openSketch(f,ny=false){
 færdigAlt();f=ny?f:feat(f.id);SK.isNew=ny;SK.f=structuredClone(f);SK.profiles=structuredClone(f.profiles||[]);SK.start=JSON.stringify([SK.f.plane,SK.f.offset,SK.profiles]);
 Object.assign(SK,{sel:-1,draft:null,drag:null,cur:null,open:true,undo:[],redo:[],last:JSON.stringify(SK.profiles),ed:null,anker:null});
 FS=null;$('start').hidden=true;$('sk').hidden=false;$('app').classList.add('skitse');skRef();setTool(SK.profiles.length?'select':'rect');renderCtx();undoUI();requestAnimationFrame(()=>{skResize();skFit();renderSkList();});
}
// Emnet set fra skitsens plan: omridset af det hele, og den flade der tegnes på.
function skRef(){
 const f=SK.f;SK.ref=null;SK.flade=null;let mesh=lastMesh;
 if(mesh&&W)try{const man=G(new W.Manifold(new W.Mesh({numProp:3,vertProperties:new Float32Array(mesh.pos),triVerts:new Uint32Array(mesh.idx)})));
  SK.ref=!SK.isNew&&R.refs[f.id]&&feat(f.id)&&feat(f.id).plane===f.plane?R.refs[f.id]:projectBody(man,f.plane,f.frame);
  let m=man;if(f.plane==='F')m=G(m.transform(frameInv(f.frame)));else if(f.plane==='XZ')m=G(m.rotate([-90,0,0]));else if(f.plane==='YZ')m=G(G(m.rotate([0,0,-90])).rotate([-90,0,0]));
  const z=N(f.offset);if(!f.onCurved){const s=G(m.slice(z-0.02));if(!s.isEmpty())SK.flade=s.toPolygons();}}catch(e){}gc();skCand();
}
function skCand(){ // punkter, der fanges
 const c=[{p:[0,0],n:'Nulpunkt'}],hj=(q,n)=>{if(q.length<3)return;const m=centroid(q),rs=q.map(p=>Math.hypot(p[0]-m[0],p[1]-m[1])),mn=Math.min(...rs),mx=Math.max(...rs);if(q.length>=12&&mx-mn<mx*0.02){c.push({p:m,n:'Centrum'});return;}
  for(let i=0;i<q.length;i++){const a=q[(i-1+q.length)%q.length],b=q[i],d=q[(i+1)%q.length],w=Math.abs(Math.atan2((b[0]-a[0])*(d[1]-b[1])-(b[1]-a[1])*(d[0]-b[0]),(b[0]-a[0])*(d[0]-b[0])+(b[1]-a[1])*(d[1]-b[1])));if(w>0.26)c.push({p:b,n});const L=Math.hypot(d[0]-b[0],d[1]-b[1]);if(L>3&&q.length<40)c.push({p:[(b[0]+d[0])/2,(b[1]+d[1])/2],n:'Midte',m:1});}};
 (SK.flade||SK.ref||[]).forEach(q=>hj(q,'Emnets hjørne'));if(SK.flade&&SK.flade.length){const o=outerFrom(SK.flade);c.push({p:centroid(o),n:'Midt på fladen'});}
 SK.profiles.forEach((p,i)=>{if(SK.drag&&i===SK.sel)return;const k=cornerPts(p);if(k)hj(k,'Hjørne');if(p.type!=='poly')c.push({p:[N(p.x),N(p.y)],n:'Centrum'});});SK.cand=c;
}
async function closeSketch(ok){
 if(!SK.open)return;if(SK.draft&&SK.draft.type==='poly'&&ok&&SK.draft.pts.length>=3)finishPoly();
 const ændret=JSON.stringify([SK.f.plane,SK.f.offset,SK.profiles])!==SK.start;
 if(!ok&&ændret&&!await ask('Kassér tegningen?',SK.isNew?'Det, du har tegnet, forsvinder.':'Ændringerne i skitsen forsvinder.','Kassér',true))return;
 let ny=null;if(ok){skInlLuk();if(SK.isNew){if(SK.profiles.length){SK.f.profiles=SK.profiles;ny=SK.f;const at=endIdx();P.features.splice(at,0,ny);if(P.rollback!=null)P.rollback=at+1;}else toast('Skitsen var tom og blev ikke gemt');}
  else{const f=feat(SK.f.id);Object.assign(f,{plane:SK.f.plane,offset:SK.f.offset,name:SK.f.name,profiles:SK.profiles});}}
 SK.open=false;SK.ed=null;$('skin').hidden=true;$('sk').hidden=true;$('app').classList.remove('skitse');if(ok)commit();rebuild();renderPanel();renderRibbon();updateStatus();undoUI();
 if(ny){if(!R.info)view(VIEWS.iso);ekstrudér(feat(ny.id));if(!smal())toast('Træk i pilen for at give tegningen højde');}
}
$('skok').onclick=()=>closeSketch(true);$('skcancel').onclick=()=>closeSketch(false);
/* ---- fortryd inde i skitsen ---- */
function skGem(){const n=JSON.stringify(SK.profiles);if(n===SK.last)return;SK.undo.push(SK.last);SK.redo=[];SK.last=n;undoUI();skCand();}
function skGå(fra,til){if(SK.draft){SK.draft=null;skDraw();return;}if(!fra.length)return toast('Der er ikke mere at fortryde i skitsen');til.push(SK.last);SK.last=fra.pop();SK.profiles=JSON.parse(SK.last);SK.sel=-1;SK.ed=null;$('skin').hidden=true;undoUI();skCand();renderSkList();skDraw();}
const skUndo=()=>skGå(SK.undo,SK.redo),skRedo=()=>skGå(SK.redo,SK.undo);
/* ---- værktøjer ---- */
$('skt').onclick=e=>{const b=e.target.closest('[data-st]');if(b)setTool(b.dataset.st);};
function setTool(t){skInlLuk();SK.tool=t;SK.draft=null;SK.pil=null;document.querySelectorAll('[data-st]').forEach(b=>b.classList.toggle('on',b.dataset.st===t));skc.style.cursor=t==='select'?'default':'crosshair';skOpt();skHint();skDraw();}
function skOpt(){const t=SK.tool,s=SK.sel>=0;$('skopt').innerHTML=(t==='rect'?segFelt('midt','',SK.midt,[['false','Fra hjørne'],['true','Fra midten']]):t==='polygon'?talFelt('n','Sider',SK.n,{enhed:''}):t==='slot'?talFelt('w','Bredde',SK.w):t==='corner'?talFelt('r','Radius',SK.r):t==='select'&&s?`<button class="btn" data-h="slet">${ui('trash')}Slet formen</button>`:'')+selFelt('snap','Fang',SK.snap,[['auto','Automatisk'],['0.1','0,1 mm'],['0.5','0,5 mm'],['1','1 mm'],['5','5 mm'],['10','10 mm'],['0','Slået fra']]);}
bindFelter($('skopt'),{set:(k,v)=>{SK[k]=k==='midt'?v==='true':v;if(k==='midt')skOpt();if(k==='n')SK.n=Math.max(3,Math.min(60,Math.round(v)));skDraw();},h:{slet:()=>skSlet()}});
function skHint(x){const t=SK.tool,T=TOUCH?'Tryk':'Klik',d=SK.draft;$('skhint').textContent=x||(d&&d.type==='poly'?(d.pts.length<3?`${T} på næste punkt${TOUCH?'':', eller skriv længden'}`:`${T} på det første punkt for at lukke formen`):d&&d.klik?(t==='rect'?`${T} i det modsatte hjørne`:`${T} for at sætte størrelsen`):{select:SK.sel>=0?(smal()?'':`Træk for at flytte. ${T} på et mål for at rette det.`):SK.profiles.length?`${T} på en form eller et mål for at rette`:'Vælg et værktøj foroven, og tegn en form',poly:`${T} på det første punkt`,rect:SK.midt?`${T} i midten af rektanglet`:`${T} i det første hjørne`,circle:`${T} i midten af cirklen`,polygon:`${T} i midten af mangekanten`,slot:`${T} i midten af den ene ende`,corner:`${T} på et hjørne for at give det radius ${talTekst(SK.r)} mm`}[t]);}
function skSlet(){if(SK.sel<0)return;SK.profiles.splice(SK.sel,1);SK.sel=-1;skInlLuk();skGem();renderSkList();skOpt();skHint();skDraw();}
/* ---- visning ---- */
let skW=1,skH=1;
function skResize(){const r=skc.getBoundingClientRect(),d=Math.min(devicePixelRatio,2);skW=r.width;skH=r.height;skc.width=r.width*d;skc.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);skDraw();}
new ResizeObserver(()=>SK.open&&skResize()).observe(skc);
const toMM=(x,y)=>[(x-skW/2)/SK.view.s+SK.view.cx,-(y-skH/2)/SK.view.s+SK.view.cy],toPX=(u,v)=>[(u-SK.view.cx)*SK.view.s+skW/2,-(v-SK.view.cy)*SK.view.s+skH/2];
function profPolys(p){return profileCS(p)?.toPolygons()||[];}
function skFit(){
 let b=null;const add=q=>q.forEach(o=>o.forEach(([u,v])=>{b=b?[Math.min(b[0],u),Math.min(b[1],v),Math.max(b[2],u),Math.max(b[3],v)]:[u,v,u,v];}));SK.profiles.forEach(p=>add(profPolys(p)));gc();if(SK.flade)add(SK.flade);else if(SK.ref)add(SK.ref);
 if(!b)b=[-45,-45,45,45];if(!SK.flade)b=[Math.min(b[0],0),Math.min(b[1],0),Math.max(b[2],0),Math.max(b[3],0)];
 const w=Math.max(b[2]-b[0],8),h=Math.max(b[3]-b[1],8);SK.view.s=Math.max(0.1,Math.min((skW-90)/w,(skH-120)/h)*0.92);SK.view.cx=(b[0]+b[2])/2;SK.view.cy=(b[1]+b[3])/2;skDraw();
}
$('skfit').onclick=()=>skFit();
const skTrin=()=>{if(SK.snap!=='auto')return +SK.snap;const s=SK.view.s;return s>60?0.1:s>14?0.5:s>3?1:s>0.8?5:10;};
function fang(raw,x,y,base){
 const T=TOUCH?18:10;let best=null;for(const c of SK.cand){const [cx,cy]=toPX(...c.p),d=Math.hypot(cx-x,cy-y)+(c.m?3:0);if(d<T&&(!best||d<best.d))best={d,c};}if(best&&SK.snap!=='0')return {p:best.c.p.slice(),n:best.c.n};
 const s=skTrin(),p=s?raw.map(v=>Math.round(v/s)*s):raw.slice(),r={p};if(SK.snap==='0')return r;
 const L=base?[{p:base},...SK.cand]:SK.cand;let bu=7,bv=7;for(const c of L){const [cx,cy]=toPX(...c.p),du=Math.abs(cx-x),dv=Math.abs(cy-y);if(du<bu){bu=du;p[0]=c.p[0];r.gu=c.p;}if(dv<bv){bv=dv;p[1]=c.p[1];r.gv=c.p;}}return r;
}
/* ---- tegning ---- */
const SF=()=>{const m=mørkt();return m?{bg:'#17191c',g1:'#1f2226',g2:'#2a2e33',ink:'#e9ecef',mut:'#8d96a0',lin:'#6fa8ff',fil:'rgba(77,141,255,.17)',hul:'#97a1ab',ref:'#5c6670',rf:'rgba(255,255,255,.045)',dim:'#9aa4ae',acc:'#ff8a35',tb:'#17191c'}:{bg:'#fbfcfd',g1:'#eff1f4',g2:'#dfe3e8',ink:'#171b20',mut:'#69727c',lin:'#1d63d8',fil:'rgba(47,111,214,.12)',hul:'#5b6570',ref:'#a5aeb7',rf:'rgba(28,36,44,.055)',dim:'#59636e',acc:'#dd5a00',tb:'#fbfcfd'};};
function pathPolys(pl){ctx.beginPath();for(const q of pl){q.forEach(([u,v],i)=>{const [x,y]=toPX(u,v);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();}}
const akser=()=>{const f=SK.f;if(f.plane!=='F')return {XY:['X','Y'],XZ:['X','Z'],YZ:['Y','Z']}[f.plane];return [f.frame.u,f.frame.v].map(a=>{const i=[0,1,2].find(k=>Math.abs(a[k])>0.98);return i==null?'':'XYZ'[i];});};
const AXC={X:'#e0483a',Y:'#2f9c4c',Z:'#3a7bea','':'#8d96a0'};
function pilhoved(x,y,a,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-8*Math.cos(a-.32),y-8*Math.sin(a-.32));ctx.lineTo(x-8*Math.cos(a+.32),y-8*Math.sin(a+.32));ctx.fill();}
function mærke(t,x,y,c,hit,akt){ctx.font=`${akt?600:500} 13px Geist,system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+10,F=SK.F;ctx.fillStyle=F.tb;ctx.beginPath();ctx.roundRect(x-w/2,y-10,w,20,4);ctx.fill();if(hit&&SK.hot===hit.id){ctx.strokeStyle=F.acc;ctx.lineWidth=1.2;ctx.stroke();}ctx.fillStyle=c;ctx.fillText(t,x,y+1);if(hit)SK.hits.push({...hit,x,y,w,h:20});}
// Målsætning som på en rigtig arbejdstegning: hjælpelinjer, mållinje med pile og tallet på midten.
function mållinje(a,b,off,t,c,hit,akt){
 const A=toPX(...a),B=toPX(...b),d=Math.hypot(B[0]-A[0],B[1]-A[1]);if(d<6&&!akt)return;const n=[-(B[1]-A[1])/(d||1),(B[0]-A[0])/(d||1)],P1=[A[0]+n[0]*off,A[1]+n[1]*off],P2=[B[0]+n[0]*off,B[1]+n[1]*off],s=Math.sign(off)||1;
 ctx.strokeStyle=c;ctx.lineWidth=1;ctx.globalAlpha=akt?1:.75;ctx.beginPath();if(off){ctx.moveTo(A[0]+n[0]*4*s,A[1]+n[1]*4*s);ctx.lineTo(P1[0]+n[0]*5*s,P1[1]+n[1]*5*s);ctx.moveTo(B[0]+n[0]*4*s,B[1]+n[1]*4*s);ctx.lineTo(P2[0]+n[0]*5*s,P2[1]+n[1]*5*s);}
 ctx.moveTo(...P1);ctx.lineTo(...P2);ctx.stroke();const v=Math.atan2(P2[1]-P1[1],P2[0]-P1[0]);if(d>26){pilhoved(...P2,v,c);pilhoved(...P1,v+Math.PI,c);}ctx.globalAlpha=1;ctx.font='500 13px Geist,system-ui';const w=ctx.measureText(t).width+10,smalt=d<w+22,mx=(P1[0]+P2[0])/2+(smalt?n[0]*15*s:0),my=(P1[1]+P2[1])/2+(smalt?n[1]*15*s:0);mærke(t,mx,my,c,hit,akt);
}
function dims(p,i,akt){
 const F=SK.F,c=akt?F.acc:F.dim,H=k=>({id:i+k,pi:i,key:k}),x=N(p.x),y=N(p.y),s=SK.view.s;
 if(p.type==='rect'){const k=cornerPts(p);if(akt||Math.min(N(p.w),N(p.h))*s>26){mållinje(k[3],k[2],-24,fmt(N(p.w),2),c,H('w'),akt);mållinje(k[2],k[1],-24,fmt(N(p.h),2),c,H('h'),akt);}if(N(p.r)>0&&!hasCr(p)){const q=toPX(...k[0]);mærke('R'+fmt(N(p.r),2),q[0]-4,q[1]+14,c,H('r'),akt);}}
 else if(p.type==='circle'||p.type==='polygon'){const r=N(p.d)/2,a=0.62;if(akt||r*s>13)mållinje([x-r*Math.cos(a),y-r*Math.sin(a)],[x+r*Math.cos(a),y+r*Math.sin(a)],0,'Ø'+fmt(N(p.d),2),c,H('d'),akt);}
 else if(p.type==='slot'){const a=N(p.a)*Math.PI/180,L=N(p.len)/2,w=N(p.w)/2,C=Math.cos(a),S=Math.sin(a);if(akt||L*s>16){mållinje([x-L*C,y-L*S],[x+L*C,y+L*S],-(w*s+22),fmt(N(p.len),2),c,H('len'),akt);mållinje([x+L*C+w*S,y+L*S-w*C],[x+L*C-w*S,y+L*S+w*C],akt?w*s+22:0,fmt(N(p.w),2),c,H('w'),akt);}}
 else if(p.type==='poly'&&(akt||p.pts.length<=6)&&p.pts.length<60){const ccw=area2(p.pts)>0;p.pts.forEach((a,j)=>{const b=p.pts[(j+1)%p.pts.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L*s>30)mållinje(a,b,ccw?20:-20,fmt(L,2),c,H('seg:'+j),akt);});}
 if(p.cr)Object.entries(p.cr).forEach(([ci,r])=>{const k=cornerPts(p);if(N(r)>0&&k&&k[ci]){const q=toPX(...k[ci]),m=toPX(...centerOf(p)),d=Math.hypot(q[0]-m[0],q[1]-m[1])||1;mærke('R'+fmt(N(r),2),q[0]+(q[0]-m[0])/d*16,q[1]+(q[1]-m[1])/d*14,akt?F.acc:F.dim,H('cr:'+ci),akt);}});
 // afstand fra nulpunktet, når formen er valgt
 if(akt&&SK.tool==='select'&&p.type!=='poly'&&!SK.drag?.start0){const lys=F.mut;if(Math.abs(x)>1e-6)mållinje([0,y],[x,y],0,fmt(Math.abs(x),2),lys,H('x'));if(Math.abs(y)>1e-6)mållinje([x,0],[x,y],0,fmt(Math.abs(y),2),lys,H('y'));}
}
function skDraw(){
 if(!SK.open)return;const F=SK.F=SF(),W2=skW,H2=skH;SK.hits=[];ctx.fillStyle=F.bg;ctx.fillRect(0,0,W2,H2);
 const st=[0.1,0.5,1,5,10,50,100,500].find(s=>s*SK.view.s>=11)||1000,[u0,v1]=toMM(0,0),[u1,v0]=toMM(W2,H2);
 for(const [s,c] of [[st,F.g1],[st*(String(st)[0]==='5'||st===0.5?2:5),F.g2]]){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.beginPath();for(let u=Math.ceil(u0/s)*s;u<=u1;u+=s){const x=Math.round(toPX(u,0)[0])+.5;ctx.moveTo(x,0);ctx.lineTo(x,H2);}for(let v=Math.ceil(v0/s)*s;v<=v1;v+=s){const y=Math.round(toPX(0,v)[1])+.5;ctx.moveTo(0,y);ctx.lineTo(W2,y);}ctx.stroke();}
 if(SK.ref){pathPolys(SK.ref);ctx.fillStyle=F.rf;ctx.fill('evenodd');ctx.strokeStyle=F.ref;ctx.setLineDash([5,4]);ctx.lineWidth=1;ctx.stroke();ctx.setLineDash([]);}
 if(SK.flade){pathPolys(SK.flade);ctx.fillStyle=F.rf;ctx.fill('evenodd');ctx.strokeStyle=F.ref;ctx.lineWidth=1.6;ctx.stroke();}
 const [ox,oy]=toPX(0,0),ax=akser();ctx.lineWidth=1.2;ctx.globalAlpha=.8;ctx.strokeStyle=AXC[ax[0]];ctx.beginPath();ctx.moveTo(0,oy);ctx.lineTo(W2,oy);ctx.stroke();ctx.strokeStyle=AXC[ax[1]];ctx.beginPath();ctx.moveTo(ox,0);ctx.lineTo(ox,H2);ctx.stroke();ctx.globalAlpha=1;
 ctx.font='600 13px Geist,system-ui';ctx.textBaseline='middle';if(ax[0]){ctx.fillStyle=AXC[ax[0]];ctx.textAlign='right';ctx.fillText(ax[0],W2-10,Math.max(14,Math.min(H2-14,oy))-12);}if(ax[1]){ctx.fillStyle=AXC[ax[1]];ctx.textAlign='left';ctx.fillText(ax[1],Math.max(4,Math.min(W2-24,ox))+8,64);}
 const reg=sketchCS(SK.profiles);if(reg){pathPolys(reg.toPolygons());ctx.fillStyle=F.fil;ctx.fill('evenodd');}
 ctx.lineJoin='round';SK.profiles.forEach((p,i)=>{pathPolys(profPolys(p));const a=i===SK.sel;ctx.lineWidth=a?2.6:i===SK.hotP?2.4:1.8;ctx.strokeStyle=a?F.acc:p.hole?F.hul:F.lin;if(p.hole)ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);});gc();
 ctx.fillStyle=F.ink;ctx.beginPath();ctx.arc(ox,oy,3,0,7);ctx.fill();
 const mange=SK.profiles.length>7;SK.profiles.forEach((p,i)=>{if(i!==SK.sel&&!mange)dims(p,i,false);});if(SK.sel>=0&&SK.profiles[SK.sel])dims(SK.profiles[SK.sel],SK.sel,true);
 if(SK.tool==='corner')SK.profiles.forEach((p,pi)=>{const k=cornerPts(p);if(k)k.forEach((q,ci)=>{const [x,y]=toPX(...q),r=p.cr&&N(p.cr[ci])>0,h=SK.hotC===pi+':'+ci;ctx.beginPath();ctx.arc(x,y,h?8:5.5,0,7);ctx.fillStyle=r||h?F.acc:F.bg;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=r||h?F.acc:F.lin;ctx.stroke();});});
 const d=SK.draft,cu=SK.cur;
 if(d){ctx.strokeStyle=F.acc;ctx.lineWidth=2.2;
  if(d.type==='poly'){const p=[...d.pts];if(cu)p.push(cu.p);ctx.beginPath();p.forEach((q,i)=>{const [x,y]=toPX(...q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});if(d.pts.length>1&&cu){ctx.save();ctx.fillStyle=F.fil;ctx.fill();ctx.restore();}ctx.stroke();
   d.pts.forEach((q,i)=>{const [x,y]=toPX(...q);ctx.beginPath();ctx.arc(x,y,i?4:6,0,7);ctx.fillStyle=i?F.lin:F.acc;ctx.fill();});const a=d.pts[d.pts.length-1];if(cu&&!SK.ed)mållinje(a,cu.p,18,fmt(Math.hypot(cu.p[0]-a[0],cu.p[1]-a[1]),2),F.acc,null,true);}
  else{const p=draftProfile(d);if(p){pathPolys(profPolys(p));ctx.fillStyle=F.fil;ctx.fill('evenodd');ctx.stroke();gc();dims(p,-2,true);SK.hits=SK.hits.filter(h=>h.pi!==-2);}}}
 if(cu&&SK.tool!=='select'&&SK.tool!=='corner'){const [x,y]=toPX(...cu.p);ctx.setLineDash([3,4]);ctx.lineWidth=1;ctx.strokeStyle=F.acc;ctx.beginPath();if(cu.gu){ctx.moveTo(x,toPX(...cu.gu)[1]);ctx.lineTo(x,y);}if(cu.gv){ctx.moveTo(toPX(...cu.gv)[0],y);ctx.lineTo(x,y);}ctx.stroke();ctx.setLineDash([]);
  if(cu.n){ctx.strokeStyle=F.acc;ctx.lineWidth=2;ctx.strokeRect(x-6,y-6,12,12);mærke(cu.n,x,y-22,F.acc);}else if(!TOUCH){ctx.strokeStyle=F.acc;ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(x-7,y);ctx.lineTo(x+7,y);ctx.moveTo(x,y-7);ctx.lineTo(x,y+7);ctx.stroke();}}
 $('skpos').textContent=cu&&!TOUCH?`${ax[0]||'→'} ${fmt(cu.p[0],2)}   ${ax[1]||'↑'} ${fmt(cu.p[1],2)}`:'';skInlPlads();
}
/* ---- former ---- */
function draftProfile(d){
 const a=d.a,b=d.b||a,v=[b[0]-a[0],b[1]-a[1]],r=Math.hypot(...v),s=skTrin()||0.01,rr=d.fri?r:Math.round(r/s)*s;
 if(d.type==='rect'){let w=Math.abs(v[0]),h=Math.abs(v[1]);if(w<1e-6||h<1e-6)return null;return SK.midt?{type:'rect',x:r2(a[0]),y:r2(a[1]),w:r2(w*2),h:r2(h*2),r:0,a:0}:{type:'rect',x:r2((a[0]+b[0])/2),y:r2((a[1]+b[1])/2),w:r2(w),h:r2(h),r:0,a:0};}
 if(!(rr>1e-6))return null;if(d.type==='circle')return {type:'circle',x:r2(a[0]),y:r2(a[1]),d:r2(2*rr)};
 if(d.type==='polygon')return {type:'polygon',x:r2(a[0]),y:r2(a[1]),d:r2(2*rr),n:SK.n,a:Math.round(Math.atan2(v[1],v[0])*180/Math.PI/15)*15};
 if(d.type==='slot')return {type:'slot',x:r2((a[0]+b[0])/2),y:r2((a[1]+b[1])/2),len:r2(r),w:N(SK.w)||6,a:r2(Math.atan2(v[1],v[0])*180/Math.PI)};
}
function centerOf(p){return p.type==='poly'?centroid(p.pts):[N(p.x),N(p.y)];}
function inPolys(pl,q){let c=false;for(const o of pl)if(inPoly(o,q))c=!c;return c;}
function addProfile(p,anker){
 p.hole=SK.profiles.some(q=>!q.hole&&inPolys(profPolys(q),centerOf(p))&&profPolys(p).every(o=>o.every(k=>inPolys(profPolys(q),k))));gc();
 SK.profiles.push(p);SK.sel=SK.profiles.length-1;SK.anker=anker?{pi:SK.sel,p:anker}:null;skGem();renderSkList();skOpt();skDraw();skHint(p.hole?'Formen ligger inde i en anden og bliver til et hul':TOUCH?'Tryk på et mål for at rette det':'');
 const k={rect:['w','h'],circle:['d'],polygon:['d'],slot:['len','w']}[p.type];if(k&&!TOUCH)skInl(SK.sel,k[0],k);
}
function finishPoly(){const d=SK.draft;SK.draft=null;skInlLuk();if(d&&d.pts.length>=3)addProfile({type:'poly',pts:d.pts.map(q=>[r2(q[0]),r2(q[1])])});else{toast('Formen skal have mindst tre punkter');skDraw();}skHint();}
function hitProfile(q,x,y){for(let i=SK.profiles.length-1;i>=0;i--){const pl=profPolys(SK.profiles[i]);if(inPolys(pl,q)||pl.some(o=>o.some((a,j)=>{const b=o[(j+1)%o.length];return segDist(q,a,b)*SK.view.s<(TOUCH?14:7);}))){gc();return i;}}gc();return -1;}
function dimGet(p,k){if(k.startsWith('seg:')){const j=+k.slice(4),a=p.pts[j],b=p.pts[(j+1)%p.pts.length];return Math.hypot(b[0]-a[0],b[1]-a[1]);}if(k.startsWith('cr:'))return N(p.cr&&p.cr[k.slice(3)]);if(k==='x'||k==='y')return Math.abs(N(p[k]));return N(p[k]);}
function dimSet(pi,k,v){
 const p=SK.profiles[pi];if(!p)return;if(k.startsWith('seg:')){if(!(v>0))return;const j=+k.slice(4),n=p.pts.length,a=p.pts[j],b=p.pts[(j+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=[(b[0]-a[0])*(v/L-1),(b[1]-a[1])*(v/L-1)],ud=[(b[0]-a[0])/L,(b[1]-a[1])/L];
  // Flyt de efterfølgende punkter med, så længe siderne står vinkelret – så bliver en ret form ved med at være ret.
  let i=(j+1)%n;const flyt=[i];for(let t=0;t<n-3;t++){const c=p.pts[i],e=p.pts[(i+1)%n],l=Math.hypot(e[0]-c[0],e[1]-c[1])||1;if(Math.abs(((e[0]-c[0])*ud[0]+(e[1]-c[1])*ud[1])/l)>0.02)break;i=(i+1)%n;flyt.push(i);}for(const q of flyt)p.pts[q]=[r2(p.pts[q][0]+d[0]),r2(p.pts[q][1]+d[1])];return;}
 if(k.startsWith('cr:')){p.cr=p.cr||{};if(v>0)p.cr[k.slice(3)]=v;else delete p.cr[k.slice(3)];return;}
 if(k==='x'||k==='y'){p[k]=r2(v*(N(p[k])<0?-1:1));return;}
 if(k==='a'||k==='r'){p[k]=v;return;}if(!(v>0))return;if(k==='n'){p.n=Math.max(3,Math.min(60,Math.round(v)));return;}
 if(p.type==='rect'&&(k==='w'||k==='h')&&!N(p.a)){const c=k==='w'?'x':'y',q=c==='x'?0:1,an=Math.abs(N(p[c]))>1e-6&&SK.anker&&SK.anker.pi===pi&&SK.anker.p;if(an&&Math.abs(Math.abs(an[q]-N(p[c]))-N(p[k])/2)<0.01){const s=Math.sign(N(p[c])-an[q])||1;p[c]=r2(an[q]+s*v/2);}else if(Math.abs(N(p[c]))>1e-6&&!SK.midt)p[c]=r2(N(p[c])-N(p[k])/2+v/2);}
 p[k]=v;
}
/* ---- skriv mål direkte på tegningen ---- */
function skInl(pi,key,liste){SK.ed={pi,key,liste:liste||[key]};const i=$('skini');$('skin').hidden=false;i.value=key==='næste'?'':talTekst(Math.round(dimGet(SK.profiles[pi],key)*1000)/1000);skInlPlads();i.focus();i.select();}
function skInlPlads(){const e=SK.ed;if(!e)return;let q;if(e.key==='næste'){const c=SK.cur&&toPX(...SK.cur.p);q=c?{x:c[0],y:c[1]-26}:null;}else q=SK.hits.find(h=>h.pi===e.pi&&h.key===e.key);if(!q)return;const w=$('skin');w.style.left=Math.max(52,Math.min(skW-52,q.x))+'px';w.style.top=Math.max(18,Math.min(skH-18,q.y))+'px';}
function skInlLuk(){if(!SK.ed)return;SK.ed=null;$('skin').hidden=true;if(document.activeElement===$('skini'))$('skini').blur();skGem();SK.anker=null;}
$('skini').addEventListener('input',e=>{const x=SK.ed,v=parseTal(e.target.value);if(!x||x.key==='næste'||!isFinite(v))return;dimSet(x.pi,x.key,v);skDraw();skVals();});
$('skini').addEventListener('blur',()=>setTimeout(()=>{if(SK.ed&&document.activeElement!==$('skini')){skInlLuk();skDraw();}},0));
$('skini').addEventListener('keydown',e=>{const x=SK.ed;if(!x)return;e.stopPropagation();
 if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();if(x.key==='næste'){const v=parseTal(e.target.value),d=SK.draft,a=d&&d.pts[d.pts.length-1],c=SK.cur&&SK.cur.p;SK.ed=null;$('skin').hidden=true;if(v>0&&a&&c){const L=Math.hypot(c[0]-a[0],c[1]-a[1])||1;d.pts.push([r2(a[0]+(c[0]-a[0])/L*v),r2(a[1]+(c[1]-a[1])/L*v)]);}skc.focus();skHint();skDraw();return;}
  const i=x.liste.indexOf(x.key),n=x.liste[i+1];if(n){const p=x.pi,l=x.liste;skInl(p,n,l);}else{skInlLuk();skDraw();skc.focus();}return;}
 if(e.key==='Escape'){e.preventDefault();SK.ed=null;$('skin').hidden=true;skGem();skDraw();skc.focus();return;}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();skInlLuk();skUndo();return;}
 if(/^[a-zæøå]$/i.test(e.key)&&!e.ctrlKey&&!e.metaKey){e.preventDefault();skInlLuk();skDraw();skKey(e);}});
/* ---- mus og fingre ---- */
const skXY=e=>{const r=skc.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
skc.addEventListener('contextmenu',e=>e.preventDefault());
skc.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault();}); // ellers tager efterfølgende museklik fokus fra målfeltet
skc.addEventListener('pointerdown',e=>{
 const [x,y]=skXY(e);SK.ptr.set(e.pointerId,[x,y]);try{skc.setPointerCapture(e.pointerId);}catch(q){}skInlLuk();
 if(SK.ptr.size===2){if(SK.draft&&SK.draft.type!=='poly')SK.draft=null;if(SK.drag){SK.profiles=JSON.parse(SK.last);SK.drag=null;}const [a,b]=[...SK.ptr.values()];SK.knib={d:Math.hypot(a[0]-b[0],a[1]-b[1]),s:SK.view.s,m:toMM((a[0]+b[0])/2,(a[1]+b[1])/2)};SK.ned=null;return;}if(SK.ptr.size>2)return;
 if(e.button===1||e.button===2||e.altKey){SK.pan={x,y,cx:SK.view.cx,cy:SK.view.cy};return;}SK.ned={x,y,t:SK.tool};
 const raw=toMM(x,y);
 const mz=TOUCH?10:4,mh=!SK.draft&&SK.hits.find(q=>Math.abs(x-q.x)<q.w/2+mz&&Math.abs(y-q.y)<q.h/2+mz);if(mh){SK.ned.mål=mh;return;}
 if(SK.tool==='select'){const i=hitProfile(raw,x,y);if(i!==SK.sel){SK.sel=i;renderSkList();skOpt();}skHint();if(i>=0)SK.drag={raw,orig:structuredClone(SK.profiles[i]),flyt:false};else SK.pan={x,y,cx:SK.view.cx,cy:SK.view.cy};skDraw();return;}
 if(SK.tool==='corner')return;const d=SK.draft,c=fang(raw,x,y,d&&d.type==='poly'?d.pts[d.pts.length-1]:null);SK.cur=c;if(SK.tool==='poly')return;if(d&&d.klik){sætB(d,c,raw);skDraw();return;}SK.draft={type:SK.tool,a:c.p,b:c.p,fri:false};skDraw();
});
skc.addEventListener('pointermove',e=>{
 const [x,y]=skXY(e);if(SK.ptr.has(e.pointerId))SK.ptr.set(e.pointerId,[x,y]);
 if(SK.knib&&SK.ptr.size===2){const [a,b]=[...SK.ptr.values()],k=SK.knib;SK.view.s=Math.max(0.05,Math.min(400,k.s*Math.hypot(a[0]-b[0],a[1]-b[1])/(k.d||1)));SK.view.cx=k.m[0]-((a[0]+b[0])/2-skW/2)/SK.view.s;SK.view.cy=k.m[1]+((a[1]+b[1])/2-skH/2)/SK.view.s;skDraw();return;}
 if(SK.pan){SK.view.cx=SK.pan.cx-(x-SK.pan.x)/SK.view.s;SK.view.cy=SK.pan.cy+(y-SK.pan.y)/SK.view.s;skDraw();return;}
 const raw=toMM(x,y),d=SK.draft;
 if(SK.drag&&SK.sel>=0){const g=SK.drag;if(!g.flyt&&SK.ned&&Math.hypot(x-SK.ned.x,y-SK.ned.y)<4)return;if(!g.flyt){g.flyt=true;skCand();}
  const p=SK.profiles[SK.sel],o=g.orig,s=skTrin()||0.001;let dx=raw[0]-g.raw[0],dy=raw[1]-g.raw[1];
  if(p.type==='poly'){dx=Math.round(dx/s)*s;dy=Math.round(dy/s)*s;p.pts=o.pts.map(q=>[r2(q[0]+dx),r2(q[1]+dy)]);}else{const m=[N(o.x)+dx,N(o.y)+dy],q=toPX(...m),c=fang(m,q[0],q[1]);p.x=r2(c.p[0]);p.y=r2(c.p[1]);}skVals();skDraw();return;}
 if(SK.ptr.size&&SK.ned&&SK.ned.mål){ // træk i et mål flytter formen; et klik retter målet
  if(SK.tool==='select'&&Math.hypot(x-SK.ned.x,y-SK.ned.y)>6){const i=SK.ned.mål.pi;SK.ned.mål=null;SK.sel=i;renderSkList();skOpt();SK.drag={raw:toMM(SK.ned.x,SK.ned.y),orig:structuredClone(SK.profiles[i]),flyt:true};skCand();}return;}
 if(SK.tool==='select'||SK.tool==='corner'){if(e.pointerType==='touch')return;const h=SK.tool==='select'&&SK.hits.find(q=>Math.abs(x-q.x)<q.w/2+4&&Math.abs(y-q.y)<q.h/2+4),hot=h?h.id:null,hp=SK.tool==='select'&&!h?hitProfile(raw,x,y):-1,hc=SK.tool==='corner'?hjVed(x,y):null,hk=hc&&hc.pi+':'+hc.ci;if(hot!==SK.hot||hp!==SK.hotP||hk!==SK.hotC){SK.hot=hot;SK.hotP=hp;SK.hotC=hk;skc.style.cursor=hot||hk?'pointer':hp>=0?'move':'default';SK.cur={p:raw};skDraw();}else{SK.cur={p:raw};const ax=akser();$('skpos').textContent=`${ax[0]||'→'} ${fmt(raw[0],2)}   ${ax[1]||'↑'} ${fmt(raw[1],2)}`;}return;}
 if(!d&&e.pointerType!=='touch'){const m=SK.hits.find(q=>Math.abs(x-q.x)<q.w/2+4&&Math.abs(y-q.y)<q.h/2+4);skc.style.cursor=m?'pointer':'crosshair';if((m?m.id:null)!==SK.hot){SK.hot=m?m.id:null;skDraw();}if(m){SK.cur=null;skDraw();return;}}
 const c=fang(raw,x,y,d&&d.type==='poly'?d.pts[d.pts.length-1]:null);SK.cur=c;if(d&&d.type!=='poly')sætB(d,c,raw);skDraw();
});
function sætB(d,c,raw){d.b=(d.type==='circle'||d.type==='polygon')&&!c.n?raw:c.p;d.fri=!!c.n;}
const hjVed=(x,y)=>{let b=null;SK.profiles.forEach((p,pi)=>{const k=cornerPts(p);if(k)k.forEach((q,ci)=>{const [a,c]=toPX(...q),d=Math.hypot(a-x,c-y);if(d<(TOUCH?24:15)&&(!b||d<b.d))b={pi,ci,d};});});return b;};
const skOp=e=>{
 const [x,y]=skXY(e),n=SK.ned;SK.ptr.delete(e.pointerId);if(SK.knib){if(!SK.ptr.size)SK.knib=null;SK.ned=null;return;}
 if(SK.pan){SK.pan=null;SK.ned=null;return;}if(!n)return;SK.ned=null;const mv=Math.hypot(x-n.x,y-n.y);
 if(n.mål){if(mv<6){SK.sel=n.mål.pi;renderSkList();skOpt();skHint();skResize();skInl(n.mål.pi,n.mål.key);}return;}
 if(SK.drag){const f=SK.drag.flyt;SK.drag=null;if(f)skGem();skDraw();return;}
 if(SK.tool==='corner'){const b=hjVed(x,y);if(b){const p=SK.profiles[b.pi];p.cr=p.cr||{};if(N(p.cr[b.ci])>0)delete p.cr[b.ci];else if(SK.r>0)p.cr[b.ci]=SK.r;SK.sel=b.pi;skGem();renderSkList();}else toast((TOUCH?'Tryk':'Klik')+' på et af hjørnerne');skDraw();return;}
 const d=SK.draft;
 if(SK.tool==='poly'){const c=fang(toMM(x,y),x,y,d?d.pts[d.pts.length-1]:null);if(!d)SK.draft={type:'poly',pts:[c.p]};else{const f=toPX(...d.pts[0]);if(d.pts.length>=3&&Math.hypot(f[0]-x,f[1]-y)<(TOUCH?22:12))return finishPoly();const l=d.pts[d.pts.length-1];if(Math.hypot(l[0]-c.p[0],l[1]-c.p[1])>1e-6)d.pts.push(c.p);}SK.cur=c;skHint();skDraw();return;}
 if(d){if(mv<6&&!d.klik){d.klik=true;skHint();skDraw();return;}if(d.klik){const raw=toMM(x,y);sætB(d,fang(raw,x,y,null),raw);}const p=draftProfile(d);SK.draft=null;if(p)addProfile(p,p.type==='rect'&&!SK.midt?d.a:null);else{skHint();skDraw();}}
};
skc.addEventListener('pointerup',skOp);skc.addEventListener('pointercancel',e=>{SK.ptr.delete(e.pointerId);SK.pan=SK.ned=SK.knib=null;if(SK.drag){SK.drag=null;skGem();}});
skc.addEventListener('pointerleave',()=>{if(!SK.ptr.size){SK.cur=null;SK.hot=null;SK.hotP=-1;skDraw();}});
skc.addEventListener('dblclick',e=>{if(SK.draft&&SK.draft.type==='poly'&&SK.draft.pts.length>=3)finishPoly();});
skc.addEventListener('wheel',e=>{e.preventDefault();const [x,y]=skXY(e),a=toMM(x,y);SK.view.s=Math.max(0.05,Math.min(400,SK.view.s*Math.exp(-e.deltaY*0.0014)));const b=toMM(x,y);SK.view.cx+=a[0]-b[0];SK.view.cy+=a[1]-b[1];skDraw();},{passive:false});
function skKey(e){
 const tag=e.target.tagName,felt=(tag==='INPUT'||tag==='SELECT')&&e.target.id!=='skini',k=e.key.toLowerCase();if(felt)return;
 if(k==='escape'){e.preventDefault();if(SK.draft){SK.draft=null;skHint();skDraw();}else if(SK.tool!=='select')setTool('select');else if(SK.sel>=0){SK.sel=-1;renderSkList();skOpt();skHint();skDraw();}return;}
 if(k==='enter'&&tag!=='BUTTON'){e.preventDefault();if(SK.draft&&SK.draft.type==='poly')finishPoly();else closeSketch(true);return;}
 if(SK.draft&&SK.draft.type==='poly'&&/^[0-9,.]$/.test(k)&&SK.cur){e.preventDefault();skInl(-1,'næste');$('skini').value=k;return;}
 if(k==='backspace'&&SK.draft&&SK.draft.type==='poly'){e.preventDefault();SK.draft.pts.pop();if(!SK.draft.pts.length)SK.draft=null;skDraw();return;}
 if((k==='delete'||k==='backspace')&&SK.sel>=0){e.preventDefault();skSlet();return;}
 if(k.startsWith('arrow')&&SK.sel>=0){e.preventDefault();const p=SK.profiles[SK.sel],s=(skTrin()||1)*(e.shiftKey?10:1),d={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,s],arrowdown:[0,-s]}[k];if(p.type==='poly')p.pts=p.pts.map(q=>[r2(q[0]+d[0]),r2(q[1]+d[1])]);else{p.x=r2(N(p.x)+d[0]);p.y=r2(N(p.y)+d[1]);}skGem();skVals();skDraw();return;}
 const t=Object.keys(ST).find(x=>ST[x][2].toLowerCase()===k);if(t&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();setTool(t);}else if(k==='?')run('help');
}
/* ---- listen til højre ---- */
function renderSkList(){
 const f=SK.f,l=$('skl'),n=SK.profiles.length;
 l.innerHTML=pHoved(ui('pencil'),`<input id="sknavn" value="${esc(f.name)}" aria-label="Navn på skitsen">`,f.plane==='F'?(f.onCurved?'På en rund flade':'På en flade'):PLN[f.plane])+`<div class="pb">${n?'':`<p class="fh stor">Vælg et værktøj foroven, og tegn på arket. Målene kan altid rettes bagefter.</p>`}${SK.profiles.map((p,i)=>{const a=i===SK.sel;return `<div class="pc ${a?'on':''}" data-pi="${i}"><button class="pch" data-h="v${i}">${ui(PI_[p.type])}<span>${PN[p.type]}${p.hole?' <em>hul</em>':''}</span><small>${esc(formTekst(p))}</small></button>${a?`<div class="pcb">${PF[p.type].map(([k,lb,en='mm',sg])=>talFelt(k,lb,p[k],{enhed:en,sg})).join('')}${p.type==='rect'?talFelt('r','Runde hjørner',p.r):''}${p.type==='poly'?'':`<h4>Midten ligger</h4><div class="g2">${talFelt('X',akser()[0]||'Vandret',p.x,{sg:1})}${talFelt('Y',akser()[1]||'Lodret',p.y,{sg:1})}</div>`}
  ${segFelt('hul','',!!p.hole,[['false','Fyldt'],['true','Hul']])}${p.type==='poly'?`<details><summary>Punkter</summary>${p.pts.map((q,j)=>`<div class="g2">${talFelt('p'+j+',0','Punkt '+(j+1),r2(q[0]),{enhed:'',sg:1})}${talFelt('p'+j+',1','',r2(q[1]),{enhed:'',sg:1})}</div>`).join('')}</details>`:''}
  <div class="acts"><button class="btn" data-h="midt">${ui('center')}I midten</button><button class="btn" data-h="kopi">${ui('copy')}Kopi</button><button class="btn rød" data-h="slet">${ui('trash')}Slet</button></div></div>`:''}</div>`;}).join('')}
  <details class="adv" ${f.plane==='F'?'hidden':''}><summary>Hvor ligger arket?</summary>${selFelt('plan','Tegnet',f.plane,[...PLANES.map(p=>[p[0],PLN[p[0]]]),...(f.frame?[['F','På en flade']]:[])])}${talFelt('off','Flyt planet',f.offset,{sg:1})}</details></div>`;
 $('sknavn').oninput=e=>{f.name=e.target.value||f.name;};
 SKP.h={slet:skSlet,midt:()=>{const p=SK.profiles[SK.sel],m=SK.flade&&SK.flade.length?centroid(outerFrom(SK.flade)):[0,0];if(p.type==='poly'){const c=centroid(p.pts);p.pts=p.pts.map(q=>[r2(q[0]-c[0]+m[0]),r2(q[1]-c[1]+m[1])]);}else{p.x=r2(m[0]);p.y=r2(m[1]);}skGem();skVals();skDraw();},kopi:()=>{const p=structuredClone(SK.profiles[SK.sel]),d=Math.max(2,Math.round(24/SK.view.s));if(p.type==='poly')p.pts=p.pts.map(q=>[r2(q[0]+d),r2(q[1]-d)]);else{p.x=r2(N(p.x)+d);p.y=r2(N(p.y)-d);}SK.profiles.push(p);SK.sel=SK.profiles.length-1;setTool('select');skGem();renderSkList();skDraw();}};
 SK.profiles.forEach((_,i)=>SKP.h['v'+i]=()=>{SK.sel=SK.sel===i?-1:i;if(SK.tool!=='select')setTool('select');renderSkList();skOpt();skHint();skDraw();});
}
const formTekst=p=>p.type==='rect'?`${fmt(N(p.w),2)} × ${fmt(N(p.h),2)}`:p.type==='circle'||p.type==='polygon'?`Ø${fmt(N(p.d),2)}`:p.type==='slot'?`${fmt(N(p.len),2)} × ${fmt(N(p.w),2)}`:pl(p.pts.length,'punkt','punkter');
function skVals(){const p=SK.profiles[SK.sel];if(!p)return;$('skl').querySelectorAll('.pc.on [data-tal]').forEach(i=>{if(document.activeElement===i)return;const k=i.dataset.f,m=/^p(\d+),(\d)$/.exec(k);i.value=talTekst(m?p.pts[m[1]]&&p.pts[m[1]][m[2]]:k==='X'?p.x:k==='Y'?p.y:p[k]);});const s=$('skl').querySelector('.pc.on small');if(s)s.textContent=formTekst(p);}
SKP.set=(k,v,slut)=>{
 if(k==='plan'){SK.f.plane=v;skRef();skFit();renderSkList();return;}if(k==='off'){SK.f.offset=v;if(slut)skRef();skDraw();return;}
 const p=SK.profiles[SK.sel];if(!p)return;const m=/^p(\d+),(\d)$/.exec(k);if(k==='hul'){p.hole=v==='true';skGem();renderSkList();skDraw();return;}
 if(m)p.pts[m[1]][m[2]]=v;else if(k==='X')p.x=v;else if(k==='Y')p.y=v;else dimSet(SK.sel,k,v);skDraw();const s=$('skl').querySelector('.pc.on small');if(s)s.textContent=formTekst(p);if(slut)skGem();};
SKP.annuller=()=>{};bindFelter($('skl'),SKP);
