/*
  Escena 3D de la subestación. Todo se genera por código: geometría, texturas y entorno.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
  Escala: 1 unidad = 10 m.
*/
(function(){
const SUB=window.SUB=window.SUB||{};

SUB.scene=function(T,root,U){
 const {clamp,rng}=Engine.util;
 const CL=U&&U.clip?[U.clip]:[];
 const ren=U&&U.renderer,sc=U&&U.scene||root.parent;
 const col=h=>new T.Color(h).convertSRGBToLinear();
 const V=(x,y,z)=>new T.Vector3(x,y,z),V2=(x,y)=>new T.Vector2(x,y);
 const R=rng(23),PI=Math.PI;
 const EQ=SUB.EQ||{};
 // topología: 1 o 2 líneas, 1 o 2 transformadores, barra simple o partida, banco de capacitores
 const TP=SUB.TOP||{},nT=TP.nT===2?2:1,nL=TP.nL===2?2:1,SPLIT=!!TP.split&&nT===2,CAP=!!TP.cap;
 const TZ=nT===2?[-.95,.95]:[0],LZ=nL===2?[-.95,.95]:nT===2?[-.95]:[0],T0=TZ[0];
 // desde un unifilar: hasta 12 salidas, barras de transferencia, generador, servicio propio y equipo fuera de servicio
 const NF=Math.max(6,Math.min(12,TP.nF||6)),TRF=!!TP.trf,N1=SPLIT?Math.max(0,Math.min(NF,TP.n1==null?Math.ceil(NF/2):TP.n1)):NF;
 const NAMES=TP.names||[],OOS=new Set(TP.oos||[]),OOST=TP.oosT||[],GEN=TP.gen&&TP.gen.mw>0?TP.gen:null,AUX=(TP.aux||[]).slice(0,2),TN=TP.tn||[],BN=TP.bn||[];
 const FJ=SUB.FJ||0;
 // cada barra reparte sus bahías: alimentadores y, si hay transferencia, el enlace a la barra de transferencia
 const R1=[],R2=[];
 if(SPLIT){if(TRF)R1.push({t:0});for(let j=0;j<N1;j++)R1.push({j});for(let j=N1;j<NF;j++)R2.push({j});if(TRF)R2.push({t:1});}
 else{if(TRF)R1.push({t:0});for(let j=0;j<NF;j++)R1.push({j});}
 const LEG=SPLIT?Math.max(R1.length,R2.length)<=3:R1.length<=6,ZM=LEG?1.5:1.8,G0=SPLIT&&!LEG?.2:0;
 const SLOTS=[],RANGES=[],COLS=new Set();
 const place=(L,a,b)=>{const k=L.length;if(!k)return;const p=(b-a)/k;RANGES.push([a,b,L]);for(let i=0;i<=k;i++)COLS.add(+(a+p*i).toFixed(3));L.forEach((q,i)=>{q.z=a+p*(i+.5);q.p=p;SLOTS.push(q);});};
 if(SPLIT){place(R1,-ZM,-G0);place(R2,G0,ZM);}else place(R1,-ZM,ZM);
 const nm=j=>NAMES[j]||('Alimentador '+(j+1));

 /* ---------- luz de día, sombras, cielo y entorno ---------- */
 let key=null;
 sc.children.forEach(o=>{
  if(o.isHemisphereLight){o.color.setRGB(.78,.85,.95);o.groundColor.setRGB(.32,.27,.21);o.intensity=.75;}
  else if(o.isDirectionalLight){
   if(o.position.x>2&&o.position.y>3){key=o;o.color.setRGB(1,.95,.86);o.intensity=2.1;o.position.set(4,7,5);}
   else if(o.position.z<0){o.color.setRGB(.72,.82,1);o.intensity=.5;}
   else{o.color.setRGB(.8,.86,1);o.intensity=.3;}}
 });
 const hemi=sc.children.find(o=>o.isHemisphereLight);
 if(ren&&key){ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  key.castShadow=true;const c=key.shadow.camera;c.left=-7;c.right=7;c.top=7;c.bottom=-7;c.near=1;c.far=30;
  key.shadow.bias=-.0004;key.shadow.normalBias=.015;key.shadow.mapSize.set(2048,2048);}
 if(ren){try{const pm=new T.PMREMGenerator(ren),es=new T.Scene();
  const sg=new T.SphereGeometry(20,48,24),cs=[],pos=sg.attributes.position,c=new T.Color();
  for(let i=0;i<pos.count;i++){const y=pos.getY(i)/20;
   if(y>0)c.setRGB(.28+.5*(1-y),.42+.42*(1-y),.7+.2*(1-y));else c.setRGB(.24-.1*y,.2-.08*y,.16-.06*y);cs.push(c.r,c.g,c.b);}
  sg.setAttribute('color',new T.Float32BufferAttribute(cs,3));es.add(new T.Mesh(sg,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})));
  const sun=new T.Mesh(new T.CircleGeometry(1.6,24),new T.MeshBasicMaterial({color:new T.Color(14,12.5,10.5)}));sun.position.set(8,14,10);sun.lookAt(0,0,0);es.add(sun);
  if(sc.environment)sc.environment.dispose?.();
  sc.environment=pm.fromScene(es,.03).texture;pm.dispose();}catch(e){}}
 sc.fog=new T.Fog(col(0xb7c4cf),26,70);

 /* ---------- texturas generadas ---------- */
 function dataTex(N,fn,rep){const d=new Uint8Array(N*N*4);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const o=fn(x,y);const i=(y*N+x)*4;d[i]=o[0];d[i+1]=o[1];d[i+2]=o[2];d[i+3]=o[3]==null?255:o[3];}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;if(rep)t.repeat.set(rep[0],rep[1]);t.needsUpdate=true;return t;}
 const gr=rng(5);
 const gravelTex=dataTex(256,(x,y)=>{const n=gr(),m=Math.sin(x*.9+gr()*.6)*Math.sin(y*.8)*.5+.5;const b=92+58*n*n+14*m;const w=gr()<.05?40:0;return[b+w+6,b+w+2,b+w-4];},[14,10]);
 gravelTex.encoding=T.sRGBEncoding;
 const glowTex=dataTex(64,(x,y)=>{const d=Math.hypot(x-31.5,y-31.5)/32;const a=Math.max(0,1-d);return[255,255,255,255*a*a];});
 const linkTex=dataTex(64,(x,y)=>{const u=(x+y)%32,v=(x-y+64)%32;const on=u<3||v<3;return[200,205,210,on?255:0];},[40,2.5]);
 const concTex=dataTex(256,(x,y)=>{const n=gr(),b=160+26*n+10*Math.sin(x*.07+y*.05)*Math.sin(y*.11);const st=(Math.sin(x*.031)*Math.cos(y*.027)>.82)?-18:0;return[b+st,b+st-3,b+st-9];},[1,1]);concTex.encoding=T.sRGBEncoding;
 const galvTex=dataTex(128,(x,y)=>{const n=gr(),c=Math.sin(x*.6+n)*Math.sin(y*.5)>.7?14:0;const b=190+40*n*n+c;return[b,b+3,b+6];},[1,1]);galvTex.encoding=T.sRGBEncoding;
 const paintTex=dataTex(128,(x,y)=>{const n=gr();const b=222+14*n+6*Math.sin(y*.21);return[b,b+2,b+4];},[1,1]);paintTex.encoding=T.sRGBEncoding;
 const stkTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#c6cacd';g.fillRect(0,0,64,64);
  g.fillStyle='#f6c400';g.beginPath();g.moveTo(32,6);g.lineTo(60,56);g.lineTo(4,56);g.closePath();g.fill();g.strokeStyle='#111';g.lineWidth=4;g.stroke();
  g.fillStyle='#111';g.beginPath();g.moveTo(35,20);g.lineTo(26,38);g.lineTo(32,38);g.lineTo(28,50);g.lineTo(39,33);g.lineTo(33,33);g.lineTo(38,20);g.closePath();g.fill();
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;})();
 const grassTex=dataTex(128,(x,y)=>{const n=gr();return[70+40*n,82+38*n,48+22*n];},[60,60]);grassTex.encoding=T.sRGBEncoding;

 /* ---------- materiales ---------- */
 const std=(hex,m,r,o)=>new T.MeshStandardMaterial(Object.assign({color:col(hex),metalness:m,roughness:r,envMapIntensity:1},o||{}));
 const MAT={
  galv:std(0xa9b0b4,.8,.42,{map:galvTex}),porc:std(0x6e3524,.05,.22),poly:std(0x8b9196,.05,.62),paint:std(0xb9bfc4,.35,.5),
  alu:std(0xd3d7db,.9,.28),cu:std(0xb8733a,.9,.32),conc:std(0xc9c4ba,0,.93,{map:concTex}),concP:std(0xd8d4cb,0,.8,{map:concTex}),ylw:std(0xf0b915,.05,.55),stk:std(0xffffff,.1,.5,{map:stkTex}),trap:std(0x5b5f52,.3,.55),flood:new T.MeshBasicMaterial({color:col(0xfff4d6)}),cab:std(0xc6cacd,.3,.55),dark:std(0x2b3035,.4,.6),
  cream:std(0xe2dccd,0,.9),roof:std(0x6f7479,.4,.7),door:std(0x51606b,.5,.5),glass:std(0x2d3d4a,.6,.15),wood:std(0x7a6a55,0,.9),
  road:std(0x5c5d5e,0,.95),grass:std(0xffffff,0,1,{map:grassTex}),
  gravel:std(0x99958e,0,1,{map:gravelTex}),
  link:new T.MeshStandardMaterial({color:col(0xb0b6ba),metalness:.7,roughness:.45,map:linkTex,alphaTest:.5,side:T.DoubleSide}),
  tank:std(0x96a0a6,.3,.48,{map:paintTex,clippingPlanes:CL,side:T.DoubleSide}),
  core:std(0x4d545b,.7,.45,{clippingPlanes:CL,side:T.DoubleSide}),
  wlv:std(0xb06b35,.85,.32,{clippingPlanes:CL,side:T.DoubleSide}),
  whv:std(0xc6a66f,.05,.75,{clippingPlanes:CL,side:T.DoubleSide}),
  oil:std(0x8a6a1e,.1,.4,{clippingPlanes:CL,side:T.DoubleSide}),
  gen:std(0x7d8c82,.35,.5),oos:new T.MeshBasicMaterial({color:col(0xff4d3d)})
 };
 MAT.galvd=MAT.galv.clone();
 ['tank','core','wlv','whv','oil'].forEach(k=>{const m=MAT[k];m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n if(!gl_FrontFacing) diffuseColor.rgb*=.35;');};m.customProgramCacheKey=()=>'sub-back';});
 const condBase=std(0x8a9095,.75,.45);
 const CIR=['hv','mv','g'].concat([...Array(NF)].map((_,j)=>'f'+j));
 CIR.forEach(c=>{MAT['c_'+c]=condBase.clone();MAT['c_'+c].emissive=col(0xffb347);MAT['c_'+c].emissiveIntensity=0;});
 const arrMat=MAT.poly.clone();arrMat.emissive=col(0x9fd0ff);arrMat.emissiveIntensity=0;MAT.arrHV=arrMat;

 /* ---------- constructor que une geometrías por material (pocas llamadas de dibujo) ---------- */
 const parts=new Map();let OZ=0;
 function add(lay,mk,geo,mx,f){const k=lay+'|'+mk+'|'+(f==null?-1:f);let e=parts.get(k);if(!e){e={lay,mk,f:f==null?-1:f,g:[]};parts.set(k,e);}
  const g=geo.index?geo.toNonIndexed():geo.clone();if(mx)g.applyMatrix4(mx);if(OZ)g.translate(0,0,OZ);e.g.push(g);}
 function merge(gs){let n=0;gs.forEach(g=>n+=g.attributes.position.count);const p=new Float32Array(n*3),no=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  gs.forEach(g=>{p.set(g.attributes.position.array,o*3);if(g.attributes.normal)no.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count;g.dispose();});
  const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(p,3));r.setAttribute('normal',new T.BufferAttribute(no,3));r.setAttribute('uv',new T.BufferAttribute(uv,2));r.computeBoundingSphere();return r;}
 const mt=(x,y,z,sx,sy,sz,rx,ry,rz)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)),V(sx==null?1:sx,sy==null?1:sy,sz==null?1:sz));
 const UB=new T.BoxGeometry(1,1,1),UC={};
 const ucyl=n=>UC[n]||(UC[n]=new T.CylinderGeometry(1,1,1,n,1,false));
 const box=(lay,mk,x,y,z,w,h,d,f,ry)=>add(lay,mk,UB,mt(x,y,z,w,h,d,0,ry||0,0),f);
 const cyl=(lay,mk,x,y,z,r,h,f,n,rx,rz)=>add(lay,mk,ucyl(n||12),mt(x,y,z,r,h,r,rx||0,0,rz||0),f);
 const Yv=V(0,1,0);
 function seg(a,b,r,lay,mk,f,n){const d=new T.Vector3().subVectors(b,a),L=d.length();if(L<1e-6)return;
  const q=new T.Quaternion().setFromUnitVectors(Yv,d.clone().normalize());add(lay,mk,ucyl(n||5),new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(r,L,r)),f);}
 const GC={};
 function insGeo(h,r,Rr,n,s){const k=[h,r,Rr,n,s].join();if(GC[k])return GC[k];
  const pts=[V2(0,0),V2(r*1.35,0),V2(r*1.35,h*.05)],p=h*.88/n,y0=h*.06;
  for(let i=0;i<n;i++){const y=y0+i*p,big=i%2===0?Rr:Rr*.8;pts.push(V2(r,y+p*.08),V2(big,y+p*.34),V2(big*.97,y+p*.46),V2(r*1.02,y+p*.7));}
  pts.push(V2(r*1.35,h*.95),V2(r*1.35,h),V2(0,h));return GC[k]=new T.LatheGeometry(pts,s||14);}
 const ins=(lay,mk,x,y,z,h,r,Rr,n,f,rx,rz)=>add(lay,mk,insGeo(h,r,Rr,n),mt(x,y,z,1,1,1,rx||0,0,rz||0),f);
 const discGeo=new T.LatheGeometry([V2(0,.0035),V2(.004,.0035),V2(.004,.0022),V2(.0125,.0004),V2(.0128,-.0004),V2(.011,-.0008),V2(.0045,.0006),V2(.0018,-.0035),V2(0,-.0035)],14);

 /* ---------- estructuras ---------- */
 function lattice(a,b,w,lay,f){const d=new T.Vector3().subVectors(b,a),L=d.length(),dir=d.clone().normalize();
  let u=V(0,1,0);if(Math.abs(dir.y)>.9)u.set(1,0,0);u=u.clone().cross(dir).normalize();const v=dir.clone().cross(u).normalize(),h=w/2;
  const cs=[[h,h],[h,-h],[-h,-h],[-h,h]].map(([p,q])=>u.clone().multiplyScalar(p).addScaledVector(v,q));
  const n=Math.max(2,Math.round(L/w));
  cs.forEach(c=>seg(a.clone().add(c),b.clone().add(c),w*.075,lay,'galv',f,4));
  for(let k=0;k<4;k++){const c1=cs[k],c2=cs[(k+1)%4];for(let i=0;i<n;i++){const p0=a.clone().addScaledVector(dir,L*i/n),p1=a.clone().addScaledVector(dir,L*(i+1)/n),s=i%2?[c1,c2]:[c2,c1];
   seg(p0.clone().add(s[0]),p1.clone().add(s[1]),w*.04,lay,'galvd',f,4);}}}
 // dado de concreto que sobresale de la grava, con la parte de arriba pintada de amarillo
 function footing(x,z,s,f){box('obra','conc',x,.016,z,s,.032,s,f);box('obra','ylw',x,.036,z,s+.002,.009,s+.002,f);}
 // gabinete de conexiones con su letrero de peligro; face: +1/-1 en x
 function tbox(x,y,z,w,h,d,face,f){box('equipos','cab',x,y,z,w,h,d,f);box('equipos','cab',x,y+h/2+.004,z,w+.01,.006,d+.01,f);
  box('equipos','dark',x+face*(w/2+.0006),y,z,.001,h*.9,.002,f);add('equipos','stk',new T.PlaneGeometry(Math.min(w,d)*.45,Math.min(w,d)*.45),mt(x+face*(w/2+.0012),y+h*.22,z,1,1,1,0,face*PI/2,0),f);}
 // soporte de equipo: dado, placa base con pernos, columna de tubo cuadrado, cartelas y placa superior
 function pedestal(x,z,h,f){footing(x,z,.062,f);const y0=.041;box('estructuras','galv',x,y0+.003,z,.048,.006,.048,f);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>cyl('estructuras','dark',x+a*.017,y0+.009,z+b*.017,.0028,.008,f,6));
  box('estructuras','galv',x,(y0+h)/2,z,.022,h-y0,.022,f);
  [0,PI/2].forEach(r=>{box('estructuras','galv',x,y0+.02,z,.042,.03,.003,f,r);box('estructuras','galv',x,h-.018,z,.05,.03,.003,f,r);});
  box('estructuras','galv',x,h,z,.056,.008,.056,f);}
 // columna de concreto prefabricada, cuadrada y con forma cónica, sobre su dado pintado
 function cpole(x,z,h,w,f){footing(x,z,w*1.9,f);add('estructuras','concP',ucyl4(),mt(x,.04+h/2,z,w*.78,h,w*.78,0,PI/4,0),f);}
 function ucyl4(){return UC.cp||(UC.cp=new T.CylinderGeometry(.72,1,1,4,1,false));}

 /* ---------- registros para la animación ---------- */
 const paths={},anim={blades:{},lamps:{},fans:[],flashPos:{}},labels=[],eqOf=[];
 CIR.forEach(c=>paths[c]=[[],[],[],[],[],[]]);
 function hang(a,b,sag,cir,ph,f,r){const pts=[];const n=14;for(let i=0;i<=n;i++){const u=i/n;pts.push(a.clone().lerp(b,u).add(V(0,-sag*4*u*(1-u),0)));}
  add('conductores','c_'+cir,new T.TubeGeometry(new T.CatmullRomCurve3(pts),24,r||.0042,5,false),null,f);
  if(ph!=null){const P=paths[cir][ph];if(P.length&&P[P.length-1].distanceTo(pts[0])>1e-4)P.push(pts[0].clone());pts.forEach(p=>P.push(p));}}
 const through=(cir,ph,a,b)=>{const P=paths[cir][ph];if(!P.length||P[P.length-1].distanceTo(a)>1e-4)P.push(a.clone());P.push(b.clone());};

 /* ---------- equipos ---------- */
 const HVZ=[-.28,0,.28];
 function arrester(x,z,base,lay,mk,f){pedestal(x,z,base,f);box(lay,'dark',x,base+.012,z,.03,.016,.03,f);cyl(lay,'dark',x+.016,base*.62,z,.011,.006,f,12,0,PI/2);cyl(lay,'glass',x+.02,base*.62,z,.008,.002,f,12,0,PI/2);
  ins(lay,mk,x,base+.02,z,.14,.009,.019,12,f);add(lay,'alu',new T.TorusGeometry(.024,.0025,6,20),mt(x,base+.155,z,1,1,1,PI/2),f);cyl(lay,'alu',x,base+.165,z,.006,.02,f,8);
  return V(x,base+.175,z);}
 function cvt(x,z,f,trap){pedestal(x,z,.26,f);box('equipos','cab',x,.29,z,.065,.06,.065,f);cyl('equipos','alu',x,.322,z,.022,.006,f,16);
  ins('equipos','porc',x,.325,z,.2,.011,.022,16,f);cyl('equipos','alu',x,.53,z,.016,.02,f,12);tbox(x+.06,.15,z,.035,.06,.05,1,f);
  if(!trap)return V(x,.545,z);
  // trampa de onda montada sobre el transformador de potencial capacitivo
  const y=.545;box('equipos','galv',x,y+.004,z,.07,.006,.016,f);box('equipos','galv',x,y+.004,z,.016,.006,.07,f);
  cyl('equipos','trap',x,y+.06,z,.04,.09,f,20);[y+.012,y+.108].forEach(yy=>add('equipos','alu',new T.TorusGeometry(.05,.004,6,24),mt(x,yy,z,1,1,1,PI/2),f));
  for(let k=0;k<10;k++){const a=k*PI/5;seg(V(x+Math.cos(a)*.05,y+.012,z+Math.sin(a)*.05),V(x+Math.cos(a)*.05,y+.108,z+Math.sin(a)*.05),.0022,'equipos','alu',f,4);}
  cyl('equipos','alu',x,y+.112,z,.03,.006,f,16);add('equipos','alu',new T.TorusGeometry(.056,.005,6,26),mt(x,y+.125,z,1,1,1,PI/2),f);
  return V(x,y+.13,z);}
 function ct(x,z,f){pedestal(x,z,.26,f);box('equipos','cab',x,.285,z,.05,.05,.05,f);tbox(x+.05,.15,z,.03,.055,.045,1,f);ins('equipos','porc',x,.31,z,.2,.011,.021,14,f);
  const y=.535;cyl('equipos','paint',x,y,z,.03,.075,f,18,0,PI/2);add('equipos','paint',new T.SphereGeometry(.03,18,10),mt(x-.0375,y,z,.6,1,1),f);add('equipos','paint',new T.SphereGeometry(.03,18,10),mt(x+.0375,y,z,.6,1,1),f);
  box('equipos','alu',x-.06,y,z,.012,.018,.006,f);box('equipos','alu',x+.06,y,z,.012,.018,.006,f);return[V(x-.066,y,z),V(x+.066,y,z)];}
 function disconnect(id,x,zs,base,s,f,ground){
  const res={terms:[],piv:[],gnd:[]};
  zs.forEach((z,i)=>{pedestal(x-.1*s,z,base,f);pedestal(x+.1*s,z,base,f);
   if(i===0){tbox(x-.1*s+.035,.12,z-.02,.035,.08,.045,1,f);seg(V(x-.1*s+.02,.16,z-.02),V(x-.1*s+.02,base-.01,z-.02),.003,'equipos','galv',f,6);}
   box('equipos','galv',x,base+.012,z,.32*s,.016,.035*s,f);
   const hh=.15*s,y=base+.02+hh;
   [-1,1].forEach(sd=>{const xi=x+sd*.12*s;cyl('equipos','dark',xi,base+.024,z,.016*s,.012,f,12);ins('equipos','porc',xi,base+.03,z,hh-.01,.0085*s,.018*s,Math.round(10*s+1),f);
    box('equipos','alu',xi+sd*.022*s,y+.004,z,.03*s,.012,.016*s,f);
    const g=new T.Group();g.position.set(xi,y+.012,z);const bl=new T.Mesh(ucyl(8),MAT.alu);bl.scale.set(.0045*s,.118*s,.0045*s);bl.rotation.z=PI/2;bl.position.x=-sd*.059*s;g.add(bl);
    const jaw=new T.Mesh(UB,MAT.alu);jaw.scale.set(.012*s,.012*s,.02*s);jaw.position.x=-sd*.116*s;g.add(jaw);
    g.userData={sd,f};bl.castShadow=jaw.castShadow=true;root.add(g);res.piv.push(g);});
   res.terms.push([V(x-.15*s,y+.01,z),V(x+.15*s,y+.01,z)]);
   if(ground){const g=new T.Group();g.position.set(x+.15*s+.02,base+.03,z);const bl=new T.Mesh(ucyl(8),MAT.alu);bl.scale.set(.004,hh+.02,.004);bl.position.y=(hh+.02)/2;g.add(bl);g.rotation.z=-PI/2+.05;root.add(g);res.gnd.push(g);
    box('equipos','dark',x+.15*s+.02,base+.02,z,.025,.02,.025,f);}
  });
  anim.blades[id]=Object.assign(res,{a:0,g:0});return res;}
 function lamps(id,x,y,z,face,f){const mk=c=>{const m=new T.Mesh(new T.SphereGeometry(.0055,10,8),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);root.add(m);m.userData.f=f;return m;};
  const r=mk(0xff3b30),g=mk(0x34c759);r.position[face]+=-.012;g.position[face]+=.012;anim.lamps[id]={r,g,f};}
 function liveTank(id,x,zs,f){// interruptor de tanque vivo en SF6, tres polos sobre un bastidor común
  const zmin=Math.min(...zs),zmax=Math.max(...zs);
  [zmin-.06,zmax+.06].forEach(z=>{footing(x,z,.07,f);cyl('estructuras','galv',x,.13,z,.012,.26,f,10);});
  box('estructuras','galv',x,.262,(zmin+zmax)/2,.06,.022,zmax-zmin+.18,f);
  box('equipos','cab',x+.085,.2,zmin-.06,.08,.13,.09,f);box('equipos','dark',x+.126,.2,zmin-.06,.002,.11,.07,f);
  lamps(id,x+.128,.24,zmin-.06,'z',f);
  const terms=[];
  zs.forEach(z=>{cyl('equipos','dark',x,.28,z,.02,.014,f,14);ins('equipos','porc',x,.285,z,.17,.011,.022,11,f);
   cyl('equipos','alu',x,.465,z,.022,.03,f,16);ins('equipos','poly',x,.48,z,.13,.012,.021,10,f);
   cyl('equipos','alu',x,.625,z,.021,.04,f,16);box('equipos','alu',x-.035,.632,z,.03,.014,.012,f);box('equipos','alu',x+.035,.632,z,.03,.014,.012,f);
   terms.push([V(x-.05,.632,z),V(x+.05,.632,z)]);});
  anim.flashPos[id]=zs.map(z=>V(x,.56,z));return terms;}
 function deadTank(id,x,zs,f,ext){// interruptor de tanque muerto de media tensión con TC de boquilla
  const zc=(zs[0]+zs[2])/2,L=zs[2]-zs[0]+(ext==null?.12:ext);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>{footing(x+a*.06,zc+b*L*.4,.035,f);cyl('estructuras','galv',x+a*.06,.08,zc+b*L*.4,.006,.16,f,8);});
  box('equipos','cab',x,.205,zc,.15,.09,L,f);cyl('equipos','cab',x,.25,zc,.075,L,f,20,PI/2);
  box('equipos','cab',x+.1,.15,zc,.05,.12,.12,f);lamps(id,x+.126,.18,zc,'z',f);
  const terms=[];
  zs.forEach(z=>{[-1,1].forEach(sd=>{const bx=x+sd*.045,rz=-sd*.22;cyl('equipos','dark',bx,.33,z,.017,.04,f,14,0,rz);
    ins('equipos','porc',bx+sd*.008,.345,z,.1,.007,.014,7,f,0,rz);cyl('equipos','alu',bx+sd*.03,.45,z,.006,.02,f,8);});
   terms.push([V(x-.075,.462,z),V(x+.075,.462,z)]);});
  anim.flashPos[id]=zs.map(z=>V(x,.27,z));return terms;}

 /* ---------- terreno, grava, caminos y cerca ---------- */
 add('base','grass',new T.PlaneGeometry(60,60),mt(0,-.004,0,1,1,1,-PI/2));
 const gravelGeo=new T.PlaneGeometry(6.3,4.1);const gravel=new T.Mesh(gravelGeo,MAT.gravel);gravel.rotation.x=-PI/2;gravel.position.y=.001;gravel.receiveShadow=true;root.add(gravel);
 add('obra','road',new T.PlaneGeometry(.5,1.6),mt(0,.003,-1.3,1,1,1,-PI/2));add('obra','road',new T.PlaneGeometry(.5,2.4),mt(0,.0005,-3.2,1,1,1,-PI/2));
 // cerca perimetral de malla ciclón
 const FX=3.15,FZ=2.05;
 const fence=[[V(-FX,0,-FZ),V(-.32,0,-FZ)],[V(.32,0,-FZ),V(FX,0,-FZ)],[V(FX,0,-FZ),V(FX,0,FZ)],[V(FX,0,FZ),V(-FX,0,FZ)],[V(-FX,0,FZ),V(-FX,0,-FZ)]];
 fence.forEach(([a,b])=>{const L=a.distanceTo(b),n=Math.ceil(L/.3);for(let i=0;i<=n;i++){const p=a.clone().lerp(b,i/n);cyl('obra','galv',p.x,.13,p.z,.0045,.26,null,6);}
  const m=a.clone().add(b).multiplyScalar(.5),ang=Math.atan2(b.x-a.x,b.z-a.z)-PI/2;
  add('cerca','link',new T.PlaneGeometry(L,.22),mt(m.x,.115,m.z,1,1,1,0,ang,0));
  [.235,.255,.275].forEach(y=>seg(V(a.x,y,a.z),V(b.x,y,b.z),.0012,'obra','galv',null,4));});
 // portón
 [-.3,.3].forEach(x=>cyl('obra','galv',x,.14,-FZ,.008,.28,null,8));
 // canaletas de cables con tapas de concreto
 const trench=(a,b)=>{const d=b.clone().sub(a),L=d.length(),ang=Math.atan2(d.x,d.z);box('obra','conc',(a.x+b.x)/2,.006,(a.z+b.z)/2,.07,.014,L,null,ang);
  for(let i=0;i<L/.08;i++){const p=a.clone().lerp(b,(i+.5)/(L/.08));box('obra','conc',p.x,.0145,p.z,.066,.003,.072,null,ang);}};
 trench(V(-1.7,0,1.12),V(-1.7,0,-.62));trench(V(-2.75,0,-.62),V(.92,0,-.62));trench(V(1.0,0,-1.55),V(1.0,0,1.55));trench(V(1.0,0,1.55),V(2.0,0,1.55));

 /* ---------- caseta de control ---------- */
 {const x=-1.7,z=nT===2?1.66:1.42,w=.82,d=.42,h=.32;box('obra','conc',x,.012,z,w+.06,.025,d+.06);box('obra','cream',x,.025+h/2,z,w,h,d);
  box('obra','roof',x,.025+h+.012,z,w+.06,.024,d+.08);box('obra','door',x-.2,.13,z-d/2-.002,.1,.21,.006);box('obra','door',x+.15,.13,z-d/2-.002,.12,.21,.006);
  [-.02,.32].forEach(dx=>box('obra','glass',x+dx-.06,.21,z-d/2-.003,.1,.07,.004));box('obra','cab',x+w/2+.025,.12,z,.05,.08,.1);
  cyl('obra','galv',x+.3,.43,z+.12,.004,.2,null,6);}

 /* ---------- mástiles de blindaje ---------- */
 const MASTS=nT===2?[V(-.95,0,-1.85),LEG?V(2.75,0,-1.8):V(2.88,0,-1.97),V(-2.55,0,1.9),V(.05,0,0)]:[V(-.95,0,-1.35),LEG?V(2.75,0,-1.8):V(2.88,0,-1.97),V(-2.4,0,1.75)];
 MASTS.forEach(p=>{footing(p.x,p.z,.1);lattice(V(p.x,0,p.z),V(p.x,1.5,p.z),.09,'estructuras');cyl('estructuras','galv',p.x,1.62,p.z,.005,.24,null,6);});

 /* ---------- línea de entrada y pórtico de AT ---------- */
 const GX=-2.85;
 const hvIn=[];
 LZ.forEach((lz,li)=>{
  [lz-.6,lz+.6].forEach(z=>{footing(GX,z,.12);lattice(V(GX,0,z),V(GX,1.28,z),.1,'estructuras');lattice(V(GX,1.28,z),V(GX,1.5,z),.06,'estructuras');});
  lattice(V(GX,1.24,lz-.65),V(GX,1.24,lz+.65),.08,'estructuras');
  HVZ.forEach((z0,i)=>{const z=lz+z0;// cadena de aisladores de retención
   for(let k=0;k<9;k++)add('equipos','porc',discGeo,mt(GX-.03-k*.0145,1.2,z,1,1,1,0,0,PI/2));
   box('equipos','galv',GX-.01,1.2,z,.02,.01,.01);add('equipos','alu',new T.TorusGeometry(.022,.0022,6,18),mt(GX-.158,1.2,z,1,1,1,0,PI/2,0));const a=V(GX-.165,1.2,z);
   hang(V(-6.5,1.42,lz*1.1+z0*1.15),a,.12,'hv',li*3+i);hvIn.push(V(GX+.01,1.2,z));through('hv',li*3+i,a,hvIn[li*3+i]);});
  // reflectores en lo alto del pórtico
  [lz-.6,lz+.6].forEach(z=>{box('estructuras','dark',GX+.06,1.44,z,.035,.03,.05);add('estructuras','flood',new T.PlaneGeometry(.04,.024),mt(GX+.078,1.435,z,1,1,1,0,PI/2,-.5));});
  // hilos de guarda
  [lz-.6,lz+.6].forEach(z=>seg(V(GX,1.5,z),V(-6.5,1.65,lz*1.1+(z-lz)*1.2),.0016,'conductores','galv',null,4));});
 // barra de AT cuando el número de líneas y de transformadores no coincide
 const HVBUS=nL!==nT||LZ.some((z,i)=>z!==TZ[i]),HBX=[GX+.13,GX+.19,GX+.25],HBY=.92;
 if(HVBUS){const zz=[...LZ,...TZ],z0=Math.min(...zz)-.34,z1=Math.max(...zz)+.34;
  HBX.forEach((x,i)=>{cyl('equipos','alu',x,HBY,(z0+z1)/2,.006,z1-z0,null,10,PI/2,0);
   for(let z=z0+.05;z<=z1-.05+1e-6;z+=(z1-z0-.1)/4){if(i===1){footing(x,z,.08);lattice(V(x,0,z),V(x,HBY-.16,z),.05,'estructuras');box('estructuras','galv',x,HBY-.16,z,.2,.014,.03);}
    ins('equipos','porc',x,HBY-.155,z,.13,.008,.016,9);}});}
 /* ---------- bahía de alta tensión ---------- */
 const BAY=TZ.map((tz,k)=>{const zs=HVZ.map(z=>z+tz),sx=k?String(k+1):'';
  return{tz,zs,arrT:zs.map(z=>arrester(-2.55,z,.26,'equipos','arrHV')),cvtT:zs.map((z,i)=>cvt(-2.27,z,null,i!==1)),dL:disconnect('L'+sx,-1.92,zs,.26,1,null,false),
   brT:liveTank('T'+sx,-1.45,zs),ctT:zs.map(z=>ct(-1.05,z)),dT:disconnect('T'+sx,-.62,zs,.26,1,null,true)};});

 // gabinete de control de cada bahía, junto a la canaleta
 TZ.forEach(tz=>{footing(-1.25,tz-.48,.09);tbox(-1.25,.11,tz-.48,.07,.13,.08,1);box('equipos','cab',-1.25,.11,tz-.48,.071,.02,.081);});
 /* ---------- transformador de potencia ---------- */
 const TW=.38,TD=.62,TB=.05,TH=.34,TT=TB+TH,HVB=[],LVB=[];
 TZ.forEach(tz=>{OZ=tz;
 box('obra','conc',0,.015,0,.82,.03,1.34);
 [[-.42,0,.035,1.34],[.42,0,.035,1.34],[0,-.68,.87,.035],[0,.68,.87,.035]].forEach(([x,z,w,d])=>box('obra','conc',x,.035,z,w,.04,d));
 [-.12,.12].forEach(x=>box('trafo','tank',x,.04,0,.05,.02,TD+.04));
 box('trafo','tank',0,TB+TH/2,0,TW,TH,TD);box('trafo','tank',0,TT+.006,0,TW+.02,.012,TD+.02);
 for(let z=-TD/2+.06;z<TD/2-.03;z+=.11){box('trafo','tank',TW/2+.006,TB+TH/2,z,.012,TH,.018);box('trafo','tank',-TW/2-.006,TB+TH/2,z,.012,TH,.018);}
 box('trafo','tank',0,TB+.03,0,TW+.016,.014,TD+.016);
 [-.12,.12].forEach(x=>[-TD/2+.06,TD/2-.06].forEach(z=>cyl('trafo','dark',x,.048,z,.016,.012,null,12,0,PI/2)));
 // escalera en el costado del tanque
 [-.02,.02].forEach(dz=>seg(V(TW/2+.012,TB+.02,.05+dz),V(TW/2+.012,TT+.06,.05+dz),.0025,'trafo','galv',null,5));
 for(let y=TB+.04;y<TT+.05;y+=.03)seg(V(TW/2+.012,y,.03),V(TW/2+.012,y,.07),.0018,'trafo','galv',null,4);
 // bandeja de cables del gabinete a la canaleta
 box('trafo','galv',TW/2+.03,.06,-.17,.03,.07,.025);
 // radiadores en los dos extremos
 const fanPos=[];
 [-1,1].forEach(sd=>{const z0=sd*(TD/2),zo=sd*(TD/2+.2);
  for(let x=-.15;x<=.151;x+=.02)box('trafo','tank',x,TB+.18,(z0+zo)/2+sd*.01,.004,.29,.17);
  [TB+.04,TB+.3].forEach(y=>{cyl('trafo','tank',0,y,(z0+zo)/2+sd*.01,.012,.32,null,10,0,PI/2);cyl('trafo','tank',.0,y,z0+sd*.025,.012,.05,null,10,PI/2,0);});
  [-.08,.08].forEach(x=>fanPos.push({x,y:TB+.18,z:zo+sd*.03,sd}));});
 fanPos.forEach(p=>{add('trafo','tank',new T.TorusGeometry(.05,.006,8,28),mt(p.x,p.y,p.z,1,1,1,0,0,0));box('trafo','tank',p.x,p.y,p.z-p.sd*.015,.012,.012,.03);
  const g=new T.Group();g.position.set(p.x,p.y,p.z+tz);for(let k=0;k<5;k++){const b=new T.Mesh(UB,MAT.tank);b.scale.set(.016,.045,.003);b.position.y=.024;const h=new T.Group();h.rotation.z=k*PI*2/5;b.rotation.y=.4;h.add(b);g.add(h);}
  const hub=new T.Mesh(ucyl(10),MAT.dark);hub.scale.set(.008,.01,.008);hub.rotation.x=PI/2;g.add(hub);root.add(g);anim.fans.push(g);});
 // tanque conservador, Buchholz y alivio de presión
 cyl('trafo','tank',0,.56,.36,.05,.32,null,20,0,PI/2);[-.11,.11].forEach(x=>seg(V(x,TT,.29),V(x,.53,.36),.006,'trafo','tank',null,6));
 seg(V(.03,TT,.22),V(.03,.53,.35),.006,'trafo','tank',null,6);box('trafo','dark',.03,.47,.27,.025,.02,.02);
 cyl('trafo','dark',.11,TT+.02,-.2,.014,.03,null,10);
 // gabinete de control y compartimiento del OLTC
 box('trafo','tank',TW/2+.03,.2,-.17,.05,.17,.14);box('trafo','dark',TW/2+.056,.2,-.17,.002,.15,.12);
 box('trafo','tank',-TW/2-.04,.22,-.19,.07,.22,.14);cyl('trafo','dark',-TW/2-.04,.35,-.19,.025,.04,null,12);
 box('trafo','alu',TW/2+.002,.26,.15,.004,.05,.07);
 // núcleo y devanados (se ven con el corte)
 const legZ=[-.18,0,.18];
 legZ.forEach(z=>{box('trafo','core',0,.22,z,.08,.26,.08);cyl('trafo','wlv',0,.22,z,.052,.21,null,28);cyl('trafo','whv',0,.22,z,.078,.21,null,32);});
 box('trafo','core',0,.08,0,.08,.045,.48);box('trafo','core',0,.36,0,.08,.045,.48);
 // boquillas
 const hvB=[],lvB=[];HVB.push(hvB);LVB.push(lvB);
 [-.18,0,.18].forEach((z,i)=>{const x=-.1;cyl('trafo','tank',x,TT+.025,z,.03,.04,null,16);ins('equipos','porc',x,TT+.045,z,.25,.013,.026,13);cyl('equipos','alu',x,TT+.305,z,.014,.025,null,12);hvB.push(V(x,TT+.32,z+tz));
  const x2=.1,z2=[-.12,0,.12][i];cyl('trafo','tank',x2,TT+.02,z2,.022,.03,null,14);ins('equipos','porc',x2,TT+.035,z2,.12,.01,.019,7);cyl('equipos','alu',x2,TT+.16,z2,.01,.02,null,10);lvB.push(V(x2,TT+.172,z2+tz));});
 ins('equipos','porc',.13,TT+.03,.24,.08,.008,.015,5);
 // pararrayos de MT junto al transformador
 [-.12,0,.12].forEach(z=>{ins('equipos','poly',.2,TT+.015,z,.07,.007,.013,6);});
 OZ=0;});
 const hvB=HVB[0];

 /* ---------- media tensión: interruptor principal, seccionador y barra ---------- */
 const MVZ=[-.1,0,.1];
 const MAIN=TZ.map((tz,k)=>{const zs=MVZ.map(z=>z+tz),sx=k?String(k+1):'';return{zs,brB:deadTank('B'+sx,.53,zs),dB:disconnect('B'+sx,.8,zs,.22,.55,null,false)};});
 const BX=[1.15,1.25,1.35],BY=.42;
 // estructura de la barra
 [-1,-.5,0,.5,1].map(u=>u*(ZM+.05)).forEach(z=>{[1.08,1.42].forEach(x=>cpole(x,z,.27,.026));box('estructuras','galv',1.25,.305,z,.4,.018,.03);
  BX.forEach(x=>ins('equipos','porc',x,.314,z,.1,.007,.014,7));});
 if(SPLIT){// barra partida: dos secciones y un interruptor de enlace en el centro
  const sl=ZM-.09,sc=(ZM+.29)/2;BX.forEach(x=>{cyl('equipos','alu',x,BY,-sc,.0075,sl,null,12,PI/2,0);cyl('equipos','alu',x,BY,sc,.0075,sl,null,12,PI/2,0);});
  box('equipos','cab',1.25,.2,0,.34,.11,.11);box('equipos','cab',1.25,.262,0,.3,.014,.13);lamps('E',1.43,.22,0,'z');
  BX.forEach(x=>{ins('equipos','porc',x,.262,-.07,.11,.008,.015,7);ins('equipos','porc',x,.262,.07,.11,.008,.015,7);
   seg(V(x,.372,-.07),V(x,BY,-.19),.0035,'conductores','alu',null,5);seg(V(x,.372,.07),V(x,BY,.19),.0035,'conductores','alu',null,5);});}
 else BX.forEach(x=>cyl('equipos','alu',x,BY,0,.0075,2*(ZM+.1),null,12,PI/2,0));
 if(CAP){// banco de capacitores en estrella con su estructura, junto a la barra
  const cx=LEG?1.98:.45,cz=LEG?1.78:1.62;
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>{footing(cx+a*.16,cz+b*.1,.04);cyl('estructuras','galv',cx+a*.16,.12,cz+b*.1,.008,.24,null,8);});
  [.12,.24].forEach(y=>box('estructuras','galv',cx,y,cz,.36,.014,.24));
  for(let r=0;r<3;r++)for(let c=0;c<4;c++)[.13,.25].forEach(y=>{const x=cx-.12+c*.08,z=cz-.07+r*.07;box('equipos','cab',x,y+.045,z,.05,.07,.03);ins('equipos','porc',x,y+.08,z,.035,.004,.008,3);});
  BX.forEach((x,i)=>LEG?seg(V(x,BY,1.58),V(cx-.18+i*.04,.36,cz-.1),.0035,'conductores','alu',null,5):hang(V(x,BY,ZM-.02-i*.04),V(cx+.18,.36,cz-.08+i*.08),.03,'mv',null));
  ins('equipos','porc',cx+.2,.012,cz+.14,.14,.008,.016,8);}

 // pórtico de salidas
 const OX=2.52,FSL=SLOTS.filter(q=>q.j!=null);
 COLS.forEach(z=>{cpole(OX,z,.72,.036);box('estructuras','galv',OX,.755,z,.06,.012,.06);});
 lattice(V(OX,.75,-(ZM+.02)),V(OX,.75,ZM+.02),.05,'estructuras');
 // poste de la red de distribución afuera
 FSL.forEach(q=>{cyl('base','conc',3.75,.47,q.z,.012,.94,null,10);box('base','wood',3.75,.86,q.z,.02,.02,Math.min(.32,q.p*.9));});

 /* ---------- conexiones de AT (por fase) ---------- */
 BAY.forEach((b,k)=>{const M_=MAIN[k],hb=HVB[k],lb=LVB[k],li=LZ.indexOf(b.tz);
 HVZ.forEach((z,i)=>{const ph=k*3+i;
  if(!HVBUS)hang(hvIn[li*3+i],b.arrT[i],.08,'hv',ph);
  else{const tp=V(HBX[i],HBY,b.zs[i]);if(k===0)LZ.forEach((lz,l)=>hang(hvIn[l*3+i],V(HBX[i],HBY,lz+HVZ[i]),.06,'hv',l===0?ph:null));
   through('hv',ph,V(HBX[i],HBY,LZ[0]+HVZ[i]),tp);hang(tp,b.arrT[i],.04,'hv',ph);}
  hang(b.arrT[i],b.cvtT[i],.03,'hv',ph);hang(b.cvtT[i],b.dL.terms[i][0],.03,'hv',ph);through('hv',ph,b.dL.terms[i][0],b.dL.terms[i][1]);
  hang(b.dL.terms[i][1],b.brT[i][0],.04,'hv',ph);through('hv',ph,b.brT[i][0],b.brT[i][1]);hang(b.brT[i][1],b.ctT[i][0],.04,'hv',ph);through('hv',ph,b.ctT[i][0],b.ctT[i][1]);
  hang(b.ctT[i][1],b.dT.terms[i][0],.03,'hv',ph);through('hv',ph,b.dT.terms[i][0],b.dT.terms[i][1]);hang(b.dT.terms[i][1],hb[i],.05,'hv',ph);
  // MT
  hang(lb[i],M_.brB[i][0],.03,'mv',ph);through('mv',ph,M_.brB[i][0],M_.brB[i][1]);hang(M_.brB[i][1],M_.dB.terms[i][0],.02,'mv',ph);through('mv',ph,M_.dB.terms[i][0],M_.dB.terms[i][1]);
  hang(M_.dB.terms[i][1],V(BX[i],BY,M_.zs[i]),.03,'mv',ph);});});

 /* ---------- alimentadores ---------- */
 const feeders=[];
 FSL.forEach(q=>{const zf=q.z,j=q.j,PS=Math.min(.08,q.p*.27),zs=[zf-PS,zf,zf+PS],cir='f'+j;
  const d=disconnect('f'+j,1.62,zs,.2,.55,j,false);
  const b=deadTank('f'+j,2.0,zs,j,Math.min(.12,q.p-2*PS-.035));
  const outs=zs.map((z,i)=>{ins('equipos','porc',OX,.778,z,.07,.007,.014,5,j);return V(OX,.85,z);});
  zs.forEach((z,i)=>{const bp=V(BX[i],BY,z);through(cir,i,V(BX[i],BY,MVZ[i]+(SPLIT?(z<0?TZ[0]:TZ[TZ.length-1]):TZ.length>1?TZ[z<0?0:1]:0)),bp);
   hang(bp,d.terms[i][0],.02,cir,i,j);through(cir,i,d.terms[i][0],d.terms[i][1]);hang(d.terms[i][1],b[i][0],.02,cir,i,j);through(cir,i,b[i][0],b[i][1]);
   hang(b[i][1],outs[i],.04,cir,i,j);
   // pararrayos de salida en el pórtico
   ins('equipos','poly',OX+.05,.72,z,.06,.006,.012,5,j);
   hang(outs[i],V(3.75,.9,z),.06,cir,i,j);hang(V(3.75,.9,z),V(7.5,.9,z),.12,cir,i,j);});
  feeders[j]={z:zf,zs,p:q.p};});

 /* ---------- barras de transferencia con by-pass ---------- */
 const TBX=[OX+.07,OX+.13,OX+.19],TY=1.0;
 if(TRF){
  RANGES.forEach(([a,b])=>{const ps=[];for(let z=a;z<=b+1e-6;z+=(b-a)/Math.max(1,Math.round((b-a)/.45)))ps.push(z);
   ps.forEach(z=>{cpole(OX+.13,z,TY-.09,.026);box('estructuras','galv',OX+.13,TY-.05,z,.2,.014,.03);
    TBX.forEach(x=>ins('equipos','porc',x,TY-.043,z,.07,.005,.01,5));});
   TBX.forEach(x=>cyl('equipos','alu',x,TY+.03,(a+b)/2,.006,b-a,null,10,PI/2,0));});
  // by-pass de cada salida: cuchilla abierta entre la barra de transferencia y la línea de salida
  feeders.forEach((fd,j)=>{if(!fd)return;fd.zs.forEach((z,i)=>{const x=TBX[i];ins('equipos','porc',x,TY+.025,z,.06,.004,.009,4,j,PI);
   seg(V(x,TY-.04,z),V(x+.05,TY-.1,z),.003,'equipos','alu',j);box('equipos','alu',x,.885,z,.012,.01,.012,j);});});
  // interruptor que une cada barra principal con su barra de transferencia
  SLOTS.filter(q=>q.t!=null).forEach(q=>{const PS=Math.min(.08,q.p*.27),zs=[q.z-PS,q.z,q.z+PS],id='tt'+q.t;
   const d=disconnect(id,1.62,zs,.2,.55,null,false),b=deadTank(id,2.0,zs,null,Math.min(.12,q.p-2*PS-.035));
   zs.forEach((z,i)=>{hang(V(BX[i],BY,z),d.terms[i][0],.02,'mv',null);hang(d.terms[i][1],b[i][0],.02,'mv',null);hang(b[i][1],V(TBX[i],TY+.03,z),.04,'mv',null);});});}

 /* ---------- generador conectado a la barra ---------- */
 if(GEN){const UX=.33,GZ=nT===2?((GEN.bus||1)===2?.45:-.45):-.72,zs=[GZ-.08,GZ,GZ+.08];
  box('obra','conc',UX,.012,GZ,.52,.025,.27);box('equipos','gen',UX,.13,GZ,.44,.2,.2);box('equipos','dark',UX,.236,GZ,.452,.012,.212);
  box('equipos','dark',UX-.222,.13,GZ,.004,.16,.16);[-.12,0,.12].forEach(dx=>box('equipos','door',UX+dx,.12,GZ-.101,.09,.15,.003));
  cyl('equipos','dark',UX+.02,.262,GZ+.05,.022,.17,null,12,0,PI/2);cyl('equipos','galv',UX+.12,.31,GZ+.05,.014,.1,null,10);
  box('equipos','cab',UX+.235,.17,GZ,.03,.09,.12);
  const gb=deadTank('G',.8,zs);
  zs.forEach((z,i)=>{const a=V(UX+.25,.2,z);through('g',i,a,a);hang(a,gb[i][0],.02,'g',i);through('g',i,gb[i][0],gb[i][1]);hang(gb[i][1],V(BX[i],BY,z),.03,'g',i);});}

 /* ---------- transformadores de servicio propio ---------- */
 AUX.forEach((ax,k)=>{const bus=ax.bus||(k+1),sg=bus===2?1:-1,x=.74,z=sg*(LEG?1.62:1.78);
  [-.1,.1].forEach(dz=>{footing(x,z+dz,.04);cyl('estructuras','galv',x,.2,z+dz,.007,.4,null,8);});
  box('estructuras','galv',x,.165,z,.09,.012,.25);
  [-.07,0,.07].forEach(dz=>{cyl('equipos','paint',x,.21,z+dz,.026,.075,null,14);cyl('equipos','dark',x,.25,z+dz,.028,.006,null,14);ins('equipos','porc',x-.01,.253,z+dz,.035,.004,.008,3);});
  box('estructuras','galv',x,.36,z,.02,.012,.3);
  [-.1,0,.1].forEach((dz,i)=>{ins('equipos','porc',x,.366,z+dz,.05,.005,.01,4);cyl('equipos','dark',x+.02,.395,z+dz,.006,.06,null,8,0,.4);
   hang(V(BX[i],BY,sg*(ZM+.04-i*.03)),V(x+.03,.43,z+dz),.03,'mv',null);});});

 /* ---------- equipo fuera de servicio: recuadro punteado como en el diagrama ---------- */
 const frame=(z,p,f)=>{const x0=1.45,x1=2.62,z0=z-p*.47,z1=z+p*.47,d=.05;
  for(let x=x0;x<x1;x+=d*1.7){box('equipos','oos',x+d/2,.02,z0,d,.006,.008,f);box('equipos','oos',x+d/2,.02,z1,d,.006,.008,f);}
  for(let zz=z0;zz<z1;zz+=d*1.7){box('equipos','oos',x0,.02,zz+d/2,.008,.006,d,f);box('equipos','oos',x1,.02,zz+d/2,.008,.006,d,f);}
  box('equipos','oos',x0+.02,.09,z,.004,.05,Math.min(.1,p*.4),f);cyl('estructuras','galv',x0+.02,.04,z,.004,.08,f,6);};
 feeders.forEach((fd,j)=>{if(fd&&OOS.has(j))frame(fd.z,fd.p,j);});
 SLOTS.filter(q=>q.t!=null&&OOST[q.t]).forEach(q=>frame(q.z,q.p,null));

 /* ---------- malla de puesta a tierra ---------- */
 const gridMeshes=[];
 {const gx=6.0,gz=3.9,sp=.3,y=-.012;
  for(let x=-gx/2;x<=gx/2+1e-6;x+=sp)seg(V(x,y,-gz/2),V(x,y,gz/2),.0035,'malla','cu',null,5);
  for(let z=-gz/2;z<=gz/2+1e-6;z+=sp)seg(V(-gx/2,y,z),V(gx/2,y,z),.0035,'malla','cu',null,5);
  for(let x=-gx/2;x<=gx/2+1e-6;x+=sp*2)[-gz/2,gz/2].forEach(z=>seg(V(x,y,z),V(x,y-.25,z),.004,'malla','cu',null,5));
  [-gz/2,gz/2].forEach(()=>{});
  // bajantes de los equipos a la malla
  [[-2.55],[-2.27],[-1.92],[-1.45],[-1.05],[-.62]].forEach(([x])=>TZ.forEach(tz=>HVZ.forEach(z=>seg(V(x+.02,.25,z+tz),V(x+.02,y,z+tz),.0025,'malla','cu',null,4))));
  TZ.forEach(tz=>seg(V(.17,.1,tz),V(.17,y,tz),.004,'malla','cu',null,4));}

 /* ---------- alumbrado del patio y letreros de peligro ---------- */
 // postes de 10 m con luminaria en las esquinas y junto al portón
 [[-FX+.14,-FZ+.14,1],[FX-.14,-FZ+.14,-1],[FX-.14,FZ-.14,-1],[-FX+.14,FZ-.14,1],[.55,-FZ+.12,-1]].forEach(([x,z,sd])=>{
  box('obra','conc',x,.02,z,.05,.04,.05);cyl('obra','galv',x,.5,z,.0065,1,null,8);
  seg(V(x,.98,z),V(x+sd*.09,1.0,z),.003,'obra','galv',null,6);
  box('obra','dark',x+sd*.11,.995,z,.06,.014,.03);box('obra','glass',x+sd*.11,.987,z,.05,.003,.024);});
 // letrero de peligro (canvas): triángulo amarillo y texto
 {const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d');
  g.fillStyle='#f4f1e8';g.fillRect(0,0,256,192);g.strokeStyle='#111';g.lineWidth=6;g.strokeRect(3,3,250,186);
  g.fillStyle='#f6c400';g.beginPath();g.moveTo(128,16);g.lineTo(186,104);g.lineTo(70,104);g.closePath();g.fill();g.lineWidth=5;g.stroke();
  g.fillStyle='#111';g.beginPath();g.moveTo(134,38);g.lineTo(118,72);g.lineTo(130,72);g.lineTo(120,96);g.lineTo(142,62);g.lineTo(130,62);g.lineTo(140,38);g.closePath();g.fill();
  g.font='bold 30px Arial,sans-serif';g.textAlign='center';g.fillText('PELIGRO',128,140);g.font='bold 22px Arial,sans-serif';g.fillText('ALTA TENSIÓN',128,172);
  const tx=new T.CanvasTexture(c);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;MAT.sign=new T.MeshStandardMaterial({map:tx,roughness:.6,metalness:0});
  const sg=new T.PlaneGeometry(.06,.045);
  // en la cerca, mirando hacia afuera, y en el portón
  for(let x=-FX+.6;x<FX-.3;x+=1.2)if(Math.abs(x)>.5)add('obra','sign',sg,mt(x,.14,-FZ-.006,1,1,1,0,PI,0));
  [-.3,.3].forEach(x=>add('obra','sign',sg,mt(x,.17,-FZ-.012,1,1,1,0,PI,0)));
  for(let z=-FZ+.6;z<FZ-.3;z+=1.2){add('obra','sign',sg,mt(FX+.006,.14,z,1,1,1,0,PI/2,0));add('obra','sign',sg,mt(-FX-.006,.14,z,1,1,1,0,-PI/2,0));}
  for(let x=-FX+.6;x<FX-.3;x+=1.2)add('obra','sign',sg,mt(x,.14,FZ+.006,1,1,1,0,0,0));
  // en el tanque de cada transformador
  TZ.forEach(tz=>add('obra','sign',sg,mt(-TW/2-.014,TB+.2,tz,1,1,1,0,-PI/2,0)));}

 /* ---------- construir mallas unidas ---------- */
 const byLay={};
 parts.forEach(e=>{const m=new T.Mesh(merge(e.g),MAT[e.mk]);m.userData={lay:e.lay,f:e.f,mk:e.mk};
  m.castShadow=!['base','malla','cerca'].includes(e.lay)&&e.mk!=='road';m.receiveShadow=true;if(e.mk==='link'){m.castShadow=false;}
  root.add(m);(byLay[e.lay]=byLay[e.lay]||[]).push(m);});
 const allBlades=Object.values(anim.blades).flatMap(b=>[...b.piv,...b.gnd]);
 allBlades.forEach(g=>g.userData.lay='equipos');
 anim.fans.forEach(g=>g.userData.lay='trafo');

 /* ---------- partículas del flujo de potencia ---------- */
 const PATHS=[];
 CIR.forEach(c=>paths[c].forEach((p,ph)=>{if(p.length<2)return;const cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+p[i].distanceTo(p[i-1]));PATHS.push({c,ph,p,cum,L:cum[cum.length-1],f:c[0]==='f'?+c.slice(1):-1});}));
 const NPP=18,NP=PATHS.length*NPP;
 const dotMat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const dots=new T.InstancedMesh(new T.SphereGeometry(.0065,8,6),dotMat,NP);dots.frustumCulled=false;root.add(dots);
 const dotSt=[];PATHS.forEach((pa,k)=>{for(let i=0;i<NPP;i++)dotSt.push({k,s:pa.L*i/NPP+R()*.02});});
 const mx=new T.Matrix4(),tv=new T.Vector3(),cc=new T.Color(),zero=new T.Matrix4().makeScale(0,0,0);
 function at(pa,s,out){let i=1;while(i<pa.cum.length-1&&pa.cum[i]<s)i++;const a=pa.cum[i-1],b=pa.cum[i];return out.copy(pa.p[i-1]).lerp(pa.p[i],b>a?(s-a)/(b-a):0);}

 /* ---------- efectos: arco, rayo, humo, destellos ---------- */
 const sprite=(c,s)=>{const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));m.scale.set(s,s,s);m.visible=false;root.add(m);return m;};
 const arcGlow=sprite(0xbfd8ff,.5),arcCore=sprite(0xffffff,.16),flash=sprite(0xd6e6ff,.25);
 const pl=new T.PointLight(0xa9c8ff,0,3.5,2);root.add(pl);
 const arcGeo=new T.BufferGeometry();arcGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*60),3));
 const arcLine=new T.LineSegments(arcGeo,new T.LineBasicMaterial({color:0xeaf2ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));arcLine.frustumCulled=false;arcLine.visible=false;root.add(arcLine);
 const boltGeo=new T.BufferGeometry();boltGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(3*80),3));
 const bolt=new T.LineSegments(boltGeo,new T.LineBasicMaterial({color:0xf2f6ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));bolt.frustumCulled=false;bolt.visible=false;root.add(bolt);
 const boltGlow=sprite(0xd8e4ff,1.4);
 const smoke=[];for(let i=0;i<14;i++){const m=new T.Sprite(new T.SpriteMaterial({map:glowTex,color:0x55585c,transparent:true,depthWrite:false,opacity:0}));m.visible=false;root.add(m);smoke.push({m,o:V((R()-.5)*.2,0,(R()-.5)*.3),d:R()*2});}
 function jag(geo,a,b,n,amp,off){const p=geo.attributes.position.array;let k=off||0;let prev=a.clone();
  for(let i=1;i<=n;i++){const q=a.clone().lerp(b,i/n);if(i<n)q.add(V((R()-.5)*amp,(R()-.5)*amp*.6,(R()-.5)*amp));p.set([prev.x,prev.y,prev.z,q.x,q.y,q.z],k*6);k++;prev=q;}return k;}

 /* ---------- etiquetas ---------- */
 // con un patio grande, copiado de un unifilar, se quitan las etiquetas genéricas para que no se encimen;
 // esos equipos se siguen explicando al tocarlos en el unifilar del panel
 const BUSY=!!(GEN||TRF||AUX.length||(SPLIT&&(TP.nF||NF)>6)),SKIP=new Set(['pararrayos','tp','tc','blindaje','malla','seccionador','servicio']);
 const L=(t,p,c,fo,z,eq)=>{if(BUSY&&SKIP.has(eq))return;labels.push([t,p,c,fo,z]);eqOf.push(eq);};
 L('Línea AT',[-3.2,1.55,LZ[0]],'o',[-2.9,1.0,LZ[0]],.22,'linea');
 L('Pararrayos',[-2.55,.62,-.45+T0],'d',[-2.5,.35,-.15+T0],.1,'pararrayos');
 L('TP',[-2.27,.75,.45+T0],'d',[-2.27,.42,.2+T0],.1,'tp');
 L('Seccionador',[-1.92,.66,-.5+T0],'d',[-1.92,.42,-.2+T0],.11,'seccionador');
 L('Interruptor AT',[-1.45,.86,.45+T0],'o',[-1.45,.45,.1+T0],.12,'interruptor');
 L('TC',[-1.05,.75,-.48+T0],'d',[-1.05,.45,-.2+T0],.1,'tc');
 L(TN[0]?TN[0]+(BUSY?'':' · transformador'):nT===2?'Transformador 1':'Transformador',[0,.9,-.6+T0],'o',[0,.35,0+T0],.18,'transformador');
 L(BN[0]?'Barra '+BN[0]:'Barra MT',[1.25,.62,-ZM-.2],'d',[1.25,.4,-ZM+.4],.14,'barra');
 if(SPLIT&&BN[1])L('Barra '+BN[1],[1.25,.62,ZM+.2],'d',[1.25,.4,ZM-.4],.14,'barra');
 // solo la primera y la última salida de cada barra, para que las etiquetas no se encimen
 const ENDS=new Set([0,N1-1,N1,(TP.nF||NF)-1]);
 if(NAMES.length)FSL.forEach(q=>{if(q.j<(TP.nF||NF)&&ENDS.has(q.j)&&!OOS.has(q.j))L(nm(q.j),[3.75,1.08,q.z],'',[3.75,.92,q.z],.08,'alimentador');});
 else{const q0=FSL[0];L('Alimentador 1',[2.0,.62,q0.z-.3],'o',[2.0,.4,q0.z],.12,'alimentador');}
 if(TRF)L('Barra de transferencia',[OX+.13,1.22,-ZM+.25],'o',[OX+.13,TY+.03,-ZM+.25],.12,'transferencia');
 if(GEN)L((BUSY?(GEN.name||'Generador')+' · ':(GEN.name?GEN.name+' · ':'')+'Generador ')+String(GEN.mw).replace('.',',')+' MW',[.33,.55,nT===2?((GEN.bus||1)===2?.45:-.45):-.72],'o',[.33,.24,nT===2?((GEN.bus||1)===2?.45:-.45):-.72],.12,'generador');
 AUX.forEach((ax,k)=>{const sg=(ax.bus||(k+1))===2?1:-1,z=sg*(LEG?1.62:1.78);L('Servicio propio',[.74,.62,z],'',[.74,.42,z],.1,'servicio');});
 feeders.forEach((fd,j)=>{if(fd&&OOS.has(j)&&j<(TP.nF||NF))L(nm(j)+' · fuera',[1.5,.3,fd.z],'',[1.47,.12,fd.z],.08,'fuera');});
 L('Malla de tierra',[.6,.12,-1.9],'',[.6,.05,-1.4],.25,'malla');
 L('Caseta de control',[-1.7,.6,nT===2?1.66:1.42],'',[-1.7,.2,nT===2?1.66:1.42],.18,'caseta');
 L('Blindaje',[-.95,1.72,nT===2?-1.85:-1.35],'',[-.95,1.0,nT===2?-1.85:-1.35],.28,'blindaje');
 if(nT===2)L(TN[1]?TN[1]+(BUSY?'':' · transformador'):'Transformador 2',[0,.9,TZ[1]+.6],'o',[0,.35,TZ[1]],.18,'transformador');
 if(SPLIT)L('Enlace de barras',[1.25,.55,.35],'o',[1.25,.25,0],.12,'enlace');
 if(CAP)L('Banco de capacitores',[1.98,.62,1.78],'',[1.98,.25,1.78],.14,'capacitor');
 SUB.labelEq=eqOf;

 /* ---------- capas, detalle y visibilidad ---------- */
 const lay={equipos:1,estructuras:1,conductores:1,flujo:1,malla:0,obra:1,etiquetas:1,trafo:1,base:1,cerca:1};
 let nVis=-1,det='medio';
 function vis(){const n=nVis;root.children.forEach(o=>{const u=o.userData;if(!u||!u.lay)return;
  let v=!!lay[u.lay];if(u.lay==='trafo')v=lay.equipos;if(u.lay==='cerca')v=lay.obra&&det!=='bajo';if(u.lay==='base')v=true;if(u.f!=null&&u.f>=0&&u.f>=n)v=false;
  if(u.mk==='galvd'&&det==='bajo')v=false;o.visible=v;});
  Object.values(anim.lamps).forEach(l=>{const v=lay.equipos&&!(l.f!=null&&l.f>=n);l.r.visible=l.g.visible=v;});
  Object.values(anim.blades).forEach(b=>[...b.piv,...b.gnd].forEach(g=>{g.visible=lay.equipos&&!(g.userData.f!=null&&g.userData.f>=n);}));
  dots.visible=!!lay.flujo;}
 function setLayer(id,on){lay[id]=on?1:0;
  if(id==='malla'){MAT.gravel.transparent=on;MAT.gravel.opacity=on?.28:1;MAT.gravel.depthWrite=!on;MAT.gravel.needsUpdate=true;}
  if(id==='etiquetas'){const el=document.getElementById('labels');if(el)el.style.display=on?'':'none';}
  vis();}
 let npp=NPP;
 function setDetail(l){det=l;npp=l==='alto'?18:l==='medio'?11:6;
  if(key&&ren){const s=l==='alto'?2048:l==='medio'?1536:1024;if(key.shadow.mapSize.x!==s){key.shadow.mapSize.set(s,s);if(key.shadow.map){key.shadow.map.dispose();key.shadow.map=null;}}}
  vis();}

 // al tocar una etiqueta se muestra qué hace ese equipo
 const lab=document.getElementById('labels');
 if(lab)lab.addEventListener('click',e=>{const b=e.target.closest('.lab');if(b&&SUB.select)SUB.select(eqOf[+b.dataset.i],false);});

 // escala real, recorrido a pie, medición y cotas
 const WK=SUB.walkInit?SUB.walkInit(T,root,U,{FX,FZ,T0,LZ,TZ,GX,HVZ,MVZ,TW,TD,TT}):null;

 /* ---------- animación ---------- */
 const glowCol=new T.Color(),hot=col(0xffb347),red=col(0xff3b30);
 let tPrev=0;
 return{
  view:{w:6.4,h:2.6,cy:.3,rxMax:1.1},
  start:{t:[-.4,.3,0],z:.62,rx:.5,ry:.55},startPortrait:{t:[-.2,.2,0],z:.5,rx:.8},
  layers:[{id:'equipos',name:'Equipos'},{id:'estructuras',name:'Estructuras'},{id:'conductores',name:'Conductores'},{id:'flujo',name:'Flujo de potencia'},{id:'malla',name:'Malla de tierra',on:false},{id:'obra',name:'Obra civil y cerca'},{id:'etiquetas',name:'Etiquetas'}],
  setLayer,setDetail,
  drive:WK&&WK.drive,post:WK&&WK.post,busy:WK&&WK.busy,
  cut:{label:'Corte del transformador: núcleo y devanados',center:[0,.22,T0],depth:.5},
  labels,
  update(M,P,dt,sdt){
   const S=M.st,C=M.C;if(!S||!C)return;const t=M.t;
   if(C.n!==nVis){nVis=C.n;vis();}
   // seccionadores: giran 90° al abrir
   const step=Math.min(1,dt*1.6);
   for(const id in anim.blades){const b=anim.blades[id],tg=(id==='L'?S.dsc.L:id==='T'?S.dsc.T:id==='B'?S.dsc.B:id[0]==='f'?!OOS.has(+id.slice(1)):id[0]==='t'?!OOST[+id.slice(2)]:1)?0:1;
    b.a+=clamp(tg-b.a,-step,step);b.piv.forEach(g=>g.rotation.y=b.a*PI/2*.98);
    if(b.gnd.length){const gt=id==='T'&&S.dsc.TT?1:0;b.g+=clamp(gt-b.g,-step,step);b.gnd.forEach(g=>g.rotation.z=-PI/2+.05+b.g*(PI/2-.05));}}
   // lámparas: rojo = cerrado, verde = abierto
   for(const id in anim.lamps){const l=anim.lamps[id],c=id==='T'?S.brk.T:id==='B'?S.brk.B:id[0]==='f'?S.brk.f[+id.slice(1)]:id[0]==='t'?0:1;
    l.r.material.color.setRGB(c?1:.18,c?.22:.05,c?.18:.05);l.g.material.color.setRGB(c?.04:.2,c?.15:1,c?.06:.36);}
   // ventiladores
   anim.fans.forEach((g,i)=>{g.userData.w=(g.userData.w||0)+((M.fans?28:0)-(g.userData.w||0))*Math.min(1,dt*.8);g.rotation.z+=g.userData.w*dt*(i%2?1:-1);});
   // conductores que brillan con la corriente
   const ld={hv:M.ih/Math.max(.01,C.IbH),mv:M.imv/Math.max(.01,C.IbM)};
   for(let j=0;j<NF;j++)ld['f'+j]=M.ifs[j]/Math.max(.01,C.IbM/C.n);ld.g=C.g?M.ig/Math.max(.01,C.g*C.IbM):0;
   const flick=.6+.4*Math.sin(performance.now()*.03);
   CIR.forEach(c=>{const m=MAT['c_'+c],x=ld[c]||0;if(x>3){m.emissive.copy(red);m.emissiveIntensity=.9*flick;}else{m.emissive.copy(hot);m.emissiveIntensity=Math.min(.5,x*.22);}});
   arrMat.emissiveIntensity=P.pr&&M.vh>1.25?Math.min(2.2,(M.vh-1)*1.6):0;
   // partículas
   let k=0;
   PATHS.forEach((pa,pk)=>{const x=ld[pa.c]||0,on=x>.02&&(pa.f<0||pa.f<C.n),sp=sdt*(.12+.55*Math.min(x,1)+(x>3?2.4:0));
    for(let i=0;i<NPP;i++){const d=dotSt[pk*NPP+i];if(!on||i>=npp){dots.setMatrixAt(pk*NPP+i,zero);continue;}
     d.s=(d.s+sp)%pa.L;at(pa,d.s,tv);const s=x>3?1.5:.75+.4*Math.min(x,1);mx.makeScale(s,s,s).setPosition(tv);dots.setMatrixAt(pk*NPP+i,mx);
     glowCol.setRGB(1.4,x>3?.25:.62,x>3?.15:.12);dots.setColorAt(pk*NPP+i,glowCol);}});
   dots.instanceMatrix.needsUpdate=true;if(dots.instanceColor)dots.instanceColor.needsUpdate=true;
   // arco eléctrico
   const A=M.arc;arcLine.visible=arcGlow.visible=arcCore.visible=false;pl.intensity=0;
   if(A){const fz=(feeders[FJ]||feeders.find(Boolean)).zs,fl=.75+.25*Math.random();let p0,n=0;
    if(A.type===1){p0=V(4.6,.86,fz[1]);n=jag(arcGeo,V(4.6,.85,fz[0]),V(4.6,.85,fz[1]),7,.03);n=jag(arcGeo,V(4.6,.85,fz[1]),V(4.6,.85,fz[2]),7,.03,n);}
    else if(A.type===2){p0=V(4.6,.6,fz[0]);n=jag(arcGeo,V(4.6,.85,fz[0]),V(4.65,.02,fz[0]-.05),14,.06);}
    else if(A.type===3){p0=V(0,.25,T0);n=jag(arcGeo,V(-.02,.2,T0-.18),V(.03,.3,T0+.18),9,.05);}
    else{p0=V(-.1,.55,T0);n=jag(arcGeo,hvB[1],V(-.1,TT+.02,T0),9,.04);}
    arcGeo.setDrawRange(0,n*2);arcGeo.attributes.position.needsUpdate=true;arcLine.visible=true;
    arcGlow.position.copy(p0);arcCore.position.copy(p0);arcGlow.visible=arcCore.visible=true;arcGlow.scale.setScalar(.45*fl);arcCore.scale.setScalar(.12*fl);
    pl.position.copy(p0);pl.intensity=3*fl;}
   // destello al abrir un interruptor
   flash.visible=false;
   for(const id in S.lastOpen){const dtc=t-S.lastOpen[id];if(dtc>=0&&dtc<.09){const fp=anim.flashPos[id==='f0'?'f0':id];if(fp){flash.position.copy(fp[1]);flash.visible=true;flash.scale.setScalar(.18*(1-dtc/.09)+.05);}}}
   // rayo
   const tb=t-S.boltT;bolt.visible=boltGlow.visible=false;
   if(tb>=0&&tb<.18){if(!bolt.userData.t||bolt.userData.t!==S.boltT){bolt.userData.t=S.boltT;const n=jag(boltGeo,V(-4.6,4.5,-.4),V(-4.3,1.36,-.3),24,.35);boltGeo.setDrawRange(0,n*2);boltGeo.attributes.position.needsUpdate=true;}
    const on=tb<.05||(tb>.08&&tb<.12);bolt.visible=on;boltGlow.visible=on;boltGlow.position.set(-4.3,1.36,-.3);pl.position.set(-4.3,1.6,-.3);pl.intensity=Math.max(pl.intensity,on?6:0);}
   if(hemi)hemi.intensity=.75+(tb>=0&&tb<.05?1.2:0);
   // humo después de una falla interna
   const ts=t-S.smokeT;smoke.forEach((s,i)=>{const u=(ts-s.d*.5);if(ts<0||ts>9||u<0){s.m.visible=false;return;}const v=(u%4)/4;s.m.visible=true;
    s.m.position.set(s.o.x,.45+v*.9,s.o.z+T0);s.m.scale.setScalar(.12+v*.45);s.m.material.opacity=.55*(1-v)*Math.min(1,(9-ts)/2);});
   tPrev=t;
  }
 };
};
})();
