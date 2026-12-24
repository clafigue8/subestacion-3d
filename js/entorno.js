/*
  Entorno de la subestación: cielo con nubes, pasto, grava, asfalto, terreno con lomas,
  árboles y matas de zacate. Todas las texturas se generan por código al abrir la página.
  Copyright (c) 2026 Claudia Isabel Figueroa. Todos los derechos reservados.
  Escala: 1 unidad = 10 m.
*/
(function(){
const SUB=window.SUB=window.SUB||{};
const PI=Math.PI;

/* ---------- ruido ---------- */
// aleatorio con semilla
function rnd(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
// ruido de valor periódico (para texturas que se repiten sin costura)
function pnoise(P,seed){const r=rnd(seed),g=new Float32Array(P*P);for(let i=0;i<g.length;i++)g[i]=r();
 return(x,y)=>{const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
  const i0=((x0%P)+P)%P,j0=((y0%P)+P)%P,i1=(i0+1)%P,j1=(j0+1)%P;
  const a=g[j0*P+i0],b=g[j0*P+i1],c=g[j1*P+i0],d=g[j1*P+i1];return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;};}
// fbm periódico: N = tamaño de la textura, P = celdas de la primera octava
function pfbm(N,P,oct,seed){const L=[];for(let k=0;k<oct;k++)L.push(pnoise(P<<k,seed+k*101));
 return(x,y)=>{let s=0,a=.5,t=0;for(let k=0;k<oct;k++){const f=(P<<k)/N;s+=a*L[k](x*f,y*f);t+=a;a*=.5;}return s/t;};}
// ruido de valor sin periodo (para las nubes y el terreno)
function hash(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,982451653);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}
function vnoise(x,y,s){const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
 const a=hash(x0,y0,s),b=hash(x0+1,y0,s),c=hash(x0,y0+1,s),d=hash(x0+1,y0+1,s);return a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy;}
function fbm(x,y,oct,s){let v=0,a=.5,t=0;for(let k=0;k<oct;k++){v+=a*vnoise(x,y,s+k);t+=a;x=x*2.03+17.1;y=y*2.03-9.7;a*=.5;}return v/t;}
const sstep=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};

/* ---------- utilidades de textura ---------- */
function canvas(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;return c;}
function texFrom(T,c,rep,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);
 t.anisotropy=4;if(srgb!==false)t.encoding=T.sRGBEncoding;t.needsUpdate=true;return t;}
// mapa de normales a partir de una altura que se repite
function normalFrom(T,h,N,k,rep){const c=canvas(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const l=h[y*N+(x+N-1)%N],r=h[y*N+(x+1)%N],u=h[((y+N-1)%N)*N+x],w=h[((y+1)%N)*N+x];
  let nx=(l-r)*k,ny=(u-w)*k,nz=1;const m=Math.hypot(nx,ny,nz);const i=(y*N+x)*4;d[i]=(nx/m*.5+.5)*255;d[i+1]=(ny/m*.5+.5)*255;d[i+2]=(nz/m*.5+.5)*255;d[i+3]=255;}
 g.putImageData(im,0,0);return texFrom(T,c,rep,false);}

