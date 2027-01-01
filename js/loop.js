/* 每一帧：移动、镜头和画面更新 */
/* ---------- 每帧 ---------- */
function toward(o,x,z,sp,dt){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),m=Math.min(d,sp*dt);if(d>.001){o.x+=dx/d*m;o.z+=dz/d*m}const k=dt>0?m/dt/(d||1):0;o.vx=mix(o.vx||0,dx*k,.3);o.vz=mix(o.vz||0,dz*k,.3)}
function walk(dt){
  // 只加快地面起步和转向。无输入时沿用原来的减速，空中控制和最高速度不变。
  const dx=dir.x,dz=dir.z,vx=me.vx||0,vz=me.vz||0;
  const input=Math.hypot(dx,dz),speed=Math.hypot(vx,vz);
  const turning=input>.05 && speed>.1 && dx*vx+dz*vz<.92*input*speed;
  const response=me.jy>0?2:turning?21:input>.05&&speed<5*Math.min(1,input)?16:11;
  const k=1-Math.exp(-dt*response),n=Math.max(1,Math.hypot(dir.x,dir.z)),sp=5;me.vx=mix(me.vx||0,dir.x/n*sp,k);me.vz=mix(me.vz||0,dir.z/n*sp,k);me.x=clamp(me.x+me.vx*dt,-3.4,3.4);me.z=clamp(me.z+me.vz*dt,.8,7.7)}
