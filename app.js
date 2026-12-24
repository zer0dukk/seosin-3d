import * as THREE from 'three';
import { makeAvatar, OUTFITS, lowOf } from './avatar.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PB, buildSchool, groundAt, roomAt, nearSolids, nearOcc, occs, rooms, doors, doorPose, levels, solids, surfs, SITE, H, podium, SA, N, Sx, SW, NT, E as LK, B as BR, G as GY, NF, FH, GF } from './model.js';

const $=id=>document.getElementById(id), view=$('view'), stage=$('stage'), coarse=matchMedia('(pointer:coarse)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new THREE.WebGLRenderer({ antialias:true, stencil:true, powerPreference:'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio,coarse?1.6:2)); R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFShadowMap; R.shadowMap.autoUpdate=false; R.toneMapping=THREE.ACESFilmicToneMapping; view.append(R.domElement);
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(40,1,4,1800), oc=new OrbitControls(cam,view); scene.fog=new THREE.Fog(0xc4d6e2,230,900);
Object.assign(oc,{ enableDamping:!calm, dampingFactor:.08, maxPolarAngle:1.5, minDistance:14, maxDistance:330 });
await document.fonts?.load('600 34px "IBM Plex Sans KR"','서신').catch(()=>{});
const school=buildSchool(); scene.add(school.root); const { M,out }=school;