/* ---------- pasto: base con manchas secas y briznas dibujadas ---------- */
function grassTextures(T){
 const N=512,c=canvas(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,lo=pfbm(N,4,4,11),dry=pfbm(N,3,3,29),r=rnd(7);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const n=lo(x,y),s=sstep(.52,.72,dry(x,y)),i=(y*N+x)*4;
  let R=54+34*n,G=70+36*n,B=34+16*n;R+=(126-R)*s*.65;G+=(114-G)*s*.6;B+=(70-B)*s*.55;
  const k=.85+.3*r();d[i]=R*k;d[i+1]=G*k;d[i+2]=B*k;d[i+3]=255;}
 // briznas: trazos cortos de varios verdes, pintados directo en los píxeles y repetidos en los bordes
 const hsl=(h,S,L)=>{S/=100;L/=100;const k=n=>(n+h/30)%12,a=S*Math.min(L,1-L),f=n=>L-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return[f(0)*255,f(8)*255,f(4)*255];};
 const put=(x,y,c,al)=>{const xi=((Math.round(x)%N)+N)%N,yi=((Math.round(y)%N)+N)%N,i=(yi*N+xi)*4;d[i]+=(c[0]-d[i])*al;d[i+1]+=(c[1]-d[i+1])*al;d[i+2]+=(c[2]-d[i+2])*al;};
 for(let k=0;k<16000;k++){const x=r()*N,y=r()*N,a=r()*2*PI,L=3+r()*8,s=sstep(.52,.72,dry(x,y));
  const cc=hsl(78+r()*26-s*34,24+r()*22-s*10,14+r()*22+s*12),dx=Math.cos(a),dy=Math.sin(a),bend=(r()-.5)*.25,w=r()<.4?2:1;
  for(let t=0;t<=L;t+=.7){const u=t/L,ox=x+dx*t-dy*bend*t*u,oy=y+dy*t+dx*bend*t*u,al=.9-.35*u;put(ox,oy,cc,al);if(w===2)put(ox+dy*.8,oy-dx*.8,cc,al*.6);}}
 // tierra que asoma entre el pasto
 for(let k=0;k<900;k++){const x=r()*N,y=r()*N,cc=[88+r()*30,70+r()*20,48+r()*14],al=.35+r()*.4;put(x,y,cc,al);if(r()<.5)put(x+1,y,cc,al*.7);}
 g.putImageData(im,0,0);
 const px=d,h=new Float32Array(N*N);for(let i=0;i<N*N;i++)h[i]=(px[i*4]*.3+px[i*4+1]*.6+px[i*4+2]*.1)/255;
 return{map:texFrom(T,c),nrm:normalFrom(T,h,N,3.2)};}

/* ---------- grava: piedras redondeadas de 2 a 5 cm ---------- */
function gravelTextures(T){
 const N=512,C=8,M=N/C,r=rnd(41),pts=[],cl=[];
 for(let j=0;j<M;j++)for(let i=0;i<M;i++){pts.push([(i+.15+.7*r())*C,(j+.15+.7*r())*C]);
  const t=r(),b=96+t*92,w=r()<.25?12:0;cl.push([b+w+8*r(),b+w-2+6*r(),b-10+w+8*r()]);}
 const c=canvas(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,h=new Float32Array(N*N),fine=pfbm(N,64,2,5);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let f1=1e9,f2=1e9,id=0;const ci=Math.floor(x/C),cj=Math.floor(y/C);
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=(ci+di+M)%M,jj=(cj+dj+M)%M,p=pts[jj*M+ii];
   const px=p[0]+(ci+di-ii)*C,py=p[1]+(cj+dj-jj)*C;
   const q=Math.hypot(x-px,y-py);if(q<f1){f2=f1;f1=q;id=jj*M+ii;}else if(q<f2)f2=q;}
  const e=sstep(0,2.2,f2-f1),dome=Math.sqrt(Math.max(0,1-Math.pow(f1/(C*.8),2))),hh=e*(.45+.55*dome)+.06*fine(x,y),i=(y*N+x)*4,k=.42+.62*hh,o=cl[id];
  h[y*N+x]=hh;d[i]=o[0]*k;d[i+1]=o[1]*k;d[i+2]=o[2]*k;d[i+3]=255;}
 g.putImageData(im,0,0);return{map:texFrom(T,c),nrm:normalFrom(T,h,N,9)};}

/* ---------- asfalto del camino ---------- */
function asphaltTextures(T){
 const N=256,c=canvas(N,N),g=c.getContext('2d'),im=g.createImageData(N,N),d=im.data,r=rnd(83),lo=pfbm(N,4,3,61),h=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const n=lo(x,y),s=r(),sp=s>.93?36*(s-.93)/.07:0,b=58+22*n+sp-(s<.05?14:0),i=(y*N+x)*4;
  d[i]=b;d[i+1]=b;d[i+2]=b+2;d[i+3]=255;h[y*N+x]=s;}
 g.putImageData(im,0,0);return{map:texFrom(T,c),nrm:normalFrom(T,h,N,1.4)};}

/* ---------- hojas de los árboles ---------- */
function leafTexture(T){
 const N=256,c=canvas(N,N),g=c.getContext('2d'),r=rnd(97);g.fillStyle='#1f3315';g.fillRect(0,0,N,N);
 for(let k=0;k<2600;k++){const x=r()*N,y=r()*N,s=2+r()*6,l=10+r()*28;g.fillStyle=`hsl(${78+r()*34},${22+r()*26}%,${l}%)`;
  for(const ox of[0,-N,N])for(const oy of[0,-N,N]){g.beginPath();g.ellipse(x+ox,y+oy,s,s*.55,r()*PI,0,2*PI);g.fill();}}
 return texFrom(T,c,[2,2]);}

