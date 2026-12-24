// 도트 아바타: 2.4cm 점으로 쌓은 몸을 8방향·8프레임으로 찍어 스프라이트로 세운다.
// 옷은 학교가 공개한 '2026학년도 전주서신중학교 교복 사양서'의 그림·사진·제원을 따른다.
import * as THREE from 'three';
export const U=.0242, W=64, H=78, FOOT=5; // 점 크기(m), 그림 크기(점), 발바닥 높이(점)
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
// [그늘, 바탕, 볕]
const PAL=Object.fromEntries(Object.entries({
  skin:['#c98d6c','#f0bf9b','#ffdcbd'], blush:['#c97f68','#eba088','#f7b8a0'], mouth:['#a04f48','#b9605a','#b9605a'], eye:['#1b1512','#241b18','#241b18'], white:['#b3bccb','#e9ecf0','#ffffff'],
  hair:['#17110f','#2b201c','#4c3a31'], navy:['#0d1222','#182038','#28335a'], pants:['#0b0f1c','#131a30','#1f2847'], knit:['#111830','#1d2748','#2f3d69'], rib:['#0a0e1c','#121930','#1c2543'],
  sky:['#8fb0d8','#c3d8f2','#dfecfb'], sky2:['#7497c8','#9dbbe2','#bdd3f0'], pale:['#7fa6d6','#a9cbf0','#c8e0fa'], ivory:['#b9b299','#efe9d2','#fffbe9'], trim:['#10172c','#1b2644','#2a3963'],
  yel:['#8f7836','#d3b155','#f0d27a'], yel2:['#4a4636','#7a6e48','#978a5c'], wht2:['#444d63','#76809a','#959fb8'], wht:['#9aa3b5','#d7dce6','#f4f6fa'], gold:['#a87a24','#e8b84a','#ffe08a'],
  gray:['#4b4f56','#6d727a','#8b9098'], grayD:['#3a3e44','#565a62','#6d727a'], sweat:['#838a93','#a9afb7','#c9ced4'], sweatD:['#717780','#949aa3','#b0b6bd'], cord:['#a9a9a6','#dcdcd8','#f2f2ee'],
  char:['#262b35','#3b424f','#525a69'], slack:['#3a4048','#565d67','#717983'], black:['#0c0c11','#191a20','#2e2f38'], tee:['#0c1122','#172039','#28345c'], orange:['#c2702c','#f0953f','#ffb468'], violet:['#4a2f8a','#6c47bd','#8a66d8'], sole:['#8e939c','#c4c8ce','#dfe2e6'],
}).map(([k,v])=>[k,v.map(hex)]));
const KEYS=Object.keys(PAL), ID=Object.fromEntries(KEYS.map((k,i)=>[k,i+1])), RAMP=[null,...KEYS.map(k=>PAL[k])];
// 점 덩어리: f(x,y,z)는 색 이름이나 0. x 오른쪽, y 위, z 뒤 (앞은 -z). 원점은 관절
function part(w,h,d,ox,oy,oz,f) {
  const v=new Uint8Array(w*h*d), n=new Float32Array(w*h*d*3), at=(x,y,z)=>x<0||y<0||z<0||x>=w||y>=h||z>=d?0:v[x+w*(y+h*z)];
  for (let z=0;z<d;z++) for (let y=0;y<h;y++) for (let x=0;x<w;x++) { const c=f(x,y,z); if (c) { if (!ID[c]) throw Error('색 없음 '+c); v[x+w*(y+h*z)]=ID[c]; } }
  for (let z=0;z<d;z++) for (let y=0;y<h;y++) for (let x=0;x<w;x++) if (at(x,y,z)) { let a=0,b=0,c=0; for (let i=-2;i<3;i++) for (let j=-1;j<2;j++) for (let k=-2;k<3;k++) if (!at(x+i,y+j,z+k)) { a+=i; b+=j; c+=k; } const l=Math.hypot(a,b,c)||1,q=3*(x+w*(y+h*z)); n[q]=a/l; n[q+1]=b/l; n[q+2]=c/l; }
  return {w,h,d,ox,oy,oz,v,n,bias:0};
}
const over=p=>{ p.bias=.7; return p; }; // 겉옷은 겹칠 때 위로
// 모서리를 깎은 단면
const oval=(x,z,w,d,p=2.6)=>Math.abs((x+.5)/w*2-1)**p+Math.abs((z+.5)/d*2-1)**p<=1.02;
// 회복 스커트 체크: 곤색 바탕, 노랑·흰색 줄
const plaid=(u,y)=>{ const a=((u%8)+8)%8, b=((y%8)+8)%8, A=a===1?'y':a===5?'w':0, B=b===2?'y':b===6?'w':0; if (A&&B) return A==='y'||B==='y'?'yel':'wht'; const t=A||B; return t?(t==='y'?(A?'yel':'yel2'):(A?'wht':'wht2')):'navy'; };
export const OUTFITS=[
  {k:'jacket',n:'동복',t:'진감색 자켓, 체크 깃, 금색 단추',low:['long','skirt']}, {k:'vest',n:'춘추복',t:'진감색 꽈배기 조끼, 하늘색 줄무늬 셔츠',low:['long','skirt']}, {k:'hood',n:'후드집업',t:'회색 집업, 왼쪽 가슴 교표',low:['long','skirt']},
  {k:'summer',n:'하복',t:'흰 생활티, 회색 두 줄 배색',low:['long','short','skirt']}, {k:'sweat',n:'겨울 생활복',t:'회색 맨투맨, 옆줄 검정 긴바지',low:['long']}, {k:'tee',n:'여름 생활복',t:'진감색 라운드티와 반바지, 흰 두 줄',low:['short']} ];
