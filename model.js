// 전주서신중학교 모델. 단위 m, 원점 35.82884N 127.1167E, x=동, z=남, y=높이(서쪽 정문 앞 길 = 0)
// 항공사진(Esri)과 정문 안쪽 사진에서 잰 것: 건물·지붕·부지 배치, 층수, 외벽, 큰 계단, 정문 쪽 높이차
// 공식: 실 종류와 개수(학교 누리집). 추정: 방 위치, 실내 마감, 운동장 쪽 높이차, 사진에 안 나온 북쪽·동쪽·남쪽 벽
import * as THREE from 'three';
import { BLD, ROAD, PARK } from './context.js';

/* ---------- 바꾸기 쉬운 값 ---------- */
const ACCENT = ['#d9b27a','#e8a45c','#8dbb86','#86aed0','#e6c65f'];  // 층별 복도 띠 색
export const GF=1.95, FH=3.6, NF=5;                                  // 1층 바닥, 층고, 층수 (동쪽에서 보면 2층이 땅에 닿는다)
const CEIL=2.75, UP0=5.4, FIELD=4.3, COURT=3;                        // 천장고, 안뜰·남쪽 마당, 운동장, 농구장 높이
export const levelY = f => GF+f*FH;
export const SITE = { x0:-41.6, x1:71.4, z0:-39.2, z1:65.4 };
export const H = x => x<-160?-1.2:x<-45.5?-1.2*(-45.5-x)/114.5:x<75.7?(x+45.5)/24.24:x<300?5+(x-75.7)*.006:6.35;  // 동네 비탈: 서쪽 길 0m, 동쪽 길 5m
const inSite=(x,z)=>x>SITE.x0&&x<SITE.x1&&z>SITE.z0&&z<SITE.z1;

let seed=11; export const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

/* ---------- 충돌과 바닥 ---------- */
const CELL=4, solidG=new Map(), surfG=new Map(), occG=new Map();
export const solids=[], occs=[], surfs=[], rooms=[], doors=[];
function put(G,o) { for (let i=Math.floor(o.x0/CELL);i<=Math.floor(o.x1/CELL);i++) for (let j=Math.floor(o.z0/CELL);j<=Math.floor(o.z1/CELL);j++) { const k=i+','+j; G.has(k)?G.get(k).push(o):G.set(k,[o]); } }
const solid=(x0,x1,y0,y1,z0,z1)=>{ const o={x0,x1,y0,y1,z0,z1}; solids.push(o); put(solidG,o); return o; };
const occ=(x0,x1,y0,y1,z0,z1)=>{ const o={x0,x1,y0,y1,z0,z1}; occs.push(o); put(occG,o); };
const surf=(x0,x1,z0,z1,y,y2=y,ax='')=>{ const o={x0,x1,z0,z1,y,y2,ax}; surfs.push(o); put(surfG,o); };  // ax: 'x'|'z' 방향으로 y→y2
const near=(G,x,z,r)=>{ const S=new Set(); for (let i=Math.floor((x-r)/CELL);i<=Math.floor((x+r)/CELL);i++) for (let j=Math.floor((z-r)/CELL);j<=Math.floor((z+r)/CELL);j++) for (const o of G.get(i+','+j)??[]) S.add(o); return S; };
export const nearSolids=(x,z,r)=>near(solidG,x,z,r), nearOcc=(x,z,r)=>near(occG,x,z,r);
export function groundAt(x,z,y) { // 발 높이 y에서 디딜 수 있는 가장 높은 바닥
  let best=inSite(x,z)?-3:H(x)+.03; for (const s of surfG.get(Math.floor(x/CELL)+','+Math.floor(z/CELL))??[]) { if (x<s.x0||x>s.x1||z<s.z0||z>s.z1) continue;
    const h=s.ax?s.y+(s.y2-s.y)*(s.ax==='x'?(x-s.x0)/(s.x1-s.x0):(z-s.z0)/(s.z1-s.z0)):s.y; if (h<=y+.42&&h>best) best=h; }
  return best;
}
export function roomAt(x,z,y) { return rooms.find(r=>x>=r.x0&&x<=r.x1&&z>=r.z0&&z<=r.z1&&y>=r.y-.4&&y<r.y+r.h-.4); }

/* ---------- 재질 ---------- */
function tex(size,mx,my,paint,h=size) { const c=document.createElement('canvas'); c.width=size; c.height=h; paint(c.getContext('2d'),size,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.userData={mx,my}; return t; }
const noise=(g,w,h,n,a,r=2)=>{ for (let i=0;i<n;i++) { g.fillStyle=rnd()>.5?`rgba(255,255,255,${a*rnd()})`:`rgba(0,0,0,${a*rnd()})`; const s=.6+rnd()*r; g.fillRect(rnd()*w,rnd()*h,s,s); } };
const fillN=(c,n,a,r)=>(g,w,h)=>{ g.fillStyle=c; g.fillRect(0,0,w,h); noise(g,w,h,n,a,r); };
const tiles=(c,nx,ny,line,a=.05,n=5000)=>(g,w,h)=>{ fillN(c,n,a)(g,w,h); for (let i=0;i<nx;i++) for (let j=0;j<ny;j++) { g.fillStyle=`rgba(${rnd()>.5?'255,255,255':'0,0,0'},${rnd()*.05})`; g.fillRect(i*w/nx,j*h/ny,w/nx,h/ny); } g.strokeStyle=line; g.lineWidth=Math.max(1,w/256); g.beginPath(); for (let i=0;i<=nx;i++) { g.moveTo(i*w/nx,0); g.lineTo(i*w/nx,h); } for (let j=0;j<=ny;j++) { g.moveTo(0,j*h/ny); g.lineTo(w,j*h/ny); } g.stroke(); };
const brick=(cs,mortar)=>(g,s)=>{ g.fillStyle=mortar; g.fillRect(0,0,s,s); const R=16,C=6,h=s/R,w=s/C; for (let r=0;r<R;r++) for (let c=0;c<C;c++) { g.fillStyle=cs[rnd()*cs.length|0]; const x=c*w+(r%2)*w/2; g.fillRect(x+1.5,r*h+1.5,w-3,h-3); if (x+w>s) g.fillRect(x-s+1.5,r*h+1.5,w-3,h-3); } noise(g,s,s,6000,.12); };
const wallPaint=acc=>(g,w,h)=>{ // 한 층(3.3m)이 한 무늬: 걸레받이, 색 띠, 천장·바닥 쪽 그늘
  const Y=m=>h-m/FH*h; g.fillStyle='#f1ede2'; g.fillRect(0,0,w,h); g.fillStyle=acc; g.globalAlpha=.5; g.fillRect(0,Y(1.15),w,h); g.globalAlpha=1; g.fillStyle=acc; g.fillRect(0,Y(1.2),w,Y(1.15)-Y(1.2)); g.fillStyle='#6d6257'; g.fillRect(0,Y(.1),w,h);
  noise(g,w,h,9000,.035,3); let d=g.createLinearGradient(0,Y(2.72),0,Y(2.1)); d.addColorStop(0,'rgba(40,34,28,.24)'); d.addColorStop(1,'rgba(40,34,28,0)'); g.fillStyle=d; g.fillRect(0,0,w,Y(2.1)); d=g.createLinearGradient(0,Y(0),0,Y(.55)); d.addColorStop(0,'rgba(30,24,20,.34)'); d.addColorStop(1,'rgba(30,24,20,0)'); g.fillStyle=d; g.fillRect(0,Y(.55),w,h); };
const S=(c,r=.85,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x}), T=(t,r=.85,x={})=>S(0xffffff,r,0,{map:t,...x});
function leafCard(cols) { return tex(256,1,1,(g,s)=>{ g.clearRect(0,0,s,s); for (let i=0;i<120;i++) { const a=rnd()*6.28,r=Math.sqrt(rnd())*s*.42; g.save(); g.translate(s/2+Math.cos(a)*r,s/2+Math.sin(a)*r); g.rotate(rnd()*6.28); g.fillStyle=cols[rnd()*cols.length|0]; g.beginPath(); g.ellipse(0,0,s*.052,s*.028,0,0,6.3); g.fill(); g.restore(); } }); }
function materials() {
  const M={
    tileW:T(tex(512,2.4,3.6,tiles('#e8e5dc',2,4,'rgba(120,116,104,.55)',.03,3000)),.55), tileC:T(tex(512,3,3.6,tiles('#e3d9bf',2,3,'rgba(150,135,100,.4)',.04,4000)),.75), tileB:T(tex(512,2.4,3.6,tiles('#5488b4',2,5,'rgba(215,230,242,.85)',.05,2000)),.25,{envMapIntensity:1.3}),
    tilepod:T(tex(512,2.6,7.2,(g,w,h)=>{ const Y=m=>h-m/7.2*h; g.fillStyle='#d2cab6'; g.fillRect(0,0,w,h); g.fillStyle='#bfa18f'; g.fillRect(0,Y(4.3),w,h); g.fillStyle='#b3b1ab'; g.fillRect(0,Y(1.6),w,h); noise(g,w,h,14000,.07,2); g.strokeStyle='rgba(90,80,70,.28)'; g.lineWidth=1.5; g.beginPath(); for (let i=0;i<2;i++) { g.moveTo(i*w/2,0); g.lineTo(i*w/2,h); } for (let m=0;m<7.2;m+=.9) { g.moveTo(0,Y(m)); g.lineTo(w,Y(m)); } g.stroke(); },1024),.6),
    granG:T(tex(256,1.8,.9,tiles('#aeaca6',2,1,'#8f8d87',.13,7000)),.5), granP:T(tex(256,1.8,.9,tiles('#b79a8b',2,1,'#94796c',.13,7000)),.45), brickG:T(tex(512,1.5,1.2,brick(['#737178','#7d7a80','#69676e','#87848b'],'#99979a')),.85), brickB:T(tex(512,1.5,1.2,brick(['#6b4338','#77493c','#5f3a31','#7d5244'],'#8d7468')),.9), brick:T(tex(512,1.5,1.2,brick(['#a4553c','#b0624a','#98503a','#ab5c40'],'#c9bcae')),.9),
    stucco:T(tex(256,3,3,fillN('#cdbd9f',5000,.07)),.95), band:S(0xf3f0e6,.7), ochre:S(0xc9a678,.75), dmetal:T(tex(256,1.6,3.6,(g,w,h)=>{ g.fillStyle='#5f584d'; g.fillRect(0,0,w,h); g.fillStyle='rgba(0,0,0,.32)'; for (let i=0;i<4;i++) g.fillRect(i*w/4,0,2,h); }),.5,{metalness:.25}),
    pRed:S(0xb5432f,.5), pOrg:S(0xd9642c,.5), pYel:S(0xe9b61f,.5), pGold:S(0xb0925a,.5,.15), pSil:S(0xb9bdc4,.45,.25), blueT:S(0x4682bd,.5,.2), blueR:S(0x3aa3dc,.45,.2), frameG:S(0x2f5a4c,.45,.2), frameB:S(0x2c5aa0,.45,.1),
    polyB:S(0x2b4a92,.2,.1,{transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}), polyG:S(0x149c78,.2,0,{transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}), ret:T(tex(256,3,3,fillN('#d6d3ca',4000,.09)),.95),
    plz:T(tex(1024,9.6,9.6,(g,s)=>{ for (let i=0;i<4;i++) for (let j=0;j<4;j++) for (let a=0;a<20;a++) for (let b=0;b<10;b++) { const red=(i+j)%2, k=rnd(); g.fillStyle=red?`hsl(${350+k*14} ${15+k*7}% ${31+k*8}%)`:`hsl(${20+k*14} 6% ${39+k*10}%)`; const c=s/4; g.fillRect(i*c+b*c/10+(a%2)*c/40,j*c+a*c/20,c/10-1.6,c/20-1.6); } },1024),.95), pavG:T(tex(1024,5,5,(g,s)=>{ g.fillStyle='#4f4f54'; g.fillRect(0,0,s,s); for (let a=0;a<36;a++) for (let b=0;b<18;b++) { const k=rnd(); g.fillStyle=k>.985?'#3c3c42':`hsl(230 3% ${42+k*10}%)`; g.fillRect(b*s/18+(a%2)*s/36,a*s/36,s/18-2,s/36-2); } }),.95),
    turf:S(0x5f9f72,.9), rTeal:T(tex(256,7,7,fillN('#44707f',4000,.12)),.7), rGrey:T(tex(256,7,7,fillN('#8d9089',4000,.12)),.85), rBlue:T(tex(256,1.6,1.6,(g,w,h)=>{ g.fillStyle='#2b62d6'; g.fillRect(0,0,w,h); g.fillStyle='rgba(10,25,90,.35)'; for (let i=0;i<4;i++) g.fillRect(i*w/4,0,3,h); }),.45), courtO:S(0x8577a6,.8), courtI:S(0x4b3866,.8), orange:S(0xe07a4c,.8),
    frame:S(0xf3f3f0,.45,.1), frameD:S(0x6d747a,.4,.5), glass:S(0x9fc3cf,.04,.1,{transparent:true,opacity:.26,depthWrite:false,envMapIntensity:2.2}), mirror:S(0xdfe8ea,.02,1,{envMapIntensity:1.4}),
    corr:T(tex(512,2,2,(g,w,h)=>{ g.fillStyle='#b9b1a2'; g.fillRect(0,0,w,h); for (let i=0;i<7000;i++) { g.fillStyle=['#8f877a','#d9d2c4','#6f695f','#c9b79a','#efe9dc'][rnd()*5|0]; const s=1+rnd()*4; g.fillRect(rnd()*w,rnd()*h,s,s*(.5+rnd())); } g.strokeStyle='#8a7446'; g.lineWidth=2.5; g.strokeRect(0,0,w,h); g.beginPath(); g.moveTo(w/2,0); g.lineTo(w/2,h); g.moveTo(0,h/2); g.lineTo(w,h/2); g.stroke(); }),.32,{envMapIntensity:.6}),
    wood:T(tex(512,2.4,1.2,(g,w,h)=>{ for (let j=0;j<8;j++) for (let i=0;i<3;i++) { const k=rnd(); g.fillStyle=`hsl(${29+k*5} ${40+k*8}% ${56+k*9}%)`; const x=((i+(j%3)/3)*w/3)%w; g.fillRect(x,j*h/8,w/3,h/8); g.fillRect(x-w,j*h/8,w/3,h/8); g.fillStyle='rgba(70,40,20,.45)'; g.fillRect(x,j*h/8,1.5,h/8); g.fillRect(0,j*h/8,w,1.5); } for (let i=0;i<900;i++) { g.fillStyle=`rgba(80,45,20,${rnd()*.12})`; g.fillRect(rnd()*w,rnd()*h,20+rnd()*70,1); } },256),.42,{envMapIntensity:.5}),
    gymfloor:T(tex(512,2.4,1.2,(g,w,h)=>{ for (let j=0;j<16;j++) { const k=rnd(); g.fillStyle=`hsl(${32+k*4} 55% ${60+k*7}%)`; g.fillRect(0,j*h/16,w,h/16); g.fillStyle='rgba(90,55,20,.35)'; g.fillRect(0,j*h/16,w,1); g.fillRect(rnd()*w,j*h/16,1.5,h/16); } },256),.28),
    vinyl:T(tex(256,1.8,1.8,tiles('#cfd3cd',3,3,'#aeb3ac',.05)),.45), wet:T(tex(256,1.2,1.2,tiles('#9aa7ab',6,6,'#d6dcdc',.05)),.35), roofm:S(0x3f6f9e,.4,.45), wetwall:T(tex(256,1.2,1.2,tiles('#eef2f0',6,6,'#c2cbc9',.03)),.3), redfloor:T(tex(256,2,2,fillN('#a8604a',3000,.1)),.8),
    ceil:T(tex(256,1.2,1.2,(g,w,h)=>{ tiles('#efeee8',4,2,'#c9c7bf',.02,500)(g,w,h); g.fillStyle='rgba(80,80,75,.35)'; for (let i=0;i<700;i++) g.fillRect(rnd()*w,rnd()*h,1.3,1.3); }),.95,{emissive:0xfff6e6,emissiveIntensity:.3}), light:S(0xffffff,.6,0,{emissive:0xfff8ea,emissiveIntensity:1.5}), conc:T(tex(256,3,3,fillN('#bdbab2',5000,.1)),.95), plain:S(0xeeeae0,.9), metal:S(0xc4c9cc,.35,.7), rail:S(0x6e4a32,.6), dark:S(0x33363a,.6), white:S(0xf5f5f1,.7),
    sand:T(tex(512,9,9,fillN('#d2b98d',14000,.13,3)),1), asphalt:T(tex(512,6,6,fillN('#77787a',14000,.17)),.95), road:S(0x6f7173,.95), paver:T(tex(512,1.6,1.6,(g,s)=>brick(['#b9a898','#c3b2a0','#ad9d8e','#bb9f8b'],'#8f8579')(g,s)),.92), grass:T(tex(512,5,5,fillN('#7d9350',16000,.2,3)),1), ground:S(0xb2ada0,1), court:S(0x3c7d63,.8), court2:S(0xb35a41,.8), line:S(0xf6f4ec,.8), fence:S(0x3f7f5a,.5,.3), soil:S(0x7b6048,1), trunk:S(0x6b5342,1), hedge:T(tex(256,1.1,1.1,(g,s)=>{ g.fillStyle='#4a6b34'; g.fillRect(0,0,s,s); for (let i=0;i<1800;i++) { g.fillStyle=['#5f8541','#38552a','#74984c','#2f4a24'][rnd()*4|0]; g.beginPath(); g.ellipse(rnd()*s,rnd()*s,5,2.6,rnd()*3,0,6.3); g.fill(); } }),1),
    props:S(0xffffff,.62,0,{vertexColors:true}), house:T(tex(512,6.4,6,(g,s)=>{ g.fillStyle='#fff'; g.fillRect(0,0,s,s); noise(g,s,s,4000,.05); for (let i=0;i<2;i++) for (let j=0;j<2;j++) { const x=i*s/2+s*.1,y=j*s/2+s*.12; g.fillStyle='#e7e5df'; g.fillRect(x-6,y-6,s*.3+12,s*.22+12); g.fillStyle=['#5b6c78','#6c7d88','#4c5b66','#7a8a92'][i*2+j]; g.fillRect(x,y,s*.3,s*.22); g.fillStyle='#dcdad4'; g.fillRect(x+s*.147,y,s*.008,s*.22); } }),.9,{vertexColors:true}), hroof:S(0xffffff,.95,0,{vertexColors:true}),
  };
  ACCENT.forEach((c,i)=>M['wall'+i]=T(tex(256,4,FH,wallPaint(c),512),.88));
  M.glass.name='glass'; return M;
}

