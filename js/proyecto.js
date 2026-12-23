/* Pestaña Proyecto: ubicación y ruta en un mapa, perfil y flecha de un vano, cronograma de obra.
   © 2026 Claudia Isabel Figueroa. Todos los derechos reservados. */
(function(){'use strict';
const $=id=>document.getElementById(id),KEY='sim3d:subestacion:proy';
const num=v=>{if(v==null)return null;const t=String(v).trim().replace(/\s/g,'').replace(',','.');if(t===''||!/^-?\d*\.?\d+$/.test(t))return null;return +t;};
const fx=(v,d=2)=>v==null||!isFinite(v)?'—':(+v).toLocaleString('es-ES',{maximumFractionDigits:d,minimumFractionDigits:0,useGrouping:false});
const STAGES=['Estudios e ingeniería','Permisos y adquisición del terreno','Compra y fabricación de equipos','Obra civil y malla de tierra','Montaje electromecánico','Control, protección y comunicaciones','Pruebas y puesta en servicio'];
const st={lat:'',lon:'',route:[],fl:{},start:'',ga:STAGES.map((n,i)=>({n,w:'',dep:i?String(i-1):''}))};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&typeof s==='object'){Object.assign(st,s);if(!Array.isArray(st.route))st.route=[];if(!Array.isArray(st.ga))st.ga=[];}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch(e){}};
function dl(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}
const esc2=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const escX=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------- mapa ---------- */
let L=null,map=null,mk=null,line=null,drawing=false,loading=null;
const LEAF='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
function loadLeaf(){if(window.L)return Promise.resolve(window.L);if(loading)return loading;
 loading=new Promise((res,rej)=>{const c=document.createElement('link');c.rel='stylesheet';c.href=LEAF+'leaflet.css';document.head.appendChild(c);
  const s=document.createElement('script');s.src=LEAF+'leaflet.js';s.onload=()=>res(window.L);s.onerror=()=>{loading=null;rej(new Error('no'));};document.head.appendChild(s);});return loading;}