export const lowOf=(o,low)=>OUTFITS[o].low.includes(low)?low:OUTFITS[o].low[0];
const emblem=(x,y,x0,y0)=>x===x0&&(y===y0||y===y0+1)?'orange':x===x0-1&&(y===y0||y===y0+1)?'violet':0; // 입은 사람 왼쪽 가슴
function torso(k) { // 폭 12, 깊이 7, 허리~어깨. y=0은 허리 아래
  const w=12,d=7,h=k==='jacket'?26:k==='summer'||k==='tee'?25:24, oy=k==='jacket'?-5:k==='summer'||k==='tee'?-4:-3, top=h-1;
  return part(w,h,d,-6,oy,-3.5,(x,y,z)=>{
    const up=top-y; let ww=w,dd=d; if (up===0&&(x<2||x>9)) return 0; if (up===0&&(z<1||z>5)) return 0; if (up<2&&(x<1||x>10)) return 0; if (!oval(x,z,ww,dd,3.4)) return 0;
    const waist=y+oy; if ((k==='jacket'||k==='vest')&&waist>3&&waist<8&&(x===0||x===11)&&(z<2||z>4)) return 0;
    const front=z<2, back=z>4, c=Math.abs(x-5.5)-.5, deep=up; // c: 가운데에서 몇 칸 (0..5)
    const collar=()=>up<2&&c<=3-up*.5;
    // V자 안쪽: 흰 깃(사선 배색 끝), 하늘색 셔츠, 체크 넥타이
    const V=(len,w)=>Math.floor((len-deep)*w/len+.35), inner=(len,w)=>{ const e=V(len,w); if (!front||deep>=len||c>e) return 0; if (c<1) return deep===0?'white':deep===1?'rib':(deep+x)%4===0?'yel':(deep+x)%4===2?'wht2':'navy'; if (deep===0) return 'white'; if (deep===1) return c<2?'white':'trim'; if (deep===2&&c<2) return 'trim'; return deep===2?'white':'sky'; };
    if (k==='jacket') { const i=inner(9,3.2); if (i) return i; if (front) { const e=V(9,3.2); if (deep<=9&&c===Math.max(0,e+1)) return ['yel2','wht','navy'][(deep+(x<6?0:1))%3]; if (x===5&&[12,16,20].includes(deep)) return 'gold'; if (x===6&&deep>9) return 'rib'; if (deep===19&&c>=2&&c<=4) return c===3?'yel':'wht2'; if (deep===20&&c===3) return 'wht2'; if (deep===8&&x>=1&&x<=3) return 'rib'; } if (back&&up===0) return x%3?'wht2':'yel'; return 'navy'; }
    if (k==='vest') { const i=inner(8,3); if (i) return i; if (front) { const e=V(8,3); if (deep<=8&&c===e+1) return 'ivory'; if (deep<=9&&c===Math.max(0,e+2)) return 'pale'; } if (y<3) return x%2?'rib':'knit'; if (front&&deep>9) { if (x===5||x===6) return (y+(x===5?0:2))%4<2?'knit':'rib'; if (x===3||x===8) return y%2?'rib':'knit'; if (x===2||x===9) return y%2?'knit':'rib'; } if (back&&up===0) return 'pale'; if ((x===0||x===11)&&up>1&&up<9&&(z===1||z===5)) return 'pale'; return 'knit'; }
    if (k==='hood') { const i=inner(6,3); if (i) return i; if (front) { const e=V(6,3); if (deep<=6&&deep>1&&c===e+1&&c<3) return 'pale'; if (deep<=8&&c<=Math.max(0,3-Math.floor(deep/2.4))) return 'knit'; const m=emblem(x,y,2,h-9); if (m) return m; if (c===0) return x===5?'cord':'grayD'; if ((x===3||x===8)&&deep>2&&deep<9) return deep===8?'eye':'cord'; if ((x===2||x===9)&&y>5&&y<9) return 'grayD'; } if (y<3) return x%2?'grayD':'gray'; return 'gray'; }
    if (k==='summer') { if (front) { if (c===0&&deep<8) return deep===0?'skin':x===6&&deep%2===0?'white':'char'; if (deep===0) return c<=1?'skin':'white'; if (deep===1&&c===3||deep===2&&c===2) return 'char'; } if (back&&up===1&&c<=3) return 'char'; return 'white'; }
    if (k==='sweat') { if (up===0&&c<=2) return 'sweatD'; if (front) { const e=emblem(x,y,3,h-8); if (e) return e; if (deep===1&&c===0) return 'sweatD'; } if (y<2) return x%2?'sweatD':'sweat'; return 'sweat'; }
    if (up===0&&c<=2) return 'rib'; if (front) { const e=emblem(x,y,3,h-8); if (e) return e; } if (up<2&&c>=4&&(z===2||z===4)) return 'white'; return 'tee';
  });
}
function hoodBack() { return part(10,7,4,-5,16,2.5,(x,y,z)=>{ const a=Math.abs(x-4.5); if (a+Math.max(0,3-y)*1.1>5.2||(y>5&&a>3)||(z>2&&(y<1||a>3.5))) return 0; return z>2&&y===4?'grayD':'gray'; }); }
function upArm(k,s) { return part(4,11,5,-2,-10,-2.5,(x,y,z)=>{ if (!oval(x,z,4,5,2.8)) return 0; if (y===10&&(x===(s>0?3:0)||z===0||z===4)) return 0; const o=x===(s>0?3:0);
  if (k==='jacket') return 'navy'; if (k==='vest') return y>8?'knit':x%2?'sky':'sky2'; if (k==='hood') return 'gray'; if (k==='sweat') return 'sweat';
  if (k==='summer') return y<3?'skin':y===3?'white':y===4||y===6?'char':'white'; return y<3?'skin':o&&z!==2&&z>0&&z<4?'white':'tee'; }); }