/* ---------- 도형 모음 ---------- */
const NOR=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
class Part {
  constructor(name) { this.name=name; this.b={}; }
  buf(m) { return this.b[m]??={p:[],n:[],c:[],i:[]}; }
  box(m,x0,x1,y0,y1,z0,z1,skip='') {
    const B=this.buf(m), V=[[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]]];
    V.forEach((q,f)=>{ if (skip.includes(f)) return; const k=B.p.length/3; for (const v of q) { B.p.push(...v); B.n.push(...NOR[f]); } B.i.push(k,k+1,k+2,k,k+2,k+3); }); return this;
  }
  add(m,g,mat4,col) { g=g.clone(); if (mat4) g.applyMatrix4(mat4); const B=this.buf(m),k=B.p.length/3,P=g.attributes.position; B.p.push(...P.array); B.n.push(...g.attributes.normal.array); if (col) for (let i=0;i<P.count;i++) B.c.push(col.r,col.g,col.b); if (g.index) for (const i of g.index.array) B.i.push(i+k); else for (let i=0;i<P.count;i++) B.i.push(i+k); return this; }
  quad(m,a,b,c,d) { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c,...d],3)); g.setIndex([0,1,2,0,2,3]); g.computeVertexNormals(); return this.add(m,g); }
  shape(m,pts,y) { return this.add(m,new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])))).rotateX(-Math.PI/2),new THREE.Matrix4().makeTranslation(0,y,0)); }
  seg(m,[ax,az],[bx,bz],y0,y1,t=.3) { const L=Math.hypot(bx-ax,bz-az); return this.add(m,new THREE.BoxGeometry(L+t*.35,y1-y0,t),new THREE.Matrix4().makeRotationY(-Math.atan2(bz-az,bx-ax)).setPosition((ax+bx)/2,(y0+y1)/2,(az+bz)/2)); }
  cyl(m,x,y,z,r,h,r2=r,n=12) { return this.add(m,new THREE.CylinderGeometry(r2,r,h,n),new THREE.Matrix4().makeTranslation(x,y+h/2,z)); }
  bar(m,a,b,t) { const A=new THREE.Vector3(...a),D=new THREE.Vector3(...b).sub(A),L=D.length(); return this.add(m,new THREE.BoxGeometry(t,L,t),new THREE.Matrix4().compose(A.addScaledVector(D,.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),D.clone().normalize()),new THREE.Vector3(1,1,1))); }
  build(M,noCast=/^(glass|sand|asphalt|road|paver|grass|ground|line|court|light|gymfloor|corr|wood|vinyl|poly|plz|pavG|turf|courtO|courtI|orange)/) {
    const G=new THREE.Group(); G.name=this.name;
    for (const m in this.b) { const B=this.b[m],g=new THREE.BufferGeometry(),u=M[m].map?.userData; g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3)); if (B.c.length) g.setAttribute('color',new THREE.Float32BufferAttribute(B.c,3)); g.setIndex(B.i);
      if (u) { const t=[]; for (let i=0;i<B.p.length;i+=3) { const X=Math.abs(B.n[i]),Y=Math.abs(B.n[i+1]),Z=Math.abs(B.n[i+2]),h=(B.p[i+1]-(/^wall|tile/.test(m)?GF:0))/u.my; Y>=X&&Y>=Z?t.push(B.p[i]/u.mx,B.p[i+2]/u.my):X>Z?t.push(B.p[i+2]/u.mx,h):t.push(B.p[i]/u.mx,h); } g.setAttribute('uv',new THREE.Float32BufferAttribute(t,2)); }
      const o=new THREE.Mesh(g,M[m]); o.name=this.name+':'+m; o.castShadow=!noCast.test(m); o.receiveShadow=m!=='glass'; if (m==='glass') o.renderOrder=2; G.add(o); }
    return G;
  }
}
// 방 좌표계: u=복도 방향, v=복도에서 방 안쪽. k: v가 향하는 쪽 0 남, 1 동, 2 북, 3 서
class Frame { constructor(ox,oz,k=0) { Object.assign(this,{ox,oz,k}); this.rot=[0,Math.PI/2,Math.PI,-Math.PI/2][k]; }
  at(u,v) { const {ox,oz,k}=this; return k===1?[ox+v,oz-u]:k===2?[ox-u,oz-v]:k===3?[ox-v,oz+u]:[ox+u,oz+v]; }
  r(u0,u1,v0,v1) { const a=this.at(u0,v0),b=this.at(u1,v1); return [Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])]; }
  sub(u,v) { const [x,z]=this.at(u,v); return new Frame(x,z,this.k); } }

/* ---------- 층별 묶음 ---------- */
export const levels=Array.from({length:NF},(_,i)=>({ body:new Part('층'+(i+1)), ceil:new Part('천장'+(i+1)), inst:{} }));
const roof=new Part('지붕'), site=new Part('교정');
const bx=(L,F,m,u0,u1,v0,v1,y0,y1,skip)=>{ const [a,b,c,d]=F.r(u0,u1,v0,v1); L.body.box(m,a,b,y0,y1,c,d,skip); return [a,b,c,d]; };

/* ---------- 가구 (꼭짓점 색 상자) ---------- */
const PR={}, W1=0xc99a63,W2=0xe3c08a,MT=0x8f979c,DK=0x34383c,WH=0xf1f1ec,GR=0x3f6b57,BL=0x3f6fa8;
PR.desk=[[W2,0,.7,0,.45,.03,.65],[MT,0,.58,0,.4,.11,.58],[MT,-.19,0,-.28,.03,.7,.03],[MT,.19,0,-.28,.03,.7,.03],[MT,-.19,0,.28,.03,.7,.03],[MT,.19,0,.28,.03,.7,.03],[W2,.5,.42,0,.38,.03,.39],[W2,.69,.62,0,.025,.2,.38],[MT,.34,0,-.17,.025,.42,.025],[MT,.34,0,.17,.025,.42,.025],[MT,.67,0,-.17,.025,.82,.025],[MT,.67,0,.17,.025,.82,.025]];
PR.podium=[[W1,0,0,0,.5,1.02,.75],[W2,0,1.02,0,.6,.04,.9]];
PR.tdesk=[[W2,0,.71,0,.7,.03,1.35],[MT,0,.1,-.6,.6,.6,.06],[MT,.05,.05,.45,.55,.65,.38],[DK,-.15,.86,0,.03,.34,.56],[DK,-.15,.74,0,.18,.13,.1],[WH,.12,.74,0,.14,.02,.42],[BL,.75,.42,0,.46,.08,.46],[BL,.97,.55,0,.06,.5,.42],[DK,.75,.05,0,.08,.38,.08],[DK,.75,.03,0,.5,.05,.08],[DK,.75,.03,0,.08,.05,.5],[0xe5dfcf,-.22,.74,.5,.22,.26,.3]];
PR.locker=[[0xe8dfca,0,0,0,.42,1.05,1.2],...[-.4,0,.4].flatMap(z=>[.06,.4,.74].map(y=>[[0xd8a25a,0xe2b673,0xcf9850][((z*10+y*10)|0)%3&3]||0xd8a25a,-.215,y,z,.02,.29,.36]))];
PR.shoe=[[0xd9d3c4,0,0,0,1.8,1.05,.34],...[-.72,-.36,0,.36,.72].flatMap(x=>[.06,.38,.7].map(y=>[0x8d8577,x,y,.165,.32,.26,.02]))];
PR.shelf=[[0x9a6b42,0,0,0,1.8,2,.04],[0x9a6b42,-.89,0,0,.03,2,.42],[0x9a6b42,.89,0,0,.03,2,.42],...[.04,.44,.84,1.24,1.64].flatMap((y,j)=>[[0xb58253,0,y,0,1.8,.03,.42],...Array.from({length:11},(_,i)=>[[0xb8443c,0x3f6fa8,0xe0b64a,0x4f8a5b,0xe9e4d6,0x7b4f8c][(i*5+j*3)%6],-.8+i*.16,y+.03,0,.12,.24+((i*7+j)%4)*.025,.34])])];
PR.table=[[W2,0,.72,0,1.8,.04,.9],[MT,-.8,0,-.35,.05,.72,.05],[MT,.8,0,-.35,.05,.72,.05],[MT,-.8,0,.35,.05,.72,.05],[MT,.8,0,.35,.05,.72,.05]];
PR.chair=[[BL,0,.42,0,.42,.05,.42],[BL,.2,.5,0,.04,.38,.42],[MT,-.17,0,-.17,.03,.42,.03],[MT,.17,0,-.17,.03,.42,.03],[MT,-.17,0,.17,.03,.42,.03],[MT,.17,0,.17,.03,.42,.03]];
PR.lab=[[0x2f3d44,0,.82,0,2.4,.05,1.1],[0xb9c2c0,0,0,0,2.1,.82,.8],[0xdfe6e6,0,.87,0,.5,.02,.36],[MT,.18,.87,0,.03,.26,.03],...[-.8,0,.8].flatMap(x=>[-.8,.8].flatMap(z=>[[W1,x,.44,z,.32,.04,.32],[MT,x,0,z,.06,.44,.06]]))];
PR.cook=[[0xd9dedd,0,.84,0,2.2,.05,.9],[0xf0ece2,0,0,0,2.1,.84,.8],[DK,-.5,.89,0,.6,.03,.5],[0x9ba3a5,.55,.89,0,.55,.02,.42],[MT,.55,.89,-.25,.03,.28,.03]];
PR.piano=[[0x17181a,0,0,.18,1.5,1.2,.4],[0x17181a,0,.62,-.14,1.5,.1,.32],[WH,0,.72,-.16,1.36,.02,.2],[0x26272a,0,0,-.72,.7,.46,.34]];
PR.pc=[[0xe9e6de,0,.71,0,.65,.03,1.15],[MT,0,0,-.54,.6,.71,.04],[MT,0,0,.54,.6,.71,.04],[DK,-.16,.86,0,.03,.33,.54],[DK,-.16,.74,0,.18,.13,.1],[DK,.1,.74,0,.14,.02,.42],[0x2d2f33,.0,.05,.4,.42,.42,.18],[0x4a7f9e,.65,.43,0,.44,.06,.44],[0x4a7f9e,.86,.55,0,.05,.42,.42],[DK,.65,.03,0,.42,.4,.06]];
PR.cafe=[[0xf0ede4,0,.72,0,1.8,.04,.8],[MT,-.7,0,0,.06,.72,.5],[MT,.7,0,0,.06,.72,.5],...[-.65,-.0,.65].flatMap(x=>[-.62,.62].flatMap(z=>[[0xe08a3c,x,.43,z,.34,.04,.34],[MT,x,0,z,.05,.43,.05]]))];
PR.bed=[[WH,0,.42,0,.95,.16,1.95],[MT,0,.3,0,.95,.12,1.95],[0xa9c7d8,0,.58,.3,.97,.05,1.3],[WH,0,.58,-.75,.6,.1,.34],[MT,-.42,0,-.9,.05,.9,.05],[MT,.42,0,-.9,.05,.9,.05],[MT,-.42,0,.9,.05,.4,.05],[MT,.42,0,.9,.05,.4,.05]];
PR.sofa=[[0x6b4a38,0,.12,0,1.9,.3,.8],[0x6b4a38,0,.42,.32,1.9,.42,.18],[0x5d3f30,-.9,.12,0,.16,.5,.8],[0x5d3f30,.9,.12,0,.16,.5,.8]];
PR.cabinet=[[0xd5d8d4,0,0,0,.9,1.85,.42],[0xb5bab6,0,.05,.212,.02,1.75,.01],[DK,-.06,.95,.22,.02,.14,.02],[DK,.06,.95,.22,.02,.14,.02]];
PR.plant=[[0xb96b4a,0,0,0,.36,.36,.36],[0x4f7d3f,0,.5,0,.5,.5,.5],[0x5f9049,.05,.9,.02,.36,.4,.36],[0x6b5342,0,.36,0,.05,.3,.05]];
PR.stool=[[W1,0,.44,0,.34,.05,.34],[MT,0,0,0,.07,.44,.07]];
PR.easel=[[W1,-.3,0,0,.04,1.5,.04],[W1,.3,0,0,.04,1.5,.04],[WH,0,.75,.04,.62,.8,.03],[W1,0,.7,.05,.7,.04,.1]];
PR.basin=[[0xe6e9e6,0,.72,0,.62,.14,.46],[0xd2d6d2,0,0,.05,.18,.72,.2],[MT,0,.86,.14,.03,.16,.03]];
PR.wc=[[WH,0,0,.05,.36,.4,.5],[WH,0,.4,.3,.38,.38,.16],[0xe9e9e4,0,.4,.02,.38,.03,.44]];
PR.urinal=[[WH,0,.45,0,.34,.62,.28],[0xd9dedc,0,.55,-.14,.24,.4,.02],[MT,0,1.12,.08,.05,.16,.05]];
PR.mic=[[0x8a5a3a,0,0,0,.8,1.1,.5],[0x9b6b48,0,1.1,0,.9,.04,.6],[DK,.1,1.14,0,.02,.22,.02]];
PR.drum=[[0xb03a33,0,.15,0,.6,.5,.5],[0xd9b45a,.55,.85,.2,.4,.02,.4],[0xd9b45a,-.55,.85,.2,.4,.02,.4],[MT,.55,0,.2,.03,.85,.03],[MT,-.55,0,.2,.03,.85,.03],[WH,-.35,.5,-.35,.34,.16,.34]];
PR.bench=[[W1,0,.42,0,1.8,.06,.42],[DK,-.7,0,0,.08,.42,.36],[DK,.7,0,0,.08,.42,.36]];
PR.car=[[0xffffff,0,.32,0,1.78,.5,4.3],[0x2b3238,0,.82,.15,1.55,.5,2.3],[0xffffff,0,1.3,.2,1.4,.05,1.8],[0x1c1d1f,-.8,0,1.35,.22,.64,.64],[0x1c1d1f,.8,0,1.35,.22,.64,.64],[0x1c1d1f,-.8,0,-1.35,.22,.64,.64],[0x1c1d1f,.8,0,-1.35,.22,.64,.64],[0xf6efd2,-.62,.55,-2.15,.36,.14,.03],[0xf6efd2,.62,.55,-2.15,.36,.14,.03],[0xb3282d,-.65,.6,2.15,.36,.13,.03],[0xb3282d,.65,.6,2.15,.36,.13,.03]];
export const PB={}; for (const k in PR) { const b=[9,-9,0,9,-9]; for (const [,x,y,z,w,h,d] of PR[k]) { b[0]=Math.min(b[0],x-w/2); b[1]=Math.max(b[1],x+w/2); b[2]=Math.max(b[2],y+h); b[3]=Math.min(b[3],z-d/2); b[4]=Math.max(b[4],z+d/2); } PB[k]=b; }
function prop(L,F,type,u,v,y,q=0,col=true) { // q: 90도 회전 수
  const [x,z]=F.at(u,v), a=F.rot+q*Math.PI/2; (L.inst[type]??=[]).push([x,y,z,a]);
  if (!col) return; const b=PB[type],c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a)),X=[],Z=[]; for (const px of [b[0],b[1]]) for (const pz of [b[3],b[4]]) { X.push(x+px*c+pz*s); Z.push(z-px*s+pz*c); }
  solid(Math.min(...X),Math.max(...X),y,y+Math.max(b[2],.8),Math.min(...Z),Math.max(...Z));
}

/* ---------- 글자판 ---------- */
const AT={ c:document.createElement('canvas'), n:0, map:new Map() }; AT.c.width=2048; AT.c.height=2048; const ag=AT.c.getContext('2d'); ag.fillStyle='#fff'; ag.fillRect(0,0,2048,2048);
const FONT='"IBM Plex Sans KR","Apple SD Gothic Neo","Noto Sans CJK KR","Malgun Gothic",sans-serif';
function cell(t,acc) { const id=t+acc; if (AT.map.has(id)) return AT.map.get(id); const i=AT.n++,x=i%8*256,y=(i>>3)*64; ag.fillStyle='#fbfaf5'; ag.fillRect(x,y,256,64); ag.fillStyle=acc; ag.fillRect(x,y,256,9); ag.fillRect(x,y+57,256,7); ag.fillStyle='#22282e'; ag.font=`600 ${t.length>7?28:34}px ${FONT}`; ag.textAlign='center'; ag.textBaseline='middle'; ag.fillText(t,x+128,y+34,240); const r=[x/2048,1-(y+64)/2048,(x+256)/2048,1-y/2048]; AT.map.set(id,r); return r; }
const signQ=[]; // [level, 중심, 가로방향, 크기, uv]
function sign(l,t,x,y,z,nx,nz,w=.62,h=.155,acc='#33508c') { signQ.push([l,x,y,z,nx,nz,w,h,cell(t,acc)]); }
function signMesh(l,mat) { const p=[],n=[],u=[],ix=[]; for (const [L,x,y,z,nx,nz,w,h,r] of signQ) { if (L!==l) continue; const k=p.length/3,dx=nz*w/2,dz=-nx*w/2; p.push(x-dx,y-h/2,z-dz,x+dx,y-h/2,z+dz,x+dx,y+h/2,z+dz,x-dx,y+h/2,z-dz); for (let i=0;i<4;i++) n.push(nx,0,nz); u.push(r[0],r[1],r[2],r[1],r[2],r[3],r[0],r[3]); ix.push(k,k+1,k+2,k,k+2,k+3); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(ix); return new THREE.Mesh(g,mat); }
function plane(par,w,h,x,y,z,ry,px,paint,opt={}) { const c=document.createElement('canvas'); c.width=Math.round(w*px); c.height=Math.round(h*px); paint(c.getContext('2d'),c.width,c.height); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),S(0xffffff,opt.r??.8,0,{map:t,transparent:!!opt.t,alphaTest:opt.t?.3:0})); m.position.set(x,y,z); m.rotation.y=ry; m.receiveShadow=true; par.add(m); return m; }

/* ---------- 벽 ---------- */
// ops: [시작, 끝, 아래, 위, 종류]  종류: win 바깥창, hi 복도 고창, door 미닫이, gdoor 유리문, open 통로
function wall(l,F,dir,c,t,a,b,y,h,mat,ops=[],{col=true,fit=true,o=true}={}) {
  const L=levels[l], put1=(p,q,y0,y1)=>{ if (q-p<.005||y1-y0<.005) return; const R=dir==='u'?[p,q,c-t/2,c+t/2]:[c-t/2,c+t/2,p,q]; const [x0,x1,z0,z1]=bx(L,F,mat,...R,y0,y1); if (col&&y0<y+1.7) solid(x0,x1,y0,y1,z0,z1); if (o) occ(x0,x1,y0,y1,z0,z1); };
  let s=a; for (const [p,q,lo,hi,k,fm] of [...ops].sort((m,n)=>m[0]-n[0])) { put1(s,p,y,y+h); put1(p,q,y,y+lo); put1(p,q,y+hi,y+h); s=q; if (fit) fitting(l,F,dir,c,t,p,q,y+lo,y+hi,k,col,fm); }
  put1(s,b,y,y+h);
}
function fitting(l,F,dir,c,t,p,q,y0,y1,k,col,fm='frame') {
  const L=levels[l], B=(m,a,b,d0,d1,e0,e1)=>dir==='u'?bx(L,F,m,a,b,c+d0,c+d1,e0,e1):bx(L,F,m,c+d0,c+d1,a,b,e0,e1), W=q-p;
  if (k==='win'||k==='hi') { const f=.05,n=Math.max(2,Math.round(W/1.05)),m=fm; B(m,p,q,-.05,.05,y0,y0+f); B(m,p,q,-.05,.05,y1-f,y1); for (let i=0;i<=n;i++) { const x=p+(W-f)*i/n; B(m,x,x+f,-.04,.04,y0,y1); } if (k==='win'&&y1-y0>1.2) B(m,p,q,-.035,.035,y0+(y1-y0)*.68,y0+(y1-y0)*.68+f); B('glass',p+f,q-f,-.008,.008,y0+f,y1-f);
    if (col) { const R=dir==='u'?F.r(p,q,c-.06,c+.06):F.r(c-.06,c+.06,p,q); solid(R[0],R[1],y0,y1,R[2],R[3]); put(occG,{x0:R[0],x1:R[1],y0,y1,z0:R[2],z1:R[3]}); } }
  if (k==='door'||k==='gdoor') { const f=.05,m=k==='door'?'rail':'frameD'; B(m,p-f,p,-t/2-.02,t/2+.02,y0,y1+f); B(m,q,q+f,-t/2-.02,t/2+.02,y0,y1+f); B(m,p,q,-t/2-.02,t/2+.02,y1,y1+f);
    const side=k==='door'?t/2+.045:0, n=k==='door'?1:2; for (let i=0;i<n;i++) { const w=W/n, mid=p+w*(i+.5), dirn=n===1?(F.flip&&F.flip(p)?-1:1):(i?1:-1), [x,z]=dir==='u'?F.at(mid,c+side):F.at(c+side,mid), [x2,z2]=dir==='u'?F.at(mid+dirn*(w-.08),c+side):F.at(c+side,mid+dirn*(w-.08)); doors.push({ l,k,x,z,dx:x2-x,dz:z2-z,y:y0,w,h:y1-y0,rot:Math.abs(x2-x)>Math.abs(z2-z)?0:Math.PI/2,t:0 }); } }
}
const winOps=(a,b,lo,hi,want=2.85,m=.42)=>{ const n=Math.max(1,Math.round((b-a)/want)),w=(b-a)/n; return Array.from({length:n},(_,i)=>[a+i*w+m/2,a+(i+1)*w-m/2,lo,hi,'win']); };
function ext(l,F,dir,c,sg,a,b,ops,skin,pad=0,y=levelY(l),h=FH,inn='wall'+l) { wall(l,F,dir,c+sg*.1,.2,a,b,y,h,inn,ops); wall(l,F,dir,c+sg*.25,.1,a-pad,b+pad,y,h,skin,ops,{col:false,fit:false,o:false});
  const L=levels[l],B=(m,p,q,d0,d1,y0,y1)=>{ const v0=c+sg*d0,v1=c+sg*d1,lo=Math.min(v0,v1),hi=Math.max(v0,v1); dir==='u'?bx(L,F,m,p,q,lo,hi,y0,y1):bx(L,F,m,lo,hi,p,q,y0,y1); }; B('band',a-pad,b+pad,.3,.36,y+h-.26,y+h); for (const o of ops) if (o[4]==='win') B('band',o[0]-.08,o[1]+.08,.3,.38,y+o[2]-.07,y+o[2]); }

