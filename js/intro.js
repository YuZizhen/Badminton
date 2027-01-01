/* 进场动画（INTRO 改成 false 就关掉），以及首页后台的自动对打 */
/* ---------- 进场：从球员通道走出来 → 环顾全场 → 来到你的位置 ---------- */
const INTRO=true,CUT=[2,5.3,7]; // 走出通道、环顾结束、动画结束的秒数，总长和开场声（7.4 秒）对齐；出通道时掌声和欢呼响起来
let intro=null;
// 球员通道：在你身后的场边，一直通到球场。颜色跟着球馆走
const TUNNEL={z0:10.2,z1:22,w:3,h:2.7},tunnels=[];
function tunnel(v){if(tunnels[v])return tunnels[v];
  const{z0,z1,w,h}=TUNNEL,l=z1-z0,g=tunnels[v]=new THREE.Group(),c=['#1c7355','#1553c4','#a3172f'][v];
  const wall=s=>{const t=tex(2048,512,(x,W,H)=>{const r=x.createLinearGradient(s>0?0:W,0,s>0?W:0,0);r.addColorStop(0,'#39404a');r.addColorStop(.3,'#1b2027');r.addColorStop(1,'#0c0f13');x.fillStyle=r;x.fillRect(0,0,W,H);
      for(let i=0;i<=8;i++){x.fillStyle='#0006';x.fillRect(i*W/8-3,0,6,H)} // 墙板接缝
      x.globalAlpha=.62;x.fillStyle=c;x.fillRect(0,H*.36,W,H*.3);x.globalAlpha=.8;for(let i=0;i<8;i++)feather(x,(i+.5)*W/8,H*.515,100,'#fff'); // 每块墙板一片羽毛
      x.globalAlpha=1;const f=x.createLinearGradient(0,0,0,H);f.addColorStop(0,'#0000');f.addColorStop(.7,'#0000');f.addColorStop(1,'#000a');x.fillStyle=f;x.fillRect(0,0,W,H)});
    const m=add(new THREE.PlaneGeometry(l,h),new THREE.MeshBasicMaterial({map:t,fog:false}),s*w/2,h/2,(z0+z1)/2,g);m.rotation.y=-s*Math.PI/2};
  wall(1);wall(-1);
  const flat=(y,a,b)=>{const t=tex(64,256,(x,W,H)=>{const r=x.createLinearGradient(0,y?0:H,0,y?H:0);r.addColorStop(0,b);r.addColorStop(.35,a);r.addColorStop(1,'#07090c');x.fillStyle=r;x.fillRect(0,0,W,H)});const m=add(new THREE.PlaneGeometry(w,l),new THREE.MeshBasicMaterial({map:t,fog:false}),0,y,(z0+z1)/2,g);m.rotation.x=(y?1:-1)*Math.PI/2;return m};
  flat(h,'#12161b','#20262d');const fl=flat(0,'#1a1f25','#59636c');fl.rotation.z=Math.PI;fl.position.y=.006;
  add(new THREE.PlaneGeometry(w,h),B(0x050608,{fog:false}),0,h/2,z1,g).rotation.y=Math.PI;
  const rib=B(0x0a0d11,{fog:false}),lamp=lit(v===2?0xffdcb0:0xdcecff,1.1,{fog:false}),edge=lit(new THREE.Color(c).getHex(),1.5,{fog:false});
  for(let z=z0+1.5;z<z1;z+=2.4){for(const s of[-1,1])add(box(.1,h,.16),rib,s*(w/2-.05),h/2,z,g);add(box(w,.1,.16),rib,0,h-.05,z,g);add(box(1.1,.03,.12),lamp,0,h-.03,z+1.2,g)}
  for(const s of[-1,1])add(box(.06,h,.06),edge,s*(w/2-.03),h/2,z0,g);add(box(w,.06,.06),edge,0,h-.03,z0,g); // 出口的灯边
  sc.add(g);g.traverse(o=>{o.castShadow=o.receiveShadow=false});return g}
