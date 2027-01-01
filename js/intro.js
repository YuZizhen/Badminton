/* 进场动画（INTRO 改成 false 就关掉），以及首页后台的自动对打 */
/* ---------- 进场：看台全景 → 对手上场 → 回到你的视角 ---------- */
const INTRO=true,CUT=[2,5.3,7]; // 三个镜头各自结束的秒数，总长和开场声（7.4 秒）对齐；掌声和欢呼在第一个镜头结束时响起来
let intro=null;
function enter(){ // 比赛开始时调用；点一下或按任意键跳过
  if(!INTRO)return;
  const x=-court*.55;intro={t:0,x,from:V(0,0,0),q:new THREE.Quaternion()};phase='intro';
  op.x=x*1.9;op.z=-7;op.vx=op.vz=0;op.act=null;op.sw=9;op.ft.forEach((f,i)=>{f.x=op.x+(i?.19:-.19);f.z=op.z;f.k=1;f.lun=false});
  me.x=me.cx=court*1.25;me.z=me.cz=3.8;me.vx=me.vz=0;yaw=pitch=0;
  $('in').hidden=false;$('hud').hidden=true;card(0);introSound()}
function card(i){const c=$('in').firstElementChild;c.children[0].textContent=i?LOOK[venue].name:EVENT[venue].split(' ')[0];c.children[1].textContent=i?LV[lv].n:EVENT[venue].split(' ')[1]+'　11 分制';
  c.classList.remove('go');void c.offsetWidth;c.classList.add('go');$('in').lastElementChild.textContent=touch?'点一下跳过':'点一下或按任意键跳过'}
function leave(skip){if(!intro)return;intro=null;$('in').hidden=true;
  if(skip){calmDown(1);op.x=-court*.55;op.z=-2.6;op.vx=op.vz=0;for(let i=0;i<40;i++)view(1/60)}}
function opening(skip){if(!intro)return;leave(skip);$('hud').hidden=false;phase='serveOp';wait=1.3}
function shoot(px,py,pz,tx,ty,tz,f){cam.position.set(px,py,pz);cam.fov=f;cam.updateProjectionMatrix();cam.lookAt(tx,ty,tz)}
function introTick(dt){const I=intro,a=I.t;I.t+=dt;if(I.s)I.t=Math.max(I.t,Math.min(I.t+.1,ac.currentTime-I.s)); // 手机卡顿时追上声音
  const t=I.t,tall=innerWidth<innerHeight,e=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
  vm.visible=bird.visible=birdS.visible=halo.visible=tm.visible=meS.visible=mark.visible=goal.visible=zone.visible=false;
  if(t>=CUT[2]){opening(false);return}
  // 对手从后场走到发球的位置
  if(t>CUT[0]-.5)toward(op,I.x,-2.6,clamp(Math.hypot(op.x-I.x,op.z+2.6)*2.4,.3,1.9),dt);
  ball.p.copy(cam.position);poseOp(dt);
  if(a<CUT[0]&&t>=CUT[0]){card(1);crowdU.c.value=1}
  if(calm){ // 减少动态效果：镜头不动
    view(dt);if(a<CUT[1]&&t>=CUT[1])$('in').hidden=true;return}
  if(t<CUT[0]){const k=e(t/CUT[0]*.5+.25);shoot(mix(2.7,1.5,k),mix(3.5,2.7,k),mix(8.6,7.4,k),0,1,-3,tall?70:58)}
  else if(t<CUT[1]){const k=(t-CUT[0])/(CUT[1]-CUT[0]);shoot(I.x+mix(1.15,.8,k)*(I.x<0?1:-1),1.5,mix(-.35,-.6,k),op.x+(tall?0:(I.x<0?-.55:.55)*.6),tall?1.05:1.3,op.z,tall?50:40)}
  else{if(a<CUT[1]){I.from.copy(cam.position);I.q.copy(cam.quaternion);I.f=cam.fov;$('in').hidden=true;for(let i=0;i<40;i++)view(1/60)}
    const k=e((t-CUT[1])/(CUT[2]-CUT[1]));view(dt);const f=cam.fov,q=cam.quaternion.clone();cam.position.lerpVectors(I.from,cam.position.clone(),k);cam.position.y+=.55*Math.sin(Math.PI*k); // 从球网上方越过去
    cam.quaternion.copy(I.q).slerp(q,k);cam.fov=mix(I.f,f,k);cam.updateProjectionMatrix();cam.updateMatrixWorld(true)}}
// 动画里的第一下点击或按键只用来跳过，不会当成击球
for(const n of['pointerdown','keydown'])addEventListener(n,e=>{if(!intro||paused||e.repeat||e.code==='Escape')return;e.preventDefault();e.stopPropagation();opening(true)},true);

/* ---------- 首页：后台自动对打，你的视角 ---------- */
// 画面往旁边让一让，别被标题和按钮挡住；比赛时恢复正中
function homeView(on){if(!on){if(cam.view&&cam.view.enabled)cam.clearViewOffset();return}const w=innerWidth,h=innerHeight,tall=w<h;cam.setViewOffset(w,h,tall?0:-w*.14,tall?h*.27:0,w,h)}
// 浏览器要等第一次点击或按键以后才允许出声
for(const n of['pointerup','keydown'])addEventListener(n,()=>{if(!ac&&auto)sound()});
