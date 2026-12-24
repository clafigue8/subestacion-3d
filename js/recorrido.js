/*
  Escala real, recorrido a pie en tercera persona, medición, cotas y distancias de seguridad,
  y descarga del modelo 3D y del plano de planta.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
  Escala de la escena: 1 unidad = 10 m.
*/
(function(){
const SUB=window.SUB=window.SUB||{};
const M=10;                       // metros por unidad de la escena
const $=id=>document.getElementById(id);
const fm=(v,d)=>Number(v).toLocaleString('es-ES',{minimumFractionDigits:d==null?1:d,maximumFractionDigits:d==null?1:d,useGrouping:false});

// Distancia mínima fase-tierra N (mm) según la tensión máxima del equipo Um, referencia IEC 61936-1 (tabla 1, BIL normal).
// Altura mínima de partes vivas sin barrera sobre el piso: H = N + 2250 mm, y nunca menos de 2600 mm.
const NTAB=[[3.6,60],[7.2,90],[12,120],[17.5,160],[24,220],[36,320],[52,480],[72.5,630],[123,1100],[145,1300],[170,1500],[245,2100],[300,2400]];
const UM=[[4.16,7.2],[7.2,7.2],[13.2,17.5],[13.8,17.5],[23,24],[34.5,36],[46,52],[69,72.5],[115,123],[138,145],[161,170],[230,245]];
function umOf(kv){for(const [n,u] of UM)if(kv<=n*1.03)return u;return kv*1.1;}
function nOf(kv){const um=umOf(kv);for(const [u,n] of NTAB)if(um<=u+1e-6)return n;return NTAB[NTAB.length-1][1];}
function hLive(kv){return Math.max(2600,nOf(kv)+2250)/1000;}
SUB.clear={umOf,nOf,hLive};

SUB.walkInit=function(T,root,U,G){
 const cam=U&&U.camera,cv=U&&U.canvas,ren=U&&U.renderer,scene=U&&U.scene;
 if(!cam||!cv)return null;
 const stage=cv.parentElement,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
 const {FX,FZ}=G;

 /* ---------- capa de etiquetas sobre la escena ---------- */
 const ov=document.createElement('div');ov.className='rcov';ov.setAttribute('aria-hidden','true');stage.appendChild(ov);
 const tags=[];   // {el, p (local), on()}
 function tag(txt,p,cls,on){const el=document.createElement('span');el.className='rctag '+(cls||'');el.textContent=txt;ov.appendChild(el);const t={el,p,on:on||(()=>true)};tags.push(t);return t;}

 /* ---------- persona de 1,75 m ---------- */
 const skin=new T.MeshStandardMaterial({color:0xc9906b,roughness:.7}),vest=new T.MeshStandardMaterial({color:0xc43300,roughness:.7}),shirt=new T.MeshStandardMaterial({color:0x1d3352,roughness:.85}),
  pants=new T.MeshStandardMaterial({color:0x1c2536,roughness:.9}),hat=new T.MeshStandardMaterial({color:0xffd21f,roughness:.4}),
  boot=new T.MeshStandardMaterial({color:0x3a2a1c,roughness:.8}),strip=new T.MeshStandardMaterial({color:0xe8e8e8,roughness:.3,metalness:.4});
 function person(){// medidas en metros; se escala 1/10 al final
  const g=new T.Group(),cyl=(r1,r2,h,m,n)=>new T.Mesh(new T.CylinderGeometry(r1,r2,h,n||12),m),sph=(r,m)=>new T.Mesh(new T.SphereGeometry(r,14,10),m);
  const legs=[],arms=[];
  [-.1,.1].forEach(x=>{const p=new T.Group();p.position.set(x,.9,0);const l=cyl(.075,.06,.84,pants);l.position.y=-.42;const b=new T.Mesh(new T.BoxGeometry(.12,.1,.26),boot);b.position.set(0,-.85,.04);p.add(l,b);g.add(p);legs.push(p);});
  const hip=cyl(.17,.16,.16,pants);hip.position.y=.95;g.add(hip);
  const tor=cyl(.2,.17,.56,vest);tor.position.y=1.3;g.add(tor);
  [1.16,1.4].forEach(y=>{const s=cyl(.205,.205,.035,strip);s.position.y=y;g.add(s);});
  const sh=sph(.2,vest);sh.scale.set(1,.45,.7);sh.position.y=1.56;g.add(sh);
  [-.25,.25].forEach(x=>{const p=new T.Group();p.position.set(x,1.54,0);const a=cyl(.055,.045,.62,shirt);a.position.y=-.3;const h=sph(.05,skin);h.position.y=-.64;p.add(a,h);g.add(p);arms.push(p);});
  const nk=cyl(.05,.055,.08,skin);nk.position.y=1.62;g.add(nk);
  const hd=sph(.105,skin);hd.scale.set(.95,1.1,1);hd.position.y=1.72;g.add(hd);
  const hm=new T.Mesh(new T.SphereGeometry(.125,16,10,0,2*PI,0,PI/2),hat);hm.position.y=1.76;g.add(hm);
  const br=cyl(.15,.15,.012,hat,18);br.position.set(0,1.765,.03);g.add(br);
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  g.scale.setScalar(1/M);g.userData={legs,arms};return g;}

 /* ---------- rejilla de obstáculos para caminar ---------- */
 const CS=.025,NX=Math.ceil(2*FX/CS),NZ=Math.ceil(2*FZ/CS);
 let solid=null,hiGrid=null;
 const ci=(x,z)=>{const i=Math.floor((x+FX)/CS),j=Math.floor((z+FZ)/CS);return i<0||j<0||i>=NX||j>=NZ?-1:j*NX+i;};
 const SKIP=new Set(['base','malla','cerca','etiquetas','flujo','entorno']);
 function visible(o){for(let q=o;q&&q!==root;q=q.parent)if(!q.visible)return false;return true;}
 function buildGrid(){
  const t0=performance.now();solid=new Uint8Array(NX*NZ);hiGrid=new Float32Array(NX*NZ);const lo=new Float32Array(NX*NZ).fill(9);
  root.updateMatrixWorld(true);const inv=new T.Matrix4().copy(root.matrixWorld).invert(),mx=new T.Matrix4(),v=V(0,0,0);
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!o.geometry||!o.geometry.attributes.position)return;if(o===avatar||o.parent===avatar||ref&&isRef(o))return;
   let lay=null;for(let q=o;q&&q!==root;q=q.parent)if(q.userData&&q.userData.lay){lay=q.userData.lay;break;}
   if(!lay||SKIP.has(lay)||!visible(o))return;
   mx.multiplyMatrices(inv,o.matrixWorld);const pa=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pa.count;const P=[];
   for(let k=0;k<n;k+=3){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    for(let q=0;q<3;q++){const ii=idx?idx.getX(k+q):k+q;v.fromBufferAttribute(pa,ii).applyMatrix4(mx);
     if(v.x<x0)x0=v.x;if(v.x>x1)x1=v.x;if(v.y<y0)y0=v.y;if(v.y>y1)y1=v.y;if(v.z<z0)z0=v.z;if(v.z>z1)z1=v.z;}
    if(y1<.02||x1-x0>1.2||z1-z0>1.2)continue;   // piso y cables largos no estorban
    const i0=Math.max(0,Math.floor((x0+FX)/CS)),i1=Math.min(NX-1,Math.floor((x1+FX)/CS)),j0=Math.max(0,Math.floor((z0+FZ)/CS)),j1=Math.min(NZ-1,Math.floor((z1+FZ)/CS));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=j*NX+i;if(y0<.19)solid[c]=1;if(y1>hiGrid[c])hiGrid[c]=y1;if(y0<lo[c])lo[c]=y0;}}});
  // margen de 0,3 m alrededor de cada obstáculo para el cuerpo
  const d=new Uint8Array(NX*NZ);for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){if(!solid[j*NX+i])continue;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const ii=i+a,jj=j+b;if(ii>=0&&jj>=0&&ii<NX&&jj<NZ)d[jj*NX+ii]=1;}}
  solid=d;for(let c=0;c<lo.length;c++)if(lo[c]>hiGrid[c])hiGrid[c]=0;
  return performance.now()-t0;}
 const free=(x,z)=>{if(Math.abs(x)>FX-.04||Math.abs(z)>FZ-.04)return false;const c=ci(x,z);return c>=0&&!solid[c];};

 /* ---------- estado del recorrido ---------- */
 let walking=false,avatar=null,ref=null;const W={x:0,z:-FZ+.16,face:0,yaw:0,pitch:.3,phase:0,spd:0,dist:.34};
 const C={pos:V(0,0,0),tgt:V(0,0,0),init:false};
 const keys=new Set(),joy={x:0,y:0,id:null,cx:0,cy:0};let look=null,saveCam=null;
 function spawn(){let best=null;for(let r=0;r<40&&!best;r++)for(let a=0;a<16&&!best;a++){const x=r*CS*Math.cos(a*PI/8),z=-FZ+.16+Math.abs(r*CS*Math.sin(a*PI/8));if(free(x,z))best=[x,z];}
  if(best){W.x=best[0];W.z=best[1];}W.face=0;W.yaw=0;W.pitch=.3;}
 function enter(){if(walking)return;
  root.rotation.set(0,0,0);root.position.set(0,0,0);
  const ms=buildGrid();if(window.console&&console.debug)console.debug('rejilla',ms.toFixed(0)+' ms');
  if(!avatar){avatar=person();root.add(avatar);}avatar.visible=true;spawn();C.init=false;walking=true;
  saveCam={fov:cam.fov,near:cam.near};cam.fov=58;cam.near=.004;cam.updateProjectionMatrix();
  document.body.classList.add('walking');$('rcWalkUI').hidden=false;setRefVis();syncBtns();
  const h=$('rcHint');if(h){h.textContent=matchMedia('(pointer:coarse)').matches?'Mueve el control de la izquierda para caminar y arrastra en la escena para mirar.':'W A S D o flechas para caminar, Mayús para correr, Q y E o arrastrar para girar.';h.classList.add('on');clearTimeout(h._t);h._t=setTimeout(()=>h.classList.remove('on'),6000);}}
 function exit(){if(!walking)return;walking=false;if(avatar)avatar.visible=false;if(saveCam){cam.fov=saveCam.fov;cam.near=saveCam.near;cam.updateProjectionMatrix();}
  document.body.classList.remove('walking');$('rcWalkUI').hidden=true;keys.clear();joy.x=joy.y=0;joy.id=null;setKnob(0,0);setRefVis();syncBtns();}

 // teclado
 addEventListener('keydown',e=>{if(!walking)return;if(e.target&&e.target.closest&&e.target.closest('input,textarea,select'))return;const k=e.key.toLowerCase();
  if(['w','a','s','d','q','e','arrowup','arrowdown','arrowleft','arrowright','shift'].includes(k)){keys.add(k);if(k.startsWith('arrow'))e.preventDefault();}
  if(k==='escape')exit();});
 addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 addEventListener('blur',()=>keys.clear());

 // control táctil
 const jb=document.createElement('div');jb.id='rcWalkUI';jb.hidden=true;
 jb.innerHTML='<div class="rcjoy" id="rcJoy" aria-label="Control para caminar"><span class="rck" id="rcKnob"></span></div><button class="btn rcexit" id="rcExit" type="button">Salir del recorrido</button><p class="rchint" id="rcHint"></p><span class="rcpos" id="rcPos"></span>';
 stage.appendChild(jb);
 const jz=$('rcJoy'),kn=$('rcKnob');
 function setKnob(x,y){kn.style.transform=`translate(${(x*34).toFixed(1)}px,${(-y*34).toFixed(1)}px)`;}
 jz.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();joy.id=e.pointerId;const r=jz.getBoundingClientRect();joy.cx=r.left+r.width/2;joy.cy=r.top+r.height/2;try{jz.setPointerCapture(e.pointerId);}catch(_){}mvJ(e);});
 function mvJ(e){if(e.pointerId!==joy.id)return;let x=(e.clientX-joy.cx)/40,y=-(e.clientY-joy.cy)/40;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}joy.x=x;joy.y=y;setKnob(x,y);}
 jz.addEventListener('pointermove',mvJ);
 const endJ=e=>{if(e.pointerId!==joy.id)return;joy.id=null;joy.x=joy.y=0;setKnob(0,0);};
 jz.addEventListener('pointerup',endJ);jz.addEventListener('pointercancel',endJ);
 $('rcExit').addEventListener('click',exit);

 // mirar arrastrando en la escena (y tocar para medir)
 let tap=null;
 cv.addEventListener('pointerdown',e=>{tap={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};if(walking)look={x:e.clientX,y:e.clientY,yaw:W.yaw,pitch:W.pitch,id:e.pointerId};});
 addEventListener('pointermove',e=>{if(walking&&look&&e.pointerId===look.id){W.yaw=look.yaw-(e.clientX-look.x)*.006;W.pitch=Math.max(-.25,Math.min(1.1,look.pitch+(e.clientY-look.y)*.004));}});
 addEventListener('pointerup',e=>{if(look&&e.pointerId===look.id)look=null;
  if(tap&&e.pointerId===tap.id){const mv=Math.hypot(e.clientX-tap.x,e.clientY-tap.y),dt=performance.now()-tap.t;tap=null;if(mv<7&&dt<600&&measuring)measureAt(e.clientX,e.clientY);}});

 function step(dt){
  // giro con teclas
  const tr=(keys.has('q')||keys.has('arrowleft')?1:0)-(keys.has('e')||keys.has('arrowright')?1:0);W.yaw+=tr*dt*1.8;
  let fx=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0)+joy.y,sx=(keys.has('d')?1:0)-(keys.has('a')?1:0)+joy.x;
  const l=Math.hypot(fx,sx);if(l>1){fx/=l;sx/=l;}
  const run=keys.has('shift')||Math.hypot(joy.x,joy.y)>.95,sp=(run?3.6:1.4)/M*Math.min(1,l);   // 1,4 m/s caminando, 3,6 m/s trotando
  const f=V(Math.sin(W.yaw),0,Math.cos(W.yaw)),r=V(-Math.cos(W.yaw),0,Math.sin(W.yaw));
  const d=f.multiplyScalar(fx).add(r.multiplyScalar(sx));
  if(l>.05){d.normalize();const nx=W.x+d.x*sp*dt,nz=W.z+d.z*sp*dt;
   if(free(nx,nz)){W.x=nx;W.z=nz;}else if(free(nx,W.z))W.x=nx;else if(free(W.x,nz))W.z=nz;
   let a=Math.atan2(d.x,d.z)-W.face;a=Math.atan2(Math.sin(a),Math.cos(a));W.face+=a*Math.min(1,dt*10);}
  W.spd+=((l>.05?sp*M:0)-W.spd)*Math.min(1,dt*8);W.phase+=dt*W.spd*4.2;
  avatar.position.set(W.x,0,W.z);avatar.rotation.y=W.face;
  const sw=Math.sin(W.phase)*Math.min(.7,W.spd*.32);avatar.userData.legs[0].rotation.x=sw;avatar.userData.legs[1].rotation.x=-sw;avatar.userData.arms[0].rotation.x=-sw*.8;avatar.userData.arms[1].rotation.x=sw*.8;
  // cámara detrás de la persona, sin atravesar equipos
  const r0=cv.getBoundingClientRect(),port=r0.height>r0.width;W.dist=port?.44:.34;const head=V(W.x,.16,W.z);let dist=W.dist;const back=V(-Math.sin(W.yaw)*Math.cos(W.pitch),Math.sin(W.pitch),-Math.cos(W.yaw)*Math.cos(W.pitch));
  for(let s=.03;s<=W.dist;s+=.012){const p=head.clone().addScaledVector(back,s);if(Math.abs(p.x)>FX+.4||Math.abs(p.z)>FZ+.4){dist=s;break;}const c=ci(p.x,p.z);if(c>=0&&solid[c]&&hiGrid[c]>p.y){dist=Math.max(.04,s-.02);break;}}
  const pos=head.clone().addScaledVector(back,dist);if(pos.y<.02)pos.y=.02;const tg=head.clone().addScaledVector(V(Math.sin(W.yaw),0,Math.cos(W.yaw)),.04);
  if(!C.init){C.pos.copy(pos);C.tgt.copy(tg);C.init=true;}else{const k=1-Math.exp(-dt*12);C.pos.lerp(pos,k);C.tgt.lerp(tg,k);}
  cam.position.copy(C.pos);cam.lookAt(C.tgt);
  const pe=$('rcPos');if(pe)pe.textContent=`x ${fm((W.x+FX)*M,1)} m · y ${fm((W.z+FZ)*M,1)} m`;}

 /* ---------- persona de referencia fija ---------- */
 let refOn=false,refTag=null;const isRef=o=>{for(let q=o;q;q=q.parent)if(q===ref)return true;return false;};
 function placeRef(){if(!ref){ref=person();root.add(ref);}
  // junto al primer transformador, del lado de media tensión, en un lugar libre
  if(!solid)buildGrid();const tz=G.T0;let p=null;for(let r=0;r<60&&!p;r++)for(const sx of [1,-1]){const x=.26+r*CS*.5,z=tz-.42-r*CS*.3*sx;if(free(x,z)){p=[x,z];break;}}
  p=p||[.3,tz-.5];ref.position.set(p[0],0,p[1]);ref.rotation.y=-PI/2;
  if(!refTag)refTag=tag('Persona de 1,75 m',V(0,0,0),'ref',()=>refOn&&!walking);refTag.p.set(p[0],.19,p[1]);}
 function setRefVis(){if(ref)ref.visible=refOn&&!walking;}
 function setRef(on){refOn=on;if(on)placeRef();setRefVis();syncBtns();}

 /* ---------- medir ---------- */
 let measuring=false;const mPts=[];let mLine=null,mDots=[],mTag=null;
 const mMat=new T.LineBasicMaterial({color:0xffe14d,depthTest:false,transparent:true}),dMat=new T.MeshBasicMaterial({color:0xffe14d,depthTest:false});
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 function measureAt(x,y){const r=cv.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(ndc,cam);
  const objs=[];root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&visible(o)&&o.material!==dMat&&!(avatar&&isAv(o))&&!(o.userData&&o.userData.lay==='malla'))objs.push(o);});
  const h=ray.intersectObjects(objs,false)[0];if(!h)return;const p=root.worldToLocal(h.point.clone());
  if(mPts.length>=2)clearM();mPts.push(p);const d=new T.Mesh(new T.SphereGeometry(.006,10,8),dMat);d.renderOrder=10;d.position.copy(p);root.add(d);mDots.push(d);
  if(mPts.length===2){const L=mPts[0].distanceTo(mPts[1]);mLine=new T.Mesh(new T.CylinderGeometry(.0022,.0022,L,8),dMat);mLine.renderOrder=10;
   mLine.position.copy(mPts[0]).add(mPts[1]).multiplyScalar(.5);mLine.quaternion.setFromUnitVectors(V(0,1,0),mPts[1].clone().sub(mPts[0]).normalize());root.add(mLine);
   const a=mPts[0],b=mPts[1],D=a.distanceTo(b)*M,H=Math.hypot(a.x-b.x,a.z-b.z)*M,Vv=Math.abs(a.y-b.y)*M;
   mTag=tag(`${fm(D,2)} m`,a.clone().add(b).multiplyScalar(.5),'meas');mTag.el.title=`Horizontal ${fm(H,2)} m · vertical ${fm(Vv,2)} m`;
   say(`Distancia ${fm(D,2)} m: horizontal ${fm(H,2)} m y vertical ${fm(Vv,2)} m. Toca otro punto para medir de nuevo.`);}
  else say('Ahora toca el segundo punto.');}
 const isAv=o=>{for(let q=o;q;q=q.parent)if(q===avatar)return true;return false;};
 function clearM(){mPts.length=0;if(mLine){root.remove(mLine);mLine.geometry.dispose();mLine=null;}mDots.forEach(d=>{root.remove(d);d.geometry.dispose();});mDots=[];if(mTag){mTag.el.remove();tags.splice(tags.indexOf(mTag),1);mTag=null;}}
 function say(t){const e=$('rcMsg');if(e)e.textContent=t;const h=$('rcHint');if(h&&measuring){h.textContent=t;h.classList.add('on');clearTimeout(h._t);h._t=setTimeout(()=>h.classList.remove('on'),5000);}}
 function setMeasure(on){measuring=on;document.body.classList.toggle('rcclean',measuring||cotOn);if(!on){clearM();say('');}else say('Toca el primer punto en la escena: un equipo, una estructura o el piso.');syncBtns();}

 /* ---------- cotas y distancias de seguridad ---------- */
 let cotOn=false,cot=null;const cTags=[];
 function dimLine(a,b,txt,off){const g=new T.Group(),pts=[a,b];const d=b.clone().sub(a),n=off||V(0,.02,0);
  const t1=[a.clone().sub(n),a.clone().add(n)],t2=[b.clone().sub(n),b.clone().add(n)];
  const ls=new T.LineSegments(new T.BufferGeometry().setFromPoints([...pts,...t1,...t2]),new T.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.95}));ls.renderOrder=9;g.add(ls);
  cTags.push(tag(txt,a.clone().add(b).multiplyScalar(.5),'cot',()=>cotOn));return g;}
 function buildCot(){cot=new T.Group();const P=(window.Engine&&Engine.params&&Engine.params())||{};const vat=+P.vat||138,vmt=+P.vmt||34.5;
  const {LZ,TZ,GX,HVZ,MVZ,TW,TD,TT}=G;
  // patio
  cot.add(dimLine(V(-FX,.02,-FZ-.12),V(FX,.02,-FZ-.12),`${fm(2*FX*M,1)} m`,V(0,0,.04)));
  cot.add(dimLine(V(-FX-.12,.02,-FZ),V(-FX-.12,.02,FZ),`${fm(2*FZ*M,1)} m`,V(.04,0,0)));
  // altura del pórtico de AT
  const z0=LZ[0]-.6;cot.add(dimLine(V(GX-.1,0,z0),V(GX-.1,1.5,z0),`Pórtico ${fm(15,1)} m`,V(.03,0,0)));
  // separación entre fases de AT y de MT
  const tz=TZ[0];cot.add(dimLine(V(-1.92,.62,tz+HVZ[0]),V(-1.92,.62,tz+HVZ[1]),`${fm((HVZ[1]-HVZ[0])*M,1)} m entre fases`,V(0,.02,0)));
  cot.add(dimLine(V(.8,.9,tz+MVZ[0]),V(.8,.9,tz+MVZ[1]),`${fm((MVZ[1]-MVZ[0])*M,1)} m`,V(0,.02,0)));
  // transformador
  cot.add(dimLine(V(TW/2+.08,0,tz+TD/2),V(TW/2+.08,TT,tz+TD/2),`${fm(TT*M,1)} m`,V(.03,0,0)));
  cot.add(dimLine(V(-TW/2,.012,tz-TD/2-.1),V(TW/2,.012,tz-TD/2-.1),`${fm(TW*M,1)} m`,V(0,0,.03)));
  cot.add(dimLine(V(TW/2+.16,.012,tz-TD/2),V(TW/2+.16,.012,tz+TD/2),`${fm(TD*M,1)} m`,V(.03,0,0)));
  // cerca
  cot.add(dimLine(V(FX+.06,0,-FZ+.3),V(FX+.06,.275,-FZ+.3),`Cerca ${fm(2.75,2)} m`,V(.03,0,0)));
  // planos de altura mínima de partes vivas sin barrera
  const hA=hLive(vat),hM=hLive(vmt),zz=[...LZ,...TZ],za=Math.min(...zz)-.5,zb=Math.max(...zz)+.5;
  const pl=(x0,x1,z0,z1,h,txt,c)=>{const g=new T.Mesh(new T.PlaneGeometry(x1-x0,z1-z0),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false}));
   g.rotation.x=-PI/2;g.position.set((x0+x1)/2,h/M,(z0+z1)/2);g.renderOrder=8;cot.add(g);
   const e=new T.LineLoop(new T.BufferGeometry().setFromPoints([V(x0,h/M,z0),V(x1,h/M,z0),V(x1,h/M,z1),V(x0,h/M,z1)]),new T.LineBasicMaterial({color:c}));cot.add(e);
   cTags.push(tag(txt,V(x0+.12,h/M,z0),'safe',()=>cotOn));
   cot.add(dimLine(V(x0,0,z0),V(x0,h/M,z0),`${fm(h,2)} m`,V(.03,0,0)));};
  pl(GX+.05,-.5,za,zb,hA,`${fm(vat,vat%1?1:0)} kV: partes vivas sobre ${fm(hA,2)} m`,0xff8a3d);
  pl(.32,2.0,za,zb,hM,`${fm(vmt,vmt%1?1:0)} kV: partes vivas sobre ${fm(hM,2)} m`,0x45c4ff);
  root.add(cot);
  const ib=$('rcInfo');if(ib)ib.innerHTML=`<p>Las alturas mínimas son una referencia de la norma IEC 61936-1 (distancia N fase-tierra más 2,25 m, mínimo 2,6 m). Verifica la norma que aplique a tu proyecto.</p>
   <div class="rcrow"><span>${fm(vat,vat%1?1:0)} kV (Um ${fm(umOf(vat),1)} kV)</span><b>N ${fm(nOf(vat)/1000,2)} m · altura ${fm(hA,2)} m</b></div>
   <div class="rcrow"><span>${fm(vmt,vmt%1?1:0)} kV (Um ${fm(umOf(vmt),1)} kV)</span><b>N ${fm(nOf(vmt)/1000,2)} m · altura ${fm(hM,2)} m</b></div>`;}
 function setCot(on){cotOn=on;document.body.classList.toggle('rcclean',measuring||cotOn);if(on){if(cot){root.remove(cot);cTags.splice(0).forEach(t=>{t.el.remove();tags.splice(tags.indexOf(t),1);});}buildCot();}else if(cot){cot.visible=false;const ib=$('rcInfo');if(ib)ib.innerHTML='';}syncBtns();}

 /* ---------- botones ---------- */
 function syncBtns(){[['rcWalk',walking],['rcWalkS',walking],['rcMeasure',measuring],['rcMeasureS',measuring],['rcRef',refOn],['rcCot',cotOn]].forEach(([id,v])=>{const b=$(id);if(b)b.setAttribute('aria-pressed',String(!!v));});
  const w=$('rcWalk');if(w)w.textContent=walking?'Salir del recorrido':'Recorrer a pie';const ws=$('rcWalkS');if(ws)ws.textContent=walking?'Salir':'Recorrer';}
 const on=(id,f)=>{const b=$(id);if(b)b.addEventListener('click',f);};
 on('rcWalk',()=>walking?exit():enter());on('rcWalkS',()=>walking?exit():enter());
 on('rcMeasure',()=>setMeasure(!measuring));on('rcMeasureS',()=>setMeasure(!measuring));
 on('rcRef',()=>setRef(!refOn));on('rcCot',()=>setCot(!cotOn));
 syncBtns();

 /* ---------- descargas: modelo 3D en metros y plano de planta ---------- */
 const COPY='Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.';
 function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);}
 function objOut(){const parts=['# Subestación eléctrica 3D, modelo en metros (Y hacia arriba)','# '+COPY,''];let vo=1,nv=0;
  const r0=root.rotation.clone(),p0=root.position.clone();root.rotation.set(0,0,0);root.position.set(0,0,0);root.updateMatrixWorld(true);
  const inv=new T.Matrix4().copy(root.matrixWorld).invert(),mx=new T.Matrix4(),v=V(0,0,0);
  root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||!visible(o)||!o.geometry.attributes.position)return;if((o.userData&&o.userData.mk==='grass')||o.material===dMat||(avatar&&isAv(o))||(ref&&isRef(o))||(cot&&isCot(o)))return;
   let lay='otros';for(let q=o;q&&q!==root;q=q.parent)if(q.userData&&q.userData.lay){lay=q.userData.lay;break;}if(lay==='malla'&&!o.visible)return;
   mx.multiplyMatrices(inv,o.matrixWorld);const pa=o.geometry.attributes.position,idx=o.geometry.index;const L=[`o ${lay}_${(o.userData&&o.userData.mk)||'parte'}_${vo}`];
   for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(mx);L.push(`v ${(v.x*M).toFixed(2)} ${(v.y*M).toFixed(2)} ${(v.z*M).toFixed(2)}`);}
   const n=idx?idx.count:pa.count;for(let k=0;k<n;k+=3){const a=(idx?idx.getX(k):k)+vo,b=(idx?idx.getX(k+1):k+1)+vo,c=(idx?idx.getX(k+2):k+2)+vo;L.push(`f ${a} ${b} ${c}`);}
   vo+=pa.count;nv+=pa.count;parts.push(L.join('\n'));});
  root.rotation.copy(r0);root.position.copy(p0);root.updateMatrixWorld(true);
  dl(new Blob([parts.join('\n')+'\n'],{type:'model/obj'}),'modelo-subestacion.obj');return nv;}
 const isCot=o=>{for(let q=o;q;q=q.parent)if(q===cot)return true;return false;};
 function planOut(){if(!ren||!scene)return false;
  const W2=2200,H2=Math.round(W2*(2*FZ+1.2)/(2*FX+1.2));const r0=root.rotation.clone(),p0=root.position.clone();root.rotation.set(0,0,0);root.position.set(0,0,0);root.updateMatrixWorld(true);
  const oc=new T.OrthographicCamera(-FX-.6,FX+.6,FZ+.6,-FZ-.6,.1,20);oc.position.set(0,10,0);oc.up.set(0,0,-1);oc.lookAt(0,0,0);
  const rt=new T.WebGLRenderTarget(W2,H2,{encoding:T.sRGBEncoding});const sz=new T.Vector2();ren.getSize(sz);const pr=ren.getPixelRatio();
  const sh=[];scene.traverse(o=>{if(o.isLight&&o.castShadow){sh.push(o);o.castShadow=false;}});   // sin sombras en el plano
  ren.setRenderTarget(rt);ren.setClearColor(0xffffff,1);ren.clear();ren.render(scene,oc);
  const buf=new Uint8Array(W2*H2*4);ren.readRenderTargetPixels(rt,0,0,W2,H2,buf);ren.setRenderTarget(null);ren.setClearColor(0x000000,0);rt.dispose();sh.forEach(o=>o.castShadow=true);
  root.rotation.copy(r0);root.position.copy(p0);root.updateMatrixWorld(true);
  const c=document.createElement('canvas');c.width=W2;c.height=H2+190;const g=c.getContext('2d');const im=g.createImageData(W2,H2);
  for(let y=0;y<H2;y++){const s=(H2-1-y)*W2*4,d=y*W2*4;im.data.set(buf.subarray(s,s+W2*4),d);}
  g.fillStyle='#fff';g.fillRect(0,0,W2,H2+190);g.putImageData(im,0,0);
  // escala gráfica y rótulo
  const px=W2/((2*FX+1.2)*M),x0=60,y0=H2+50;g.lineWidth=3;
  for(let i=0;i<4;i++){g.fillStyle=i%2?'#fff':'#111';g.fillRect(x0+i*5*px,y0,5*px,16);}g.strokeStyle='#111';g.strokeRect(x0,y0,20*px,16);
  g.fillStyle='#111';g.font='26px Arial,sans-serif';[0,5,10,15,20].forEach(m=>g.fillText(m+(m===20?' m':''),x0+m*px-8,y0+48));
  const tx=x0+20*px+90;g.font='bold 32px Arial,sans-serif';g.fillText('Plano de planta · subestación eléctrica',tx,y0+12);
  g.font='24px Arial,sans-serif';g.fillText(`Patio de ${fm(2*FX*M,1)} × ${fm(2*FZ*M,1)} m · vista superior a escala`,tx,y0+50);
  g.fillText('© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.',tx,y0+86);
  c.toBlob(b=>dl(b,'plano-planta-subestacion.png'),'image/png');return true;}
 on('plObj',()=>{const b=$('plObj');const n=objOut();const m=$('plMsg');if(m)m.textContent=`Modelo descargado: ${n.toLocaleString('es-ES')} vértices, en metros.`;if(b){b.textContent='Descargado';setTimeout(()=>b.textContent='Modelo 3D (OBJ, en metros)',1800);}});
 on('plPlan',()=>{const ok=planOut();const m=$('plMsg');if(m)m.textContent=ok?'Plano de planta descargado en PNG, con escala gráfica.':'No se pudo dibujar el plano en este navegador.';});

 /* ---------- cuadro por cuadro ---------- */
 const tv=V(0,0,0);
 const api={
  busy:()=>walking,
  drive(c,rt,dt){if(!walking)return;rt.rotation.set(0,0,0);rt.position.set(0,0,0);step(Math.min(.1,dt));},
  post(c){if(!tags.length)return;const r=cv.getBoundingClientRect();
   for(const t of tags){if(!t.on()){t.el.style.opacity=0;continue;}tv.copy(t.p).applyMatrix4(root.matrixWorld).project(c);
    const x=(tv.x+1)/2*r.width,y=(1-tv.y)/2*r.height,vis=tv.z<1&&x>-60&&x<r.width+60&&y>-30&&y<r.height+30;
    t.el.style.opacity=vis?1:0;t.el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;}},
  enter,exit,setRef,setCot,setMeasure,
  debug:{free:(x,z)=>free(x,z),go(x,z,yaw){W.x=x;W.z=z;W.yaw=W.face=yaw||0;C.init=false;},state:()=>({x:W.x,z:W.z,yaw:W.yaw}),grid:()=>{let n=0;if(solid)for(const v of solid)n+=v;return n;}}
 };
 SUB.walk=api;return api;
};
})();
