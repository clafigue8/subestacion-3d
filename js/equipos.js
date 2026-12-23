/*
  Equipos de la subestación: qué hace cada uno, dónde va en el diagrama unifilar
  y el diagrama unifilar vivo que cambia con el estado de la simulación.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
*/
(function(){
const SUB=window.SUB=window.SUB||{};
const fmt=(v,d)=>Number(v).toFixed(d).replace('.',',');

/* ---------- catálogo ---------- */
SUB.EQ={
 enlace:{n:'Interruptor de enlace de barras',c:'Une las dos secciones de la barra de media tensión',
  que:'Con la barra partida, cada transformador alimenta su propia sección. El enlace se cierra para pasar la carga de una sección a la otra cuando un transformador sale a mantenimiento, y se abre para limitar la corriente de cortocircuito.',
  donde:'En el unifilar va en medio de la barra de media tensión, entre las dos secciones.',
  sim:'Aparece cuando armas la subestación desde un diagrama con barra partida. La simulación de fallas no lo opera.'},
 generador:{n:'Unidad generadora',c:'Generador conectado a la barra de media tensión con su interruptor',
  que:'Inyecta potencia directamente en la barra de media tensión. Mientras genera, el transformador trae menos potencia de la red, y en una falla el generador también aporta corriente de cortocircuito.',
  donde:'En el unifilar es el círculo con la letra G, que baja a la barra por su propio interruptor y seccionador.',
  sim:'Entrega su potencia nominal mientras la barra está energizada. Su aporte a las fallas usa una reactancia subtransitoria típica de 18 % en su propia base, que es un valor supuesto: cambia con los datos de placa del generador real.'},
 servicio:{n:'Transformador de servicio propio',c:'Baja la media tensión a 480 V o 240 V para la subestación',
  que:'Alimenta los servicios propios de la subestación: cargadores de baterías, alumbrado, ventilación de los transformadores, motores de los seccionadores y tableros de la caseta.',
  donde:'En el unifilar cuelga de la barra de media tensión con un fusible y el símbolo de transformador, con su tensión secundaria al lado (por ejemplo 13,8 kV/480 V).',
  sim:'Aparece cuando el diagrama lo trae. Su carga es pequeña y no se simula.'},
 transferencia:{n:'Barra de transferencia y by-pass',c:'Permite sacar un interruptor de alimentador sin cortar el servicio',
  que:'Cada salida tiene un seccionador de by-pass hacia la barra de transferencia. Para dar mantenimiento al interruptor de una salida, se cierra el interruptor de transferencia, se cierra el by-pass de esa salida y luego se abre su interruptor: la salida sigue energizada a través de la barra de transferencia.',
  donde:'En el unifilar es la barra paralela a la principal; los seccionadores 25 de cada salida la conectan, y un interruptor de transferencia la une con la barra principal.',
  sim:'Se dibuja con los by-pass abiertos, como en operación normal. La maniobra de transferencia no se simula.'},
 fuera:{n:'Equipo fuera de servicio',c:'Marcado con línea punteada en el diagrama',
  que:'Es equipo que existe pero no está operando: desconectado, en reparación o enlazado por otro lado. Su interruptor queda abierto y no lleva carga.',
  donde:'En el unifilar se encierra en un recuadro de línea punteada, según la leyenda del diagrama.',
  sim:'La salida no lleva carga y las fallas se simulan en la primera salida que sí está en servicio.'},
 capacitor:{n:'Banco de capacitores',c:'Compensación de potencia reactiva',
  que:'Entrega potencia reactiva a la red de media tensión. Sube el factor de potencia, reduce la corriente en el transformador y ayuda a sostener la tensión en horas de carga alta.',
  donde:'En el unifilar cuelga de la barra de media tensión como una salida más, con el símbolo de dos placas paralelas.',
  sim:'Aparece cuando armas la subestación desde un diagrama que lo trae. Su efecto en la tensión no se simula.'},
 linea:{n:'Línea de transmisión',c:'Entrada de alta tensión',
  que:'Trae la energía desde la red de transmisión. Llega al pórtico de entrada sostenida por cadenas de aisladores de retención, con hilos de guarda arriba para recibir los rayos.',
  donde:'Es la primera línea de arriba del unifilar, antes de todos los equipos.',
  sim:'Su fuerza se define con la potencia de cortocircuito de la red. Con la tormenta, los rayos caen sobre esta línea.'},
 pararrayos:{n:'Pararrayos',c:'Descargador de sobretensiones de óxido de zinc',
  que:'Casi no conduce a tensión normal, pero ante un rayo o una maniobra se vuelve conductor y manda la sobretensión a tierra. Así la tensión que llega al transformador queda por debajo de su nivel de aislamiento (BIL).',
  donde:'Entre cada fase y tierra, lo más cerca posible del equipo que protege: a la entrada de la línea, junto al transformador y en cada salida de media tensión.',
  sim:'Con el evento de tormenta ves cómo se iluminan al descargar. Si los retiras, el rayo perfora el aislamiento del transformador.'},
 tp:{n:'Transformador de potencial (TP)',c:'TP capacitivo · medición y protección',
  que:'Reduce la alta tensión a unos 115 V para que la midan los relés, los medidores y el sistema SCADA. El tipo capacitivo también sirve para comunicación por la línea (onda portadora).',
  donde:'Conectado entre fase y tierra en la llegada de la línea, del lado de la línea del interruptor.',
  sim:'Es la fuente de la curva de tensión de la barra de alta.'},
 seccionador:{n:'Seccionador',c:'ANSI 89 · con cuchilla de puesta a tierra 89-TT',
  que:'Abre un corte visible para que se pueda trabajar con seguridad. No sabe apagar arcos, por eso solo se opera sin corriente, después de abrir el interruptor. La cuchilla de puesta a tierra aterriza el equipo antes de tocarlo.',
  donde:'A cada lado de los interruptores: 89-L hacia la línea, 89-T hacia el transformador, 89-B hacia la barra de media y uno en cada alimentador.',
  sim:'En la maniobra de mantenimiento ves cómo giran sus cuchillas en el orden correcto.'},
 interruptor:{n:'Interruptor de potencia',c:'ANSI 52 · SF6 de tanque vivo en AT y de tanque muerto en MT',
  que:'Es el único equipo que abre el circuito con la corriente de cortocircuito. Separa sus contactos dentro de gas SF6 o vacío, que apaga el arco en pocos ciclos. Lo manda abrir un relé.',
  donde:'52-T del lado de alta del transformador, 52-B entre el transformador y la barra de media, y un 52-A en cada alimentador.',
  sim:'La lámpara roja indica cerrado y la verde abierto. Mira el destello al abrir durante una falla.'},
 tc:{n:'Transformador de corriente (TC)',c:'Medición y protección',
  que:'Reduce la corriente del circuito a 1 o 5 A para los relés y los medidores. Sus devanados secundarios nunca se dejan abiertos porque generan tensiones peligrosas.',
  donde:'En serie con la fase, junto al interruptor. Los de media tensión vienen en las boquillas del interruptor.',
  sim:'Las corrientes de las gráficas son lo que verían estos TC.'},
 transformador:{n:'Transformador de potencia',c:'Con cambiador de taps bajo carga (OLTC) y ventilación ONAN/ONAF',
  que:'Baja la tensión de transmisión a la de distribución. Tiene núcleo de acero al silicio y devanados de cobre en aceite, radiadores con ventiladores, tanque conservador y relé Buchholz. El OLTC ajusta la tensión de salida con la carga.',
  donde:'En el centro del unifilar, como dos círculos que se cruzan, entre el lado de alta y el de media.',
  sim:'Usa el corte para ver el núcleo y los devanados. Los ventiladores arrancan sobre el 65 % de carga y el tap cambia para sostener la tensión.'},
 barra:{n:'Barra de media tensión',c:'Tubo de aluminio sobre aisladores de soporte',
  que:'Es el punto común que reparte la energía del transformador entre los alimentadores.',
  donde:'La línea horizontal del unifilar de la que bajan todas las salidas.',
  sim:'Su tensión es la curva rosada. Baja mucho durante un cortocircuito cercano.'},
 alimentador:{n:'Alimentador de media tensión',c:'Salida con 89, 52-A, TC y relé 50/51/50N/51N/79',
  que:'Cada salida lleva la energía a una zona de la ciudad por líneas aéreas. Tiene su propio interruptor para que una falla en una zona no deje sin luz a las demás.',
  donde:'Las salidas que bajan de la barra en la parte de abajo del unifilar.',
  sim:'Las fallas del simulador ocurren en el alimentador 1. Ahí ves disparar al relé, el recierre y el bloqueo.'},
 rele:{n:'Relés de protección',c:'87T diferencial · 50/51 sobrecorriente · 79 recierre · 86 bloqueo',
  que:'Miden con los TC y los TP y deciden en milisegundos si hay una falla. La 87T compara la corriente que entra y la que sale del transformador. La 50/51 dispara por sobrecorriente con retardo según la curva. La 79 vuelve a cerrar tras una falla temporal y la 86 bloquea el cierre.',
  donde:'Se dibujan como círculos con su número ANSI, unidos con línea punteada a los TC que leen y a los interruptores que mandan.',
  sim:'Los ajustes del grupo Protección cambian cuándo y cómo disparan.'},
 malla:{n:'Malla de puesta a tierra',c:'Conductor de cobre desnudo enterrado con varillas',
  que:'Lleva a tierra las corrientes de falla y de rayo y mantiene las tensiones de paso y de contacto en valores seguros para las personas. La grava encima aumenta la resistencia bajo los pies.',
  donde:'No aparece como equipo en el unifilar; es el símbolo de tierra al que van los pararrayos, la cuchilla 89-TT y el neutro del transformador.',
  sim:'Enciende la capa Malla de tierra para ver la retícula bajo la grava.'},
 caseta:{n:'Caseta de control',c:'Tableros de protección, control, SCADA y servicios auxiliares',
  que:'Aloja los relés, el sistema SCADA, las baterías de 125 V de corriente continua y los tableros de servicios propios. De aquí salen los cables por las canaletas hasta cada equipo.',
  donde:'No está en el unifilar de potencia; los relés que se dibujan viven aquí.',
  sim:'El registro de eventos de abajo es lo que guardaría el SCADA.'},
 blindaje:{n:'Blindaje contra rayos',c:'Mástiles e hilos de guarda',
  que:'Los mástiles altos y los hilos de guarda reciben las descargas directas para que no caigan sobre los equipos, y las llevan a la malla de tierra.',
  donde:'No aparece en el unifilar; se diseña aparte con el método de la esfera rodante.',
  sim:'Forman la zona protegida sobre el patio de la subestación.'}
};

/* ---------- selección ---------- */
SUB.sel=null;
SUB.select=function(id,fromSvg){
 if(!SUB.EQ[id])return;SUB.sel=id;
 const e=SUB.EQ[id],card=document.getElementById('eqcard');
 if(card){card.innerHTML=`<button type="button" class="x" aria-label="Cerrar">×</button><b>${e.n}</b><small>${e.c}</small><p>${e.que}</p>`;card.hidden=false;}
 document.querySelectorAll('#uni [data-eq]').forEach(g=>g.classList.toggle('on',g.dataset.eq===id));
 const det=document.getElementById('eqdet');if(det)det.innerHTML=cardHTML(id);
 if(fromSvg&&SUB.labelEq){const i=SUB.labelEq.indexOf(id);const b=document.getElementById('lb'+i);if(i>=0&&b)b.click();
  const st=document.querySelector('.stage');if(st&&st.getBoundingClientRect().top<0)st.scrollIntoView({behavior:'smooth',block:'start'});}
};
function cardHTML(id){const e=SUB.EQ[id];if(!e)return '<p class="hint">Toca un equipo en el diagrama o una etiqueta en la vista 3D para ver qué hace.</p>';
 return `<div class="eqd"><h3>${e.n}</h3><small>${e.c}</small><dl><dt>Qué hace</dt><dd>${e.que}</dd><dt>Dónde va en el unifilar</dt><dd>${e.donde}</dd><dt>En esta simulación</dt><dd>${e.sim}</dd></dl>${SUB.pre&&SUB.pre.props?SUB.pre.props(id):''}</div>`;}
let wired=false;
function wire(){if(wired)return;wired=true;
 // el panel se redibuja cada 0,25 s: se usa la posición del dedo, no el elemento tocado, para no perder el toque
 let dn=null;
 document.addEventListener('pointerdown',e=>{dn=e.target.closest('#uni')?{x:e.clientX,y:e.clientY}:null;});
 document.addEventListener('pointerup',e=>{if(!dn)return;const d=Math.hypot(e.clientX-dn.x,e.clientY-dn.y);dn=null;if(d>10)return;
  const el=document.elementFromPoint(e.clientX,e.clientY),g=el&&el.closest('#uni [data-eq]');if(g)SUB.select(g.dataset.eq,true);});
 document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('uniw'))SUB.uniX=t.scrollLeft;},true);
 document.addEventListener('click',e=>{const x=e.target.closest('#eqcard .x');if(x)document.getElementById('eqcard').hidden=true;});}