function step(dt){let od=dt;
  if(ball.tr&&(phase==='rally'||phase==='point'||phase==='over')){od=dt*pace(dt);ball.t+=od;const p=at(ball.tr,ball.t);if(ball.t<ball.tr.T){ball.v.subVectors(at(ball.tr,ball.t+.01),p);}ball.p.copy(p)}
  if(phase==='serveMe'){ball.p.set(me.x+.12,1.15,me.z-.62);ball.v.set(0,-1,-.3)}
  if(phase==='serveOp'){ball.p.set(op.x+.06,1.1,op.z+.46);ball.v.set(0,-1,.12)}
  me.cool=Math.max(0,me.cool-dt);wait-=dt;
  // 对手
  const d=LV[lv];if(phase==='rally'&&ball.by==='me'&&op.plan){const c=op.plan.c;op.c.copy(c);if(op.fool&&ball.t<op.fool&&ball.kind==='push')toward(op,op.x,Math.min(-1.4,op.z+1.2),ball.t>d.react*.6?2:0,od);else if(op.fool&&ball.t<op.fool)toward(op,op.x,Math.max(-4.6,op.z-.5),ball.t>d.react*.6?1.1:0,od);else if(ball.t>d.react*.8&&op.plan.t<90&&op.act)toward(op,op.act.sx,op.act.sz,d.spd*1.05,od);else toward(op,op.x,op.z,0,od);if(op.plan.ok&&ball.t>=op.plan.t)opHit()}
  else if(serving())toward(op,-court*(server===1?.55:1.25),server===1?-2.6:-3.5,3.4,dt);
  else toward(op,0,-3.5,op.sw<.16?.4:phase==='rally'?d.spd*.8:2.2,od); // 先站稳，再回中
  // 自己
  if(me.jy>0||me.jv>0){me.jy+=me.jv*dt;me.jv-=9.8*dt;if(me.jy<=0){me.jy=0;me.jv=0;me.dip=.09;if(me.kind!=='slice'||me.sw>1)burst(160,.07,.25,'lowpass')}}
  const run=manual&&!auto&&!(tut&&tut.i>0);
  if(phase==='rally'&&ball.by==='op'&&me.plan){spot();let l=me.plan.t-ball.t;
    if(!run){const D=me.plan.d;toward(me,me.plan.x,me.plan.z,ball.t<.12?0:clamp(D/Math.max(.08,l-.12),2.5,8.5),dt);if(me.high&&!me.plan.jh&&ball.t>=me.plan.jt&&ball.t<me.plan.jt+.08&&me.jy===0&&(!tut||!manual))jump()}
    else if(me.pend){if(me.plan.d<1.7)toward(me,me.plan.x,me.plan.z,5.5,dt)} // 出手时自动跨一步
    else{const p=me.plan,m=[1,.65,.4][lv],n=Math.hypot(dir.x,dir.z),k=dir.x*(p.x-me.x)+dir.z*(p.z-me.z);
      if(p.d<m&&(n<.15||k>0))toward(me,p.x,p.z,3.6,dt);else walk(dt)}
    if(me.plan){spot();l=me.plan.t-ball.t;if(auto&&!me.pend&&l<.04)tap(me.high?(Math.random()<.6?'smash':'lift'):Math.random()<.5?'net':'lift');
      if(me.pend){smashSoon();sliceSoon()}
      if(me.pend&&ball.t>=me.pend.t)strike(me.pend.kind,me.pend.q);else if(!me.pend&&!me.plan.late&&l<-.17*tw())rescue()}}
  else if(run&&(phase==='rally'||phase==='free')){walk(dt);if(phase==='free'){if(!tut.done&&Math.hypot(me.x-SPOT[0],me.z-SPOT[1])<.6){cleared();say('跑位就是这样');phase='point';wait=1.1;server=1}}}
  else if(serving())toward(me,court*(server===0?.55:1.25),server===0?2.7:3.8,3.4,dt);
  else toward(me,0,3.9,phase==='rally'?(me.sw>.22?3.6:0):2.6,dt);
  if(phase==='rally'&&ball.t>=ball.tr.T)land();
  if(phase==='point'&&wait<=0)next();if(phase==='serveOp'&&wait<=0&&(op.x*-court>.2||wait<-2))serveOp();if(phase==='serveMe'&&auto&&wait<-.5){tap('lift')}
  if(phase==='over'&&wait<=0){if(auto){score=[0,0];next()}else finish()}
}
let turnK=0,turnA=9; // 反手时转身：后场头顶反手转向左后方，低球只转一点
function view(dt){ // 镜头：来球抬头追，出手后甩回对手
  const inc=phase==='rally'&&ball.by==='op'&&me.plan,l=inc?me.plan.t-ball.t:9;
  const j=me.jy-(me.dip||0);me.dip=(me.dip||0)*Math.exp(-dt*12);const f=1-Math.exp(-dt*22);me.cx=mix(me.cx,me.x,f);me.cz=mix(me.cz,me.z,f);
  const low=inc&&!me.high?clamp(1-l/.4,0,1)*.25:me.sw<.3&&!me.high&&me.kind!=='whiff'?.25*(1-me.sw/.3):0;
  me.y=mix(me.y,j-low,1-Math.exp(-dt*30));const sp=Math.hypot(me.vx||0,me.vz||0);bob+=sp*dt*3;
  cam.position.set(me.cx+(calm?0:Math.sin(bob*.5)*.012*sp/3),1.68+me.y+(calm?0:Math.abs(Math.sin(bob*.5))*.03*Math.min(1,sp/3)),me.cz);
  const o=V(op.x,1.15,op.z),t=ball.p.clone();let drop=0;
  if(inc){const near=clamp(1-l/.6,0,1);drop=me.high?mix(.22,.27,near):.05}
  else if(phase==='rally'){t.y=Math.min(t.y,5);t.lerp(o,ball.kind==='smash'?.85:.55)}else t.copy(o);
  t.sub(cam.position);const h=Math.hypot(t.x,t.z),ty0=clamp(Math.atan2(-t.x,-t.z),-1,1);
  let ty=ty0,tp=clamp(Math.atan2(t.y,Math.max(.25,h))-drop,-.62,.8);
  if(auto)tp=Math.min(tp,.16); // 首页少抬头，球场和对手一直看得到
  const back=!auto&&!calm&&me.side<0&&phase==='rally'&&(inc?clamp((.85*(me.high?1:.6)-l)/.62,0,1):me.sw<.1?1:0);
  turnK=mix(turnK,back?back*back*(3-2*back):0,1-Math.exp(-dt*(inc?9:5)));
  if(turnK>.004){const amt=(me.high?.6:.13)*turnK;if(me.high)tp+=.1*turnK;
    // 球和光圈要留在画面里：转到球快出框就不再转
    const fv=Math.tan(cam.fov*Math.PI/360),b=ball.p.clone().sub(cam.position);let a=amt;
    if(inc)for(;a>0;a-=.06){const q=b.clone().applyAxisAngle(UP,-(ty0+a)).applyAxisAngle(V(1,0,0),-tp);if(q.z<-.05&&Math.abs(q.x/-q.z)<fv*cam.aspect*(cam.aspect<1?.22:.4)&&Math.abs(q.y/-q.z)<fv*.7)break}
    if(inc)turnA=Math.max(0,a)/turnK;else a=Math.min(a,turnA*turnK); // 打完不再继续往后转
    ty+=Math.max(0,a)}
  whip=Math.max(0,whip-dt);const r=1-Math.exp(-dt*(whip>0?mix(24,8,Math.min(1,turnK*1.5)):inc?9:6));let dy=ty-yaw;yaw+=dy*r;pitch+=(tp-pitch)*r;
  shake*=Math.exp(-dt*13);punch*=Math.exp(-dt*7);const s=shake*.022;
  cam.rotation.set(pitch+rnd(-s,s),yaw+rnd(-s,s),clamp(-dy*.12,-.07,.07)*(1-turnK));
  const base=innerWidth<innerHeight?84:72;cam.fov=base-punch*9;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
}
const ring=$('ring');
const touch=matchMedia('(pointer:coarse)').matches,arrow=$('arrow'),jcue=$('jcue'),jb=$('pad').children[1];let src='key',still=9,hold=null;
let lastT=performance.now();
function frame(now){requestAnimationFrame(frame);let real=Math.min(.05,(now-lastT)/1000);watch(now);lastT=now;if(paused)real=0;tick(real);draw()}
let slowN=0,fastN=0;function watch(now){const d=now-lastT;if(d>400||document.hidden)return;d>27?slowN++:fastN++;if(slowN+fastN<150)return;if(slowN>90&&qual>0){setQual(qual-1);if(!qual)showQ()}slowN=fastN=0} // 太卡就自动降一档
const showing=()=>auto&&calm; // 开始界面平时在后台自动对打；系统开了“减少动态效果”时只展示对手
function portrait(dt){ // 镜头对着下一位对手
  op.x=mix(op.x,0,.2);op.z=mix(op.z,-3.4,.2);op.vx=op.vz=0;poseOp(dt);showT+=dt;const tall=innerWidth<innerHeight,D=tall?3.5:2.75,a=.3+(calm?0:Math.sin(showT*.25)*.16);cam.fov=tall?48:40;cam.updateProjectionMatrix();
  const h=Math.tan(cam.fov*Math.PI/360),off=tall?0:Math.atan(.38*h*cam.aspect);cam.position.set(Math.sin(a)*D,1.42,op.z+Math.cos(a)*D);cam.rotation.set(tall?-.2:-.09,a+off,0)}