function loArm(k,s) { const bare=k==='summer'||k==='tee'; return part(4,13,5,-2,-12,-2.5,(x,y,z)=>{ if (!oval(x,z,4,5,2.8)) return 0; if (y<3) return x===0||x===3?(y===2&&z===1?'skin':0):z>0&&z<4?'skin':0; if (bare) return (x===0||x===3)&&(z===0||z===4)||z===0&&y<8?0:'skin';
  if (k==='jacket') return y===3?((x+z)%2?'trim':'white'):y===5&&z===4&&x===(s>0?3:0)?'gold':'navy'; if (k==='vest') return y===3?((x+z)%2?'trim':'white'):x%2?'sky':'sky2'; if (k==='hood') return y<6?(x%2?'grayD':'gray'):'gray'; return y<5?(x%2?'sweatD':'sweat'):'sweat'; }); }
const cloth=k=>k==='summer'?'slack':k==='sweat'?'black':k==='tee'?'tee':'pants', side2=k=>k==='sweat'||k==='tee';
function hips(k,low) { return part(12,7,7,-6,-3,-3.5,(x,y,z)=>!oval(x,z,12,7,3.2)?0:low==='skirt'?(k==='summer'?'slack':'navy'):side2(k)&&(x===0||x===11)&&(z===1||z===3)?'white':cloth(k)); }
function thigh(k,low,s) { const sk=low==='skirt'; return part(6,16,7,-3,-15,-3.5,(x,y,z)=>{ const t=y<(sk?2:low==='short'?4:0); if (t) return x<1||x>4||z<1||z>5||((x===1||x===4)&&(z===1||z===5))?0:'skin'; if (!oval(x,z,6,7,3)) return 0; if (sk) return k==='summer'?'slack':plaid(x+z+(s>0?5:3),y); const out=x===(s>0?5:0); if (side2(k)&&out&&(z===1||z===3)) return 'white'; return cloth(k); }); }
function shin(k,low,s) { const bare=low!=='long'; return part(5,16,10,-2.5,-15.5,-6,(x,y,z)=>{ const zz=z-3; // 신발은 앞으로 길다
  if (y<4) { if (z>8||(y>2&&z<4)||(y===2&&z<2)||((x===0||x===4)&&(z===0||z===8))) return 0; return y===0?'sole':y===2&&z>3&&z<6?'char':'white'; }
  if (zz<0||zz>5) return 0; if (bare) { if (x<1&&y<9||x>3&&y<9||zz<1||zz>4) return 0; if ((x===0||x===4)&&(zz===1||zz===4)) return 0; return y<7?'white':'skin'; } if (!oval(x,zz,5,6,3)) return 0; if (side2(k)&&x===(s>0?4:0)&&(zz===1||zz===3)) return 'white'; return cloth(k); }); }