/* ---------- 바닥, 천장, 계단 ---------- */
function minus(r,hs) { let R=[r]; for (const h of hs) R=R.flatMap(([a,b,c,d])=>{ const [e,f,g,i]=[Math.max(a,h[0]),Math.min(b,h[1]),Math.max(c,h[2]),Math.min(d,h[3])]; if (e>=f||g>=i) return [[a,b,c,d]]; return [[a,e,c,d],[f,b,c,d],[e,f,c,g],[e,f,i,d]].filter(q=>q[1]-q[0]>.01&&q[3]-q[2]>.01); }); return R; }
function slab(l,rect,y,holes=[]) { for (const [a,b,c,d] of minus(rect,holes)) { levels[l].body.box('conc',a,b,y-(l?.22:GF),y-.03,c,d); surf(a,b,c,d,y); if (l) occ(a,b,y-.22,y,c,d); } }
function finish(l,F,u0,u1,v0,v1,y,mat,h=CEIL,lights=true) { bx(levels[l],F,mat,u0,u1,v0,v1,y-.03,y,'3'); if (!h) return; const [a,b,c,d]=F.r(u0,u1,v0,v1),C=levels[l].ceil; C.box('ceil',a,b,y+h,y+h+.03,c,d); occ(a,b,y+h,y+h+.1,c,d);
  if (lights) { const nx=Math.max(1,Math.round((b-a)/2.9)),nz=Math.max(1,Math.round((d-c)/2.7)); for (let i=0;i<nx;i++) for (let j=0;j<nz;j++) { const x=a+(b-a)*(i+.5)/nx,z=c+(d-c)*(j+.5)/nz,k=b-a>=d-c; C.box('light',x-(k?.6:.15),x+(k?.6:.15),y+h-.03,y+h,z-(k?.15:.6),z+(k?.15:.6)); } } }
function stair(l,F,u0,u1,v0,v1,y,H,n,top,run,last,first=l===0) { // v0: 복도 쪽
  const L=levels[l],mid=(u0+u1)/2,r=H/n,k=n/2,d=run/k,e=v0+top; const A=[u0+.02,mid-.07],B2=[mid+.07,u1-.02];
  for (let i=0;i<k;i++) { const m='conc'; bx(L,F,m,...A,e+i*d,e+(i+1)*d+.02,y+Math.max(0,i*r-.12),y+(i+1)*r-.02); bx(L,F,'corr',...A,e+i*d-.02,e+(i+1)*d,y+(i+1)*r-.02,y+(i+1)*r); bx(L,F,'dark',...A,e+i*d-.025,e+i*d+.03,y+(i+1)*r-.006,y+(i+1)*r+.004);
    bx(L,F,m,...B2,e+run-(i+1)*d-.02,e+run-i*d,y+H/2+i*r-.12,y+H/2+(i+1)*r-.02); bx(L,F,'corr',...B2,e+run-(i+1)*d,e+run-i*d+.02,y+H/2+(i+1)*r-.02,y+H/2+(i+1)*r); bx(L,F,'dark',...B2,e+run-i*d-.03,e+run-i*d+.025,y+H/2+(i+1)*r-.006,y+H/2+(i+1)*r+.004); }
  bx(L,F,'conc',u0,u1,e+run,v1,y+H/2-.18,y+H/2-.02); bx(L,F,'corr',u0,u1,e+run,v1,y+H/2-.02,y+H/2);
  const ramp=(U,ya,yb)=>{ const q=F.r(...U,e,e+run),z=F.k%2===0,inc=F.k<2; surf(...q,inc?ya:yb,inc?yb:ya,z?'z':'x'); }; // v가 커지는 쪽으로 ya→yb
  ramp([u0,mid],y,y+H/2); ramp([mid,u1],y+H,y+H/2); const lr=F.r(u0,u1,e+run,v1+.05); surf(...lr,y+H/2); occ(lr[0],lr[1],y+H/2-.15,y+H/2,lr[2],lr[3]);
  const dv=F.r(mid-.06,mid+.06,e,e+run+.05); solid(dv[0],dv[1],y,y+H+.9,dv[2],dv[3]);
  const P=(u,v,Y)=>{ const [x,z]=F.at(u,v); return [x,Y,z]; }; for (const [u,ya,yb] of [[mid-.09,y,y+H/2],[mid+.09,y+H,y+H/2]]) { L.body.bar('rail',P(u,e,ya+.9),P(u,e+run,yb+.9),.06); for (let i=0;i<=6;i++) { const s=i/6,Y=ya+(yb-ya)*s; L.body.bar('metal',P(u,e+run*s,Y),P(u,e+run*s,Y+.88),.025); } }
  if (first) { const q=bx(L,F,'plain',mid,u1,e,e+.12,y,y+H-.3); solid(q[0],q[1],y,y+2,q[2],q[3]); }
  if (last) { const Y=y+H,LL=levels[l+1]; const q=bx(LL,F,'rail',u0,mid,e-.05,e+.01,Y+.9,Y+.96); solid(q[0],q[1],Y,Y+1.1,q[2],q[3]); for (let i=0;i<=8;i++) LL.body.bar('metal',P(u0+(mid-u0)*i/8,e-.02,Y),P(u0+(mid-u0)*i/8,e-.02,Y+.9),.025); }
}

/* ---------- 방 꾸미기: f(l,F,w,d,y) F는 방 왼쪽 위 구석 ---------- */
const boards=[]; // 칠판 위치
function board(l,F,v,y,w=4.4) { bx(levels[l],F,'frame',0.0,.05,v-w/2-.05,v+w/2+.05,y+.85,y+2.15); const [x,z]=F.at(.056,v); boards.push([l,x,y+1.5,z,F.rot+Math.PI/2,w]); }
const row=(n,f)=>{ for (let i=0;i<n;i++) f(i); };
const FURN={
  cls(l,F,w,d,y) { board(l,F,d/2,y); prop(levels[l],F,'podium',1.05,d/2,y); const L=levels[l]; prop(L,F,'tdesk',1.05,d-.95,y,2); const C=d>7?6:d>6.4?5:4,R=d>7?5:d>6.4?6:7,pv=Math.min(1.3,(d-.95)/(C-1)),pu=1.03; for (let r=0;r<R;r++) for (let c=0;c<C;c++) { if (C===6&&r===4&&(c===0||c===5)) continue; prop(L,F,'desk',2.25+r*pu,d/2+(c-(C-1)/2)*pv+(C===4?.12:0),y); }
    row(Math.floor((d-1.9)/1.2),i=>prop(L,F,'locker',w-.24,1.95+.6+i*1.2-.35,y)); bx(L,F,'fence',w-.05,w-.0,1.8,d-.4,y+1.25,y+2.25); row(9,i=>{ const v=2+i%5*((d-2.9)/5)+.2,yy=y+1.35+(i>4)*.45; bx(L,F,['white','line','band'][i%3],w-.065,w-.05,v,v+.42,yy,yy+.32); }); },
  office(l,F,w,d,y) { const L=levels[l],n=Math.max(1,Math.floor((w-1.6)/2.35)),m=d>6?4:2; for (let i=0;i<n;i++) for (let j=0;j<m;j++) prop(L,F,'tdesk',1.9+i*2.35,1.75+j*1.4,y); row(Math.min(3,n),i=>prop(L,F,'cabinet',2.4+i*.95+(w>8?.6:0),.26+.02,y,0)); prop(L,F,'plant',w-.35,d-.35,y); },
  small(l,F,w,d,y) { const L=levels[l]; prop(L,F,'tdesk',w/2-.2,d-1.6,y,3); if (d>6) { prop(L,F,'sofa',w/2,d-3.6,y,2); prop(L,F,'table',w/2,d-4.9,y); } prop(L,F,'cabinet',w-.27,1.6,y,3); prop(L,F,'cabinet',w-.27,2.55,y,3); prop(L,F,'plant',.4,d-.4,y); },
  meet(l,F,w,d,y) { const L=levels[l]; row(Math.floor((d-1.4)/1.8),i=>{ prop(L,F,'table',w/2,2.3+i*1.8,y,1); row(2,j=>{ prop(L,F,'chair',w/2+.85,1.85+i*1.8+j*.85,y); prop(L,F,'chair',w/2-.85,1.85+i*1.8+j*.85,y,2); }); }); bx(L,F,'white',w/2-1,w/2+1,d-.06,d-.02,y+.3,y+.8); prop(L,F,'plant',.35,d-.4,y); },
  health(l,F,w,d,y) { const L=levels[l]; row(4,i=>{ prop(L,F,'bed',w-6+i*1.6,d-1.15,y,2); bx(L,F,'line',w-6+i*1.6+.76,w-6+i*1.6+.79,d-2.3,d-.1,y+.35,y+2.1); }); prop(L,F,'tdesk',2.2,2.4,y,0); row(3,i=>prop(L,F,'cabinet',.25,3.4+i*.95,y,1)); prop(L,F,'sofa',w-2.6,1.4,y,2); prop(L,F,'basin',.35,d-.9,y,3); },
  lab(l,F,w,d,y) { const L=levels[l]; board(l,F,d/2,y,3.4); prop(L,F,'podium',.95,d/2,y); const c=Math.floor((w-3.6)/2.2); for (let i=0;i<c;i++) for (let j=0;j<(d>7?2:1);j++) prop(L,F,'lab',3+i*2.3,d>7?2.2+j*3.7:d/2+.2,y,1); row(Math.floor((d-1.8)/.95),i=>prop(L,F,'cabinet',w-.25,2+i*.95,y,3)); },
  cook(l,F,w,d,y) { const L=levels[l]; board(l,F,d/2,y,3); prop(L,F,'podium',.95,d/2,y); row(3,i=>{ prop(L,F,'cook',3+i*2.3,d/2+.3,y,1); row(2,j=>{ prop(L,F,'stool',3.8+i*2.3,d/2-.3+j*1.1,y); }); }); row(3,i=>prop(L,F,'cabinet',w-.25,1.9+i*.95,y,3)); },
  art(l,F,w,d,y) { const L=levels[l]; board(l,F,d/2,y,3); row(4,i=>{ prop(L,F,'table',2.9+i*1.6,d/2+.45,y,1); row(2,j=>{ prop(L,F,'stool',2.9+i*1.6+.7,d/2+j*.9,y); }); }); row(3,i=>prop(L,F,'easel',3+i*2.3,.42,y,2)); row(Math.floor((d-1.4)/1.85),i=>prop(L,F,'shelf',w-.25,2.35+i*1.85,y,3)); },
  music(l,F,w,d,y) { const L=levels[l]; board(l,F,d/2,y,3); prop(L,F,'piano',1.1,d-.95,y,2); prop(L,F,'drum',w-1,d-.9,y,3); for (let r=0;r<5;r++) for (let c=0;c<4;c++) prop(L,F,'chair',3+r*1.2,d/2+.2+(c-1.5)*.85,y); },
  dance(l,F,w,d,y) { const L=levels[l]; bx(L,F,'mirror',.02,.06,.6,d-.6,y+.25,y+2.2); L.body.bar('rail',[...F.at(.2,.8).slice(0,1),y+1,F.at(.2,.8)[1]],[F.at(.2,d-.8)[0],y+1,F.at(.2,d-.8)[1]],.05); prop(L,F,'bench',w-.4,d/2,y,1); prop(L,F,'cabinet',w-.3,1.2,y,3); },
  pc(l,F,w,d,y) { const L=levels[l]; board(l,F,d/2,y,3.4); prop(L,F,'podium',.95,d/2,y); for (let r=0;r<Math.floor((w-2.9)/1.45);r++) for (let c=0;c<(d>6.5?4:3);c++) { if (c===0&&d<=7) continue; prop(L,F,'pc',2.5+r*1.45,.95+c*1.55,y); } },
  lib(l,F,w,d,y) { const L=levels[l]; row(4,i=>prop(L,F,'shelf',w-1-i*1.35,d-1.4,y,1)); row(3,i=>prop(L,F,'shelf',w-1.6-i*1.85,.26+.02,y)); row(2,i=>{ prop(L,F,'table',1.9+i*2.6,d-2.1,y); for (const s of [-.45,.45]) { prop(L,F,'chair',1.9+i*2.6+s,d-2.9,y,1); prop(L,F,'chair',1.9+i*2.6+s,d-1.3,y,3); } }); prop(L,F,'tdesk',1.4,2.6,y,1); },
  dress(l,F,w,d,y) { const L=levels[l]; row(Math.floor((d-1.7)/1.2),i=>{ prop(L,F,'locker',w-.24,1.9+i*1.2,y); }); prop(L,F,'bench',w/2-.3,d/2+.6,y,1); },
  lounge(l,F,w,d,y) { const L=levels[l]; row(2,i=>{ prop(L,F,'table',2+i*2.9,d/2+.5,y); for (const s of [-.45,.45]) { prop(L,F,'chair',2+i*2.9+s,d/2-.3,y,1); prop(L,F,'chair',2+i*2.9+s,d/2+1.3,y,3); } }); prop(L,F,'shelf',2.2,.28,y); prop(L,F,'plant',w-.4,d-.4,y); prop(L,F,'sofa',w-1.3,.6,y); },
  wcS(l,F,w,d,y,men) { const L=levels[l],n=Math.floor(w/1.02),v=d-1.35; for (let i=0;i<=n;i++) { const u=w-i*1.02+(i?0:-.02),q=bx(L,F,'white',u-.03,u,v,d,y+.1,y+2); solid(q[0],q[1],y,y+2,q[2],q[3]); } row(n,i=>{ const u=w-i*1.02; prop(L,F,'wc',u-.52,d-.42,y,2); bx(L,F,['roofm','court2'][+!men],u-.94,u-.3,v-.03,v,y+.12,y+1.95); }); const q=F.r(w-n*1.02,w,v-.03,v); solid(q[0],q[1],y,y+2,q[2],q[3]); prop(L,F,'basin',.28,.55,y,3); if (men) prop(L,F,'urinal',.18,1.15,y,3); },
  store(l,F,w,d,y) { const L=levels[l]; row(2,i=>prop(L,F,'shelf',1.6+i*1.5,d-1.2,y,1)); prop(L,F,'cabinet',w-.3,1,y,3); },
  wc(l,F,w,d,y,men) { const L=levels[l],n=Math.floor((d-1.7)/1.0),x=w-1.35; // 칸막이는 u 끝쪽
    for (let i=0;i<=n;i++) { const v=d-i*1.0,q=bx(L,F,'white',x,w,v-.03,v,y+.1,y+2); solid(q[0],q[1],y,y+2,q[2],q[3]); } row(n,i=>{ const v=d-i*1.0; prop(L,F,'wc',w-.42,v-.5,y,1); bx(L,F,['roofm','court2'][+!men],x-.03,x,v-.95,v-.3,y+.12,y+1.95); }); const q=F.r(x-.04,x,d-n,d); solid(q[0],q[1],y,y+2,q[2],q[3]);
    const m=Math.max(1,Math.floor((d-1.9)/.9)); row(m,i=>{ const v=d-.6-i*.9; if (men&&i<Math.ceil(m/2)) prop(L,F,'urinal',.18,v,y,3); else prop(L,F,'basin',.28,v,y,3); }); if (!men) bx(L,F,'mirror',.01,.03,d-m*.9-.1,d-.2,y+1.1,y+1.9); },
};
const FLOORM={ cls:'wood',dance:'gymfloor',lib:'wood',wc:'wet',lab:'vinyl',cook:'vinyl',art:'vinyl',music:'wood',pc:'vinyl',office:'vinyl',small:'wood',meet:'wood',lounge:'wood',health:'vinyl',dress:'vinyl',store:'vinyl' };