/* ---------- diagrama unifilar ---------- */
const ON='#f5b544',OFF='#5d6873';
function brk(x,y,closed,lit,eq,lab){return `<g data-eq="${eq}"><rect class="hit" x="${x-22}" y="${y-14}" width="44" height="28"/><line x1="${x}" y1="${y-14}" x2="${x}" y2="${y-9}" stroke="${lit}"/><line x1="${x}" y1="${y+9}" x2="${x}" y2="${y+14}" stroke="${lit}"/><rect x="${x-9}" y="${y-9}" width="18" height="18" rx="2" fill="${closed?'#e5483d':'#2fb45a'}" stroke="#0c1116"/><text x="${x+14}" y="${y+4}" class="u">${lab}</text></g>`;}
function dsc(x,y,closed,lit,eq,lab){const b=closed?`<line x1="${x}" y1="${y+9}" x2="${x}" y2="${y-9}" stroke="${lit}"/>`:`<line x1="${x}" y1="${y+9}" x2="${x+10}" y2="${y-7}" stroke="${lit}"/>`;
 return `<g data-eq="${eq}"><rect class="hit" x="${x-20}" y="${y-14}" width="40" height="28"/><line x1="${x}" y1="${y-14}" x2="${x}" y2="${y-9}" stroke="${lit}"/><line x1="${x-5}" y1="${y-9}" x2="${x+5}" y2="${y-9}" stroke="${lit}"/>${b}<circle cx="${x}" cy="${y+9}" r="2" fill="${lit}"/><line x1="${x}" y1="${y+9}" x2="${x}" y2="${y+14}" stroke="${lit}"/><text x="${x+14}" y="${y+4}" class="u">${lab}</text></g>`;}