function skirt(k,fl) { const h=13; return part(20,h,17,-10,-14.5,-8.5,(x,y,z)=>{ const t=1-y/(h-1), rx=6.1+2.1*t, rz=3.7+1.3*t+fl*2*t*t, X=x-9.5, Z=z-8, r=Math.hypot(X/rx,Z/rz); if (r>1.04||(t>.25&&r<1-1.35/Math.min(rx,rz))) return 0; const sideOn=Math.abs(X/rx)>.86, u=sideOn?z+3:x+(Z>0?1:3); // 뒤판은 노란 줄이 가운데
  const pleat=t>.2&&!sideOn&&Z<0&&(x===9||x===5||x===14); if (k==='summer') return pleat||t>.2&&(x===3||x===16)&&Z<0?'char':'slack'; const c=plaid(u,y); return pleat&&c==='navy'?'rib':c; }); }
function head(long,prof) { return part(11,13,11,-5.5,0,-5.5,(x,y,z)=>{ const a=Math.abs(x-5), top=12-y;
  const rr=y<1?[6,6]:y<2?[8,8]:y>11?[7,7]:y>10?[9,9]:[11,11]; if (!oval(x+(rr[0]-11)/2,z+(rr[1]-11)/2,rr[0],rr[1],2.5)) return 0;
  const faceZ=z<=2, hairZ=y>8||z>6||(z>3&&y>5)||(a===5&&y>4&&z>2); if (y<3&&z>7&&!long) return y<1?0:'hair';
  if (faceZ||z<4&&a<5) { if (y>=9) return 'hair'; if (y===8&&(a!==1||long)&&a!==2) return 'hair'; if (y===7&&a>=4) return 'hair'; if (long&&a>=4&&y>1) return 'hair'; if (a===5) return y>5?'hair':0;
    if (prof&&a>=3&&z===2&&(y===5||y===6)) return 'eye'; if (z<=1) { if ((y===5||y===6)&&a===2) return 'eye'; if (y===4&&a===3) return 'blush'; if (y===2&&a<1) return 'mouth'; } return 'skin'; }
  if (a>=4&&(y===4||y===5)&&z>=4&&z<=5&&!long) return 'skin'; if (hairZ||long&&z>2) return 'hair'; return 'skin'; }); }
