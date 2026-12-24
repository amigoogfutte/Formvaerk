/* ---------- 3D-visning ---------- */
const cv=$('cv'),vp=$('vp');
const V=(a)=>new THREE.Vector3(a[0],a[1],a[2]);
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.localClippingEnabled=true;renderer.autoClear=false;
renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(32,1,0.5,50000);camera.up.set(0,0,1);camera.position.set(150,-190,130);
const controls=new OrbitControls(camera,cv);controls.enableDamping=!rolig();controls.dampingFactor=0.14;controls.screenSpacePanning=true;controls.zoomToCursor=true;controls.rotateSpeed=0.9;
{const pm=new THREE.PMREMGenerator(renderer),rs=new RoomEnvironment();scene.environment=pm.fromScene(rs,0.04).texture;scene.environmentRotation.set(Math.PI/2,0,0);scene.environmentIntensity=0.62;rs.dispose&&rs.dispose();pm.dispose();}
const lampe=new THREE.DirectionalLight(0xffffff,0.7);lampe.position.set(0.4,0.5,1);camera.add(lampe);scene.add(camera);
const sol=new THREE.DirectionalLight(0xffffff,1.15);sol.castShadow=true;sol.shadow.mapSize.set(2048,2048);sol.shadow.radius=6;sol.shadow.bias=-0.0006;scene.add(sol);scene.add(sol.target);
const matSkygge=new THREE.ShadowMaterial({opacity:0.2,depthWrite:false});const bund=new THREE.Mesh(new THREE.PlaneGeometry(1,1),matSkygge);bund.receiveShadow=true;bund.renderOrder=-2;scene.add(bund);
/* gitter: tegnes i en shader, så det er skarpt tæt på og toner ud i det fjerne uden flimmer */
const gitU={uC:{value:new THREE.Vector3()},uR:{value:400},uInk:{value:new THREE.Color(0x5b6673)},uA:{value:0.5},uX:{value:new THREE.Color(0xe0483a)},uY:{value:new THREE.Color(0x3aa757)}};
const gitter=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:gitU,transparent:true,depthWrite:false,side:THREE.DoubleSide,
 vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`varying vec3 vP;uniform vec3 uC,uInk,uX,uY;uniform float uR,uA;
 float net(vec2 p,float s){vec2 c=p/s,d=fwidth(c);vec2 a=abs(fract(c-.5)-.5)/max(d,vec2(1e-6));float l=1.-min(min(a.x,a.y),1.);return l*clamp(1.-max(d.x,d.y)*2.2,0.,1.);}
 float akse(float v){return 1.-min(abs(v)/max(fwidth(v)*1.1,1e-6),1.);}
 void main(){float f=1.-smoothstep(uR*.25,uR,distance(vP.xy,uC.xy));float a=max(net(vP.xy,1.)*.22,max(net(vP.xy,10.)*.55,net(vP.xy,100.)*.9))*uA;vec3 c=uInk;
  float ax=akse(vP.y),ay=akse(vP.x);c=mix(c,uX,ax);c=mix(c,uY,ay);a=max(a,max(ax,ay)*.85);gl_FragColor=vec4(c,a*f);
  #include <colorspace_fragment>
 }`}));
gitter.renderOrder=-1;gitter.position.z=-0.02;scene.add(gitter);
/* de tre grundplaner – vises når man vælger, hvor der skal tegnes */
const PLG={XY:{r:[0,0,0],c:0x4c8dff},XZ:{r:[Math.PI/2,0,0],c:0x3aa757},YZ:{r:[0,Math.PI/2,0],c:0xe0483a}};
const planG=new THREE.Group();planG.visible=false;scene.add(planG);
for(const [k,p] of Object.entries(PLG)){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:p.c,transparent:true,opacity:0.14,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));m.rotation.set(...p.r,'YXZ');m.userData.plan=k;
 const e=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:p.c,toneMapped:false}));m.add(e);planG.add(m);}

