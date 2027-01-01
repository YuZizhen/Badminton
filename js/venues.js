/* 球馆：三座球馆的场地、看台、灯光和大屏（VENUE） */
/* ---------- 三座球馆 ---------- */
const S=140; // 地胶贴图：每米像素
const courtT=(col,logo)=>tex(10*S,18*S,(g,w,h)=>{const s=S,cx=w/2,cy=h/2;g.fillStyle=col[0];g.fillRect(0,0,w,h);if(col[1]){g.fillStyle=col[1];g.fillRect(cx-3.75*s,cy-7.6*s,7.5*s,15.2*s)}
  const v=g.createRadialGradient(cx,cy,s,cx,cy,9*s);v.addColorStop(0,'#ffffff14');v.addColorStop(1,'#00000030');g.fillStyle=v;g.fillRect(0,0,w,h);
  for(let i=0;i<700;i++){g.strokeStyle=Math.random()<.6?'#ffffff05':'#00000005';g.lineWidth=rnd(.5,1.4);const x=rnd(0,w),y=rnd(0,h),a=rnd(0,7),l=rnd(8,54);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l,y+Math.sin(a)*l,x+Math.cos(a+.5)*l*1.4,y+Math.sin(a+.5)*l*1.4);g.stroke()}
  const pool=g.createRadialGradient(cx,cy,0,cx,cy,h*.55);
  pool.addColorStop(0,'#defff80f');pool.addColorStop(.58,'#00241d05');pool.addColorStop(1,'#00152266');
  g.fillStyle=pool;g.fillRect(0,0,w,h);
  g.strokeStyle='#00000010';g.lineWidth=1;for(let x=cx-3.6*s;x<=cx+3.7*s;x+=1.8*s){g.beginPath();g.moveTo(x,cy-7.6*s);g.lineTo(x,cy+7.6*s);g.stroke()}
  g.fillStyle=logo[1];g.textAlign='center';g.textBaseline='middle';g.font=`900 ${1.05*s}px `+FONT;for(const k of[-1,1])g.fillText(logo[0],cx,cy+k*3.55*s);
  g.strokeStyle='#fdfdf8';g.lineWidth=.045*s;const R=(x,y)=>g.strokeRect(cx-x*s,cy-y*s,2*x*s,2*y*s),H=y=>{g.beginPath();g.moveTo(cx-3.05*s,cy+y*s);g.lineTo(cx+3.05*s,cy+y*s);g.stroke()};
  R(3.05,6.7);R(2.59,6.7);for(const y of[-1.98,1.98,-5.94,5.94])H(y);for(const k of[-1,1]){g.beginPath();g.moveTo(cx,cy+k*1.98*s);g.lineTo(cx,cy+k*6.7*s);g.stroke()}});
