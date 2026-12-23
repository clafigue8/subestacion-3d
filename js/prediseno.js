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
 const Vh=P.vat,Vm=P.vmt,S=P.mva,n=Math.round(P.n);
 const IbH=S/(SQ3*Vh)*1000,IbM=S/(SQ3*Vm)*1000,iccH=P.scc/(SQ3*Vh),z1=S/P.scc+P.z/100,iccM=S/(SQ3*Vm)/z1;
 const [umH,bilH]=UM[Vh]||['–','–'],[umM,bilM]=UM[Vm]||['–','–'],[urH,mcH]=PR[Vh]||['–','–'],[urM,mcM]=PR[Vm]||['–','–'];
 const inH=Math.max(1250,up(IN,1.25*IbH)),icH=up(ICC,iccH*1.1),inM=up(IN,1.25*IbM),icM=up(ICC,iccM*1.1),inF=up(IN,Math.max(630,1.5*P.pick51));
 const kv=v=>fk(v)+' kV',ctH=up(CTP,1.2*IbH),ctM=up(CTP,1.2*IbM),ctF=up(CTP,1.2*Math.max(P.pick51,IbM/n));
 const rec=st.opt.ali==='rec',R=[];
 const it=(g,id,name,spec,q,u)=>R.push({g,id,name,spec,q,u});
 it('Patio de alta tensión','at-pr','Pararrayos de óxido de zinc, clase estación',`Ur ${fk(urH)} kV · MCOV ${fk(mcH)} kV · 10 kA · con contador de descargas`,3,'pza');
 it('Patio de alta tensión','at-tp','Transformador de potencial capacitivo (TP)',`${fk(Vh*1000,0)}/√3 : 115/√3 V · Um ${fk(umH)} kV · BIL ${bilH} kV`,3,'pza');
 it('Patio de alta tensión','at-89l','Seccionador tripolar de apertura central (89-L)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA · mando motorizado`,1,'juego');
 it('Patio de alta tensión','at-52','Interruptor de potencia SF6, tanque vivo (52-T)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA · BIL ${bilH} kV`,1,'pza');
 it('Patio de alta tensión','at-tc','Transformador de corriente (TC)',`${ctH}:5 A (o :1 A) · núcleos de protección y medición · Um ${fk(umH)} kV`,3,'pza');
 it('Patio de alta tensión','at-89t','Seccionador tripolar con cuchilla de puesta a tierra (89-T / 89-TT)',`Um ${fk(umH)} kV · ${inH} A · ${fk(icH)} kA`,1,'juego');
 it('Patio de alta tensión','at-ais','Cadenas de aisladores, herrajes y conectores de AT',`Para ${kv(Vh)}`,1,'juego');
 it('Transformador','tr','Transformador de potencia trifásico con OLTC',`${fk(S)} MVA ONAF (ONAN ≈ 80 %, confirmar) · ${kv(Vh)}/${kv(Vm)} · Dyn1 · Z ${fk(P.z,1)} % · OLTC ±16 × 0,625 % · BIL ${bilH}/${bilM} kV`,1,'pza');
 it('Transformador','tr-pr','Pararrayos de MT junto al transformador',`Ur ${fk(urM)} kV · MCOV ${fk(mcM)} kV · 10 kA`,3,'pza');
 it('Transformador','tr-ac','Aceite, accesorios y monitoreo del transformador','Buchholz, válvula de alivio, termómetros, monitoreo de gases (si se pide)',1,'juego');
 it('Media tensión y alimentadores','mt-52','Interruptor principal de MT (52-B)',`Um ${fk(umM)} kV · ${inM} A · ${fk(icM)} kA · vacío o SF6`,1,'pza');
 it('Media tensión y alimentadores','mt-89','Seccionador tripolar de MT (89-B)',`Um ${fk(umM)} kV · ${inM} A`,1,'juego');
 it('Media tensión y alimentadores','mt-bar','Barra de MT en tubo de aluminio con aisladores de soporte',`${kv(Vm)} · ≥ ${up(IN,1.25*IbM)} A · ≈ 32 m por fase`,1,'juego');
 if(rec){
  it('Media tensión y alimentadores','al-rec','Reconectador trifásico con control electrónico',`Um ${fk(umM)} kV · ${up(IN,Math.max(630,1.5*P.pick51))} A · ${fk(icM)} kA · 50/51/50N/51N/79`,n,'pza');
  it('Media tensión y alimentadores','al-byp','Juego de seccionadores de by-pass del reconectador',`Um ${fk(umM)} kV`,n,'juego');
 }else{
  it('Media tensión y alimentadores','al-52','Interruptor de alimentador, tanque muerto con TC de boquilla',`Um ${fk(umM)} kV · ${inF} A · ${fk(icM)} kA · TC ${ctF}:5 A`,n,'pza');
  it('Media tensión y alimentadores','al-89','Seccionador tripolar de alimentador',`Um ${fk(umM)} kV · ${inF} A`,n,'juego');
 }
 it('Media tensión y alimentadores','al-pr','Pararrayos de salida de alimentador',`Ur ${fk(urM)} kV · MCOV ${fk(mcM)} kV`,3*n,'pza');
 it('Media tensión y alimentadores','al-cab','Conductores, conectores y herrajes de MT','Bajantes, puentes y salidas al pórtico',1,'juego');
 it('Protección, control y medición','pc-87','Relé diferencial de transformador 87T con bloqueo 86T','Con respaldo 50/51 del lado de AT',1,'pza');
 if(!rec)it('Protección, control y medición','pc-51','Relé de alimentador 50/51/50N/51N/79',`Arranque 51 ajustado en ${P.pick51} A en este prediseño`,n,'pza');
 it('Protección, control y medición','pc-tab','Tableros de protección y control','Gabinetes con mando, alarmas y borneras',1+Math.ceil(n/2),'pza');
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
   <label class="pp"><span>Precio unitario</span><input data-k="p" inputmode="decimal" value="${esc(o.p||'')}" placeholder="Sin precio"></label>
   <div class="ps"><span>Subtotal</span><output>–</output></div>
   <label class="pt"><span>Proveedor o nota</span><input data-k="n" value="${esc(o.n||'')}" placeholder="Opcional"></label>
   ${r.extra?'<button type="button" class="pdel" aria-label="Quitar partida">Quitar</button>':''}
  </div>`;}).join('')).join('');
 totals();}
function totals(){
 if(!lastP)return;const R=items(lastP);let sub=0,np=0;
 R.forEach(r=>{const o=st.row[r.id]||{},p=num(o.p),q=rowQ(r),el=document.querySelector(`.pr[data-id="${r.id}"] output`);
  if(p!=null&&q!=null){sub+=p*q;np++;if(el)el.textContent=money(p*q);}else if(el)el.textContent='–';});
 const ci=num(st.opt.imprev),tx=num(st.opt.imp);
 const vC=ci!=null?sub*ci/100:0,vT=tx!=null?(sub+vC)*tx/100:0;
 $('preTot').innerHTML=np?`<div><span>Subtotal de equipos y obras</span><b>${money(sub)}</b></div>`+
  (ci!=null?`<div><span>Imprevistos ${String(ci).replace('.',',')} %</span><b>${money(vC)}</b></div>`:'')+
  (tx!=null?`<div><span>Impuestos ${String(tx).replace('.',',')} %</span><b>${money(vT)}</b></div>`:'')+
  `<div class="tt"><span>Total</span><b>${money(sub+vC+vT)}</b></div><p class="hint">${np} de ${R.length} partidas con precio. El total solo suma las partidas que tienen precio.</p>`
  :`<p class="hint">Todavía no hay precios. Escribe el precio unitario de cada partida y aquí aparece el total. Ninguna partida trae precio de ejemplo.</p>`;
}

/* ---------- exportar ---------- */
function csv(){if(!lastP)return;const R=items(lastP),q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
 const L=[['Prediseño de subestación'+(st.opt.nombre?': '+st.opt.nombre:'')],[`${lastP.mva} MVA ${lastP.vat}/${lastP.vmt} kV, ${Math.round(lastP.n)} alimentadores`],['Moneda',st.opt.moneda||''],[],
  ['Grupo','Partida','Especificación','Cantidad','Unidad','Precio unitario','Subtotal','Proveedor o nota']];
 R.forEach(r=>{const o=st.row[r.id]||{},p=num(o.p),qq=rowQ(r);L.push([r.g,r.name,r.spec,qq==null?'':qq,r.u,p==null?'':p,p!=null&&qq!=null?+(p*qq).toFixed(2):'',o.n||'']);});
 L.push([],['Imprevistos %',st.opt.imprev||''],['Impuestos %',st.opt.imp||''],[],['Especificaciones típicas de referencia: confirmar con los estudios y las normas de la empresa eléctrica.'],['© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.']);
 const txt=L.map(r=>r.map(q).join(';')).join('\r\n'),blob=new Blob(['\ufeff'+txt],{type:'text/csv;charset=utf-8'});
 let framed=false;try{framed=window.top!==window;}catch(e){framed=true;}
 if(framed){const btn=$('preCsv'),old=btn.textContent;const done=ok=>{btn.textContent=ok?'Copiado: pégalo en Excel':'No se pudo copiar';setTimeout(()=>btn.textContent=old,2500);};
  try{navigator.clipboard.writeText(txt).then(()=>done(true),()=>done(false));}catch(e){done(false);}return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='prediseno-subestacion.csv';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500);}

/* ---------- eventos ---------- */
function wire(){
 const sec=$('pre');if(!sec||sec.dataset.w)return;sec.dataset.w=1;
 const O=st.opt;
 ['nombre','moneda','imp','imprev'].forEach(k=>{const el=$('po_'+k);el.value=O[k]||'';el.addEventListener('input',()=>{O[k]=el.value;save();totals();});});
 ['ali','scada','med','rep'].forEach(k=>{const el=$('po_'+k);el.value=String(O[k]);el.addEventListener('change',()=>{O[k]=k==='ali'?el.value:+el.value;save();render(lastP);});});
 $('preBody').addEventListener('input',e=>{const i=e.target.closest('input');const pr=e.target.closest('.pr');if(!i||!pr)return;const id=pr.dataset.id,k=i.dataset.k;
  if(id.startsWith('x')){const x=st.extra.find(v=>v.id===id);if(x&&(k==='name'||k==='spec'||k==='u')){x[k]=i.value;save();return;}}
  const o=st.row[id]=st.row[id]||{};o[k]=i.value;if(!o.q&&!o.p&&!o.n)delete st.row[id];save();totals();});
 $('preBody').addEventListener('click',e=>{const b=e.target.closest('.pdel');if(!b)return;const id=b.closest('.pr').dataset.id;st.extra=st.extra.filter(x=>x.id!==id);delete st.row[id];save();render(lastP);});
 $('preAdd').addEventListener('click',()=>{st.extra.push({id:'x'+(st.nx++),name:'',spec:'',u:'pza'});save();render(lastP);const all=document.querySelectorAll('#preBody .en');const l=all[all.length-1];if(l)l.focus();});
 $('preCsv').addEventListener('click',csv);
 $('prePrint').addEventListener('click',()=>{document.body.classList.add('printpre');setTimeout(()=>{try{print();}catch(e){}setTimeout(()=>document.body.classList.remove('printpre'),400);},50);});
 $('preClear').addEventListener('click',e=>{const btn=e.currentTarget;if(!btn.dataset.arm){btn.dataset.arm=1;const old=btn.textContent;btn.textContent='Toca otra vez para borrar los precios';btn.classList.add('warn');setTimeout(()=>{delete btn.dataset.arm;btn.textContent=old;btn.classList.remove('warn');},3500);return;}delete btn.dataset.arm;btn.textContent='Borrar precios';btn.classList.remove('warn');for(const id in st.row){delete st.row[id].p;}save();render(lastP);});
 $('preQty').addEventListener('click',()=>{for(const id in st.row){delete st.row[id].q;}save();render(lastP);});
}
SUB.pre={update(P){wire();const k=['vat','vmt','mva','z','scc','n','pick51'].map(x=>P[x]).join('|');if(k!==lastKey){lastKey=k;render(Object.assign({},P));
 const s=$('preSub');if(s)s.textContent=`${fk(P.mva)} MVA · ${fk(P.vat)}/${fk(P.vmt)} kV · ${Math.round(P.n)} alimentadores. Cambia la configuración arriba y la lista se ajusta.`;}},items,num};
})();