const bright=k=>{exposure=VENUE[venue].exp*k;ren.toneMappingExposure=exposure};
function enter(){ // 比赛开始时调用；点一下或按任意键跳过
  if(!INTRO)return;
  intro={t:0,g:calm?null:tunnel(venue)};phase='intro';
  op.x=-court*.55;op.z=-2.6;op.vx=op.vz=0;op.act=null;op.sw=9;
  me.x=me.cx=court*1.25;me.z=me.cz=3.8;me.vx=me.vz=0;yaw=pitch=0;if(intro.g){intro.g.visible=true;intro.g.position.x=me.x;intro.g.updateMatrixWorld(true)}
  $('in').hidden=false;$('hud').hidden=true;card(0);introSound()}
function card(i){const c=$('in').firstElementChild;c.children[0].textContent=i?LOOK[venue].name:EVENT[venue].split(' ')[0];c.children[1].textContent=i?LV[lv].n:EVENT[venue].split(' ')[1]+'　11 分制';
  c.classList.remove('go');void c.offsetWidth;c.classList.add('go');$('in').lastElementChild.textContent=touch?'点一下跳过':'点一下或按任意键跳过'}
function leave(skip){if(!intro)return;if(intro.g)intro.g.visible=false;intro=null;bright(1);$('in').hidden=true;
  if(skip){calmDown(1);for(let i=0;i<40;i++)view(1/60)}}
function opening(skip){if(!intro)return;leave(skip);$('hud').hidden=false;phase='serveOp';wait=1.3}
// 平滑地经过几个点：[时间, 值]，中途不停顿
function along(K,t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const s=j=>j<=0||j>=K.length-1?0:(K[j+1][1]-K[j-1][1])/(K[j+1][0]-K[j-1][0]),[a,p]=K[i],[b,q]=K[i+1],d=b-a,u=clamp((t-a)/d,0,1);
  return(2*u**3-3*u*u+1)*p+(u**3-2*u*u+u)*d*s(i)+(3*u*u-2*u**3)*q+(u**3-u*u)*d*s(i+1)}
const WALK=[[-.8,20.5],[0,18],[2,10.6],[3.2,8.3],[5.3,5.7],[7,3.8]],LOOKING=[[0,0],[1.7,0],[3.1,.5],[5,-.5],[7,0]]; // 往前走的位置；转头的角度，正数往左
function introTick(dt){const I=intro,a=I.t;I.t+=dt;if(I.s)I.t=Math.max(I.t,Math.min(I.t+.1,ac.currentTime-I.s)); // 手机卡顿时追上声音
  const t=I.t,tall=innerWidth<innerHeight,e=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  vm.visible=bird.visible=birdS.visible=halo.visible=tm.visible=meS.visible=mark.visible=goal.visible=zone.visible=false;
  if(t>=CUT[2]){opening(false);return}
  ball.p.copy(cam.position);poseOp(dt);view(dt);
  if(a<CUT[0]&&t>=CUT[0]){card(1);crowdU.c.value=1}
  if(a<CUT[1]&&t>=CUT[1])$('in').hidden=true;
  if(!I.g)return; // 减少动态效果：镜头不动
  const k=e((t-CUT[1])/(CUT[2]-CUT[1])),f=cam.fov,turn=along(LOOKING,t);bright(mix(1.45,1,e((t-1.6)/1.3)));
  cam.position.set(mix(me.x,cam.position.x,k),mix(1.72+.35*e((t-2)/1.5),cam.position.y,k),along(WALK,t));cam.rotation.set(mix(.03,pitch,k),yaw*k+turn*(tall?.8:1),0);cam.fov=mix(tall?74:62,f,k);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
  if(cam.position.z<TUNNEL.z0-1.5)I.g.visible=false}
// 动画里的第一下点击或按键只用来跳过，不会当成击球
for(const n of['pointerdown','keydown'])addEventListener(n,e=>{if(!intro||paused||e.repeat||e.code==='Escape')return;e.preventDefault();e.stopPropagation();opening(true)},true);

/* ---------- 首页：后台自动对打，你的视角 ---------- */
// 画面往旁边让一让，别被标题和按钮挡住；比赛时恢复正中
function homeView(on){if(!on){if(cam.view&&cam.view.enabled)cam.clearViewOffset();return}const w=innerWidth,h=innerHeight,tall=w<h;cam.setViewOffset(w,h,tall?0:-w*.14,tall?h*.27:0,w,h)}
// 浏览器要等第一次点击或按键以后才允许出声
for(const n of['pointerup','keydown'])addEventListener(n,()=>{if(!ac&&auto)sound()});