const scuffT=tex(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'#0000000a':'#00000014';g.beginPath();g.ellipse(rnd(0,w),rnd(0,h),rnd(5,70),rnd(2,16),rnd(0,3),0,7);g.fill()}},true);scuffT.wrapS=scuffT.wrapT=THREE.RepeatWrapping;scuffT.repeat.set(3,5);
const woodT=tex(1024,1024,(g,w,h)=>{for(let y=0,r=0;y<h;y+=32,r++)for(let x=-((r*173)%256);x<w;x+=256){const l=rnd(52,63);g.fillStyle=`hsl(${rnd(28,34)},${rnd(38,48)}%,${l}%)`;g.fillRect(x,y,256,32);g.strokeStyle='#5a300c18';g.lineWidth=1;for(let i=0;i<5;i++){const q=y+rnd(3,29);g.beginPath();g.moveTo(x,q);g.quadraticCurveTo(x+128,q+rnd(-6,6),x+256,q);g.stroke()}g.strokeStyle='#3a1c0644';g.strokeRect(x,y,256,32)}});woodT.wrapS=woodT.wrapT=THREE.RepeatWrapping;
// 横幅文字按实际宽度排开，首尾无缝
const boardT=(bg,fg,words,ac)=>{const m=document.createElement('canvas').getContext('2d');m.font='900 72px '+FONT;const ws=words.map(s=>m.measureText(s).width+190),W0=Math.ceil(ws.reduce((a,b)=>a+b,0)),t=tex(2048,128,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,bg[0]);r.addColorStop(1,bg[1]);g.fillStyle=r;g.fillRect(0,0,w,h);g.scale(w/W0,1);let x=0;words.forEach((s,i)=>{feather(g,x+62,60,62,ac);g.fillStyle=fg;g.font='900 72px '+FONT;g.textBaseline='middle';g.fillText(s,x+112,67);x+=ws[i]});g.setTransform(1,0,0,1,0,0);g.fillStyle=ac;g.fillRect(0,0,w,4);g.fillRect(0,h-4,w,4)});t.wrapS=THREE.RepeatWrapping;t.userData={len:W0/128};return t};
const crowdU={t:{value:0},c:{value:0}};
let dim=1;function crowdMat(){const m=new THREE.MeshLambertMaterial();m.color.setScalar(dim);m.onBeforeCompile=s=>{s.uniforms.uT=crowdU.t;s.uniforms.uC=crowdU.c;s.vertexShader='uniform float uT,uC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.85);transformed.y+=abs(sin(uT*(5.+ph*4.)+ph*6.3))*uC*.42*step(.25,ph)+sin(uT*1.4+ph*6.3)*.006;transformed.x+=sin(uT*.9+ph*6.3)*.012*position.y;\n#endif')};return m}
const inst=(p,g,m,L,cast)=>{const o=new THREE.InstancedMesh(g,m,L.length),d=new THREE.Object3D(),c=new THREE.Color();L.forEach((a,i)=>{d.position.set(a.x,a.y,a.z);d.rotation.set(0,a.r||0,0);d.scale.set(a.sx||1,a.sy||1,a.sz||1);d.updateMatrix();o.setMatrixAt(i,d.matrix);if(a.c!==undefined)o.setColorAt(i,c.set(a.c).convertSRGBToLinear())});o.frustumCulled=false;p.add(o);return o};
const pick=a=>a[Math.random()*a.length|0],SKINS=[0xe8bd9b,0xd9a27e,0xb97a52,0xf0cbb0,0x8a5636],HAIRS=[0x15110f,0x2a1c14,0x1c1a20,0x4a3020,0x777070];
const thin=[];function people(p,list,cols){for(let i=list.length;i>1;){const j=Math.random()*i--|0;[list[i],list[j]]=[list[j],list[i]]}const n0=p.children.length,q=list.map(a=>({...a,c:pick(cols),sy:rnd(.92,1.1)}));
  const faces=q.map(a=>({...a,c:pick(SKINS)}));
  inst(p,detailed.spectator,crowdMat(),q);
  inst(p,detailed.pants,crowdMat(),q.map(a=>({...a,c:pick([0x192335,0x323445,0x12121a,0x384a62])})));
  inst(p,detailed.elbows,crowdMat(),faces);
  inst(p,detailed.spectatorHead,crowdMat(),faces);
  inst(p,detailed.spectatorHair,crowdMat(),q.map(a=>({...a,c:pick(HAIRS)})));
  for(const o of p.children.slice(n0)){o.full=o.count;thin.push(o);if(!qual)o.count=o.full*.45|0}}
// 碗形看台：后方看不到，不建
function bowl(p,D,o){const steps=[],seats=[],ppl=[],sp=COARSE?.78:.56;for(let k=0;k<o.rows;k++){const d=k*.82,y=o.y+k*o.rise,xs=D[0]+d,zs=D[1]+d;
    steps.push({x:0,y:y-.35,z:-zs-.41,sx:2*xs+1.64,sy:.7,sz:.82});for(const s of[-1,1])steps.push({x:s*(xs+.41),y:y-.35,z:(9-zs)/2,sx:.82,sy:.7,sz:zs+9});
    const put=(x,z,r,i)=>{if(i%13===12)return;seats.push({x,y:y+.24,z,r,c:o.seat[k%o.seat.length]});if(Math.random()<o.fill)ppl.push({x:x+rnd(-.05,.05),y:y+.32,z,r:r+rnd(-.35,.35)})};
    let i=0;for(let x=-xs+.3;x<xs;x+=sp)put(x,-zs-.5,0,i++);for(const s of[-1,1]){i=0;for(let z=-zs+.3;z<8.6;z+=sp)put(s*(xs+.5),z,-s*Math.PI/2,i++)}}
  inst(p,box(1,1,1),M(o.step,{roughness:.95}),steps);const sg=box(.46,.52,.065);sg.translate(0,.27,-.2);inst(p,sg,new THREE.MeshLambertMaterial({color:new THREE.Color(dim,dim,dim)}),seats);people(p,ppl,o.cloth);return ppl}
function boards(p,D,y,h,t,k,mir){const L=t.userData.len*h;for(const[len,x,z,r]of[[2*D[0],0,-D[1],0],[D[1]+9,-D[0],(9-D[1])/2,Math.PI/2],[D[1]+9,D[0],(9-D[1])/2,-Math.PI/2]]){const g=new THREE.PlaneGeometry(len,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/L);const m=new THREE.MeshBasicMaterial({map:t});m.color.setScalar(k);const o=add(g,m,x,y+h/2,z,p);o.rotation.y=r;
    if(mir){const f=g.clone();f.scale(1,2.1,1);const u=f.attributes.uv;const cs=new Float32Array(u.count*3);for(let i=0;i<u.count;i++){const top=u.getY(i)>.5;cs.fill(top?0:1,i*3,i*3+3);u.setY(i,top?.9:.1)}f.setAttribute('color',new THREE.BufferAttribute(cs,3));
      const mm=new THREE.MeshBasicMaterial({map:t,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});mm.color.setScalar(mir);const q=new THREE.Group();q.position.set(x,.006,z);q.rotation.y=r;p.add(q);const e=add(f,mm,0,0,h*1.05+.02,q);e.rotation.x=-Math.PI/2;e.scale.y=-1;mm.side=2}}}
