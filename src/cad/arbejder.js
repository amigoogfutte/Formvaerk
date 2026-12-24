/* Kører i sin egen tråd, så tegningen kan bruges, mens filen laves. */
let KP=null;
async function kerne(){
 const r=await fetch('lib/occt/occt-5.28.0.bin');if(!r.ok)throw new Error('CAD-kernen kunne ikke hentes ('+r.status+')');
 let b=new Uint8Array(await r.arrayBuffer());
 // Nogle servere pakker selv filen ud undervejs. Derfor kigges der på indholdet og ikke på navnet.
 if(b[0]===0x1f&&b[1]===0x8b){if(typeof DecompressionStream==='undefined')throw new Error('gammel');b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());}
 const K=await OcctKernel.init({wasm:b});return K;
}
const spørg=new Map();let nr=0;
const hent=(id,hvad)=>new Promise(ok=>{const n=++nr;spørg.set(n,ok);postMessage({t:'hent',n,id,hvad});});
let sidst={nøgle:null,krop:null,noter:[]};
onmessage=async({data:m})=>{
 if(m.t==='svar'){const f=spørg.get(m.n);spørg.delete(m.n);f&&f(m.maske);return;}
 if(m.t==='varm'){try{await(KP=KP||kerne());}catch(e){KP=null;}return;}
 try{
  postMessage({t:'trin',hvad:'Gør CAD-delen klar'});const K=await(KP=KP||kerne()),log=console.log;console.log=()=>{};
  try{
   const {fmt,valg}=m;
   if(sidst.nøgle!==m.nøgle){K.releaseAll();sidst={nøgle:null};const skitse=(fmt==='dxf'||fmt==='svg')&&valg.visning.startsWith('s:');
    if(!skitse){const B=lavBygger(K),r=await B.byg(m.features,m.trin,hent,(p,n)=>postMessage({t:'trin',hvad:n,p}));if(!r.krop)throw new Error('tomt');sidst={nøgle:m.nøgle,krop:r.krop,noter:r.noter};}}
   postMessage({t:'trin',hvad:'Skriver filen',p:1});let d;const krop=sidst.krop;
   if(fmt==='step'||fmt==='step203')d=stepFil(K,krop,{...valg,udgave:fmt==='step203'?'AP203':'AP214'});
   else if(fmt==='brep')d=K.toBREP(krop);
   else{const L=tegning(K,krop,valg.visning,m.features);if(!L.length)throw new Error('tegning');d=fmt==='svg'?svgTegning(L,valg.navn):dxfTegning(L);}
   postMessage({t:'klar',data:d,noter:sidst.noter||[]});
  }finally{console.log=log;}
 }catch(e){const s=String(e&&e.message||e);if(/gammel|kernen|WebAssembly|compile|memory|table index/i.test(s))KP=null;sidst={nøgle:null};postMessage({t:'fejl',fejl:s});}
};
