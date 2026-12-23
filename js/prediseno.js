/*
  Prediseño: lista de equipos que sale de la configuración de la subestación,
  con los campos de costo en blanco para que los llene quien compra.
  No trae precios: el total solo suma lo que la persona escribe.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
*/
(function(){
const SUB=window.SUB=window.SUB||{};
const KEY='sim3d:subestacion:pre',SQ3=Math.sqrt(3);
const $=id=>document.getElementById(id);
const fk=(v,d)=>Number(v).toFixed(d==null?(v%1?1:0):d).replace('.',',');
const up=(list,x)=>list.find(v=>v>=x)||list[list.length-1];
const IN=[630,1250,1600,2000,2500,3150,4000],ICC=[12.5,16,20,25,31.5,40,50,63];
const CTP=[50,75,100,150,200,300,400,600,800,1000,1200,1500,2000,2500,3000,4000];
const UM={13.8:[15,95],24.9:[27,125],34.5:[38,200],69:[72.5,350],138:[145,650],230:[245,900]};
const PR={13.8:[10,8.4],24.9:[18,15.3],34.5:[27,22],69:[60,48],138:[120,98],230:[192,152]};
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- estado guardado: solo lo que escribe la persona ---------- */
let st={opt:{nombre:'',moneda:'',imp:'',imprev:'',ali:'int',scada:1,med:1,rep:0},row:{},extra:[],nx:1};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object'){Object.assign(st.opt,s.opt||{});st.row=s.row||{};st.extra=Array.isArray(s.extra)?s.extra:[];st.nx=s.nx||1;}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}};

/* ---------- números: acepta 1,234.56 · 1.234,56 · 1234.5 ---------- */
function num(s){s=String(s==null?'':s).replace(/[^\d.,-]/g,'');if(!s)return null;
 const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
 if(c>=0&&d>=0)s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
 else if(c>=0)s=(s.indexOf(',')!==c||(/^-?[1-9]\d{0,2},\d{3}$/.test(s)))?s.replace(/,/g,''):s.replace(',','.');
 else if(d>=0&&s.indexOf('.')!==d)s=s.replace(/\./g,'');
 const v=parseFloat(s);return isFinite(v)?v:null;}
const NF=new Intl.NumberFormat('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>(st.opt.moneda?esc(st.opt.moneda)+' ':'')+NF.format(v);

/* ---------- lista de equipos a partir de la configuración ---------- */
function items(P){
 const TP=SUB.TOP||{},nT=TP.nT===2?2:1,nL=TP.nL===2?2:1,Vh=P.vat,Vm=P.vmt,S=P.mva,St=S/nT,n=TP.nF>6&&Math.round(P.n)===6?TP.nF:Math.round(P.n);
 const IbH=St/(SQ3*Vh)*1000,IbM=S/(SQ3*Vm)*1000,iccH=P.scc/(SQ3*Vh),z1=S/P.scc+P.z/100,iccM=S/(SQ3*Vm)/z1;
 const [umH,bilH]=UM[Vh]||['–','–'],[umM,bilM]=UM[Vm]||['–','–'],[urH,mcH]=PR[Vh]||['–','–'],[urM,mcM]=PR[Vm]||['–','–'];
 const inH=Math.max(1250,up(IN,1.25*IbH)),icH=up(ICC,iccH*1.1),inM=up(IN,1.25*IbM),icM=up(ICC,iccM*1.1),inF=up(IN,Math.max(630,1.5*P.pick51));
 const kv=v=>fk(v)+' kV',ctH=up(CTP,1.2*IbH),ctM=up(CTP,1.2*IbM),ctF=up(CTP,1.2*Math.max(P.pick51,IbM/n));
 const rec=st.opt.ali==='rec',R=[];
 const it=(g,id,name,spec,q,u)=>R.push({g,id,name,spec,q,u});
 it('Patio de alta tensión','at-pr','Pararrayos de óxido de zinc, clase estación',`Ur ${fk(urH)} kV · MCOV ${fk(mcH)} kV · 10 kA · con contador de descargas`,3*nL,'pza');
 it('Patio de alta tensión','at-tp','Transformador de potencial capacitivo (TP)',`${fk(Vh*1000,0)}/√3 : 115/√3 V · Um ${fk(umH)} kV · BIL ${bilH} kV`,3*nL,'pza');
 it('Patio de alta tensión','at-89l','Seccionador tripolar de apertura central (89-L)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA · mando motorizado`,nL,'juego');
 if(nL!==nT)it('Patio de alta tensión','at-bar','Barra de alta tensión con aisladores de soporte',`${kv(Vh)} · ≥ ${inH} A · une ${nL===2?'las dos líneas':'la línea'} con ${nT===2?'los dos transformadores':'el transformador'}`,1,'juego');
 it('Patio de alta tensión','at-52','Interruptor de potencia SF6, tanque vivo (52-T)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA · BIL ${bilH} kV`,nT,'pza');
 it('Patio de alta tensión','at-tc','Transformador de corriente (TC)',`${ctH}:5 A (o :1 A) · núcleos de protección y medición · Um ${fk(umH)} kV`,3*nT,'pza');
 it('Patio de alta tensión','at-89t','Seccionador tripolar con cuchilla de puesta a tierra (89-T / 89-TT)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA`,nT,'juego');
 it('Patio de alta tensión','at-ais','Cadenas de aisladores, herrajes y conectores de AT',`Para ${kv(Vh)}`,nL,'juego');
 it('Transformador','tr','Transformador de potencia trifásico con OLTC',`${fk(St)} MVA ONAF (ONAN ≈ 80 %, confirmar) · ${kv(Vh)}/${kv(Vm)} · Dyn1 · Z ${fk(P.z,1)} % · OLTC ±16 × 0,625 % · BIL ${bilH}/${bilM} kV`,nT,'pza');
 it('Transformador','tr-pr','Pararrayos de MT junto al transformador',`Ur ${fk(urM)} kV · MCOV ${fk(mcM)} kV · 10 kA`,3*nT,'pza');
 it('Transformador','tr-ac','Aceite, accesorios y monitoreo del transformador','Buchholz, válvula de alivio, termómetros, monitoreo de gases (si se pide)',nT,'juego');
 it('Media tensión y alimentadores','mt-52','Interruptor principal de MT (52-B)',`Um ${fk(umM)} kV · ${inM} A · ${fk(icM)} kA · vacío o SF6`,nT,'pza');
 it('Media tensión y alimentadores','mt-89','Seccionador tripolar de MT (89-B)',`Um ${fk(umM)} kV · ${inM} A`,nT,'juego');
 it('Media tensión y alimentadores','mt-bar','Barra de MT en tubo de aluminio con aisladores de soporte',`${kv(Vm)} · ≥ ${up(IN,1.25*IbM*nT)} A · ≈ 32 m por fase${TP.split?' · en dos secciones':''}`,1,'juego');
 if(TP.split){it('Media tensión y alimentadores','mt-tie','Interruptor de enlace de barras (52-E)',`Um ${fk(umM)} kV · ${inM} A · ${fk(icM)} kA`,1,'pza');
  it('Media tensión y alimentadores','mt-tie89','Seccionadores del enlace de barras',`Um ${fk(umM)} kV · ${inM} A`,2,'juego');}
 if(TP.cap){it('Media tensión y alimentadores','cap-bc','Banco de capacitores en estrella con su estructura',`${TP.capMvar||'Mvar a definir'} · ${kv(Vm)} · con fusibles por unidad y protección de desbalance`,1,'juego');
  it('Media tensión y alimentadores','cap-52','Interruptor o reconectador del banco de capacitores',`Um ${fk(umM)} kV · apto para maniobra de capacitores`,1,'pza');}
 if(TP.trf){const ns=TP.split?2:1;
  it('Media tensión y alimentadores','tr-bar','Barra de transferencia con aisladores de soporte',`${kv(Vm)} · ≥ ${inM} A${ns===2?' · una por cada barra principal':''}`,ns,'juego');
  it('Media tensión y alimentadores','tr-52','Interruptor de transferencia',`Um ${fk(umM)} kV · ${inM} A · ${fk(icM)} kA`,ns,'pza');
  it('Media tensión y alimentadores','tr-89','Seccionadores del interruptor de transferencia',`Um ${fk(umM)} kV · ${inM} A`,2*ns,'juego');
  it('Media tensión y alimentadores','tr-byp','Seccionador de by-pass de cada alimentador (25)',`Um ${fk(umM)} kV · ${inF} A`,n,'juego');}
 if(TP.gen&&TP.gen.mw>0){const inG=up(IN,1.25*TP.gen.mw*1000/(Math.sqrt(3)*Vm*.85));
  it('Media tensión y alimentadores','gen-52','Interruptor de conexión del generador',`Generador ${TP.gen.name||''} de ${fk(TP.gen.mw)} MW · Um ${fk(umM)} kV · ${inG} A · ${fk(icM)} kA`,1,'pza');
  it('Media tensión y alimentadores','gen-89','Seccionador de la bahía del generador',`Um ${fk(umM)} kV · ${inG} A`,1,'juego');
  it('Protección, control y medición','gen-pr','Relé de protección de interconexión del generador','Con funciones de tensión, frecuencia y sobrecorriente direccional según la empresa eléctrica',1,'pza');}
 (TP.aux||[]).forEach((a,k)=>{it('Servicio propio','sp-tr'+(k+1),'Transformador de servicio propio'+((TP.aux||[]).length>1?' '+(k+1):''),a.spec||`Primario ${kv(Vm)} · secundario y kVA a definir`,1,'juego');
  it('Servicio propio','sp-fu'+(k+1),'Cortacircuitos fusible del servicio propio'+((TP.aux||[]).length>1?' '+(k+1):''),`Um ${fk(umM)} kV · fusible según el transformador`,3,'pza');});
 if(rec){
  it('Media tensión y alimentadores','al-rec','Reconectador trifásico con control electrónico',`Um ${fk(umM)} kV · ${up(IN,Math.max(630,1.5*P.pick51))} A · ${fk(icM)} kA · 50/51/50N/51N/79`,n,'pza');
  it('Media tensión y alimentadores','al-byp','Juego de seccionadores de by-pass del reconectador',`Um ${fk(umM)} kV`,n,'juego');
 }else{
  it('Media tensión y alimentadores','al-52','Interruptor de alimentador, tanque muerto con TC de boquilla',`Um ${fk(umM)} kV · ${inF} A · ${fk(icM)} kA · TC ${ctF}:5 A`,n,'pza');
  it('Media tensión y alimentadores','al-89','Seccionador tripolar de alimentador',`Um ${fk(umM)} kV · ${inF} A`,n,'juego');
 }
 it('Media tensión y alimentadores','al-pr','Pararrayos de salida de alimentador',`Ur ${fk(urM)} kV · MCOV ${fk(mcM)} kV`,3*n,'pza');
 it('Media tensión y alimentadores','al-cab','Conductores, conectores y herrajes de MT','Bajantes, puentes y salidas al pórtico',1,'juego');
 it('Protección, control y medición','pc-87','Relé diferencial de transformador 87T con bloqueo 86T','Con respaldo 50/51 del lado de AT',nT,'pza');
 if(!rec)it('Protección, control y medición','pc-51','Relé de alimentador 50/51/50N/51N/79',`Arranque 51 ajustado en ${P.pick51} A en este prediseño`,n,'pza');
 it('Protección, control y medición','pc-tab','Tableros de protección y control','Gabinetes con mando, alarmas y borneras',nT+Math.ceil(n/2),'pza');
 it('Protección, control y medición','pc-cab','Cable de control apantallado','Tramos por canaleta desde cada equipo a la caseta',1,'lote');
 if(+st.opt.scada)it('Protección, control y medición','pc-sca','SCADA: RTU o controlador de subestación y comunicaciones','IEC 61850 o DNP3 según la empresa eléctrica',1,'juego');
 if(+st.opt.med)it('Protección, control y medición','pc-med','Medición comercial','Medidor clase 0,2S con TC y TP de medición (si la empresa los exige aparte)',1,'juego');
 it('Servicios auxiliares','sa-tr','Transformador de servicios propios','kVA a definir con la carga de la subestación',1,'pza');
 it('Servicios auxiliares','sa-bat','Banco de baterías y cargador de 125 Vcc','Autonomía a definir (típico 4 a 8 h)',1,'juego');
 it('Servicios auxiliares','sa-tab','Tableros de servicios auxiliares CA y CC','',1,'juego');
 it('Servicios auxiliares','sa-ilu','Alumbrado del patio y tomacorrientes','',1,'lote');
 it('Puesta a tierra y obra civil','tc-mal','Conductor de cobre desnudo para la malla de tierra','4/0 AWG típico · patio de 62 × 44 m con retícula de 6 m · confirmar con estudio IEEE 80',980,'m');
 it('Puesta a tierra y obra civil','tc-var','Varillas de puesta a tierra y soldadura exotérmica','Varilla de 3 m',24,'pza');
 it('Puesta a tierra y obra civil','tc-gra','Grava de alta resistividad para el patio','Capa de 15 cm sobre 62 × 44 m',410,'m³');
 it('Puesta a tierra y obra civil','tc-est','Estructuras metálicas galvanizadas','Pórtico de entrada, soportes de equipos, estructura de barra y pórtico de salidas',1,'lote');
 it('Puesta a tierra y obra civil','tc-mas','Mástiles de blindaje','≈ 15 m · diseño por esfera rodante',3,'pza');
 it('Puesta a tierra y obra civil','tc-cim','Cimentaciones de equipos y base del transformador','Con fosa de contención de aceite',1,'lote');
 it('Puesta a tierra y obra civil','tc-can','Canaletas de cables con tapa de concreto','',95,'m');
 it('Puesta a tierra y obra civil','tc-cer','Cerca perimetral de malla ciclón aterrizada','Con portón vehicular',212,'m');
 it('Puesta a tierra y obra civil','tc-cas','Caseta de control','≈ 8 × 4 m',34,'m²');
 it('Puesta a tierra y obra civil','tc-ter','Terracería, drenajes y camino de acceso','',1,'global');
 it('Montaje e ingeniería','mi-ing','Ingeniería de detalle','Planos, memorias y listas de materiales',1,'global');
 it('Montaje e ingeniería','mi-est','Estudios eléctricos','Cortocircuito, coordinación de protecciones, malla de tierra y blindaje',1,'global');
 it('Montaje e ingeniería','mi-mon','Montaje electromecánico','',1,'global');
 it('Montaje e ingeniería','mi-pru','Pruebas y puesta en servicio','',1,'global');
 it('Montaje e ingeniería','mi-tra','Transporte y seguros','',1,'global');
 if(+st.opt.rep)it('Montaje e ingeniería','mi-rep','Repuestos','Un juego de pararrayos, TC y TP de cada nivel de tensión',1,'juego');
 st.extra.forEach(x=>R.push({g:'Partidas agregadas',id:x.id,name:x.name||'',spec:x.spec||'',q:1,u:x.u||'pza',extra:true}));
 return R;
}

/* ---------- dibujo ---------- */
let lastKey='',lastP=null;
function rowQ(r){const o=st.row[r.id];const q=o&&o.q!=null&&o.q!==''?num(o.q):null;return q==null?r.q:q;}
function render(P){
 const box=$('preBody');if(!box)return;lastP=P;
 const R=items(P),groups=[...new Set(R.map(r=>r.g))];
 box.innerHTML=groups.map(g=>`<h3>${g}</h3>`+R.filter(r=>r.g===g).map(r=>{const o=st.row[r.id]||{},q=o.q!=null&&o.q!==''?o.q:'';
  return `<div class="pr" data-id="${r.id}">
   <div class="pn">${r.extra?`<input class="en" data-k="name" value="${esc(r.name)}" placeholder="Descripción de la partida" aria-label="Descripción"><input class="es" data-k="spec" value="${esc(r.spec)}" placeholder="Especificación" aria-label="Especificación">`:`<b>${esc(r.name)}</b><small>${esc(r.spec)}</small>`}</div>
   <label class="pq"><span>Cantidad</span><input data-k="q" inputmode="decimal" value="${esc(q)}" placeholder="${String(r.q).replace('.',',')}"><i>${r.extra?`<input class="eu" data-k="u" value="${esc(r.u)}" aria-label="Unidad">`:esc(r.u)}</i></label>
   <label class="pm"><span>Marca y modelo</span><input data-k="m" value="${esc(o.m||'')}" placeholder="Sin marca"></label>
   <label class="pp"><span>Precio unitario</span><input data-k="p" inputmode="decimal" value="${esc(o.p||'')}" placeholder="Sin precio"></label>
   <div class="ps"><span>Subtotal</span><output>–</output></div>
   <label class="pt"><span>Proveedor o nota</span><input data-k="n" value="${esc(o.n||'')}" placeholder="Opcional"></label>
   ${r.extra?'<button type="button" class="pdel" aria-label="Quitar partida">Quitar</button>':''}
  </div>`;}).join('')).join('');
 totals();}
function totals(){
 if(!lastP)return;const R=items(lastP);let sub=0,np=0;
 R.forEach(r=>{const o=st.row[r.id]||{},p=num(o.p),q=rowQ(r),el=document.querySelector(`.pr[data-id="${r.id}"] output`);
  if(el)el.closest('.pr').classList.toggle('hasp',p!=null);
  if(p!=null&&q!=null){sub+=p*q;np++;if(el)el.textContent=money(p*q);}else if(el)el.textContent='–';});
 const tc=$('tabCount');if(tc)tc.textContent=np?`${np}/${R.length}`:'';
 const ci=num(st.opt.imprev),tx=num(st.opt.imp);
 const vC=ci!=null?sub*ci/100:0,vT=tx!=null?(sub+vC)*tx/100:0;
 $('preTot').classList.toggle('has',!!np);
 $('preTot').innerHTML=np?`<div><span>Subtotal de equipos y obras</span><b>${money(sub)}</b></div>`+
  (ci!=null?`<div><span>Imprevistos ${String(ci).replace('.',',')} %</span><b>${money(vC)}</b></div>`:'')+
  (tx!=null?`<div><span>Impuestos ${String(tx).replace('.',',')} %</span><b>${money(vT)}</b></div>`:'')+
  `<div class="tt"><span>Total</span><b>${money(sub+vC+vT)}</b></div><p class="hint">${np} de ${R.length} partidas con precio. El total solo suma las partidas que tienen precio.</p>`
  :`<p class="hint">Todavía no hay precios. Escribe el precio unitario de cada partida y aquí aparece el total. Ninguna partida trae precio de ejemplo.</p>`;
}

/* ---------- exportar ---------- */
function table(){if(!lastP)return null;const R=items(lastP);
 const L=[['Cotización de subestación'+(st.opt.nombre?': '+st.opt.nombre:'')],[`${fk(lastP.mva)} MVA ${fk(lastP.vat)}/${fk(lastP.vmt)} kV, ${Math.round(lastP.n)} alimentadores`],['Moneda',st.opt.moneda||''],[],
  ['Código','Grupo','Partida','Especificación','Cantidad','Unidad','Marca y modelo','Precio unitario','Subtotal','Proveedor o nota']];
 R.forEach(r=>{const o=st.row[r.id]||{},p=num(o.p),qq=rowQ(r);L.push([r.id,r.g,r.name,r.spec,qq==null?'':qq,r.u,o.m||'',p==null?'':p,p!=null&&qq!=null?+(p*qq).toFixed(2):'',o.n||'']);});
 L.push([],['Imprevistos %',st.opt.imprev||''],['Impuestos %',st.opt.imp||''],[],['Especificaciones típicas de referencia: confirmar con los estudios y las normas de la empresa eléctrica.'],['© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.']);
 return L;}
function xlsxOut(btn){const L=table();if(!L||!SUB.xlsx){flash(btn,'No se pudo crear el archivo');return;}
 const H=L.findIndex(r=>r[0]==='Código'),rows=L.map(r=>r.slice());let last=H;
 for(let i=H+1;i<rows.length&&rows[i].length;i++){const r=i+1;rows[i][8]={f:`IF(AND(ISNUMBER(E${r}),ISNUMBER(H${r})),E${r}*H${r},"")`,v:rows[i][8]};last=i;}
 rows.splice(last+1,0,['','','Total','','','','','',{f:`SUM(I${H+2}:I${last+1})`}]);
 try{SUB.xlsx.save(SUB.xlsx.book([{name:'Cotización',rows,widths:[12,22,40,46,10,8,24,14,14,24],bold:[0,H,last+1]}]),'cotizacion-subestacion.xlsx');flash(btn,'Descargado');}catch(e){flash(btn,'No se pudo descargar aquí');}}
function flash(btn,msg){const old=btn.dataset.t||btn.textContent;btn.dataset.t=old;btn.textContent=msg;clearTimeout(btn._t);btn._t=setTimeout(()=>{btn.textContent=old;delete btn.dataset.t;},2500);}
function copyTxt(btn){const L=table();if(!L)return;const txt=L.map(r=>r.map(v=>String(v).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n');
 try{navigator.clipboard.writeText(txt).then(()=>flash(btn,'Copiado: pégalo en una hoja de cálculo o en un correo'),()=>flash(btn,'No se pudo copiar'));}catch(e){flash(btn,'No se pudo copiar');}}
function csv(){const L=table();if(!L)return;const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 const txt=L.map(r=>r.map(q).join(';')).join('\r\n'),blob=new Blob(['\ufeff'+txt],{type:'text/csv;charset=utf-8'});
 let framed=false;try{framed=window.top!==window;}catch(e){framed=true;}
 if(framed){copyTxt($('preCsv'));return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='cotizacion-subestacion.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}

/* ---------- leer una cotización pegada ---------- */
const nrm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const SYN=[[/apartarrayos?|descargador(es)?|pararrayo\b|surge arresters?|arresters?/g,'pararrayos'],[/\bbreakers?\b|disyuntor(es)?|interruptores/g,'interruptor'],[/cuchillas?|desconectador(es)?|seccionadores/g,'seccionador'],
 [/\btrafos?\b|transformers?|transformadores/g,'transformador'],[/reclosers?|reconectadores/g,'reconectador'],[/\brelays?\b|\brele\b|relevador(es)?|reles\b/g,'relé rele'],[/\bct'?s?\b/g,'tc'],[/\b(pt|vt)'?s?\b/g,'tp'],[/potencia capacitivo|capacitive/g,'capacitivo potencial']];
const STOP=new Set('para con del los las una uno por tipo clase cada tipico incluye segun desde hasta como mas sus este esta otro otra todo toda entre sobre bajo'.split(' '));
function toks(t){let x=nrm(t);SYN.forEach(([re,v])=>{x=x.replace(re,' '+v+' ');});
 const w=x.replace(/(\d),(\d)/g,'$1.$2').split(/[^a-z0-9.\-/]+/).map(v=>v.replace(/^[.\-/]+|[.\-/]+$/g,'')).filter(Boolean);
 return w.filter(v=>/\d/.test(v)?v.length>=2:(v.length>=4&&!STOP.has(v))||v==='tc'||v==='tp');}
const pre5=v=>/\d/.test(v)?v:v.slice(0,5);
function idx(){if(!lastP)return [];return items(lastP).map(r=>{const codes=((r.name.match(/\(([^)]+)\)/)||[])[1]||'').split('/').map(c=>nrm(c).trim().replace(/\s+/g,'')).filter(Boolean);
 return {r,n:[...new Set(toks(r.name).filter(v=>!/\d/.test(v)).map(pre5))],s:new Set(toks(r.spec).map(pre5)),codes};});}
function match(desc,ix){const t=toks(desc).map(pre5),ts=new Set(t),flat=nrm(desc).replace(/\s+/g,'');let best=null,bs=0;
 ix.forEach(e=>{let hit=0;e.n.forEach(w=>{if(ts.has(w))hit++;});let sc=e.n.length?hit/Math.sqrt(e.n.length):0;
  let sp=0;e.s.forEach(w=>{if(ts.has(w))sp+=/\d/.test(w)?.35:.12;});sc+=Math.min(sp,1);
  e.codes.forEach(c=>{if(c.length>=2&&new RegExp('(^|[^a-z0-9])'+c.replace(/[-/]/g,'[- ]?')+'($|[^a-z0-9])').test(nrm(desc)))sc+=c.length>2?1.4:.6;});
  if(sc>bs){bs=sc;best=e.r;}});
 return bs>=.95?best:null;}
const MONEY=/(?:US\$|USD|HNL|L\.?|\$|€)?\s?(?:\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,2})?|\d+[.,]\d{2})(?![\d])|(?:US\$|USD|HNL|L\.|\$|€)\s?\d+/g;
const SKIP=/^\s*(sub-?total|total|gran total|isv|iva|impuestos?|descuento|flete|validez|condiciones|forma de pago|tiempo de entrega|nota|observaciones?)\b/;
function splitLine(l,d){if(d==='\t')return l.split('\t');const out=[];let cur='',q=false;for(const ch of l){if(ch==='"'){q=!q;continue;}if(ch===d&&!q){out.push(cur);cur='';}else cur+=ch;}out.push(cur);return out;}
const HD={code:/^c[oó]d/,desc:/descrip|partida|concepto|equipo|producto|art[ií]culo|material|detalle|^item$/,q:/cant|qty|^ctd/,u:/^(unidad|und|u\.?m\.?|unit)$/,
 p:/unit|p\.?\s?u\b|precio(?!.*total)|valor u/,t:/total|importe|monto|subtotal/,m:/marca|fabric|brand|modelo|ref/,n:/proveedor|nota|observ/};
function parseQuote(text){
 const lines=String(text||'').split(/\r?\n/).map(l=>l.replace(/\u00a0/g,' ').trim()).filter(l=>/[a-z]/i.test(l));
 if(!lines.length)return [];
 const d=lines.filter(l=>l.includes('\t')).length>=Math.max(1,lines.length/3)?'\t':lines.filter(l=>l.split(';').length>2).length>=lines.length/2?';':lines.filter(l=>l.split('|').length>2).length>=lines.length/2?'|':null;
 const rows=lines.map(l=>d?splitLine(l,d).map(c=>c.trim()):[l]);
 let map=null,start=0;
 if(d){for(let i=0;i<Math.min(8,rows.length);i++){const m={};rows[i].forEach((c,j)=>{const x=nrm(c);for(const k in HD)if(m[k]==null&&HD[k].test(x)&&!(k==='p'&&/total/.test(x))){m[k]=j;break;}});
  if(Object.keys(m).length>=2&&(m.desc!=null||m.code!=null)){map=m;start=i+1;break;}}}
 const out=[];
 for(let i=start;i<rows.length;i++){const c=rows[i];let o={raw:lines[i]};
  if(map){const g=k=>map[k]!=null?c[map[k]]||'':'';o.code=nrm(g('code')).trim();o.desc=g('desc')||c.filter(v=>/[a-z]{3}/i.test(v)).sort((a,b)=>b.length-a.length)[0]||'';
   o.q=num(g('q'));o.p=num(g('p'));o.t=num(g('t'));o.m=g('m').trim();if(o.p==null&&o.t!=null&&o.q)o.p=o.t/o.q;}
  else{const line=c.join(' ');o.desc=d?(c.filter(v=>/[a-z]{3}/i.test(v)).sort((a,b)=>b.length-a.length)[0]||line):line;
   const mm=(line.match(MONEY)||[]).map(num).filter(v=>v!=null&&v>0);
   const UN='(?:pzas?|piezas?|und|unid(?:ades)?|u|juegos?|jgo|sets?|lotes?|global|gl|m|ml|metros?)',fm=line.search(MONEY),before=fm>0?line.slice(0,fm):'';
   const qm=before.match(new RegExp('(?:^|\\s)(\\d+(?:[.,]\\d+)?)\\s*(?:'+UN+'\\.?)?\\s*(?:US\\$|USD|HNL|L\\.?|\\$|€)?\\s*$','i'))||line.match(new RegExp('^\\s*(\\d+(?:[.,]\\d+)?)\\s*(?:x\\s*|'+UN+'\\.?\\s+)[a-z]','i'))||line.match(/cant(?:idad)?\.?\s*:?\s*(\d+(?:[.,]\d+)?)/i)||line.match(/\bx\s*(\d+)\b/i);
   o.q=qm?num(qm[1]||qm[2]):null;
   if(mm.length>=2){const a=mm[mm.length-2],b=mm[mm.length-1];
    if(o.q&&Math.abs(a*o.q-b)<=Math.max(1,b*.002)){o.p=a;o.t=b;}
    else if(!o.q&&a>0&&b>a&&Math.abs(b/a-Math.round(b/a))<.002&&b/a<=1000){o.p=a;o.t=b;o.q=Math.round(b/a);}
    else o.p=mm[0];}
   else if(mm.length===1)o.p=mm[0];
   const bm=line.match(/(?:marca|fabricante|brand)\s*:?\s*([A-Za-zÀ-ÿ0-9&.\-]+(?:\s+(?!modelo\b|mod\.)[A-Za-zÀ-ÿ&\-]{2,})?)/i),md=line.match(/(?:modelo|mod\.)\s*:?\s*([A-Za-z0-9\-./]+)/i);
   o.m=[bm&&bm[1].trim(),md&&md[1].trim()].filter(Boolean).join(' ');}
  if(SKIP.test(nrm(o.desc||''))||(!o.desc&&!o.code))continue;
  if(o.p==null&&!o.m&&!o.code)continue;
  out.push(o);}
 return out;}
let pq=[];
function readPaste(){const box=$('pqOut');if(!lastP||!box)return;const L=parseQuote($('pqText').value),ix=idx(),R=items(lastP);
 pq=L.map(o=>{const byCode=o.code&&R.find(r=>nrm(r.id)===o.code);const r=byCode||match(o.desc,ix);return Object.assign(o,{id:r?r.id:(o.p!=null?'new':'skip')});});
 if(!pq.length){box.innerHTML='<p class="pqm">No encontré líneas con precio o marca en el texto. Revisa que cada línea tenga la descripción y el precio.</p>';return;}
 const groups=[...new Set(R.map(r=>r.g))];
 const opts=id=>`<option value="skip"${id==='skip'?' selected':''}>No usar esta línea</option><option value="new"${id==='new'?' selected':''}>Agregar como partida nueva</option>`+groups.map(g=>`<optgroup label="${esc(g)}">`+R.filter(r=>r.g===g).map(r=>`<option value="${esc(r.id)}"${r.id===id?' selected':''}>${esc(r.name)}</option>`).join('')+'</optgroup>').join('');
 const f=v=>v==null?'':String(+v.toFixed(2));
 const nm=pq.filter(o=>o.id!=='skip'&&o.id!=='new').length;
 box.innerHTML=`<p class="pqm">Encontré ${pq.length} ${pq.length===1?'línea':'líneas'}; ${nm} ${nm===1?'coincide':'coinciden'} con partidas de la lista. Revisa y corrige antes de aplicar.</p><div class="pq">`+pq.map((o,i)=>`<div class="pqr${o.id==='skip'?' skip':''}" data-i="${i}"><q>${esc(o.raw)}</q>
  <label><span class="vh">Partida</span><select data-k="id" aria-label="Partida para esta línea">${opts(o.id)}</select></label>
  <div class="g"><label><span>Precio unitario</span><input data-k="p" inputmode="decimal" value="${f(o.p)}"></label><label><span>Cantidad</span><input data-k="q" inputmode="decimal" value="${f(o.q)}" placeholder="La de la lista"></label><label><span>Marca y modelo</span><input data-k="m" value="${esc(o.m||'')}"></label></div></div>`).join('')+
  `</div><div class="row2"><button class="btn pri" id="pqApply" type="button">Aplicar a la lista</button><button class="btn" id="pqCancel" type="button">Cancelar</button></div>`;}
function applyPaste(){const box=$('pqOut');let n=0,nn=0;const prov=$('pqProv').value.trim();
 box.querySelectorAll('.pqr').forEach(el=>{const o=pq[+el.dataset.i];const v=k=>el.querySelector(`[data-k="${k}"]`).value.trim();const id=v('id'),p=v('p'),q=v('q'),m=v('m');
  if(id==='skip'||(!p&&!m))return;let rid=id;
  if(id==='new'){rid='x'+(st.nx++);st.extra.push({id:rid,name:(o.desc||o.raw).slice(0,140),spec:'',u:'pza'});nn++;}
  const r=st.row[rid]=st.row[rid]||{};if(p)r.p=p;if(m)r.m=m;if(q)r.q=q;if(prov)r.n=prov;n++;});
 save();render(lastP);box.innerHTML=`<p class="pqm ok">Listo: llené ${n} ${n===1?'partida':'partidas'}${nn?`, ${nn} de ellas nuevas`:''}. Puedes seguir editando cada una en la lista.</p>`;$('pqText').value='';pq=[];}

/* ---------- eventos ---------- */
function wire(){
 const sec=$('pre');if(!sec||sec.dataset.w)return;sec.dataset.w=1;
 const O=st.opt;
 ['nombre','moneda','imp','imprev'].forEach(k=>{const el=$('po_'+k);el.value=O[k]||'';el.addEventListener('input',()=>{O[k]=el.value;save();totals();});});
 ['ali','scada','med','rep'].forEach(k=>{const el=$('po_'+k);el.value=String(O[k]);el.addEventListener('change',()=>{O[k]=k==='ali'?el.value:+el.value;save();render(lastP);});});
 $('preBody').addEventListener('input',e=>{const i=e.target.closest('input');const pr=e.target.closest('.pr');if(!i||!pr)return;const id=pr.dataset.id,k=i.dataset.k;
  if(id.startsWith('x')){const x=st.extra.find(v=>v.id===id);if(x&&(k==='name'||k==='spec'||k==='u')){x[k]=i.value;save();return;}}
  const o=st.row[id]=st.row[id]||{};o[k]=i.value;if(!o.q&&!o.p&&!o.n&&!o.m)delete st.row[id];save();totals();});
 $('preBody').addEventListener('click',e=>{const b=e.target.closest('.pdel');if(!b)return;const id=b.closest('.pr').dataset.id;st.extra=st.extra.filter(x=>x.id!==id);delete st.row[id];save();render(lastP);});
 $('preAdd').addEventListener('click',()=>{st.extra.push({id:'x'+(st.nx++),name:'',spec:'',u:'pza'});save();render(lastP);const all=document.querySelectorAll('#preBody .en');const l=all[all.length-1];if(l)l.focus();});
 $('preCsv').addEventListener('click',csv);
 $('preXlsx').addEventListener('click',e=>xlsxOut(e.currentTarget));
 $('preCopy').addEventListener('click',e=>copyTxt(e.currentTarget));
 $('pqRead').addEventListener('click',readPaste);
 $('pqOut').addEventListener('click',e=>{if(e.target.id==='pqApply')applyPaste();if(e.target.id==='pqCancel'){$('pqOut').innerHTML='';pq=[];}});
 $('pqOut').addEventListener('change',e=>{const s=e.target.closest('select');if(s)s.closest('.pqr').classList.toggle('skip',s.value==='skip');});
 $('preFil').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;$('preBody').dataset.f=b.dataset.f;$('preFil').querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));});
 $('prePrint').addEventListener('click',()=>{document.body.classList.add('printpre');setTimeout(()=>{try{print();}catch(e){}setTimeout(()=>document.body.classList.remove('printpre'),400);},50);});
 $('preClear').addEventListener('click',e=>{const btn=e.currentTarget;if(!btn.dataset.arm){btn.dataset.arm=1;const old=btn.textContent;btn.textContent='Toca otra vez para borrar';btn.classList.add('warn');setTimeout(()=>{delete btn.dataset.arm;btn.textContent=old;btn.classList.remove('warn');},3500);return;}delete btn.dataset.arm;btn.textContent='Borrar precios y marcas';btn.classList.remove('warn');for(const id in st.row){delete st.row[id].p;delete st.row[id].m;}save();render(lastP);});
 $('preQty').addEventListener('click',()=>{for(const id in st.row){delete st.row[id].q;}save();render(lastP);});
}
// propiedades de cada equipo para su ficha: partidas de la cotización que lo forman
const EQMAP={enlace:['mt-tie','mt-tie89'],generador:['gen-52','gen-89','gen-pr'],servicio:['sa-tr'],transferencia:['tr-bar','tr-52','tr-89','tr-byp'],capacitor:['cap-bc','cap-52'],linea:['at-ais'],
 pararrayos:['at-pr','tr-pr','al-pr'],tp:['at-tp'],seccionador:['at-89l','at-89t','mt-89','al-89'],interruptor:['at-52','mt-52','al-52','al-rec'],tc:['at-tc'],transformador:['tr','tr-ac'],
 barra:['at-bar','mt-bar'],alimentador:['al-52','al-89','al-pr','al-cab'],rele:['pc-87','pc-51'],malla:['tc-mal','tc-var','tc-gra'],caseta:['tc-cas','pc-tab','sa-bat','sa-tab'],blindaje:['tc-mas']};
function props(key){if(!lastP||!EQMAP[key])return '';const R=items(lastP).filter(r=>EQMAP[key].includes(r.id));if(!R.length)return '';
 const e=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 return `<div class="eprops"><h4>Propiedades para la cotización</h4>${R.map(r=>{const o=st.row[r.id]||{},q=rowQ(r),p=num(o.p);
  return `<div class="epr"><b>${e(r.name)}</b><span>${e(r.spec)}</span><span>Cantidad: ${q==null?'—':fk(q)} ${e(r.u)}${o.m?` · Marca y modelo: ${e(o.m)}`:''}${p!=null?` · Precio unitario: ${fk(p,2)} ${e(st.opt.moneda||'')}`:''}</span></div>`;}).join('')}
 <button class="btn sm" type="button" data-gocot>Ver en Cotizar</button></div>`;}

SUB.pre={props,opt(o){Object.assign(st.opt,o||{});save();},update(P){wire();const k=['vat','vmt','mva','z','scc','n','pick51'].map(x=>P[x]).join('|');if(k!==lastKey){lastKey=k;render(Object.assign({},P));
 const TP=SUB.TOP||{},nT=TP.nT===2?2:1,nF=TP.nF>6&&Math.round(P.n)===6?TP.nF:Math.round(P.n);const s=$('preSub');if(s)s.textContent=`${nT===2?'2 × '+fk(P.mva/2):fk(P.mva)} MVA · ${fk(P.vat)}/${fk(P.vmt)} kV · ${nF} ${nF===1?'alimentador':'alimentadores'}. Cambia la configuración con el botón Configurar y la lista se ajusta.`;}},items,num,parseQuote,match:d=>match(d,idx())};
})();
