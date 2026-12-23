/*
  Módulo 2: subestación eléctrica de distribución.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.

  Modelo: red de transmisión (fuente con su potencia de cortocircuito) → transformador
  de potencia con OLTC y ventilación ONAF → barra de media tensión → alimentadores.
  Cortocircuitos con componentes simétricas, relés 50/51/50N/51N con curva IEC
  normal inversa, recierre 79, diferencial 87T, bloqueo 86, pararrayos y maniobras.
*/
(function(){
const {clamp,fmt}=Engine.util;
const SQ3=Math.sqrt(3);
const W=[1.1,.9,1.05,.8,1.2,.95,1,.85,1.15,.9,1.05,.95];   // reparto de la carga entre alimentadores
const SUB=window.SUB=window.SUB||{};
// topología armada desde un unifilar (si la hay): salidas fuera de servicio, generador y enlace
const TP=SUB.TOP||{},NMAX=Math.max(6,Math.min(12,TP.nF||6)),OOS=new Set((TP.oos||[]).filter(j=>j>=0&&j<12));
const SPL=!!TP.split&&TP.nT===2,N1=SPL?Math.max(0,Math.min(NMAX,TP.n1==null?Math.ceil(NMAX/2):TP.n1)):NMAX;
let FJ=0;while(OOS.has(FJ)&&FJ<11)FJ++;                      // salida donde se simulan las fallas: la primera en servicio
let FJ2=FJ+1;while(OOS.has(FJ2)&&FJ2<11)FJ2++;
const FN=(TP.names&&TP.names[FJ])||('A'+(FJ+1)),BK=TP.names&&TP.names[FJ]?'interruptor de '+FN:'interruptor 52-A'+(FJ+1);
const GEN=TP.gen&&TP.gen.mw>0?TP.gen:null;
const FT=TP.names&&TP.names[FJ]?'el alimentador '+FN:'el alimentador '+(FJ+1),FU=FT.charAt(3).toUpperCase()+FT.slice(4);
SUB.FJ=FJ;SUB.OOS=OOS;SUB.NMAX=NMAX;

/* ---------- cálculo en estado estacionario ---------- */
function calc(P){
 const S=P.mva,Vh=P.vat,Vm=P.vmt,zs=S/P.scc,zt=P.z/100,Zb=Vm*Vm/S;
 const IbM=S/(SQ3*Vm),IbH=S/(SQ3*Vh);                       // kA base en MT y AT
 const xl=.4*P.dist/Zb,rf=P.rf/Zb;                             // línea de MT: 0,4 Ω/km
 // con barra partida y enlace abierto, la barra en falla la alimenta un solo transformador
 const fjBus=FJ<N1?1:2,ztE=zt*(SPL&&TP.tieOpen?2:1);
 // generador: aporta a la falla con una reactancia subtransitoria típica supuesta de 18 % en su propia base
 const gOn=!!GEN&&(!SPL||!TP.tieOpen||(GEN.bus||1)===fjBus),Sg=GEN?GEN.mw/.85:0,zg=GEN?.18*S/Sg:Infinity;
 let z1=zs+ztE;if(gOn)z1=z1*zg/(z1+zg);
 const g=GEN?GEN.mw/(S*P.fp):0;                               // corriente que entrega el generador, en pu de la base del transformador
 const icc3=IbM/z1,iccH=P.scc/(SQ3*Vh);
 const D3=Math.hypot(rf,z1+xl),if3=IbM/D3,v3=Math.hypot(rf,xl)/D3;
 // falla de fase a tierra: secuencias positiva, negativa y cero (Dyn: Z0 de la barra = Zt; Z0 de la línea = 3·Z1)
 const X=2*z1+2*xl+ztE+3*xl,Rr=3*rf,D1=Math.hypot(X,Rr),if1=3*IbM/D1,v1=Math.hypot(Rr,X-(2*z1+ztE))/D1;
 const n=clamp(Math.round(P.n),1,NMAX),ws=W.slice(0,n).map((w,j)=>OOS.has(j)?0:w),sw=ws.reduce((a,b)=>a+b,0)||1,sh=ws.map(w=>w/sw);
 const sinp=Math.sqrt(Math.max(0,1-P.fp*P.fp));
 const Ln=Math.max(0,P.carga/100-g),zl=zs+zt,vraw=1-zl*Ln*sinp-.25*zl*Ln*P.fp*.1;
 const BIL={69:350,138:650,230:900}[Vh]||650,bil=BIL/(Vh*Math.SQRT2/SQ3);
 return{bil,S,Vh,Vm,zs,zt,z1,Zb,IbM,IbH,icc3,iccH,if3,v3,if1,v1,n,sh,L:P.carga/100,sinp,vraw,g,gOn,fj:FJ};
}
SUB.calc=calc;

function relay(I,ground,P){       // I en amperios
 const p51=ground?.3*P.pick51:P.pick51,p50=ground?.5*P.pick50:P.pick50;
 if(I>=p50)return{t:.03,c:ground?'50N':'50'};
 if(I>p51*1.05){const M=I/p51;return{t:Math.min(30,P.tms*.14/(Math.pow(M,.02)-1))+.015,c:ground?'51N':'51'};}
 return{t:Infinity,c:ground?'51N':'51',p:p51};
}
SUB.relay=relay;

/* ---------- modelo en tiempo real ---------- */
const ISO=[['brk','B',0,'Abre el interruptor de MT 52-B: la barra de media tensión queda sin carga'],['brk','T',0,'Abre el interruptor de AT 52-T: el transformador queda desenergizado'],['dsc','B',0,'Abre el seccionador de MT 89-B: corte visible del lado de media'],['dsc','T',0,'Abre el seccionador de AT 89-T: corte visible del lado de alta'],['dsc','TT',1,'Cierra la cuchilla de puesta a tierra 89-TT: el transformador queda aterrizado']];
const RES=[['dsc','TT',0,'Abre la cuchilla de puesta a tierra 89-TT'],['dsc','T',1,'Cierra el seccionador de AT 89-T (sin corriente)'],['dsc','B',1,'Cierra el seccionador de MT 89-B (sin corriente)'],['brk','T',1,'Cierra el interruptor de AT 52-T: el transformador se energiza en vacío'],['brk','B',1,'Cierra el interruptor de MT 52-B: vuelve la carga']];

function createModel(P){
 const M={t:0,cycles:0,out:null,phase:'Operación normal',i1:0,i2:0,ih:0,imv:0,vh:1,vm:1,ifs:Array(12).fill(0),ig:0,fans:false,arc:null,st:null};
 let S,C,key='',nextOut=0;
 const log=txt=>{S.log.push({t:M.t,txt});if(S.log.length>14)S.log.shift();};
 const sig=()=>[P.falla,P.tipo,P.dist,P.rf,P.pr].join('|');
 const ensure=()=>{const k=[P.mva,P.vat,P.vmt,P.z,P.scc,P.dist,P.rf,P.n,P.carga,P.fp].join('|');if(k!==key){key=k;C=calc(P);}};
 function closeAll(why){
  if(P.man==0){if(!S.brk.T){S.brk.T=1;S.inT=M.t;}S.brk.B=1;S.dsc.T=1;S.dsc.B=1;S.dsc.L=1;S.dsc.TT=0;}
  S.brk.f=fresh();if(why)log(why);
 }
 function fresh(){return Array.from({length:12},(_,j)=>OOS.has(j)?0:1);}
 function clearEvent(why){
  S.fault=0;S.storm=false;S.tripAt=S.openAt=S.recAt=S.flashT=-1;S.lock=0;S.dmg=0;S.armed=false;S.undet=false;S.shots=0;S.code='';
  closeAll(why);
 }
 M.reset=()=>{
  ensure();
  S={brk:{T:1,B:1,f:fresh()},dsc:{L:1,T:1,B:1,TT:0},fault:0,fT:0,tripAt:-1,openAt:-1,recAt:-1,flashT:-1,shots:0,lock:0,dmg:0,armed:false,undet:false,code:'',
   storm:false,nextBolt:-1,boltT:-99,smokeT:-99,inT:-99,lastOpen:{},clr:null,log:[],sig:sig(),man:P.man,manAt:-1,pend:null,temp:true,tap:0,tapT:0,ev:0,peakV:1,fan:false};
  S.tap=clamp(Math.round((1-C.vraw)/.00625),-16,16);
  M.t=0;M.cycles=0;nextOut=0;M.out=null;M.st=S;
  if(P.falla)S.pend={t:6.8};                 // el motor precalienta 6 s: el evento empieza a la vista
  if(P.man){S.manAt=6.8;}
  log('Subestación en servicio');
 };
 function start(){
  const v=P.falla;S.ev=v;S.temp=P.tipo==0;S.shots=0;S.armed=false;S.undet=false;
  if(v===1||v===2){S.fault=v;S.fT=M.t;log(v===1?'Cortocircuito trifásico en '+FT+', a '+fmt(P.dist,1)+' km':'Falla de fase a tierra en '+FT+', a '+fmt(P.dist,1)+' km con '+fmt(P.rf,0)+' Ω');}
  else if(v===3){S.fault=3;S.fT=M.t;S.armed=true;S.code='87T';S.tripAt=M.t+.025;S.smokeT=M.t;log('Falla interna en el transformador: arco dentro del tanque');}
  else if(v===4){S.storm=true;S.nextBolt=M.t;log('Empieza la tormenta eléctrica');}
 }
 function bolt(){
  S.boltT=M.t;const ok=S.brk.T||true;
  if(P.pr){log('Rayo en la línea: los pararrayos lo descargan a tierra y limitan la sobretensión a unas 2 veces la normal');}
  else if(!S.dmg&&ok){S.unprot=true;log('Rayo en la línea sin pararrayos: la onda viaja hacia el transformador');}
  else log('Otro rayo en la línea');
 }
 function trafoE(){return S.brk.T&&S.dsc.L&&S.dsc.T&&!S.dsc.TT;}
 function busE(){return trafoE()&&S.brk.B&&S.dsc.B&&!((S.fault===3||S.fault===5));}

 M.step=dt=>{
  M.t+=dt;const t=M.t;ensure();
  // cambios en vivo
  const sg=sig();
  if(sg!==S.sig){S.sig=sg;const was=S.fault||S.storm||S.lock||S.undet;
   if(was||P.falla==0)clearEvent(P.falla==0?'Operador restableció la subestación':'');
   S.pend=P.falla?{t:t+.4}:null;}
  if(P.man!==S.man){S.man=P.man;S.manAt=t+.3;log(P.man?'Inicia la maniobra para aislar el transformador':'Inicia la maniobra para devolver el transformador al servicio');}
  if(S.pend&&t>=S.pend.t){S.pend=null;if(P.falla)start();}
  // tormenta
  if(S.storm&&t>=S.nextBolt){bolt();S.nextBolt=t+4;}
  if(S.unprot&&!S.dmg&&M.vh>C.bil){S.unprot=false;S.fault=5;S.dmg=1;S.fT=t;S.armed=true;S.code='87T';S.tripAt=t+.022;S.smokeT=t;
   log('La sobretensión pasó el BIL del transformador ('+fmt(C.bil,1)+' pu) y perforó el aislamiento de una boquilla');}
  // maniobras, un paso cada 1,2 s
  if(S.manAt>=0&&t>=S.manAt){const seq=P.man?ISO:RES;const a=seq.find(x=>S[x[0]][x[1]]!==x[2]);
   if(a&&!(P.man==0&&S.lock)){S[a[0]][a[1]]=a[2];log(a[3]);if(a[0]==='brk'&&a[2]===0)S.lastOpen[a[1]]=t;if(a[0]==='brk'&&a[1]==='T'&&a[2]===1){S.inT=t;log('Corriente de magnetización: la 87T se bloquea por segundo armónico y no dispara');}S.manAt=t+1.2;}
   else{S.manAt=-1;log(P.man?'Transformador aislado y aterrizado: se puede trabajar':'Transformador de nuevo en servicio');}}
  // corriente de falla en el alimentador 1
  const fFlow=(S.fault===1||S.fault===2)&&busE()&&S.brk.f[FJ];
  const Ifa=S.fault===1?C.if3:S.fault===2?C.if1:0;
  if(fFlow&&!S.armed){S.armed=true;S.fT=t;const r=relay(Ifa*1000,S.fault===2,P);S.code=r.c;
   if(isFinite(r.t)){S.tripAt=t+r.t;S.undet=false;log('El relé '+r.c+' ve '+fmt(Ifa,2)+' kA y arranca: disparo en '+Math.round(r.t*1000)+' ms');}
   else{S.undet=true;log('La corriente de falla ('+Math.round(Ifa*1000)+' A) no alcanza el arranque del relé '+r.c+' ('+Math.round(r.p)+' A): la falla no se detecta');}}
  if(S.tripAt>=0&&t>=S.tripAt){S.tripAt=-1;S.openAt=t+P.tint/1000;
   log(S.code==='87T'?'La diferencial 87T operó y el 86T manda abrir 52-T y 52-B':'El relé '+S.code+' manda abrir el '+BK);}
  if(S.openAt>=0&&t>=S.openAt){S.openAt=-1;S.clr=(t-S.fT)*1000;
   if(S.fault===3||S.fault===5){S.brk.T=0;S.brk.B=0;S.lastOpen.T=S.lastOpen.B=t;S.lock=1;
    log('Abrieron 52-T y 52-B: falla despejada en '+Math.round(S.clr)+' ms');log('Bloqueo 86T: el transformador no se puede volver a cerrar hasta revisarlo');}
   else{S.brk.f[FJ]=0;S.lastOpen['f'+FJ]=t;log('Abrió el '+BK+': falla despejada en '+Math.round(S.clr)+' ms');
    if(S.temp&&S.fault){S.fault=0;}
    if(S.shots<1){S.recAt=t+P.trec;log('El 79 espera el tiempo muerto de '+fmt(P.trec,1)+' s para recerrar');}
    else{S.lock=1;log('Bloqueo: la falla es permanente y el alimentador 1 queda fuera hasta repararla');}}}
  if(S.recAt>=0&&t>=S.recAt){S.recAt=-1;S.brk.f[FJ]=1;S.shots++;S.armed=false;
   log(S.fault?'Recierre del '+BK+': la falla sigue ahí':'Recierre del '+BK+' exitoso: la falla era temporal');}

  // magnitudes eléctricas
  const tE=trafoE(),bE=busE(),sF=S.fault===1||S.fault===2;
  let V=1+S.tap*.00625-(C.z1*C.L*C.sinp);
  if(!bE)V=0;else if(fFlow)V=S.fault===1?C.v3:C.v1;
  if((S.fault===3||S.fault===5)&&tE)V=.25;
  M.vm+=(V-M.vm)*Math.min(1,dt/.006);
  const asym=1+.55*Math.exp(-(t-S.fT)/.035);
  let iT=0;
  for(let j=0;j<12;j++){let I=0;
   if(j<C.n&&bE&&S.brk.f[j]){I=C.IbM*C.L*C.sh[j]*M.vm*(1+.025*Math.sin(t*.7+j*1.7)+.012*Math.sin(t*2.3+j));
    if(j===FJ&&fFlow)I=Ifa*asym;}
   M.ifs[j]+=(I-M.ifs[j])*Math.min(1,dt/.004);iT+=j===FJ&&fFlow?Ifa*(S.fault===2?1/SQ3:1)*asym:M.ifs[j];}
  M.imv=iT;M.i1=M.ifs[FJ];M.i2=M.ifs[FJ2]||0;
  // el generador entrega su potencia nominal mientras la barra está energizada
  const ig=GEN&&bE?C.g*C.IbM*M.vm:0;M.ig+=(ig-M.ig)*Math.min(1,dt/.02);const iN=Math.abs(iT-M.ig);
  let ih=tE?iN*C.Vm/C.Vh:0;
  if(tE&&t-S.inT<4)ih+=6*C.IbH*Math.exp(-(t-S.inT)/.45);
  if((S.fault===3||S.fault===5)&&tE)ih=C.iccH*.8*asym;
  M.ih+=(ih-M.ih)*Math.min(1,dt/.004);
  // sobretensión del rayo (onda ensanchada en el tiempo para que se vea)
  const tb=t-S.boltT;let vh=1;
  if(tb>=0&&tb<.25)vh+=(P.pr?1.5:(S.fault===5&&t>S.fT?0:9))*Math.exp(-tb/.018)*(1-Math.exp(-tb/.002));
  if(S.fault===5&&tE)vh=Math.min(vh,.55);
  if(S.fault===3&&tE)vh=.7;
  M.vh+=(vh-M.vh)*Math.min(1,dt/.002);
  M.arc=null;
  if(fFlow)M.arc={type:S.fault};
  else if((S.fault===3||S.fault===5)&&tE)M.arc={type:S.fault};
  // OLTC y ventiladores
  const load=bE?iN/C.IbM:0;
  if(bE&&!sF&&S.manAt<0){const dv=M.vm-1;if(Math.abs(dv)>.0125){S.tapT+=dt;if(S.tapT>3){S.tapT=0;const nt=clamp(S.tap+(dv<0?1:-1),-16,16);if(nt!==S.tap){S.tap=nt;log('El OLTC pasa al tap '+(nt>0?'+':'')+nt+' para corregir la tensión de la barra');}}}else S.tapT=0;}
  if(!S.fan&&load>.65&&!sF){S.fan=true;log('La carga pasó del 65 %: arrancan los ventiladores (ONAF)');}
  else if(S.fan&&load<.58&&!sF){S.fan=false;log('La carga bajó: se apagan los ventiladores (ONAN)');}
  M.fans=S.fan;M.load=load;M.C=C;
  // texto de la fase
  let ph='Operación normal';
  if(S.manAt>=0)ph=P.man?'Maniobra: aislando el transformador':'Maniobra: devolviendo el transformador al servicio';
  else if(S.openAt>=0)ph=(S.code==='87T'?'87T operó: abriendo 52-T y 52-B':'Relé '+S.code+' operó: abriendo el '+BK);
  else if(fFlow&&S.undet)ph='Falla sin detectar: la corriente no alcanza el arranque';
  else if(fFlow||M.arc)ph='Falla: '+(S.fault===1?'cortocircuito trifásico':S.fault===2?'falla a tierra':'arco en el transformador')+' · '+fmt(S.fault>=3?M.ih:M.i1,2)+' kA';
  else if(S.recAt>=0)ph=FU+' abierto · recierre en '+fmt(Math.max(0,S.recAt-t),1)+' s';
  else if(S.lock)ph=S.fault>=3?'Bloqueo 86T: transformador fuera de servicio':'Bloqueo: '+FT+' fuera por falla permanente';
  else if(P.man&&!tE)ph='Transformador aislado y aterrizado';
  else if(S.storm)ph=P.pr?'Tormenta: los pararrayos protegen la entrada':'Tormenta sin pararrayos';
  else if(t-S.inT<1.5)ph='Energizando: corriente de magnetización';
  else if(S.fan)ph='Operación normal · ventiladores encendidos';
  M.phase=ph;
  // resumen cada 0,25 s
  if(t>=nextOut){nextOut=t+.25;M.cycles++;
   let est='Normal',ec='var(--mint)';
   if(fFlow&&S.undet){est='Falla sin detectar';ec='var(--warn)';}
   else if(M.arc){est='Falla';ec='var(--red)';}
   else if(S.recAt>=0){est='Esperando recierre';ec='var(--warn)';}
   else if(S.lock){est='Bloqueo';ec='var(--red)';}
   else if(S.manAt>=0||P.man){est='Mantenimiento';ec='var(--blue)';}
   const mw=iT*C.Vm*SQ3*P.fp*M.vm*(sF&&fFlow?0:1)+(sF&&fFlow?M.ifs.slice(1).reduce((a,b)=>a+b,0)*C.Vm*SQ3*P.fp*M.vm:0);
   M.out={mw,load:load*100,kv:M.vm*C.Vm,icc:C.icc3,clr:S.clr,tap:S.tap,fans:S.fan,est,ec,log:S.log.slice(),
    st:{brk:{T:S.brk.T,B:S.brk.B,f:S.brk.f.slice()},dsc:Object.assign({},S.dsc),fault:S.fault,lock:S.lock,trafoE:tE,busE:bE,arc:!!M.arc,undet:S.undet&&fFlow,n:C.n,storm:S.storm},
    ifs:M.ifs.slice(),ih:M.ih,vh:M.vh,vm:M.vm};}
 };
 M.reset();
 return M;
}

/* ---------- perfiles ---------- */
const BASE={vat:138,vmt:34.5,mva:25,z:10,scc:3000,carga:60,fp:.9,n:4,pick51:400,pick50:3000,tms:.2,tint:50,trec:1,pr:1,falla:0,tipo:0,dist:3,rf:0,man:0};
const pre=(id,n,d,o)=>({id,n,d,v:Object.assign({},BASE,o)});

Engine.register({
 id:'subestacion',autoStart:true,name:'Subestación eléctrica',short:'Subestación',subtitle:'Subestación de distribución',
 cfgLabel:'Configurar',
 lead:'Elige las tensiones, el transformador, la red, la carga y los ajustes de protección. Luego puedes provocar fallas, rayos o una maniobra de mantenimiento y ver cómo responde la subestación.',
 disclaimer:'Modelo educativo simplificado: impedancias reactivas, cargas de impedancia constante y sin transitorios electromagnéticos. No sustituye un estudio de cortocircuito ni de coordinación de protecciones.',
 params:{
  mva:{label:'Potencia del transformador',unit:'MVA',min:5,max:100,step:2.5,dp:1,hint:'Capacidad con ventilación forzada (ONAF)',help:'Típico en distribución: 10 a 50 MVA'},
  z:{label:'Impedancia del transformador',unit:'%',min:6,max:14,step:.5,dp:1,hint:'Limita la corriente de cortocircuito',help:'Típico: 8 a 12 %'},
  scc:{label:'Potencia de cortocircuito de la red',unit:'MVA',min:300,max:10000,step:100,hint:'Qué tan fuerte es la red que alimenta',help:'Dato que entrega el operador de la red'},
  carga:{label:'Carga',unit:'%',min:0,max:130,step:1,hint:'Sobre 65 % arrancan los ventiladores',help:'Porcentaje de la capacidad del transformador'},
  fp:{label:'Factor de potencia',unit:'',min:.7,max:1,step:.01,dp:2,hint:'Más bajo = más caída de tensión',help:'Típico: 0,85 a 0,95'},
  n:{label:'Alimentadores',unit:'',min:1,max:NMAX,step:1,hint:'Salidas de media tensión',help:'De 1 a '+NMAX+' salidas'},
  pick51:{label:'Arranque del relé 51',unit:'A',min:100,max:1200,step:10,hint:'Sobre la carga máxima del alimentador',help:'La tierra (51N) usa el 30 % de este valor'},
  pick50:{label:'Ajuste instantáneo 50',unit:'A',min:1000,max:20000,step:100,hint:'Arriba de esto dispara sin retardo',help:'La tierra (50N) usa el 50 % de este valor'},
  tms:{label:'Dial de tiempo (TMS)',unit:'',min:.05,max:1,step:.01,dp:2,hint:'Curva IEC normal inversa',help:'Más alto = disparo más lento'},
  tint:{label:'Apertura del interruptor',unit:'ms',min:30,max:100,step:1,hint:'Tiempo de los contactos y del arco',help:'Típico: 3 a 5 ciclos (50 a 83 ms)'},
  trec:{label:'Tiempo muerto del recierre',unit:'s',min:.3,max:5,step:.1,dp:1,hint:'Espera antes de volver a cerrar',help:'Típico: 0,5 a 2 s'},
  dist:{label:'Distancia a la falla',unit:'km',min:.1,max:20,step:.1,dp:1,hint:'Desde la subestación por el alimentador 1',help:'Más lejos = menos corriente'},
  rf:{label:'Resistencia de falla',unit:'Ω',min:0,max:300,step:1,hint:'Árbol, cable en el suelo seco o arco',help:'0 Ω = falla franca'}
 },
 selects:{
  vat:{label:'Tensión primaria',help:'La de la línea de transmisión',options:[[138,'138 kV'],[69,'69 kV'],[230,'230 kV']]},
  vmt:{label:'Tensión secundaria',help:'La de los alimentadores',options:[[34.5,'34,5 kV'],[13.8,'13,8 kV'],[24.9,'24,9 kV']]},
  falla:{label:'Evento',help:'Lo que va a pasar durante la simulación',options:[[0,'Sin falla'],[1,'Cortocircuito trifásico en el alimentador 1'],[2,'Falla de fase a tierra en el alimentador 1'],[3,'Falla interna del transformador'],[4,'Tormenta: rayos en la línea de entrada']]},
  tipo:{label:'Duración de la falla',help:'La mayoría de fallas en líneas aéreas son temporales',options:[[0,'Temporal (se despeja sola)'],[1,'Permanente']]},
  pr:{label:'Pararrayos',help:'Para ver qué pasa sin ellos',options:[[1,'Instalados'],[0,'Retirados']]},
  man:{label:'Maniobra',help:'Secuencia de operación de los equipos',options:[[0,'Operación normal'],[1,'Aislar el transformador para mantenimiento']]}
 },
 groups:[
  {name:'Transformador y red',keys:['vat','vmt','mva','z','scc']},
  {name:'Carga',keys:['carga','fp','n']},
  {name:'Protección',keys:['pick51','pick50','tms','tint','trec','pr']},
  {name:'Evento',keys:['falla','tipo','dist','rf','man']}
 ],
 presets:[
  pre('normal','Operación normal','Subestación de 138/34,5 kV y 25 MVA con cuatro alimentadores al 60 % de carga.',{}),
  pre('pico','Hora pico','La carga sube al 110 %: arrancan los ventiladores y el OLTC sube los taps para sostener la tensión.',{carga:110,fp:.86}),
  pre('falla3f','Cortocircuito temporal','Cortocircuito trifásico a 3 km en el alimentador 1. El relé dispara, el 79 recierra y el servicio vuelve.',{falla:1,tipo:0,dist:3}),
  pre('tierra','Falla a tierra permanente','Falla de fase a tierra a 8 km con 20 Ω. Dispara el 51N, el recierre no la quita y el alimentador queda bloqueado.',{falla:2,tipo:1,dist:8,rf:20}),
  pre('rayo','Tormenta eléctrica','Caen rayos en la línea de entrada cada 4 s. Los pararrayos limitan la sobretensión.',{falla:4}),
  pre('mant','Mantenimiento','Secuencia correcta para aislar y aterrizar el transformador: primero los interruptores, después los seccionadores.',{man:1})
 ],
 disabled:P=>{const o=[];if(P.falla!=1&&P.falla!=2)o.push('dist','rf');return o;},
 createModel,
 record:{i1:m=>m.i1,i2:m=>m.i2,ih:m=>m.ih,vh:m=>m.vh,vm:m=>m.vm},
 charts:[
  {title:'Corrientes',sub:'kA eficaces · '+FT+', la salida siguiente y el transformador del lado de alta',min:.4,dp:2,series:[{k:'i1',name:TP.names&&TP.names[FJ]?FN:'Alim. '+(FJ+1),color:'var(--red)',w:2.4},{k:'i2',name:FJ2>=0&&TP.names&&TP.names[FJ2]?TP.names[FJ2]:'Alim. '+(FJ2+1),color:'var(--blue)',w:1.6,dash:[5,4]},{k:'ih',name:'Transf. AT',color:'var(--warn)',w:1.8}]},
  {title:'Tensiones',sub:'por unidad · 1 = tensión nominal · el rayo se muestra ensanchado en el tiempo',min:1.3,dp:1,series:[{k:'vh',name:'Barra AT',color:'var(--mint)',w:2},{k:'vm',name:'Barra MT',color:'var(--pink)',w:2.2}]}
 ],
 figures:(o,P)=>[
  {label:'Potencia entregada',value:fmt(o.mw,1)+' MW',big:true,tag:{text:o.est,color:o.ec}},
  {label:'Carga del transformador',value:Math.round(o.load),unit:'%'},
  {label:'Tensión en la barra MT',value:fmt(o.kv,1),unit:'kV'},
  {label:'Cortocircuito en la barra MT',value:fmt(o.icc,1),unit:'kA trifásico'},
  {label:'Último despeje de falla',value:o.clr==null?'–':Math.round(o.clr),unit:'ms'},
  {label:'Tap del OLTC',value:(o.tap>0?'+':'')+o.tap,unit:o.fans?'Ventiladores encendidos':'Ventiladores apagados'}
 ],
 estimate:o=>{const c=calc(o),ifa=o.falla==2?c.if1:c.if3,r=relay(ifa*1000,o.falla==2,o);
  let s='Estimado antes de simular: corriente nominal <b>'+Math.round(c.IbH*1000)+' A</b> en AT y <b>'+Math.round(c.IbM*1000)+' A</b> en MT · cortocircuito en la barra MT <b>'+fmt(c.icc3,1)+' kA</b>';
  if(o.falla==1||o.falla==2)s+=' · falla en el alimentador 1 <b>'+fmt(ifa,2)+' kA</b> → '+(isFinite(r.t)?'dispara el '+r.c+' en <b>'+Math.round((r.t+o.tint/1000)*1000)+' ms</b>':'<b>no la detecta el relé</b>');
  return s;},
 info:(P,o)=>SUB.infoHTML?SUB.infoHTML(P,o):'',
 lessons:[
  {t:'Falla cerca y falla lejos',from:'normal',set:{falla:1,tipo:1,dist:.5},q:'Pon un cortocircuito permanente a 0,5 km y fíjate en el tiempo de despeje. Después sube la distancia a 15 km. ¿Cuál dispara más rápido y por qué?',a:'Cerca de la subestación la corriente pasa del ajuste instantáneo y dispara el 50 en unos 80 ms. A 15 km la impedancia de la línea baja la corriente por debajo del 50 y dispara el 51 con su curva de tiempo inverso, cerca de un segundo. Así se coordinan las protecciones: cuanto más lejos, más tiempo para que actúe primero el equipo más cercano a la falla.'},
  {t:'Recierre de una falla temporal',from:'normal',set:{falla:1,tipo:0,dist:3},q:'Provoca un cortocircuito temporal. ¿Cuántos interruptores abren y qué pasa después del tiempo muerto?',a:'Solo abre el 52-A1, así los otros alimentadores no se enteran. El 79 espera el tiempo muerto, vuelve a cerrar y como la falla ya no está, el servicio regresa. Cerca del 80 % de las fallas en líneas aéreas son temporales (ramas, animales, rayos), por eso se usa el recierre.'},
  {t:'Falla de alta impedancia',from:'normal',set:{falla:2,tipo:1,dist:8,rf:250},q:'Simula un cable caído sobre suelo seco: falla a tierra con 250 Ω. ¿La detecta el relé?',a:'La corriente queda en unos 80 A, por debajo del arranque del 51N (120 A), así que no dispara nada y el cable sigue energizado. Es uno de los casos más peligrosos en distribución. Baja el arranque 51 a 200 A y mira cómo ahora sí la despeja, aunque con más tiempo.'},
  {t:'Sin pararrayos',from:'normal',set:{falla:4,pr:0},q:'Activa la tormenta y retira los pararrayos. ¿Qué le pasa al transformador con el primer rayo?',a:'Sin pararrayos la sobretensión sube en milisegundos por encima del BIL del transformador, que en 138 kV equivale a unas 5,8 veces la tensión normal de pico. Se perfora el aislamiento, dispara la diferencial 87T, abren 52-T y 52-B y el 86T bloquea. Con pararrayos la tensión queda en unas 2 veces y el equipo ni se entera.'},
  {t:'Maniobra segura',from:'normal',set:{man:1},q:'Pide aislar el transformador para mantenimiento. ¿Por qué los seccionadores se abren al final?',a:'El seccionador no apaga arcos: si se abre con corriente, el arco puede destruirlo y herir al operador. Por eso primero abren los interruptores, después los seccionadores dejan un corte visible y al final la cuchilla de puesta a tierra protege a quien trabaja. Al devolverlo al servicio verás la corriente de magnetización, que la 87T reconoce y no confunde con una falla.'},
  {t:'Hora pico',from:'normal',set:{carga:115,fp:.85},q:'Sube la carga al 115 % con factor de potencia 0,85. ¿Qué hacen el transformador y su cambiador de taps?',a:'La caída de tensión en la red y el transformador crece con la corriente reactiva. Después de unos segundos el OLTC sube los taps para devolver la barra a 1 pu, y como la carga pasa del 65 % arrancan los ventiladores para enfriar el aceite.'}
 ],
 scene:(T,root,U)=>SUB.scene(T,root,U)
});
})();