function lampRow(p,pts,size,col,k){const g=new THREE.BufferGeometry().setFromPoints(pts.map(a=>V(...a)));p.add(new THREE.Points(g,new THREE.PointsMaterial({map:glowT,size,color:C(col),transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));inst(p,box(.5,.05,.24),lit(col,k,{fog:false}),pts.map(a=>({x:a[0],y:a[1],z:a[2]})))}
function truss(p,x0,z0,x1,z1,y,m){const l=Math.hypot(x1-x0,z1-z0),g=new THREE.Group();g.position.set((x0+x1)/2,y,(z0+z1)/2);g.rotation.y=-Math.atan2(z1-z0,x1-x0);p.add(g);for(const[a,b]of[[0,.2],[0,-.2],[.35,0]])add(box(l,.05,.05),m,0,a,b,g);const n=Math.round(l/.6);for(let i=0;i<n;i++)for(const s of[-1,1]){const d=add(box(.68,.025,.025),m,-l/2+(i+.5)*l/n,.175,s*.1,g);d.rotation.set(s*-.5,0,i%2?.54:-.54)}}
function netSet(p,post,base){const t=tex(64,64,(g)=>{g.strokeStyle='#1c1410';g.lineWidth=9;g.strokeRect(0,0,64,64);g.strokeStyle='#4d3a2c';g.lineWidth=5;g.strokeRect(0,0,64,64)});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(200,24);
  const sag=g=>{const a=g.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,a.getY(i)-.024*(1-(a.getX(i)/3.05)**2));return g};
  const n=add(sag(new THREE.PlaneGeometry(6.1,.72,24,1)),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.62,side:2,depthWrite:false}),0,1.15,0,p);
  const s=new THREE.Group(),w=M(0xfafaf6,{roughness:.6,emissive:0x333330}),pm=gloss(post),bm=gloss(base),dk=M(0x16181c);add(sag(new THREE.BoxGeometry(6.1,.075,.014,24)),w,0,1.515,0,s);
  for(const k of[-1,1]){add(box(.03,.72,.01),w,k*3.035,1.15,0,s);add(cyl(.021,.026,1.52,16),pm,k*3.085,.78,0,s);add(cyl(.03,.03,.05,16),dk,k*3.085,1.545,0,s);add(cyl(.032,.032,.12,14),dk,k*3.085,.95,0,s);
    add(box(.62,.07,.46),bm,k*3.36,.065,0,s);const c=add(box(.44,.2,.36),bm,k*3.42,.2,0,s);c.rotation.z=-k*.12;add(box(.3,.03,.3),pm,k*3.44,.315,0,s).rotation.z=-k*.12;for(const z of[-.2,.2])for(const x of[.12,.6]){const h=add(cyl(.035,.035,.03,12),dk,k*(3.085+x),.035,z,s);h.rotation.x=Math.PI/2}
    const br=add(cyl(.012,.012,.62,8),pm,k*3.22,.52,0,s);br.rotation.z=k*.45}
  const hold=new THREE.Group();bake(s,hold);hold.children.forEach(o=>o.castShadow=true);p.add(hold)}
function umpire(p,x,cm,L,watch){const s=new THREE.Group(),m=gloss(cm),d=M(0x20242c);for(const a of[-1,1])for(const b of[-1,1]){const l=add(cyl(.02,.026,1.62,10),m,x+a*.32,.79,b*.3,s);l.rotation.set(-b*.1,0,a*.1)}
  for(let i=0;i<4;i++)for(const b of[-1,1])add(box(.66-i*.05,.03,.05),m,x,.3+i*.34,b*(.36-i*.035),s);for(const a of[-1,1])add(box(.03,.03,.66),m,x+a*.36,.5,0,s);
  add(box(.56,.07,.52),d,x,1.6,0,s);const k=Math.sign(-x);add(box(.05,.55,.5),d,x-k*.27,1.9,0,s);add(box(.34,.03,.55),m,x+k*.5,1.18,0,s);for(const b of[-1,1])add(box(.42,.03,.04),m,x,1.83,b*.29,s);add(box(.28,.02,.2),M(0xf4f1e8),x+k*.2,1.86,.12,s).rotation.z=k*.2;
  seated(s,L||OFFICIAL,x-k*.05,1.58,0,k*Math.PI/2,watch||0);bake(s,p)}