const clip=new THREE.Plane(new THREE.Vector3(-1,0,0),0);
const matBody=new THREE.MeshPhysicalMaterial({color:FARVE,metalness:0,roughness:0.46,clearcoat:0.3,clearcoatRoughness:0.42,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
// Snitfladen skraveres som på en teknisk tegning.
const matBack=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,toneMapped:false});
matBack.onBeforeCompile=s=>{s.uniforms.pr={value:renderer.getPixelRatio()};s.fragmentShader='uniform float pr;\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat hs=abs(fract((gl_FragCoord.x+gl_FragCoord.y)/(9.*pr))-.5)*9.*pr*.7071;gl_FragColor=vec4(mix(vec3(.78,.25,.0),vec3(1.,.69,.45),smoothstep(.45*pr,.45*pr+1.,hs)),1.);').replace('#include <colorspace_fragment>','');};
const matEdge=new THREE.LineBasicMaterial({color:0x1d2329,transparent:true,opacity:0.62,toneMapped:false});
const bodyG=new THREE.Group();scene.add(bodyG);
let bodyMesh=null,lastMesh=null,bodyVisible=true,GR=null,EL=null,edgePts=null;
function setLook(){matBody.color.set(P&&P.color||FARVE);const met=P&&P.look==='metal';matBody.metalness=met?0.85:0;matBody.roughness=met?0.34:0.46;matBody.clearcoat=met?0:0.3;dirty();}
function geomFrom(mesh){
 const np=mesh.numProp,vq=mesh.vertProperties,n=vq.length/np;let pos;
 if(np===3)pos=new Float32Array(vq);else{pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=vq[i*np];pos[i*3+1]=vq[i*np+1];pos[i*3+2]=vq[i*np+2];}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.triVerts),1));return g;
}
function disposeGroup(g){g.traverse(o=>{if(o.geometry)o.geometry.dispose();});g.clear();}
// Skarpe kanter til de sorte streger. Hårfine trekanter har en upålidelig retning og låner den af naboen.
function skarpeKanter(pos,idx,grader){
 const nv=pos.length/3,nt=idx.length/3,w=new Uint32Array(nv),m=new Map();for(let i=0;i<nv;i++){const k=Math.round(pos[i*3]*2e4)+'_'+Math.round(pos[i*3+1]*2e4)+'_'+Math.round(pos[i*3+2]*2e4),h=m.get(k);if(h===undefined){m.set(k,i);w[i]=i;}else w[i]=h;}
 const nr=new Float32Array(nt*3),tynd=new Uint8Array(nt),lang=new Uint8Array(nt),E=new Map();
 for(let t=0;t<nt;t++){const a=w[idx[t*3]],b=w[idx[t*3+1]],c=w[idx[t*3+2]];if(a===b||b===c||c===a){tynd[t]=2;continue;}
  const ux=pos[b*3]-pos[a*3],uy=pos[b*3+1]-pos[a*3+1],uz=pos[b*3+2]-pos[a*3+2],vx=pos[c*3]-pos[a*3],vy=pos[c*3+1]-pos[a*3+1],vz=pos[c*3+2]-pos[a*3+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=Math.hypot(x,y,z)||1e-12;nr[t*3]=x/l;nr[t*3+1]=y/l;nr[t*3+2]=z/l;
  const L=[Math.hypot(ux,uy,uz),Math.hypot(vx-ux,vy-uy,vz-uz),Math.hypot(vx,vy,vz)],k=L[0]>=L[1]&&L[0]>=L[2]?0:L[1]>=L[2]?1:2;lang[t]=k;if(l/L[k]<0.03)tynd[t]=1;
  [[a,b],[b,c],[c,a]].forEach(([p,q],i)=>{const e=p<q?p*nv+q:q*nv+p,o=E.get(e);if(o)o.push(t,i);else E.set(e,[t,i]);});}
 const nabo=new Int32Array(nt*3).fill(-1);for(const o of E.values())if(o.length===4){nabo[o[0]*3+o[1]]=o[2];nabo[o[2]*3+o[3]]=o[0];}
 const lån=(t,n)=>{nr[t*3]=nr[n*3];nr[t*3+1]=nr[n*3+1];nr[t*3+2]=nr[n*3+2];tynd[t]=3;};
 for(let g=0;g<60;g++){let n=0;const kø=[];for(let t=0;t<nt;t++)if(tynd[t]===1)kø.push(t);if(!kø.length)break;
  for(const t of kø){const x=nabo[t*3+lang[t]];if(x>=0&&!tynd[x]){lån(t,x);n++;}}
  if(!n)for(const t of kø)for(let k=0;k<3;k++){const x=nabo[t*3+k];if(x>=0&&!tynd[x]){lån(t,x);n++;break;}}
  for(const t of kø)if(tynd[t]===3)tynd[t]=0;if(!n)break;}
 const co=Math.cos(grader*Math.PI/180),ud=[];for(const [e,o] of E){if(o.length===4){const a=o[0]*3,b=o[2]*3;if(nr[a]*nr[b]+nr[a+1]*nr[b+1]+nr[a+2]*nr[b+2]>co)continue;}else if(o.length>4)continue;const q=e%nv,p=(e-q)/nv;ud.push(pos[p*3],pos[p*3+1],pos[p*3+2],pos[q*3],pos[q*3+1],pos[q*3+2]);}
 return new Float32Array(ud);
}
function setBody(mesh){
 disposeGroup(bodyG);bodyMesh=null;lastMesh=null;GR=null;EL=null;edgePts=null;
 if(!mesh){bund.visible=false;return dirty();}
 const g=geomFrom(mesh);lastMesh={pos:g.attributes.position.array,idx:g.index.array};
 const sm=toCreasedNormals(g,Math.PI/7);
 bodyMesh=new THREE.Mesh(sm,matBody);bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;bodyG.add(bodyMesh);
 const bk=new THREE.Mesh(sm,matBack);bodyG.add(bk);
 const eg=new THREE.BufferGeometry();edgePts=skarpeKanter(lastMesh.pos,lastMesh.idx,22);eg.setAttribute('position',new THREE.BufferAttribute(edgePts,3));if(!edgePts.length)edgePts=null;bodyG.add(new THREE.LineSegments(eg,matEdge));g.dispose();
 bodyG.visible=bodyVisible;setLook();
 // sol, skygge og bund følger emnets størrelse
 const b=R.info.bb,c=[0,1,2].map(i=>(b.min[i]+b.max[i])/2),r=Math.max(5,Math.hypot(...[0,1,2].map(i=>b.max[i]-b.min[i]))/2);
 sol.position.set(c[0]-r*1.1,c[1]-r*1.3,c[2]+r*3.2);sol.target.position.set(...c);sol.target.updateMatrixWorld();
 const sc=sol.shadow.camera,e=r*2.1;sc.left=-e;sc.right=e;sc.top=e;sc.bottom=-e;sc.near=r*0.5;sc.far=r*7;sc.updateProjectionMatrix();sol.shadow.normalBias=r*0.004;
 bund.visible=SET.skygge&&bodyVisible;bund.scale.setScalar(r*8);bund.position.set(c[0],c[1],b.min[2]-r*0.0008-0.01);
 renderer.shadowMap.needsUpdate=true;dirty();
}
/* linjer i fast tykkelse (pixels) til alt, der er valgt eller peges på */
const LM={};function lineMat(col,w,dash){const k=col+'|'+w+'|'+(dash||0);return LM[k]||(LM[k]=new LineMaterial({color:col,linewidth:w,depthTest:false,transparent:true,toneMapped:false,dashed:!!dash,dashSize:dash||1,gapSize:(dash||1)*0.7}));}
function tyk(pts,col,w=2.4,dash=0,depth=false){const g=new LineGeometry();g.setPositions(pts.flat());let m=lineMat(col,w,dash);if(depth){m=LM['d'+col+w]||(LM['d'+col+w]=new LineMaterial({color:col,linewidth:w,toneMapped:false,transparent:true}));}const l=new Line2(g,m);if(dash)l.computeLineDistances();l.renderOrder=9;return l;}
const ACC=0xff7a1a,BLÅ=0x3d8bff,RØD=0xe5483a;

const ghostG=new THREE.Group();scene.add(ghostG);
const matGhost={join:new THREE.MeshBasicMaterial({color:ACC,transparent:true,opacity:0.2,depthWrite:false,toneMapped:false}),cut:new THREE.MeshBasicMaterial({color:RØD,transparent:true,opacity:0.2,depthWrite:false,depthTest:false,toneMapped:false})};
const matGhostE={join:new THREE.LineBasicMaterial({color:ACC,transparent:true,opacity:0.9,toneMapped:false}),cut:new THREE.LineBasicMaterial({color:RØD,transparent:true,opacity:0.75,depthTest:false,toneMapped:false})};
function setGhost(mesh,op){disposeGroup(ghostG);if(!mesh)return;const k=op==='cut'?'cut':'join',g=geomFrom(mesh);const m=new THREE.Mesh(g,matGhost[k]);m.renderOrder=5;ghostG.add(m);const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,22),matGhostE[k]);e.renderOrder=6;ghostG.add(e);}
const skG=new THREE.Group();scene.add(skG);
const matSkF=new THREE.MeshBasicMaterial({color:BLÅ,transparent:true,opacity:0.16,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),matSkFh=matSkF.clone();matSkFh.color.set(ACC);matSkFh.opacity=0.2;
const planM=f=>{const b=sketchBasis(f);return new THREE.Matrix4().makeBasis(V(b.u),V(b.v),V(b.n)).setPosition(...b.o);};
// Flade med huller ud fra polygoner (mod uret = form, med uret = hul)
function polyMesh(loops,mtx,mat){const g=new THREE.Group(),v=q=>new THREE.Vector2(q[0],q[1]);for(const o of loops.filter(l=>area2(l)>0)){const sh=new THREE.Shape(o.map(v));for(const h of loops.filter(l=>area2(l)<0&&inPoly(o,l[0])))sh.holes.push(new THREE.Path(h.map(v)));const ge=new THREE.ShapeGeometry(sh);ge.applyMatrix4(mtx);g.add(new THREE.Mesh(ge,mat));}return g;}
function setSketchLines(list){
 disposeGroup(skG);if(!SET_VIS.skitser)return;
 for(const {pl,f,hl} of list){const m=planM(f);skG.add(polyMesh(pl,m,hl?matSkFh:matSkF));
  for(const q of pl)skG.add(tyk([...q,q[0]].map(p=>p2w(f.plane,p[0],p[1],N(f.offset),f.frame)),hl?ACC:BLÅ,1.8,0,true));}
}
const SET_VIS={skitser:true,planer:false};

/* ---- tegneløkke ---- */
let needs=true;const dirty=()=>{needs=true};
controls.addEventListener('change',()=>{dirty();if(HOV.key)hoverOff();});
controls.addEventListener('start',()=>{ANI=null;vp.classList.add('drejer')});controls.addEventListener('end',()=>vp.classList.remove('drejer'));
let vw=1,vh=1;
function resize(){const w=vp.clientWidth,h=vp.clientHeight;if(!w||!h)return;vw=w;vh=h;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();frit();sætOff();draw();}
// På telefon ligger panelet oven på visningen. Så rykkes billedet, så emnet står midt i den frie plads.
const OFF={x:0,y:0,mx:0,my:0};
function frit(){let x=0,y=0;if(smal()&&!SK.open){const p=$('panel'),s=$('side'),e=s.classList.contains('op')?s:p.classList.contains('vis')?p:null;if(e){if(matchMedia('(max-height:480px) and (min-width:560px)').matches)x=e.offsetWidth/2;else y=(e.classList.contains('min')?58:e.offsetHeight)/2;}}OFF.mx=x;OFF.my=y;if(rolig()){OFF.x=x;OFF.y=y;sætOff();}dirty();}
function sætOff(){if(OFF.x||OFF.y)camera.setViewOffset(vw,vh,OFF.x,OFF.y,vw,vh);else if(camera.view&&camera.view.enabled)camera.clearViewOffset();}
function stepOff(){const dx=OFF.mx-OFF.x,dy=OFF.my-OFF.y;if(!dx&&!dy)return;const f=Math.abs(dx)+Math.abs(dy)<1;OFF.x=f?OFF.mx:OFF.x+dx*.24;OFF.y=f?OFF.my:OFF.y+dy*.24;sætOff();dirty();}
function draw(){needs=false;
 const d=camera.position.distanceTo(controls.target);gitU.uC.value.copy(controls.target);gitU.uR.value=Math.max(60,d*2.6);gitter.position.x=controls.target.x;gitter.position.y=controls.target.y;gitter.scale.setScalar(gitU.uR.value*2.1);
 gzSkala();renderer.setViewport(0,0,vw,vh);renderer.clear();renderer.render(scene,camera);drawCube();placeLabels();}
function bounds(){if(R.info&&bodyVisible){const b=R.info.bb;return new THREE.Box3(V(b.min),V(b.max));}
 if(R.skl&&R.skl.length){const b=new THREE.Box3();for(const {pl,f} of R.skl)for(const q of pl)for(const p of q)b.expandByPoint(V(p2w(f.plane,p[0],p[1],N(f.offset),f.frame)));if(!b.isEmpty())return b;}
 return new THREE.Box3(V([-40,-40,0]),V([40,40,30]));}
const mmPrPx=(pt)=>{const d=pt?camera.position.distanceTo(pt):camera.position.distanceTo(controls.target);return 2*d*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/vh;};
let ANI=null;
function flyTil(pos,mål,ms=420){if(rolig()||ms<=0||document.hidden){camera.position.copy(pos);controls.target.copy(mål);ANI=null;controls.update();dirty();return;}ANI={p0:camera.position.clone(),t0:controls.target.clone(),p1:pos.clone(),t1:mål.clone(),s:performance.now(),ms};dirty();}
function stepAni(){const a=ANI,k=Math.min(1,(performance.now()-a.s)/a.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
 const t=a.t0.clone().lerp(a.t1,e),d0=a.p0.clone().sub(a.t0),d1=a.p1.clone().sub(a.t1),r=d0.length()*(1-e)+d1.length()*e,q=new THREE.Quaternion().setFromUnitVectors(d0.clone().normalize(),d1.clone().normalize()),qi=new THREE.Quaternion().slerp(q,e);
 controls.target.copy(t);camera.position.copy(t).add(d0.normalize().applyQuaternion(qi).multiplyScalar(r));if(k>=1){camera.position.copy(a.p1);controls.target.copy(a.t1);ANI=null;}dirty();}
function view(dir,ms){
 const b=bounds(),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3()),r=Math.max(4,s.length()/2);
 const d=(dir?V(dir):camera.position.clone().sub(controls.target)).normalize(),hf=THREE.MathUtils.degToRad(camera.fov/2),fh=Math.max(.3,1-2*OFF.my/vh),fw=Math.max(.3,1-2*OFF.mx/vw),smf=Math.min(Math.atan(Math.tan(hf)*fh),Math.atan(Math.tan(hf)*camera.aspect*fw));
 const dist=r/Math.sin(smf)*1.12;camera.near=Math.max(0.05,dist/800);camera.far=dist*60;camera.updateProjectionMatrix();flyTil(c.clone().addScaledVector(d,dist),c,ms);
}
// Når emnet er vokset ud af billedet, zoomes der ud, så det hele kan ses igen.
function måskeTilpas(){if(!R.info||SK.open||GZ.drag)return;const b=bounds(),x0=0,y0=0,x1=vw-2*OFF.mx,y1=vh-2*OFF.my;camera.updateMatrixWorld();
 for(let i=0;i<8;i++){const s=skærm(new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z));if(s[2]>1||s[0]<x0||s[0]>x1||s[1]<y0||s[1]>y1){view(null);return;}}}