function ct(x,y,lit,lab){return `<g data-eq="tc"><rect class="hit" x="${x-18}" y="${y-10}" width="36" height="20"/><line x1="${x}" y1="${y-10}" x2="${x}" y2="${y+10}" stroke="${lit}"/><circle cx="${x}" cy="${y}" r="6" fill="none" stroke="${lit}"/>${lab?`<text x="${x+12}" y="${y+4}" class="u">${lab}</text>`:''}</g>`;}
const gnd=(x,y,c)=>`<line x1="${x-7}" y1="${y}" x2="${x+7}" y2="${y}" stroke="${c}"/><line x1="${x-4.5}" y1="${y+3}" x2="${x+4.5}" y2="${y+3}" stroke="${c}"/><line x1="${x-2}" y1="${y+6}" x2="${x+2}" y2="${y+6}" stroke="${c}"/>`;
const relay=(x,y,t)=>`<g data-eq="rele"><rect class="hit" x="${x-18}" y="${y-14}" width="36" height="28"/><circle cx="${x}" cy="${y}" r="13" class="rl"/><text x="${x}" y="${y+3.5}" text-anchor="middle" class="r">${t}</text></g>`;
const bolt=(x,y)=>`<path d="M${x+4} ${y-11} L${x-3} ${y+1} L${x+2} ${y+1} L${x-4} ${y+12} L${x+7} ${y-2} L${x+1} ${y-2} L${x+6} ${y-11}Z" fill="#ff5b4f" stroke="#fff" stroke-width=".8"/>`;

