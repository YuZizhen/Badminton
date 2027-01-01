/* 对手：难度（LV）、动作和打球的判断 */
const LV=[{n:'新手',ts:.72,spd:3.4,react:.3,smash:.1,err:.09},{n:'球馆高手',ts:.85,spd:5,react:.2,smash:.22,err:.05},{n:'职业',ts:1,spd:6.3,react:.14,smash:.32,err:.03}];

/* ---------- 对手的动作 ----------
   脚步：每只脚踩实后不滑动，离身体太远才迈下一步；上肢：按“离击球还有多久”在关键姿势之间过渡。
   act.type：net 上网弓步，smash 跳杀，over 高球/吊球，def 接杀，mid 平抽，serve 发球 */
const op={x:0,z:-3.4,vx:0,vz:0,sw:9,c:V(0,1.2,-3),g:new THREE.Group(),sh:blob(1),act:null,hy:0,ty:0,le:.2,ro:0,h:.85,hop:9,air:0,
  hand:V(-.1,-.2,.33),dir:V(.3,.6,.6).normalize(),pole:V(-.5,-.8,0),lh:V(.15,-.2,.3),
  ft:[0,1].map(i=>({x:i?.3:-.3,z:-3.4,y:0,yaw:0,pit:0,k:1,d:.18,fx:0,fz:0,tx:0,tz:0,up:.09}))};sc.add(op.g);
op.sh.material.opacity=.55;
const cast=[];function dressOp(v){cast.forEach((c,i)=>{if(c)c.b.g.visible=i===v});if(!cast[v]){const L=LOOK[v],b=(L.real?realMan:human)(op.g,L),r=racket(b.g,L.rk);if(!b.sync)gripHand(r,b.skin,.95);cast[v]={b,r}}op.b=cast[v].b;op.r=cast[v].r}
const ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
function ik(a,b,l1,l2,pole){const d=V().subVectors(b,a);let l=d.length()||.001;const m=l1+l2-.004;if(l>m){b.copy(a).addScaledVector(d,m/l);l=m}d.normalize();const p=pole.clone().addScaledVector(d,-pole.dot(d));if(p.lengthSq()<1e-6)p.set(0,0,1);p.normalize();const u=(l1*l1-l2*l2+l*l)/(2*l);return a.clone().addScaledVector(d,u).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-u*u)))}
function setAct(c,t,r,ok){ // 根据来球位置决定用哪种步法和击球
  const dx=c.x-op.x,dz=c.z-op.z,D=Math.hypot(dx,dz)||1,hard=ball.kind==='smash';let type,sx=op.x,sz=op.z,bh=false,mal=false,ux=dx/D,uz=dz/D;
  if(c.y>1.95){type=r<LV[lv].smash&&c.y>2.2&&ok&&!drill?'smash':'over';mal=dx>.45||(type==='smash'&&c.z<-4.4&&dx>-.5); // 后场头顶区用马来步
    sx=c.x+(mal?.1:.27);sz=c.z-.3}
  else if(c.z>-3.1&&!hard&&dz>.2){type='net';bh=dx>.22;uz=Math.max(uz,.35);const q=Math.hypot(ux,uz);ux/=q;uz/=q;sx=c.x-ux*.98+(bh?-.08:.1);sz=Math.min(-.75,c.z-uz*.98)}
  else{type=c.y<1.35||hard?'def':'mid';bh=dx>.05;const w=bh?-.62:.66;if(Math.abs(dx+w)>.18)sx=c.x+w;sz=Math.min(-.75,c.z-.5)}
  op.act={type,c:c.clone(),t,bh,mal,ux,uz,sx,sz,J:type==='smash'?Math.max(.36,c.y-2.25):type==='over'?Math.max(.05,c.y-2.27):0,tau:-9,lunge:false,land:false}}