/* ---------- matas de zacate (con transparencia) ---------- */
function tuftTexture(T){
 const W=128,H=128,c=canvas(W,H),g=c.getContext('2d'),r=rnd(13);g.lineCap='round';
 for(let k=0;k<220;k++){const x=14+r()*100,top=6+r()*80,bend=(r()-.5)*46;g.strokeStyle=`hsl(${62+r()*40},${22+r()*24}%,${16+r()*26}%)`;g.lineWidth=.8+r()*1.3;
  g.beginPath();g.moveTo(x,H);g.quadraticCurveTo(x+bend*.3,(H+top)/2,x+bend,top);g.stroke();}
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}

/* ---------- cielo con nubes (equirectangular) ---------- */
// sun: dirección hacia el sol, en coordenadas de la escena
function skyCanvas(sun){
 const W=1024,H=512,c=canvas(W,H),g=c.getContext('2d'),im=g.createImageData(W,H),d=im.data;
 const sl=Math.hypot(sun[0],sun[1],sun[2]),S=[sun[0]/sl,sun[1]/sl,sun[2]/sl];
 const hz=[176,198,220],zn=[58,108,178],grd=[150,160,158];
 for(let y=0;y<H;y++){const th=(y+.5)/H*PI,cy=Math.cos(th),sy=Math.sin(th);
  for(let x=0;x<W;x++){const ph=(x+.5)/W*2*PI,dx=-Math.cos(ph)*sy,dz=Math.sin(ph)*sy,dy=cy,i=(y*W+x)*4;
   let R,G,B;
   if(dy<-.02){const t=sstep(-.02,-.3,dy);R=hz[0]+(grd[0]-hz[0])*t;G=hz[1]+(grd[1]-hz[1])*t;B=hz[2]+(grd[2]-hz[2])*t;}
   else{const e=Math.max(0,dy),t=Math.pow(1-e,3.2);R=zn[0]+(hz[0]-zn[0])*t;G=zn[1]+(hz[1]-zn[1])*t;B=zn[2]+(hz[2]-zn[2])*t;
    const cs=dx*S[0]+dy*S[1]+dz*S[2],glow=Math.pow(Math.max(0,cs),24)*70+Math.pow(Math.max(0,cs),4)*22;R+=glow;G+=glow*.92;B+=glow*.72;
    // nubes: ruido proyectado sobre un plano alto, para que se vean en perspectiva
    if(dy>0){const k=1/(dy+.09),px=dx*k*1.6,pz=dz*k*1.6;
     const n=fbm(px*.55+3,pz*.55-7,5,3),dn=sstep(.5,.74,n)*sstep(0,.12,dy);
     if(dn>0){const top=fbm(px*.55+3+S[0]*.08,pz*.55-7+S[2]*.08,4,3),lit=Math.max(0,Math.min(1,.62+(n-top)*6)),sh=.68+.32*lit;
      const cr=242*sh+glow*.4,cg=244*sh+glow*.35,cb=250*sh+glow*.2;R+=(cr-R)*dn;G+=(cg-G)*dn;B+=(cb-B)*dn;}}
    // disco del sol
    if(cs>.9993){R=255;G=252;B=240;}}
   d[i]=Math.min(255,R);d[i+1]=Math.min(255,G);d[i+2]=Math.min(255,B);d[i+3]=255;}}
 g.putImageData(im,0,0);return c;}

/* ---------- todo junto ---------- */
// cache: las texturas se generan una sola vez aunque se reconstruya la subestación
SUB.entornoTex=function(T,sun){
 if(SUB._ent)return SUB._ent;
 const gs=grassTextures(T),gv=gravelTextures(T),as=asphaltTextures(T),sk=skyCanvas(sun);
 const skyTex=new T.CanvasTexture(sk);skyTex.encoding=T.sRGBEncoding;
 SUB._ent={grass:gs,gravel:gv,asphalt:as,leaf:leafTexture(T),tuft:tuftTexture(T),sky:skyTex,skyCanvas:sk};return SUB._ent;};