/* ---------- 복도 + 방 한 줄 ---------- */
// cells: [종류, 이름, 폭, {D 깊이, nw 창 없음, b 계단 첫 층, men}]  cor: 복도 바깥쪽 [시작,끝,종류]  ends: 양 끝 복도문 0 없음 1 창 2 유리문  sk: 외벽 재질
function strip(l,F,L0,cw,D0,cells,cor,{bld,ends=[1,1],gable=[1,1],gops=[[],[]],stairDim,sk={}}) {
  const y=levelY(l), pv=cw+.075, holes=[], W='wall'+l, SK={back:'tileW',cor:'tileW',gab:'tileW',...sk}; const reg=(n,k,u0,u1,v0,v1,sp)=>{ const [x0,x1,z0,z1]=F.r(u0,u1,v0,v1),[sx,sz]=F.at(...sp); rooms.push({n,k,l,b:bld,x0,x1,z0,z1,y,h:FH,sx,sz}); };
  if (cw) { finish(l,F,0,L0,0,cw,y,'corr'); reg('복도','cor',0,L0,0,cw,[L0/2,cw/2]); }
  let u=0; const P=[]; F.flip=p=>P.some(q=>Math.abs(q-p)<.01); const Dof=c=>c?.[3]?.D??D0;
  cells.forEach((cell,i)=>{ const [k,n,w,o={}]=cell, a=u,b=u+w,D=Dof(cell),R=F.sub(a+.08,cw+.15),iw=w-.16,d=D-cw-.15; u=b;
    let ops=[]; const big=iw>7, base=o.b??1;
    if (/stair|pass|hall/.test(k)) ops=[[a+.075,b-.075,0,2.7,'open']]; else if (k==='wc') ops=[[a+w/2-1.35,a+w/2-.45,0,2.1,'open'],[a+w/2+.45,a+w/2+1.35,0,2.1,'open']]; else if (k==='wc1') ops=[[a+.75,a+1.75,0,2.1,'open']];
    else { ops=[[a+.55,a+1.5,0,2.1,'door']]; if (big) { ops.push([b-1.5,b-.55,0,2.1,'door']); P.push(b-1.5); const m=(w-3.9)/2; ops.push([a+1.85,a+1.85+m,1.15,2.3,'hi'],[b-1.85-m,b-1.85,1.15,2.3,'hi']); } else if (iw>3) ops.push([a+1.85,b-.35,1.15,2.3,'hi']); }
    wall(l,F,'u',pv,.15,a,b,y,FH-.18,W,ops); if (i) { const Dp=Dof(cells[i-1]), lo=Math.min(D,Dp), hi=Math.max(D,Dp); wall(l,F,'v',a,.15,cw+.15,lo,y,FH-.18,W); if (hi-lo>.05) ext(l,F,'v',a,Dp>D?1:-1,lo,hi,[],SK.back); }
    const nm=/^\d-\d+$/.test(n)?n[0]+'학년 '+n.slice(2)+'반':n, [sx,sz]=F.at(a+1.02,cw-.33), wsign=(t,p)=>{ const [x,z]=F.at(p,cw-.012),[x2,z2]=F.at(p,cw-1); sign(l,t,x,y+2.28,z,Math.round(x2-x),Math.round(z2-z),.62,.155,/남/.test(t)?'#33508c':'#b5483f'); };
    if (k==='wc1') { finish(l,F,a,b,cw,D,y,'wet'); FURN.wcS(l,R,iw,d,y,o.men); wsign(o.men?'남자 화장실':'여자 화장실',a+1.25); reg(o.men?'남자 화장실':'여자 화장실','wc',a,b,cw,D,[a+1.25,cw+.75]); }
    else if (FURN[k]) { finish(l,F,a,b,cw,D,y,FLOORM[k]||'vinyl'); if (k==='wc') { const h=iw/2; wall(l,R,'v',h,.1,0,d,y,CEIL+.1,'wetwall'); FURN.wc(l,R,h-.05,d,y,1); FURN.wc(l,R.sub(h+.05,0),h-.05,d,y,0); wsign('남자 화장실',a+w/2-.9); wsign('여자 화장실',a+w/2+.9); }
      else FURN[k](l,R,iw,d,y); reg(nm,k,a,b,cw,D,[k==='wc'?a+w/2-.9:a+1.02,cw+1.15]);
      if (k!=='wc') { const dir=F.k===1?[0,1]:[1,0]; for (const s of [1,-1]) sign(l,nm,sx+dir[0]*.012*s,y+2.42,sz+dir[1]*.012*s,dir[0]*s,dir[1]*s); const q=F.r(a+1.01,a+1.03,cw-.66,cw); levels[l].body.box('white',q[0],q[1],y+2.52,y+2.54,q[2],q[3]); } }
    else if (/stair/.test(k)) { const [top,run,nr]=o.dim??stairDim, up=l<NF-1, dn=l>base; if (up) stair(l,F,a+.075,b-.075,cw+.15,D,y,FH,nr,top,run,l===NF-2,!dn); if (dn) holes.push(F.r(a+.075,b-.075,cw+.15+top,D)); finish(l,F,a,b,cw,dn?cw+.15+top:D,y,'corr',up?0:CEIL+.35,!up); if (!up) { const q=F.r(a,b,cw,D); levels[l].ceil.box('ceil',q[0],q[1],y+3.32,y+3.35,q[2],q[3]); } reg(n,'stair',a,b,cw,D,[(a+b)/2,cw+.6]); }
    else { finish(l,F,a,b,cw,D,y,'corr'); reg(n,k,a,b,cw,D,[(a+b)/2,(cw+D)/2]); }
    // 방 쪽 바깥벽
    const so=k==='passX'?[[a+.45,b-.45,0,2.5,'gdoor']]:k==='passL'?[[a+.1,b-.1,0,2.7,'open']]:k==='hallS'?[[(a+b)/2-1.2,(a+b)/2+1.2,0,2.5,'gdoor']]:o.nw?[]:/stair/.test(k)?[[a+.8,b-.8,2.4,3.2,'win']]:/^wc/.test(k)?winOps(a,b,1.8,2.6,2.4,1):o.win?winOps(a,b,...o.win):winOps(a,b,.95,2.7);
    ext(l,F,'u',D,1,a,b,so,o.sk??SK.back); });
  for (const [a,b,k,w0,w1] of cor) ext(l,F,'u',0,-1,a,b,k==='win'?winOps(a,b,w0??1,w1??2.6):k==='open'?[[a+.02,b-.02,0,2.7,'open']]:k==='gdoor'?[[a+.5,b-.5,0,2.5,'gdoor']]:[],SK.cor);
  [[0,-1],[L0,1]].forEach(([c,s],i)=>{ if (!gable[i]) return; ext(l,F,'v',c,s,0,Dof(cells[i?cells.length-1:0]),[...(ends[i]===2?[[.25,cw-.15,0,2.5,'gdoor']]:ends[i]?[[.5,cw-.5,1,2.6,'win']]:[]),...gops[i]],SK.gab,.3); });
  return holes;
}

/* ---------- 본관: ㅂ자. 북쪽 동과 남쪽 동을 가운데·동쪽 연결동이 잇는다 ---------- */
export const N={ x0:-20.6,x1:68.2,z0:-26.6,z1:-16.3 }, Sx={ x0:7.9,x1:60.2,z0:2.6,z1:12.5 }, SW={ x0:-.5,x1:7.9,z0:2.6,z1:12.5 }, E={ x0:54,x1:64.2,z0:-16.3,z1:2.6 }, B={ x0:17,x1:20.1,z0:-16.3,z1:-.4 }, NT={ x0:11.9,x1:28.5,z0:-32.2,z1:-26.6 }, G={ x0:-34.4,x1:-13,z0:7.6,z1:38 };
const POD={ x1:10.2, z1:-13 }, podC=[-17.4,-24.4], podR=[7.7,11.55]; // 북쪽 동 서쪽 끝을 감싸는 둥근 저층부(1~2층)
export const podium=[]; for (let i=0;i<=22;i++) { const t=Math.PI/2*i/22, e=2/2.35; podium.push([podC[0]-podR[0]*Math.cos(t)**e,podC[1]+podR[1]*Math.sin(t)**e]); } podium.unshift([podC[0]-podR[0],N.z0]); podium.push([POD.x1,podC[1]+podR[1]]);
const arcP=(x0,x1,z,s,n=18)=>Array.from({length:n+1},(_,i)=>{ const t=i/n*2-1; return [x0+(x1-x0)*i/n,z-s*(1-t*t)]; }); // 북쪽으로 배가 나온 활
export const SA=arcP(10.7,32.3,-.65,2.35);
const shell=(P,m,pts,y0,y1,t=.25,skip=()=>false)=>{ for (let i=0;i<pts.length-1;i++) { const a=pts[i],b=pts[i+1]; if (skip(a,b)) continue; P.seg(m,a,b,y0,y1,t); solid(Math.min(a[0],b[0])-.1,Math.max(a[0],b[0])+.1,y0,y1,Math.min(a[1],b[1])-.1,Math.max(a[1],b[1])+.1); occ(Math.min(a[0],b[0])-.1,Math.max(a[0],b[0])+.1,y0,y1,Math.min(a[1],b[1])-.1,Math.max(a[1],b[1])+.1); } };
const found=(r,m='granG',y0=-.5)=>{ site.box(m,r.x0,r.x1,y0,levelY(1)-.22,r.z0,r.z1,'2'); solid(r.x0,r.x1,y0,levelY(1)-.3,r.z0,r.z1); };
// 남쪽 외벽의 색 판: 칸마다 층 사이 띠가 튀어나온다. cols=[맨 아래, ..., 맨 위]
function fascia(x0,x1,z,l0,cols,dep=.5,fin) { cols.forEach((c,i)=>{ if (!c) return; const l=l0+i,y=levelY(l),P=l<NF?levels[l].body:roof,top=l===NF; P.box(c,x0+.12,x1-.12,y-(i?.8:0),y+(top?.12:.9),z,z+dep); }); if (fin) { const [c,a,b]=fin; for (let l=a;l<b;l++) levels[l].body.box(c,x1-.24,x1+.24,levelY(l),levelY(l+1),z,z+dep+.12); } }
function mainBuilding() {
  const c86=8.6, gr=[0,0,3,2,1], FN=new Frame(-20.3,-26.3), FT=new Frame(28.2,-26.3,2), FA=new Frame(32,2.9,2), FE=new Frame(54.3,2.6,1), FB=new Frame(17.3,-.4,1), podW={D:13};
  const SP=[,,{sw:['music','음악실 2'],s:['meet','선택교과실'],o:'3학년 교무실',e:[['pc','정보교육실'],['meet','평가관리실']]},{sw:['dance','무용교육실'],s:['meet','수학활동실'],o:'2학년 교무실',e:[['meet','영어전용실'],['lounge','휴게 공간']]},{s:['lounge','휴게 공간'],o:'1학년 교무실',e:[['art','미술실 2'],['lounge','휴게 공간']]}];
  for (let l=0;l<NF;l++) {
    const c=i=>['cls',gr[l]+'-'+i,c86], s=SP[l], y=levelY(l), st=['stair','서쪽 계단',4.4,{b:0,...(l<2?podW:{})}], small={win:[1.75,2.55,3.6,2.7]};
    if (l===0) {
      const h=strip(0,FN,30.2,2.5,13,[['lab','과학실 1',8.4,small],['hallS','1층 현관',5],['wc','화장실',5],['lab','과학실 2',7.4,small],['stair','서쪽 계단',4.4,{b:0,nw:1}]],[[0,30.2,'win',1.9,2.7]],{bld:'본관 북쪽 동',ends:[0,0],stairDim:[1.6,3.3,22],sk:{back:'tilepod',cor:'tilepod',gab:'tilepod'}});
      slab(0,[N.x0,POD.x1,N.z0,POD.z1],y,h); continue; }
    const nc=l===1?[['lib','도서관',12.9,{...podW,sk:'tilepod',win:[1.3,2.6,4.3,2]}],['office','본교무실',12.9,{...podW,sk:'tilepod'}],['stair','서쪽 계단',4.4,{...podW,b:0,sk:'tilepod'}],['small','교장실',6.9],['passL','중앙 통로',3.5],['office','행정실',8.6],['health','보건실',8.6],['small','상담실',8.1],['small','교육복지실',8.6],['passL','연결 통로',3],['small','방송실',6.8,{nw:1}],['stairC','동쪽 계단',3.9]]
      :[c(1),c(2),c(3),st,['lounge','학생 쉼터',6.9],['passL','연결 통로',3.5],c(4),c(5),c(6),['cls',gr[l]+'-7',8.1],['passL','연결 통로',3],['dress','탈의실 '+(l-1),6.8,{nw:1}],['stairC','동쪽 계단',3.9]];
    const h1=strip(l,FN,88.2,2.5,9.7,nc,[[0,32.3,'win'],[48.7,88.2,'win']],{bld:'본관 북쪽 동',ends:[l===2?2:0,l===1?2:1],stairDim:[1.6,3.3,22],sk:{cor:l<2?'tileC':'tileW'}});
    const h1b=strip(l,FT,16,0,5.6,[['stair','중앙 계단',5.2],['wc','화장실',10.8]],[],{bld:'본관 북쪽 동',ends:[0,0],stairDim:[.95,3,22],sk:{back:'tileC',gab:'tileC'}});
    const sw=l<4, ox=sw?-.2:8.2, FS=new Frame(ox,2.9), X=x=>x-ox;
    const sc=l===1?[['small','당직실',8.4],['art','미술실 1',8.8],['passX','운동장 쪽 현관',4],['cook','가사실',8.8],['music','음악실 1',8.8],['meet','학생자치실',8.4],['meet','진로진학실',8.4],['stair','동남쪽 계단',4.5]]
      :[...(sw?[[...s.sw,8.4]]:[]),['cls',gr[l]+'-8',8.8],['cls',gr[l]+'-9',8.8],['cls',gr[l]+'-10',8.8],[...s.s,10],['office',s.o,10.8],['stair','동남쪽 계단',4.5]];
    const h2=strip(l,FS,59.9-ox,2.4,9.3,sc,[[0,X(11),'win'],[X(32),X(35.9),'win'],[X(35.9),X(40.6),'solid'],[X(40.6),X(54.3),'win'],[X(54.3),X(57),'open'],[X(57),X(59.9),'solid']],{bld:'본관 남쪽 동',ends:[l===1?2:1,l===1?2:1],stairDim:[1.6,3.3,22],sk:{gab:'tileW'}});
    const h2b=strip(l,FA,21,0,3,[['wc1','',5.8,{men:0}],['stair','가운데 계단',5.8,{D:4.9,nw:1}],['passL','연결 통로',3.6],['wc1','',5.8,{men:1,nw:1}]],[],{bld:'본관 남쪽 동',ends:[0,0],gops:[[],[[1,2.1,1.7,2.5,'win']]],stairDim:[.8,2.75,22],sk:{back:'stucco',gab:'stucco'}});
    const ec=l===1?[['store','서고',7],['meet','교원협의회실',11.9]]:[[...s.e[1],8],[...s.e[0],10.9]];
    strip(l,FE,18.9,2.7,9.6,ec,l===1?[[0,9,'win'],[9,12.4,'gdoor'],[12.4,18.9,'win']]:[[0,18.9,'win']],{bld:'동쪽 연결동',gable:[0,0],sk:{cor:'tileC'}});
    ext(l,FE,'v',0,-1,5.9,9.9,[],'tileW');
    slab(l,[N.x0,N.x1,N.z0,N.z1],y,h1); if (l===1) slab(1,[N.x0,POD.x1,N.z1,POD.z1],y,h1); slab(l,[NT.x0,NT.x1,NT.z0,NT.z1],y,h1b); if (sw) slab(l,[SW.x0,SW.x1,SW.z0,SW.z1],y); slab(l,[Sx.x0,Sx.x1,Sx.z0,Sx.z1],y,h2); slab(l,[10.7,32.3,-.4,2.6],y,h2b); slab(l,[20.4,26.2,-2.3,-.4],y,h2b); slab(l,[E.x0,E.x1,E.z0,E.z1],y);
    // 가운데 연결동: 크림색 벽에 초록 창틀의 긴 창, 가운데 파란 타일 탑
    const L=levels[l]; slab(l,[B.x0,B.x1,B.z0,B.z1],y); slab(l,[B.x0-1.1,B.x0,-10.6,-5.6],y); slab(l,[B.x1,B.x1+1.1,-10.6,-5.6],y); finish(l,FB,0,15.9,0,2.5,y,'corr'); finish(l,FB,5.3,10.1,-1.2,0,y,'corr'); finish(l,FB,5.3,10.1,2.5,3.7,y,'corr');
    rooms.push({n:l===1?'중앙 현관':'가운데 연결 복도',k:l===1?'hall':'pass',l,b:'본관',x0:B.x0,x1:B.x1,z0:B.z0,z1:B.z1,y,h:FH,sx:18.55,sz:-8});
    const bo=[[.35,4.9,.9,2.85,'win','frameG'],[5.4,10,0,2.95,'open'],[10.5,15.5,.9,2.85,'win','frameG']]; ext(l,FB,'u',0,-1,0,15.9,bo,'tileC'); ext(l,FB,'u',2.5,1,0,15.9,bo,'tileC');
    for (const [v,s] of [[-1.2,-1],[3.7,1]]) { wall(l,FB,'u',v,.2,5.1,10.3,y,FH,'tileB',l===1?[[6.3,9.1,0,2.6,'gdoor']]:[[6.4,9,.55,2.9,'win','frame']]); for (const u of [5.2,10.2]) wall(l,FB,'v',u,.2,Math.min(v,s<0?-.3:2.8),Math.max(v,s<0?-.3:2.8),y,FH,'tileB'); }
    if (l>1) for (const [x,a] of [[B.x0-.38,-1],[B.x1+.38,1]]) for (const [z0,z1] of [[-15.9,-10.8],[-5.4,-.8]]) for (const h of [.35,.6]) L.body.bar('frameG',[x,y+.9+h,z0],[x,y+.9+h,z1],.05);
    // 남쪽 동 북면의 배 나온 화장실·계단 탑 (베이지 미장, 아래층은 갈색 벽돌)
    shell(L.body,l===1?'brickB':'stucco',SA,y,y+FH,.25,(a,b)=>b[0]>16.7&&a[0]<20.4); if (l===1) L.body.box('band',10.4,10.9,y+FH-.12,y+FH+.05,-.7,2.6);
    // 승강기 탑
    L.body.box('tileW',36,40.5,y,y+FH,-.2,2.6); solid(36,40.5,y,y+FH,-.2,2.6); occ(36,40.5,y,y+FH,-.2,2.6); L.body.box('frameD',37.4,39.2,y,y+2.25,2.88,2.93); L.body.box('metal',37.5,38.28,y+.02,y+2.15,2.92,2.95); L.body.box('metal',38.32,39.1,y+.02,y+2.15,2.92,2.95);
    if (l>1) for (const x of [-16,-7.5,1.2,31,39.5,48]) prop(L,new Frame(x-2,-26.3),'shoe',0,.19,y); else for (const x of [-14,2]) prop(L,new Frame(x,-26.3),'plant',0,.3,y);
  }
  // 둥근 저층부 외벽과 옥상 테라스
  const yT=levelY(2), P1=podium; for (const l of [0,1]) { shell(levels[l].body,'tilepod',P1.slice(0,-1),l?levelY(1):GF,levelY(l+1)-(l?.2:0)); } shell(site,'granG',P1,-.4,GF,.27); levels[1].body.box('tilepod',podC[0]-podR[0]-.1,N.x0,GF,yT-.2,N.z0,N.z0+.25); solid(podC[0]-podR[0],N.x0,0,yT,N.z0,N.z0+.25);
  { const T=levels[2].body; const flat=[...P1,[POD.x1,N.z1],[N.x0,N.z1],[N.x0,N.z0]]; T.shape('turf',flat,yT); T.shape('conc',flat,yT-.05); shell(T,'blueT',P1,yT-.22,yT+.12,.5); solids.length;
    for (let z=N.z0;z<POD.z1;z+=.5) { const zz=z+.25; let xm=N.x0; for (let i=0;i<P1.length-1;i++) { const [a,b]=[P1[i],P1[i+1]]; if (zz>=Math.min(a[1],b[1])&&zz<=Math.max(a[1],b[1])&&b[1]!==a[1]) xm=a[0]+(b[0]-a[0])*(zz-a[1])/(b[1]-a[1]); } surf(xm,zz>N.z1?POD.x1:N.x0,z,z+.5,yT); }
    const pts=[]; for (let i=0;i<P1.length-1;i++) { const [a,b]=[P1[i],P1[i+1]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/2)); for (let j=0;j<n;j++) pts.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]); } pts.push(P1.at(-1),[POD.x1,N.z1]); pts.forEach((p,i)=>{ if (i%2===0||i>=22) T.cyl('blueR',p[0],yT+.1,p[1],.045,1.05); if (i) { const q=pts[i-1]; for (const h of [.65,1.12]) T.bar('blueR',[q[0],yT+h,q[1]],[p[0],yT+h,p[1]],.085); solid(Math.min(p[0],q[0])-.08,Math.max(p[0],q[0])+.08,yT,yT+1.2,Math.min(p[1],q[1])-.08,Math.max(p[1],q[1])+.08); } }); T.box('dmetal',N.x0-1.6,N.x0-.1,yT+2.62,yT+2.72,N.z0+.1,N.z0+2.9); }
  // 저층부의 파란 틀 작은 창
  for (const [i,n] of [[3,0],[7,0],[11,0],[15,0]]) { const a=P1[i],b=P1[i+1],an=-Math.atan2(b[1]-a[1],b[0]-a[0]),mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2; for (const [m,w,h,t] of [['frameB',1.35,1.15,.34],['frame',1.08,.88,.4],['dark',.9,.7,.42]]) levels[0].body.add(m,new THREE.BoxGeometry(w,h,t),new THREE.Matrix4().makeRotationY(an).setPosition(mx,GF+2.2,mz)); }
  // 북쪽 동 남면의 색 판 (사진: 빨강·은색·금색 띠, 노랑·주황 세로 판)
  const zN=N.z1, u=-20.3; [[0,c86,['pSil','pRed','pSil','pRed'],['pYel',2,4]],[c86,c86*2,['pSil','pRed','pGold','pRed'],['pOrg',2,5]],[c86*2,c86*3,['pSil','pSil','pGold','pSil'],['pYel',2,4]],[c86*3,37.1,['pSil','pSil','pSil','pSil']],[40.6,49.2,['pSil','pGold','pSil','pSil'],['pYel',2,4]],[49.2,57.8,['pSil','pSil','pGold','pSil']],[57.8,66.4,['pGold','pSil','pSil','pGold'],['pYel',3,5]],[66.4,74.5,['pSil','pSil','pSil','pSil']]].forEach(([a,b,c,f])=>fascia(u+a,u+b,zN,2,c,.5,f));
  for (const x of [0,1,2,3].map(i=>u+c86*i)) for (let l=2;l<NF;l++) levels[l].body.box('white',x-.05,x+.05,levelY(l),levelY(l+1),zN+.62,zN+.72);
  // 남쪽 동 운동장 쪽 색 판 (항공사진에서 밝은 띠로 보이는 것만 확인, 색 배열은 추정)
  [[7.9,16.8],[16.8,25.6],[25.6,34.4],[34.4,44.4],[44.4,55.2]].forEach(([a,b],i)=>fascia(a,b,Sx.z1,2,[['pSil','band','pSil','band'],['band','pSil','pGold','band'],['pSil','band','pSil','band'],['band','pGold','pSil','band'],['pSil','band','pSil','band']][i],.4)); fascia(SW.x0,SW.x1,SW.z1,2,['band','pSil','pSil'],.4);
  for (const l of [2,3]) for (const [a,b] of [[-.3,1.1],[3.4,5.2],[7.1,7.8]]) levels[l].body.box(l===2?'pOrg':'pRed',a,b,levelY(l)+.6,levelY(l+1)-.3,SW.z0-.32,SW.z0); for (const a of [SW.z0-.35,Sx.z1]) levels[2].body.box('blueT',SW.x0-.35,SW.x1,levelY(2)-.1,levelY(2)+.1,a,a+.35); levels[2].body.box('blueT',SW.x0-.35,SW.x0,levelY(2)-.1,levelY(2)+.1,SW.z0,SW.z1);
  // 땅에 닿는 밑단
  found({x0:POD.x1,x1:N.x1,z0:N.z0,z1:N.z1}); found(NT); found(Sx,'granG'); found({x0:10.7,x1:32.3,z0:-.5,z1:2.6},'brickB'); found(E); found({x0:B.x0-1.1,x1:B.x1+1.1,z0:B.z0,z1:B.z1}); shell(site,'brickB',SA,3,levelY(1),.25); site.box('ret',N.x0,POD.x1,-.5,0,N.z0,POD.z1);
  // 남쪽 동 서쪽 끝 필로티
  for (const x of [-.1,3.7]) for (const z of [3,7.5,12.1]) { site.box('ochre',x-.28,x+.28,0,levelY(1)-.2,z-.28,z+.28); solid(x-.28,x+.28,0,levelY(1),z-.28,z+.28); } site.box('conc',SW.x0,SW.x1,levelY(1)-.75,levelY(1)-.2,SW.z0,SW.z1); occ(SW.x0,SW.x1,levelY(1)-.7,levelY(1)-.2,SW.z0,SW.z1);
  // 바깥문 앞 디딤
  for (const [x0,x1,z0,z1,y=levelY(1)] of [[60.2,61.6,2.9,5.3],[68.2,69.6,-26.4,-23.8],[14.6,15.9,-10,-6.2],[21.2,22.5,-10,-6.2],[52.4,54,-10,-6.2],[16.6,22,12.5,14]]) { site.box('conc',x0,x1,UP0-1.2,y-.02,z0,z1); surf(x0,x1,z0,z1,y); }
  { const x0=-11.6,x1=-7.4; site.box('conc',x0,x1,.5,GF-.02,POD.z1,-11.4); surf(x0,x1,POD.z1-.2,-11.4,GF); }
  // 지붕
  const Y=levelY(NF), R=(r,m,par='tileW',Yr=Y,cap='band',ph=1)=>{ roof.box('conc',r.x0,r.x1,Yr-.22,Yr,r.z0,r.z1); roof.box(m,r.x0+.25,r.x1-.25,Yr,Yr+.05,r.z0+.25,r.z1-.25); occ(r.x0,r.x1,Yr-.2,Yr,r.z0,r.z1); for (const q of [[r.x0,r.x1,r.z0,r.z0+.25],[r.x0,r.x1,r.z1-.25,r.z1],[r.x0,r.x0+.25,r.z0,r.z1],[r.x1-.25,r.x1,r.z0,r.z1]]) { roof.box(par,q[0],q[1],Yr,Yr+ph,q[2],q[3]); roof.box(cap,q[0]-.05,q[1]+.05,Yr+ph,Yr+ph+.08,q[2]-.05,q[3]+.05); } };
  R(N,'rTeal','dmetal',Y,'dark'); R(Sx,'rGrey'); R(E,'rGrey'); R(B,'rTeal','tileC'); R(SW,'rTeal','tileW',levelY(4),'band',.5); { const y=levelY(4)+.5; for (let x=SW.x0;x<SW.x1;x+=.28) for (const z of [SW.z0+.1,SW.z1-.1]) roof.box('white',x,x+.04,y,y+.75,z-.02,z+.02); for (let z=SW.z0;z<SW.z1;z+=.28) roof.box('white',SW.x0+.08,SW.x0+.12,y,y+.75,z,z+.04); for (const z of [SW.z0+.1,SW.z1-.1]) roof.box('white',SW.x0,SW.x1,y+.75,y+.81,z-.03,z+.03); roof.box('white',SW.x0+.07,SW.x0+.13,y+.75,y+.81,SW.z0,SW.z1); for (const z of [4,5.6,10]) roof.box('white',1,1.9,y-.4,y+.5,z,z+1); }
  // 파란 탑 꼭대기, 북쪽 계단탑의 둥근 지붕, 배 나온 탑 지붕, 승강기 탑, 계단탑
  roof.box('tileB',B.x0-1.3,B.x1+1.3,Y,Y+1.9,-10.7,-5.5); { const x0=NT.x0,x1=NT.x1,h=2.7,n=12; roof.box('tileC',x0,x1,Y,Y+h,NT.z0,-24.2); for (let i=0;i<n;i++) { const f=t=>Y+h+1.1*(1-(2*t-1)**2),a=i/n,b=(i+1)/n; roof.quad('rTeal',[x0+(x1-x0)*a,f(a),-23.9],[x0+(x1-x0)*b,f(b),-23.9],[x0+(x1-x0)*b,f(b),NT.z0-.5],[x0+(x1-x0)*a,f(a),NT.z0-.5]); for (const z of [NT.z0,-24.45]) roof.box('tileC',x0+(x1-x0)*a,x0+(x1-x0)*b,Y+h,(f(a)+f(b))/2,z,z+.25); } }
  shell(roof,'stucco',SA,Y,Y+1.05); for (const h of [.25,.7]) for (let i=0;i<SA.length-1;i++) roof.seg('brickG',SA[i],SA[i+1],Y+h,Y+h+.18,.32); for (const x of [10.7,32.3]) roof.box('stucco',x-.12,x+.12,Y,Y+1.05,-.65,2.6); roof.shape('rTeal',[...SA,[32.3,2.6],[10.7,2.6]],Y+.05); roof.shape('conc',[...SA,[32.3,2.6],[10.7,2.6]],Y); 
  roof.box('tileW',36,40.5,Y,Y+3.2,-.2,2.9); roof.box('band',35.9,40.6,Y+3.2,Y+3.35,-.3,3); roof.box('tileW',55.4,60.1,Y,Y+2.8,5.2,12.4); roof.box('band',55.2,60.3,Y+2.8,Y+2.95,5,12.6); roof.box('turf',29,34,Y+.05,Y+.07,6,9.4);
  for (const x of [-11.7,-2.9,45,57]) roof.box('white',x-.1,x+.1,Y+.05,Y+.35,N.z0+.3,N.z1-.3); for (let i=0;i<6;i++) for (const z of [-23.4,-19.6]) roof.cyl('white',29+i*2.6,Y,z,.12,.5); for (const x of [-15,17,52,65]) { roof.box('white',x,x+1.1,Y+.05,Y+1.2,-18.6,-17.7); }
}