// 关键姿势：[时间, 手(右,上,前), 拍头方向, 肘朝向, 躯干转角, 前倾, 侧倾, 另一只手]；时间 0 = 击球
const READY=[0,[-.06,-.17,.34],[-.35,.62,.62],[.45,-.9,-.1],-.1,.3,0,[.1,-.17,.33]];
const KEYS={
 over:[[-.5,[.2,.12,-.02],[-.15,.95,.15],[.75,-.55,-.35],-1.05,-.06,.1,[.08,.42,.3]],[-.2,[.16,.2,-.14],[-.25,.93,-.2],[.95,.12,-.3],-.95,-.16,.14,[.1,.46,.24]],[-.075,[.08,.24,-.15],[.25,-.85,-.45],[.7,.6,.35],-.3,-.06,.1,[.1,.12,.3]],[0,0,[-.05,.96,.24],[.8,.2,.1],.18,.08,.12,[-.02,-.26,.2]],[.09,[-.08,.12,.52],[-.2,-.25,.95],[.7,.3,-.1],.42,.26,.06,[-.04,-.3,.12]],[.24,[-.36,-.28,.36],[-.55,-.75,.3],[.6,.2,.5],.55,.34,0,[.12,-.3,.02]],[.52]],
 net:[[-.34,[.02,-.08,.4],[-.1,.5,.85],[.4,-.9,0],0,.2,0,[.16,-.1,.2]],[-.1,[.04,-.04,.47],[0,.25,.97],[.4,-.9,0],0,.24,0,[.36,-.04,-.32]],[0,0,[0,.1,1],[.3,-.95,0],0,.26,0,[.42,0,-.36]],[.12,[.0,.04,.5],[0,.42,.9],[.3,-.95,0],0,.24,0,[.4,-.04,-.33]],[.42]],
 def:[[-.2,[.0,-.22,.4],[-.3,.1,.95],[.5,-.85,0],0,.4,0,[.2,-.16,.26]],[-.06,[.06,-.26,.33],[.35,-.1,.9],[.6,-.8,-.1],-.12,.42,0,[.22,-.14,.24]],[0,0,[.3,-.15,.95],[.6,-.8,0],0,.42,0,[.24,-.14,.2]],[.14,[-.02,.0,.5],[-.1,.55,.8],[.5,-.85,0],.1,.32,0,[.22,-.16,.2]],[.38]],
 mid:[[-.24,[.22,.02,.02],[.2,.85,-.2],[.8,-.5,-.4],-.6,.16,0,[.12,-.02,.32]],[-.07,[.24,.0,-.04],[.55,.2,-.75],[.8,-.4,0],-.45,.16,0,[.16,-.05,.28]],[0,0,[.55,.35,.75],[.7,-.6,0],.05,.2,0,[.22,-.12,.12]],[.12,[-.16,.06,.46],[-.65,.4,.6],[.6,-.5,0],.42,.22,0,[.24,-.18,.02]],[.4]],
 serve:[[-.6,[.2,-.36,-.06],[.35,-.5,-.65],[.5,-.2,-.8],-.45,.1,0,0],[-.14,[.24,-.38,-.14],[.3,-.65,-.6],[.5,-.2,-.8],-.5,.12,0,0],[0,0,[.2,-.72,.62],[.6,-.4,-.6],-.05,.14,0,[.14,-.2,.3]],[.16,[-.12,.1,.46],[-.4,.75,.5],[.7,-.4,0],.3,.06,0,[.16,-.26,.12]],[.5]]};
KEYS.smash=KEYS.over;
const v3=(a,s)=>V(-a[0]*s,a[1],a[2]); // 他的右手边是 -x
function pose(type,t,bh){const K=KEYS[type],n=K.length,rd={h:v3(READY[1],1),d:v3(READY[2],1),p:v3(READY[3],1),y:READY[4],l:READY[5],r:READY[6],o:v3(READY[7],-1),hit:0};if(t<K[0][0]-.25||t>K[n-1][0])return rd;
  const get=k=>{if(k.length===1)return rd;const s=bh?-1:1,q={h:k[1]?v3(k[1],1):null,d:v3(k[2],s),p:v3(k[3],1),y:k[4]*s,l:k[5],r:k[6],o:k[7]?v3(k[7],-1):null,hit:k[1]?0:1};if(bh){if(q.h)q.h.x+=.3+(k[0]<0?.1:0);q.p.set(-.55,-.25,.6);q.y+=.4*(k[0]<.1?1:.4)}return q};
  let i=0;while(i<n&&K[i][0]<t)i++;const b=get(K[Math.min(i,n-1)]),a=i?get(K[i-1]):rd,ta=i?K[i-1][0]:K[0][0]-.25,u=clamp((t-ta)/(K[Math.min(i,n-1)][0]-ta||1),0,1),e=a.hit?1-(1-u)**1.6:b.hit?u**1.5:u*u*(3-2*u);
  const L=(p,q)=>p&&q?p.clone().lerp(q,e):(p||q);return{h:a.h&&b.h?L(a.h,b.h):null,ha:a.h,hb:b.h,e,d:L(a.d,b.d).normalize(),p:L(a.p,b.p),y:mix(a.y,b.y,e),l:mix(a.l,b.l,e),r:mix(a.r,b.r,e),o:a.o&&b.o?L(a.o,b.o):null,oa:a.o,ob:b.o}}