let bigC=null; // 大屏：每得一分重画
const EVENT=['晨风羽毛球馆 友谊赛','落羽公开赛 半决赛','落羽杯 总决赛'];
function bigScreen(p,w,h,x,y,z,k,ry=0){if(!bigC){bigC=tex(1024,512,()=>{})}const m=new THREE.MeshBasicMaterial({map:bigC,fog:false});m.color.setScalar(k);const f=M(0x0a0c12);const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);add(box(w+.3,h+.3,.3),f,0,0,-.4,g);add(new THREE.PlaneGeometry(w,h),m,0,0,0,g)}
function drawBig(a,b,sv){if(!bigC)return;const g=bigC.image.getContext('2d'),v=[['#0e5a44','#07281f','#ffd166'],['#0d3fa6','#071a4a','#5fe3ff'],['#5a0d1e','#12060c','#e8c066']][venue];const r=g.createLinearGradient(0,0,1024,512);r.addColorStop(0,v[0]);r.addColorStop(1,v[1]);g.fillStyle=r;g.fillRect(0,0,1024,512);
  g.globalAlpha=.08;feather(g,820,250,560,'#fff');g.globalAlpha=1;g.fillStyle=v[2];g.fillRect(0,96,1024,5);g.textBaseline='middle';g.textAlign='center';g.font='900 56px '+FONT;g.fillText(EVENT[venue],512,52);
  [['你',a],[LOOK[venue].name,b]].forEach(([n,s],i)=>{const y=205+i*185;g.fillStyle='#ffffff14';rrect(g,50,y-76,924,152,14);g.fill();g.textAlign='left';g.fillStyle='#fff';g.font='900 92px '+FONT;g.fillText(n,130,y+6);if(sv===i){g.fillStyle=v[2];g.beginPath();g.arc(92,y,14,0,7);g.fill()}g.textAlign='right';g.fillStyle=v[2];g.font='900 132px '+FONT;g.fillText(s,930,y+8)});bigC.needsUpdate=true}