/* ---------- 체육관: 1층 급식실, 2층 강당, 파란 모임지붕 ---------- */
function gym() {
  const F=new Frame(-34.1,7.9), W=20.8, D=29.8, y0=GF, y1=levelY(1), HL=5.8, cv=1.7, w1=cv+.1, KV=19.7, b='체육관';
  const reg=(n,k,l,x0,x1,z0,z1,y,h,sx,sz)=>rooms.push({n,k,l,b,x0,x1,z0,z1,y,h,sx,sz}), rF=(n,k,l,u0,u1,v0,v1,y,h,su,sv)=>{ const [x0,x1,z0,z1]=F.r(u0,u1,v0,v1),[sx,sz]=F.at(su,sv); reg(n,k,l,x0,x1,z0,z1,y,h,sx,sz); };
  const T={ x0:-22.4,x1:-17.2,z0:2,z1:7.6 }, LO={ x0:-36.6,x1:-22.4,z0:2,z1:7.6 }, st=new Frame(-17.5,7.6,2);
  site.box('ret',LO.x0,T.x1,-.5,0,2,7.6); slab(0,[G.x0,G.x1,G.z0,G.z1],y0); slab(0,[LO.x0,T.x1,2,7.6],y0); slab(1,[G.x0,G.x1,G.z0,G.z1],y1); const hole=st.r(0,4.6,1.05,5.3); slab(1,[T.x0,T.x1,T.z0,T.z1],y1,[hole]);
  // 1층
  finish(0,F,0,W,-.3,cv,y0,'corr',2.95); finish(0,F,0,W,w1,KV,y0,'vinyl',3.05); finish(0,F,0,W,KV,D,y0,'redfloor',3.05);
  wall(0,F,'u',cv+.05,.15,0,W,y0,FH-.22,'plain',[[9.2,11.8,0,2.4,'gdoor'],[2,7,.9,2.4,'hi'],[13.4,18.4,.9,2.4,'hi']]); wall(0,F,'u',KV,.15,0,W,y0,FH-.22,'wetwall',[[1,2,0,2.1,'open'],[3.5,15,1,2.2,'open'],[18.8,19.8,0,2.1,'open']]);
  const L0=levels[0],L1=levels[1]; for (let i=0;i<7;i++) for (let j=0;j<6;j++) if (!(j===0&&(i===3||i===2&&0))) prop(L0,F,'cafe',2.1+i*2.75,w1+2.5+j*2.1,y0);
  { const q=bx(L0,F,'metal',4,14.6,KV-1.2,KV-.6,y0+.75,y0+.9); bx(L0,F,'white',4,14.6,KV-1.1,KV-.7,y0,y0+.75); solid(q[0],q[1],y0,y0+.9,q[2],q[3]); const w=F.r(3.5,15,KV-.1,KV+.1); solid(w[0],w[1],y0,y0+1.1,w[2],w[3]); } row(6,i=>prop(L0,F,'cook',3.4+i*2.7,KV+4,y0)); row(8,i=>prop(L0,F,'cabinet',2.4+i*1.6,D-.3,y0,2)); for (const u of [4.5,8.5,12.5]) bx(L0,F,'metal',u,u+2.6,KV+3.2,KV+4.8,y0+2.3,y0+2.8);
  rF('1층 복도','cor',0,0,W,-.3,cv,y0,FH,10,.8); rF('급식실','cafe',0,0,W,w1,KV,y0,FH,10.5,w1+.9); rF('조리실','kitchen',0,0,W,KV,D,y0,FH,1.5,KV+1.2);
  // 앞쪽 낮은 부분: 샤워실, 화장실, 현관  (v는 북쪽)
  const Q=new Frame(-22.7,7.6,2), q1=4.9,q2=9.9,q3=13.6, h0=2.95; finish(0,Q,0,q1,0,5.3,y0,'corr',h0); finish(0,Q,q1,q3,0,5.3,y0,'wet',h0);
  wall(0,F,'u',-.15,.3,0,W,y0,FH-.05,'plain',[[6.7,11.2,0,2.5,'open'],[.25,1.2,0,2.1,'open'],[2.65,3.55,0,2.1,'open'],[4.75,5.65,0,2.1,'open'],[12.05,16.45,0,2.7,'open']]);
  for (const u of [q1,q2]) wall(0,Q,'v',u,.15,0,5.3,y0,FH-.2,'wetwall'); { const m=(q1+q2)/2; wall(0,Q,'v',m,.1,0,5.3,y0,h0,'wetwall'); FURN.wc(0,Q.sub(q1+.08,.05),m-q1-.13,5.2,y0,1); FURN.wc(0,Q.sub(m+.05,.05),q2-m-.13,5.2,y0,0); }
  { const S2=Q.sub(q2+.08,.05); row(3,i=>{ const v=1.7+i*1.15,q=bx(L0,S2,'white',2.2,3.5,v,v+.04,y0+.1,y0+1.9); solid(q[0],q[1],y0,y0+2,q[2],q[3]); const [x,z]=S2.at(3.4,v+.6); L0.body.bar('metal',[x,y0+.9,z],[x,y0+2,z],.04); }); }
  reg('체육관 현관','hall',0,-27.6,-22.7,2.3,7.6,y0,FH,-25.2,4.6); reg('체육관 화장실','wc',0,-32.6,-27.6,2.3,7.6,y0,FH,-28.9,6.8); reg('샤워실','shower',0,-36.3,-32.6,2.3,7.6,y0,FH,-33.4,6.8);
  // 계단탑
  stair(0,st,0,4.6,.15,5.3,y0,FH,22,.9,3,true,true); finish(0,st,0,4.6,-.02,5.3,y0,'corr',0); finish(1,st,0,4.6,-.02,1.05,y1,'corr',0); reg('강당 계단','stair',0,T.x0+.3,T.x1-.3,2.3,7.6,y0,FH,-19.8,7.1);
  // 2층: 로비 복도, 강당
  finish(1,F,0,W,-.3,cv,y1,'corr',3.1); finish(1,F,0,W,w1,D,y1,'gymfloor',0); wall(1,F,'u',cv+.05,.15,0,W,y1,HL,'plain',[[9.2,11.8,0,2.4,'gdoor']]); wall(1,F,'u',-.15,.3,0,W,y1,HL,'plain',[[12.05,16.45,0,2.8,'open'],[17.2,20.6,0,2.6,'open'],[2,8,1.2,2.6,'win']]); wall(1,F,'u',-.35,.1,-.3,W+.3,y1,HL,'brickG',[[12.05,16.45,0,2.8,'open'],[17.2,20.6,0,2.6,'open'],[2,8,1.2,2.6,'win']],{col:false,fit:false,o:false});
  rF('강당 로비','hall',1,0,W,-.3,cv,y1,FH,10,.7); rF('강당','gym',1,0,W,w1,D,y1,HL,10.5,w1+1.2);
  // 통로와 이어지는 작은 로비 (필로티 위)
  const LB={ x0:-17.2,x1:-13,z0:2.6,z1:7.6 }; slab(1,[LB.x0,LB.x1,LB.z0,LB.z1],y1); const Fb=new Frame(-16.9,2.9); finish(1,Fb,0,3.6,0,4.75,y1,'corr',3); ext(1,Fb,'u',0,-1,0,3.6,[[.4,3.2,.9,2.6,'win']],'brickG',.3); ext(1,Fb,'v',3.6,1,0,4.7,[[.2,2.2,0,2.6,'open']],'brickG'); reg('통로 로비','hall',1,LB.x0,LB.x1,LB.z0,LB.z1,y1,FH,-15,5.4); roof.box('rTeal',LB.x0,LB.x1+.1,y1+FH,y1+FH+.15,LB.z0-.1,LB.z1); occ(LB.x0,LB.x1,y1+FH,y1+FH+.2,LB.z0,LB.z1); site.box('conc',LB.x0,LB.x1,y1-.7,y1-.2,LB.z0,LB.z1);
  for (const [x,z] of [[-16.8,3],[-13.4,3]]) { site.box('ochre',x-.25,x+.25,0,y1-.2,z-.25,z+.25); solid(x-.25,x+.25,0,y1,z-.25,z+.25); }
  // 무대
  { const V=25.4, q=bx(L1,F,'wood',0,W,V,D,y1,y1+.9); surf(...q,y1+.9); solid(q[0]+3.3,q[1]-3.3,y1,y1+.8,q[2],q[3]); for (const u of [.6,W-2.8]) for (let i=0;i<3;i++) { const s=bx(L1,F,'rail',u,u+2.2,V-1.1+i*.37,V+.1,y1,y1+.3*(i+1)); surf(...s,y1+.3*(i+1)); }
    bx(L1,F,'court2',0,2.4,V+.1,V+.25,y1+.9,y1+5); bx(L1,F,'court2',W-2.4,W,V+.1,V+.25,y1+.9,y1+5); bx(L1,F,'court2',0,W,V,V+.2,y1+4.4,y1+HL); prop(L1,F,'mic',W/2,V+1.6,y1+.9); prop(L1,F,'piano',W-4.6,V+3,y1+.9); }
  const ln=(u0,u1,v0,v1)=>bx(L1,F,'line',u0,u1,v0,v1,y1,y1+.006,'3'), [a,bb,c,d]=[3.4,17.4,4.2,23.2]; ln(a,bb,c,c+.05); ln(a,bb,d-.05,d); ln(a,a+.05,c,d); ln(bb-.05,bb,c,d); ln(a,bb,13.7,13.75); for (const v of [10.7,16.7]) ln(a,bb,v,v+.05);
  for (const [v,s] of [[2.4,1],[24.6,-1]]) { const [x,z]=F.at(W/2,v); L1.body.box('white',x-.9,x+.9,y1+2.9,y1+3.95,z-.03,z+.03); L1.body.add('court2',new THREE.TorusGeometry(.23,.02,6,20).rotateX(Math.PI/2),new THREE.Matrix4().makeTranslation(x,y1+3.05,z+s*.35)); L1.body.bar('dark',[x,y1+3.4,z],[x,y1+5,z-s*.5],.08); }
  // 바깥벽: 아래 화강석, 위 짙은 회색 벽돌, 동쪽은 짝지은 창
  const pairs=(v0,n,lo,hi)=>Array.from({length:n},(_,i)=>{ const v=v0+i*4.55; return [[v,v+1.55,lo,hi,'win'],[v+1.85,v+3.4,lo,hi,'win']]; }).flat();
  for (const [l,y,h] of [[0,y0,FH],[1,y1,HL]]) for (const [q,s] of [[0,-1],[W,1]]) { const op=l?[...(q?[]:[]),...pairs(w1+.6,5,3.1,4.9)]:q?pairs(w1+.6,6,1.75,2.75):[[21,23,0,2.4,'gdoor'],...pairs(w1+.6,4,.95,2.6)]; ext(l,F,'v',q,s,0,D,l&&q?op.filter(o=>o[1]<24.8):op,l?'brickG':'granP',0,y,h,'plain'); }
  ext(0,F,'u',D,1,0,W,[],'granP',.3,y0,FH,'plain'); ext(1,F,'u',D,1,0,W,[],'brickG',.3,y1,HL,'plain'); 
  { const Fl=new Frame(-36.3,2.3); ext(0,Fl,'u',0,-1,0,13.6,[[1.2,2.6,1.6,2.8,'win','frameB'],[4.4,6.2,1.2,2.8,'win','frameB'],[9.4,12.4,0,2.6,'gdoor']],'granP',.3,y0,FH+.2,'plain'); ext(0,Fl,'v',0,-1,0,5.3,[[1.4,3.4,1.6,2.8,'win']],'granP',0,y0,FH+.2,'plain'); for (const [a0,a1,b0,b1] of [[1.2,2.6,1.6,2.8],[4.4,6.2,1.2,2.8]]) for (let x=a0;x<=a1+.01;x+=.2) L0.body.box('white',-36.3+x-.012,-36.3+x+.012,y0+b0-.1,y0+b1+.1,1.86,1.9); roof.box('conc',LO.x0,LO.x1,y0+FH+.0,y0+FH+.22,LO.z0,LO.z1); roof.box('rGrey',LO.x0,LO.x1,y0+FH+.22,y0+FH+.26,LO.z0,LO.z1); for (const [x0,x1,z0,z1] of [[LO.x0-.1,LO.x1,1.85,2.1],[LO.x0-.1,LO.x0+.15,1.85,7.6]]) { roof.box('granG',x0,x1,y0+FH+.2,y0+FH+.6,z0,z1); roof.box('blueT',x0-.08,x1+.05,y0+FH+.6,y0+FH+.75,z0-.08,z1+.05); } occ(LO.x0,LO.x1,y0+FH,y0+FH+.3,LO.z0,LO.z1); }
  // 벽돌 탑: 색 세로 타일, 위에 베이지 철골 틀
  const YT=10.75; { const S0=(l,y,h)=>{ const Ft=new Frame(-22.1,2.3); ext(l,Ft,'u',0,-1,0,4.6,[],'brickG',.3,y,h,'wall'+l); ext(l,Ft,'v',0,-1,0,l?5.3:0.02,[],'brickG',0,y,h,'wall'+l); ext(l,Ft,'v',4.6,1,0,5.3,[],'brickG',0,y,h,'wall'+l); }; S0(0,y0,FH); S0(1,y1,YT-y1); wall(0,new Frame(-22.4,2),'v',.15,.3,0,5.6,y0,FH-.05,'plain'); roof.box('conc',T.x0,T.x1,YT-.1,YT+.1,T.z0,T.z1); occ(T.x0,T.x1,YT-.1,YT+.1,T.z0,T.z1); roof.box('blueT',T.x0-.1,T.x1+.1,YT+.1,YT+.28,T.z0-.1,T.z1+.1); levels[1].ceil.box('ceil',T.x0+.3,T.x1-.3,y1+3.2,y1+3.25,T.z0+.3,T.z1); levels[1].ceil.box('light',-20.5,-19.2,y1+3.15,y1+3.2,6.3,6.6);
    const P=L1.body,Q0=L0.body; for (const [x,y,h,m] of [[-21.6,8.3,1.5,'pGold'],[-20,8,1.7,'pRed'],[-20.6,5.9,1.7,'pSil'],[-21.2,3.9,1.6,'pRed'],[-18.6,3.2,1.7,'pYel'],[-18.4,7.4,1.5,'pOrg']]) (y<y1?Q0:P).box(m,x,x+.32,y,y+h,1.86,2.02); for (const [z,y,h,m] of [[3.2,8.6,1.5,'pOrg'],[4.6,7.6,1.6,'pSil'],[6,8.9,1.3,'pYel']]) P.box(m,-22.56,-22.38,y,y+h,z,z+.32);
    const x0=T.x0+.2,x1=T.x1-.2,z0=2.2,z1=7.4,t=.26,h=4.1; for (const y of [YT+.3+h*.5,YT+.3+h]) { for (const z of [z0,(z0+z1)/2,z1]) roof.box('ochre',x0,x1,y-t,y,z-t/2,z+t/2); for (const x of [x0,(x0+x1)/2,x1]) roof.box('ochre',x-t/2,x+t/2,y-t,y,z0,z1); } for (const x of [x0,(x0+x1)/2,x1]) for (const z of [z0,z1]) roof.box('ochre',x-t/2,x+t/2,YT+.2,YT+.3+h,z-t/2,z+t/2); }
  // 파란 모임지붕
  { const Y=y1+HL,o=.45,a=G.x0-o,b=G.x1+o,c=G.z0-o,d=G.z1+o,xm=(a+b)/2,r0=c+(b-a)/2-1.2,r1=d-(b-a)/2+1.2,h=3.1,A=[a,Y,c],BB=[b,Y,c],C=[b,Y,d],DD=[a,Y,d],R0=[xm,Y+h,r0],R1=[xm,Y+h,r1]; for (const [m,k,rev] of [['rBlue',.14,0],['plain',0,1]]) { const q=p=>[p[0],p[1]+k,p[2]]; for (const f of [[A,R0,BB,BB],[BB,R0,R1,C],[C,R1,DD,DD],[DD,R1,R0,A]]) { const v=f.map(q); { const w=v[2]===v[3]||f[2]===f[3]?[v[0],v[1],v[2]]:v; const tri=(a,b,c)=>roof.add(m,(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3)); g.setIndex([0,1,2]); g.computeVertexNormals(); return g; })()); const T3=(a,b,c)=>{ const U=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],V=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],ny=U[2]*V[0]-U[0]*V[2]; (ny>0)===!rev?tri(a,b,c):tri(a,c,b); }; T3(w[0],w[1],w[2]); if (w.length>3) T3(w[0],w[2],w[3]); } } } for (const q of [[a,b,c,c+.15],[a,b,d-.15,d],[a,a+.15,c,d],[b-.15,b,c,d]]) roof.box('blueT',q[0],q[1],Y-.12,Y+.2,q[2],q[3]); for (const z of [r0+1,(r0+r1)/2,r1-1]) { roof.cyl('white',xm,Y+h,z,.32,.55); roof.cyl('metal',xm,Y+h+.55,z,.5,.2,.2); }
    occ(a,b,Y,Y+.2,c,d); for (let i=0;i<6;i++) { const z=11.5+i*4.4; roof.bar('metal',[G.x0+.3,Y-.05,z],[G.x1-.3,Y-.05,z],.12); for (let j=0;j<4;j++) roof.box('light',G.x0+3+j*4.8,G.x0+4.3+j*4.8,Y-.25,Y-.17,z-.2,z+.2); } }
  site.box('stucco',-40.6,-34.4,-.3,3.6,18,33); site.box('rGrey',-40.8,-34.4,3.6,3.72,17.8,33.2); solid(-40.6,-34.4,-1,3.6,18,33); occ(-40.6,-34.4,0,3.6,18,33);
  // 현관 벽돌 계단, 흰 난간벽
  { const x0=-26.6,x1=-23.4,n=7,g=H(-25),r=(GF-g)/n; site.box('brickB',x0-.4,x1+.4,0,GF-.02,.9,2); surf(x0-.4,x1+.4,.9,2,GF); for (let i=0;i<n-1;i++) { const z=.9-(n-1-i)*.32; site.box('brickB',x0,x1,0,g+r*(i+1),z,.95); } surf(x0,x1,.9-(n-1)*.32-.1,.9,g,GF,'z'); for (const x of [x0-.2,x1+.2]) { site.box('ret',x-.18,x+.18,0,GF+.55,-1.35,2); solid(x-.18,x+.18,0,GF+1,-1.35,2); } }
  // 초록 지붕 구름다리: 남쪽 동 2층 ↔ 체육관 2층
  { const x0=-13,x1=SW.x0,z0=2.9,z1=5.3; site.box('conc',x0,x1,y1-.55,y1-.02,z0-.1,z1+.1); surf(x0-.1,x1+.4,z0,z1,y1); occ(x0,x1,y1-.5,y1,z0,z1); for (const z of [z0-.1,z1+.1]) { site.box('conc',x0,x1,y1-.02,y1+.95,z-.08,z+.08); site.box('band',x0,x1,y1+.95,y1+1.02,z-.11,z+.11); solid(x0,x1,y1-.5,y1+1.4,z-.1,z+.1); }
    const n=9,P=t=>[z0-.15+(z1-z0+.3)*t,y1+1.75+1.15*Math.sin(Math.PI*t)]; for (let i=0;i<n;i++) { const [za,ya]=P(i/n),[zb,yb]=P((i+1)/n); site.quad('polyG',[x0,ya,za],[x0,yb,zb],[x1,yb,zb],[x1,ya,za]); } for (const z of [z0-.12,z1+.12]) site.quad('polyG',[x0,y1+1,z],[x1,y1+1,z],[x1,y1+1.75,z],[x0,y1+1.75,z]); for (let x=x0+.1;x<x1;x+=2) for (let i=0;i<n;i++) { const [za,ya]=P(i/n),[zb,yb]=P((i+1)/n); site.bar('frameG',[x,ya,za],[x,yb,zb],.06); if (!i) for (const z of [z0-.12,z1+.12]) site.bar('frameG',[x,y1+1,z],[x,y1+1.78,z],.06); }
    for (const x of [-9.4,-3.6]) { site.box('ochre',x-.24,x+.24,0,y1+3,z0-.75,z0-.2); solid(x-.24,x+.24,0,4,z0-.75,z0-.2); site.quad('ochre',[x-.24,y1+3,z0-.2],[x+.24,y1+3,z0-.2],[x+.24,y1+4.4,z0-.2],[x-.24,y1+4.4,z0-.2]); site.box('ochre',x-.24,x+.24,y1+3,y1+4.6,z0-1.25,z0-.2); site.box('ochre',x-.24,x+.24,0,y1-.5,z1-.1,z1+.4); solid(x-.24,x+.24,0,4,z1-.1,z1+.4); } }
}