function swing(f,x,z,d,up=.09){f.k=0;f.d=d;f.fx=f.x;f.fz=f.z;f.tx=x;f.tz=z;f.up=up}
function poseOp(dt){if(dt<=0)dt=1e-5;op.sw+=dt;op.hop+=dt;const b=op.b,A=op.act,sp=Math.hypot(op.vx,op.vz),live=phase==='rally';
  // 这一拍的时间轴
  let tau=9;if(A){if(A.type==='serve')tau=phase==='serveOp'?Math.min(-.02,-wait-.0):op.sw;else if(ball.by==='me'&&op.plan&&op.plan.t===A.t)tau=ball.t-A.t;else tau=op.sw<1?op.sw:9;if(tau>.7)op.act=null}
  if(phase==='serveOp'&&A&&A.type==='serve')A.c.set(op.x-.15,1.05,op.z+.55);else if(phase==='serveOp')op.act={type:'serve',c:V(op.x-.15,1.05,op.z+.55),t:0,J:0,ux:0,uz:1};
  const T=A&&A.type,on=A&&tau>-1.2&&tau<.6;
  // 分腿垫步：对方击球的瞬间落地
  if(live&&ball.by==='op'&&me.plan&&op.sw>.45){const l=me.plan.t-ball.t;if(l<.2&&l>.05&&op.hop>.6)op.hop=0}
  const hopY=op.hop<.22?Math.sin(op.hop/.22*Math.PI)*.075:0;
  // 腾空
  const air=A&&A.J>0?Math.sqrt(2*A.J/9.8):0,up=air?clamp((tau+air)/(2*air),0,1):0,fly=air>0&&up>0&&up<1,jy=fly?A.J*4*up*(1-up):0;
  // 髋部朝向和重心高度
  let hy=0,h=live?.835:.9,wd=live?.29:.19;
  if(on){if(T==='over'||T==='smash'){hy=tau<-.02?-1.0*ss(-.95,-.45,tau)+1.0*ss(-.2,.02,tau):.2*ss(0,.12,tau)-.2*ss(.25,.5,tau);h=mix(.88,.8,A.J>.2?ss(-air-.2,-air-.05,tau)*(1-ss(-air,-air+.08,tau)):0)-(A.J>.2?.12*ss(air-.04,air+.06,tau)*(1-ss(air+.1,air+.3,tau)):0);wd=.24}
    else if(T==='net'){const k=ss(-.36,-.02,tau)*(1-ss(.14,.42,tau));hy=Math.atan2(A.ux,A.uz)*.8*k+(A.bh?.55:-.2)*k;h=mix(.82,mix(.58,.8,ss(.9,1.75,A.c.y)),k)}
    else if(T==='def'){const k=ss(-.3,-.02,tau)*(1-ss(.12,.36,tau));h=mix(.8,A.c.y<.8?.62:.7,k);hy=(A.bh?.35:-.35)*k;wd=.36}
    else if(T==='mid'){hy=(A.bh?.5:-.5)*ss(-.3,-.05,tau)*(1-ss(.05,.3,tau))}
    else if(T==='serve'){hy=-.45*(1-ss(.02,.3,tau));h=.9;wd=.17}}
  const rq=r=>1-Math.exp(-dt*r);op.hy=mix(op.hy,hy,rq(16));op.h=mix(op.h,h,rq(18));
  const F=V(Math.sin(op.hy),0,Math.cos(op.hy)),R=V(-Math.cos(op.hy),0,Math.sin(op.hy));
  const P=V(op.x,op.h+jy+hopY-(b.mt&&on&&(T==='over'||T==='smash')?(b.mt.y-.405)*.9*ss(-.3,-.06,tau)*(1-ss(.12,.4,tau)):0),op.z); // 写实人物肩膀更高，击球时手臂仍能伸直
  // 脚步
  const ft=op.ft,far=Math.max(...ft.map(f=>Math.hypot(f.x-P.x,f.z-P.z)));if(far>2.2)ft.forEach((f,i)=>{f.x=P.x+R.x*(i?-wd:wd);f.z=P.z+R.z*(i?-wd:wd);f.k=1});
  const lun=(T==='net'&&tau>-.3&&tau<.17)||(T==='def'&&Math.abs(A.c.x-op.x)>.95&&tau>-.24&&tau<.14);
  if(fly){const sc2=A.mal,g=up*up*(3-2*up);ft.forEach((f,i)=>{if(!A.off){f.fx=f.x-P.x;f.fz=f.z-P.z}
      const la=sc2?(i?-.3:.34):(i?.12:-.14),ls=i?-.2:.2,tk=sc2?(i?mix(.24,-.12,ss(.3,.62,up)):mix(-.3,.2,ss(.3,.62,up))):mix(i?-.06:-.2,la,ss(.5,.9,up)); // 马来步在空中交换两腿
      const lx=F.x*tk+R.x*ls,lz=F.z*tk+R.z*ls,e=ss(0,.22,up);f.x=P.x+mix(f.fx,lx,e);f.z=P.z+mix(f.fz,lz,e);f.k=1;f.y=jy*.94+(sc2?(i?.1:.22):.2)*Math.sin(Math.PI*up)**.8*(A.J>.2?1:.15);f.pit=.75*Math.sin(Math.PI*Math.min(1,up*1.08))+.1;f.yaw=op.hy+(i?.2:-.25)});A.off=true}
  else{const spd=clamp(.2-.012*sp,.125,.2);
    if(lun&&!A.lunge){A.lunge=true;const s=T==='def'?Math.sign(A.c.x-op.x):0,bx=T==='net'?A.sx:A.sx||op.x,bz=T==='net'?A.sz:op.z,i=T==='net'?0:s<0?0:1;A.li=i;const f=ft[i],lx=T==='net'?A.ux:s*.95,lz=T==='net'?A.uz:.25;swing(f,bx+lx*.66+(T==='net'?.08*-A.uz:0),bz+lz*.66,Math.max(.11,-tau-.015),.13);f.lun=true;f.ty=Math.atan2(lx,lz)}
    ft.forEach((f,i)=>{const s=i?-1:1,o=ft[1-i],ld=.1,hx=P.x+R.x*s*wd+F.x*(i?-.03:.05)+op.vx*ld,hz=P.z+R.z*s*wd+F.z*(i?-.03:.05)+op.vz*ld;f.y=0;
      if(f.k<1){if(!f.lun){f.tx=hx+op.vx*f.d*(1-f.k)*.6;f.tz=hz+op.vz*f.d*(1-f.k)*.6}f.k=Math.min(1,f.k+dt/f.d);const e=f.k*f.k*(3-2*f.k);f.x=mix(f.fx,f.tx,e);f.z=mix(f.fz,f.tz,e);f.y=Math.sin(Math.PI*f.k)*f.up;const w=f.lun?f.ty:op.hy+(i?.22:-.22);f.yaw=mix(f.yaw,w,rq(22));f.pit=mix(f.pit,f.lun?-.42*ss(.3,.8,f.k):.25*Math.sin(Math.PI*f.k),rq(26))}
      else{if(f.lun&&!lun)f.lun=false;const e=Math.hypot(f.x-hx,f.z-hz),hold=lun&&(f.lun||A.li!==i&&e<1.25);
        if(!hold&&e>(sp>.6?.2:.13)&&(o.k>=1||o.k>.72)&&!(e<Math.hypot(o.x-P.x+R.x*s*wd,o.z-P.z+R.z*s*wd)-.12&&o.k>=1&&!o.lun))swing(f,hx,hz,spd,.05+.012*sp);
        f.pit=mix(f.pit,lun&&A.li!==i?.75:live&&sp<.4?.1:0,rq(f.lun?30:18));if(lun&&A.li!==i)f.yaw=mix(f.yaw,op.hy+(i?1:-1),rq(10))}f.y+=hopY})}
  // 躯干
  const ps=on?pose(T,tau,A.bh):pose('net',9);if(!live&&!on){ps.l=.06;ps.h=V(-.02,-.42,.2);ps.d=V(.25,.25,.9).normalize();ps.o=V(.06,-.5,.08)}
  if(on&&A.mal&&(T==='smash'||T==='over')){ps.r+=.16*(1-ss(.1,.35,tau));ps.l-=.1*ss(-.3,-.1,tau)*(1-ss(-.06,0,tau))} // 头顶区：身体后仰成弓形
  const hot=on&&Math.abs(tau)<.1,rt=hot?60:on?26:12;op.ty=mix(op.ty,ps.y+(on&&T==='net'?Math.atan2(A.ux,A.uz)*.5:0),rq(rt));op.le=mix(op.le,ps.l,rq(rt));op.ro=mix(op.ro,ps.r,rq(rt));
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(op.le,op.ty,op.ro,'YXZ')),at3=(x,y,z)=>V(x,y,z).applyQuaternion(q).add(P);
  b.torso.position.copy(P);b.torso.quaternion.copy(q);b.hip.position.copy(P);b.hip.rotation.set(op.le*.35,op.hy+(op.ty-op.hy)*.25,0,'YXZ');
  const nk=at3(0,.5,-.004),hd=at3(0,.672,.03);span(b.neck,nk,V().copy(hd).add(V(0,-.05,-.008)));b.head.position.copy(hd);
  {const t=showing()?V(1,.46,3):ball.p,dx=t.x-hd.x,dz=Math.max(.35,t.z-hd.z),yw=clamp(Math.atan2(dx,dz),op.ty-1.15,op.ty+1.15),pt=clamp(Math.atan2(t.y-hd.y,Math.hypot(dx,dz)),-.55,.8),k=rq(14);b.head.rotation.order='YXZ';b.head.rotation.y=mix(b.head.rotation.y,yw,k);b.head.rotation.x=mix(b.head.rotation.x,-pt*.85,k)}
  // 腿
  b.legs.forEach((g,i)=>{const f=ft[i],s=i?1:-1,a=V(s*.085,-.05,0).applyAxisAngle(UP,op.hy).add(P),n=V(f.x,(b.mt?b.mt.ank:.078)+f.y+Math.max(0,Math.sin(f.pit))*.13+Math.max(0,-Math.sin(f.pit))*.03,f.z);const kd=V(Math.sin(f.yaw)+s*.12,.1,Math.cos(f.yaw));const m=ik(a,n,.43,.43,kd);
    span(g.a,a,m);span(g.b,m,n);g.k.position.copy(m);g.f.position.copy(n);g.f.rotation.set(f.pit,f.yaw,0,'YXZ');g.f.translateY(-.03);g.f.translateZ(.045)});
  // 手臂：击球瞬间，拍面中心正好在球上
  const mt=b.mt||{x:.172,y:.405,z:0},SR=at3(-mt.x,mt.y+(ps.h&&ps.h.y>.1||T==='smash'&&hot?.025:0),mt.z),SL=at3(mt.x,mt.y,mt.z),ry=new THREE.Quaternion().setFromAxisAngle(UP,mix(op.hy,op.ty,.7));
  let hw=null;if(on){const c=A.c,dw=ps.d.clone().applyQuaternion(ry),sd=V().subVectors(c,SR),l=sd.length();sd.normalize();const pre=dw.clone().lerp(sd,l>.92?.95:l>.75?.6:.25).normalize();let hh=c.clone().addScaledVector(pre,-HEAD);const e=V().subVectors(hh,SR);if(e.length()>.556){hh=SR.clone().addScaledVector(e.normalize(),.556);pre.subVectors(c,hh).normalize()}hw={h:hh,d:pre}}
  const loc=v=>v.clone().applyQuaternion(ry).add(SR);let hT,dT=ps.d.clone().applyQuaternion(ry);
  if(ps.h)hT=loc(ps.h);else{const a=ps.ha?loc(ps.ha):hw.h,c=ps.hb?loc(ps.hb):hw.h;hT=a.clone().lerp(c,ps.e);const m=V().subVectors(hT,SR);if(m.length()>.55)hT.copy(SR).addScaledVector(m.normalize(),.55)}
  if(hw&&Math.abs(tau)<.05)dT.lerp(hw.d,1-Math.abs(tau)/.05).normalize();
  // 手的位置跟着身体走，再向目标靠拢
  const iq=ry.clone().invert(),hl=hT.clone().sub(SR).applyQuaternion(iq),dl=dT.clone().applyQuaternion(iq),ar=on&&tau>-.1&&tau<.14?90:on?30:14,ka=on&&Math.abs(tau)<.018?1:rq(ar);op.hand.lerp(hl,ka);op.dir.lerp(dl,ka).normalize();op.pole.lerp(ps.p,rq(24));
  const H=loc(op.hand),dd=op.dir.clone().applyQuaternion(ry),E=ik(SR,H,.29,.27,op.pole.clone().applyQuaternion(ry)),ar0=b.arms[0];span(ar0.a,SR,E);span(ar0.b,E,H);ar0.s.position.copy(SR);ar0.e.position.copy(E);span(b.wrist,H.clone().lerp(E,.18),H.clone().lerp(E,.42));
  {const fc=on&&T==='net'?V(0,1,-.3):V(0,.05,1).applyQuaternion(ry);poseRacket(op.r,H,H.clone().addScaledVector(dd,HEAD),fc)}
  let lt=ps.o?ps.o.clone().applyQuaternion(ry).add(SL):null;if(T==='serve'&&tau<0)lt=ball.p.clone().add(V(.05,-.03,-.03));else if(!lt)lt=SL.clone().add(V(.1,-.2,.3));else if(on&&(T==='smash'||T==='over')&&tau<-.12&&tau>-.7)lt.lerp(SL.clone().addScaledVector(V().subVectors(ball.p,SL).normalize(),.5),.6); // 左手指球
  op.lh.lerp(lt.sub(SL).applyQuaternion(iq),rq(on?22:12));const LH=op.lh.clone().applyQuaternion(ry).add(SL),LE=ik(SL,LH,.29,.26,V(.7,-.7,-.25).applyQuaternion(ry)),ar1=b.arms[1];span(ar1.a,SL,LE);span(ar1.b,LE,LH);ar1.s.position.copy(SL);ar1.e.position.copy(LE);
  tmp.subVectors(LH,LE).normalize();b.lh.position.copy(LH).addScaledVector(tmp,.035);b.lh.quaternion.setFromUnitVectors(UP,tmp);qa.setFromAxisAngle(YA,.4);b.lh.quaternion.multiply(qa);
  if(b.sync){b.raw={hold:T==='serve'&&tau<0&&phase==='serveOp'&&!showing()?ball.p:null,SR,H,dd,SL,LH,P,q,pr:op.pole.clone().applyQuaternion(ry),pl:V(.7,-.7,-.25).applyQuaternion(ry)};b.sync()}
  op.head=H.clone().addScaledVector(dd,HEAD);op.sh.position.set(P.x,.013,P.z);op.sh.scale.setScalar(1-Math.min(.35,jy*.5));op.info={type:T,tau,on,jy,mal:A&&A.mal,bh:A&&A.bh}}

