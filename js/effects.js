/* 特效：羽毛球、拖影、碎羽、瞄准标记和赢球彩带 */
/* ---------- 球与特效 ---------- */
const blobT=tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#000c');r.addColorStop(1,'#0000');g.fillStyle=r;g.fillRect(0,0,64,64)});
const blob=s=>{const b=add(new THREE.PlaneGeometry(s,s),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false}),0,.012,0);b.rotation.x=-Math.PI/2;return b};
const bird=new THREE.Group();sc.add(bird);
{const ft=tex(1024,128,(g,w,h)=>{const n=16,s=w/n;for(let i=0;i<n;i++){const x=(i+.5)*s;g.fillStyle=i%2?'#ffffff':'#eef0ee';g.beginPath();g.moveTo(x-3,h);g.lineTo(x-4,h*.62);g.quadraticCurveTo(x-s*.56,h*.5,x-s*.5,h*.12);g.quadraticCurveTo(x,-h*.08,x+s*.5,h*.12);g.quadraticCurveTo(x+s*.56,h*.5,x+4,h*.62);g.lineTo(x+3,h);g.fill();g.strokeStyle='#b9b4a6';g.lineWidth=2.5;g.beginPath();g.moveTo(x,h);g.lineTo(x,8);g.stroke()}g.fillStyle='#d8d4c8';g.fillRect(0,h*.68,w,4);g.fillRect(0,h*.82,w,4)});
 const sk=new THREE.Mesh(new THREE.CylinderGeometry(.0125,.034,.07,32,1,true),new THREE.MeshStandardMaterial({map:ft,emissiveMap:ft,emissive:new THREE.Color(.42,.42,.42),alphaTest:.4,side:2,roughness:.8}));const u=sk.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,1-u.getY(i));sk.position.y=-.035;bird.add(sk);
 const c=new THREE.Mesh(ball3(.0145,16),M(0xf6eedb,{emissive:0x777264}));c.position.y=.004;bird.add(c);const r=new THREE.Mesh(cyl(.0142,.0142,.005,20),M(0x1f9a5c,{emissive:0x0f5a34}));r.position.y=-.0015;bird.add(r);sk.castShadow=true}
const birdS=blob(.35),halo=glow(.2,.55);sc.add(halo);
// 拖影
const TN=16,trail=[],tg=new THREE.BufferGeometry(),tp=new Float32Array(TN*6),tc=new Float32Array(TN*6),ti=[];
for(let i=0;i<TN-1;i++)ti.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
tg.setAttribute('position',new THREE.BufferAttribute(tp,3));tg.setAttribute('color',new THREE.BufferAttribute(tc,3));tg.setIndex(ti);
const tm=new THREE.Mesh(tg,new THREE.MeshBasicMaterial({vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,side:2,fog:false}));tm.frustumCulled=false;sc.add(tm);
let trailPow=0;
function drawTrail(p){trail.unshift(p.clone());if(trail.length>TN)trail.pop();
  for(let i=0;i<TN;i++){const a=trail[Math.min(i,trail.length-1)],b=trail[Math.min(i+1,trail.length-1)];tmp.subVectors(a,b);tmp2.subVectors(cam.position,a);const d=tmp2.length();tmp.cross(tmp2).normalize().multiplyScalar((.012+.0045*d)*(1-i/TN*.4));
    const k=trailPow*(1-i/(TN-1))**1.6;for(let s=0;s<2;s++){const j=i*6+s*3,m=s?1:-1;tp[j]=a.x+tmp.x*m;tp[j+1]=a.y+tmp.y*m;tp[j+2]=a.z+tmp.z*m;tc[j]=k;tc[j+1]=k;tc[j+2]=k}}
  tg.attributes.position.needsUpdate=tg.attributes.color.needsUpdate=true}
// 碎羽
const bits=[];for(let i=0;i<14;i++){const m=add(new THREE.PlaneGeometry(.012,.035),B(0xffffff,{side:2,transparent:true}));m.visible=false;m.v=V();m.life=0;bits.push(m)}
const flash=glow(.01,0);sc.add(flash);let flashT=0;
const puff=(p,n)=>{for(const b of bits.slice(0,n)){b.position.copy(p);b.v.set(rnd(-1.6,1.6),rnd(-.6,1.8),rnd(-3,.4));b.life=1;b.visible=true}};
// 瞄准标记
const mark=add(new THREE.RingGeometry(.2,.27,32),B(0xffd166,{transparent:true,opacity:.75,depthWrite:false}),0,.02,-4.4);mark.rotation.x=-Math.PI/2;

const goal=add(new THREE.RingGeometry(.34,.42,36),B(0x5fe3ff,{transparent:true,opacity:.8,depthWrite:false}));goal.rotation.x=-Math.PI/2; // 该站的位置
const zone=add(new THREE.PlaneGeometry(2.59,4.72),B(0xffd166,{transparent:true,opacity:.2,depthWrite:false}),0,.015,0);zone.rotation.x=-Math.PI/2; // 发球要落进的区域

const YA=UP,qa=new THREE.Quaternion();
// 赢球彩带
const CN=COARSE?120:260,conf=new THREE.InstancedMesh(new THREE.PlaneGeometry(.07,.12),new THREE.MeshStandardMaterial({side:2,roughness:.35,metalness:.3}),CN),cd=new THREE.Object3D(),cp=[];conf.frustumCulled=false;conf.visible=false;sc.add(conf);
for(let i=0;i<CN;i++)conf.setColorAt(i,C(pick([0xf0c460,0xe8442c,0xffffff,0x1fb6a4,0x4a7cf0])));
function party(){if(calm)return;conf.visible=true;for(let i=0;i<CN;i++)cp[i]={x:rnd(-4,4),y:rnd(3,9),z:rnd(-6.5,-1.8),s:rnd(.6,1.3),a:rnd(0,7),b:rnd(2,7)};conf.t=9}
function confetti(dt){if(!conf.visible)return;conf.t-=dt;if(conf.t<0){conf.visible=false;return}for(let i=0;i<CN;i++){const c=cp[i];c.a+=dt*c.b;if(c.y>.03){c.y-=dt*c.s;c.x+=Math.sin(c.a)*dt*.5}cd.position.set(c.x,Math.max(.03,c.y),c.z);if(c.y>.03)cd.rotation.set(c.a,c.a*.6,0);else cd.rotation.set(-Math.PI/2,0,c.a);cd.updateMatrix();conf.setMatrixAt(i,cd.matrix)}conf.instanceMatrix.needsUpdate=true}