function unifilar(P,o){
 const s=o&&o.st,n=s?s.n:Math.round(P.n);
 const L=ON,lL=s&&!s.dsc.L?OFF:ON,tE=s?s.trafoE:true,bE=s?s.busE:true,cT=tE?ON:OFF,cB=bE?ON:OFF;
 const lPre=s?(s.dsc.L?ON:OFF):ON,lMid=s&&s.brk.T&&s.dsc.L?ON:OFF;
 const X=150,H=470;let g='';
 g+=`<text x="${X}" y="12" text-anchor="middle" class="u b">Línea ${fmt(P.vat,P.vat%1?1:0)} kV</text>`;
 g+=`<g data-eq="linea"><rect class="hit" x="${X-16}" y="14" width="32" height="34"/><line x1="${X}" y1="18" x2="${X}" y2="60" stroke="${L}"/></g>`;
 // TP y pararrayos a la entrada
 g+=`<line x1="${X}" y1="40" x2="${X-58}" y2="40" stroke="${L}"/><g data-eq="tp"><rect class="hit" x="${X-78}" y="34" width="40" height="40"/><line x1="${X-58}" y1="40" x2="${X-58}" y2="47" stroke="${L}"/><circle cx="${X-58}" cy="53" r="6" fill="none" stroke="${L}"/><circle cx="${X-58}" cy="62" r="6" fill="none" stroke="${L}"/>${gnd(X-58,72,OFF)}<text x="${X-58}" y="91" text-anchor="middle" class="u">TP</text></g>`;
 const pa=s&&o.vh>1.2&&P.pr?'#9fd0ff':L;
 g+=`<line x1="${X}" y1="40" x2="${X+58}" y2="40" stroke="${L}"/><g data-eq="pararrayos"><rect class="hit" x="${X+40}" y="34" width="36" height="44"/><line x1="${X+58}" y1="40" x2="${X+58}" y2="48" stroke="${L}"/><rect x="${X+53}" y="48" width="10" height="16" fill="none" stroke="${pa}"/><path d="M${X+58} 51 l-3 6 h6 z" fill="${pa}"/><line x1="${X+58}" y1="64" x2="${X+58}" y2="70" stroke="${L}"/>${gnd(X+58,70,OFF)}<text x="${X+58}" y="91" text-anchor="middle" class="u">${P.pr?'Pararrayos':'Sin pararrayos'}</text></g>`;
 g+=dsc(X,74,!s||s.dsc.L,lPre,'seccionador','89-L');
 g+=`<line x1="${X}" y1="88" x2="${X}" y2="94" stroke="${lL}"/>`;
 g+=brk(X,108,!s||s.brk.T,lL,'interruptor','52-T');
 g+=`<line x1="${X}" y1="122" x2="${X}" y2="132" stroke="${lMid}"/>`;
 g+=ct(X,142,lMid,'');
 g+=`<line x1="${X}" y1="152" x2="${X}" y2="156" stroke="${lMid}"/>`;
 g+=dsc(X,170,!s||s.dsc.T,lMid,'seccionador','89-T');
 // cuchilla de puesta a tierra
 const tt=s&&s.dsc.TT;
 g+=`<g data-eq="seccionador"><rect class="hit" x="${X-62}" y="180" width="54" height="30"/><line x1="${X}" y1="190" x2="${X-30}" y2="190" stroke="${cT}"/>${tt?`<line x1="${X-30}" y1="190" x2="${X-30}" y2="203" stroke="${OFF}"/>`:`<line x1="${X-30}" y1="190" x2="${X-40}" y2="200" stroke="${OFF}"/>`}${gnd(X-30,205,OFF)}<text x="${X-36}" y="187" text-anchor="end" class="u">89-TT</text></g>`;
 g+=`<line x1="${X}" y1="184" x2="${X}" y2="210" stroke="${cT}"/>`;
 // transformador
 const fT=s&&(s.fault===3||s.fault===5);
 g+=`<g data-eq="transformador"><rect class="hit" x="${X-30}" y="208" width="60" height="64"/><circle cx="${X}" cy="226" r="16" fill="none" stroke="${cT}" stroke-width="2"/><circle cx="${X}" cy="248" r="16" fill="none" stroke="${tE?ON:OFF}" stroke-width="2"/>
  <text x="${X+24}" y="226" class="u b">${fmt(P.mva,P.mva%1?1:0)} MVA · Dyn1</text><text x="${X+24}" y="240" class="u">${fmt(P.vat,P.vat%1?1:0)}/${fmt(P.vmt,P.vmt%1?1:0)} kV · Z ${fmt(P.z,1)} %</text><text x="${X+24}" y="254" class="u">OLTC tap ${o?(o.tap>0?'+':'')+o.tap:'0'}${o&&o.fans?' · ONAF':' · ONAN'}</text>${fT?bolt(X-24,236):''}</g>`;
 g+=`<line x1="${X+16}" y1="${248+8}" x2="${X+24}" y2="268" stroke="${OFF}"/>${gnd(X+24,268,OFF)}`;
 g+=relay(X-62,237,'87T');g+=`<line x1="${X-49}" y1="237" x2="${X-17}" y2="237" class="dl"/><line x1="${X-62}" y1="224" x2="${X-62}" y2="142" class="dl"/><line x1="${X-62}" y1="142" x2="${X-7}" y2="142" class="dl"/>`;
 g+=`<line x1="${X}" y1="264" x2="${X}" y2="280" stroke="${cT}"/>`;
 g+=brk(X,294,!s||s.brk.B,cT,'interruptor','52-B');
 const lB=s&&s.brk.B&&tE?ON:OFF;
 g+=`<line x1="${X}" y1="308" x2="${X}" y2="312" stroke="${lB}"/>`;
 g+=dsc(X,326,!s||s.dsc.B,lB,'seccionador','89-B');
 // barra
 const B=356,x0=20,x1=300;
 g+=`<g data-eq="barra"><rect class="hit" x="${x0}" y="${B-8}" width="${x1-x0}" height="16"/><line x1="${x0}" y1="${B}" x2="${x1}" y2="${B}" stroke="${cB}" stroke-width="4"/><text x="${x1}" y="${B-7}" text-anchor="end" class="u b">Barra ${fmt(P.vmt,P.vmt%1?1:0)} kV${o?' · '+fmt(o.kv,1)+' kV':''}</text></g>`;
 g+=`<line x1="${X}" y1="340" x2="${X}" y2="${B}" stroke="${lB}"/>`;
 // alimentadores
 const TPn=(SUB.TOP&&SUB.TOP.names)||[],OOSu=SUB.OOS||new Set(),esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 for(let j=0;j<n;j++){const x=x0+(x1-x0)*(j+.5)/n,cl=!s||s.brk.f[j],c=bE&&cl?ON:OFF,cU=bE?ON:OFF;
  g+=`<line x1="${x}" y1="${B}" x2="${x}" y2="${B+8}" stroke="${cU}"/>`;
  g+=dsc(x,B+22,true,cU,'seccionador','');g+=brk(x,B+50,cl,cU,'interruptor','');
  g+=`<line x1="${x}" y1="${B+64}" x2="${x}" y2="${B+68}" stroke="${c}"/>`+ct(x,B+76,c,'');
  g+=`<g data-eq="alimentador"><rect class="hit" x="${x-16}" y="${B+86}" width="32" height="26"/><line x1="${x}" y1="${B+86}" x2="${x}" y2="${B+100}" stroke="${c}"/><path d="M${x-4} ${B+96} L${x} ${B+104} L${x+4} ${B+96}" fill="none" stroke="${c}"/><text x="${x}" y="${B+116}" text-anchor="middle" class="u">${esc(TPn[j]||'A'+(j+1))}</text></g>`;
  if(OOSu.has(j))g+=`<g data-eq="fuera"><rect x="${x-13}" y="${B+12}" width="26" height="72" fill="none" stroke="#ff8f7a" stroke-dasharray="4 3"/></g>`;
  if(j===(SUB.FJ||0)&&s&&(s.fault===1||s.fault===2)&&(s.arc||s.undet))g+=bolt(x+12,B+96);}
 const x1f=x0+(x1-x0)*((SUB.FJ||0)+.5)/n;
 g+=relay(x1f+(n>3?0:28),B+138,'50/51');g+=`<line x1="${x1f}" y1="${B+82}" x2="${x1f}" y2="${B+125}" class="dl"/>`;
 g+=`<text x="${x1f+(n>3?16:44)}" y="${B+142}" class="u">50N/51N · 79 en cada salida</text>`;
 return `<svg id="uni" viewBox="0 0 320 ${H+44}" role="img" aria-label="Diagrama unifilar de la subestación">${g}</svg>`;
}