const VIEWS={top:[0,-0.0002,1],bund:[0,-0.0002,-1],front:[0,-1,0],bag:[0,1,0],right:[1,0,0],left:[-1,0,0],iso:[0.82,-1.15,0.86]};

/* ---- visningsterning ---- */
const cubeS=new THREE.Scene(),cubeC=new THREE.OrthographicCamera(-1.18,1.18,1.18,-1.18,0.1,20);cubeC.up.set(0,0,1);
const cubeM=new THREE.Mesh(new THREE.BoxGeometry(1.16,1.16,1.16),Array.from({length:6},()=>new THREE.MeshBasicMaterial({toneMapped:false})));cubeS.add(cubeM);
const cubeE=new THREE.LineSegments(new THREE.EdgesGeometry(cubeM.geometry),new THREE.LineBasicMaterial({toneMapped:false}));cubeS.add(cubeE);
const cubeAx=[[[1,0,0],0xe0483a],[[0,1,0],0x3aa757],[[0,0,1],0x4c8dff]].map(([d,c])=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V([-.62,-.62,-.62]),V([-.62,-.62,-.62]).addScaledVector(V(d),1.62)]),new THREE.LineBasicMaterial({color:c,toneMapped:false}));cubeS.add(l);return l;});
let CUBE=108,cubeHov=null;
function malTerning(){
 const st=getComputedStyle(document.documentElement),ink=st.getPropertyValue('--cube-ink').trim()||'#333',bg=st.getPropertyValue('--cube').trim()||'#fff';
 [['HØJRE',-Math.PI/2],['VENSTRE',Math.PI/2],['BAG',Math.PI],['FRONT',0],['TOP',0],['BUND',0]].forEach(([t,rot],i)=>{const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,192,192);g.translate(96,96);g.rotate(rot===undefined?0:rot);g.fillStyle=ink;g.font=`600 ${t.length>5?36:44}px Geist,system-ui`;g.textAlign='center';g.textBaseline='middle';g.fillText(t,0,4);
  const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=4;const m=cubeM.material[i];m.map&&m.map.dispose();m.map=x;m.needsUpdate=true;});
 cubeE.material.color.set(ink);cubeE.material.transparent=true;cubeE.material.opacity=.35;dirty();
}
function drawCube(){if(!CUBE||vp.classList.contains('uden-terning'))return;const d=camera.position.clone().sub(controls.target).normalize();cubeC.position.copy(d.multiplyScalar(6));cubeC.lookAt(0,0,0);cubeC.updateMatrixWorld();
 cubeM.material.forEach((m,i)=>m.color.set(cubeHov===i?0xffb27a:0xffffff));
 const kx=vk.offsetLeft,ky=vh-vk.offsetTop-CUBE;renderer.setViewport(kx,ky,CUBE,CUBE);renderer.setScissor(kx,ky,CUBE,CUBE);renderer.setScissorTest(true);renderer.clearDepth();renderer.render(cubeS,cubeC);renderer.setScissorTest(false);}