/* ---------- 교정: 비탈과 단, 계단 ---------- */
export const trees=[]; const patches=[];
// 위가 평평하거나 한 방향으로 기운 땅 덩이. 옆면이 그대로 옹벽이 된다
function land(m,x0,x1,z0,z1,y,y2=y,ax='',side='ret') { const Y=(x,z)=>!ax?y:ax==='x'?y+(y2-y)*(x-x0)/(x1-x0):y+(y2-y)*(z-z0)/(z1-z0), P=(x,z)=>[x,Y(x,z),z], Q=(x,z)=>[x,-1.2,z]; site.quad(m,P(x0,z1),P(x1,z1),P(x1,z0),P(x0,z0)); site.quad(side,Q(x0,z1),Q(x1,z1),P(x1,z1),P(x0,z1)); site.quad(side,Q(x1,z0),Q(x0,z0),P(x0,z0),P(x1,z0)); site.quad(side,Q(x1,z1),Q(x1,z0),P(x1,z0),P(x1,z1)); site.quad(side,Q(x0,z0),Q(x0,z1),P(x0,z1),P(x0,z0)); surf(x0,x1,z0,z1,y,y2,ax); patches.push([x0,x1,z0,z1]); }
const over=(m,pts,f,d=.012)=>{ const g=new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])))).rotateX(-Math.PI/2),p=g.attributes.position; for (let i=0;i<p.count;i++) p.setY(i,f(p.getX(i),p.getZ(i))+d); g.computeVertexNormals(); site.add(m,g); }, rect=(m,x0,x1,z0,z1,f,d)=>over(m,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]],f,d);
// 계단: dir 방향으로 올라간다. 디딤판 밝은 색, 챌면 어두운 색
function steps(x0,x1,z0,z1,ya,yb,dir,m='conc',nose='dark') { const X=dir[1]==='x',up=dir[0]==='+',L=X?x1-x0:z1-z0,n=Math.max(2,Math.round((yb-ya)/.16)),r=(yb-ya)/n,t=L/n; for (let i=0;i<n;i++) { const a=i*t,b=L+.001,[p,q]=up?[a,b]:[L-b,L-a],top=ya+r*(i+1),e=up?a:L-a; X?site.box(m,x0+p,x0+q,ya-.4,top,z0,z1):site.box(m,x0,x1,ya-.4,top,z0+p,z0+q); const [c,d]=up?[e-.012,e+.05]:[e-.05,e+.012]; for (const [h0,h1] of [[top-r+.01,top-.045]]) X?site.box(nose,x0+(up?e-.012:e-.002),x0+(up?e+.002:e+.012),h0,h1,z0,z1):site.box(nose,x0,x1,h0,h1,z0+(up?e-.012:e-.002),z0+(up?e+.002:e+.012)); }
  const h=t*.5; X?surf(up?x0-h:x0,up?x1:x1+h,z0,z1,up?ya:yb,up?yb:ya,'x'):surf(x0,x1,up?z0-h:z0,up?z1:z1+h,up?ya:yb,up?yb:ya,'z'); }
