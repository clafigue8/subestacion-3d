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
const tx=(v,n)=>String(v==null?'':v).replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,n);
try{const t=JSON.parse(localStorage.getItem(KEY)||'null');if(t&&typeof t==='object'){
 TOP.nL=t.nL===2?2:1;TOP.nT=t.nT===2?2:1;TOP.nF=Math.max(0,Math.min(12,Math.round(+t.nF||0)));TOP.split=t.split&&TOP.nT===2?1:0;TOP.cap=t.cap?1:0;
 TOP.capMvar=tx(t.capMvar,20);TOP.ali=t.ali==='rec'?'rec':t.ali==='int'?'int':'';TOP.src=tx(t.src,80);
 if(t.p&&typeof t.p==='object')TOP.p=t.p;
 const arr=(a,m,n)=>Array.isArray(a)?a.slice(0,m).map(v=>tx(v,n)):[];
 TOP.names=arr(t.names,12,12);TOP.tn=arr(t.tn,2,12);TOP.bn=arr(t.bn,4,12);TOP.tie=tx(t.tie,12);TOP.tieOpen=t.tieOpen?1:0;TOP.name=tx(t.name,40);
 if(TOP.split&&t.n1!=null)TOP.n1=Math.max(0,Math.min(TOP.nF,Math.round(+t.n1||0)));
 TOP.trf=t.trf?1:0;
 if(t.gen&&+t.gen.mw>0)TOP.gen={mw:Math.min(500,+t.gen.mw),name:tx(t.gen.name,12)||'G',bus:t.gen.bus===2&&TOP.split?2:1};
 TOP.aux=Array.isArray(t.aux)?t.aux.slice(0,2).map((a,k)=>({spec:tx(a&&a.spec,60),bus:TOP.split&&a&&(a.bus===1||a.bus===2)?a.bus:k+1})):[];
 TOP.oos=Array.isArray(t.oos)?[...new Set(t.oos.map(v=>Math.round(+v)).filter(v=>v>=0&&v<TOP.nF))]:[];
 TOP.oosT=TOP.trf&&Array.isArray(t.oosT)?[!!t.oosT[0],!!t.oosT[1]]:[];
 TOP.tts=TOP.trf?arr(t.tts,2,12):[];
 TOP.notes=arr(t.notes,4,140);
 TOP.fixes=arr(t.fixes,8,160);
 TOP.tb=TOP.trf?arr(t.tb,2,12):[];TOP.no24=TOP.trf&&Array.isArray(t.no24)?[...new Set(t.no24.map(v=>Math.round(+v)).filter(v=>v>=0&&v<TOP.nF))]:[];TOP.tp=Math.max(0,Math.min(2,Math.round(+t.tp||0)));
 const num=a=>Array.isArray(a)?a.slice(0,12).map(v=>typeof v==='number'&&v>=0&&v<=1?v:null):[];
 TOP.lay=t.lay&&typeof t.lay==='object'?{p:num(t.lay.p),f:num(t.lay.f),t:num(t.lay.t),a:num(t.lay.a),tt:num(t.lay.tt),g:typeof t.lay.g==='number'?t.lay.g:null,tie:typeof t.lay.tie==='number'?t.lay.tie:null}:null;}}catch(e){}
SUB.TOP=TOP;
const $=id=>document.getElementById(id);
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fk=v=>String(v).replace('.',',');

/* ---------- detección en el texto del diagrama ---------- */
const HVO=[69,138,230],MVO=[13.8,24.9,34.5];
const near=(v,L)=>L.reduce((a,b)=>Math.abs(b-v)<Math.abs(a-v)?b:a);
const nn=s=>parseFloat(String(s).replace(',','.'));
const LK={S:'5',O:'0',I:'1',L:'1'};
function fixNum(m){if(!/\d/.test(m)&&!/^[SO]{2}$/.test(m))return m;
 // una letra junto al número que imita suele ser el mismo trazo leído dos veces (5S0O → 50); si no, se cambia por su número
 let r='';for(let i=0;i<m.length;i++){const c=m[i];if(/\d/.test(c)){r+=c;continue;}const d=LK[c];if((m[i-1]===d)||(m[i+1]===d))continue;r+=d;}return r;}
function norm(t){return String(t||'').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u00a0\t]/g,' ').replace(/[–—]/g,'-')
 // errores típicos de la lectura de imágenes delante de unidades: SOMVA → 50MVA, 3OMW → 30MW
 .replace(/\b([0-9SOIL]{1,5})(?=\s?(?:MVA|MW|KVA)\b)/g,fixNum);}