// cúpula del cielo: sigue a la cámara, no le afecta la niebla y no se dibuja en el plano de planta
SUB.cielo=function(T,sc,tex,root){
 SUB._cieloRoot=root;let m=sc.getObjectByName('cielo');if(m)return m;
 m=new T.Mesh(new T.SphereGeometry(48,48,24),new T.MeshBasicMaterial({map:tex,side:T.BackSide,fog:false,depthWrite:false,toneMapped:false}));
 m.name='cielo';m.renderOrder=-10;m.frustumCulled=false;m.matrixAutoUpdate=false;
 m.onBeforeRender=(r,s,cam)=>{if(cam.isOrthographicCamera){m.matrixWorld.makeScale(0,0,0);return;}// gira junto con el patio para que el horizonte del cielo coincida con el del terreno
  const R=SUB._cieloRoot;if(R)m.matrixWorld.extractRotation(R.matrixWorld);else m.matrixWorld.identity();m.matrixWorld.setPosition(cam.position.x,cam.position.y,cam.position.z);};
 sc.add(m);return m;};

// terreno con lomas suaves afuera del predio, árboles y matas de zacate
// G: {FX,FZ} medio ancho y medio largo de la cerca; mat: material del pasto; det: nivel de detalle
SUB.terreno=function(T,root,G,E,mat){
 const {FX,FZ}=G,S=110,NS=176,geo=new T.PlaneGeometry(S,S,NS,NS);geo.rotateX(-PI/2);
 const P=geo.attributes.position,uv=geo.attributes.uv,cols=new Float32Array(P.count*3);
 // distancia al predio (rectángulo de la cerca), al camino de acceso y a los corredores de las líneas
 const dRect=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-FX),Math.max(0,Math.abs(z)-FZ));
 const flat=(x,z)=>{const road=z<0?(1-sstep(.6,3.5,Math.abs(x)))*sstep(-10,-5,z):0;return Math.max(road,1-sstep(.4,6,dRect(x,z)));};
 const H=(x,z)=>{const dr=dRect(x,z),near=.18*(fbm(x*.18,z*.18,3,71)-.45),far=sstep(12,38,dr)*4.2*Math.pow(fbm(x*.045+5,z*.045,4,72),1.6);return (near+far)*(1-flat(x,z))-.004;};
 for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,H(x,z));
  uv.setXY(i,x/.5,z/.5);// una repetición del pasto cada 5 m
  const m=fbm(x*.09+40,z*.09,3,73),m2=fbm(x*.6+11,z*.6-4,2,75),dry=sstep(.46,.7,fbm(x*.07,z*.07+9,3,74)*.7+m2*.3),dk=.52+.3*m+.22*m2;
  cols[i*3]=dk*(1+.3*dry);cols[i*3+1]=dk*(1-.04*dry);cols[i*3+2]=dk*(1-.28*dry);}
 geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.computeVertexNormals();
 const ground=new T.Mesh(geo,mat);ground.receiveShadow=true;ground.userData={lay:'base',mk:'grass'};root.add(ground);
 const out={ground,H};
 // árboles: copas con hojas y troncos, en grupos afuera del predio
 const r=rnd(5),spots=[];
 for(let k=0;k<600&&spots.length<95;k++){const a=r()*2*PI,rad=7.5+Math.pow(r(),.8)*26,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
  if(Math.abs(z)<3.4&&Math.abs(x)<16)continue;// deja libres los corredores de las líneas
  if(Math.abs(x)<2&&z<0)continue;// y el camino
  if(spots.some(s=>Math.hypot(s[0]-x,s[1]-z)<.9))continue;spots.push([x,z]);}
 // copa de varios lóbulos irregulares, unidos en una sola geometría
 const lobes=[[0,0,0,1],[.55,-.15,.2,.72],[-.5,-.1,-.25,.75],[.1,.35,-.45,.62],[-.15,.3,.5,.6]],P3=[],N3=[],U2=[];
 lobes.forEach(([ox,oy,oz,rr],li)=>{const g=new T.IcosahedronGeometry(1,2),gp=g.attributes.position,gu=g.attributes.uv;
  for(let i=0;i<gp.count;i++){const v=new T.Vector3().fromBufferAttribute(gp,i),k=1+.3*(vnoise(v.x*2.6+li*3,v.y*2.6+v.z*1.9,9)-.5)*2+.14*(vnoise(v.x*7+li,v.z*7+v.y*3,10)-.5);
   v.multiplyScalar(k*rr);v.y*=.82;P3.push(v.x+ox,v.y+oy,v.z+oz);U2.push(gu.getX(i)*2+li*.37,gu.getY(i)*2);}});
 const crown=new T.BufferGeometry();crown.setAttribute('position',new T.Float32BufferAttribute(P3,3));crown.setAttribute('uv',new T.Float32BufferAttribute(U2,2));crown.computeVertexNormals();
 const trunk=new T.CylinderGeometry(.05,.08,1,7);trunk.translate(0,.5,0);
 const cm=new T.MeshStandardMaterial({color:0xffffff,map:E.leaf,roughness:.95}),tm=new T.MeshStandardMaterial({color:0x2e2218,roughness:1});
 const IC=new T.InstancedMesh(crown,cm,spots.length),IT=new T.InstancedMesh(trunk,tm,spots.length),mx=new T.Matrix4(),q=new T.Quaternion(),sc=new T.Vector3(),c=new T.Color();
 spots.forEach(([x,z],i)=>{const h=.55+r()*.75,w=.3+r()*.28,y=H(x,z);
  mx.compose(new T.Vector3(x,y-.02,z),q.setFromAxisAngle(new T.Vector3(0,1,0),r()*6),sc.set(1,h*.55,1));IT.setMatrixAt(i,mx);
  mx.compose(new T.Vector3(x,y+h*.6,z),q.setFromAxisAngle(new T.Vector3(0,1,0),r()*6),sc.set(w,w*(.8+r()*.3),w*(.85+r()*.3)));IC.setMatrixAt(i,mx);
  c.setHSL(.22+r()*.08,.22+r()*.18,.3+r()*.16);IC.setColorAt(i,c);});
 [IC,IT].forEach(o=>{o.userData={lay:'entorno',mk:'arbol'};o.castShadow=false;o.receiveShadow=false;root.add(o);});
 // matas de zacate junto a la cerca, por fuera
 const tuft=new T.PlaneGeometry(1,1);tuft.translate(0,.5,0);const t2=tuft.clone();t2.rotateY(PI/2);
 const tg=new T.BufferGeometry(),pa=[],ua=[],na=[];[tuft,t2].forEach(gm=>{pa.push(...gm.attributes.position.array);ua.push(...gm.attributes.uv.array);na.push(...gm.attributes.normal.array);});
 const ix=[];for(let k=0;k<2;k++)ix.push(...[0,2,1,2,3,1].map(v=>v+k*4));
 tg.setAttribute('position',new T.Float32BufferAttribute(pa,3));tg.setAttribute('uv',new T.Float32BufferAttribute(ua,2));tg.setAttribute('normal',new T.Float32BufferAttribute(na,3));tg.setIndex(ix);
 tg.attributes.normal.array.fill(0);for(let i=1;i<tg.attributes.normal.array.length;i+=3)tg.attributes.normal.array[i]=1;// luz como si vinieran del suelo
 const tmat=new T.MeshStandardMaterial({map:E.tuft,alphaTest:.45,side:T.DoubleSide,roughness:1});
 const NT=700,IU=new T.InstancedMesh(tg,tmat,NT);let n=0;
 for(let k=0;k<4000&&n<NT;k++){const x=(r()*2-1)*(FX+5),z=(r()*2-1)*(FZ+5),dr=dRect(x,z);if(dr<.06||dr>4.5||(Math.abs(x)<.45&&z<0))continue;
  if(r()>Math.exp(-dr*.7))continue;const s=.018+r()*.03;
  mx.compose(new T.Vector3(x,H(x,z),z),q.setFromAxisAngle(new T.Vector3(0,1,0),r()*6),sc.set(s*1.2,s,s*1.2));IU.setMatrixAt(n++,mx);
  c.setHSL(.17+r()*.07,.22,.38+r()*.14);IU.setColorAt(n-1,c);}
 IU.count=n;IU.userData={lay:'entorno',mk:'zacate'};IU.castShadow=false;root.add(IU);
 out.trees=[IC,IT];out.tufts=IU;return out;};
})();