/* ---------- unifilar copiado del diagrama cargado ---------- */
// Se usa cuando la subestación se armó desde un unifilar: dibuja sus barras, enlaces, transformadores,
// generador, servicio propio, salidas y barras de transferencia con los nombres que se leyeron.
function codesF(name,j){const m=/^L\s?-?2(\d\d)$/.exec(name||'');if(m){const d=String(+m[1]);return{s:'21L'+d,b:'22L'+d,l:'23L'+d,p:'25L'+d,e:'24L'+d};}
 const k=name||('A'+(j+1));return{s:'89-'+k,b:'52-'+k,l:'89L-'+k,p:'25-'+k,e:'24-'+k};}
function codesT(name,k){const m=/^T\d(\d\d)$/.exec(name||'');if(m)return{h:'52T'+m[1],b:'22T'+m[1],s:'21T'+m[1]};const t=name||'T'+(k+1);return{h:'52-'+t+'A',b:'52-'+t+'B',s:'89-'+t};}
function unifilarTop(P,o,TPx){
 const TP=TPx||SUB.TOP,s=o&&o.st,esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const nT=TP.nT===2?2:1,nL=TP.nL===2?2:1,sp=!!TP.split&&nT===2,n=Math.max(1,s?s.n:Math.round(P.n)),names=TP.names||[],OO=TPx?new Set(TPx.oos||[]):(SUB.OOS||new Set()),N24=new Set(TP.no24||[]);
 const n1=sp?Math.max(0,Math.min(n,TP.n1==null?Math.ceil(n/2):TP.n1)):n,trf=!!TP.trf,tts=TP.tts||[],oT=TP.oosT||[];
 const gen=TP.gen&&TP.gen.mw>0?TP.gen:null,aux=(TP.aux||[]).slice(0,2),tn=TP.tn||[],bn=TP.bn||[];
 const tE=s?s.trafoE:true,bE=s?s.busE:true,cT=tE?ON:OFF,cB=bE?ON:OFF,lL=s&&!s.dsc.L?OFF:ON;
 // columnas de abajo (salidas y enlaces de transferencia) y de arriba (servicio propio, generador, transformadores)
 const SW=50,segs=[];
 const mk=(k,a,b)=>{const low=[];if(trf&&(k===0))low.push({t:0});for(let j=a;j<b;j++)low.push({f:j});if(trf&&k===1)low.push({t:1});
  const up=[];aux.forEach((x,i)=>{if((sp?(x.bus||i+1):1)===k+1||(!sp&&k===0&&i===0))up.push({a:i});});if(gen&&(sp?gen.bus:1)===k+1)up.push({g:1});
  up.push({T:sp?k:null});if(!sp&&k===0){if(nT===2)up.push({T:1});if(aux[1])up.push({a:1});}
  if(TP.cap&&((sp&&k===1)||(!sp)))up.push({c:1});
  {const nTP=sp&&TP.tp?2:(TP.tp||0),cut=TP.lay&&TP.lay.tie,ps=(TP.lay&&TP.lay.p)||[];const bus=ps.map(px=>!sp?0:(px!=null&&cut!=null?(px<cut?0:1):1));
   for(let i=0;i<nTP;i++){let kb=i<bus.length?bus[i]:(sp?(bus.includes(0)?1:0):0);if(i>=ps.length&&nTP===2&&bus.length&&kb===bus[0])kb=1-kb;if(kb===k)up.push({p:i,pm:i>=ps.length});}}
  if(trf&&!sp&&k===0)low.push({t:1});
  segs.push({low,up,w:Math.max(low.length*SW,up.length*84)+24});};
 if(sp){mk(0,0,n1);mk(1,n1,n);}else mk(0,0,n);
 // con barra única la columna de transferencia 2 no existe
 if(!sp)segs[0].low=segs[0].low.filter((q,i,a)=>q.t!==1||a.findIndex(z=>z.t===1)===i);
 const GAP=sp?56:0;let W=Math.max(360,segs.reduce((a,g)=>a+g.w,0)+GAP+40);
 let x=20;segs.forEach((g,k)=>{g.x0=x;g.x1=x+g.w;x=g.x1+GAP;
  g.low.forEach((q,i)=>q.x=g.x0+12+SW*(i+.5)+(g.w-24-g.low.length*SW)/2);
  g.up.forEach((q,i)=>q.x=g.x0+12+(g.w-24)*(i+.5)/g.up.length);});
 // si se sabe dónde estaba cada equipo en el diagrama subido, se respeta ese orden de izquierda a derecha
 const LY=TP.lay,lxOf=q=>{if(!LY)return null;const v=q.f!=null?(LY.f||[])[q.f]:q.t!=null?(LY.tt||[])[q.t]:q.a!=null?(LY.a||[])[q.a]:q.p!=null?(LY.p||[])[q.p]:q.g?LY.g:'T' in q?(LY.t||[])[q.T==null?0:q.T]:null;return typeof v==='number'&&isFinite(v)?v:null;};
 if(LY&&segs.every(g=>g.low.filter(q=>q.f!=null).every(q=>lxOf(q)!=null))){
  const all=[];segs.forEach(g=>{const kn=[...g.low,...g.up].map(lxOf).filter(v=>v!=null),mx=kn.length?Math.max(...kn):0;
   const fs=g.low.filter(q=>q.f!=null).map(lxOf).sort((a,b)=>a-b),md=fs.length?(fs[Math.floor((fs.length-1)/2)]+fs[Math.ceil((fs.length-1)/2)])/2+.001:mx+.002;
   [...g.low,...g.up].forEach(q=>{const v=lxOf(q);q.lx=v!=null?v:(q.pm?md:mx+.002);all.push(q.lx);});});
  const fl=segs.flatMap(g=>g.low.map(q=>q.lx)).sort((a,b)=>a-b);let dmin=1;for(let i=1;i<fl.length;i++){const d=fl[i]-fl[i-1];if(d>.004)dmin=Math.min(dmin,d);}
  const S=Math.max(600,Math.min(2400,SW/dmin)),x0=Math.min(...all),RW=q=>'T' in q?104:q.a!=null?86:q.c?54:52;
  let shift=0,prevEnd=-1e9;
  segs.forEach(g=>{[...g.low,...g.up].forEach(q=>q.x=40+(q.lx-x0)*S+shift);
   const lo=g.low.slice().sort((a,b)=>a.x-b.x),hi=g.up.slice().sort((a,b)=>a.x-b.x);
   for(let i=1;i<lo.length;i++)lo[i].x=Math.max(lo[i].x,lo[i-1].x+SW);
   for(let i=1;i<hi.length;i++)hi[i].x=Math.max(hi[i].x,hi[i-1].x+RW(hi[i-1])-30);
   const xs=[...g.low,...g.up].map(q=>q.x);let a=Math.min(...xs)-26;
   if(a<prevEnd+GAP){const d=prevEnd+GAP-a;[...g.low,...g.up].forEach(q=>q.x+=d);shift+=d;a+=d;}
   g.x0=a;g.x1=Math.max(...[...g.low,...g.up].map(q=>q.x))+30;prevEnd=g.x1;});
  W=Math.max(360,segs[segs.length-1].x1+110);}
 const Y={l:14,h:62,t1:104,t2:124,b:170,sw:204,B:240},B=Y.B,TB=B+150;let g='';
 const L=(x1,y1,x2,y2,c)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}"/>`;
 const lab=(x,y,t,a)=>`<text x="${x}" y="${y}"${a?` text-anchor="${a}"`:''} class="u s">${esc(t)}</text>`;
 const bk=(x,y,cl,c,eq,t)=>`<g data-eq="${eq}"><rect class="hit" x="${x-18}" y="${y-13}" width="36" height="26"/>${L(x,y-13,x,y-7,c)}${L(x,y+7,x,y+13,c)}<rect x="${x-7}" y="${y-7}" width="14" height="14" rx="2" fill="${cl?'#e5483d':'#2fb45a'}" stroke="#0c1116"/>${t?lab(x+10,y+3,t):''}</g>`;
 const ds=(x,y,cl,c,eq,t,hz)=>{if(hz)return `<g data-eq="${eq}"><rect class="hit" x="${x-16}" y="${y-12}" width="32" height="24"/>${L(x-13,y,x-7,y,c)}${L(x+7,y,x+13,y,c)}${cl?L(x-7,y,x+7,y,c):L(x-7,y,x+6,y-9,c)}<circle cx="${x-7}" cy="${y}" r="1.8" fill="${c}"/>${t?lab(x,y-12,t,'middle'):''}</g>`;
  return `<g data-eq="${eq}"><rect class="hit" x="${x-16}" y="${y-13}" width="32" height="26"/>${L(x,y-13,x,y-7,c)}${L(x-4,y-7,x+4,y-7,c)}${cl?L(x,y+7,x,y-7,c):L(x,y+7,x+8,y-6,c)}<circle cx="${x}" cy="${y+7}" r="1.8" fill="${c}"/>${L(x,y+7,x,y+13,c)}${t?lab(x+9,y+3,t):''}</g>`;};
 // barras principales
 segs.forEach((sg,k)=>{g+=`<g data-eq="barra"><rect class="hit" x="${sg.x0}" y="${B-8}" width="${sg.w}" height="16"/>${`<line x1="${sg.x0}" y1="${B}" x2="${sg.x1}" y2="${B}" stroke="${cB}" stroke-width="4"/>`}</g>`+`<text x="${sg.x0}" y="${B-8}" class="u b">${esc(bn[k]||(k?'Barra 2':'Barra '+fmt(P.vmt,P.vmt%1?1:0)+' kV'))}</text>`;});
 if(o)g+=`<text x="${segs[segs.length-1].x1}" y="${B+18}" text-anchor="end" class="u">${fmt(o.kv,1)} kV</text>`;
 if(sp){const c=(segs[0].x1+segs[1].x0)/2,op=!!TP.tieOpen;g+=`<g data-eq="enlace">${L(segs[0].x1,B,c-14,B,cB)}${L(c+14,B,segs[1].x0,B,cB)}</g>`+ds(c,B,!op,cB,'enlace','',true).replace('<g data-eq="enlace">','<g data-eq="enlace">')+lab(c,B+20,(TP.tie||'Enlace')+(op?' · abierto':''),'middle');}
 // líneas y transformadores
 const tx=[];segs.forEach(sg=>sg.up.forEach(q=>{if(q.T!=null||(q.T===null&&!sp))tx.push(q.x);}));
 const txs=sp?[segs[0].up.find(q=>q.T===0).x,segs[1].up.find(q=>q.T===1).x]:segs[0].up.filter(q=>'T' in q).map(q=>q.x);
 const lx=nL===nT?txs:[(txs[0]+txs[txs.length-1])/2-(nL===2?30:0),(txs[0]+txs[txs.length-1])/2+30].slice(0,nL);
 lx.forEach((x,l)=>{g+=`<text x="${x}" y="${Y.l}" text-anchor="middle" class="u b">Hacia ${fmt(P.vat,P.vat%1?1:0)} kV</text><g data-eq="linea"><rect class="hit" x="${x-14}" y="${Y.l+2}" width="28" height="${nL===nT?Y.h-26:20}"/>${L(x,Y.l+4,x,nL===nT?Y.h-13:Y.l+28,lL)}</g>`;});
 if(nL!==nT){const a=Math.min(...lx,...txs)-14,b=Math.max(...lx,...txs)+14;g+=`<line x1="${a}" y1="${Y.l+28}" x2="${b}" y2="${Y.l+28}" stroke="${lL}" stroke-width="3"/>`;txs.forEach(x=>g+=L(x,Y.l+28,x,Y.h-13,lL));}
 txs.forEach((x,k)=>{const c=codesT(tn[k],k),fT=s&&(s.fault===3||s.fault===5);
  g+=bk(x,Y.h,!s||s.brk.T,lL,'interruptor',c.h)+L(x,Y.h+13,x,Y.t1-14,cT);
  g+=`<g data-eq="transformador"><rect class="hit" x="${x-24}" y="${Y.t1-16}" width="48" height="${Y.t2-Y.t1+32}"/><circle cx="${x}" cy="${Y.t1}" r="13" fill="none" stroke="${cT}" stroke-width="2"/><circle cx="${x}" cy="${Y.t2}" r="13" fill="none" stroke="${cT}" stroke-width="2"/>
   <text x="${x+18}" y="${Y.t1-4}" class="u b">${esc(tn[k]||'T'+(k+1))}</text><text x="${x+18}" y="${Y.t1+8}" class="u s">${fmt(P.vat,P.vat%1?1:0)}/${fmt(P.vmt,P.vmt%1?1:0)} kV</text><text x="${x+18}" y="${Y.t1+19}" class="u s">${fmt(P.mva/nT,(P.mva/nT)%1?1:0)} MVA · Dyn1</text><text x="${x+18}" y="${Y.t1+30}" class="u s">Z ${fmt(P.z,1)} %${o?' · tap '+(o.tap>0?'+':'')+o.tap:''}</text>${fT?bolt(x-20,Y.t1+10):''}</g>`;
  g+=L(x,Y.t2+13,x,Y.b-13,cT)+bk(x,Y.b,!s||s.brk.B,cT,'interruptor',c.b)+L(x,Y.b+13,x,Y.sw-13,cT)+ds(x,Y.sw,!s||s.dsc.B,cT,'seccionador',c.s)+L(x,Y.sw+13,x,B,cT);});
 // generador, servicio propio y capacitores sobre la barra
 segs.forEach(sg=>sg.up.forEach(q=>{const x=q.x;
  if(q.g){g+=`<g data-eq="generador"><rect class="hit" x="${x-18}" y="${Y.t1-18}" width="36" height="36"/><circle cx="${x}" cy="${Y.t1+4}" r="13" fill="none" stroke="${cB}" stroke-width="2"/><text x="${x}" y="${Y.t1+8}" text-anchor="middle" class="u b">G</text><text x="${x+18}" y="${Y.t1}" class="u b">${esc(gen.name||'G')}</text><text x="${x+18}" y="${Y.t1+13}" class="u s">${fmt(gen.mw,gen.mw%1?1:0)} MW</text></g>`+L(x,Y.t1+17,x,Y.b-13,cB)+bk(x,Y.b,true,cB,'interruptor','22'+(gen.name||'G'))+L(x,Y.b+13,x,Y.sw-4,cB)+ds(x,Y.sw+9,true,cB,'seccionador','')+L(x,Y.sw+22,x,B,cB);}
  if(q.a!=null){const a=aux[q.a];g+=`<g data-eq="servicio"><rect class="hit" x="${x-20}" y="${Y.t1-22}" width="40" height="${Y.sw-Y.t1+16}"/><text x="${x}" y="${Y.t1-14}" text-anchor="middle" class="u b">S.P.</text><circle cx="${x}" cy="${Y.t1}" r="8" fill="none" stroke="${cB}"/><circle cx="${x}" cy="${Y.t1+12}" r="8" fill="none" stroke="${cB}"/>${L(x,Y.t1+20,x,Y.b-8,cB)}<rect x="${x-3.5}" y="${Y.b-8}" width="7" height="16" fill="none" stroke="${cB}"/>${L(x,Y.b+8,x,Y.sw-4,cB)}${ds(x,Y.sw+9,true,cB,'seccionador','').replace(/<g data-eq="seccionador">/,'<g>')}${L(x,Y.sw+22,x,B,cB)}${(a.spec||'').split('·').map((t,i)=>lab(x+12,Y.t1+34+i*11,t.trim())).join('')}</g>`;}
  if(q.p!=null)g+=`<g data-eq="tp"><rect class="hit" x="${x-16}" y="${Y.b-14}" width="44" height="${B-Y.b+14}"/>${L(x,B,x,Y.sw-4,cB)}<circle cx="${x}" cy="${Y.sw-10}" r="6" fill="none" stroke="${cB}"/><circle cx="${x}" cy="${Y.sw-19}" r="6" fill="none" stroke="${cB}"/>${lab(x+9,Y.sw-24,"TP's")}</g>`;
  if(q.c)g+=`<g data-eq="capacitores"><rect class="hit" x="${x-16}" y="${Y.sw-20}" width="32" height="40"/>${L(x,B,x,Y.sw-2,cB)}${L(x-9,Y.sw-2,x+9,Y.sw-2,cB)}${L(x-9,Y.sw-8,x+9,Y.sw-8,cB)}${lab(x,Y.sw-14,TP.capMvar||'Capacitores','middle')}</g>`;}));
 // barras de transferencia
 if(trf)segs.forEach((sg,k)=>{g+=`<g data-eq="transferencia"><rect class="hit" x="${sg.x0}" y="${TB-7}" width="${sg.w}" height="14"/><line x1="${sg.x0}" y1="${TB}" x2="${sg.x1}" y2="${TB}" stroke="${OFF}" stroke-width="3"/></g>`+lab(sg.x0,TB+14,(TP.tb&&TP.tb.length===segs.length&&TP.tb[k])||'Barra de transferencia');});
 // salidas y enlaces de transferencia
 const sF=SUB.FJ||0;
 segs.forEach(sg=>sg.low.forEach(q=>{const x=q.x;
  if(q.t!=null){const k=q.t,nm=tts[k]||'',d=(/(\d)$/.exec(nm)||[])[1]||String(k+1),off=!!oT[k];
   const c1=nm&&/^21/.test(nm)?nm:'21B'+d;
   g+=L(x,B,x,B+13,cB)+ds(x,B+26,!off,cB,'transferencia',c1)+L(x,B+39,x,B+49,off?OFF:cB)+bk(x,B+62,false,off?OFF:cB,'transferencia','22B'+d)+L(x,B+75,x,B+85,OFF)+ds(x,B+98,false,OFF,'transferencia','25B'+d)+L(x,B+111,x,TB,OFF);
   if(off)g+=`<g data-eq="fuera"><rect x="${x-14}" y="${B+10}" width="54" height="${TB-B-14}" fill="none" stroke="#ff8f7a" stroke-dasharray="4 3"/></g>`;return;}
  const j=q.f,c=codesF(names[j],j),off=OO.has(j),cl=!off&&(!s||s.brk.f[j]),cU=bE?ON:OFF,cc=bE&&cl?ON:OFF;
  g+=L(x,B,x,B+13,cU)+ds(x,B+26,!off,cU,'seccionador',c.s)+L(x,B+39,x,B+49,off?OFF:cU)+bk(x,B+62,cl,off?OFF:cU,'interruptor',c.b)+L(x,B+75,x,B+85,cc)+ds(x,B+98,!off,cc,'seccionador',c.l);
  const yb=trf?TB+44:B+130;
  g+=`<g data-eq="alimentador"><rect class="hit" x="${x-16}" y="${B+111}" width="32" height="${yb-B-95}"/>${L(x,B+111,x,yb,cc)}<path d="M${x-4} ${yb-8} L${x} ${yb} L${x+4} ${yb-8}" fill="none" stroke="${cc}"/><text x="${x}" y="${yb+13}" text-anchor="middle" class="u b">${esc(names[j]||'A'+(j+1))}</text></g>`;
  if(trf)g+=L(x,B+118,x+14,B+118,cc)+ds(x+14,B+132,false,OFF,'transferencia',c.p)+L(x+14,B+145,x+14,TB,OFF)+(N24.has(j)?'':`<g data-eq="seccionador"><rect class="hit" x="${x-6}" y="${TB+4}" width="28" height="22"/>${L(x,TB+14,x+12,TB+14,cc)}${L(x+12,TB+14,x+12,TB+18,cc)}${L(x+8,TB+18,x+16,TB+18,cc)}${L(x+9,TB+21,x+15,TB+21,cc)}${lab(x+17,TB+12,c.e)}</g>`);
  if(off)g+=`<g data-eq="fuera"><rect x="${x-14}" y="${B+10}" width="${trf?60:50}" height="${(trf?TB:B+112)-B-6}" fill="none" stroke="#ff8f7a" stroke-dasharray="4 3"/></g>`;
  if(j===sF&&s&&(s.fault===1||s.fault===2)&&(s.arc||s.undet))g+=bolt(x+10,yb-14);}));
 const H=(trf?TB+64:B+150);
 g+=`<text x="20" y="${H+4}" class="u">Cada salida lleva relé 50/51, 50N/51N y 79.${OO.size||oT.some(Boolean)?' Recuadro punteado: fuera de servicio.':''}</text>`;
 return `<svg id="uni" class="wide" viewBox="0 0 ${W} ${H+14}" width="${Math.round(W*.86)}" role="img" aria-label="Diagrama unifilar de la subestación, copiado de tu diagrama">${g}</svg>`;
}