const railing=(a,b,ya,yb=ya,m='metal',hs=[.5,1.02])=>{ const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/1.8)); for (let i=0;i<=n;i++) { const t=i/n,y=ya+(yb-ya)*t; site.bar(m,[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t],[a[0]+(b[0]-a[0])*t,y+1.05,a[1]+(b[1]-a[1])*t],.05); } for (const h of hs) site.bar(m,[a[0],ya+h,a[1]],[b[0],yb+h,b[1]],.055); solid(Math.min(a[0],b[0])-.05,Math.max(a[0],b[0])+.05,Math.min(ya,yb)-.3,Math.max(ya,yb)+1.2,Math.min(a[1],b[1])-.05,Math.max(a[1],b[1])+.05); };
function grounds() {
  const {x0,x1,z0,z1}=SITE, h=x=>H(x), U=UP0, L=levels[0], F=new Frame(0,0), px=(a,b,c,d,m='plz')=>land(m,a,b,c,d,h(a),h(b),'x');
  /* 땅 */
  px(x0,0,z0,2,'plz'); px(0,x1,z0,-26.6,'asphalt'); px(x0,-13,2,41,'pavG'); px(-6,SW.x0,2,14,'pavG'); px(SW.x0,SW.x1,2,12.5,'pavG');
  land('pavG',-13,-6,2,41,1.5,COURT,'z'); land('pavG',-6,SW.x0,18.4,20,U); 
  land('soil',0,9,-13,-7,3.35); land('paver',9,17,-13,2.6,U); land('paver',10.2,17,-16.3,-13,U); land('paver',17,54,-16.3,2.6,U);           // 화단, 계단 위 마당, 안뜰
  land('paver',SW.x0,x1,12.5,20,U); land('paver',60.2,x1,2.6,12.5,U); land('paver',64.2,x1,-16.3,2.6,U); land('asphalt',68.2,x1,-26.6,-16.3,h(70),U,'z'); // 남쪽·동쪽 마당
  land('sand',-6,65,20,61,FIELD); land('grass',-6,12,61,z1,FIELD); land('grass',15,65,61,z1,FIELD); land('grass',65,x1,26,z1,4.9); land('paver',65,x1,20,26,U,4.9,'z');
  land('soil',x0,-38,41,z1,h(x0),COURT,'x'); land('pavG',-38,-6,41,z1,COURT); land('conc',12,15,61,z1,h(12));
  /* 정문 앞마당: 붉은 보도블록, 남쪽은 회색 보도, 사이에 배수로 */
  const hx=x=>h(x); over('pavG',[[x0,-13],[-24,-4.4],[-6,-3.2],[-6,2],[x0,2]],hx); { const a=[x0+.2,-13],b=[-24,-4.4]; const d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d),n=[-d[1]/l*.2,d[0]/l*.2]; over('metal',[[a[0]-n[0],a[1]-n[1]],[b[0]-n[0],b[1]-n[1]],[b[0]+n[0],b[1]+n[1]],[a[0]+n[0],a[1]+n[1]]],hx,.02); for (let i=0;i<62;i++) { const t=i/62,x=a[0]+d[0]*t,z=a[1]+d[1]*t; over('dark',[[x-n[0]*.7,z-n[1]*.7],[x+.09-n[0]*.7,z+.04-n[1]*.7],[x+.09+n[0]*.7,z+.04+n[1]*.7],[x+n[0]*.7,z+n[1]*.7]],hx,.026); } }
  for (let i=0;i<5;i++) rect('line',-20+i*2.6,-19.9+i*2.6,-10.9,-6.4,hx,.022); for (let i=0;i<6;i++) rect('line',-35,-29.6,-33+i*2.6,-32.9+i*2.6,hx,.02); for (const [i,x] of [[0,-32.2],[1,-32.4],[3,-32.2]]) prop(L,F,'car',x,-31.7+i*2.6,h(x),1); for (const x of [2,7.5,13,34,40]) prop(L,F,'car',x,-38,h(x),1);
  // 체육관 앞 벽돌 화단 (정문 쪽), 노란 점자 블록
  for (let i=0;i<8;i++) { const a=-36.4+i*1.1,y=h(a); for (let j=0;j<2;j++) for (let k=0;k<3;k++) site.box((i+j+k)%3?'brickB':'brick',a+k*.366+j*.06,a+k*.366+.34+j*.06,y-.2+j*.24,y+.03+j*.24,-.35,.0); site.box('soil',a,a+1.1,y-.1,y+.22,0,1.82); site.box('hedge',a+.08,a+1.02,y+.2,y+.66+(i%3)*.08,.25,1.7); } solid(-36.5,-27.55,-.5,1.6,-.38,2);
  for (let i=0;i<9;i++) rect('pYel',-37+i*1.5,-36.68+i*1.5,-2.3,-1.98,hx,.02);
  // 저층부 둘레 화단 턱
  { const o=1.9,q=podium.slice(3,-1).map(([x,z],i,A)=>{ const a=A[Math.max(0,i-1)],b=A[Math.min(A.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz); return [x-dz/l*o,z+dx/l*o]; }), inner=podium.slice(3,-1); over('grass',[...q,...inner.reverse()],hx,.1); for (let i=0;i<q.length-1;i++) { const y=h(q[i][0]); site.seg('conc',q[i],q[i+1],y-.2,y+.16,.18); }
    [[1,1.02],[4,.95],[7,1],[9,.95],[12,1],[15,.96],[17,1.02]].forEach(([i,s])=>{ const a=podium[i+3],b=q[i]; if (!b) return; const x=(a[0]+b[0])/2-.1,z=(a[1]+b[1])/2; trees.push({k:'niwa',x,z,y:h(x),s,r:i*1.3}); solid(x-.15,x+.15,0,3,z-.15,z+.15); }); trees.push({k:'niwa',x:-15.6,z:-11.9,y:h(-15.6),s:.95,r:2},{k:'niwa',x:-13.2,z:-11.8,y:h(-13.2),s:.9,r:4}); for (const x of [-15.6,-13.2]) solid(x-.15,x+.15,0,3,-12,-11.7); }
  site.box('conc',-27.3,-26.1,h(-26.7)-.1,h(-26.7)+.42,-18.7,-16.7); solid(-27.2,-26.2,0,4,-18.6,-16.8);
  /* 큰 계단: 앞마당 → 안뜰 높이 */
  steps(0,9,-7,.6,h(0),U,'+x','band'); land('ret',0,9,.6,2.6,h(0)+1.0,U+.75,'x'); surfs.pop(); solid(0,9,0,U+1.2,.7,2.6); for (const z of [.68,2.5]) site.bar('blueT',[0,h(0)+1.03,z],[9,U+.78,z],.2);
  { const a=surfG; for (const [,v] of a) { const i=v.findIndex(o=>o.x0===0&&o.x1===9&&o.z0===.6); if (i>=0) v.splice(i,1); } }
  railing([.1,-7.1],[9,-7.1],h(0)+.1,U,'metal'); railing([9,-13],[9,-7.1],U); railing([.2,-3],[9,-3],h(0)+.1,U,'metal'); site.box('ret',-.2,.05,.8,3.55,-13,-7); solid(-.2,.05,0,3.7,-13,-7);
  // 층계 위 흰 아치 지붕: 계단을 따라 올라간다
  { const zc=-5.1,R=2.5,rib=(x,y,w=.16)=>{ const n=12; for (let i=0;i<n;i++) { const p=t=>{ const a=-1+2*t; return [x,y+1.05*(1-a*a),zc+a*R]; }; for (const [dy,t] of [[0,w],[.34,w*.7]]) { const A=p(i/n),C=p((i+1)/n); site.bar('band',[A[0],A[1]+dy,A[2]],[C[0],C[1]+dy,C[2]],t); } const A=p((i+.5)/n); site.bar('band',A,[A[0],A[1]+.34,A[2]],.07); } }; for (let i=0;i<10;i++) { const x=1.4+i*1.55,y=Math.min(U,h(0)+(U-h(0))*x/9)+2.75; rib(x,y); if (i%3===0) for (const z of [zc-R,zc+R]) { site.bar('band',[x,y-3,z],[x,y,z],.12); solid(x-.08,x+.08,y-3,y,z-.08,z+.08); } } for (const z of [zc-R,zc,zc+R]) { const d=z===zc?1.05:0; site.bar('band',[1.4,h(0)+(U-h(0))*1.4/9+2.75+d,z],[9,U+2.75+d,z],.1); site.bar('band',[9,U+2.75+d,z],[15.35,U+2.75+d,z],.1); } }
  // 푸른 폴리카보네이트 차양 둘
  const vault=(m,x0,x1,z0,z1,y,rise,n=8)=>{ for (let i=0;i<n;i++) { const p=t=>[x0+(x1-x0)*t,y+rise*Math.sin(Math.PI*(.12+.76*t))],[xa,ya]=p(i/n),[xb,yb]=p((i+1)/n); site.quad(m,[xa,ya,z1],[xb,yb,z1],[xb,yb,z0],[xa,ya,z0]); for (let z=z0;z<=z1+.01;z+=(z1-z0)/Math.max(2,Math.round((z1-z0)/2))) site.bar('metal',[xa,ya-.03,z],[xb,yb-.03,z],.06); } for (const x of [x0,x1]) for (const z of [z0+.1,z1-.1,...((z1-z0)>5?[(z0+z1)/2]:[])]) { const b0=h(x); site.cyl('metal',x,b0-.1,z,.05,y+.3-b0); solid(x-.07,x+.07,0,4,z-.07,z+.07); } };
  vault('polyB',-7.2,-4.2,-10.9,-3.6,4.0,.75); vault('polyB',-11.8,-7.4,-12.9,-11,4.35,.5); vault('polyG',-38.4,-34.2,-24,-14.5,2.35,.85);
  for (let i=0;i<9;i++) { const x=-36.4,z=-23.4+i*.95,y=h(x); for (const s of [-.5,.5]) site.add('dark',new THREE.TorusGeometry(.31,.025,6,16),new THREE.Matrix4().makeTranslation(x+s,y+.33,z)); site.bar(['pRed','blueT','metal'][i%3],[x-.5,y+.36,z],[x+.05,y+.75,z],.04); site.bar('metal',[x+.05,y+.75,z],[x+.5,y+.36,z],.04); site.bar('dark',[x-.18,y+.6,z],[x-.18,y+.9,z],.05); solid(x-.8,x+.8,0,y+1,z-.15,z+.15); }
  for (const [x,c] of [[-2.4,'blueT'],[-1.5,'pRed']]) { const y=h(x); site.box('frameD',x-.36,x+.36,y,y+.95,-8.4,-7.7); site.box(c,x-.4,x+.4,y+.95,y+1.03,-8.45,-7.65); solid(x-.4,x+.4,0,y+1,-8.45,-7.65); }
  // 계단 옆 화단
  for (const [x,z,s] of [[1.6,-11.6,1],[4,-10.2,.8],[6.4,-11.8,1],[2.6,-8.6,.7],[7.4,-8.8,.75]]) site.add('hedge',new THREE.IcosahedronGeometry(1,2),new THREE.Matrix4().makeScale(1.1*s,.75*s,1*s).setPosition(x,3.35+.5*s,z)); prop(L,F,'bench',3.6,-7.7,3.35);
  /* 서쪽 길 → 남쪽 마당 계단, 농구장 → 운동장 계단, 마당 → 운동장 계단 */
  const gy=1.5+1.5*(16.2-2)/39; land('ret',-6,SW.x0,14,18.4,gy-.3); steps(-6,SW.x0,14,18.4,gy,U,'+x','conc'); railing([-6,14],[SW.x0,14],gy,U); railing([-6,18.4],[SW.x0,18.4],gy,U); railing([-6,18.4],[-6,20],U); railing([-6,20],[14.6,20],U); railing([24.4,20],[65,20],U); railing([SW.x0,12.5],[SW.x0,14],U);
  steps(14.6,24.4,20,22.1,FIELD,U,'-z','band'); steps(-8.4,-6,43,47,COURT,FIELD,'+x','conc'); for (const [a,b] of [[20,43],[47,z1]]) railing([-6,a],[-6,b],FIELD,FIELD,'fence'); railing([-38,41],[-13,41],COURT,COURT,'fence'); 
  steps(12,15,61,z1,h(12),FIELD,'-z','conc'); for (const x of [12,15]) railing([x,61],[x,z1],FIELD,FIELD,'fence'); railing([65,26],[65,z1],4.9,4.9,'fence'); steps(x1-1.2,x1,6,10,h(x1),U,'-x','conc');
  // 조회대: 붉은 바닥, 흰 아치 지붕
  over('court2',[[16.2,12.6],[22.8,12.6],[22.8,20],[16.2,20]],()=>U,.012); { const cx=19.5,R=9,z=[16.6,19.7],n=26,p=t=>{ const a=-1+2*t; return [cx+a*R,U+.25+4.1*(1-a*a)]; }; for (let i=0;i<n;i++) { const [xa,ya]=p(i/n),[xb,yb]=p((i+1)/n),k=.55+.45*Math.sin(Math.PI*(i+.5)/n),zm=(z[0]+z[1])/2,za=zm-(z[1]-z[0])/2*k,zb=zm+(z[1]-z[0])/2*k; site.quad('white',[xa,ya+.22,zb],[xb,yb+.22,zb],[xb,yb+.22,za],[xa,ya+.22,za]); site.quad('white',[xb,yb,zb],[xa,ya,zb],[xa,ya,za],[xb,yb,za]); for (const q of [za,zb]) site.quad('white',...(q===zb?[[xa,ya,q],[xb,yb,q],[xb,yb+.22,q],[xa,ya+.22,q]]:[[xb,yb,q],[xa,ya,q],[xa,ya+.22,q],[xb,yb+.22,q]])); } for (const x of [cx-5.4,cx+5.4]) for (const q of z) { site.cyl('white',x,U,q,.09,2.75); solid(x-.12,x+.12,U,U+3,q-.12,q+.12); } for (const s of [-1,1]) { site.box('ret',cx+s*8.6-.5,cx+s*8.6+.5,U,U+.6,17.2,19.1); solid(cx+s*8.6-.5,cx+s*8.6+.5,U,U+1,17.2,19.1); } }
  for (let i=0;i<3;i++) { const x=34+i*1.7; site.cyl('metal',x,U,14.2,.05,8.4-(i!==1)*.8); solid(x-.1,x+.1,U,U+3,14.1,14.3); }
  for (const x of [5,44]) { site.box('granG',x-1.4,x+1.4,U,U+.85,18.4,19.1); solid(x-1.4,x+1.4,U,U+.9,18.4,19.1); for (let i=0;i<4;i++) site.box('metal',x-1.05+i*.7,x-1+i*.7,U+.85,U+1.1,18.7,18.75); }
  // 안뜰
  for (const [a,b,c,d] of [[23,33.5,-15.6,-11.5],[38,51,-15.6,-11.5],[33.4,35.5,-2.2,2],[41,51,-3,2]]) { site.box('ret',a,b,U,U+.35,c,d); site.box('grass',a+.15,b-.15,U+.33,U+.37,c+.15,d-.15); solid(a,b,U,U+.7,c,d); } for (const [x,z] of [[25,-9.6],[29,-9.6],[41,-9.6],[46,-9.6],[43,-4.4],[48,-4.4]]) prop(L,F,'bench',x,z,U);
  /* 운동장: 축구 골대, 트랙 선은 항공사진에 없어 뺐다. 농구장: 보라색 */
  for (const [x,s] of [[-3.4,-1],[62.2,1]]) { const y=FIELD; for (const z of [37.5,43.5]) { site.cyl('white',x,y,z,.06,2.4); site.bar('white',[x,y+2.4,z],[x+s*1.5,y,z],.05); solid(x-.1,x+.1,y,y+2.4,z-.1,z+.1); } site.bar('white',[x,y+2.4,37.5],[x,y+2.4,43.5],.1); site.bar('white',[x+s*1.5,y+.04,37.5],[x+s*1.5,y+.04,43.5],.05); }
  { const y=()=>COURT, l=(a,b,c,d)=>rect('line',a,b,c,d,y,.03); rect('courtO',-34,-7,42,57.2,y,.012); rect('courtI',-29.4,-11.6,45,53.8,y,.018); for (const z of [47.1,51.3]) { rect('orange',-34,-28.4,z-.35,z+.35,y,.024); rect('orange',-12.6,-7,z-.35,z+.35,y,.024); } l(-33.2,-7.8,42.7,42.77); l(-33.2,-7.8,56.4,56.47); l(-33.2,-33.13,42.7,56.4); l(-7.87,-7.8,42.7,56.4); l(-20.54,-20.46,42.7,56.4); for (const [cx,r,a0,a1] of [[-20.5,1.8,0,6.2832],[-31.6,6.2,-1.3,1.3],[-9.4,6.2,1.84,4.44]]) { const n=40; for (let i=0;i<n;i++) { const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n; site.bar('line',[cx+Math.cos(a)*r,COURT+.025,49.4+Math.sin(a)*r],[cx+Math.cos(b)*r,COURT+.025,49.4+Math.sin(b)*r],.05); } }
    for (const [x,s] of [[-34.3,1],[-6.8,-1]]) { site.cyl('dark',x,COURT,49.4,.1,3.4); solid(x-.15,x+.15,COURT,6,49.25,49.55); site.bar('dark',[x,COURT+3.3,49.4],[x+s*1.1,COURT+3.4,49.4],.1); site.box('white',x+s*1.2-.03,x+s*1.2+.03,COURT+2.9,COURT+3.95,48.5,50.3); site.add('court2',new THREE.TorusGeometry(.23,.02,6,18).rotateX(Math.PI/2),new THREE.Matrix4().makeTranslation(x+s*1.55,COURT+3.05,49.4)); } for (const x of [-30,-14]) { site.cyl('metal',x,COURT,58.6,.09,8); solid(x-.1,x+.1,COURT,6,58.5,58.7); site.box('white',x-.5,x+.5,COURT+7.8,COURT+8.1,58.2,58.7); } }
  /* 울타리와 문: 정문(서), 후문(북·동·남) */
  const gates=[['w',-14.1,-3.6],['n',30,33.5],['e',6,10],['s',12,15]], post=(x,z,y,h=2.3,r=.3)=>{ site.box('granG',x-r,x+r,y-.5,y+h,z-r,z+r); site.box('band',x-r-.05,x+r+.05,y+h,y+h+.12,z-r-.05,z+r+.05); solid(x-r,x+r,y-1,y+h,z-r,z+r); };
  const fy=(x,z)=>groundAt(Math.max(x0+.3,Math.min(x1-.3,x)),Math.max(z0+.3,Math.min(z1-.3,z)),20);
  const run=(ax,c,a,b)=>{ const n=Math.max(1,Math.round((b-a)/2.4)); for (let i=0;i<n;i++) { const p=a+(b-a)*i/n,q=a+(b-a)*(i+1)/n,P=(t,y)=>ax==='z'?[c,y,t]:[t,y,c], y0=fy(...(ax==='z'?[c,p+.05]:[p+.05,c])), y1=fy(...(ax==='z'?[c,q-.05]:[q-.05,c])); for (const [m,h,t] of [['fence',.25,.05],['fence',1.72,.05]]) site.bar(m,P(p,y0+h),P(q,y1+h),t); site.bar('fence',P(p,y0-.1),P(p,y0+1.85),.08); for (let j=1;j<14;j++) { const t=p+(q-p)*j/14,y=y0+(y1-y0)*j/14; site.bar('fence',P(t,y+.12),P(t,y+1.8),.022); } const lo=Math.min(y0,y1)-2,hi=Math.max(y0,y1)+2.2; ax==='z'?solid(c-.1,c+.1,lo,hi,p,q):solid(p,q,lo,hi,c-.1,c+.1); } };
  for (const [s,ax,c,a,b] of [['w','z',x0,z0,z1],['n','x',z0,x0,x1],['e','z',x1,z0,z1],['s','x',z1,x0,x1]]) { const [,p,q]=gates.find(k=>k[0]===s); run(ax,c,a,p); run(ax,c,q,b); const y=ax==='z'?H(c):H((p+q)/2); for (const t of [p,q]) ax==='z'?post(c,t,y,s==='w'?2.6:2,s==='w'?.5:.28):post(t,c,H(t),2,.28); }
  { const y=H(x0); for (let i=0;i<18;i++) site.box('metal',x0+.6,x0+.65,y+.1,y+1.35,-21.8+i*.42,-21.76+i*.42); for (const e of [.12,1.33]) site.box('metal',x0+.58,x0+.67,y+e,y+e+.07,-21.9,-14.5); }
  // 나무
  const t=(k,...ps)=>ps.forEach(([x,z,s=1])=>{ const y=groundAt(x,z,20); trees.push({k,x,z,y:y-.05,s:s*(.9+rnd()*.25),r:rnd()*6}); solid(x-.2,x+.2,y,y+3,z-.2,z+.2); });
  t('pine',[2,14.6,.7],[9.5,15,.8],[31,15.4,.75],[40.5,15.2,.8],[43,15,.7],[51,15.2,.8],[53.6,15,.75],[46,60.2,1],[4,-10.8,.55]); t('kaki',[26,-13.6,.85],[30.5,-13.4,.8],[41,-13.6,.85],[47,-13.4,.9],[46,-.8,.75]);
  t('zel',...Array.from({length:9},(_,i)=>[1+i*7.2+(i>1?3:0),63.6,.85]),...Array.from({length:7},(_,i)=>[69.4,28+i*5.4,.8]),[69.8,-13,.8],[69.6,-6,.9],[69.4,0,.8],[70,14,.8],[-36.5,62.5,.8],[-28,62.8,.7],[-20,62.6,.8],[-12,63,.7]); t('ginkgo',...Array.from({length:6},(_,i)=>[-40.2,-36+i*2.6,.45]),...Array.from({length:7},(_,i)=>[-11.4,10+i*4.2,.42]),[-39.6,44,.7],[-39.8,51,.75],[-39.7,58,.7]);
  for (const [a,b,c,d] of [[-22.4,-13.4,38.6,40.4],[-33.5,-23.5,38.6,40.4]]) { const y=h(a); site.box('hedge',a,b,y,y+1,c,d); solid(a,b,y,y+1,c,d); } for (const [a,b,c,d] of [[-12.9,-10.2,8.4,37]]) for (let z=c;z<d;z+=3.6) { const y=1.5+1.5*(z-2)/39; site.box('hedge',a+.2,b-.9,y-.1,y+.75,z,z+3); solid(a,b-.9,y,y+.8,z,z+3); } for (const [a,b] of [[26,64]]) { site.box('hedge',a,b,U,U+.55,13,13.7); solid(a,b,U,U+.7,13,13.7); }
}
function treeProto(k) { // 잎 카드 묶음 + 줄기
  const C={ kaki:{h:4.6,r:2.1,n:80,s:1.5,y:.9}, pine:{h:7.5,r:1.9,n:90,s:1.5,y:1.4}, ginkgo:{h:8.5,r:2,n:100,s:1.6,y:1.7}, zel:{h:7,r:2.7,n:100,s:1.8,y:.9}, niwa:{h:3,r:1,n:0,s:1,y:1} }[k], p=[],n=[],uv=[],ix=[],V=new THREE.Vector3(),q=new THREE.Quaternion();
  const c=new THREE.Vector3(0,C.h*.66,0); for (let i=0;i<C.n;i++) { const a=rnd()*6.28,e=Math.acos(2*rnd()-1),R=C.r*(.45+.55*Math.cbrt(rnd())); let d=new THREE.Vector3(Math.sin(e)*Math.cos(a)*R,Math.cos(e)*R*C.y,Math.sin(e)*Math.sin(a)*R); if (k==='pine') { const l=(d.y/C.r/C.y+1)/2,t=Math.floor(l*5)/5; d.y=(t*2-1)*C.r*C.y; const m=1.15-t*.85; d.x*=m; d.z*=m; } if (k==='ginkgo') { const l=(d.y/C.r/C.y+1)/2; d.x*=1.25-l*.8; d.z*=1.25-l*.8; }
    q.setFromEuler(new THREE.Euler(rnd()*6.28,rnd()*6.28,rnd()*6.28)); const s=C.s*(.6+rnd()*.5)/2,b=p.length/3,o=d.clone().normalize(); o.y+=.35; o.normalize(); for (const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]) { V.set(x*s,y*s,0).applyQuaternion(q).add(d).add(c); p.push(V.x,V.y,V.z); n.push(o.x,o.y,o.z); uv.push((x+1)/2,(y+1)/2); } ix.push(b,b+1,b+2,b,b+2,b+3); }
  const L=new THREE.BufferGeometry(); L.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); L.setAttribute('normal',new THREE.Float32BufferAttribute(n,3)); L.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); L.setIndex(ix);
  const P=new Part('t'); P.cyl('trunk',0,0,0,.17,C.h*.62,.09,8); for (let i=0;i<6;i++) { const a=i*1.05+rnd(); P.bar('trunk',[0,C.h*(.34+i*.05),0],[Math.cos(a)*C.r*.6,C.h*(.55+i*.05),Math.sin(a)*C.r*.6],.07); }
  if (k==='niwa') { P.b={}; const q=[[0,1.05,0],[.12,1.75,.05],[-.1,2.4,0],[.05,2.95,0]]; for (let i=0;i<3;i++) P.bar('trunk',q[i],q[i+1],.13-i*.03); P.bar('trunk',[0,0,0],[0,1.1,0],.16); for (const [x,y,z,r] of [[.85,1.25,.2,.52],[-.8,1.45,-.25,.55],[.2,1.65,.8,.45],[-.15,1.75,-.8,.45],[.7,2.1,-.1,.46],[-.65,2.25,.2,.44],[.05,2.75,0,.58],[.02,3.1,0,.36]]) { P.bar('trunk',[0,y-.35,0],[x,y-.08,z],.06); P.add('pineleaf',new THREE.IcosahedronGeometry(r,2),new THREE.Matrix4().makeScale(1,.4,1).setPosition(x,y,z)); } }
  if (k==='kaki') for (let i=0;i<34;i++) { const a=rnd()*6.28,e=Math.acos(2*rnd()-1),R=C.r*.92; P.add('fruit',new THREE.SphereGeometry(.075,7,5),new THREE.Matrix4().makeTranslation(Math.sin(e)*Math.cos(a)*R,c.y+Math.cos(e)*R*C.y,Math.sin(e)*Math.sin(a)*R)); }
  return { L,P };
}