const vk=$('vkube');
function cubePick(e){const r=vk.getBoundingClientRect(),rc=new THREE.Raycaster();rc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),cubeC);return rc.intersectObject(cubeM,false)[0]||null;}
function drejKamera(dx,dy){const o=camera.position.clone().sub(controls.target),r=o.length();let th=Math.atan2(o.y,o.x),ph=Math.acos(THREE.MathUtils.clamp(o.z/r,-1,1));th-=dx*0.012;ph=THREE.MathUtils.clamp(ph-dy*0.012,0.001,Math.PI-0.001);camera.position.set(controls.target.x+r*Math.sin(ph)*Math.cos(th),controls.target.y+r*Math.sin(ph)*Math.sin(th),controls.target.z+r*Math.cos(ph));controls.update();dirty();}
let kd=null;
vk.addEventListener('pointerdown',e=>{kd={x:e.clientX,y:e.clientY,m:false};vk.setPointerCapture(e.pointerId);ANI=null;e.preventDefault();});
vk.addEventListener('pointermove',e=>{if(kd){const dx=e.clientX-kd.x,dy=e.clientY-kd.y;if(!kd.m&&Math.hypot(dx,dy)<4)return;kd.m=true;kd.x=e.clientX;kd.y=e.clientY;drejKamera(dx,dy);return;}
 const h=cubePick(e),i=h?h.face.materialIndex:null;if(i!==cubeHov){cubeHov=i;vk.style.cursor=h?'pointer':'grab';dirty();}});
