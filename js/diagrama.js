/*
  Construir la subestación desde un diagrama unifilar (imagen o PDF).
  Todo corre en el navegador: el PDF se lee con pdf.js y una imagen con Tesseract.js.
  Lo que se lee del texto es una propuesta: la persona la revisa antes de construir.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
*/
(function(){
const SUB=window.SUB=window.SUB||{};
const KEY='sim3d:subestacion:top',PK='sim3d:subestacion:apply';
const DEF={nL:1,nT:1,nF:0,split:0,cap:0,capMvar:'',ali:'',src:'',p:null};
const TOP=Object.assign({},DEF);
try{const t=JSON.parse(localStorage.getItem(KEY)||'null');if(t&&typeof t==='object'){
 TOP.nL=t.nL===2?2:1;TOP.nT=t.nT===2?2:1;TOP.nF=Math.max(0,Math.min(12,Math.round(+t.nF||0)));TOP.split=t.split&&TOP.nT===2?1:0;TOP.cap=t.cap?1:0;
 TOP.capMvar=String(t.capMvar||'').slice(0,20);TOP.ali=t.ali==='rec'?'rec':t.ali==='int'?'int':'';TOP.src=String(t.src||'').slice(0,80);
 if(t.p&&typeof t.p==='object')TOP.p=t.p;}}catch(e){}
SUB.TOP=TOP;
const $=id=>document.getElementById(id);
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fk=v=>String(v).replace('.',',');

/* ---------- detección en el texto del diagrama ---------- */
const HVO=[69,138,230],MVO=[13.8,24.9,34.5];
const near=(v,L)=>L.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const nn=s=>parseFloat(String(s).replace(',','.'));
function norm(t){return String(t||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u00a0\t]/g,' ').replace(/[–—]/g,'-');}
function snip(t,i,len){const a=Math.max(0,i-18),b=Math.min(t.length,i+len+18);return (a?'…':'')+t.slice(a,b).replace(/\s+/g,' ').trim()+(b<t.length?'…':'');}
function detect(raw){
 const t=norm(raw),F=[],out={};
 const find=(re,fn)=>{re.lastIndex=0;let m;while((m=re.exec(t)))fn(m);};
 // tensiones
 const kv=[];
 find(/(\d{2,3}(?:[.,]\d)?)\s*\/\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*K\s?V\b/g,m=>{kv.push({v:nn(m[1]),i:m.index,l:m[0].length},{v:nn(m[2]),i:m.index,l:m[0].length});});
 find(/(\d{1,3}(?:[.,]\d{1,2})?)\s*K\s?V\b/g,m=>kv.push({v:nn(m[1]),i:m.index,l:m[0].length}));
 const hv=kv.filter(k=>k.v>=60&&k.v<=250),mv=kv.filter(k=>k.v>=10&&k.v<45);
 const top=L=>{const c={};L.forEach(k=>c[k.v]=(c[k.v]||0)+1);return L.slice().sort((a,b)=>c[b.v]-c[a.v]||b.v-a.v)[0];};
 if(hv.length){const k=top(hv),o=near(k.v,HVO);out.vat=o;F.push({k:'vat',t:'Tensión primaria',v:fk(o)+' kV'+(o!==k.v?' (leí '+fk(k.v)+' kV, la más cercana que maneja el simulador)':''),e:snip(t,k.i,k.l)});}
 if(mv.length){const k=top(mv),o=near(k.v,MVO);out.vmt=o;F.push({k:'vmt',t:'Tensión secundaria',v:fk(o)+' kV'+(o!==k.v?' (leí '+fk(k.v)+' kV, la más cercana que maneja el simulador)':''),e:snip(t,k.i,k.l)});}
 // potencia del transformador: el valor más alto de cada grupo (ONAN/ONAF)
 const mva=[];find(/(\d{1,3}(?:[.,]\d{1,2})?)((?:\s*\/\s*\d{1,3}(?:[.,]\d{1,2})?){0,2})\s*MVA\b/g,m=>{const vs=[m[1],...(m[2].match(/\d{1,3}(?:[.,]\d{1,2})?/g)||[])].map(nn);mva.push({v:Math.max(...vs),i:m.index,l:m[0].length});});
 if(mva.length){const k=top(mva);out.mva=Math.min(100,Math.max(2.5,k.v));F.push({k:'mva',t:'Potencia de cada transformador',v:fk(k.v)+' MVA',e:snip(t,k.i,k.l)});}
 find(/\b(?:Z|IMPEDANCIA|UK|VCC|Z%)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*%/g,m=>{if(out.z==null){const v=nn(m[1]);if(v>=3&&v<=20){out.z=Math.min(14,Math.max(6,v));F.push({k:'z',t:'Impedancia',v:fk(v)+' %',e:snip(t,m.index,m[0].length)});}}});
 // etiquetas de interruptores 52-XX#
 const b52={};find(/\b52\s*[-_ ]?\s*([A-Z]{1,3})\s*[-_ ]?\s*(\d{1,3})\b/g,m=>{(b52[m[1]]=b52[m[1]]||new Set()).add(m[2]);});
 const cnt=ps=>ps.reduce((a,p)=>a+(b52[p]?b52[p].size:0),0);
 // transformadores
 const tr=new Set();let trI=-1,trL=0;find(/\b(?:TR|TX|TRAFO|TRANSFORMADOR(?:\s+DE\s+POTENCIA)?|T)\s*[-#N°O.]*\s*([1-4])\b(?!\s*[/:]\s*\d)/g,m=>{tr.add(m[1]);if(trI<0){trI=m.index;trL=m[0].length;}});
 let nT=Math.max(tr.size,cnt(['T','TR']));
 if(!nT&&mva.length)nT=Math.min(2,new Set(mva.map(k=>k.i)).size);
 if(nT){out.nT=Math.min(2,nT);F.push({k:'nT',t:'Transformadores',v:String(nT)+(nT>2?' (el simulador arma hasta 2)':''),e:trI>=0?snip(t,trI,trL):'por las placas de potencia en MVA'});}
 // alimentadores
 const fd=new Set();let fI=-1,fL=0;find(/\b(?:ALIM(?:ENTADOR)?|CIRC(?:UITO)?|FEEDER|FDR|SALIDA)\s*[-#N°O.:]*\s*([A-Z]?\d{1,3}[A-Z]?)\b/g,m=>{fd.add(m[1]);if(fI<0){fI=m.index;fL=m[0].length;}});
 const nF=Math.max(fd.size,cnt(['F','A','AL','C','S']));
 if(nF){out.nF=Math.min(12,nF);F.push({k:'nF',t:'Alimentadores',v:String(nF)+(nF>12?' (el simulador cuenta hasta 12)':''),e:fI>=0?snip(t,fI,fL):'por los interruptores 52 de salida'});}
 // líneas de entrada
 const ln=new Set();let lI=-1,lL=0;find(/\b(?:LINEA(?:\s+DE\s+TRANSMISION)?|L\.\s?T\.|LT)\s*[-#N°O.:]*\s*([A-Z]?\d{1,4})\b/g,m=>{ln.add(m[1]);if(lI<0){lI=m.index;lL=m[0].length;}});
 const nL=Math.max(ln.size,cnt(['L']));
 if(nL){out.nL=Math.min(2,nL);F.push({k:'nL',t:'Líneas de entrada',v:String(nL)+(nL>2?' (el simulador arma hasta 2)':''),e:lI>=0?snip(t,lI,lL):'por los interruptores 52 de línea'});}
 // barra partida
 find(/\b(ENLACE|ACOPLE|ACOPLAMIENTO|BUS\s*TIE|TIE|SECCIONADOR\s+DE\s+BARRA|BARRA\s+(?:1|2|A|B|I|II)\b)/g,m=>{if(out.split==null){out.split=1;F.push({k:'split',t:'Barra de media tensión',v:'partida, con enlace',e:snip(t,m.index,m[0].length)});}});
 if(out.split==null&&cnt(['E','AC','ACO','BT','ENL'])){out.split=1;F.push({k:'split',t:'Barra de media tensión',v:'partida, con enlace',e:'por un interruptor 52 de enlace'});}
 // banco de capacitores
 find(/\b(CAPACITOR(?:ES)?|BANCO\s+DE\s+CAP\w*|BC\s*-?\s*\d|\d+(?:[.,]\d+)?\s*MVAR)\b/g,m=>{if(out.cap==null){out.cap=1;const mv=/(\d+(?:[.,]\d+)?)\s*MVAR/.exec(t);if(mv)out.capMvar=fk(nn(mv[1]))+' Mvar';F.push({k:'cap',t:'Banco de capacitores',v:'sí'+(out.capMvar?', '+out.capMvar:''),e:snip(t,m.index,m[0].length)});}});
 // reconectadores
 let rc=0,rI=-1;find(/\b(RECONECTADOR(?:ES)?|RECLOSER|REC\s*-\s*\d)\b/g,m=>{rc++;if(rI<0)rI=m.index;});
 if(rc&&!cnt(['F','A','AL','C','S'])){out.ali='rec';F.push({k:'ali',t:'Equipo de cada alimentador',v:'reconectador',e:snip(t,rI,12)});}
 else if(cnt(['F','A','AL','C','S'])){out.ali='int';F.push({k:'ali',t:'Equipo de cada alimentador',v:'interruptor con relé',e:'por los interruptores 52 de salida'});}
 // relés que aparecen (solo como nota)
 const rel=[];[['87T','87T'],['87','87'],['50/51N','50/51N'],['50/51','50/51'],['51N','51N'],['79','79'],['63','63 Buchholz'],['86','86']].forEach(([c,n])=>{if(new RegExp('(^|[^\\d/])'+c.replace('/','\\/')+'(?![\\d/])').test(t)&&!rel.some(r=>r.startsWith(c)))rel.push(n);});
 if(rel.length)F.push({k:'rel',t:'Protecciones que aparecen',v:rel.join(', '),e:'solo como referencia; no cambian la lista'});
 return{out,F};
}
SUB.dgmDetect=detect;

/* ---------- unifilar que se va a construir ---------- */
function svgTop(o){
 const nL=o.nL,nT=o.nT,nF=Math.max(1,o.nF),W=340,fx=i=>nF===1?W/2:30+i*(W-60)/(nF-1),tx=k=>nT===1?W/2:[W*.3,W*.7][k],lx=l=>nL===1?(nT===2&&nL===1?tx(0):W/2):[W*.3,W*.7][l];
 const hvbus=nL!==nT;let y=14,s='';
 const brk=(x,y,lab)=>`<rect x="${x-7}" y="${y-7}" width="14" height="14" rx="2" class="bk"/>`+(lab?`<text x="${x+11}" y="${y+4}" class="lb">${lab}</text>`:'');
 const L=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
 for(let l=0;l<nL;l++){const x=lx(l);s+=`<text x="${x}" y="${y}" text-anchor="middle" class="lb">Línea ${l+1} · ${fk(o.vat)} kV</text>`+L(x,y+4,x,hvbus?44:58);}
 if(hvbus){const xs=[...Array(nL)].map((_,l)=>lx(l)).concat([...Array(nT)].map((_,k)=>tx(k)));s+=`<line x1="${Math.min(...xs)-16}" y1="44" x2="${Math.max(...xs)+16}" y2="44" class="bus"/>`;for(let k=0;k<nT;k++)s+=L(tx(k),44,tx(k),58);}
 for(let k=0;k<nT;k++){const x=tx(k);s+=brk(x,66,k?'':'52')+L(x,73,x,90)+`<circle cx="${x}" cy="100" r="11" class="tr"/><circle cx="${x}" cy="114" r="11" class="tr"/>`+`<text x="${x+16}" y="111" class="lb">${fk(o.mva)} MVA</text>`+L(x,125,x,136)+brk(x,144,'')+L(x,151,x,166);}
 const by=166;
 if(o.split&&nT===2){s+=`<line x1="14" y1="${by}" x2="${W/2-14}" y2="${by}" class="bus"/><line x1="${W/2+14}" y1="${by}" x2="${W-14}" y2="${by}" class="bus"/>`+brk(W/2,by,'');s+=`<text x="${W/2}" y="${by-12}" text-anchor="middle" class="lb">enlace</text>`;}
 else s+=`<line x1="14" y1="${by}" x2="${W-14}" y2="${by}" class="bus"/>`;
 s+=`<text x="14" y="${by-8}" class="lb">${fk(o.vmt)} kV</text>`;
 const rec=o.ali==='rec';
 for(let i=0;i<nF;i++){const x=fx(i);if(o.split&&nT===2&&Math.abs(x-W/2)<16)continue;s+=L(x,by,x,by+14)+(rec?`<circle cx="${x}" cy="${by+21}" r="7" class="bk"/>`:brk(x,by+21,''))+L(x,by+28,x,by+44)+`<path d="M${x-4} ${by+40}l4 6 4-6" class="ar"/>`+(nF<=8||i%2===0?`<text x="${x}" y="${by+58}" text-anchor="middle" class="lb">${i+1}</text>`:'');}
 if(o.cap){const x=W-14;s+=L(x,by,x,by+16)+`<line x1="${x-8}" y1="${by+18}" x2="${x+8}" y2="${by+18}"/><line x1="${x-8}" y1="${by+23}" x2="${x+8}" y2="${by+23}"/><text x="${x}" y="${by-8}" text-anchor="end" class="lb">capacitores</text>`;}
 return `<svg viewBox="0 0 ${W} ${by+66}" class="dsvg" role="img" aria-label="Unifilar que se va a construir">${s}</svg>`;
}

/* ---------- estado de la ventana ---------- */
let txt='',how='',fname='',pdf=null,pageN=1,imgEl=null,form=null;
function cur(){const P=(window.Engine&&Engine.params&&Engine.params())||{};const p=TOP.p||{};
 return{vat:p.vat||P.vat||138,vmt:p.vmt||P.vmt||34.5,mva:p.mva?p.mva/TOP.nT:(P.mva||25),z:p.z||P.z||10,nL:TOP.nL,nT:TOP.nT,nF:TOP.nF||P.n||4,split:TOP.split,cap:TOP.cap,capMvar:TOP.capMvar,ali:TOP.ali||'int'};}
function readForm(){const g=id=>$(id);const o={vat:+g('dg_vat').value,vmt:+g('dg_vmt').value,mva:Math.min(100,Math.max(2.5,nn(g('dg_mva').value)||25)),z:Math.min(14,Math.max(6,nn(g('dg_z').value)||10)),
 nL:+g('dg_nL').value,nT:+g('dg_nT').value,nF:Math.min(12,Math.max(1,Math.round(+g('dg_nF').value||1))),split:g('dg_split').checked?1:0,cap:g('dg_cap').checked?1:0,capMvar:g('dg_mvar').value.trim().slice(0,20),ali:g('dg_ali').value};
 if(o.nT!==2)o.split=0;return o;}
function fill(o){const g=id=>$(id);g('dg_vat').value=o.vat;g('dg_vmt').value=o.vmt;g('dg_mva').value=fk(o.mva);g('dg_z').value=fk(o.z);g('dg_nL').value=o.nL;g('dg_nT').value=o.nT;g('dg_nF').value=o.nF;
 g('dg_split').checked=!!o.split;g('dg_cap').checked=!!o.cap;g('dg_mvar').value=o.capMvar||'';g('dg_ali').value=o.ali||'int';draw();}
function draw(){const o=readForm();$('dg_split').disabled=o.nT!==2;$('dg_splitL').style.opacity=o.nT===2?1:.5;$('dg_mvarL').hidden=!o.cap;
 $('dgSvg').innerHTML=svgTop(o);
 const notes=[];if(o.nF>6)notes.push(`El 3D dibuja 6 alimentadores; la cotización cuenta los ${o.nF}.`);
 if(o.nT===2)notes.push('La simulación de fallas trata los dos transformadores como uno equivalente en paralelo; el 3D y la cotización llevan los dos.');
 if(o.nL!==o.nT)notes.push('Como no hay una línea por transformador, se agrega una barra de alta tensión.');
 $('dgNotes').innerHTML=notes.map(n=>`<li>${esc(n)}</li>`).join('');}
function status(m,cls){const e=$('dgStat');e.textContent=m;e.className='dstat'+(cls?' '+cls:'');}

/* ---------- carga de librerías bajo demanda ---------- */
const libs={};
function lib(src,glob){if(window[glob])return Promise.resolve(window[glob]);if(libs[src])return libs[src];
 return libs[src]=new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=()=>window[glob]?ok(window[glob]):ko(new Error('sin '+glob));s.onerror=()=>{libs[src]=null;ko(new Error('no cargó'));};document.head.appendChild(s);});}
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
async function pdfLib(){const L=await lib(PDFJS+'pdf.min.js','pdfjsLib');
 // el "worker" se carga como script normal y pdf.js lo corre en la misma página (funciona aunque no se permitan workers de otro sitio)
 if(!window.pdfjsWorker){try{await lib(PDFJS+'pdf.worker.min.js','pdfjsWorker');}catch(e){}}
 L.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';return L;}

/* ---------- abrir archivo ---------- */
async function open(file){
 if(!file)return;fname=file.name||'diagrama';txt='';how='';pdf=null;imgEl=null;$('dgText').value='';$('dgFound').innerHTML='';$('dgOcr').hidden=true;$('dgPages').hidden=true;
 const isPdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(fname);
 $('dgView').innerHTML='';$('dgViewBox').hidden=false;
 if(isPdf){status('Abriendo el PDF…');
  try{const L=await pdfLib();const buf=await file.arrayBuffer();pdf=await L.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;
   if(pdf.numPages>1){$('dgPages').hidden=false;$('dgPage').innerHTML=[...Array(pdf.numPages)].map((_,i)=>`<option value="${i+1}">Página ${i+1}</option>`).join('');}
   await showPage(1);}
  catch(e){status('No pude abrir el PDF en este navegador. Prueba con una captura o foto del diagrama, o escribe los datos abajo.','bad');}}
 else{const url=URL.createObjectURL(file);const im=new Image();im.onload=()=>{imgEl=im;$('dgView').appendChild(im);status('Imagen cargada. Una imagen no trae texto: toca "Leer el texto de la imagen" o escribe los datos abajo.');$('dgOcr').hidden=false;};
  im.onerror=()=>status('No pude abrir esa imagen. Usa JPG, PNG o PDF.','bad');im.alt='Diagrama cargado';im.src=url;}
}
async function showPage(n){pageN=n;status('Dibujando la página '+n+'…');
 const pg=await pdf.getPage(n),vp0=pg.getViewport({scale:1}),sc=Math.min(3,2400/Math.max(vp0.width,vp0.height)),vp=pg.getViewport({scale:sc});
 const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
 await pg.render({canvasContext:cx,viewport:vp}).promise;$('dgView').innerHTML='';$('dgView').appendChild(cv);imgEl=cv;
 const tc=await pg.getTextContent();let lines=[],lastY=null;tc.items.forEach(it=>{const y=Math.round(it.transform[5]);if(lastY===null||Math.abs(y-lastY)>3)lines.push('');lines[lines.length-1]+=(lines[lines.length-1]?' ':'')+it.str;lastY=y;});
 const t=lines.join('\n').trim();
 if(t.replace(/\s/g,'').length>=15){txt=t;how='pdf';$('dgText').value=t;status('Leí el texto del PDF. Revisa abajo lo que encontré.','ok');$('dgOcr').hidden=true;run();}
 else{status('Este PDF no trae texto (parece escaneado). Toca "Leer el texto de la imagen" o escribe los datos abajo.');$('dgOcr').hidden=false;}}

/* ---------- lectura de imagen (OCR) ---------- */
const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
async function ocr(){if(!imgEl)return;const b=$('dgOcrBtn');b.disabled=true;status('Descargando el lector de imágenes (unos 5 MB la primera vez)…');
 try{const T=await lib(TESS,'Tesseract');
  // agrandar y pasar a gris: los textos de un unifilar son pequeños
  const w0=imgEl.naturalWidth||imgEl.width,h0=imgEl.naturalHeight||imgEl.height,k=Math.min(3,Math.max(1,2600/Math.max(w0,h0)));
  const cv=document.createElement('canvas');cv.width=Math.round(w0*k);cv.height=Math.round(h0*k);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.filter='grayscale(1) contrast(1.4)';cx.drawImage(imgEl,0,0,cv.width,cv.height);
  const r=await T.recognize(cv,'spa',{logger:m=>{if(m&&m.status==='recognizing text')status('Leyendo la imagen… '+Math.round((m.progress||0)*100)+' %');else if(m&&m.status)status('Preparando el lector…');}});
  const t=(r&&r.data&&r.data.text||'').trim();txt=t;how='ocr';$('dgText').value=t;
  status(t?'Leí el texto de la imagen. La lectura de imágenes se equivoca a veces: revisa abajo antes de construir.':'No encontré texto en la imagen. Escribe los datos abajo.',t?'ok':'bad');run();}
 catch(e){status('No pude usar el lector de imágenes aquí. En la vista previa de Claude no se pueden descargar sus datos; en tu página de GitHub sí. Mientras, escribe o pega el texto del diagrama abajo.','bad');}
 b.disabled=false;}

/* ---------- mostrar lo encontrado y llenar la revisión ---------- */
function run(){const t=$('dgText').value;const {out,F}=detect(t);
 $('dgFound').innerHTML=F.length?`<p class="dsub">Encontré ${F.length} ${F.length===1?'dato':'datos'} en el texto${how==='ocr'?' leído de la imagen':how==='pdf'?' del PDF':''}. Lo que no encontré queda como estaba.</p><ul class="dfl">`+F.map(f=>`<li><b>${esc(f.t)}:</b> ${esc(f.v)}<small>${esc(f.e)}</small></li>`).join('')+'</ul>'
  :'<p class="dsub">No encontré datos reconocibles en el texto. Puedes escribir en el cuadro de texto, por ejemplo "138/34,5 kV 25 MVA, alimentadores 1 al 6", o ajustar la revisión a mano.</p>';
 const o=Object.assign(readForm(),out);fill(o);}

/* ---------- construir ---------- */
function build(){const o=readForm();
 const T={nL:o.nL,nT:o.nT,nF:o.nF,split:o.split,cap:o.cap,capMvar:o.capMvar,ali:o.ali,src:fname||'datos escritos a mano',p:{vat:o.vat,vmt:o.vmt,mva:o.mva*o.nT,z:o.z,n:Math.min(6,o.nF)}};
 try{localStorage.setItem(KEY,JSON.stringify(T));localStorage.setItem(PK,JSON.stringify(T.p));if(SUB.pre&&SUB.pre.opt)SUB.pre.opt({ali:o.ali});}
 catch(e){status('No pude guardar en este navegador, así que no puedo reconstruir la escena.','bad');return;}
 status('Construyendo…','ok');noHash();setTimeout(()=>location.reload(),60);}
function noHash(){try{if(location.hash==='#unifilar')history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
function reset(){try{localStorage.removeItem(KEY);localStorage.setItem(PK,JSON.stringify({vat:138,vmt:34.5,mva:25,z:10,n:4}));}catch(e){}noHash();location.reload();}

/* ---------- abrir y cerrar la ventana ---------- */
function show(){const d=$('dgm');d.hidden=false;document.body.classList.add('dgon');fill(cur());$('dgClose').focus();}
function hide(){$('dgm').hidden=true;document.body.classList.remove('dgon');noHash();}
function banner(){const e=$('dgBanner');if(!e)return;if(!TOP.src){e.hidden=true;return;}
 const n=TOP.nF||(((window.Engine&&Engine.params&&Engine.params())||{}).n);e.hidden=false;
 e.querySelector('span').textContent=`Armada desde tu diagrama (${TOP.src}): ${TOP.nL===2?'2 líneas':'1 línea'}, ${TOP.nT===2?'2 transformadores':'1 transformador'}, ${n} ${n===1?'alimentador':'alimentadores'}${TOP.split?', barra partida':''}${TOP.cap?', banco de capacitores':''}.`+(TOP.nF>6?` El 3D dibuja 6 alimentadores; la cotización cuenta los ${TOP.nF}.`:'');}
SUB.dgmBanner=banner;

function wire(){if(!$('dgm'))return;
 document.querySelectorAll('[data-dgm]').forEach(b=>b.addEventListener('click',show));
 $('dgClose').addEventListener('click',hide);$('dgm').addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
 $('dgFile').addEventListener('change',e=>open(e.target.files[0]));
 $('dgPage').addEventListener('change',e=>showPage(+e.target.value).catch(()=>status('No pude dibujar esa página.','bad')));
 $('dgOcrBtn').addEventListener('click',ocr);
 $('dgRun').addEventListener('click',()=>{how=how||'texto';run();});
 $('dgForm').addEventListener('input',draw);$('dgForm').addEventListener('change',draw);
 $('dgBuild').addEventListener('click',build);$('dgReset').addEventListener('click',reset);
 $('dgZin').addEventListener('click',()=>zoom(1.4));$('dgZout').addEventListener('click',()=>zoom(1/1.4));
 // los escenarios del simulador no deben deshacer lo que se armó desde el diagrama
 const lc=$('liveChips');if(lc)lc.addEventListener('click',e=>{if(TOP.src&&TOP.p&&e.target.closest('.chip'))setTimeout(()=>window.Engine&&Engine.apply&&Engine.apply(TOP.p),0);});
 banner();}
let zf=1;function zoom(k){zf=Math.min(6,Math.max(1,zf*k));const v=$('dgView');v.style.setProperty('--zf',zf);}

function after(){wire();
 // valores pendientes de una construcción: se aplican cuando el simulador ya arrancó
 let p=null;try{p=JSON.parse(localStorage.getItem(PK)||'null');localStorage.removeItem(PK);}catch(e){}
 if(p&&window.Engine&&Engine.apply){const v={};['vat','vmt','mva','z','n'].forEach(k=>{if(typeof p[k]==='number'&&isFinite(p[k]))v[k]=p[k];});Engine.apply(v);}
 if(location.hash==='#unifilar')show();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(after,0));else setTimeout(after,0);
})();