const longHair=()=>part(11,11,5,-5.5,-8,.5,(x,y,z)=>{ const a=Math.abs(x-5); if (a+Math.max(0,2-y)>5||(z===4&&(a>3||y<1))||(z===0&&a<4)) return 0; return 'hair'; });
const neck=()=>part(4,5,4,-2,-2,-2,()=>'skin');

export function makeAvatar() {
  const o3=(p,x,y,z)=>{ const o=new THREE.Object3D(); o.position.set(x,y,z); p?.add(o); return o; }, root=o3(null,0,0,0), body=o3(root,0,32,0), tor=o3(body,0,1.5,0), hd=o3(tor,0,22,0), J={}, cache={};
  for (const [k,s] of [['L',-1],['R',1]]) { J['a'+k]=o3(tor,s*7,19.5,0); J['e'+k]=o3(J['a'+k],0,-9.5,0); J['l'+k]=o3(body,s*3,0,0); J['k'+k]=o3(J['l'+k],0,-15,0); }
  const P=(key,f)=>cache[key]??=f(); const st={o:0,low:'long',hair:0,moving:0,run:0,frame:0,air:false,blink:false,breath:0};
  function parts(prof) { const k=OUTFITS[st.o].k, low=lowOf(st.o,st.low), L=[[hd,P('h'+st.hair+prof,()=>head(st.hair,prof))],[hd,P('n',neck)],[tor,P('t'+k,()=>over(torso(k)))],[body,P('p'+k+low,()=>hips(k,low))]]; if (st.hair) L.push([hd,P('lh',()=>over(longHair()))]); if (k==='hood') L.push([tor,P('hb',hoodBack)]);
    if (low==='skirt') { const f=st.air?2:st.run?2:st.moving?1:0; L.push([body,P('s'+k+f,()=>over(skirt(k,f)))]); }
    for (const [q,s] of [['L',-1],['R',1]]) L.push([J['a'+q],P('u'+k+s,()=>upArm(k,s))],[J['e'+q],P('f'+k+s,()=>loArm(k,s))],[J['l'+q],P('th'+k+low+s,()=>thigh(k,low,s))],[J['k'+q],P('sh'+k+low+s,()=>shin(k,low,s))]); return L; }
  function pose() { const f=st.frame/8*Math.PI*2+.2, m=st.moving, r=st.run, A=r?.82:.44*m, off=r?.22:.04*m, K=r?1.75:.8*m, sk=lowOf(st.o,st.low)==='skirt'?.62:1;
    for (const [q,g] of [['L',0],['R',Math.PI]]) { const p=f+g; J['l'+q].rotation.x=st.air?(g?.75:-.1):A*sk*Math.sin(p)+off; J['k'+q].rotation.x=st.air?(g?-1.1:-.7):-(.04+K*Math.max(0,Math.cos(p+(r?.5:.25)))+(r?.25:0)); J['a'+q].rotation.set(st.air?(g?-.5:.6):-(r?.95:.42*m)*Math.sin(p),0,(g?1:-1)*(r?.1:st.air?.35:.05)); J['e'+q].rotation.x=st.air?.8:r?1.6:.1+.22*m; }
    tor.rotation.x=r?-.2:-.03*m; hd.rotation.x=r?.12:0; body.position.y=0; root.rotation.y=0; root.updateMatrixWorld(true); let lo=1e9; const v=new THREE.Vector3(); for (const q of 'LR') for (const z of [-5.5,2.5]) lo=Math.min(lo,v.set(0,-15.5,z).applyMatrix4(J['k'+q].matrixWorld).y);
    body.position.y=st.air?31.2:r?Math.max(-lo,29)+2.5*Math.max(0,Math.abs(Math.sin(f))-.45):-lo; tor.position.y=1.5+(m||r||st.air?0:-st.breath*.6); }
  // 정사영으로 점마다 광선 하나. yaw: 보는 쪽에서 본 몸의 방향, L: 보는 쪽 좌표의 빛
  const zb=new Float32Array(W*H), im=new THREE.Matrix4(), mm=new THREE.Matrix4(), nm=new THREE.Vector3();
  function draw(buf,yaw,L,flat) { root.rotation.y=yaw; root.updateMatrixWorld(true); buf.fill(0); zb.fill(-1e9); const cx=W/2;
    for (const [j,p] of parts(Math.abs(Math.sin(yaw))>.95)) { mm.copy(j.matrixWorld); im.copy(mm).invert(); const e=im.elements,g=mm.elements; let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      for (let i=0;i<8;i++) { nm.set(p.ox+(i&1?p.w:0),p.oy+(i&2?p.h:0),p.oz+(i&4?p.d:0)).applyMatrix4(mm); x0=Math.min(x0,nm.x); x1=Math.max(x1,nm.x); y0=Math.min(y0,nm.y); y1=Math.max(y1,nm.y); }
      const X0=Math.max(1,Math.floor(x0+cx)),X1=Math.min(W-2,Math.ceil(x1+cx)),Y0=Math.max(1,Math.floor(y0+FOOT)),Y1=Math.min(H-2,Math.ceil(y1+FOOT)), dx=-e[8],dy=-e[9],dz=-e[10];
      for (let Y=Y0;Y<=Y1;Y++) for (let X=X0;X<=X1;X++) { const wx=X+.5-cx,wy=Y+.5-FOOT,wz=60, a=e[0]*wx+e[4]*wy+e[8]*wz+e[12]-p.ox, b=e[1]*wx+e[5]*wy+e[9]*wz+e[13]-p.oy, c=e[2]*wx+e[6]*wy+e[10]*wz+e[14]-p.oz;
        let t0=0,t1=120; for (const [o,d,s] of [[a,dx,p.w],[b,dy,p.h],[c,dz,p.d]]) { if (Math.abs(d)<1e-7) { if (o<0||o>=s) { t1=-1; break; } continue; } const u=-o/d,v=(s-o)/d; t0=Math.max(t0,Math.min(u,v)); t1=Math.min(t1,Math.max(u,v)); } if (t0>=t1) continue;
        t0+=1e-4; let ix=Math.min(p.w-1,Math.max(0,Math.floor(a+dx*t0))),iy=Math.min(p.h-1,Math.max(0,Math.floor(b+dy*t0))),iz=Math.min(p.d-1,Math.max(0,Math.floor(c+dz*t0))); const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1, ax=Math.abs(dx)<1e-7?1e9:1/Math.abs(dx),ay=Math.abs(dy)<1e-7?1e9:1/Math.abs(dy),az=Math.abs(dz)<1e-7?1e9:1/Math.abs(dz);
        let mx=ax>1e8?1e9:((sx>0?ix+1:ix)-a)/dx,my=ay>1e8?1e9:((sy>0?iy+1:iy)-b)/dy,mz=az>1e8?1e9:((sz>0?iz+1:iz)-c)/dz,t=t0; 
        for (let n=0;n<70;n++) { const q=ix+p.w*(iy+p.h*iz),col=p.v[q]; if (col) { const i=Y*W+X,z=wz-t+(p.bias||0); if (z>zb[i]) { zb[i]=z; const k=i*4; if (flat) buf[k+3]=255; else { const u=p.n[q*3],v=p.n[q*3+1],w=p.n[q*3+2], d=(g[0]*u+g[4]*v+g[8]*w)*L.x+(g[1]*u+g[5]*v+g[9]*w)*L.y+(g[2]*u+g[6]*v+g[10]*w)*L.z, c3=RAMP[col][d>.5?2:d>-.12?1:0]; buf[k]=c3[0]; buf[k+1]=c3[1]; buf[k+2]=c3[2]; buf[k+3]=255; } } break; }
          if (mx<my&&mx<mz) { ix+=sx; t=mx; mx+=ax; if (ix<0||ix>=p.w) break; } else if (my<mz) { iy+=sy; t=my; my+=ay; if (iy<0||iy>=p.h) break; } else { iz+=sz; t=mz; mz+=az; if (iz<0||iz>=p.d) break; } } } }
    if (flat) return; // 겹친 곳은 어둡게, 바깥은 한 점 테두리
    const src=buf.slice(); for (let Y=1;Y<H-1;Y++) for (let X=1;X<W-1;X++) { const i=Y*W+X,k=i*4; let q=-1,edge=false; for (const n of [i-1,i+1,i-W,i+W]) { if (src[k+3]) { if (src[n*4+3]&&zb[n]-zb[i]>2.6) edge=true; } else if (src[n*4+3]&&(q<0||zb[n]>zb[q])) q=n; } if (src[k+3]) { if (edge) for (let c=0;c<3;c++) buf[k+c]*=.62; } else if (q>=0) { for (let c=0;c<3;c++) buf[k+c]=src[q*4+c]*.3; buf[k+3]=255; } } }
  const tex=()=>{ const t=new THREE.DataTexture(new Uint8Array(W*H*4),W,H); t.colorSpace=THREE.SRGBColorSpace; t.magFilter=THREE.NearestFilter; t.minFilter=THREE.LinearFilter; t.generateMipmaps=false; return t; };
  const geo=new THREE.PlaneGeometry(W*U,H*U).translate(0,(H/2-FOOT)*U,0), T=tex(), S=tex(), mat=new THREE.MeshBasicMaterial({map:T,alphaTest:.5,toneMapped:false,side:THREE.DoubleSide}), mesh=new THREE.Mesh(geo,mat);
  const shMat=new THREE.MeshBasicMaterial({map:S,color:0x0d1020,transparent:true,opacity:.42,alphaTest:.3,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}), sh=new THREE.Mesh(geo,shMat); sh.matrixAutoUpdate=false; sh.frustumCulled=false; sh.renderOrder=1; mesh.frustumCulled=false;
  let last='', lastS=''; const Lv=new THREE.Vector3(), P4=new THREE.Matrix4(), A4=new THREE.Matrix4(), STEP=Math.PI/4, snap=a=>((Math.round(a/STEP)%8)+8)%8, col=new THREE.Color();
  return { mesh, sh, st,
    // az: 카메라가 있는 방위, sun: 해 방향, lit: 볕, inside: 실내 정도
    update(x,y,z,yaw,az,sun,lit,inside,gy) { const d=snap(yaw-az), la=lit?((Math.round((Math.atan2(sun.x,sun.z)-az)/.4)%99)):99, key=[st.o,st.low,st.hair,st.moving,st.run,st.frame,st.air,st.breath,d,la].join(); mesh.position.set(x,y,z); mesh.rotation.y=az;
      const s=snap(yaw-Math.atan2(sun.x,sun.z)), ks=key.split(',').slice(0,8).join()+s, need=key!==last, needS=sh.visible&&ks!==lastS; if (need||needS) pose();
      if (need) { last=key; if (lit) { const a=la*.4,e=Math.hypot(sun.x,sun.z); Lv.set(Math.sin(a)*e,sun.y,Math.cos(a)*e).normalize(); Lv.z+=.25; Lv.normalize(); } else Lv.set(-.35,.75,.56); draw(T.image.data,d*STEP,Lv,false); T.needsUpdate=true; }
      if (needS) { lastS=ks; draw(S.image.data,s*STEP,Lv,true); S.needsUpdate=true; }
      mat.color.copy(col.setRGB(1,1,1).multiplyScalar(lit?1:.66+.26*inside)); if (!lit) mat.color.b*=1.04;
      if (sh.visible) { const a=sun.x/sun.y,b=sun.z/sun.y; P4.set(1,-a,0,a*gy,0,0,0,gy,0,-b,1,b*gy,0,0,0,1); A4.makeRotationY(Math.atan2(sun.x,sun.z)).setPosition(x,y,z); sh.matrix.multiplyMatrices(P4,A4); } },
    // 옷 고르기 화면용 그림: 앞모습과 뒷모습
    thumb(cv,o,low,hair,back) { const keep={...st}; Object.assign(st,{o,low,hair,moving:0,run:0,frame:0,air:false,breath:0}); pose(); const b=new Uint8Array(W*H*4); draw(b,back?0:Math.PI,Lv.set(-.45,.65,.6).normalize(),false); Object.assign(st,keep); last=lastS=''; cv.width=32; cv.height=70; const g=cv.getContext('2d'),im=g.createImageData(32,70); for (let y=0;y<70;y++) for (let x=0;x<32;x++) { const s=((y+3)*W+x+16)*4,t=((69-y)*32+x)*4; for (let c=0;c<4;c++) im.data[t+c]=b[s+c]; } g.putImageData(im,0,0); } };
}