vk.addEventListener('pointerleave',()=>{cubeHov=null;dirty();});
vk.addEventListener('pointerup',e=>{const k=kd;kd=null;if(!k||k.m)return;const h=cubePick(e);if(!h)return;const p=h.point.toArray().map(c=>Math.abs(c)>0.36?Math.sign(c):0);if(p[0]===0&&p[1]===0)p[1]=-0.0002;view(p);});

/* ---- snit ---- */
const SEC={on:false,ax:'x',pos:500,flip:false};
function applySection(){
 const on=SEC.on&&!!R.info,planes=on?[clip]:[];
 [matBody,matBack,matEdge].forEach(m=>{if(m.clippingPlanes!==planes){m.clippingPlanes=planes;m.needsUpdate=true;}});matBody.clipShadows=true;matBack.visible=on;
 if(on){const b=R.info.bb,k={x:0,y:1,z:2}[SEC.ax],lo=b.min[k],hi=b.max[k],p=lo+(hi-lo)*SEC.pos/1000,n=new THREE.Vector3();n.setComponent(k,SEC.flip?1:-1);clip.normal.copy(n);clip.constant=SEC.flip?-p:p;$('secv').textContent=fmt(p,1)+' mm';}
 renderer.shadowMap.needsUpdate=true;dirty();
}
matBack.visible=false;