let showT=0;
function tick(real){
  for(const[v,f]of anim)if(v===venue)f(real);crowdU.t.value+=real;crowdU.c.value*=Math.exp(-real*.9);confetti(real);
  const still0=showing();homeView(auto&&!still0);vm.visible=bird.visible=birdS.visible=halo.visible=tm.visible=meS.visible=!still0;if(still0){mark.visible=goal.visible=false;flash.material.opacity=0;for(const b of bits)b.visible=false;portrait(real);return}
  if(auto){shake=punch=0}
  if(intro){if(real>0)introTick(real);return}
  if(freeze>0){freeze-=real;view(0);arms(real,false,9);fx(real);place();return}
  slow=Math.max(0,slow-real);let dt=real*LV[lv].ts*(slow>0?slowK:1);
  if(src==='touch'){if(hold){if(phase==='rally'&&ball.by==='op'&&me.plan&&(ball.t-me.plan.t)/tw()>.09)fire()}else if(!me.pend)aim*=Math.exp(-real*6)}else if(src!=='mouse')aim=mix(aim,Math.abs(dir.x)>.3?dir.x:0,1-Math.exp(-real*18));else if((still+=real)>.18)aim*=Math.exp(-real*3.5); // 鼠标停下后，瞄准慢慢回到中间
  for(let r=dt;r>0;r-=1/90)step(Math.min(r,1/90));
  me.sw+=real;const inc=phase==='rally'&&ball.by==='op'&&me.plan&&me.sw>.12,l=inc?me.plan.t-ball.t:9;
  view(real);arms(real,inc&&l>-.2,l);poseOp(phase==='rally'?dt*(ball.r||1):dt);fx(real);place();
  if(auto)return;
  const far=inc&&manual&&me.plan.d>[1,.75,.6][lv];
  if(inc&&(l<.8||far)&&l>-.2&&!me.pend){const s=ball.p.clone().project(cam),e=l/tw()-.04,a=Math.abs(e),X=clamp((s.x+1)/2,.08,.92)*innerWidth,Y=clamp((1-s.y)/2,.14,.8)*innerHeight;
    ring.style.opacity=s.z<1?clamp((.8-l)*4,far?.5:0,1):0;ring.style.borderColor=far?'#9aa3b5':a<.065?'#ff5a36':a<.125?'#ffd166':'#fff';ring.style.transform=`translate(${X}px,${Y}px) scale(${1+clamp(e,0,.7)*4.2})`;
    arrow.style.opacity=far?1:0;if(far)arrow.style.transform=`translate(${X-innerWidth/2}px,${Y-innerHeight/2}px) rotate(${Math.atan2(me.plan.x-me.x,me.z-me.plan.z)}rad)`;
    jcue.style.transform=`translate(${X+46}px,${Y-15}px)`}else{ring.style.opacity=0;arrow.style.opacity=0}
  const jn=inc&&manual&&me.high&&!me.plan.jh&&me.jy===0&&!tut?ball.t-me.plan.jt:9,ju=jn>-.1&&jn<.1;jcue.style.opacity=ju&&!me.pend?1:0;jb.classList.toggle('cue',ju);jb.hidden=!manual||!!tut;beam.position.set(SPOT[0],1.2,SPOT[1]);
  const b=$('pad').children,n=inc&&!me.high?'平抽':hold&&hold.sl&&sliceable(hold.b.dataset.k)?'劈吊':'杀球';if(b[0].firstElementChild.textContent!==n)b[0].firstElementChild.textContent=n;const m=inc&&me.high?'吊球':hold&&hold.sl&&pushable(hold.b.dataset.k)?'推球':'放网';if(b[2].firstElementChild.textContent!==m)b[2].firstElementChild.textContent=m;
  tip(tut?'':phase==='serveMe'?touch?'你发球：按住“放网”发短球、“高球”发高球，左右滑选落点，松手发出':'你发球：放网键发短球，其他键发高球':SLICE&&!slice.used&&phase==='rally'&&!drill&&rally<6&&(score[0]+score[1]===2||score[0]+score[1]===3)?touch?'劈吊：按住“杀球”往下滑，再松手':src==='mouse'?'假动作劈吊：按住 Shift 再按左键':'假动作劈吊：Shift + J':PUSH&&!feint.used&&phase==='rally'&&!drill&&rally<6&&(score[0]+score[1]===4||score[0]+score[1]===5)?touch?'网前假放真推：按住“放网”往上滑，再松手':src==='mouse'?'网前假放真推：按住 Shift 再按右键':'网前假放真推：Shift + K':touch&&phase==='rally'&&!drill&&score[0]+score[1]===1&&rally<6?'按住击球键左右滑，松手就往那边打':(drill||score[0]+score[1]<2)&&phase==='rally'&&rally<4?(manual?(me.high&&inc&&!far?'出现“跳”就起跳，光圈变红再杀':'跟着黄色箭头跑，箭头消失就是到位了'):'光圈收到最小、变红时出手'):'')}