/* ---------- 주변 동네 (OSM) ---------- */
function town(M) {
  const P=new Part('동네'), V=[0xf0e6d6,0xe2d3c0,0xd8c3ae,0xcfcac0,0xe9e2d4,0xc79a80,0xb98268,0xdcd8cf].map(c=>new THREE.Color(c)), Rf=[0x4f8f70,0x8c8d88,0xa09a8e,0x5f9a7c,0x8f4f3c,0x4a74b8,0x7a4638,0x5d5a58].map(c=>new THREE.Color(c));
  for (const [f,...q] of BLD) { const pts=[]; for (let i=0;i<q.length;i+=2) pts.push(new THREE.Vector2(q[i]+4,q[i+1]-2)); for (const v of pts) { v.x+=4; v.y-=2; } const gy=H(pts[0].x), h=f*3+1.6, g=new THREE.ExtrudeGeometry(new THREE.Shape(pts),{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2), p=g.attributes.position,n=g.attributes.normal, w=V[rnd()*V.length|0],r=Rf[rnd()*Rf.length|0]; const S0={p:[],n:[]},T0={p:[],n:[]}; for (let i=0;i<p.count;i++) { const o=Math.abs(n.getY(i))>.5?T0:S0; o.p.push(p.getX(i),p.getY(i)+gy-1,p.getZ(i)); o.n.push(n.getX(i),n.getY(i),n.getZ(i)); }
    for (const [o,m,c] of [[S0,'house',w],[T0,'hroof',r]]) { const e=new THREE.BufferGeometry(); e.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3)); e.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3)); P.add(m,e,null,c); }
    let a=1e9,b=-1e9,c=1e9,d=-1e9; for (const v of pts) { a=Math.min(a,v.x); b=Math.max(b,v.x); c=Math.min(c,-v.y); d=Math.max(d,-v.y); } solid(a,b,gy-1,gy+h-1,c,d); if (a>-90&&b<110&&c>-90&&d<120) occ(a,b,gy-1,gy+h-1,c,d); }
  ROAD.forEach(([w,...q],k)=>{ for (let i=0;i+3<q.length;i+=2) { const a=[q[i]+4,-q[i+1]+2],b=[q[i+2]+4,-q[i+3]+2],L=Math.hypot(b[0]-a[0],b[1]-a[1]); if (L<.1||Math.hypot((a[0]+b[0])/2-10,(a[1]+b[1])/2)>300||(a[0]>-44&&b[0]<70&&a[1]>-30&&a[1]<60&&b[0]>-44&&a[0]<70)) continue; const n=Math.ceil(L/8),nx=-(b[1]-a[1])/L*w/2,nz=(b[0]-a[0])/L*w/2,e=w*.22/L; for (let j=0;j<n;j++) { const t0=j/n-(j?0:e),t1=(j+1)/n+(j===n-1?e:0),P0=[a[0]+(b[0]-a[0])*t0,a[1]+(b[1]-a[1])*t0],P1=[a[0]+(b[0]-a[0])*t1,a[1]+(b[1]-a[1])*t1],v=(p,s)=>{ let x=p[0]+nx*s,z=p[1]+nz*s; if (inSite(x,z)) { if (x<SITE.x0+6) x=SITE.x0; else if (x>SITE.x1-6) x=SITE.x1; else if (z<0) z=SITE.z0; else z=SITE.z1; } return [x,H(x)+.02+w*.0006,z]; }; P.quad('road',v(P0,1),v(P1,1),v(P1,-1),v(P0,-1)); } } });
  for (const q of PARK) { const s=[]; for (let i=0;i<q.length;i+=2) s.push(new THREE.Vector2(q[i],q[i+1])); P.add('grass',new THREE.ShapeGeometry(new THREE.Shape(s)).rotateX(-Math.PI/2),new THREE.Matrix4().makeTranslation(0,H(q[0])+.3,0)); }
  return P.build(M);
}

/* ---------- 조립 ---------- */
export function buildSchool() {
  const M=materials(), root=new THREE.Group(); M.fruit=S(0xe8792b,.5); M.pineleaf=T(tex(128,.5,.5,(g,s)=>{ g.fillStyle='#35512c'; g.fillRect(0,0,s,s); for (let i=0;i<700;i++) { g.fillStyle=['#446539','#27401f','#587a45','#1f3319'][rnd()*4|0]; g.fillRect(rnd()*s,rnd()*s,1.5,5); } }),1);
  mainBuilding(); gym(); grounds();
  const at=new THREE.CanvasTexture(AT.c); at.colorSpace=THREE.SRGBColorSpace; at.anisotropy=8; const sm=S(0xffffff,.7,0,{map:at});
  const protos={}, geo=k=>{ if (protos[k]) return protos[k]; const P=new Part(k); for (const [c,x,y,z,w,h,d] of PR[k]) P.add('props',new THREE.BoxGeometry(w,h,d),new THREE.Matrix4().makeTranslation(x,y+h/2,z),new THREE.Color(c)); return protos[k]=P.build(M).children[0].geometry; };
  const mt=new THREE.Matrix4(), out=levels.map((L,l)=>{ const g=new THREE.Group(), body=L.body.build(M), ceil=L.ceil.build(M), stuff=new THREE.Group(); body.add(signMesh(l,sm)); for (const k in L.inst) { const I=new THREE.InstancedMesh(geo(k),M.props,L.inst[k].length); L.inst[k].forEach(([x,y,z,a],i)=>I.setMatrixAt(i,mt.makeRotationY(a).setPosition(x,y,z))); if (k==='car') L.inst[k].forEach((_,i)=>I.setColorAt(i,new THREE.Color([0xf2f2ef,0x4a5058,0xb9bdc0,0x6d1f24][i%4]))); I.castShadow=I.receiveShadow=true; I.name=k; I.computeBoundingSphere(); stuff.add(I); }
    g.add(body,ceil,stuff); root.add(g); return { g,body,ceil,stuff }; });
  // 칠판
  const bc=document.createElement('canvas'); bc.width=1024; bc.height=300; { const g=bc.getContext('2d'); g.fillStyle='#2f5a48'; g.fillRect(0,0,1024,300); noise(g,1024,300,5000,.05,4); g.fillStyle='#15181b'; g.fillRect(330,20,364,215); g.fillStyle='#e9f1f7'; g.fillRect(338,28,348,199); g.fillStyle='#31508c'; g.font='700 38px '+FONT; g.textAlign='center'; g.fillText('오늘의 학습 목표',512,95); g.fillStyle='#55626e'; g.font='500 24px '+FONT; g.fillText('배움이 즐겁고 꿈이 영그는',512,150); g.fillText('행복한 서신교육',512,185); g.fillStyle='rgba(255,255,255,.86)'; g.textAlign='left'; g.font='500 34px '+FONT; g.fillText('10월 14일',30,60); g.fillText('y = 2x + 1',60,140); g.fillText('(-1, -1)  (0, 1)',60,190); g.fillText('떠든 사람',820,60); g.fillText('숙제  p.84',800,140); }
  const bt=new THREE.CanvasTexture(bc); bt.colorSpace=THREE.SRGBColorSpace; bt.anisotropy=8; const bm=S(0xffffff,.55,0,{map:bt}), bg=new THREE.PlaneGeometry(1,1.18); boards.forEach(([l,x,y,z,r,w])=>{ const m=new THREE.Mesh(bg,bm); m.scale.set(w,1,1); m.position.set(x,y,z); m.rotation.y=r; m.receiveShadow=true; out[l].body.add(m); });
  // 문짝
  const leafs=['door','gdoor'].map(k=>{ const D=doors.filter(d=>d.k===k), P=new Part(k); if (k==='door') { for (const [c,x,y,w,h,t] of [[0xc98f55,0,0,1,.62,.04],[0xc98f55,-.36,.62,.28,.28,.04],[0xc98f55,.36,.62,.28,.28,.04],[0xc98f55,0,.9,1,.1,.04],[0xb9d3d8,0,.62,.44,.28,.012],[0x7a5533,0,.05,.86,.03,.05],[0xd9dcdc,-.4,.44,.05,.09,.07]]) P.add('props',new THREE.BoxGeometry(w,h,t),new THREE.Matrix4().makeTranslation(x,y+h/2,0),new THREE.Color(c)); } else for (const [c,x,y,w,h,t] of [[0x6d747a,0,0,1,.05,.05],[0x6d747a,0,.96,1,.04,.05],[0x6d747a,-.475,0,.05,1,.05],[0x6d747a,.475,0,.05,1,.05],[0x9db8c0,0,.05,.9,.91,.01],[0xe8eaea,.4,.35,.02,.22,.1]]) P.add('props',new THREE.BoxGeometry(w,h,t),new THREE.Matrix4().makeTranslation(x,y+h/2,0),new THREE.Color(c));
    return { D, G:P.build(M).children[0].geometry }; });
  const gm=M.props.clone(); gm.transparent=true; gm.opacity=.55; for (let l=0;l<NF;l++) leafs.forEach(({D,G},i)=>{ const d=D.filter(q=>q.l===l); if (!d.length) return; const I=new THREE.InstancedMesh(G,i?gm:M.props,d.length); I.castShadow=!i; I.receiveShadow=true; I.frustumCulled=false; d.forEach((q,j)=>{ q.I=I; q.j=j; doorPose(q); }); out[l].stuff.add(I); });
  const rf=roof.build(M), st=site.build(M); root.add(rf,st,town(M));
  // 나무
  const LC={ kaki:['#7f8a35','#b9762b','#94902f','#c4582a','#6b7a30'], pine:['#3d5f34','#4c6f3b','#2f4d2b'], ginkgo:['#e0b52e','#d4a424','#ecc94a','#b9a83a'], zel:['#a9672f','#8b7a34','#bb7d38','#74803a'], niwa:['#33502c'] };
  for (const k in LC) { const T0=trees.filter(t=>t.k===k),{L,P}=treeProto(k),lm=T(leafCard(LC[k]),1,{side:THREE.DoubleSide,alphaTest:.45}),geos=[...(k==='niwa'?[]:[[L,lm]]),...P.build(M).children.map(m=>[m.geometry,m.material])]; for (const [g,m] of geos) { const I=new THREE.InstancedMesh(g,m,T0.length); T0.forEach((t,i)=>I.setMatrixAt(i,mt.makeRotationY(t.r).scale(new THREE.Vector3(t.s,t.s,t.s)).setPosition(t.x,t.y,t.z))); I.castShadow=I.receiveShadow=true; I.computeBoundingSphere(); root.add(I); } }
  // 교명과 교표(교표는 단순화)
  const name=(p,w,h,x,y,z,ry,c,px=90)=>plane(p,w,h,x,y,z,ry,px,(g,W,H)=>{ g.fillStyle=c; g.font=`700 ${H*.8}px ${FONT}`; g.textAlign='center'; g.textBaseline='middle'; g.fillText('전주서신중학교',W/2,H*.54,W); },{t:1,r:.4});
  name(st,1.5,.26,SITE.x0-.57,1.75,-14.1,-Math.PI/2,'#f4e3b8',260);
  // 가운데 연결동 파란 탑의 교표, 서쪽 박공의 외장 무늬
  plane(rf,2.5,1.75,B.x0-1.37,levelY(NF)+.35,-8.1,-Math.PI/2,120,(g,W,H0)=>{ g.fillStyle='#f4f2ec'; g.fillRect(0,0,W,H0); const s=H0/210; g.lineWidth=30*s; g.strokeStyle='#ee8a45'; g.beginPath(); g.arc(W/2-42*s,H0/2,52*s,.6,5.7); g.stroke(); g.fillStyle='#ee8a45'; g.beginPath(); g.arc(W/2-42*s,H0/2,17*s,0,6.3); g.fill(); g.strokeStyle='#2f2f66'; g.beginPath(); g.arc(W/2+42*s,H0/2,52*s,-2.5,2.5); g.stroke(); g.fillStyle='#2f2f66'; g.fillRect(W/2+8*s,H0/2-12*s,72*s,24*s); });
  { const c=document.createElement('canvas'),W=1024,Hh=1180; c.width=W; c.height=Hh; const g=c.getContext('2d'); g.fillStyle='#5f584d'; g.fillRect(0,0,W,Hh); for (let i=0;i<34;i++) { g.fillStyle='rgba(0,0,0,.3)'; g.fillRect(i*W/34,0,2,Hh); for (let k=0;k<2;k++) g.fillRect(i*W/34,((i*137+k*611)%Hh),W/34,2); }
    const P=(...a)=>{ g.beginPath(); a.forEach(([u,v],i)=>g[i?'lineTo':'moveTo'](u*W,(1-v)*Hh)); g.closePath(); }; g.save(); P([0,.86],[.85,.6],[.85,.29],[.13,.28],[.46,0],[0,0]); g.clip(); g.fillStyle='#e7e4d9'; g.fillRect(0,0,W,Hh); g.fillStyle='rgba(110,106,92,.55)'; for (let i=1;i<10;i++) g.fillRect(i*W/9,0,2.5,Hh); for (let i=1;i<14;i++) g.fillRect(0,i*Hh/13,W,2.5); g.restore(); g.strokeStyle='#38342d'; g.lineWidth=5; P([0,.86],[.85,.6],[.85,.29],[.13,.28],[.46,0],[0,0]); g.stroke();
    const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const m=S(0xffffff,.55,.05,{map:t}), y0=levelY(2), y1=levelY(NF)+1.05; for (const [par,a,b,z0,z1] of [[out[2].body,y0+2.5,levelY(3),N.z0,N.z1],[out[2].body,y0,y0+2.5,N.z0+2.95,N.z1],[out[3].body,levelY(3),levelY(4),N.z0,N.z1],[out[4].body,levelY(4),levelY(5),N.z0,N.z1],[rf,levelY(5),y1,N.z0,N.z1]]) { const q=new THREE.PlaneGeometry(z1-z0,b-a), uv=q.attributes.uv, U=z=>(z-N.z0)/(N.z1-N.z0), V=y=>(y-y0)/(y1-y0); for (let i=0;i<4;i++) uv.setXY(i,U(uv.getX(i)?z1:z0),V(uv.getY(i)?b:a)); const o=new THREE.Mesh(q,m); o.position.set(N.x0-.1,(a+b)/2,(z0+z1)/2); o.rotation.y=-Math.PI/2; o.receiveShadow=true; par.add(o); } }
  // 정문 안 비석
  { const p=[[-.62,0],[.6,0],[.72,.8],[.62,1.7],[.68,2.5],[.52,3.35],[.3,3.15],[.1,2.95],[-.25,2.8],[-.5,2.3],[-.66,1.3]], g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:.34,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:3}).translate(0,0,-.17), m=new THREE.Mesh(g,S(0xc9c7c0,.9)), G0=new THREE.Group(); m.castShadow=m.receiveShadow=true; G0.add(m); const y=H(-26.7); G0.position.set(-26.7,y+.4,-17.7); G0.rotation.y=-Math.PI/2-.12; plane(G0,1.05,2.3,0,1.45,.25,0,200,(g,W,H0)=>{ g.fillStyle='#2b2c30'; g.font=`600 ${W*.17}px ${FONT}`; g.textAlign='center'; [...'나는서신중의자랑이요'].forEach((t,i)=>g.fillText(t,W*.68,H0*(.1+i*.09))); [...'서신중은나의자랑입니다'].forEach((t,i)=>g.fillText(t,W*.3,H0*(.13+i*.08))); },{t:1}); st.add(G0); }
  plane(st,1.5,1,35.65,UP0+7.6,14.2,0,160,(g,W,H)=>{ g.fillStyle='#fff'; g.fillRect(0,0,W,H); const s=H/2; g.save(); g.translate(W/2,H/2); g.rotate(Math.atan(2/3)); const r=s/2; g.fillStyle='#0047a0'; g.beginPath(); g.arc(0,0,r,0,6.3); g.fill(); g.fillStyle='#cd2e3a'; g.beginPath(); g.arc(0,0,r,Math.PI,0); g.arc(r/2,0,r/2,0,Math.PI,false); g.fill(); g.beginPath(); g.arc(-r/2,0,r/2,0,6.3); g.fill(); g.fillStyle='#0047a0'; g.beginPath(); g.arc(r/2,0,r/2,0,6.3); g.fill(); g.restore(); g.fillStyle='#111'; [[-1,-1,[1,1,1]],[1,1,[0,0,0]],[1,-1,[0,1,0]],[-1,1,[1,0,1]]].forEach(([a,b,L])=>{ g.save(); g.translate(W/2+a*W*.29,H/2+b*H*.29); g.rotate(Math.atan2(b,a)+Math.PI/2); L.forEach((v,i)=>{ const w=H*.25,h=H*.042,y=(i-1)*h*1.5-h/2; v?g.fillRect(-w/2,y,w,h):(g.fillRect(-w/2,y,w*.46,h),g.fillRect(w*.04,y,w*.46,h)); }); g.restore(); }); }).material.side=THREE.DoubleSide;
  // 동네 바닥: 비탈을 따라간 띠, 학교 부지는 비워 둔다
  { const P=new Part('땅'), X=[-1400,-300,-160,-100,-45.5,SITE.x0,SITE.x1,75.7,150,300,1400]; for (let i=0;i<X.length-1;i++) for (const [z0,z1] of X[i]===SITE.x0?[[-1400,SITE.z0],[SITE.z1,1400]]:[[-1400,1400]]) P.quad('ground',[X[i],H(X[i]),z1],[X[i+1],H(X[i+1]),z1],[X[i+1],H(X[i+1]),z0],[X[i],H(X[i]),z0]); root.add(P.build(M)); }
  return { root,M,out,roof:rf,atlas:at };
}
const dm=new THREE.Matrix4(), dq=new THREE.Quaternion(), UP=new THREE.Vector3(0,1,0);
export function doorPose(d) { d.I.setMatrixAt(d.j,dm.compose(new THREE.Vector3(d.x+d.dx*d.t,d.y,d.z+d.dz*d.t),dq.setFromAxisAngle(UP,d.rot),new THREE.Vector3(d.w,d.h,1))); d.I.instanceMatrix.needsUpdate=true; }