/* ---- mål ---- */
const mG=new THREE.Group();scene.add(mG);const ray=new THREE.Raycaster();
const ndc=e=>{const r=cv.getBoundingClientRect();return new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);};
const skærm=p=>{const q=(p.isVector3?p.clone():V(p)).project(camera);return [(q.x+1)/2*vw,(1-q.y)/2*vh,q.z];};
const lokal=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
const kugle=(p,col,px=5)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,18,12),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true,toneMapped:false}));m.position.copy(p);m.scale.setScalar(px*mmPrPx(p));m.renderOrder=10;m.userData.px=px;return m;};
// Punkt til måling: nærmeste hjørne inden for 14 pixels, ellers punktet på fladen.
function målPunkt(e){const h=rayHit(e);const [mx,my]=lokal(e);let best=null;
 if(edgePts)for(let i=0;i<edgePts.length;i+=3){const p=new THREE.Vector3(edgePts[i],edgePts[i+1],edgePts[i+2]),s=skærm(p),d=Math.hypot(s[0]-mx,s[1]-my);if(d<14&&s[2]<1&&(!best||d<best.d-0.01)){if(h&&camera.position.distanceTo(p)>h.distance+mmPrPx(h.point)*30)continue;best={d,p};}}
 return best?{p:best.p,fang:true}:h?{p:h.point.clone(),fang:false}:null;}
