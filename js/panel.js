/*
  Panel con las pestañas Simular y Cotizar: al lado de la escena en pantallas
  anchas y como hoja que se arrastra desde abajo en el celular.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
*/
(function(){
const $=id=>document.getElementById(id),dock=$('dock'),stage=$('stage'),head=$('dhead'),body=document.body;
const KEY='sim3d:subestacion:ui',SN=['mini','mid','max'];
let ui={tab:'sim',snap:'mini',hide:false};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object')Object.assign(ui,s);}catch(e){}
if(!SN.includes(ui.snap))ui.snap='mini';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(ui));}catch(e){}};
const mq=matchMedia('(min-width:900px)'),mobile=()=>!mq.matches;
const H=()=>{const h=innerHeight;return {mini:Math.round(Math.max(132,Math.min(168,h*.24))),mid:Math.round(h*.5),max:Math.round(h*.9)};};
let cur=0;

function setH(h,anim){dock.classList.toggle('anim',!!anim);dock.style.height=h+'px';cur=h;}
function layout(){
 if(mobile()){const hs=H(),h=hs[ui.snap];setH(h,true);stage.style.height=(innerHeight-Math.min(h,hs.mid))+'px';body.classList.remove('nodock');}
 else{dock.style.height='';stage.style.height='';body.classList.toggle('nodock',!!ui.hide);}
 const b=$('dockBtn');b.textContent=ui.hide&&!mobile()?'Mostrar panel':'Ocultar panel';b.setAttribute('aria-expanded',String(!(ui.hide&&!mobile())));
}
function snap(s){ui.snap=s;save();layout();}
function tab(t,user){
 ui.tab=t==='cot'||t==='pro'?t:'sim';save();const T=ui.tab;
 [['sim','tabSim','pSim'],['cot','tabCot','pCot'],['pro','tabPro','pPro']].forEach(([k,b,p])=>{$(b).setAttribute('aria-selected',String(T===k));$(p).hidden=T!==k;});
 body.classList.toggle('cot',T!=='sim');
 if(user){try{history.replaceState(null,'',T==='sim'?location.pathname+location.search:T==='cot'?'#cotizar':'#proyecto');}catch(e){}
  if(mobile()&&ui.snap==='mini')ui.snap='mid';if(!mobile()&&ui.hide)ui.hide=false;save();}
 layout();if(T==='pro'&&window.SUB&&SUB.pro)SUB.pro.shown();
}
$('tabSim').addEventListener('click',()=>tab('sim',true));
$('tabCot').addEventListener('click',()=>tab('cot',true));
$('tabPro').addEventListener('click',()=>tab('pro',true));
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-gocot]'))tab('cot',true);});
$('dockBtn').addEventListener('click',()=>{ui.hide=!ui.hide;save();layout();});

/* arrastre de la hoja en el celular */
let dr=null,moved=false;
head.addEventListener('pointerdown',e=>{if(!mobile())return;dr={y:e.clientY,h:cur,t:performance.now(),ly:e.clientY,lt:performance.now(),v:0};moved=false;});
addEventListener('pointermove',e=>{if(!dr)return;const dy=e.clientY-dr.y;if(!moved&&Math.abs(dy)<7)return;moved=true;
 const now=performance.now();dr.v=(dr.ly-e.clientY)/Math.max(1,now-dr.lt);dr.ly=e.clientY;dr.lt=now;
 const hs=H();setH(Math.max(hs.mini*.85,Math.min(hs.max,dr.h-dy)),false);},{passive:true});
const end=()=>{if(!dr)return;const d=dr;dr=null;if(!moved)return;
 const hs=H(),target=cur+d.v*220;let best='mini',bd=1e9;SN.forEach(k=>{const x=Math.abs(hs[k]-target);if(x<bd){bd=x;best=k;}});snap(best);};
addEventListener('pointerup',end);addEventListener('pointercancel',end);
head.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;return;}
 if(e.target.closest('.grab')&&mobile())snap(SN[(SN.indexOf(ui.snap)+1)%3]);},true);

/* al escribir en el celular, la hoja se abre del todo */
dock.addEventListener('focusin',e=>{if(mobile()&&e.target.matches('input,textarea,select')&&ui.snap!=='max')snap('max');});

addEventListener('resize',()=>layout());
mq.addEventListener?mq.addEventListener('change',layout):mq.addListener(layout);
const HT={'#cotizar':'cot','#simular':'sim','#proyecto':'pro'};
addEventListener('hashchange',()=>{if(HT[location.hash])tab(HT[location.hash]);});
tab(HT[location.hash]||ui.tab,false);
})();