function flagRow(p,n,z,y,cols){for(let i=0;i<n;i++){const t=tex(128,192,(g,w,h)=>{const c=cols[i%cols.length];g.fillStyle=c[0];g.fillRect(0,0,w,h);g.fillStyle=c[1];g.fillRect(0,h*.78,w,14);feather(g,w/2,h*.4,84,c[1])});const f=new THREE.PlaneGeometry(1.5,2.2,8,1),a=f.attributes.position;for(let j=0;j<a.count;j++)a.setZ(j,Math.sin(a.getX(j)*5+i)*.06);f.computeVertexNormals();add(f,new THREE.MeshStandardMaterial({map:t,side:2,roughness:.9}),(i-(n-1)/2)*2.5,y,z,p)}}
const anim=[];
function architecture(p,v){
  const g=new THREE.Group(),steel=M(0x475462,{roughness:.38,metalness:.48}),dark=M(0x121c25),edge=M(0xb4c0c5,{metalness:.42}),oak=M(0xa77b52),light=lit(v===2?0xffcb8c:0xc5eaff,1.55)
  const bar=(x,y,z,w,h,d,m)=>add(box(w,h,d),m,x,y,z,g)
  if(!v){
    // Sound-absorbing slat panels, high windows, concrete piers and service doors.
    const panes=tex(512,512,(ctx,w,h)=>{
      const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#a3c9dd');sky.addColorStop(.65,'#ebf5f4');sky.addColorStop(1,'#97b3b0')
      ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
      for(let i=0;i<32;i++){ctx.fillStyle='#48676c16';ctx.fillRect(i*17,370+50*Math.cos(i*3),48,160)}
    })
    const glass=new THREE.MeshBasicMaterial({map:panes})
    for(let i=-4;i<=4;i++){
      const x=i*3.8;
      bar(x,7.9,-12.79,3.68,2.8,.13,steel);bar(x,7.9,-12.7,3.48,2.62,.055,glass)
      for(const dx of [-.88,0,.88])bar(x+dx,7.9,-12.64,.044,2.63,.06,steel)
      bar(x,7.8,-12.63,3.56,.06,.05,steel)
      bar(x+1.9,6.12,-12.54,.18,8.16,.4,edge)
      bar(x,3.01,-12.8,3.57,1.48,.12,dark)
      for(let j=-14;j<=14;j++)bar(x+j*.121,3.01,-12.7,.087,1.46,.11,oak)
    }
    for(const y of [2.02,3.84,6.12,9.55])bar(0,y,-12.51,34,.13,.37,steel)
    for(const k of [-1,1]){
      const x=k*6.8
      bar(x,1.18,-12.28,1.74,2.36,.22,dark);
      for(const side of [-1,1]){
        bar(x+.408*side,1.12,-12.15,.78,2.24,.06,steel)
        bar(x+.39*side,1.65,-12.11,.46,.58,.03,glass)
        bar(x+.105*side,1.02,-12.08,.035,.35,.055,edge)
      }
      bar(x,2.58,-12.24,.68,.21,.07,lit(0x46efad,1.2))
    }
    for(let i=-4;i<=4;i++){
      bar(i*3.7,11.04,0,.18,.3,32,steel)
      for(let j=0;j<4;j++)bar(i*3.7+j*.8,11.42,0,.05,.05,32,edge)
    }
    const shadow=tex(256,128,(c,w,h)=>{const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#1e0e0299');grad.addColorStop(1,'#0000');c.fillStyle=grad;c.fillRect(0,0,w,h)})
    add(new THREE.PlaneGeometry(34,3),new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),0,-.008,-11.25,p).rotation.x=-Math.PI/2
  }else{
    const z=v===1?-11:-11.4,h=v===1?12.7:15.8
    for(let k of [-1,1]){
      for(let i=0;i<4;i++){
        const x=k*(3.6+i*4.3)
        bar(x,1.31,z-.09,.054,.72,.054,edge)
        bar(x,1.21,z-.11,3.97,.04,.04,steel)
        bar(x,1.62,z-.11,3.97,.045,.045,edge)
        bar(x,1.01,z-.04,3.92,.026,.05,light)
      }
      for(let i=0;i<7;i++){
        const x=k*(3.4+i*2.8)
        bar(x,h-1.5,-16,.05,3,.05,steel)
        bar(x,h-3,-16,2.3,.08,.14,dark)
        bar(x,h-3.075,-16,2.15,.028,.065,light)
      }
      for(let j=0;j<6;j++){
        bar(k*6.2,h-3.7-j*.33,-10.9,.55,.31,.52,dark).rotation.x=.15+j*.085
      }
    }
    const board=v===1?-21.5:-20.6,top=v===1?12.25:14.65
    for(const x of [-3,3])bar(x,top+.8,board,.085,2.2,.085,steel)
    for(let z=-26;z<12;z+=3.5)bar(0,h,z,57,.28,.32,steel)
    bar(0,h+.45,-8,60,.16,48,dark)
    for(let x=-24;x<=24;x+=3)bar(x,h-.23,-8,.14,.16,44,steel)
  }
  bake(g,p)
}
const VENUE=[
 {bg:0x26332f,fog:[30,70],exp:.83,hemi:[0xf2f6ff,0x9a7d58,.5],sun:[0xfff4e2,.72],rim:[0xdcecff,.22],env:[.32,[0xfff6e6,7],0x9fb7b0],build(p){ // 社区球馆：木地板、并排球场、高侧窗
   dim=.88;const wd=woodT.clone();wd.needsUpdate=true;wd.repeat.set(9,9);const f=add(new THREE.PlaneGeometry(44,44),new THREE.MeshStandardMaterial({map:wd,roughness:.42,envMapIntensity:.7}),0,-.012,0,p);f.rotation.x=-Math.PI/2;f.receiveShadow=true;
   const ct=courtT(['#176049','#1c7355'],['晨风','#ffffff26']),cm=new THREE.MeshStandardMaterial({map:ct,roughness:.64,roughnessMap:scuffT,envMapIntensity:.43});for(const x of[0,-10.6,10.6]){const c=add(new THREE.PlaneGeometry(8,16),cm,x,x?-.004:0,0,p);const u=c.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,(u.getX(i)-.5)*.8+.5,(u.getY(i)-.5)*.889+.5);c.rotation.x=-Math.PI/2;c.receiveShadow=true;const n=new THREE.Group();n.position.x=x;p.add(n);netSet(n,0x2f8f5f,0x2a2f36)}
   const s=new THREE.Group(),wl=M(0x204844,{roughness:.95}),up=M(0xb9b4a4,{roughness:.95}),pad=M(0x1a4146,{roughness:.85}),st=M(0xd8dcd8,{roughness:.5});
   add(box(40,6,.3),wl,0,3,-13,s);add(box(40,5,.3),up,0,8.5,-13,s);for(const k of[-1,1]){add(box(.3,5.2,30),wl,k*17.5,2.6,0,s);add(box(.3,1.4,30),up,k*17.5,10.2,0,s)}for(let i=0;i<16;i++)add(box(1.96,1.98,.12),pad,-15+i*2,1,-12.8,s);
   for(let i=0;i<8;i++){add(box(40,.3,.18),st,0,10.2,-12+i*3,s);for(let j=-6;j<7;j++){const d=add(box(.07,1.35,.07),st,j*2.8,10.8,-12+i*3,s);d.rotation.z=j%2?.8:-.8}add(box(40,.12,.12),st,0,11.4,-12+i*3,s)}add(box(40,.2,34),M(0x59625f),0,11.6,0,s);
   for(const k of[-1,1])for(let i=0;i<10;i++){const g=add(new THREE.PlaneGeometry(2.6,4),lit(0xcfe6f5,1.15),k*17.4,7.4,-12.5+i*3,p);g.rotation.y=-k*Math.PI/2;for(const o of[-1.35,0,1.35])add(box(.12,4.2,.08),st,k*17.35,7.4,-12.5+i*3+o,s);add(box(.12,.08,2.8),st,k*17.35,7.4,-12.5+i*3,s)}
   const bn=tex(2048,256,(g,w,h)=>{g.fillStyle='#c93a26';g.fillRect(0,0,w,h);g.fillStyle='#ffe9b8';g.fillRect(0,10,w,6);g.fillRect(0,h-16,w,6);feather(g,150,120,170,'#ffe9b8');g.font='900 130px '+FONT;g.textBaseline='middle';g.textAlign='center';g.fillText('晨风羽毛球馆 周末友谊赛',w/2+80,h/2+6)});add(new THREE.PlaneGeometry(12,1.5),new THREE.MeshStandardMaterial({map:bn,roughness:.9}),0,4.9,-12.27,p);
   const be=M(0x8a5a2e);for(const x of[-7,-2.4,2.4,7]){add(box(3.2,.07,.42),be,x,.45,-11.7,s);for(const o of[-1.3,1.3])add(box(.08,.42,.36),st,x+o,.21,-11.7,s)}for(const[x,c]of[[-4.7,0xd8472e],[4.6,0x2a6fd0],[9.2,0x222630]]){const b=add(cyl(.17,.17,.85,14),M(c),x,.18,-11.5,s);b.rotation.z=Math.PI/2}
   bake(s,p);const pp=[];for(const x of[-7,-2.4,2.4,7])for(let i=0;i<4;i++)if(Math.random()<.85)pp.push({x:x-1.1+i*.72+rnd(-.08,.08),y:.42,z:-11.7,r:rnd(-.3,.3)});people(p,pp,[0xd8472e,0xf2f2ee,0x2a6fd0,0xf0b429,0x3b3f4a,0x5aa877]);
   const pts=[];for(const x of[-5.3,5.3])for(let z=-10;z<9;z+=2.6)pts.push([x,8.6,z]);inst(p,box(.3,.06,1.7),lit(0xfff4dc,2.2,{fog:false}),pts.map(a=>({x:a[0],y:a[1],z:a[2]})));inst(p,box(.42,.1,1.8),M(0xe8e8e2),pts.map(a=>({x:a[0],y:a[1]+.08,z:a[2]})));inst(p,box(.02,1.6,.02),M(0x888888),pts.map(a=>({x:a[0],y:a[1]+.9,z:a[2]})));
   bigScreen(p,2.6,1.3,9.6,3.1,-12.75,1);umpire(p,-4.3,0x2f8f5f,{...OFFICIAL,a:'#d9dde2',b:'#2f8f5f',style:0,c:'#d9dde2'})}},
 {bg:0x0b1220,fog:[22,60],exp:.95,hemi:[0xe6efff,0x2f5f6a,.42],sun:[0xffffff,.8],rim:[0x9fc4ff,.35],env:[.12,[0xf4f8ff,12],0x2a4a80],build(p){dim=.48; // 公开赛：体育馆，看台坐了一半左右
   const f=add(new THREE.PlaneGeometry(50,50),M(0x0f3f8c,{roughness:.72,roughnessMap:scuffT}),0,-.012,0,p);f.rotation.x=-Math.PI/2;f.receiveShadow=true;
   const c=add(new THREE.PlaneGeometry(10,18),new THREE.MeshStandardMaterial({map:courtT(['#0f3f8c','#177352'],['落羽','#ffffff2e']),roughness:.72,roughnessMap:scuffT}),0,0,0,p);c.rotation.x=-Math.PI/2;c.receiveShadow=true;netSet(p,0xf0b429,0x1b2f6e);
   const D=[7.6,11],t=boardT(['#1746c4','#0a2370'],'#fff',['落羽公开赛','球不落地','FALLING FEATHER','全力以赴'],'#5fe3ff');boards(p,D,.02,.95,t,1.25,.28);anim.push([1,dt=>t.offset.x=(t.offset.x+dt*.012)%1]);
   const s=new THREE.Group();add(box(2*D[0]+.4,1.75,.3),M(0x101c3c),0,.87,-D[1]-.2,s);for(const k of[-1,1])add(box(.3,1.75,D[1]+9),M(0x101c3c),k*(D[0]+.2),.87,(9-D[1])/2,s);bake(s,p);
   bowl(p,[D[0]+.4,D[1]+.4],{rows:11,rise:.46,y:1.75,seat:[0x2456b8,0x2456b8,0x1d469a],step:0x2a3245,fill:.45,cloth:[0xb9c4d8,0x36508c,0xb54a40,0xe5ddc8,0x2d3f66,0x6d7488,0xe09a3a,0x3f7f6a]});
   const g=new THREE.Group(),m=M(0x2a3242);for(const z of[-9.5,-3.5,2.5])truss(g,-16,z,16,z,11.4,m);for(const x of[-6,6])truss(g,x,-16,x,9,11,m);bake(g,p);
   const pts=[];for(let z=-10;z<8;z+=1.5)for(const x of[-6,6])pts.push([x,10.8,z]);for(let x=-4.5;x<5;x+=1.5)pts.push([x,11.2,-9.5]);lampRow(p,pts,1.6,0xf2f7ff,3);
   add(box(60,14,.3),M(0x111a30),0,8,-24,p);bigScreen(p,8,4,0,10,-21.5,1.15);for(const k of[-1,1]){const h=new THREE.Group();h.position.x=k*9.5;p.add(h);flagRow(h,3,-20.6,10,[['#1746c4','#fff'],['#f4f7ff','#1746c4'],['#0a2370','#5fe3ff']])};
   umpire(p,-4.3,0xf0b429)}},
 {bg:0x05040a,fog:[26,75],exp:1,hemi:[0xffeedd,0x3a1420,.26],sun:[0xfff6ea,.95],rim:[0xffb87a,.5],env:[.03,[0xfff2e0,18],0x4a1020],build(p){dim=.39; // 总决赛：双层看台、环形屏、光束
   const f=add(new THREE.PlaneGeometry(56,56),M(0x2a0a14,{roughness:.6,roughnessMap:scuffT}),0,-.012,0,p);f.rotation.x=-Math.PI/2;f.receiveShadow=true;
   const c=add(new THREE.PlaneGeometry(10,18),new THREE.MeshStandardMaterial({map:courtT(['#2f0c18','#0b6650'],['落羽杯','#e8c06650']),roughness:.66,roughnessMap:scuffT}),0,0,0,p);c.rotation.x=-Math.PI/2;c.receiveShadow=true;netSet(p,0xe2b654,0x15151c);
   const D=[8,11.4],W=['落羽杯 总决赛','球不落地','FALLING FEATHER','巅峰对决'],t=boardT(['#8f1228','#3a0612'],'#fff4d8',W,'#f0c460'),t2=boardT(['#1a0a10','#3a0c18'],'#f0c460',['落羽杯','总决赛','CHAMPIONSHIP FINAL'],'#c8283e');boards(p,D,.02,1,t,1.35,.4);boards(p,[D[0]+.5,D[1]+.5],1.25,.42,t2,1.1);anim.push([2,dt=>{t.offset.x=(t.offset.x+dt*.014)%1;t2.offset.x=(t2.offset.x-dt*.02+1)%1}]);
   const cl=[0x9a8f98,0x53304a,0xa8362f,0xd8c9a8,0x2c2c44,0x6a5a70,0xc88a30,0xe8e0e0],a=bowl(p,[D[0]+.6,D[1]+.6],{rows:10,rise:.42,y:1.75,seat:[0x6a1526,0x561020],step:0x1d1620,fill:.94,cloth:cl});
   const U=[D[0]+10.2,D[1]+10.2];boards(p,U,6.7,1,t2,1.7);const s=new THREE.Group(),dk=M(0x140e16);add(box(2*U[0]+1,2,.3),dk,0,6.9,-U[1]-.2,s);for(const k of[-1,1])add(box(.3,2,U[1]+9),dk,k*(U[0]+.2),6.9,(9-U[1])/2,s);
   const b=bowl(p,[U[0]+.4,U[1]+.4],{rows:COARSE?5:8,rise:.66,y:7.9,seat:[0x4a0f1c],step:0x171018,fill:.92,cloth:cl});
   const m=M(0x3a3440,{metalness:.5,roughness:.4});for(const z of[-10,-4,2])truss(s,-14,z,14,z,13,m);for(const x of[-7,7])truss(s,x,-18,x,8,12.6,m);bake(s,p);
   const pts=[];for(let z=-11;z<8;z+=1.25)for(const x of[-7,7])pts.push([x,12.4,z]);for(let x=-5.6;x<6;x+=1.4)pts.push([x,12.8,-10]);lampRow(p,pts,2,0xfff0d8,4);
   const bt=tex(64,256,(g,w,h)=>{for(let x=0;x<w;x++){const k=Math.sin(x/w*Math.PI)**2,r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,`rgba(255,255,255,${k})`);r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(x,0,1,h)}}),beams=[];
   [[-7,-12,0xffc88a],[7,-12,0xffc88a],[-7,-6,0xff7a88],[7,-6,0xff7a88],[-3.5,-14,0xffe6c0],[3.5,-14,0xffe6c0]].forEach(([x,z,col],i)=>{const ge=new THREE.PlaneGeometry(2.6,15);ge.translate(0,-7.5,0);const pa=ge.attributes.position;for(let j=0;j<4;j++)if(pa.getY(j)>-1)pa.setX(j,pa.getX(j)*.1);const o=add(ge,new THREE.MeshBasicMaterial({map:bt,color:C(col),transparent:true,opacity:.13,blending:THREE.AdditiveBlending,depthWrite:false,side:2,fog:false}),x,12.5,z,p);beams.push([o,i,x])});
   let T=0;anim.push([2,dt=>{T+=dt;for(const[o,i,x]of beams)o.rotation.z=-Math.sign(x)*.32+Math.sin(T*.35+i*1.9)*(calm?0:.16)}]);
   const fl=[...Array(10)].map(()=>{const g=glow(.55,0);p.add(g);return g}),all=a.concat(b);anim.push([2,dt=>{for(const g of fl){g.material.opacity*=Math.exp(-dt*14);if(Math.random()<dt*(calm?0:.25+crowdU.c.value*5)){const q=pick(all);g.position.set(q.x,q.y+.75,q.z+.2);g.material.opacity=1}}}]);
   add(box(70,24,.3),M(0x0d070d),0,12,-32,p);bigScreen(p,10,5,0,11.9,-20.6,1.5);
   // 奖杯
   const q=new THREE.Group(),go=gloss(0xe8b84a,{metalness:1,roughness:.2}),ped=gloss(0x17131a);q.position.set(4.9,0,-8.9);add(cyl(.36,.4,.8,8),ped,0,.4,0,q);add(cyl(.38,.38,.03,8),go,0,.81,0,q);add(lathe(smooth([[0,.14],[.04,.14],[.07,.05],[.2,.03],[.26,.06],[.34,.14],[.5,.19],[.62,.21]]),24),gloss(0xe8b84a,{metalness:1,roughness:.2,side:2}),0,.83,0,q);for(const k of[-1,1]){const h=add(new THREE.TorusGeometry(.11,.014,8,20,Math.PI*1.1),go,k*.19,1.27,0,q);h.rotation.z=k>0?-Math.PI*.55:Math.PI*.45}add(cyl(.004,.05,.17,8),go,0,1.5,0,q);bake(q,p);const tg=glow(1.1,.16,C(0xffd070));tg.position.set(4.9,1.3,-8.8);p.add(tg);
   umpire(p,-4.4,0xe2b654)}}];