function drawMeasure(hov){
 disposeGroup(mG);for(const p of MS.pts)mG.add(kugle(p,ACC,5));if(hov)mG.add(kugle(hov.p,hov.fang?ACC:0xffffff,hov.fang?6:4));
 const e2=MS.pts.length===2?MS.pts[1]:MS.pts.length===1&&hov?hov.p:null;if(e2){const a=MS.pts[0];mG.add(tyk([a.toArray(),e2.toArray()],ACC,2.4));
  if(MS.pts.length===2){const c1=[e2.x,a.y,a.z],c2=[e2.x,e2.y,a.z];[[a.toArray(),c1,0xe0483a],[c1,c2,0x3aa757],[c2,e2.toArray(),0x4c8dff]].forEach(([p,q,c])=>{if(Math.hypot(...v3.sub(p,q))>1e-4)mG.add(tyk([p,q],c,1.4));});}}
 dirty();
}

/* ---- flader på emnet: trekanter samles i de flader, man ser ---- */
function grupper(){
 if(GR||!lastMesh)return GR;const {pos,idx}=lastMesh,nt=idx.length/3,P3=i=>[pos[i*3],pos[i*3+1],pos[i*3+2]];
 const nr=new Array(nt),ar=new Float64Array(nt),hø=new Float64Array(nt);
 for(let t=0;t<nt;t++){const A=P3(idx[t*3]),B=P3(idx[t*3+1]),C=P3(idx[t*3+2]),c=v3.cross(v3.sub(B,A),v3.sub(C,A)),l=Math.hypot(...c);nr[t]=l>1e-14?[c[0]/l,c[1]/l,c[2]/l]:[0,0,0];ar[t]=l/2;hø[t]=l/Math.max(Math.hypot(...v3.sub(B,A)),Math.hypot(...v3.sub(C,A)),Math.hypot(...v3.sub(C,B)),1e-12);}
 const nv=pos.length/3,ed=new Map(),par=[];
 for(let t=0;t<nt;t++)for(let k=0;k<3;k++){const a=idx[t*3+k],b=idx[t*3+(k+1)%3],o=idx[t*3+(k+2)%3],key=Math.min(a,b)*nv+Math.max(a,b),e=ed.get(key);if(e){par.push([e[0],t,e[1],o,a,b]);ed.delete(key);}else ed.set(key,[t,o]);}
 const uf=n=>{const p=Int32Array.from({length:n},(_,i)=>i);const find=i=>{while(p[i]!==i){p[i]=p[p[i]];i=p[i];}return i;};return {find,join:(a,b)=>{a=find(a);b=find(b);if(a!==b)p[a]=b;}};};
 const u1=uf(nt),split=t=>hø[t]<0.012;
 const spl=new Map();
 for(const [a,b,oa,ob,va] of par){if(split(a)||split(b)){for(const [s,x] of [[a,b],[b,a]])if(split(s)&&!split(x)){const d=v3.dot(nr[s],nr[x]),q=spl.get(s);if(!q||d>q[1])spl.set(s,[x,d]);}continue;}
  const big=ar[a]>=ar[b],n=big?nr[a]:nr[b],o=P3(big?ob:oa);if(v3.dot(nr[a],nr[b])>0.9&&Math.abs(v3.dot(v3.sub(o,P3(va)),n))<0.004)u1.join(a,b);}
 for(const [s,[x]] of spl)u1.join(s,x);
 const G1=new Map();for(let t=0;t<nt;t++){const r=u1.find(t);let g=G1.get(r);if(!g)G1.set(r,g={id:G1.size,a:0,n:[0,0,0],tris:[]});g.a+=ar[t];for(let i=0;i<3;i++)g.n[i]+=nr[t][i]*ar[t];g.tris.push(t);}
 const L1=[...G1.values()];L1.forEach(g=>g.n=v3.norm(g.n));
 const sm=new Map();for(const [a,b,,,va,vb] of par){const ga=G1.get(u1.find(a)),gb=G1.get(u1.find(b));if(ga===gb||v3.dot(ga.n,gb.n)<0.9)continue;const k=Math.min(ga.id,gb.id)*L1.length+Math.max(ga.id,gb.id),q=sm.get(k)||[ga,gb,0];q[2]+=Math.hypot(...v3.sub(P3(va),P3(vb)));sm.set(k,q);}
 // To flader hører til samme runding, når de er næsten lige brede på tværs af den fælles kant.
 const u2=uf(L1.length);for(const [ga,gb,l] of sm.values()){if(l<1e-9)continue;const f=(ga.a/l)/(gb.a/l||1e-12);if(f>0.3&&f<3.4)u2.join(ga.id,gb.id);}
 const G2=new Map();for(const g of L1){const r=u2.find(g.id);let h=G2.get(r);if(!h)G2.set(r,h={tris:[],n:g.n,dele:0,a:0});h.tris.push(...g.tris);h.dele++;h.a+=g.a;}
 const af=new Array(nt);let i=0;for(const h of G2.values()){h.i=i++;h.rund=h.dele>2;for(const t of h.tris)af[t]=h;}
 return GR={af,alle:[...G2.values()]};
}
function gruppeGeo(h){const {pos,idx}=lastMesh,a=new Float32Array(h.tris.length*9);let o=0;for(const t of h.tris)for(let k=0;k<3;k++){const i=idx[t*3+k]*3;a[o++]=pos[i];a[o++]=pos[i+1];a[o++]=pos[i+2];}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(a,3));return g;}
function rayHit(e){ray.setFromCamera(ndc(e),camera);if(!bodyMesh||!bodyG.visible)return null;const hs=ray.intersectObject(bodyMesh,false);if(!SEC.on)return hs[0]||null;return hs.find(h=>clip.distanceToPoint(h.point)>=0)||null;}