/* ---------- 빛과 하늘: 10월 14일 전주의 태양 ---------- */
const sun=new THREE.DirectionalLight(0xffffff,3), fill=new THREE.HemisphereLight(0xfff1de,0xb0a48e,.9); sun.castShadow=true; sun.shadow.mapSize.setScalar(coarse?2048:4096); Object.assign(sun.shadow.camera,{ left:-88,right:88,top:88,bottom:-88,near:10,far:420 }); sun.shadow.bias=-.00025; sun.shadow.normalBias=.035; sun.target.position.set(14,3,13); scene.add(sun,sun.target,fill);
const dome=new THREE.Mesh(new THREE.SphereGeometry(1200,32,20),new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{ top:{value:new THREE.Color()},low:{value:new THREE.Color()},glow:{value:new THREE.Color()},dir:{value:new THREE.Vector3()} },
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 d;uniform vec3 top,low,glow,dir;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 e=normalize(d);float y=max(e.y,0.);vec3 c=mix(low,top,pow(smoothstep(0.,.7,y),.55));float s=max(dot(e,dir),0.);c+=glow*(pow(s,8.)*.2+pow(s,80.)*.4+smoothstep(.9994,.9998,s)*4.);
  vec2 p=e.xz/(y+.14)*vec2(.9,1.7);float k=n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3)*.15+n(p*9.)*.08;c=mix(c,vec3(1.)*(.5+.5*low),smoothstep(.52,.82,k)*smoothstep(.03,.25,y)*.7);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` })); scene.add(dome);
const envS=new THREE.Scene(); envS.add(new THREE.Mesh(dome.geometry,dome.material)); const low=new THREE.Mesh(new THREE.CircleGeometry(1100,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x8d8779})); low.position.y=-20; envS.add(low);
const pm=new THREE.PMREMGenerator(R), C=h=>new THREE.Color(h), K=[[0,0x4a6da6,0xf3b27c,0xff9a50],[10,0x3f7fc4,0xe2dccb,0xffd4a0],[28,0x2f78c8,0xbfd8ea,0xfff0d6],[90,0x2a72c4,0xb8d5ea,0xfff6e4]].map(k=>[k[0],C(k[1]),C(k[2]),C(k[3])]);
let env=null, dirty=true, envT, sunD=new THREE.Vector3(0,1,0), indoor=0;
function setHour(h) {
  const r=Math.PI/180, dec=-8.2*r, lat=35.829*r, H=(h-31.5/60+14/60-12)*15*r, up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(H), Ea=-Math.cos(dec)*Math.sin(H), No=Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.sin(lat)*Math.cos(H);
  sunD.set(Ea,Math.max(up,.035),-No).normalize(); const alt=Math.asin(sunD.y)/r; let i=0; while (i<K.length-2&&alt>K[i+1][0]) i++; const a=K[i],b=K[i+1],t=Math.min(1,Math.max(0,(alt-a[0])/(b[0]-a[0]))),U=dome.material.uniforms,L=k=>a[k].clone().lerp(b[k],t);
  U.top.value=L(1); U.low.value=L(2); U.glow.value=L(3); U.dir.value=sunD; scene.fog.color=L(2); sun.position.copy(sunD).multiplyScalar(200).add(sun.target.position); sun.color=C(0xff9d5c).lerp(C(0xfff1dc),Math.min(1,alt/25)); sun.intensity=.7+2.7*Math.min(1,alt/16);
  clearTimeout(envT); envT=setTimeout(()=>{ const o=env; env=pm.fromScene(envS,.02,1,2500); scene.environment=env.texture; o?.dispose(); dirty=true; },env?90:0); R.shadowMap.needsUpdate=true; dirty=true; const m=Math.round(h*60); $('clock').textContent=(m/60|0)+':'+String(m%60).padStart(2,'0');
}
$('hour').oninput=e=>setHour(+e.target.value);

/* ---------- 도트 아바타 (키 1.62m) ---------- */
const AV=makeAvatar(), avatar=AV.mesh, shG=AV.sh; scene.add(avatar,shG); Object.assign(AV.st,{o:0,low:'long',hair:0});
const LOW={long:'긴바지',short:'반바지',skirt:'치마'};
function closet() { const st=AV.st; $('fits').innerHTML=OUTFITS.map((o,i)=>`<button data-o="${i}" aria-pressed="${i===st.o}"><span><canvas data-i="${i}"></canvas><canvas data-i="${i}" data-b="1"></canvas></span><b>${o.n}</b><i>${o.t}</i></button>`).join(''); for (const c of $('fits').querySelectorAll('canvas')) AV.thumb(c,+c.dataset.i,st.low,st.hair,!!c.dataset.b); $('lows').innerHTML=Object.entries(LOW).map(([k,n])=>`<button data-l="${k}" aria-pressed="${lowOf(st.o,st.low)===k}"${OUTFITS[st.o].low.includes(k)?'':' disabled'}>${n}</button>`).join(''); for (const b of $('hairs').children) b.setAttribute('aria-pressed',+b.dataset.h===st.hair); dirty=true; }
const pick=(id,a,f)=>{ $(id).onclick=e=>{ const b=e.target.closest(`[data-${a}]`); if (!b||b.disabled) return; const v=b.dataset[a]; f(v); closet(); $(id).querySelector(`[data-${a}="${v}"]`)?.focus(); }; }; pick('fits','o',v=>{ AV.st.o=+v; }); pick('lows','l',v=>{ AV.st.low=v; }); pick('hairs','h',v=>{ AV.st.hair=+v; });
$('ava').onclick=()=>{ keys.clear(); closet(); $('wear').showModal(); }; $('wearX').onclick=()=>$('wear').close(); $('wear').onclick=e=>{ if (e.target===$('wear')) $('wear').close(); };
// 해가 안 드는 곳의 둥근 그림자
const bc=document.createElement('canvas'); bc.width=bc.height=64; { const g=bc.getContext('2d'),d=g.createRadialGradient(32,32,2,32,32,32); d.addColorStop(0,'rgba(10,10,20,.62)'); d.addColorStop(1,'rgba(10,10,20,0)'); g.fillStyle=d; g.fillRect(0,0,64,64); } const blob=new THREE.Mesh(new THREE.PlaneGeometry(.95,.8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(bc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})); blob.renderOrder=1; scene.add(blob);

/* ---------- 몸 움직임과 충돌 ---------- */
const RAD=.24, me={ x:-43.6,z:-8.8,y:.1,vy:0,air:false,yaw:-Math.PI/2,ph:0,sp:0 }, look={ yaw:-Math.PI/2,pitch:-.12,d:3.6 }, keys=new Set(); let mode='orbit', first=false, runOn=false, joy={x:0,y:0}, lit=true, litT=0;
function push(p) { for (let k=0;k<3;k++) { let hit=false; for (const s of nearSolids(p.x,p.z,RAD+.05)) { if (s.y1<=p.y+.36||s.y0>=p.y+1.6) continue; const cx=Math.max(s.x0,Math.min(p.x,s.x1)),cz=Math.max(s.z0,Math.min(p.z,s.z1)),dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz); if (d>=RAD) continue; hit=true;
    if (d>1e-6) { p.x+=dx/d*(RAD-d); p.z+=dz/d*(RAD-d); } else { const e=[[p.x-s.x0,-1,0],[s.x1-p.x,1,0],[p.z-s.z0,0,-1],[s.z1-p.z,0,1]].sort((a,b)=>a[0]-b[0])[0]; p.x+=e[1]*(e[0]+RAD); p.z+=e[2]*(e[0]+RAD); } } if (!hit) break; } }
function step(p,dx,dz) { const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1)); for (let i=0;i<n;i++) { p.x+=dx/n; p.z+=dz/n; push(p); const g=groundAt(p.x,p.z,p.y); if (!p.air) { if (p.y-g>.5) p.air=true; else p.y=g; } } const r=Math.hypot(p.x-11,p.z-5); if (r>260) { p.x=11+(p.x-11)*260/r; p.z=5+(p.z-5)*260/r; } }
const hitRay=(o,d,L,list)=>{ let best=L; for (const s of list) { let a=0,b=best; for (const [q,v,lo,hi] of [[o.x,d.x,s.x0,s.x1],[o.y,d.y,s.y0,s.y1],[o.z,d.z,s.z0,s.z1]]) { if (Math.abs(v)<1e-8) { if (q<lo||q>hi) { a=1; b=0; break; } continue; } let t0=(lo-q)/v,t1=(hi-q)/v; if (t0>t1) [t0,t1]=[t1,t0]; a=Math.max(a,t0); b=Math.min(b,t1); if (a>b) break; } if (a<=b&&a<best) best=a; } return best; };
// 카메라와 몸 사이에 낀 문도 열어 둔다
const between=d=>{ if (first||mode!=='walk') return false; const x=cam.position.x-me.x,z=cam.position.z-me.z,l=x*x+z*z; if (l<.05||l>40) return false; const t=Math.max(0,Math.min(1,((d.x-me.x)*x+(d.z-me.z)*z)/l)); return Math.hypot(d.x-me.x-x*t,d.z-me.z-z*t)<.95; };
const jump=()=>{ if (!me.air) { me.vy=3.5; me.air=true; } }; let lastRoom;
function walk(dt) {
  let f=keys.has('w')-keys.has('s')-joy.y, s=keys.has('d')-keys.has('a')+joy.x, m=Math.hypot(f,s); const run=keys.has('run')!==runOn, tgt=m>.08?(run?5.4:1.5)*Math.min(1,m):0; me.sp+=(tgt-me.sp)*Math.min(1,dt*9); if (me.sp<.02) me.sp=0;
  if (m>.08) { const a=Math.atan2(-s,f)+look.yaw; let d=a-me.yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); me.yaw+=d*Math.min(1,dt*(first?30:11)); step(me,-Math.sin(a)*me.sp*dt,-Math.cos(a)*me.sp*dt); }
  if (me.air) { me.vy-=9.8*dt; me.y+=me.vy*dt; const g=groundAt(me.x,me.z,Math.max(me.y,me.y-me.vy*dt)); if (me.vy<=0&&me.y<=g) { me.y=g; me.vy=0; me.air=false; } }
  // 걸음
  const fast=me.sp>2.4, st=AV.st; me.ph+=me.sp*dt*(fast?2.45:4.5); st.moving=me.sp>.15?1:0; st.run=fast?1:0; st.frame=st.moving?Math.floor(me.ph/(Math.PI/4))%8:0; st.air=me.air; st.breath=st.moving?0:Math.floor(performance.now()/800)%2;
  // 문
  for (const d of doors) { const near=Math.abs(d.y-me.y)<1.5&&(Math.hypot(d.x-me.x,d.z-me.z)<2.1||between(d)),t=Math.max(0,Math.min(1,d.t+(near?dt*3:-dt*1.8))); if (t!==d.t) { d.t=t; doorPose(d); } }
  // 위치 이름
  const rm=roomAt(me.x,me.z,me.y); if (rm!==lastRoom) { lastRoom=rm; $('where').textContent=rm?`${rm.b} ${rm.l+1}층 · ${rm.n}`:place(); } indoor+=((rm?1:0)-indoor)*Math.min(1,dt*3); dot();
  // 카메라
  const head=new THREE.Vector3(me.x,me.y+(first?1.5:1.3),me.z), dir=new THREE.Vector3(Math.sin(look.yaw)*Math.cos(look.pitch),-Math.sin(look.pitch),Math.cos(look.yaw)*Math.cos(look.pitch));
  if (first) { cam.position.copy(head).addScaledVector(dir,-.1); cam.rotation.set(look.pitch,look.yaw,0,'YXZ'); }
  else { const want=rm&&rm.k!=='gym'?3.3:5.2, o=hitRay(head,dir,want+.3,nearOcc(me.x,me.z,want+1)), gl=dir.y<0?(head.y-groundAt(me.x,me.z,me.y)-.15)/-dir.y:99, L=Math.max(.35,Math.min(want,o-.22,gl)); look.d+=(L-look.d)*(L<look.d?1:Math.min(1,dt*5)); cam.position.copy(head).addScaledVector(dir,look.d); cam.position.y+=.1*Math.min(1,look.d/2); { const k=.42*Math.max(0,1-look.d/2.4),sd=new THREE.Vector3(Math.cos(look.yaw),0,-Math.sin(look.yaw)); if (k>.02) cam.position.addScaledVector(sd,Math.max(0,Math.min(k,hitRay(cam.position.clone(),sd,k+.2,nearOcc(me.x,me.z,want+1))-.15))); } cam.rotation.set(look.pitch,look.yaw,0,'YXZ'); avatar.visible=look.d>.7; }
  { const v=62+(fast&&!calm?6:0)+(first?6:Math.max(0,Math.min(1,(4.6-look.d)/2.4))*24); if (Math.abs(cam.fov-Math.min(86,v))>.05) { cam.fov+=(Math.min(86,v)-cam.fov)*Math.min(1,dt*6); cam.updateProjectionMatrix(); } }
  // 그림자
  if ((litT-=dt)<0) { litT=.12; lit=hitRay(new THREE.Vector3(me.x,me.y+.9,me.z),sunD,130,occs)>=130; } const gy=groundAt(me.x,me.z,me.y)+.012, flat=lit&&!first; if (first) avatar.visible=false; shG.visible=flat&&avatar.visible; blob.visible=!first&&!flat; blob.position.set(me.x,gy,me.z);
  if (!first) AV.update(me.x,me.y,me.z,me.yaw,look.yaw,sunD,lit,indoor,gy);
}
const place=()=>{ const {x,z}=me; if (x<SITE.x0||x>SITE.x1||z<SITE.z0||z>SITE.z1) return '학교 밖'; if (x>-6&&x<65&&z>20&&z<61) return '운동장'; if (x<-6&&z>41) return '농구장'; if (x>20&&x<54&&z>-16.3&&z<2.6) return '안뜰'; if (x>8&&x<=17&&z>-16.3&&z<2.6) return '계단 위 마당'; if (x>=0&&x<=9&&z>-7&&z<2) return '큰 계단'; if (x<-27&&z<-14) return '주차장'; if (x<-34&&z>-14&&z<-3) return '정문'; if (x<0&&z>-14&&z<2) return '앞마당'; if (x>=-.5&&z>12&&z<=20) return '남쪽 마당'; if (z<-26) return '북쪽 주차장'; return '교정'; };

/* ---------- 입력 ---------- */
const KEY={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d',ShiftLeft:'run',ShiftRight:'run'};
addEventListener('keydown',e=>{ if ($('plan').open||$('wear').open||e.target.closest?.('input,select,a')||e.ctrlKey||e.metaKey) return; if (e.code==='KeyM') { openPlan(); return; } if (mode!=='walk') return; if (e.code==='KeyV') { eye(); return; } if (e.code==='KeyR') { if (!e.repeat) runT(); return; } if (e.code==='Space'&&!e.target.closest?.('button')) { e.preventDefault(); jump(); return; } if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); $('hint').hidden=true; } });
addEventListener('keyup',e=>keys.delete(KEY[e.code])); addEventListener('blur',()=>keys.clear());
let drag=null; view.addEventListener('pointerdown',e=>{ fly=null; if (mode!=='walk'||drag) return; view.setPointerCapture(e.pointerId); drag={id:e.pointerId,x:e.clientX,y:e.clientY}; view.focus({preventScroll:true}); });
view.addEventListener('pointermove',e=>{ if (mode!=='walk'||drag?.id!==e.pointerId) return; const k=coarse?.0062:.0045; look.yaw-=(e.clientX-drag.x)*k; look.pitch=Math.max(-1.25,Math.min(1.1,look.pitch-(e.clientY-drag.y)*k*.8)); drag.x=e.clientX; drag.y=e.clientY; });
for (const t of ['pointerup','pointercancel']) view.addEventListener(t,e=>{ if (drag?.id===e.pointerId) drag=null; });
{ const j=$('joy'), k=j.firstElementChild, mv=e=>{ const r=j.getBoundingClientRect(); let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46; const l=Math.hypot(x,y); if (l>1) { x/=l; y/=l; } joy={x,y}; k.style.transform=`translate(${x*38}px,${y*38}px)`; $('hint').hidden=true; }; j.onpointerdown=e=>{ j.setPointerCapture(e.pointerId); mv(e); }; j.onpointermove=e=>{ if (j.hasPointerCapture(e.pointerId)) mv(e); }; j.onpointerup=j.onpointercancel=()=>{ joy={x:0,y:0}; k.style.transform=''; }; }
const runT=()=>{ runOn=!runOn; for (const i of ['run','dash']) $(i).setAttribute('aria-pressed',runOn); }; $('run').onclick=runT; $('dash').onpointerdown=runT;
$('jump').onpointerdown=jump; const eye=()=>{ first=!first; $('eye').textContent=first?'3인칭':'1인칭'; if (first) { look.pitch=0; } }; $('eye').onclick=eye;

/* ---------- 전경과 층 잘라 보기 ---------- */
let fly=null, moved=false, cutN=9; const V3=(...a)=>new THREE.Vector3(...a), HOME={ at:V3(6,4,6),cam:V3(-84,58,88) }, CUTV={ at:V3(16,8,-4),cam:V3(-14,78,58) };
function cut(n) { cutN=n; out.forEach((o,l)=>{ o.g.visible=l<=n; o.ceil.visible=l<n; }); school.roof.visible=n>=NF; for (const b of $('cut').children) b.setAttribute('aria-pressed',+b.dataset.c===n); R.shadowMap.needsUpdate=true; dirty=true; }
$('cut').onclick=e=>{ const b=e.target.closest('[data-c]'); if (!b) return; const was=cutN; cut(+b.dataset.c); if ((was===9)!==(cutN===9)) to(cutN===9?HOME:CUTV); };
function to(v,now) { const at=v.at.clone(), p=v.cam.clone().sub(at).multiplyScalar(Math.min(2,Math.max(1,1.45/cam.aspect))).add(at); if (now||calm) { cam.position.copy(p); oc.target.copy(at); fly=null; } else fly={t:0,p0:cam.position.clone(),a0:oc.target.clone(),p,at}; dirty=true; }
oc.addEventListener('start',()=>{ moved=true; }); oc.addEventListener('change',()=>{ dirty=true; });
let hintT; const hint=(t,ms=9000)=>{ $('hint').textContent=t; $('hint').hidden=false; clearTimeout(hintT); hintT=setTimeout(()=>{ $('hint').hidden=true; },ms); };
function setMode(m) {
  mode=m; const w=m==='walk'; $('mOrbit').setAttribute('aria-pressed',!w); $('mWalk').setAttribute('aria-pressed',w); $('cut').hidden=w; $('ava').hidden=$('eye').hidden=$('mini').hidden=!w; $('run').hidden=!w||coarse; $('joy').hidden=$('jump').hidden=$('dash').hidden=!(w&&coarse); oc.enabled=!w; keys.clear(); drag=null; avatar.visible=true; view.style.cursor='';
  cam.fov=w?62:40; cam.near=w?.08:4; cam.updateProjectionMatrix(); if (w) { fly=null; cut(9); lastRoom=undefined; hint(coarse?'왼쪽 원으로 걷고, 오른쪽 달리기 버튼으로 뜁니다. 화면을 끌면 둘러봅니다.':'WASD 걷기 · Shift 누르면 달리기 (R 계속 달리기) · Space 점프 · 끌어서 둘러보기 · V 시점 · M 평면도'); view.focus({preventScroll:true}); } else { indoor=0; $('hint').hidden=true; $('where').textContent='전북 전주시 완산구 안터2길 40'; shG.visible=blob.visible=false; to(HOME,true); } dirty=true;
}
$('mOrbit').onclick=()=>setMode('orbit'); $('mWalk').onclick=()=>setMode('walk');
export function teleport(r) { if (mode!=='walk') setMode('walk'); Object.assign(me,{x:r.sx,z:r.sz,y:r.y,vy:0,air:false,sp:0}); push(me); me.y=groundAt(me.x,me.z,r.y+.1); const cx=(r.x0+r.x1)/2-me.x,cz=(r.z0+r.z1)/2-me.z; if (Math.hypot(cx,cz)>.5) me.yaw=look.yaw=Math.atan2(-cx,-cz); for (let i=0;i<14;i++) step(me,-Math.sin(me.yaw)*.1,-Math.cos(me.yaw)*.1); if (roomAt(me.x,me.z,me.y)!==r) Object.assign(me,{x:r.sx,z:r.sz}),push(me); look.pitch=-.12; look.d=1; lastRoom=undefined; }

/* ---------- 평면도 ---------- */
const CL=k=>/cls/.test(k)?'c':/lab|art|music|pc|cook|dance|lib|gym|cafe/.test(k)?'s':/office|small|meet|health|kitchen|store/.test(k)?'o':/wc|dress|shower/.test(k)?'w':'p'; let pf=0;
const pl=(P,c='p r')=>`<path class="${c}" d="M${P.map(q=>q[0].toFixed(1)+' '+q[1].toFixed(1)).join('L')}Z"/>`, outline=f=>(f<2?pl([...podium,[10.2,N.z0]]):'')+(f?pl([...SA,[32.3,2.6],[10.7,2.6]]):'')+(f<2?`<rect class="p r" x="${f?-22.4:-36.6}" y="2" width="${f?9.4:19.4}" height="5.6"/>`:'')+(f?[N,NT,Sx,...(f<4?[SW]:[]),LK,BR,...(f<2?[GY]:[])]:[GY]).map(b=>`<rect class="p r" x="${b.x0}" y="${b.z0}" width="${b.x1-b.x0}" height="${b.z1-b.z0}"/>`).join('');
const short=n=>n.replace(/^(\d)학년 (\d+)반$/,'$1-$2').replace(/^(강당|급식실동) (?=화장실|계단|현관)/,''), wrap=(r,s)=>{ const w=r.x1-r.x0; if (s.length*1.35<=w||s.length<4) return [s]; const i=s.indexOf(' '); if (i>0) return [s.slice(0,i),s.slice(i+1)]; const h=Math.ceil(s.length/2); return [s.slice(0,h),s.slice(h)]; };
function plan(f) { pf=f; const list=rooms.filter(r=>r.l===f&&r.k!=='cor'), cur=mode==='walk'?lastRoom:null; $('planS').innerHTML=outline(f)+list.map(r=>{ const t=wrap(r,short(r.n)), w=r.x1-r.x0, narrow=w<3.5, fs=Math.min(1.75,Math.max(1.15,(w-.5)/Math.max(...t.map(q=>q.length))*1.05)), x=(r.x0+r.x1)/2,y=(r.z0+r.z1)/2; return `<g data-i="${rooms.indexOf(r)}"><title>${r.n}</title><rect class="r ${CL(r.k)}${r===cur?' on':''}" x="${r.x0}" y="${r.z0}" width="${w}" height="${r.z1-r.z0}"/>${t.map((q,i)=>`<text x="${x}" y="${y+(i-(t.length-1)/2)*fs*1.2}" font-size="${fs}"${narrow&&t.length===1?` transform="rotate(-90 ${x} ${y})"`:''}>${q}</text>`).join('')}</g>`; }).join('')+(f<2?`<path d="M0-7H9V.6H0ZM1.5-7V.6M3-7V.6M4.5-7V.6M6-7V.6M7.5-7V.6" fill="none" stroke="var(--wall)" stroke-width=".2"/><text x="4.5" y="-8.2" font-size="1.5">큰 계단</text><path d="M-40.6-9.6h3l0-1.2 2.4 2-2.4 2 0-1.2h-3z" fill="var(--hot)"/><text x="-30.6" y="-8.8" font-size="1.7">정문에서</text>`:'')+(f===1?`<text x="37" y="-7" font-size="1.8">안뜰</text><path d="M-13 2.9H-.5V5.3H-13Z" class="p r"/><text x="-6.7" y="6.6" font-size="1.2">구름다리</text>`:'')+(f<2?`<text x="26" y="24" font-size="2">운동장 (남쪽)</text>`:'')+(mode==='walk'?`<circle id="planMe" r=".9" fill="var(--hot)" stroke="var(--bg)" stroke-width=".3" cx="${me.x}" cy="${me.z}"${Math.floor((me.y+.4-GF)/FH)===f?'':' visibility="hidden"'}/>`:'');
  $('planF').innerHTML=Array.from({length:NF},(_,i)=>`<button data-f="${i}" aria-pressed="${i===f}">${i+1}층</button>`).join(''); }
function openPlan() { keys.clear(); plan(mode==='walk'?(lastRoom?.l??(me.y>4?1:0)):cutN<9?cutN:0); $('plan').showModal(); }
$('planB').onclick=$('mini').onclick=openPlan; $('planX').onclick=()=>$('plan').close(); $('plan').onclick=e=>{ if (e.target===$('plan')) $('plan').close(); }; $('planF').onclick=e=>{ const b=e.target.closest('[data-f]'); if (b) plan(+b.dataset.f); };
const goRoom=i=>{ $('plan').close(); teleport(rooms[i]); }; $('planS').onclick=e=>{ const g=e.target.closest('[data-i]'); if (g) goRoom(+g.dataset.i); };
$('jumpTo').innerHTML='<option value="">방 고르기</option>'+Array.from({length:NF},(_,f)=>`<optgroup label="${f+1}층">${rooms.map((r,i)=>r.l===f&&!/cor|pass/.test(r.k)?`<option value="${i}">${r.n}${/^화장실$/.test(r.n)?' ('+r.b+')':''}</option>`:'').join('')}</optgroup>`).join(''); $('jumpTo').onchange=e=>{ if (e.target.value) { goRoom(+e.target.value); e.target.value=''; } };
let mf=-1; function dot() { const f=lastRoom?.l??(me.y>4?1:0); if (f!==mf) { mf=f; $('miniT').textContent=lastRoom?(f+1)+'층 평면도':'교정 지도'; $('miniS').innerHTML=`<rect class="p r" x="${SITE.x0}" y="${SITE.z0}" width="${SITE.x1-SITE.x0}" height="${SITE.z1-SITE.z0}"/><rect class="s" x="-6" y="20" width="71" height="41"/><rect class="c" x="-34" y="42" width="27" height="15"/><rect class="w" x="0" y="-7" width="9" height="7.6"/>`+outline(f)+rooms.filter(r=>r.l===f&&r.k!=='cor').map(r=>`<rect class="r ${CL(r.k)}" x="${r.x0}" y="${r.z0}" width="${r.x1-r.x0}" height="${r.z1-r.z0}"/>`).join('')+'<path id="arr" d="M0-4.6 3 3.4 0 1.8-3 3.4Z" fill="var(--hot)" stroke="var(--bg)" stroke-width=".7"/>'; } $('miniT').textContent=lastRoom?(f+1)+'층 평면도':'교정 지도'; $('arr').setAttribute('transform',`translate(${Math.max(-41,Math.min(71,me.x)).toFixed(2)} ${Math.max(-39,Math.min(65,me.z)).toFixed(2)}) rotate(${(-look.yaw*180/Math.PI).toFixed(1)})`); }

/* ---------- 그리기 ---------- */
function size() { const w=stage.clientWidth,h=stage.clientHeight; if (!w||!h) return; R.setSize(w,h); cam.aspect=w/h; cam.updateProjectionMatrix(); if (mode==='orbit'&&!moved) to(cutN===9?HOME:CUTV,true); dirty=true; } new ResizeObserver(size).observe(stage);
let last=performance.now();
function frame(t) { requestAnimationFrame(frame); const dt=Math.min(.05,(t-last)/1000); last=t;
  if (mode==='walk') { if (!$('plan').open&&!$('wear').open) walk(dt); dirty=true; } else { if (fly) { fly.t=Math.min(1,fly.t+dt/1.2); const k=fly.t<.5?4*fly.t**3:1-((-2*fly.t+2)**3)/2; cam.position.lerpVectors(fly.p0,fly.p,k); oc.target.lerpVectors(fly.a0,fly.at,k); if (fly.t===1) fly=null; dirty=true; } oc.update(); oc.target.y=Math.max(0,oc.target.y); if (dirty) AV.update(me.x,me.y,me.z,me.yaw,Math.atan2(cam.position.x-me.x,cam.position.z-me.z),sunD,lit,0,me.y); { const c=cam.position; if (c.y<H(c.x)+6) c.y=H(c.x)+6; } }
  if (!dirty) return; dirty=false; R.toneMappingExposure=.98+indoor*.12; scene.environmentIntensity=.36+indoor*.07; fill.intensity=1.25-.4*indoor+indoor*.6; fill.groundColor.setRGB(.434+.2*indoor,.371+.23*indoor,.27+.25*indoor); dome.position.copy(cam.position); R.render(scene,cam); }
walk(0); shG.visible=blob.visible=false; lastRoom=undefined; size(); setHour(+$('hour').value); cut(9); to(HOME,true); $('wait').hidden=true; window.ready=true;
window.seosin={ AV,PB,levels,THREE,scene,cam,R,me,look,keys,rooms,doors,solids,surfs,occs,groundAt,push,step,teleport,setMode,setHour,cut,oc,walk,roomAt,nearSolids,mark(){dirty=true;} };
requestAnimationFrame(frame);