/* ---------- 对手怎么判断和回球 ---------- */
function planOp(){const tr=ball.tr,d=LV[lv],n=tr.pts.length;let ok=null,last=null;const q=ball.q||0,r=ball.kind==='slice'?sliceRead(d):ball.kind==='push'?pushRead(d):d.react*(ball.kind==='smash'?1+.3*q+(ball.jh||0)*.7:1);if(ball.kind!=='push')feint.heat=Math.max(0,feint.heat-(ball.kind==='net'?.5:.2));if(ball.kind!=='slice'){if(ball.kind!=='push')op.fool=0;slice.heat=Math.max(0,slice.heat-(ball.kind==='smash'?.5:.2))}
  const out=Math.abs(tr.x)>W+.12||tr.z<-L-.12;
  if(tr.hit||(out&&Math.random()<.8)){op.plan={t:99,c:V(tr.x,1.2,Math.min(-1,tr.z)),ok:false};op.act=null;return}
  for(let i=1;i<n;i++){const a=tr.pts[i];if(a[2]>-.4||a[1]<.22||a[2]<-7.4)continue;last=i;const t=i*DT;if(a[1]>2.65||(tr.peak>3.3&&a[1]>2.55))continue;
    if(t>r+Math.max(0,Math.hypot(a[0]-op.x,(a[2]-.3)-op.z)-1.0)/d.spd){ok=i;break}}
  if(ok&&Math.random()<d.err*(ball.kind==='smash'?1+2*q:1)&&!drill)ok=null;
  let i=ok||last||n-1;const k=Math.random();
  if(ok&&!drill&&k<d.smash&&tr.pts[i][1]>2.2)for(let j=Math.ceil((r+.3)/DT);j<i;j++){const a=tr.pts[j];if(a[2]<-.4&&a[1]<=2.84&&a[1]<tr.pts[j-1][1]&&j*DT>r+Math.max(0,Math.hypot(a[0]-op.x,a[2]-.3-op.z)-.6)/d.spd){i=j;break}} // 杀球时跳起来，在更高处击球
  op.plan={t:i*DT,c:V(...tr.pts[i]),ok:!!ok,k};setAct(op.plan.c,op.plan.t,k,!!ok)}