let venue=0;const built=[];let pm=new THREE.PMREMGenerator(ren);
// 手机切到别的 App 太久，系统可能收回显存；回来时把环境光重新算一遍，不然会偏暗
$('gl').addEventListener('webglcontextrestored',()=>{pm=new THREE.PMREMGenerator(ren);VENUE.forEach((c,i)=>{if(built[i])c.tex=envOf(c.env)});sc.environment=VENUE[venue].tex;if(bigC)bigC.needsUpdate=true;resize()});
function envOf([amb,[lc,lk],wall]){const s=new THREE.Scene(),r=new THREE.Mesh(box(24,12,30),new THREE.MeshBasicMaterial({color:C(wall).multiplyScalar(.5+amb),side:1}));r.position.y=5;s.add(r);const f=new THREE.Mesh(box(24,.1,30),lit(0x1f7a5c,.35));f.position.y=-.9;s.add(f);const l=lit(lc,lk);for(const x of[-6,6])for(let z=-12;z<13;z+=2.5){const o=new THREE.Mesh(box(.9,.1,1.3),l);o.position.set(x,9,z);s.add(o)}for(let x=-4;x<5;x+=2){const o=new THREE.Mesh(box(1.2,.1,.6),l);o.position.set(x,9,-11);s.add(o)}
  const a=new THREE.Mesh(box(24,2,.1),lit(0xffffff,.8+amb*2));a.position.set(0,.6,-14);s.add(a);return pm.fromScene(s,.03).texture}
function setVenue(v){venue=v;const c=VENUE[v];built.forEach((g,i)=>{if(g)g.visible=i===v});if(!built[v]){const g=built[v]=new THREE.Group();sc.add(g);c.build(g);architecture(g,v);c.tex=envOf(c.env);g.traverse(o=>{o.matrixAutoUpdate=false;o.updateMatrix()});for(const o of g.children)if(o.isSprite||o.material&&o.material.blending===THREE.AdditiveBlending)o.matrixAutoUpdate=true}
  sc.environment=c.tex;sc.background=C(c.bg);sc.fog.color.copy(sc.background);[sc.fog.near,sc.fog.far]=c.fog;exposure=c.exp;ren.toneMappingExposure=exposure;hemi.color.copy(C(c.hemi[0]));hemi.groundColor.copy(C(c.hemi[1]));hemi.intensity=c.hemi[2];sun.color.copy(C(c.sun[0]));sun.intensity=c.sun[1];rim.color.copy(C(c.rim[0]));rim.intensity=c.rim[1];
  dressOp(v)}