function snip(t,i,len){const a=Math.max(0,i-18),b=Math.min(t.length,i+len+18);return (a?'…':'')+t.slice(a,b).replace(/\s+/g,' ').trim()+(b<t.length?'…':'');}
const key=s=>norm(s).replace(/[^A-Z0-9]/g,'');
const NOTE=/ACTUALMENTE|ENLAZAD|ENERGIZAD|POR MEDIO|FUERA DE SERVICIO|PROVISIONAL|TEMPORAL|NOTA/;
/* pos: palabras con su posición horizontal (0 a 1), si se conocen */
function detect(raw,pos){
 const t=norm(raw),F=[],out={},ex={};
 const find=(re,fn)=>{re.lastIndex=0;let m;while((m=re.exec(t)))fn(m);};
 const P=(pos||[]).map(w=>({k:key(w.s),x:w.x,y:w.y})).filter(w=>w.k);
 const xOf=(name,ys)=>{let k=key(name),c=P.filter(w=>w.k===k||(k.length>=3&&w.k.includes(k)));if(!c.length){k=key(String(name).trim().split(/\s+/)[0]);if(k.length>=3)c=P.filter(w=>w.k===k);}if(!c.length)return null;
  if(ys!=null)c.sort((a,b)=>Math.abs(a.y-ys)-Math.abs(b.y-ys));return c[0].x;};
 // tensiones
 const kv=[];
 find(/(\d{2,3}(?:[.,]\d)?)\s*\/\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*K\s?V\b/g,m=>{kv.push({v:nn(m[1]),i:m.index,l:m[0].length},{v:nn(m[2]),i:m.index,l:m[0].length});});
 find(/(\d{1,3}(?:[.,]\d{1,2})?)\s*K\s?V\b(?!\s*\/\s*\d{2,3}\s*V)/g,m=>kv.push({v:nn(m[1]),i:m.index,l:m[0].length}));
 const hv=kv.filter(k=>k.v>=60&&k.v<=250),mv=kv.filter(k=>k.v>=10&&k.v<45);
 const top=L=>{const c={};L.forEach(k=>c[k.v]=(c[k.v]||0)+1);return L.slice().sort((a,b)=>c[b.v]-c[a.v]||b.v-a.v)[0];};
 if(hv.length){const k=top(hv),o=near(k.v,HVO);out.vat=o;F.push({k:'vat',t:'Tensión primaria',v:fk(o)+' kV'+(o!==k.v?' (leí '+fk(k.v)+' kV, la más cercana que maneja el simulador)':''),e:snip(t,k.i,k.l)});}
 if(mv.length){const k=top(mv),o=near(k.v,MVO);out.vmt=o;F.push({k:'vmt',t:'Tensión secundaria',v:fk(o)+' kV'+(o!==k.v?' (leí '+fk(k.v)+' kV, la más cercana que maneja el simulador)':''),e:snip(t,k.i,k.l)});}
 // potencia del transformador: el valor más alto de cada grupo (ONAN/ONAF)
 const mva=[];find(/(\d{1,3}(?:[.,]\d{1,2})?)((?:\s*\/\s*\d{1,3}(?:[.,]\d{1,2})?){0,2})\s*MVA\b/g,m=>{const vs=[m[1],...(m[2].match(/\d{1,3}(?:[.,]\d{1,2})?/g)||[])].map(nn);mva.push({v:Math.max(...vs),i:m.index,l:m[0].length});});
 if(mva.length){const k=top(mva);out.mva=Math.min(100,Math.max(2.5,k.v));F.push({k:'mva',t:'Potencia de cada transformador',v:fk(k.v)+' MVA'+(k.v>100?' (el simulador llega a 100 MVA)':''),e:snip(t,k.i,k.l)});}
 find(/\b(?:Z|IMPEDANCIA|UK|VCC|Z%)\s*[:=]?\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*%/g,m=>{if(out.z==null){const v=nn(m[1]);if(v>=3&&v<=20){out.z=Math.min(14,Math.max(6,v));F.push({k:'z',t:'Impedancia',v:fk(v)+' %',e:snip(t,m.index,m[0].length)});}}});
 // nombre de la subestación
 find(/\bSUBESTACION\s+(?!ELECTRICA\b)([A-Z][A-Z ]{2,28}?)(?=\s*(?:\(|\n|$|\d|-))/g,m=>{if(!ex.name){ex.name=m[1].trim().replace(/\b\w/g,c=>c).replace(/\B\w+/g,w=>w.toLowerCase());F.push({k:'name',t:'Subestación',v:ex.name,e:snip(t,m.index,m[0].length)});}});
 // etiquetas de interruptores 52-XX#
 const b52={};find(/\b52\s*[-_ ]?\s*([A-Z]{1,3})\s*[-_ ]?\s*(\d{1,3})\b/g,m=>{(b52[m[1]]=b52[m[1]]||new Set()).add(m[2]);});
 const cnt=ps=>ps.reduce((a,p)=>a+(b52[p]?b52[p].size:0),0);
 // transformadores: nombres T1 a T4 o códigos como T551
 const tr=new Set(),tnm=[];let trI=-1,trL=0;
 find(/\b(?:TR|TX|TRAFO|TRANSFORMADOR(?:\s+DE\s+POTENCIA)?|T)\s*[-#N°O.]*\s*([1-4])\b(?!\s*[/:]\s*\d)/g,m=>{tr.add(m[1]);if(trI<0){trI=m.index;trL=m[0].length;}});
 find(/\bT\s?-?(\d{3,4})\b(?![.,]\d|\s*K\s?V)/g,m=>{const n='T'+m[1];if(!tnm.includes(n))tnm.push(n);if(trI<0){trI=m.index;trL=m[0].length;}});
 let nT=Math.max(tr.size,tnm.length,cnt(['T','TR']));if(tnm.length){const m=new RegExp('\\bT\\s?-?'+tnm[0].slice(1)+'\\b').exec(t);if(m){trI=m.index;trL=m[0].length;}}
 if(!nT&&mva.length)nT=Math.min(2,new Set(mva.map(k=>k.i)).size);
 if(tnm.length){const xs=tnm.map(n=>[n,xOf(n)]);if(xs.every(a=>a[1]!=null))xs.sort((a,b)=>a[1]-b[1]);ex.tn=xs.map(a=>a[0]).slice(0,2);ex.tnx=xs.map(a=>a[1]);}
 if(nT){out.nT=Math.min(2,nT);F.push({k:'nT',t:'Transformadores',v:String(nT)+(ex.tn?' ('+ex.tn.join(' y ')+')':'')+(nT>2?' (el simulador arma hasta 2)':''),e:trI>=0?snip(t,trI,trL):'por las placas de potencia en MVA'});}
 // líneas de entrada
 const ln=new Set();let lI=-1,lL=0;find(/\b(?:LINEA(?:\s+DE\s+TRANSMISION)?|L\.\s?T\.|LT)\s*[-#N°O.:]*\s*([A-Z]?\d{1,4})\b/g,m=>{ln.add(m[1]);if(lI<0){lI=m.index;lL=m[0].length;}});
 let hacia=0,hI=-1;find(/\b(?:HACIA|DESDE|DE LA|VIENE DE)\s+(?:LA\s+)?(?:S\/?E\s+\w+\s+)?\d{2,3}\s*K\s?V\b/g,m=>{hacia++;if(hI<0)hI=m.index;});
 const nL=Math.max(ln.size,cnt(['L']),hacia);
 if(nL){out.nL=Math.min(2,nL);F.push({k:'nL',t:'Líneas de entrada',v:String(nL)+(nL>2?' (el simulador arma hasta 2)':''),e:lI>=0?snip(t,lI,lL):hI>=0?snip(t,hI,16):'por los interruptores 52 de línea'});}
 // barras con nombre (B205, B206...)
 const bus=[];find(/\bB\s?-?(\d{3})\b/g,m=>{const n='B'+m[1];if(!bus.includes(n))bus.push(n);});
 bus.sort();const mainB=bus.slice(0,2),transB=bus.slice(2);
 if(mainB.length){const xs=mainB.map(n=>[n,xOf(n)]);if(xs.every(a=>a[1]!=null))xs.sort((a,b)=>a[1]-b[1]);ex.bn=xs.map(a=>a[0]);ex.bnx=xs.map(a=>a[1]);}
 // nombres de las barras de transferencia: la suya, o la de la barra principal + 2 si el diagrama sigue esa regla (B205 → B207)
 if(ex.bn&&transB.length){const num=n=>+n.slice(1),rule=ex.bn.some(b=>transB.includes('B'+(num(b)+2)));
  ex.tb=ex.bn.map(b=>{const c='B'+(num(b)+2);if(transB.includes(c))return c;if(rule){ex.tbGuess=(ex.tbGuess||[]).concat(c);return c;}return '';});
  if(!rule&&transB.length===ex.bn.length)ex.tb=transB.slice();}
 // transformadores de potencial sobre la barra (TP's)
 {const tp=[];find(/\bT\s?P\s?'?\s?S\b/g,m=>tp.push(m.index));if(tp.length&&P.length){ex.tpx=P.filter(w=>/^TP'?S$/.test(w.k)).map(w=>w.x).slice(0,2);}
  if(tp.length)F.push({k:'tp',t:'Transformadores de potencial en la barra',v:String(Math.max(1,(ex.tpx||[]).length)),e:snip(t,tp[0],5)});}
 // barras de transferencia: seccionadores 25 (by-pass) o el texto
 let c25=0;find(/\b25\s?(?:L|B|LB)?\s?\d{1,3}\b/g,()=>c25++);
 let trw=-1;find(/\b(BY-?\s?PASS|TRANSFERENCIA)\b/g,m=>{if(trw<0)trw=m.index;});
 if(c25>=2||trw>=0||transB.length){out.trf=1;F.push({k:'trf',t:'Barras de transferencia',v:'sí, con seccionadores de by-pass'+(transB.length?' ('+transB.join(', ')+')':''),e:trw>=0?snip(t,trw,12):c25>=2?'por los seccionadores 25 de cada salida':'por los nombres de barra'});}
 // enlaces: códigos 21B6, 22B7, 21LB7...
 const bd=new Map();find(/\b(2[0-9])\s?L?B\s?(\d{1,2})\b/g,m=>{const d=m[2];if(!bd.has(d))bd.set(d,{c:new Set(),i:m.index,name:m[0].replace(/\s/g,'')});const o=bd.get(d);o.c.add(m[1]);if(m[1]==='21')o.name=m[0].replace(/\s/g,'');});
 const mainD=mainB.map(n=>String(+n.slice(-1))),transD=transB.map(n=>String(+n.slice(-1)));
 let tie=null;const tts=[];
 bd.forEach((o,d)=>{if(mainD.includes(d)&&!tie)tie={d,...o};else if(transD.includes(d)||out.trf)tts.push({d,...o});});
 if(!tie){bd.forEach((o,d)=>{if(!tie&&o.c.has('21')&&!o.c.has('22')&&!o.c.has('25'))tie={d,...o};});const k=tie&&tts.findIndex(x=>x.d===tie.d);if(tie&&k>=0)tts.splice(k,1);}
 if(tie){out.split=1;ex.tie=tie.name;ex.tieOpen=1;ex.tiex=xOf(tie.name);F.push({k:'split',t:'Barra de media tensión',v:'dos barras'+(ex.bn&&ex.bn.length===2?' ('+ex.bn.join(' y ')+')':'')+' con enlace '+tie.name+'; lo dejé normalmente abierto, cámbialo si en tu diagrama está cerrado',e:snip(t,tie.i,tie.name.length)});}
 else find(/\b(ENLACE|ACOPLE|ACOPLAMIENTO|BUS\s*TIE|TIE|SECCIONADOR\s+DE\s+BARRA|BARRA\s+(?:1|2|A|B|I|II)\b)/g,m=>{if(out.split==null){out.split=1;F.push({k:'split',t:'Barra de media tensión',v:'partida, con enlace',e:snip(t,m.index,m[0].length)});}});
 if(out.split==null&&cnt(['E','AC','ACO','BT','ENL'])){out.split=1;F.push({k:'split',t:'Barra de media tensión',v:'partida, con enlace',e:'por un interruptor 52 de enlace'});}
 if(out.split&&!out.nT)out.nT=2;
 if(out.trf&&tts.length){ex.tts=tts.map(o=>o.name).slice(0,2);F.push({k:'tt',t:'Interruptores de transferencia',v:ex.tts.join(', '),e:snip(t,tts[0].i,tts[0].name.length)});}
 // generador
 let gw=-1;find(/\b(GENERADOR|GENERACION|U\s?[1-9])\b/g,m=>{if(gw<0){gw=m.index;const u=/^U\s?(\d)$/.exec(m[1]);ex.gname=u?'U'+u[1]:'';}});
 if(!ex.gname&&/\bU[NIL]\b/.test(t))ex.gname='U1';
 const mw=/(\d{1,3}(?:[.,]\d)?)\s*MW\b/.exec(t);
 if(mw&&nn(mw[1])>=0.5){ex.gname=ex.gname||'G';ex.gen={mw:nn(mw[1]),name:ex.gname,x:xOf(ex.gname)!=null&&ex.gname!=='G'?xOf(ex.gname):xOf(mw[0])};{const gs=P.filter(w=>w.k==='G'&&ex.gen.x!=null&&ex.gen.x-w.x>0&&ex.gen.x-w.x<.06);if(gs.length)ex.gen.x=gs[0].x;}F.push({k:'gen',t:'Generador',v:ex.gname+' de '+fk(nn(mw[1]))+' MW'+(gw<0?' (lo deduzco por la potencia en MW; quítalo si no es un generador)':''),e:snip(t,mw.index,mw[0].length)});}
 else if(gw>=0&&/GENERADOR/.test(t)){ex.gen={mw:0,name:ex.gname||'G'};F.push({k:'gen',t:'Generador',v:'aparece, pero no leí su potencia en MW',e:snip(t,gw,10)});}
 // transformadores de servicio propio (kV/480 V y 3x100 kVA)
 const sp=[],kva=[];find(/(\d{1,2}(?:[.,]\d)?)\s*K\s?V\s*\/\s*(480|440|240|220|208|120)\s*V\b/g,m=>sp.push({s:fk(nn(m[1]))+' kV/'+m[2]+' V',i:m.index,l:m[0].length,x:xOf(m[0])}));
 find(/\b(\d)\s*X\s*(\d{2,4})\s*KVA\b/g,m=>kva.push({s:m[1]+'×'+m[2]+' kVA',x:xOf(m[0])}));
 if(!sp.length)find(/\b(\d{2,4})\s*KVA\b/g,m=>{if(+m[1]<=2000)kva.push({s:m[1]+' kVA',x:xOf(m[0])});});
 let spw=-1;find(/\b(S\.\s?P\.?|SERVICIO(?:S)?\s+(?:PROPIO|AUXILIAR)(?:ES)?|SS\.?AA\.?)\b/g,m=>{if(spw<0)spw=m.index;});
 if(sp.length||(spw>=0&&kva.length)){const n=Math.min(2,Math.max(sp.length,kva.length));ex.aux=[];
  for(let k=0;k<n;k++){const a=sp[k],b=kva[k];ex.aux.push({spec:[a&&a.s,b&&b.s].filter(Boolean).join(' · '),x:a&&a.x!=null?a.x:b&&b.x});}
  // el símbolo queda debajo del rótulo S.P.: usar su posición si está cerca de los datos
  {const st=P.filter(w=>w.k==='SP'||(w.k==='P'&&P.some(q=>q.k==='S'&&w.x-q.x>0&&w.x-q.x<.03&&Math.abs(w.y-q.y)<.012))).map(w=>w.x);
   ex.aux.forEach(a=>{if(a.x==null||!st.length)return;const c=st.reduce((p,q)=>Math.abs(q-a.x)<Math.abs(p-a.x)?q:p);if(Math.abs(c-a.x)<.07)a.x=c;});}
  F.push({k:'aux',t:'Servicio propio',v:ex.aux.length+(ex.aux.length===1?' transformador: ':' transformadores: ')+ex.aux.map(a=>a.spec||'sin datos').join('; '),e:sp.length?snip(t,sp[0].i,sp[0].l):snip(t,spw,10)});}
 // alimentadores con nombre (L280, L-205...), fuera de las notas del dibujo
 const lines=t.split('\n'),fn=[],noteL=[];let off=0,fnI=-1;
 lines.forEach(l=>{const isN=NOTE.test(l);if(isN&&l.trim().length>8)noteL.push(l.trim());
  if(!isN){const re=/\bL\s?-?(\d{3,4})\b/g;let m;while((m=re.exec(l))){const n='L'+m[1];if(!fn.includes(n)){fn.push(n);if(fnI<0)fnI=off+m.index;}}}off+=l.length+1;});
 // alimentadores genéricos
 const fd=new Set();let fI=-1,fL=0;find(/\b(?:ALIM(?:ENTADOR)?|CIRC(?:UITO)?|FEEDER|FDR|SALIDA)\s*[-#N°O.:]*\s*([A-Z]?\d{1,3}[A-Z]?)\b/g,m=>{fd.add(m[1]);if(fI<0){fI=m.index;fL=m[0].length;}});
 let names=fn.length>=2?fn.slice():null;
 if(names){const ys=P.filter(w=>names.includes(w.k)).map(w=>w.y).sort((a,b)=>a-b),ym=ys.length?ys[ys.length>>1]:null;
  const xs=names.map(n=>[n,xOf(n,ym)]);if(xs.every(a=>a[1]!=null)){xs.sort((a,b)=>a[1]-b[1]);ex.fx=xs.map(a=>a[1]);}names=xs.map(a=>a[0]);}
 const nF=Math.max(names?names.length:0,fd.size,cnt(['F','A','AL','C','S']));
 if(nF){out.nF=Math.min(12,nF);if(names)ex.names=names.slice(0,12);
  F.push({k:'nF',t:'Alimentadores',v:String(nF)+(names?' ('+names.join(', ')+')':'')+(nF>12?' (el simulador arma hasta 12)':''),e:names?snip(t,fnI,5):fI>=0?snip(t,fI,fL):'por los interruptores 52 de salida'});}
 // cuántos van en la primera barra: por la posición del enlace o entre las dos barras
 if(out.split&&ex.fx){let cut=ex.tiex;if(cut==null&&ex.bnx&&ex.bnx.length===2&&ex.bnx.every(v=>v!=null))cut=(ex.bnx[0]+ex.bnx[1])/2;
  if(cut==null&&ex.tnx&&ex.tnx.length===2&&ex.tnx.every(v=>v!=null))cut=(ex.tnx[0]+ex.tnx[1])/2;
  if(cut!=null){ex.n1=ex.fx.filter(x=>x<cut).length;F.push({k:'n1',t:'Reparto en las barras',v:ex.n1+' en '+(ex.bn&&ex.bn[0]||'la barra 1')+' y '+(nF-ex.n1)+' en '+(ex.bn&&ex.bn[1]||'la barra 2'),e:'por la posición de cada salida respecto al enlace'});
   const side=x=>x==null?null:(x<cut?1:2);if(ex.gen)ex.gen.bus=side(ex.gen.x);if(ex.aux)ex.aux.forEach(a=>a.bus=side(a.x));}}
 // notas del dibujo: salidas que se mencionan en una nota suelen estar fuera de servicio
 if(noteL.length){ex.notes=noteL.slice(0,4).map(l=>l.replace(/\s+/g,' ').slice(0,140));
  ex.oosHint=[];if(ex.names)noteL.forEach(l=>{const m=/\bL\s?-?(\d{3,4})\b/.exec(l);if(m&&/ACTUALMENTE|ENLAZAD|ENERGIZAD|POR MEDIO/.test(l)){const j=ex.names.indexOf('L'+m[1]);if(j>=0&&!ex.oosHint.includes(j))ex.oosHint.push(j);}});
  F.push({k:'notes',t:'Notas del dibujo',v:ex.notes.map(n=>'"'+n+'"').join(' '),e:ex.oosHint.length?'marqué '+ex.oosHint.map(j=>ex.names[j]).join(' y ')+' como fuera de servicio por estas notas; confírmalo con los recuadros punteados':'solo como referencia'});}
 if(/FUERA\s+DE\s*$|FUERA\s+DE\s+SERVICIO|EQUIPO\s+FUERA/.test(t))F.push({k:'oosl',t:'Equipo fuera de servicio',v:'el diagrama lo marca, pero no puedo ver los recuadros punteados',e:'márcalo en la revisión, en "Fuera de servicio"'});
 // banco de capacitores
 find(/\b(CAPACITOR(?:ES)?|BANCO\s+DE\s+CAP\w*|BC\s*-?\s*\d|\d+(?:[.,]\d+)?\s*MVAR)\b/g,m=>{if(out.cap==null){out.cap=1;const mv=/(\d+(?:[.,]\d+)?)\s*MVAR/.exec(t);if(mv)out.capMvar=fk(nn(mv[1]))+' Mvar';F.push({k:'cap',t:'Banco de capacitores',v:'sí'+(out.capMvar?', '+out.capMvar:''),e:snip(t,m.index,m[0].length)});}});
 // reconectadores
 let rc=0,rI=-1;find(/\b(RECONECTADOR(?:ES)?|RECLOSER|REC\s*-\s*\d)\b/g,m=>{rc++;if(rI<0)rI=m.index;});
 if(rc&&!cnt(['F','A','AL','C','S'])){out.ali='rec';F.push({k:'ali',t:'Equipo de cada alimentador',v:'reconectador',e:snip(t,rI,12)});}
 else if(cnt(['F','A','AL','C','S'])||/\b22\s?L?\s?\d{1,3}\b/.test(t)&&names){out.ali='int';F.push({k:'ali',t:'Equipo de cada alimentador',v:'interruptor con relé',e:cnt(['F','A','AL','C','S'])?'por los interruptores 52 de salida':'por los interruptores 22 de cada salida'});}
 // otros datos solo como nota
 const oth=[];if(/\bTP'?S?\b|TRANSFORMADOR(?:ES)? DE POTENCIAL/.test(t))oth.push('transformadores de potencial (TP) en barra');const g=/\b([DY][YD]N?\d{1,2})\b/.exec(t);if(g)oth.push('conexión '+g[1].replace(/^(\w)(\w+)/,(a,b,c)=>b+c.toLowerCase()));
 if(oth.length)F.push({k:'oth',t:'También aparece',v:oth.join(', '),e:'solo como referencia'});
 const rel=[];[['87T','87T'],['87','87'],['50/51N','50/51N'],['50/51','50/51'],['51N','51N'],['79','79'],['63','63 Buchholz'],['86','86']].forEach(([c,n])=>{if(new RegExp('(^|[^\\d/])'+c.replace('/','\\/')+'(?![\\d/])').test(t)&&!rel.some(r=>r.startsWith(c)))rel.push(n);});
 if(rel.length&&rel.length<=6&&!names)F.push({k:'rel',t:'Protecciones que aparecen',v:rel.join(', '),e:'solo como referencia; no cambian la lista'});
 // dónde estaba cada equipo en el diagrama (0 = izquierda, 1 = derecha), para dibujarlo igual
 // los códigos de equipo (22L80...) van a la derecha de su línea: con esa distancia ubico el generador por su 22U1
 if(P.length&&ex.fx&&ex.gen&&ex.gname){const off=[];(ex.names||[]).forEach((nm,i)=>{const m=/^L\s?-?2?(\d{1,2})$/.exec(nm||'');if(!m||ex.fx[i]==null)return;const c=P.filter(w=>w.k==='22L'+(+m[1]));if(c.length)off.push(c[0].x-ex.fx[i]);});
  const gb=P.filter(w=>w.k==='22'+key(ex.gname));if(off.length>=2&&gb.length){off.sort((a,b)=>a-b);const o=off[Math.floor(off.length/2)];if(o>0&&o<.05)ex.gen.x=gb[0].x-o;}}
 if(P.length&&ex.fx){const n=v=>typeof v==='number'&&isFinite(v)?+v.toFixed(4):null;
  ex.lay={f:ex.fx.map(n),t:(ex.tnx||[]).map(n),a:(ex.aux||[]).map(a=>n(a.x)),g:ex.gen?n(ex.gen.x):null,tie:n(ex.tiex),tt:(ex.tts||[]).map(nm=>n(xOf(nm))),p:(ex.tpx||[]).map(n)};}
 // lo que se ve en la imagen y no trae texto: los seccionadores 24 a tierra y los TP sin rótulo
 if(bin&&P.length&&ex.fx){const {a,W,H}=bin,dk=(x0,x1,y0,y1)=>{x0=Math.max(0,Math.round(x0*W));x1=Math.min(W,Math.round(x1*W));y0=Math.max(0,Math.round(y0*H));y1=Math.min(H,Math.round(y1*H));if(x1<=x0||y1<=y0)return 0;let t=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)t+=a[y*W+x];return t/((x1-x0)*(y1-y0));};
  const med=v=>{const q=v.slice().sort((p,r)=>p-r);return q.length?q[Math.floor(q.length/2)]:null;},nm=new Set((ex.names||[]).map(key)),yN=med(P.filter(w=>nm.has(w.k)).map(w=>w.y));
  // 24 a tierra: debajo de la barra de transferencia, a la derecha de cada salida; si el hueco está vacío, esa salida no lo tiene
  const yT=med(P.filter(w=>(ex.tb||[]).includes(w.k)).map(w=>w.y));
  if(ex.tb&&ex.tb.length&&yT!=null&&yN!=null&&yN-yT>.03){const dd=ex.fx.map(x=>x==null?null:dk(x+.008,x+.045,yT+.008,yN-.02)),m=med(dd.filter(v=>v!=null));
   if(m>.02){ex.no24=dd.map((v,i)=>v!=null&&v<m*.45?i:-1).filter(i=>i>=0);if(ex.no24.length)F.push({k:'no24',t:'Salidas sin seccionador 24 a tierra',v:ex.no24.map(i=>ex.names[i]||'salida '+(i+1)).join(', '),e:'no hay símbolo a tierra junto a esa salida en el dibujo'});}}
  // TP: líneas cortas que suben de la barra y no son de otro equipo
  const yB=med(P.filter(w=>/^B\d{3}$/.test(w.k)&&!(ex.tb||[]).includes(w.k)).map(w=>w.y));
  if(yB!=null){let br=-1,bs=0;for(let y=Math.max(1,Math.round((yB-.03)*H));y<Math.min(H,Math.round((yB+.04)*H));y++){let t=0;for(let x=0;x<W;x++)t+=a[y*W+x];if(t>bs){bs=t;br=y;}}
   if(bs>W*.5){let top=br;while(top>1){let t=0;for(let x=0;x<W;x++)t+=a[(top-1)*W+x];if(t>bs*.5)top--;else break;}
    const col=x=>{let miss=0;for(let k=4;k<=20;k++){if(!a[(top-k)*W+x]&&!a[(top-k)*W+x+1]&&!a[(top-k)*W+x-1]){if(++miss>1)return false;}}return true;},st=[];
    for(let x=2;x<W-2;x++){if(col(x)){let j=x;while(j<W-2&&col(j))j++;if(j-x<=8&&x>W*.015&&j<W*.985)st.push((x+j)/2/W);x=j;}}
    const free=st.slice(),take=(v,tol)=>{if(v==null||!free.length)return null;let b=0;free.forEach((q,i)=>{if(Math.abs(q-v)<Math.abs(free[b]-v))b=i;});if(Math.abs(free[b]-v)>tol)return null;return free.splice(b,1)[0];};
    const hx=P.filter(w=>w.k==='HACIA').map(w=>w.x).sort((p,r)=>p-r);
    const useH=hx.length&&hx.length===(ex.tnx||[]).length;(useH?hx:(ex.tnx||[])).forEach((v,k)=>{const g=take(v,.09);if(g!=null&&ex.tnx)ex.tnx[k]=g;});
    (ex.aux||[]).forEach(q=>{const g=take(q.x,.045);if(g!=null)q.x=g;});if(ex.gen){const g=take(ex.gen.x,.045);if(g!=null)ex.gen.x=g;}
    const tp=[];(ex.tpx||[]).forEach(v=>{const g=take(v,.05);tp.push(g!=null?g:v);});
    if(ex.tiex!=null&&tp.length&&tp.length<2&&free.length){const side=v=>v<ex.tiex?0:1,need=1-side(tp[0]),c=free.filter(v=>side(v)===need);if(c.length){tp.push(c[0]);ex.tpImg=true;}}
    if(tp.length)ex.tpx=tp.slice(0,2);}}}
 if(ex.lay){const r=v=>typeof v==='number'&&isFinite(v)?+v.toFixed(4):null;ex.lay.p=(ex.tpx||[]).map(r);ex.lay.t=(ex.tnx||[]).map(r);ex.lay.a=(ex.aux||[]).map(q=>r(q.x));ex.lay.g=ex.gen?r(ex.gen.x):null;}
 // recuadros punteados del dibujo: lo que quede dentro está fuera de servicio
 if(boxes&&boxes.length&&ex.fx&&P.length){const nm=new Set((ex.names||[]).map(key)),yn=P.filter(w=>nm.has(w.k)).map(w=>w.y).sort((a,b)=>a-b),yb=P.filter(w=>/^B\d{3}$/.test(w.k)).map(w=>w.y);
  const lo=yb.length?Math.min(...yb)-.03:0,hi=yn.length?yn[Math.floor(yn.length/2)]+.02:1,bx=boxes.filter(b=>b.y0>lo&&b.y1<hi),inn=v=>v!=null&&bx.some(b=>v>=b.x0-.008&&v<=b.x1+.008);
  ex.oosBox=ex.fx.map((v,i)=>inn(v)?i:-1).filter(i=>i>=0);ex.oosTBox=(ex.tts||[]).map(t=>inn(xOf(t)));
  const nb=[...ex.oosBox.map(i=>(ex.names||[])[i]||'salida '+(i+1)),...(ex.tts||[]).filter((t,k)=>ex.oosTBox[k])];
  if(nb.length)F.push({k:'oosBox',t:'Recuadros punteados (fuera de servicio)',v:nb.join(', '),e:bx.length+' recuadro'+(bx.length>1?'s':'')+' punteado'+(bx.length>1?'s':'')+' en el dibujo'});}
 return{out,F,ex};
}
SUB.dgmDetect=detect;

/* ---------- unifilar que se va a construir ---------- */
function svgTop(o){
 const W=360,nL=o.nL,nT=o.nT,nF=Math.max(1,o.nF),sp=o.split&&nT===2,names=o.names||[],oos=new Set(o.oos||[]);
 const n1=sp?Math.max(0,Math.min(nF,o.n1==null?Math.ceil(nF/2):o.n1)):nF;
 const seg=sp?[[14,W/2-12],[W/2+12,W-14]]:[[14,W-14]];
 const tx=k=>sp?(seg[k][0]+seg[k][1])/2:nT===1?W/2:[W*.32,W*.68][k];
 const lx=l=>nL===nT?tx(l):nL===1?W/2:[W*.32,W*.68][l];
 const hvbus=nL!==nT;let y=14,s='';
 const brk=(x,y,lab,cls)=>`<rect x="${x-6}" y="${y-6}" width="12" height="12" rx="2" class="bk${cls?' '+cls:''}"/>`+(lab?`<text x="${x+10}" y="${y+4}" class="lb">${esc(lab)}</text>`:'');
 const L=(x1,y1,x2,y2,c)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${c?` class="${c}"`:''}/>`;
 const T=(x,y,t,a,c)=>`<text x="${x}" y="${y}"${a?` text-anchor="${a}"`:''} class="lb${c?' '+c:''}">${esc(t)}</text>`;
 for(let l=0;l<nL;l++){const x=lx(l);s+=T(x,y,'Línea '+(l+1)+' · '+fk(o.vat)+' kV','middle')+L(x,y+4,x,hvbus?40:52);}
 if(hvbus){const xs=[...Array(nL)].map((_,l)=>lx(l)).concat([...Array(nT)].map((_,k)=>tx(k)));s+=`<line x1="${Math.min(...xs)-16}" y1="40" x2="${Math.max(...xs)+16}" y2="40" class="bus"/>`;for(let k=0;k<nT;k++)s+=L(tx(k),40,tx(k),52);}
 const tn=o.tn||[];
 for(let k=0;k<nT;k++){const x=tx(k);s+=brk(x,58,'')+L(x,64,x,80)+`<circle cx="${x}" cy="89" r="10"/><circle cx="${x}" cy="102" r="10"/>`+T(x+15,92,(tn[k]?tn[k]+' · ':'')+fk(o.mva)+' MVA')+L(x,112,x,124)+brk(x,130,'')+L(x,136,x,150);}
 const by=150,bn=o.bn||[];
 seg.forEach((g,k)=>{s+=`<line x1="${g[0]}" y1="${by}" x2="${g[1]}" y2="${by}" class="bus"/>`;s+=T(g[0],by+13,bn[k]||(k?'':fk(o.vmt)+' kV'),'','sm');});
 if(sp){const c=W/2;s+=L(c-12,by,c-5,by)+L(c+5,by,c+12,by)+(o.tieOpen?`<line x1="${c-5}" y1="${by}" x2="${c+5}" y2="${by-8}"/>`:L(c-5,by,c+5,by))+T(c,by-12,(o.tie||'enlace')+(o.tieOpen?' (abierto)':''),'middle','sm');}
 // equipos sobre la barra: generador, servicio propio y capacitores
 const segOf=b=>seg[sp&&b===2?1:0];
 if(o.gen&&o.gen.mw>0){const g=segOf(o.gen.bus),x=g[0]+18;s+=L(x,by,x,by-16)+brk(x,by-22,'')+L(x,by-28,x,by-36)+`<circle cx="${x}" cy="${by-46}" r="10"/>`+T(x,by-42,'G','middle')+T(x+14,by-56,(o.gen.name||'G')+' · '+fk(o.gen.mw)+' MW');}
 (o.aux||[]).forEach((a,k)=>{const g=segOf(sp?(a.bus||k+1):1),x=sp?g[1]-16:(k?g[1]-16:g[1]-52);s+=L(x,by,x,by-18)+`<path d="M${x-4} ${by-18}h8l-4 6z"/><circle cx="${x}" cy="${by-30}" r="6"/><circle cx="${x}" cy="${by-39}" r="6"/>`+T(x,by-50,'SP','middle','sm');});
 if(o.cap){const g=sp?seg[1]:seg[0],x=sp?g[0]+20:g[1]-30;s+=L(x,by,x,by-16)+`<line x1="${x-7}" y1="${by-18}" x2="${x+7}" y2="${by-18}"/><line x1="${x-7}" y1="${by-23}" x2="${x+7}" y2="${by-23}"/>`+T(x,by-28,'C','middle','sm');}
 // salidas
 const rec=o.ali==='rec',ty=by+56,xs=[];
 const place=(g,a,b)=>{const n=b-a;if(n<=0)return;const l=g[0]+(o.trf?24:12),r=g[1]-12;for(let i=0;i<n;i++)xs.push(n===1?(l+r)/2:l+i*(r-l)/(n-1));};
 if(sp){place(seg[0],0,n1);place(seg[1],n1,nF);}else place(seg[0],0,nF);
 if(o.trf){const tt=o.tts||[],oT=o.oosT||[];seg.forEach((g,k)=>{s+=`<line x1="${g[0]}" y1="${ty}" x2="${g[1]}" y2="${ty}" class="bus tb"/>`;
   const x=k===0?g[0]+8:g[1]-8;if(sp||k===0){s+=L(x,by,x,by+18)+brk(x,by+24,'',oT[k]?'off':'')+L(x,by+30,x,ty)+T(x,ty+12,tt[k]||'transf.','middle','sm');if(oT[k])s+=`<rect x="${x-9}" y="${by+4}" width="18" height="${ty-by}" class="oos"/>`;}});}
 const small=xs.length>8;
 xs.forEach((x,i)=>{const off=oos.has(i);s+=L(x,by,x,by+14)+(rec?`<circle cx="${x}" cy="${by+21}" r="6" class="bk${off?' off':''}"/>`:brk(x,by+21,'',off?'off':''))+L(x,by+27,x,by+42)+`<path d="M${x-4} ${by+38}l4 6 4-6"/>`;
  if(o.trf)s+=L(x,by+8,x+5,by+8)+L(x+5,by+8,x+9,by+16)+L(x+6,by+22,x+6,ty);
  if(off)s+=`<rect x="${x-10}" y="${by+4}" width="22" height="${(o.trf?ty:by+44)-by+2}" class="oos"/>`;
  s+=`<text x="${x}" y="${ty+(o.trf?24:14)}" text-anchor="middle" class="lb${small?' sm':''}"${small?` transform="rotate(-35 ${x} ${ty+(o.trf?24:14)})"`:''}>${esc(names[i]||String(i+1))}</text>`;});
 const H=ty+(o.trf?44:30);
 return `<svg viewBox="0 0 ${W} ${H}" class="dsvg" role="img" aria-label="Unifilar que se va a construir">${s}</svg>`;
}

/* ---------- estado de la ventana ---------- */
let boxes=null,bin=null,txt='',how='',fname='',pdf=null,pageN=1,imgEl=null,pos=null,X={},readOK=true,edited=false,warned=false,busy=false;
function cur(){const P=(window.Engine&&Engine.params&&Engine.params())||{};const p=TOP.p||{};
 X={no24:TOP.no24||[],tpImg:false,tb:TOP.tb||[],tbGuess:[],tp:TOP.tp||0,lay:TOP.lay||null,fixes:TOP.fixes||[],tn:TOP.tn||[],bn:TOP.bn||[],tie:TOP.tie||'',tts:[],name:TOP.name||'',notes:TOP.notes||[],gname:TOP.gen&&TOP.gen.name||'',auxSpec:(TOP.aux||[]).map(a=>a.spec),auxBus:(TOP.aux||[]).map(a=>a.bus),oosT:TOP.oosT||[]};
 return{vat:p.vat||P.vat||138,vmt:p.vmt||P.vmt||34.5,mva:p.mva?p.mva/TOP.nT:(P.mva||25),z:p.z||P.z||10,nL:TOP.nL,nT:TOP.nT,nF:TOP.nF||P.n||4,split:TOP.split,cap:TOP.cap,capMvar:TOP.capMvar,ali:TOP.ali||'int',
  names:TOP.names||[],n1:TOP.n1,tieOpen:TOP.tieOpen,trf:TOP.trf,gen:TOP.gen||null,aux:TOP.aux||[],oos:TOP.oos||[]};}
function readForm(){const g=id=>$(id);const o={vat:+g('dg_vat').value,vmt:+g('dg_vmt').value,mva:Math.min(100,Math.max(2.5,nn(g('dg_mva').value)||25)),z:Math.min(14,Math.max(6,nn(g('dg_z').value)||10)),
 nL:+g('dg_nL').value,nT:+g('dg_nT').value,nF:Math.min(12,Math.max(1,Math.round(+g('dg_nF').value||1))),split:g('dg_split').checked?1:0,cap:g('dg_cap').checked?1:0,capMvar:g('dg_mvar').value.trim().slice(0,20),ali:g('dg_ali').value};
 if(o.nT!==2)o.split=0;
 o.names=g('dg_names').value.split(/[,;]+/).map(v=>v.replace(/[<>]/g,'').trim().slice(0,12)).filter(Boolean).slice(0,o.nF);
 if(o.split){o.n1=Math.max(0,Math.min(o.nF,Math.round(+g('dg_n1').value)));if(!isFinite(o.n1)||g('dg_n1').value==='')o.n1=Math.ceil(o.nF/2);o.tieOpen=g('dg_tieO').checked?1:0;o.tie=X.tie;}
 o.trf=g('dg_trf').checked?1:0;
 if(g('dg_gen').checked){const mw=nn(g('dg_genmw').value);o.gen={mw:mw>0?Math.min(500,mw):0,name:X.gname||'G',bus:o.split?+g('dg_genbus').value:1};}else o.gen=null;
 const na=+g('dg_aux').value;o.aux=[];for(let k=0;k<na;k++){const e=document.getElementById('dg_auxs'+k),b=document.getElementById('dg_auxb'+k);o.aux.push({spec:(e?e.value:X.auxSpec[k]||'').replace(/[<>]/g,'').trim().slice(0,60),bus:o.split?(b?+b.value:k+1):k+1});}
 o.oos=[...document.querySelectorAll('#dg_oosL input[data-f]')].filter(c=>c.checked).map(c=>+c.dataset.f).filter(j=>j<o.nF);
 o.oosT=o.trf?[0,1].map(k=>{const c=document.querySelector('#dg_oosL input[data-t="'+k+'"]');return c?c.checked:false;}):[];
 o.tn=X.tn;o.bn=X.bn;o.tts=X.tts;return o;}
function fill(o){const g=id=>$(id);g('dg_vat').value=o.vat;g('dg_vmt').value=o.vmt;g('dg_mva').value=fk(o.mva);g('dg_z').value=fk(o.z);g('dg_nL').value=o.nL;g('dg_nT').value=o.nT;g('dg_nF').value=o.nF;
 g('dg_split').checked=!!o.split;g('dg_cap').checked=!!o.cap;g('dg_mvar').value=o.capMvar||'';g('dg_ali').value=o.ali||'int';
 g('dg_names').value=(o.names||[]).join(', ');g('dg_n1').value=o.n1==null?'':o.n1;g('dg_tieO').checked=!!o.tieOpen;g('dg_trf').checked=!!o.trf;
 g('dg_gen').checked=!!o.gen;g('dg_genmw').value=o.gen&&o.gen.mw?fk(o.gen.mw):'';g('dg_genbus').value=o.gen&&o.gen.bus===2?2:1;
 X.auxSpec=(o.aux||[]).map(a=>a.spec||'');X.auxBus=(o.aux||[]).map(a=>a.bus);g('dg_aux').value=Math.min(2,(o.aux||[]).length);
 X.oosF=new Set(o.oos||[]);X.oosT=o.oosT||[];auxRows();oosRows(o);draw();}
function auxRows(){const n=+$('dg_aux').value,sp=$('dg_split').checked&&$('dg_nT').value==='2';let h='';
 for(let k=0;k<n;k++){const e=document.getElementById('dg_auxs'+k);const v=e?e.value:(X.auxSpec[k]||'');const b=document.getElementById('dg_auxb'+k);const bv=b?+b.value:(X.auxBus[k]||k+1);
  h+=`<label class="f"><span>Servicio propio ${k+1}</span><input id="dg_auxs${k}" value="${esc(v)}" placeholder="Por ejemplo 13,8 kV/480 V · 3×100 kVA"></label>`+
   (sp?`<label class="f"><span>En la barra</span><select id="dg_auxb${k}"><option value="1"${bv!==2?' selected':''}>${esc(X.bn[0]||'Barra 1')}</option><option value="2"${bv===2?' selected':''}>${esc(X.bn[1]||'Barra 2')}</option></select></label>`:'<span></span>');}
 $('dg_auxRows').innerHTML=h;}
function oosRows(o){const box=$('dg_oosL');
 const keep=new Set([...box.querySelectorAll('input[data-f]')].filter(c=>c.checked).map(c=>+c.dataset.f)),keepT=[0,1].map(k=>{const c=box.querySelector('input[data-t="'+k+'"]');return c?c.checked:null;});
 const fs=X.oosF||keep;X.oosF=null;const ts=X.oosT&&X.oosT.length?X.oosT:keepT;X.oosT=null;
 let h='';for(let j=0;j<o.nF;j++)h+=`<label class="ck sm"><input type="checkbox" data-f="${j}"${fs.has(j)?' checked':''}> ${esc((o.names&&o.names[j])||'Alimentador '+(j+1))}</label>`;
 if(o.trf){const tt=X.tts||[];(o.split?[0,1]:[0]).forEach(k=>{h+=`<label class="ck sm"><input type="checkbox" data-t="${k}"${ts[k]?' checked':''}> ${esc(tt[k]||'Interruptor de transferencia'+(o.split?' '+(k+1):''))}</label>`;});}
 box.innerHTML=h;}
let lastShape='';
function draw(){let o=readForm();$('dg_split').disabled=o.nT!==2;$('dg_splitL').style.opacity=o.nT===2?1:.5;$('dg_mvarL').hidden=!o.cap;
 $('dg_n1L').hidden=$('dg_tieOL').hidden=!o.split;$('dg_genmwL').hidden=!o.gen;$('dg_genbusL').hidden=!(o.gen&&o.split);
 if($('dg_genbus').options[0])$('dg_genbus').options[0].textContent=X.bn[0]||'Barra 1';if($('dg_genbus').options[1])$('dg_genbus').options[1].textContent=X.bn[1]||'Barra 2';
 const shape=[o.nF,o.names.join(','),o.trf,o.split,$('dg_aux').value].join('|');if(shape!==lastShape){if(+$('dg_aux').value!==$('dg_auxRows').querySelectorAll('input').length||lastShape.split('|')[3]!==String(o.split))auxRows();oosRows(o);lastShape=shape;o=readForm();}
 if(SUB.uniTop){const T={nL:o.nL,nT:o.nT,split:o.split,cap:o.cap,capMvar:o.capMvar,names:o.names,tn:X.tn.slice(0,o.nT),bn:X.bn,tie:o.split?X.tie:'',tieOpen:o.split?o.tieOpen:0,n1:o.split?o.n1:null,trf:o.trf,gen:o.gen&&o.gen.mw>0?o.gen:null,aux:o.aux,oos:o.oos,oosT:o.oosT,tts:o.trf?X.tts:[],lay:X.lay,tb:o.trf?X.tb:[],tp:X.tp,no24:o.trf?X.no24:[]};
  try{$('dgSvg').innerHTML='<div class="uniw">'+SUB.uniTop({vat:o.vat,vmt:o.vmt,mva:o.mva*o.nT,z:o.z,n:o.nF},T)+'</div>';}catch(e){$('dgSvg').innerHTML=svgTop(o);}}
 else $('dgSvg').innerHTML=svgTop(o);
 const notes=[];if(o.nF>o.names.length&&o.names.length)notes.push(`Faltan nombres para ${o.nF-o.names.length} ${o.nF-o.names.length===1?'alimentador':'alimentadores'}; se numeran solos.`);
 if(o.nT===2)notes.push('La simulación de fallas trata los dos transformadores como uno equivalente en paralelo'+(o.split&&o.tieOpen?', y con el enlace abierto cada barra ve solo su transformador':'')+'.');
 if(o.gen&&o.gen.mw>0)notes.push('El generador aporta potencia y corriente de falla; uso una reactancia subtransitoria típica de 18 % porque el diagrama no la da.');
 if(o.trf)notes.push('Las barras de transferencia y sus by-pass se dibujan y se cotizan; la maniobra de transferencia no se simula.');
 if(o.oos.length||o.oosT.some(Boolean))notes.push('Lo fuera de servicio se dibuja abierto, con un recuadro rojo, y no lleva carga; en la cotización sigue contando.');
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
function clearFound(){$('dgFound').innerHTML='';}
async function open(file){
 if(!file)return;fname=file.name||'diagrama';txt='';how='';pdf=null;imgEl=null;pos=null;boxes=null;bin=null;readOK=false;edited=false;warned=false;$('dgText').value='';clearFound();$('dgOcr').hidden=true;$('dgPages').hidden=true;
 const isPdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(fname);
 $('dgView').innerHTML='';$('dgViewBox').hidden=false;
 if(isPdf){status('Abriendo el PDF…');
  try{const L=await pdfLib();const buf=await file.arrayBuffer();pdf=await L.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;
   if(pdf.numPages>1){$('dgPages').hidden=false;$('dgPage').innerHTML=[...Array(pdf.numPages)].map((_,i)=>`<option value="${i+1}">Página ${i+1}</option>`).join('');}
   await showPage(1);}
  catch(e){fail('No pude abrir el PDF en este navegador. Prueba con una captura o foto del diagrama, o escribe los datos abajo.');}}
 else{const url=URL.createObjectURL(file);const im=new Image();im.onload=()=>{imgEl=im;$('dgView').appendChild(im);$('dgOcr').hidden=false;ocr();};
  im.onerror=()=>fail('No pude abrir esa imagen. Usa JPG, PNG, WebP o PDF.');im.alt='Diagrama cargado';im.src=url;}
}
function fail(m){status(m,'bad');$('dgFound').innerHTML=`<p class="dsub bad">Todavía no leí nada de tu diagrama. Igual puedes construirla: se arma con valores generales y la corriges en la revisión, o escribe el texto del diagrama en "Texto del diagrama".</p>`;}
async function showPage(n){pageN=n;status('Dibujando la página '+n+'…');
 const pg=await pdf.getPage(n),vp0=pg.getViewport({scale:1}),sc=Math.min(3,2400/Math.max(vp0.width,vp0.height)),vp=pg.getViewport({scale:sc});
 const cv=document.createElement('canvas');cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
 await pg.render({canvasContext:cx,viewport:vp}).promise;$('dgView').innerHTML='';$('dgView').appendChild(cv);imgEl=cv;
 const tc=await pg.getTextContent();let lines=[],lastY=null;pos=[];
 tc.items.forEach(it=>{if(!it.str||!it.str.trim())return;const y=Math.round(it.transform[5]);if(lastY===null||Math.abs(y-lastY)>3)lines.push('');lines[lines.length-1]+=(lines[lines.length-1]?' ':'')+it.str;lastY=y;
  it.str.split(/\s+/).forEach(w=>{if(w)pos.push({s:w,x:Math.max(0,Math.min(1,it.transform[4]/vp0.width)),y:1-Math.max(0,Math.min(1,it.transform[5]/vp0.height))});});});
 const t=lines.join('\n').trim();
 boxes=dashBoxes(cv);
 if(t.replace(/\s/g,'').length>=15){txt=t;how='pdf';$('dgText').value=t;$('dgOcr').hidden=true;run();}
 else{pos=null;status('Este PDF no trae texto (parece escaneado). Lo leo como imagen…');$('dgOcr').hidden=false;ocr();}}

/* ---------- lectura de imagen (OCR) ---------- */
const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
// recuadros punteados (equipo fuera de servicio): busca filas de trazos cortos y parejos, arriba y abajo de un mismo ancho
function dashBoxes(src){try{const w0=src.naturalWidth||src.width,h0=src.naturalHeight||src.height;if(!w0||!h0)return [];
 const W=1400,H=Math.round(h0*W/w0),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);x.drawImage(src,0,0,W,H);
 const d=x.getImageData(0,0,W,H).data,a=new Uint8Array(W*H);for(let i=0;i<W*H;i++)a[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)<140?1:0;bin={a,W,H};
 const mean=(y,x0,x1)=>{let t=0;for(let i=x0;i<x1;i++)t+=a[y*W+i];return t/(x1-x0);},segs=[];
 for(let y=3;y<H-3;y++){let cur=[];const flush=()=>{if(cur.length>=5){const ls=cur.map(r=>r[1]-r[0]),m=ls.reduce((p,q)=>p+q,0)/ls.length,sd=Math.sqrt(ls.reduce((p,q)=>p+(q-m)*(q-m),0)/ls.length);if(sd<3.5)segs.push([cur[0][0]/W,cur[cur.length-1][1]/W,y/H]);}cur=[];};
  let i=0;while(i<W){if(a[y*W+i]){let j=i;while(j<W&&a[y*W+j])j++;const L=j-i,ok=L>=3&&L<=22&&mean(y-3,i,j)<.4&&mean(y+3,i,j)<.4,gp=cur.length?i-cur[cur.length-1][1]:0;
    if(ok&&cur.length&&gp>=2&&gp<=16)cur.push([i,j]);else{flush();if(ok)cur=[[i,j]];}i=j;}else i++;}
  flush();}
 segs.sort((p,q)=>p[2]-q[2]);const m=[];segs.forEach(sg=>{const q=m.find(q=>Math.abs(q[0]-sg[0])<.01&&Math.abs(q[1]-sg[1])<.01&&sg[2]-q[2]<.006);if(q)q[2]=sg[2];else m.push(sg.slice());});
 const box=[];m.forEach((p,i)=>{if(p[1]-p[0]<.035)return;for(let j=i+1;j<m.length;j++){const q=m[j];if(Math.abs(q[0]-p[0])<.012&&Math.abs(q[1]-p[1])<.012&&q[2]-p[2]>.05&&q[2]-p[2]<.4){box.push({x0:Math.min(p[0],q[0]),x1:Math.max(p[1],q[1]),y0:p[2],y1:q[2]});break;}}});
 return box.slice(0,12);}catch(e){return [];}}
async function ocr(){if(!imgEl||busy)return;busy=true;const b=$('dgOcrBtn');b.disabled=true;status('Descargando el lector de imágenes (unos 5 MB la primera vez)…');let w=null;
 try{const T=await lib(TESS,'Tesseract');
  // agrandar y pasar a gris: los textos de un unifilar son pequeños
  const w0=imgEl.naturalWidth||imgEl.width,h0=imgEl.naturalHeight||imgEl.height,k=Math.min(2.5,Math.max(1,4200/Math.max(w0,h0)));
  const cv=document.createElement('canvas');cv.width=Math.round(w0*k);cv.height=Math.round(h0*k);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
  try{cx.filter='grayscale(1)';}catch(e){}cx.drawImage(imgEl,0,0,cv.width,cv.height);
  w=await T.createWorker('spa',1,{logger:m=>{if(m&&m.status==='recognizing text')status('Leyendo la imagen… '+Math.round((m.progress||0)*100)+' %');else if(m&&m.status)status('Preparando el lector…');}});
  // modo de texto disperso: un unifilar es un dibujo con etiquetas sueltas, no un párrafo
  await w.setParameters({tessedit_pageseg_mode:'11'});
  boxes=dashBoxes(imgEl);
  const r=await w.recognize(cv);const d=r&&r.data||{};
  txt=(d.text||'').trim();how='ocr';$('dgText').value=txt;
  pos=(d.words||[]).filter(q=>q.text&&q.bbox).map(q=>({s:q.text,x:(q.bbox.x0+q.bbox.x1)/2/cv.width,y:(q.bbox.y0+q.bbox.y1)/2/cv.height}));
  if(!txt){fail('No encontré texto en la imagen. Prueba con una foto más nítida o un PDF, o escribe los datos abajo.');}
  else run();}
 catch(e){fail('No pude usar el lector de imágenes aquí. En la vista previa de Claude no se pueden descargar sus datos; en tu página de GitHub sí. Mientras, escribe o pega el texto del diagrama abajo.');}
 if(w)try{await w.terminate();}catch(e){}
 busy=false;b.disabled=false;}


/* ---------- arreglos de lo que se ve mal leído ---------- */
// Corrige errores típicos del OCR y piezas que faltan, y deja anotado cada cambio para que se revise.
function fixup(o,out){const fx=[],kv=v=>String(+v.toFixed(2)).replace('.',',');
 if(out&&out.mva>100&&out.mva/10>=2.5&&out.mva/10<=100){fx.push('Potencia: leí '+kv(out.mva)+' MVA, que no es común; la dejé en '+kv(out.mva/10)+' MVA.');o.mva=out.mva/10;}
 (o.aux||[]).forEach((a,k)=>{const m=/^\s*(\d+(?:[.,]\d+)?)\s*kV/i.exec(a.spec||'');if(!m)return;const v=+m[1].replace(',','.');
  if(v<5&&o.vmt>=10&&Math.abs(10+v-o.vmt)<=1.5){const nv=kv(10+v);fx.push('Servicio propio '+(k+1)+': leí '+m[1]+' kV, seguro le faltó el 1; lo puse en '+nv+' kV.');a.spec=a.spec.replace(m[0],nv+' kV');}});
 const fixPre=(arr,what)=>{if(!arr||arr.length<2)return arr;const cnt={};arr.forEach(v=>{const c=(/^[A-Z]/.exec(v)||[])[0];if(c)cnt[c]=(cnt[c]||0)+1;});
  const L=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];if(!L||cnt[L]<2)return arr;
  return arr.map(v=>{const m=/^[1Il|!](\d{2,4})$/.exec(v)||/^(\d{3,4})$/.exec(v);if(m){const nv=L+m[1];fx.push(what+': leí "'+v+'"; lo cambié a '+nv+' como los demás.');return nv;}return v;});};
 o.names=fixPre(o.names,'Nombre de salida');X.tn=fixPre(X.tn,'Nombre de transformador');
 if(o.names&&o.names.length){const seen={};o.names=o.names.map(v=>{if(seen[v]){seen[v]++;const nv=v+'-'+seen[v];fx.push('La salida '+v+' salía repetida; la segunda quedó como '+nv+'.');return nv;}seen[v]=1;return v;});
  if(o.names.length<o.nF){const add=[];for(let j=o.names.length;j<o.nF;j++){add.push('Salida '+(j+1));}fx.push('Faltaban nombres para '+add.length+' salidas; les puse '+add.join(', ')+'.');o.names=o.names.concat(add);}}
 if(X.tpImg)fx.push('Los TP de una barra no tienen rótulo; los ubiqué por su símbolo en el dibujo.');
 if(o.split&&o.nT===2&&X.tp===1)fx.push('Leí los TP de una sola barra; dibujé también los de la otra, como es usual con barra partida.');
 (X.tbGuess||[]).forEach(b=>fx.push('No leí el nombre de una barra de transferencia; por la regla de las demás la llamé '+b+'.'));
 if(o.nT===2&&X.tn.length===1){X.tn=X.tn.concat(['T2']);fx.push('Solo leí el nombre de un transformador; al segundo le puse T2.');}
 if(o.split&&(o.n1==null||o.n1<1||o.n1>=o.nF)&&o.nF>1){o.n1=Math.ceil(o.nF/2);fx.push('No supe cuántas salidas van en cada barra; repartí '+o.n1+' y '+(o.nF-o.n1)+'.');}
 if(o.gen&&o.gen.mw>o.mva*o.nT*1.5)fx.push('El generador de '+kv(o.gen.mw)+' MW es más grande que los transformadores; revisa si leí bien sus MW.');
 return fx;}
/* ---------- mostrar lo encontrado y llenar la revisión ---------- */
function showFix(){const e=$('dgFix');if(!e)return;const f=X.fixes||[];e.hidden=!f.length;e.innerHTML=f.length?'<b>Lo que corregí o supuse (revísalo):</b><ul>'+f.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':'';}
function run(){const t=$('dgText').value;const {out,F,ex}=detect(t,t===txt?pos:null);
 const src=how==='ocr'?' leído de la imagen':how==='pdf'?' del PDF':'';
 readOK=F.some(f=>!/^(rel|oth|oosl|notes)$/.test(f.k));
 $('dgFound').innerHTML=readOK?`<p class="dsub">Encontré esto en el texto${src}. Lo que no encontré queda como estaba. Revisa y corrige a la derecha antes de construir.</p><ul class="dfl">`+F.map(f=>`<li><b>${esc(f.t)}:</b> ${esc(f.v)}<small>${esc(f.e)}</small></li>`).join('')+'</ul>'
  :`<p class="dsub bad">No encontré datos del diagrama en el texto${src}. Igual puedes construirla: se arma con valores generales y la corriges. También puedes escribir en "Texto del diagrama", por ejemplo "138/13,8 kV, 2 transformadores de 50 MVA, alimentadores L1 a L9", o ajusta la revisión a mano.</p>`;
 if(how==='ocr'||!readOK)$('dgTextBox').open=true;
 status(readOK?(how==='ocr'?'Leí el texto de la imagen. La lectura de imágenes se equivoca a veces: revisa lo encontrado antes de construir.':'Leí el texto. Revisa lo encontrado antes de construir.'):'No encontré datos del diagrama.',readOK?'ok':'bad');
 const o=Object.assign(readForm(),out);
 X.lay=ex.lay||null;X.tb=ex.tb||[];X.tbGuess=ex.tbGuess||[];X.no24=ex.no24||[];X.tpImg=!!ex.tpImg;X.tp=ex.tpx?ex.tpx.length:(F.some(f=>f.k==='tp')?1:0);X.tn=ex.tn||[];X.bn=ex.bn||[];X.tie=ex.tie||'';X.tts=ex.tts||[];X.name=ex.name||'';X.notes=ex.notes||[];X.gname=ex.gen&&ex.gen.name||'';
 if(ex.names)o.names=ex.names;else if(out.nF)o.names=[];
 if(ex.n1!=null)o.n1=ex.n1;else if(out.split)o.n1=null;
 if(ex.tieOpen!=null)o.tieOpen=ex.tieOpen;
 if(ex.gen)o.gen={mw:ex.gen.mw||0,name:ex.gen.name,bus:ex.gen.bus||1};
 if(ex.aux)o.aux=ex.aux.map((a,k)=>({spec:a.spec,bus:a.bus||k+1}));
 o.oos=[...new Set([...(ex.oosHint||[]),...(ex.oosBox||[])])].sort((a,b)=>a-b);o.oosT=(ex.oosTBox||[]).slice(0,2).map(Boolean);
 X.fixes=fixup(o,out);if(!readOK)X.fixes.unshift('No pude leer datos del diagrama; armé con valores generales para que corrijas en la revisión.');
 fill(o);edited=false;showFix();
 const fo=$('dgFound');if(fo&&fo.scrollIntoView&&matchMedia('(max-width:760px)').matches)fo.scrollIntoView({block:'start',behavior:'smooth'});}

/* ---------- construir ---------- */
function build(){
 const o=readForm();
 const T={nL:o.nL,nT:o.nT,nF:o.nF,split:o.split,cap:o.cap,capMvar:o.capMvar,ali:o.ali,src:fname||'datos escritos a mano',name:X.name,
  names:o.names,tn:X.tn.slice(0,o.nT),bn:o.split||o.trf?X.bn:[],tie:o.split?X.tie:'',tieOpen:o.split?o.tieOpen:0,n1:o.split?o.n1:null,trf:o.trf,
  gen:o.gen&&o.gen.mw>0?o.gen:null,aux:o.aux,oos:o.oos,oosT:o.oosT,tts:o.trf?(X.tts||[]).slice(0,2):[],notes:X.notes,fixes:(X.fixes||[]).slice(0,8),lay:X.lay||null,tb:o.trf?(X.tb||[]).slice(0,2):[],tp:Math.min(2,X.tp||0),no24:o.trf?(X.no24||[]).filter(j=>j<o.nF):[],
  p:{vat:o.vat,vmt:o.vmt,mva:o.mva*o.nT,z:o.z,n:o.nF}};
 try{localStorage.setItem(KEY,JSON.stringify(T));localStorage.setItem(PK,JSON.stringify(T.p));if(SUB.pre&&SUB.pre.opt)SUB.pre.opt({ali:o.ali});}
 catch(e){status('No pude guardar en este navegador, así que no puedo reconstruir la escena.','bad');return;}
 status('Construyendo…','ok');noHash();setTimeout(()=>location.reload(),60);}
function noHash(){try{if(location.hash==='#unifilar')history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
function reset(){try{localStorage.removeItem(KEY);localStorage.setItem(PK,JSON.stringify({vat:138,vmt:34.5,mva:25,z:10,n:4}));}catch(e){}noHash();location.reload();}

/* ---------- abrir y cerrar la ventana ---------- */
function show(){const d=$('dgm');d.hidden=false;document.body.classList.add('dgon');fill(cur());$('dgClose').focus();}
function hide(){$('dgm').hidden=true;document.body.classList.remove('dgon');noHash();}
function banner(){const e=$('dgBanner');if(!e)return;if(!TOP.src){e.hidden=true;return;}
 const n=TOP.nF||(((window.Engine&&Engine.params&&Engine.params())||{}).n);e.hidden=false;const pl=(k,a,b)=>k+' '+(k===1?a:b);
 const parts=[pl(TOP.nL,'línea','líneas'),pl(TOP.nT,'transformador','transformadores')+(TOP.tn&&TOP.tn.length?' ('+TOP.tn.join(', ')+')':''),pl(n,'alimentador','alimentadores')];
 if(TOP.split)parts.push('dos barras'+(TOP.tie?' con enlace '+TOP.tie+(TOP.tieOpen?' abierto':' cerrado'):' con enlace'));
 if(TOP.trf)parts.push('barras de transferencia');if(TOP.gen)parts.push('generador '+TOP.gen.name+' de '+fk(TOP.gen.mw)+' MW');
 if(TOP.aux&&TOP.aux.length)parts.push(pl(TOP.aux.length,'servicio propio','servicios propios'));if(TOP.cap)parts.push('banco de capacitores');
 const off=(TOP.oos||[]).map(j=>(TOP.names&&TOP.names[j])||'alimentador '+(j+1));if(off.length)parts.push(off.join(' y ')+' fuera de servicio');
 const sp=e.querySelector('span');sp.textContent=`Armada desde tu diagrama${TOP.name?' de la subestación '+TOP.name:''} (${TOP.src}): ${parts.join(', ')}.`;
 const w=document.createElement('small');w.className='dw';w.textContent='La lectura automática puede equivocarse'+((TOP.fixes||[]).length?'; corregí o supuse '+TOP.fixes.length+(TOP.fixes.length===1?' cosa':' cosas')+', revísalas en el diagrama.':'; revísala en el diagrama.');sp.appendChild(w);}
SUB.dgmBanner=banner;

function wire(){if(!$('dgm'))return;
 document.querySelectorAll('[data-dgm]').forEach(b=>b.addEventListener('click',show));
 $('dgClose').addEventListener('click',hide);$('dgm').addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
 $('dgFile').addEventListener('change',e=>{open(e.target.files[0]);e.target.value='';});
 $('dgPage').addEventListener('change',e=>showPage(+e.target.value).catch(()=>status('No pude dibujar esa página.','bad')));
 $('dgOcrBtn').addEventListener('click',ocr);
 $('dgRun').addEventListener('click',()=>{how=how||'texto';run();});
 const ed=()=>{edited=true;draw();};$('dgForm').addEventListener('input',ed);$('dgForm').addEventListener('change',ed);
 $('dgBuild').addEventListener('click',build);$('dgReset').addEventListener('click',reset);
 $('dgZin').addEventListener('click',()=>zoom(1.4));$('dgZout').addEventListener('click',()=>zoom(1/1.4));
 // los escenarios del simulador no deben deshacer lo que se armó desde el diagrama
 const lc=$('liveChips');if(lc)lc.addEventListener('click',e=>{if(TOP.src&&TOP.p&&e.target.closest('.chip'))setTimeout(()=>window.Engine&&Engine.apply&&Engine.apply(TOP.p),0);});
 banner();}
let zf=1;function zoom(k){zf=Math.min(6,Math.max(1,zf*k));const v=$('dgView');v.style.setProperty('--zf',zf);}

function after(){wire();
 // valores pendientes de una construcción: se aplican cuando el simulador ya arrancó
 let p=null;try{p=JSON.parse(localStorage.getItem(PK)||'null');}catch(e){}
 if(p&&window.Engine&&Engine.apply){const v={};['vat','vmt','mva','z','n'].forEach(k=>{if(typeof p[k]==='number'&&isFinite(p[k]))v[k]=p[k];});
  // el simulador puede tardar en arrancar: se espera a que tenga parámetros antes de aplicar
  let tries=0;const go=()=>{const P=Engine.params&&Engine.params();if(P&&P.pid){Engine.apply(v);try{localStorage.removeItem(PK);}catch(e){}if(SUB.dgmBanner)SUB.dgmBanner();}else if(++tries<150)setTimeout(go,100);};go();}
 if(location.hash==='#unifilar')show();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(after,0));else setTimeout(after,0);
})();
