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
 return `<div class="eqd"><h3>${e.n}</h3><small>${e.c}</small><dl><dt>Qué hace</dt><dd>${e.que}</dd><dt>Dónde va en el unifilar</dt><dd>${e.donde}</dd><dt>En esta simulación</dt><dd>${e.sim}</dd></dl></div>`;}
let wired=false;
function wire(){if(wired)return;wired=true;
 // el panel se redibuja cada 0,25 s: se usa la posición del dedo, no el elemento tocado, para no perder el toque
 let dn=null;
 document.addEventListener('pointerdown',e=>{dn=e.target.closest('#uni')?{x:e.clientX,y:e.clientY}:null;});
 document.addEventListener('pointerup',e=>{if(!dn)return;const d=Math.hypot(e.clientX-dn.x,e.clientY-dn.y);dn=null;if(d>10)return;
  const el=document.elementFromPoint(e.clientX,e.clientY),g=el&&el.closest('#uni [data-eq]');if(g)SUB.select(g.dataset.eq,true);});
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
 for(let j=0;j<n;j++){const x=x0+(x1-x0)*(j+.5)/n,cl=!s||s.brk.f[j],c=bE&&cl?ON:OFF,cU=bE?ON:OFF;
  g+=`<line x1="${x}" y1="${B}" x2="${x}" y2="${B+8}" stroke="${cU}"/>`;
  g+=dsc(x,B+22,true,cU,'seccionador','');g+=brk(x,B+50,cl,cU,'interruptor','');
  g+=`<line x1="${x}" y1="${B+64}" x2="${x}" y2="${B+68}" stroke="${c}"/>`+ct(x,B+76,c,'');
  g+=`<g data-eq="alimentador"><rect class="hit" x="${x-16}" y="${B+86}" width="32" height="26"/><line x1="${x}" y1="${B+86}" x2="${x}" y2="${B+100}" stroke="${c}"/><path d="M${x-4} ${B+96} L${x} ${B+104} L${x+4} ${B+96}" fill="none" stroke="${c}"/><text x="${x}" y="${B+116}" text-anchor="middle" class="u">A${j+1}</text></g>`;
  if(j===0&&s&&(s.fault===1||s.fault===2)&&(s.arc||s.undet))g+=bolt(x+12,B+96);}
 const x1f=x0+(x1-x0)*.5/n;
 g+=relay(x1f+(n>3?0:28),B+138,'50/51');g+=`<line x1="${x1f}" y1="${B+82}" x2="${x1f}" y2="${B+125}" class="dl"/>`;
 g+=`<text x="${x1f+(n>3?16:44)}" y="${B+142}" class="u">50N/51N · 79 en cada salida</text>`;
 return `<svg id="uni" viewBox="0 0 320 ${H+44}" role="img" aria-label="Diagrama unifilar de la subestación">${g}</svg>`;
}

/* ---------- panel explicativo ---------- */
SUB.infoHTML=function(P,o){
 wire();
 if(SUB.pre)SUB.pre.update(P);
 const log=o&&o.log?o.log.slice().reverse().map(e=>`<li><span>t = ${fmt(Math.max(0,e.t-6),3)} s</span>${e.txt}</li>`).join(''):'';
 let svg=unifilar(P,o);if(SUB.sel)svg=svg.split(`data-eq="${SUB.sel}"`).join(`data-eq="${SUB.sel}" class="on"`);
 return `<div class="uni"><h2>Diagrama unifilar</h2><p class="hint">Amarillo = energizado, gris = sin tensión. Interruptor rojo = cerrado, verde = abierto. Toca un equipo para ver qué hace y llevar la cámara hacia él.</p>${svg}</div>
  <div id="eqdet">${cardHTML(SUB.sel)}</div>
  <div class="soe"><h3>Registro de eventos</h3><ol>${log}</ol></div>`;
};
})();