function place(){bird.position.copy(ball.p);const d=ball.p.distanceTo(cam.position),s=phase==='serveOp'?1.25:Math.max(phase==='serveMe'?1.1:SV.out<.2?1.1+SV.out*.75:1.25,d*.24);bird.scale.setScalar(s);if(ball.v.lengthSq()>1e-9){q0.setFromUnitVectors(UP,tmp.copy(ball.v).normalize());bird.quaternion.slerp(q0,.5)}
  halo.position.copy(ball.p);halo.scale.setScalar(.05*d+.04);meS.position.set(me.x,.012,me.z);birdS.position.set(ball.p.x,.014,ball.p.z);birdS.material.opacity=clamp(1.1-ball.p.y*.12,.35,1);
  mark.visible=!auto&&(phase==='rally'||phase==='serveMe');zone.visible=!auto&&!drill&&(phase==='serveMe'||phase==='serveOp');if(zone.visible){const k=phase==='serveMe'?-1:1;zone.position.set(k*court*1.295,.015,k*4.34)}goal.visible=!auto&&manual&&phase==='rally'&&ball.by==='op'&&!!me.plan;if(goal.visible)goal.position.set(me.plan.x,.02,me.plan.z);mark.position.x=phase==='serveMe'?serveX():aim*2.42;drawTrail(ball.p)}
function fx(dt){trailPow*=Math.exp(-dt*(ball.kind==='smash'?1.6:.6));flashT=Math.max(0,flashT-dt*9);flash.material.opacity=flashT;flash.scale.setScalar(.25+(1-flashT)*.9);
  for(const b of bits)if(b.life>0){b.life-=dt*1.3;b.v.multiplyScalar(Math.exp(-dt*4));b.v.y-=dt*1.2;b.position.addScaledVector(b.v,dt);b.rotation.x+=dt*9;b.rotation.y+=dt*7;b.material.opacity=b.life;b.visible=b.life>0}}