// 对手先按杀球防守，慢半拍才往前冲；连着用会越来越容易被看穿，中间打别的球会让他忘掉一些
// 越难的对手：越早看穿、停顿越短、接到后越会反击
const FOOL=[{see:.12,more:.27,late:.24},{see:.18,more:.34,late:.37},{see:.2,more:.38,late:.42}],HIT=[{push:.1,net:.36},{push:.35,net:.5},{push:.65,net:.62}];
function sliceRead(d){const f=FOOL[lv],see=Math.random()<f.see+f.more*slice.heat;slice.heat=Math.min(3,slice.heat+1);op.fool=see?0:d.react+f.late;return see?d.react*.8:op.fool}
// 看穿了就上网扑球或回放网；被骗到才勉强回球
function sliceReply(p,tx,r){const h=HIT[lv],u=r/.999;if(!op.fool&&p.y>.95&&u<h.push)return{k:'drive',v:arc(p,tx,5.2,.03,.1)};if(p.z>-3.2&&u<(op.fool?.36:h.push+(1-h.push)*h.net))return{k:'net',v:arc(p,tx,1.2,.4,.12)};return null}
// 对手先当成放网往前冲，慢半拍才回头追；用得越多越容易被看穿，真放几次网又会让他上当
const LURE=[.12,.36,.57];
function pushRead(d){const f=FOOL[lv],see=Math.random()<f.see+f.more*feint.heat;feint.heat=Math.min(3,feint.heat+1);op.fool=see?0:d.react+LURE[lv];return see?d.react*.8:op.fool+.1}
function opHit(){const d=LV[lv],p=ball.p.clone(),r=op.plan.k;op.sw=0;op.c.copy(p);let v,k;
  const away=(me.x>0?-1:1)*(Math.random()<.68?1:-1),tx=away*rnd(.5,2.3),wide=Math.random()<d.err*.8&&!drill;
  const sr=ball.kind==='slice'&&!drill?sliceReply(p,tx,r):null;
  if(sr){k=sr.k;v=sr.v}
  else if(drill){k='lift';v=arc(p,rnd(-1.7,1.7),rnd(3.6,5.2),p.y>2?.75:1.02,.6)}
  else if(p.y>2.2&&r<d.smash){k='smash';v=flat(p,tx,4.6,46+lv*8)}
  else if(p.y>2.2&&r<d.smash+.27){k='net';v=arc(p,tx,1.9,-.05,.12)}
  else if(p.y<=2.2&&p.z>-3.2&&r<.36){k='net';v=arc(p,tx,1.2,.4,.12)}
  else if(p.y>1&&r>.9){k='drive';v=arc(p,tx,5.2,.05,.15)}
  else{k='lift';v=arc(p,wide?Math.sign(tx)*2.95:tx*.9,ball.kind==='smash'&&ball.q>.6?rnd(3.4,5):rnd(4.8,6.2),p.y>2?.7:1,.5)}
  ball.kind=k;trailPow=k==='smash'?.9:k==='net'?.15:.35;hitSound(hitName(k,p),.8,true,v.length());launch(p,v,'op')}