function hav(a,b){const R=6371008.8,r=Math.PI/180,dl=(b[0]-a[0])*r,dn=(b[1]-a[1])*r;const h=Math.sin(dl/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function routeLen(){let m=0;for(let i=1;i<st.route.length;i++)m+=hav(st.route[i-1],st.route[i]);return m;}
function lenTxt(){const n=st.route.length,m=routeLen();$('prRouteLen').textContent=n<2?(drawing?'Toca el mapa para poner el primer punto de la línea.':''):`Ruta de ${n} puntos: ${fx(m/1000,3)} km (${fx(m,0)} m) medidos sobre el elipsoide, sin contar el desnivel.`;}
function pos(){const a=num(st.lat),b=num(st.lon);return a!=null&&b!=null&&Math.abs(a)<=90&&Math.abs(b)<=180?[a,b]:null;}
function drawMap(){if(!map)return;const p=pos();
 if(p){if(!mk)mk=L.circleMarker(p,{radius:9,color:'#1a1205',weight:2,fillColor:'#ffb547',fillOpacity:1}).addTo(map).bindTooltip('Subestación');else mk.setLatLng(p);}else if(mk){map.removeLayer(mk);mk=null;}
 if(line)line.setLatLngs(st.route);else line=L.polyline(st.route,{color:'#ffb547',weight:4,dashArray:'8 6'}).addTo(map);
 lenTxt();}
async function openMap(){const msg=$('prMapMsg');msg.textContent='Cargando el mapa…';
 try{L=await loadLeaf();}catch(e){msg.textContent='No se pudo cargar el mapa aquí. Las coordenadas, la ruta guardada y las descargas siguen funcionando.';return;}
 msg.textContent='';$('prMap').hidden=false;$('prMapBar').hidden=false;$('prMapOpen').hidden=true;
 if(!map){const p=pos()||[14.0818,-87.2068];map=L.map('prMap',{zoomControl:true,attributionControl:true}).setView(p,pos()?16:12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© colaboradores de OpenStreetMap'}).addTo(map);
  map.on('click',e=>{const ll=[+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)];
   if(drawing){st.route.push(ll);}else{st.lat=String(ll[0]);st.lon=String(ll[1]);$('prLat').value=st.lat;$('prLon').value=st.lon;}save();drawMap();});}
 setTimeout(()=>{map.invalidateSize();drawMap();},60);}
function geojson(){const F=[],p=pos();if(p)F.push({type:'Feature',properties:{nombre:'Subestación'},geometry:{type:'Point',coordinates:[p[1],p[0]]}});
 if(st.route.length>1)F.push({type:'Feature',properties:{nombre:'Ruta de línea',largo_m:Math.round(routeLen())},geometry:{type:'LineString',coordinates:st.route.map(q=>[q[1],q[0]])}});
 return {type:'FeatureCollection',features:F};}
function kml(){const p=pos();let b='';
 if(p)b+=`<Placemark><name>Subestación</name><Point><coordinates>${p[1]},${p[0]},0</coordinates></Point></Placemark>`;
 if(st.route.length>1)b+=`<Placemark><name>Ruta de línea (${Math.round(routeLen())} m)</name><Style><LineStyle><color>ff47b5ff</color><width>4</width></LineStyle></Style><LineString><tessellate>1</tessellate><coordinates>${st.route.map(q=>q[1]+','+q[0]+',0').join(' ')}</coordinates></LineString></Placemark>`;
 return `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Subestación</name><description>© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.</description>${b}</Document></kml>`;}
function needData(){if(!pos()&&st.route.length<2){$('prMapMsg').textContent='Primero pon las coordenadas o traza una ruta.';return true;}return false;}

/* ---------- perfil y flecha ---------- */
const FL=[['L','flL'],['w','flW'],['T','flT2'],['rot','flRot'],['za','flZa'],['zb','flZb'],['ha','flHa'],['hb','flHb'],['min','flMin']];
function flCalc(){const v={};FL.forEach(([k,id])=>v[k]=num($(id).value));const out=$('flOut');
 if(!(v.L>0&&v.w>0&&v.T>0)){out.innerHTML='<p class="pnote">Llena al menos el vano, el peso del conductor y la tensión para calcular la flecha.</p>';return;}
 const g=9.80665,wn=v.w*g,Tn=v.T*1000,f=wn*v.L*v.L/(8*Tn),len=v.L+8*f*f/(3*v.L),cat=Tn/wn*(Math.cosh(wn*v.L/(2*Tn))-1);
 const za=v.za||0,zb=v.zb||0,ha=v.ha,hb=v.hb,geo=ha!=null&&hb!=null;
 let min=null,minX=null,minC=null;const N=80,P=[],G=[];
 if(geo){const ya=za+ha,yb=zb+hb;
  for(let i=0;i<=N;i++){const x=v.L*i/N,y=ya+(yb-ya)*x/v.L-4*f*x*(v.L-x)/(v.L*v.L),gz=za+(zb-za)*x/v.L,c=y-gz;P.push([x,y]);G.push([x,gz]);if(min==null||c<min){min=c;minX=x;}}}
 const rat=v.rot>0?v.rot/v.T:null;
 const cell=(t,val,cls)=>`<div${cls?` class="${cls}"`:''}>${t}<b>${val}</b></div>`;
 let h='<div class="pfig">'+cell('Flecha (parábola)',fx(f,2)+' m')+cell('Flecha (catenaria)',fx(cat,2)+' m')+cell('Largo del conductor',fx(len,2)+' m')+cell('Parámetro T/w',fx(Tn/wn,0)+' m');
 if(rat!=null)h+=cell('Factor de seguridad',fx(rat,2),rat>=2.5?'ok':'bad');
 if(geo)h+=cell('Distancia mínima al suelo',fx(min,2)+' m',v.min!=null?(min>=v.min?'ok':'bad'):'');
 h+='</div>';
 if(geo){const ys=P.map(p=>p[1]).concat(G.map(p=>p[1]),[za,zb,za+ha,zb+hb]),y0=Math.min(...ys)-2,y1=Math.max(...ys)+2,W=600,H=230,px=x=>16+x/v.L*(W-32),py=y=>H-22-(y-y0)/(y1-y0)*(H-44);
  const pl=a=>a.map(q=>px(q[0]).toFixed(1)+','+py(q[1]).toFixed(1)).join(' ');
  const gx=px(minX),gy1=py(P[Math.round(minX/v.L*N)][1]),gy2=py(G[Math.round(minX/v.L*N)][1]);
  h+=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Perfil del vano"><polygon points="${px(0)},${H-8} ${pl(G)} ${px(v.L)},${H-8}" fill="#3a2a1c" opacity=".8"/>
<line x1="${px(0)}" y1="${py(za)}" x2="${px(0)}" y2="${py(za+ha)}" stroke="#c3aeb6" stroke-width="4"/><line x1="${px(v.L)}" y1="${py(zb)}" x2="${px(v.L)}" y2="${py(zb+hb)}" stroke="#c3aeb6" stroke-width="4"/>
${v.min!=null?`<polyline points="${pl(G.map(q=>[q[0],q[1]+v.min]))}" fill="none" stroke="#ff7a6b" stroke-width="1.5" stroke-dasharray="6 5"/>`:''}
<polyline points="${pl(P)}" fill="none" stroke="#ffb547" stroke-width="2.5"/>
<line x1="${gx}" y1="${gy1}" x2="${gx}" y2="${gy2}" stroke="#7fd88f" stroke-width="1.5"/><text x="${gx+6}" y="${(gy1+gy2)/2}" fill="#7fd88f" font-size="13">${fx(min,2)} m</text>
<text x="${px(0)+6}" y="16" fill="#c3aeb6" font-size="12">A</text><text x="${px(v.L)-14}" y="16" fill="#c3aeb6" font-size="12">B</text>
<text x="${W/2}" y="${H-6}" fill="#c3aeb6" font-size="12" text-anchor="middle">Vano ${fx(v.L,1)} m</text></svg>`;
  if(v.min!=null)h+=`<p class="pnote">${min>=v.min?'El conductor cumple la distancia mínima que pusiste en todo el vano.':`El conductor queda ${fx(v.min-min,2)} m por debajo de la distancia mínima a ${fx(minX,1)} m de A. Sube los amarres, acorta el vano o aumenta la tensión.`}</p>`;}
 else h+='<p class="pnote">Agrega las cotas y alturas de amarre para dibujar el perfil y revisar la distancia al suelo.</p>';
 h+='<p class="pnote">Cálculo a una sola temperatura y sin viento ni hielo. Para el diseño final, revisa las hipótesis de carga de la norma que aplique.</p>';
 out.innerHTML=h;}

/* ---------- cronograma ---------- */
function gaSched(){const s=st.start?new Date(st.start+'T00:00:00'):null,R=[];
 st.ga.forEach((g,i)=>{const w=num(g.w),d=g.dep===''||g.dep==null?null:+g.dep;let a=0;if(d!=null&&d<i&&R[d]&&R[d].end!=null)a=R[d].end;else if(d!=null&&d<i)a=null;R.push({n:g.n,w,a,end:w!=null&&a!=null?a+w:null});});
 return {s,R};}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x;}
const fd=d=>d?d.toLocaleDateString('es-HN',{day:'2-digit',month:'short',year:'numeric'}):'';
function gaRows(){$('gaRows').innerHTML='<div class="gahead"><span>Etapa</span><span>Semanas</span><span>Después de</span><span></span></div>'+st.ga.map((g,i)=>`<div class="garow" data-i="${i}">
<input data-k="n" value="${escX(g.n)}" aria-label="Etapa ${i+1}"><input data-k="w" inputmode="decimal" value="${escX(g.w)}" placeholder="sem." aria-label="Semanas de ${escX(g.n)}">
<select data-k="dep" aria-label="Etapa anterior a ${escX(g.n)}"><option value="">Inicio</option>${st.ga.slice(0,i).map((h,j)=>`<option value="${j}"${String(g.dep)===String(j)?' selected':''}>${j+1}. ${escX(h.n.slice(0,22))}</option>`).join('')}</select>
<button class="x" data-x type="button" aria-label="Quitar ${escX(g.n)}">×</button></div>`).join('');}
function gaDraw(){const {s,R}=gaSched(),out=$('gaOut'),ok=R.filter(r=>r.end!=null);
 if(!ok.length){out.innerHTML='<p class="pnote">Escribe la duración de las etapas para ver el cronograma.</p>';return;}
 const tot=Math.max(...ok.map(r=>r.end)),W=600,rh=26,H=R.length*rh+34,x0=150,sc=(W-x0-12)/tot;
 let svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cronograma">`;
 const step=tot>60?8:tot>24?4:tot>10?2:1;for(let k=0;k<=tot;k+=step)svg+=`<line x1="${x0+k*sc}" y1="4" x2="${x0+k*sc}" y2="${H-22}" stroke="#3b2a31"/><text x="${x0+k*sc}" y="${H-8}" fill="#c3aeb6" font-size="11" text-anchor="middle">${k}</text>`;
 R.forEach((r,i)=>{const y=6+i*rh;svg+=`<text x="4" y="${y+16}" fill="#f7eef1" font-size="12">${escX((i+1)+'. '+r.n.slice(0,20))}</text>`;
  if(r.end!=null)svg+=`<rect x="${x0+r.a*sc}" y="${y+3}" width="${Math.max(2,r.w*sc)}" height="${rh-8}" rx="4" fill="#ffb547"/>`;});
 svg+=`<text x="${x0-10}" y="${H-8}" fill="#c3aeb6" font-size="11" text-anchor="end">semanas</text></svg>`;
 out.innerHTML=svg+`<p class="pnote">Duración total: ${fx(tot,1)} semanas${s?`, del ${fd(s)} al ${fd(addDays(s,Math.round(tot*7)))}`:''}. ${R.length-ok.length?`${R.length-ok.length} etapas sin duración no se cuentan.`:''}</p>`;}
function gaTable(){const {s,R}=gaSched(),L=[['Cronograma de obra de la subestación'],['Inicio',s?fd(s):''],[],['N.º','Etapa','Semanas','Después de','Semana de inicio','Semana de fin','Fecha de inicio','Fecha de fin']];
 R.forEach((r,i)=>{const d=st.ga[i].dep;L.push([i+1,r.n,r.w==null?'':r.w,d===''||d==null?'Inicio':+d+1,r.a==null?'':r.a,r.end==null?'':r.end,s&&r.a!=null?fd(addDays(s,Math.round(r.a*7))):'',s&&r.end!=null?fd(addDays(s,Math.round(r.end*7))):'']);});
 L.push([],['© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.']);return L;}

/* ---------- estudios de red: coordinación y contingencias ---------- */
let lastP=null,lastK='';
const iec=(I,pk,tms)=>{const M=I/pk;return M>1.05?tms*.14/(Math.pow(M,.02)-1):Infinity;};
function netData(P){const TP=SUB.TOP||{},c=SUB.calc(P),nT=TP.nT===2?2:1,nL=TP.nL===2?2:1;
 const InT=c.IbM*1000/nT,icc=c.icc3*1000,ig=3*c.IbM/(2*c.z1+c.zt)*1000;
 return {TP,c,nT,nL,InT,icc,ig,gen:TP.gen&&TP.gen.mw>0?TP.gen:null};}
// corrientes donde se revisa el margen: desde el arranque del relé general hasta la falla trifásica máxima
function span(a,b,n=60){const r=[];if(!(b>a))return r;for(let k=0;k<=n;k++)r.push(a*Math.pow(b/a,k/n));return r;}
function coMargin(P,pk,tms,icc){let worst=null;span(1.1*pk,icc).forEach(i=>{const tf=SUB.relay(i,false,P).t,ti=iec(i,pk,tms);if(isFinite(tf)&&isFinite(ti)){const m=ti-tf;if(!worst||m<worst.m)worst={m,i};}});return worst;}
function coSuggest(P){const d=netData(P),pk=Math.round(1.25*d.InT*d.nT/10)*10,cti=num($('coCti').value)??.3;
 let tms=.05;span(1.1*pk,d.icc).forEach(i=>{const tf=SUB.relay(i,false,P).t,M=i/pk;if(isFinite(tf)&&M>1.05)tms=Math.max(tms,(tf+cti)*(Math.pow(M,.02)-1)/.14);});
 tms=Math.min(1.2,Math.ceil(tms*100)/100);return {pk,tms};}
function coDraw(){const P=lastP,out=$('coOut');if(!P||!SUB.calc){out.innerHTML='<p class="pnote">Abre Simular una vez para cargar los datos de la subestación.</p>';return;}
 const d=netData(P),sg=coSuggest(P),pk=num($('coPk').value)??sg.pk,tms=num($('coTms').value)??sg.tms,cti=num($('coCti').value)??.3;
 const W=600,H=380,ml=46,mr=12,mt=10,mb=40,I0=10,I1=1e5,T0=.01,T1=1000;
 const X=i=>ml+(Math.log10(i)-1)/(Math.log10(I1)-1)*(W-ml-mr),Y=t=>mt+(Math.log10(T1)-Math.log10(t))/(Math.log10(T1)-Math.log10(T0))*(H-mt-mb);
 let g='';for(let e=1;e<=5;e++)for(let k=1;k<10;k++){const v=k*10**e;if(v>I1)break;g+=`<line x1="${X(v).toFixed(1)}" y1="${mt}" x2="${X(v).toFixed(1)}" y2="${H-mb}" stroke="${k===1?'#4a3a40':'#2c2026'}"/>`;if(k===1)g+=`<text x="${X(v)}" y="${H-mb+14}" fill="#c3aeb6" font-size="11" text-anchor="middle">${v>=1000?v/1000+' k':v}</text>`;}
 for(let e=-2;e<=3;e++)for(let k=1;k<10;k++){const v=k*10**e;if(v>T1)break;g+=`<line x1="${ml}" y1="${Y(v).toFixed(1)}" x2="${W-mr}" y2="${Y(v).toFixed(1)}" stroke="${k===1?'#4a3a40':'#2c2026'}"/>`;if(k===1)g+=`<text x="${ml-4}" y="${Y(v)+4}" fill="#c3aeb6" font-size="11" text-anchor="end">${v}</text>`;}
 const curve=(fn,a,b,col,w,dash)=>{const pts=[];for(let k=0;k<=120;k++){const i=a*Math.pow(b/a,k/120),t=fn(i);if(isFinite(t)&&t>=T0&&t<=T1)pts.push(X(i).toFixed(1)+','+Y(t).toFixed(1));}return pts.length>1?`<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="${w}"${dash?` stroke-dasharray="${dash}"`:''}/>`:'';};
 const rf=i=>SUB.relay(i,false,P).t,rn=i=>SUB.relay(i,true,P).t,ri=i=>iec(i,pk,tms);
 const In=d.InT,dmg=i=>{const M=i/In;return M>=2&&M<=40?1250/(M*M):Infinity;};
 let c=g;
 c+=curve(dmg,2*In,40*In,'#ff7a6b',2,'7 5');
 c+=`<circle cx="${X(12*In*d.nT)}" cy="${Y(.1)}" r="4" fill="#ff7a6b"/>`;
 c+=curve(rn,10,I1,'#6f96ff',2);c+=curve(rf,10,I1,'#ffb547',2.5);c+=curve(ri,10,I1,'#7fd88f',2.5);
 const vl=(i,col,t)=>i>I0&&i<I1?`<line x1="${X(i)}" y1="${mt}" x2="${X(i)}" y2="${H-mb}" stroke="${col}" stroke-dasharray="3 4"/><text x="${X(i)-4}" y="${mt+12}" fill="${col}" font-size="11" text-anchor="end">${t}</text>`:'';
 c+=vl(d.icc,'#f7eef1','Icc 3F '+fx(d.icc/1000,2)+' kA');c+=vl(d.ig,'#c3aeb6','1F '+fx(d.ig/1000,2)+' kA');
 const tf=rf(d.icc),ti=ri(d.icc),W0=coMargin(P,pk,tms,d.icc),m=W0?W0.m:NaN,ok=isFinite(ti)&&W0&&m>=cti;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Curvas de coordinación"><rect width="${W}" height="${H}" fill="#1a0f14"/>${c}
<text x="${(W+ml)/2}" y="${H-8}" fill="#c3aeb6" font-size="12" text-anchor="middle">Corriente en media tensión (A)</text><text x="12" y="${(H-mb)/2}" fill="#c3aeb6" font-size="12" transform="rotate(-90 12 ${(H-mb)/2})" text-anchor="middle">Tiempo (s)</text>
<text x="${W-mr-4}" y="${H-mb-8}" fill="#c3aeb6" font-size="9" text-anchor="end">© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.</text></svg>`;
 coSvgTxt=svg;
 const key=(col,t)=>`<span class="lg"><i style="background:${col}"></i>${t}</span>`;
 out.innerHTML=svg+`<div class="lgs">${key('#ffb547',`Alimentador 51/50: ${fx(P.pick51,0)} A, TMS ${fx(P.tms,2)}, instantáneo ${fx(P.pick50,0)} A`)}${key('#6f96ff','Alimentador 51N/50N')}${key('#7fd88f',`Relé general 51: ${fx(pk,0)} A, TMS ${fx(tms,2)}`)}${key('#ff7a6b',`Límite térmico del transformador (I²t = 1250) y energización 12 × In`)}</div>
<div class="pfig">${[['Corriente nominal del transformador',fx(In,0)+' A'],['Disparo del alimentador',isFinite(tf)?fx(tf,3)+' s':'no dispara'],['Disparo del relé general',isFinite(ti)?fx(ti,3)+' s':'no dispara'],['Margen más chico'+(W0?' (a '+fx(W0.i/1000,2)+' kA)':''),W0?fx(m,3)+' s':'—',ok?'ok':'bad']].map(([a,b,k])=>`<div${k?` class="${k}"`:''}>${a}<b>${b}</b></div>`).join('')}</div>
<p class="pnote">${!isFinite(ti)?'El relé general no ve la falla trifásica: baja su arranque.':ok?`Coordina: en todo el rango hasta la falla trifásica máxima, el relé general espera al menos ${fx(m,2)} s más que el alimentador.`:`No coordina: a ${W0?fx(W0.i/1000,2)+' kA':'alguna corriente'} el margen es menor que ${fx(cti,2)} s. Sube el dial o el arranque del relé general, o baja el dial del alimentador.`} ${ri(12*In*d.nT)<.1?'El relé general dispararía con la corriente de energización: sube su dial.':''} ${isFinite(ti)&&ti>dmg(d.icc)?'El relé general queda por encima del límite térmico del transformador en la falla máxima.':''}</p>
<p class="pnote">Arranque sugerido 1,25 veces la corriente nominal, y el dial más bajo que deja el margen en todo el rango hasta la falla trifásica máxima. Curvas IEC normal inversa; límite térmico simplificado para fallas frecuentes.</p>`;}
let coSvgTxt='';
function nkDraw(){const P=lastP,out=$('nkOut');if(!P||!SUB.calc){out.innerHTML='';return;}
 const d=netData(P),S=P.mva,Sl=P.carga/100*S,sinp=Math.sqrt(Math.max(0,1-P.fp*P.fp)),em=num($('nkEm').value),lin=num($('nkLin').value);
 const gS=d.gen?d.gen.mw/.85:0,R=[];
 const trf=(left,genOn,extra)=>{const cap=S/d.nT*left,need=Math.max(0,Sl-(genOn?gS:0)),ld=cap>0?need/cap*100:Infinity,dv=P.z*ld/100*sinp;
  let st,cls;if(!isFinite(ld)){st='Sin suministro';cls='bad';}else if(ld<=100){st='Bien';cls='ok';}else if(em&&ld<=em){st='Emergencia';cls='warn';}else{st='Sobrecarga';cls='bad';}
  return {ld,dv,st,cls,extra};};
 R.push(['Operación normal (N)',trf(d.nT,!!d.gen,'')]);
 if(d.nL===2)R.push(['Sale una línea de entrada',lin?(()=>{const ld=Sl/lin*100;return {ld,dv:null,st:ld<=100?'Bien':'Sobrecarga de la línea',cls:ld<=100?'ok':'bad',extra:'La otra línea lleva toda la carga.'};})():{ld:null,dv:null,st:'Falta la capacidad de la línea',cls:'',extra:'La otra línea lleva toda la carga.'}]);
 else R.push(['Sale la línea de entrada',d.gen&&gS>=Sl?{ld:null,dv:null,st:'Isla con el generador',cls:'warn',extra:`Solo queda el generador de ${fx(d.gen.mw,1)} MW.`}:{ld:null,dv:null,st:'Sin suministro',cls:'bad',extra:d.gen?`El generador de ${fx(d.gen.mw,1)} MW no alcanza para toda la carga.`:'Toda la subestación queda sin energía.'}]);
 if(d.nT===2){const r=trf(1,!!d.gen,d.TP.split?(d.TP.tieOpen?'Hay que cerrar el enlace de barras para pasar la carga.':'El enlace está cerrado y la carga pasa sola.'):'');R.push(['Sale un transformador',r]);}
 else R.push(['Sale el transformador',d.gen&&gS>=Sl?{ld:null,dv:null,st:'Isla con el generador',cls:'warn',extra:''}:{ld:null,dv:null,st:'Sin suministro',cls:'bad',extra:'No hay otro transformador que tome la carga.'}]);
 if(d.gen)R.push(['Sale el generador',trf(d.nT,false,`Los transformadores toman los ${fx(d.gen.mw,1)} MW que daba el generador.`)]);
 if(d.TP.split)R.push(['Falla en una sección de barra',{ld:null,dv:null,st:'Se pierden sus salidas',cls:'warn',extra:'Las salidas de la otra sección siguen; con barras de transferencia se pueden pasar por el by-pass.'}]);
 out.innerHTML=`<div class="nk">${R.map(([n,r])=>`<div class="nkr ${r.cls}"><div><b>${n}</b>${r.extra?`<span>${r.extra}</span>`:''}</div><div class="nkv"><b>${r.st}</b>${r.ld!=null&&isFinite(r.ld)?`<span>${fx(r.ld,0)} % de carga${r.dv!=null?` · caída ${fx(r.dv,1)} %`:''}</span>`:''}</div></div>`).join('')}</div>
<p class="pnote">Carga de ${fx(Sl,1)} MVA (${fx(P.carga,0)} % de ${fx(S,1)} MVA) con factor de potencia ${fx(P.fp,2)}${d.gen?`; el generador ${esc2(d.gen.name||'')} aporta ${fx(gS,1)} MVA`:''}. La caída es la del transformador antes de que actúe el cambiador de tomas.${em?'':' Escribe la capacidad de emergencia para separar sobrecarga de emergencia.'}</p>`;}
function studies(){if($('pPro').hidden)return;coDraw();nkDraw();}

/* ---------- plano del unifilar ---------- */
function uniSvg(){const src=document.querySelector('#uni')||document.querySelector('.uniP');if(!src)return null;
 const c=src.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('.hit').forEach(n=>n.remove());c.querySelectorAll('.on').forEach(n=>n.classList.remove('on'));
 const vb=(c.getAttribute('viewBox')||'0 0 460 400').split(/[\s,]+/).map(Number),cs=getComputedStyle(document.documentElement);
 c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width',vb[2]);c.setAttribute('height',vb[3]+18);c.setAttribute('viewBox',`${vb[0]} ${vb[1]} ${vb[2]} ${vb[3]+18}`);
 const css=`svg{stroke-width:1.8;stroke-linecap:round}.u{font:500 10.5px Inter,Arial,sans-serif;fill:var(--mute);stroke:none}.u.b{fill:var(--ink);font-weight:600}.u.s{font-size:9px}.r{font:600 8.5px Inter,Arial,sans-serif;fill:var(--ink);stroke:none}.rl{fill:#1d2d3a;stroke:var(--blue);stroke-width:1.4}.dl{stroke:var(--blue);stroke-width:1;stroke-dasharray:3 3;opacity:.7}`;
 let t=c.outerHTML.replace('>',`><style>${css}</style><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]+18}" fill="${cs.getPropertyValue('--bg').trim()||'#120a0e'}"/>`);
 t=t.replace(/<\/svg>$/,`<text x="${vb[0]+vb[2]-6}" y="${vb[1]+vb[3]+12}" font-size="9" font-family="Arial" fill="#c3aeb6" text-anchor="end">© 2026 Claudia Isabel Figueroa. Todos los derechos reservados.</text></svg>`);
 t=t.replace(/var\(--([a-z0-9-]+)\)/gi,(m,k)=>cs.getPropertyValue('--'+k).trim()||'#888');
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+t;}

let wired=false;
function wire(){if(wired)return;wired=true;
 $('prLat').value=st.lat;$('prLon').value=st.lon;
 ['prLat','prLon'].forEach(id=>$(id).addEventListener('input',()=>{st.lat=$('prLat').value;st.lon=$('prLon').value;save();if(map&&pos()){drawMap();map.panTo(pos());}}));
 $('prMapOpen').addEventListener('click',openMap);
 $('prGeo').addEventListener('click',()=>{const m=$('prMapMsg');if(!navigator.geolocation){m.textContent='Este navegador no da la ubicación.';return;}
  m.textContent='Buscando tu ubicación…';navigator.geolocation.getCurrentPosition(p=>{st.lat=p.coords.latitude.toFixed(6);st.lon=p.coords.longitude.toFixed(6);$('prLat').value=st.lat;$('prLon').value=st.lon;save();m.textContent='';if(map){drawMap();map.setView(pos(),16);}},()=>{m.textContent='No se pudo obtener la ubicación.';},{enableHighAccuracy:true,timeout:15000});});
 $('prRoute').addEventListener('click',e=>{drawing=!drawing;e.currentTarget.setAttribute('aria-pressed',String(drawing));e.currentTarget.textContent=drawing?'Terminar ruta':'Trazar ruta';lenTxt();});
 $('prUndo').addEventListener('click',()=>{st.route.pop();save();drawMap();});
 $('prClrRoute').addEventListener('click',()=>{st.route=[];save();drawMap();lenTxt();});
 $('prGeojson').addEventListener('click',()=>{if(needData())return;dl(new Blob([JSON.stringify(geojson(),null,1)],{type:'application/geo+json'}),'subestacion.geojson');});
 $('prKml').addEventListener('click',()=>{if(needData())return;dl(new Blob([kml()],{type:'application/xml'}),'subestacion.kml');});
 FL.forEach(([k,id])=>{$(id).value=st.fl[k]||'';$(id).addEventListener('input',()=>{st.fl[k]=$(id).value;save();flCalc();});});
 $('flEx').addEventListener('click',()=>{const ex={L:'150',w:'0.81',T:'12',rot:'',za:'100',zb:'104',ha:'12',hb:'12',min:''};FL.forEach(([k,id])=>{$(id).value=ex[k];st.fl[k]=ex[k];});save();flCalc();});
 $('flClr').addEventListener('click',()=>{FL.forEach(([k,id])=>{$(id).value='';});st.fl={};save();flCalc();});
 $('gaStart').value=st.start||'';$('gaStart').addEventListener('input',e=>{st.start=e.target.value;save();gaDraw();});
 $('gaRows').addEventListener('input',e=>{const r=e.target.closest('.garow');if(!r)return;const i=+r.dataset.i,k=e.target.dataset.k;st.ga[i][k]=e.target.value;save();gaDraw();});
 $('gaRows').addEventListener('change',e=>{if(e.target.dataset.k==='n')gaRows();});
 $('gaRows').addEventListener('click',e=>{if(!e.target.closest('[data-x]'))return;const i=+e.target.closest('.garow').dataset.i;st.ga.splice(i,1);
  st.ga.forEach((g,j)=>{if(g.dep===''||g.dep==null)return;const d=+g.dep;if(d===i)g.dep=i>0?String(i-1):'';else if(d>i)g.dep=String(d-1);if(+g.dep>=j)g.dep='';});save();gaRows();gaDraw();});
 $('gaAdd').addEventListener('click',()=>{st.ga.push({n:'Nueva etapa',w:'',dep:st.ga.length?String(st.ga.length-1):''});save();gaRows();gaDraw();});
 $('gaCsv').addEventListener('click',()=>{const csv='\ufeff'+gaTable().map(r=>r.map(v=>{const t=String(v);return /[",;\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t;}).join(',')).join('\r\n');dl(new Blob([csv],{type:'text/csv;charset=utf-8'}),'cronograma-subestacion.csv');});
 $('gaXlsx').addEventListener('click',()=>{if(!SUB.xlsx)return;SUB.xlsx.save(SUB.xlsx.book([{name:'Cronograma',rows:gaTable(),widths:[6,40,10,12,14,14,16,16],bold:[0,3]}]),'cronograma-subestacion.xlsx');});
 ['coPk','coTms','coCti'].forEach(id=>$(id).addEventListener('input',coDraw));['nkLin','nkEm'].forEach(id=>$(id).addEventListener('input',nkDraw));
 $('coSug').addEventListener('click',()=>{if(!lastP)return;const g=coSuggest(lastP);$('coPk').value=g.pk;$('coTms').value=g.tms;coDraw();});
 $('coSvg').addEventListener('click',()=>{if(coSvgTxt)dl(new Blob([coSvgTxt],{type:'image/svg+xml'}),'coordinacion-protecciones.svg');});
 $('plUni').addEventListener('click',()=>{const t=uniSvg();if(!t){$('plMsg').textContent='Abre Simular una vez para dibujar el unifilar.';return;}$('plMsg').textContent='';dl(new Blob([t],{type:'image/svg+xml'}),'unifilar-subestacion.svg');});
 gaRows();gaDraw();flCalc();lenTxt();}
window.SUB=window.SUB||{};SUB.pro={shown(){wire();studies();if(map)setTimeout(()=>map.invalidateSize(),60);},update(P){lastP=Object.assign({},P);const k=['mva','vat','vmt','z','scc','carga','fp','pick51','pick50','tms','n'].map(x=>P[x]).join('|');if(k!==lastK){lastK=k;studies();}}};
if(document.readyState!=='loading')wire();else document.addEventListener('DOMContentLoaded',wire);
})();