// el mismo dibujo sirve para la revisión antes de construir
SUB.uniTop=(P,T)=>unifilarTop(P,null,T).replace('id="uni" class="wide"','class="uniP wide"').replace(/ width="\d+"/,'');
/* ---------- panel explicativo ---------- */
SUB.infoHTML=function(P,o){
 wire();const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 if(SUB.pre)SUB.pre.update(P);
 if(SUB.pro)SUB.pro.update(P);
 const log=o&&o.log?o.log.slice().reverse().map(e=>`<li><span>t = ${fmt(Math.max(0,e.t-6),3)} s</span>${e.txt}</li>`).join(''):'';
 const T=SUB.TOP||{},cp=!!T.src;
 let svg=cp?unifilarTop(P,o):unifilar(P,o);
 if(cp&&SUB.uniX)Promise.resolve().then(()=>{const w=document.querySelector('.uniw');if(w&&Math.abs(w.scrollLeft-SUB.uniX)>1)w.scrollLeft=SUB.uniX;});if(SUB.sel)svg=svg.split(`data-eq="${SUB.sel}"`).join(`data-eq="${SUB.sel}" class="on"`);
 return `<div class="uni"><h2>Diagrama unifilar</h2>${cp?'<p class="uwarn"><b>Copiado de tu diagrama'+(T.name?' de la subestación '+esc(T.name):'')+'. La lectura automática puede equivocarse.</b>'+((T.fixes||[]).length?' Corregí o supuse esto:<ul>'+T.fixes.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul>':'')+'</p>':''}<p class="hint">${cp?'Desliza de lado para verlo completo. ':''}Amarillo = energizado, gris = sin tensión. Interruptor rojo = cerrado, verde = abierto. Toca un equipo para ver qué hace y llevar la cámara hacia él.</p>${cp?'<div class="uniw">'+svg+'</div>':svg}</div>
  <div id="eqdet">${cardHTML(SUB.sel)}</div>
  <div class="soe"><h3>Registro de eventos</h3><ol>${log}</ol></div>`;
};
})();
