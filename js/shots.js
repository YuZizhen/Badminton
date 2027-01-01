/* 击球：时机判定、跑位目标、各种球路，以及劈吊和假放真推 */
// 球在身体右边用正手（side 1），在左边用反手（side -1）；头顶球靠近正中时仍用正手
function spot(){const p=me.plan,d=p.c.x-me.x;if(!me.pend){if(!me.high){if(Math.abs(d)>.12)me.side=d<0?-1:1}else if(manual&&!auto&&!tut)me.side=d<(me.side<0?-.08:-.25)?-1:1}p.x=p.c.x-(me.high?(me.side<0?-.34:.3):.42*me.side);p.z=Math.max(.9,p.c.z+(me.high?.55:.95));p.d=Math.hypot(p.x-me.x,p.z-me.z)}
function jump(){if(paused||me.jy>0||me.jv>0||me.pend||phase!=='rally')return;me.jv=JV;me.jy=.001;burst(500,.05,.15);
  if(ball.by!=='op'||!me.plan||!me.high)return;const tr=ball.tr; // 起跳后，和下落的球在更高处相遇
  for(let i=Math.ceil((ball.t+.08)/DT);i<tr.pts.length;i++){const u=(i*DT-ball.t)/(falls()?DROP:1),h=JV*u-4.9*u*u,a=tr.pts[i];if(h<0)break;if(a[1]<=SY+h&&a[1]>SY+.06&&a[1]<tr.pts[i-1][1]){me.plan.t=i*DT;me.plan.c.set(...a);me.plan.jh=a[1]-SY;break}}}
function rescue(){const tr=ball.tr;for(let i=Math.ceil((ball.t+.26*LV[lv].ts)/DT);i<tr.pts.length;i++){const a=tr.pts[i];if(a[1]<.28)break;if(a[2]>.5&&a[1]<1.7){me.high=false;me.plan={t:i*DT,c:V(...a),late:true,jh:0};spot();return}}me.plan=null}
function planMe(){const tr=ball.tr,n=tr.pts.length;let pick=null,i;me.pend=null;
  if(tr.peak>3)for(i=1;i<n;i++){const a=tr.pts[i];if(a[2]>.5&&a[1]<SY&&a[1]<tr.pts[i-1][1]){pick=i;break}}
  if(!pick||tr.pts[pick][2]>7.6){pick=null;for(i=1;i<n;i++){const a=tr.pts[i];if(a[2]<.5||a[1]<.3)continue;const t=i*DT;pick=i;if(a[1]<2.3&&t>Math.max(.5*LV[lv].ts+.08,.15+(Math.hypot(a[0]-me.x,a[2]+.9-me.z)-.5)/5.5))break}}
  if(!pick){me.plan=null;return}
  const c=V(...tr.pts[pick]);me.high=c.y>1.9;me.side=!(tut&&me.high)&&c.x<me.x-(me.high&&(auto||!manual)?.9:.25)?-1:1;
  me.plan={t:pick*DT,c,jh:0,jt:99};if(me.high)for(i=1;i<pick;i++){const a=tr.pts[i];if(a[1]<SY+.46&&a[1]<tr.pts[i-1][1]&&a[2]>0){me.plan.jt=i*DT-.316*(falls()?DROP:1);break}}spot()}
function shot(kind,p,q,jh=0){const j=1-q,tx=(auto?rnd(-.9,.9):clamp(aim,-1,1))*2.42+rnd(-.55,.55)*j;let v,name=kind;
  const bad=q<.5&&Math.random()<.22;
  if(kind==='slice'){v=sliceShot(p,tx,q)}
  else if(kind==='push'){v=pushShot(p,tx,q)}
  else if(kind==='smash'&&p.y>1.75){v=flat(p,tx,p.z<2.8?-3.6:-4.9+jh*1.5,(p.z<2.8?46:53)+q*q*21+jh*30+rnd(-3,4));if(bad)v.y-=3}
  else if(kind==='smash'){name='drive';v=arc(p,tx,-5.4,.03,.08+j*.2);if(bad)v.y-=2}
  else if(kind==='net'){const rear=p.z>3;v=arc(p,tx,rear?-1.8-j:-.75-j*.9,p.y>2?-.12:.35,.03+j*.4);if(bad)v.multiplyScalar(.86)}
  else v=arc(p,tx,-6.15+j*1.3,p.y>2?.62:.95,.6);
  return{v,name}}
function strike(kind,q){const pl=me.plan,D=pl.d,te=me.pend.e;if(sliceable(kind)&&ball.p.y>1.75&&me.pend.sl){kind='slice';slice.used=true;const a=Math.abs(te);q=a<.05?1:a<.1?.7:.3}else if(pushable(kind)&&me.pend.sl){kind='push';feint.used=true;const a=Math.abs(te);q=a<.05?1:a<.1?.7:.3}me.pend=null;
  if(D>1.35){me.cool=.3;me.sw=0;me.kind='whiff';me.c.copy(pl.c);whoosh();say('没够到');rescue();return}
  q=Math.min(q,D<.5?1:D<.9?.7:.4,pl.late?.7:1);me.x=mix(me.x,pl.x,.75);me.z=mix(me.z,pl.z,.75);
  const jh=me.jy>.05?pl.jh||0:0,p=ball.p.clone();const s=shot(kind,p,q,jh);ball.jh=jh;ball.kind=s.name;ball.q=q;launch(p,s.v,'me');
  const kmh=Math.round(s.v.length()*3.6);me.sw=0;me.kind=s.name;me.c.copy(p);me.pend=null;
  hitSound(hitName(s.name,p),.55+q*.45,false,s.v.length());
  if(s.name==='smash'){freeze=(q>.9?.075:.035)+(me.high&&me.side<0?.03:0);shake=calm?0:.4+q*.6;punch=calm?.2:q;whip=.28;flashT=1;flash.position.copy(p);puff(p,q>.9?14:6);trailPow=1;if(!auto){stat.top=Math.max(stat.top,kmh);try{navigator.vibrate&&navigator.vibrate(q>.9?35:15)}catch(e){}}
    say(jh>.2&&q>.6?(q>.9?'完美跳杀':'跳杀'):q>.9?'完美':q>.6?'漂亮':'蹭到了',kmh+' km/h')}
  else if(s.name==='slice'){freeze=q>.9?.03:.015;shake=calm?0:.12;punch=.15;whip=.2;trailPow=.4;puff(p,3);if(!auto)say(q>.6?'劈吊':'蹭到了',kmh+' km/h')}
  else if(s.name==='push'){trailPow=.45;punch=.1;whip=.16;if(!auto)say(q>.6?'假放真推':'蹭到了')}
  else if(s.name==='net'){trailPow=.18;hush();whip=.1;if(q>.9){slow=.5;slowK=.55;say('贴网')}}
  else{trailPow=.45;whip=.12;if(q>.9)say(s.name==='drive'?'平抽':'好球')}
  if(tut)graded(s.name,q,te)}
function tap(kind,at,sl){if(paused)return; // at：按下那一刻的球时间，轻点时按它算时机
  if(kind==='jump'){jump();return}
  if(phase==='serveMe'){if(wait>0||me.x*court<.15)return;phase='rally';rally=0;ball.kind='lift';ball.q=.6;ball.jh=0;const p=ball.p.clone();me.side=1;me.high=false;const x=serveX()+rnd(-.2,.2);launch(p,kind==='net'?arc(p,x,-2.3,.3,.12):arc(p,x,-6.1,1.0,.6),'me');me.sw=0;me.kind='lift';me.c.copy(p);trailPow=.3;serveSound();return}
  if(phase!=='rally'||ball.by!=='op'||!me.plan||me.pend||me.cool>0)return;
  const e=((at??ball.t)-me.plan.t)/tw()+.04;
  if(e<-.36){if(me.plan.t-ball.t<1.2){me.cool=.3;me.sw=0;me.kind='whiff';me.c.copy(me.plan.c);whoosh();say('早了')}return}
  if(e>.17)return;const a=Math.abs(e);me.pend={kind,sl:!!sl,e,q:a<.065?1:a<.125?.7:.3,t:kind==='smash'&&me.high&&me.side<0?Math.max(ball.t+.06,me.plan.t-.06):Math.max(ball.t+.035,me.plan.t-.09)}}
/* ---------- 劈吊（SLICE 改成 false 就关掉） ----------
   头顶球按住 Shift 再杀球（鼠标左键或 J），手机按住“杀球”往下滑：引拍和杀球一样，击球时拍面侧切，球快但落在网前。 */
const SLICE=true,slice={heat:0,used:false};
const pulled=(dx,dy)=>dy>.5&&dy>Math.abs(dx)*.8; // 只用于触屏：明显往下滑（放网键是往上滑）才算，左右滑时带点上下仍是原来的球
const sliceable=k=>SLICE&&(!tut||tut.i===3)&&k==='smash'&&me.high;
function sliceShot(p,tx,q){const j=1-q,v=arc(p,tx,-2.15-j*.9,-.3,.035+j*.22);if(!tut&&Math.random()<(q>.9?.02:q>.6?.12:.42))v.multiplyScalar(.84);return v}
/* ---------- 假放真推（PUSH 改成 false 就关掉） ----------
   网前低球按住 Shift 再放网（鼠标右键或 K），手机按住“放网”往上滑：动作和放网一样，击球时一弹，把球推到后场。 */
const PUSH=true,feint={heat:0,used:false};
const pushable=k=>PUSH&&(!tut||tut.i===4)&&k==='net'&&!me.high&&!!me.plan&&me.plan.c.z<3.2;
function pushShot(p,tx,q){const j=1-q;return arc(p,tx,-5.9+j*1.6,.34+j*.25,.03+j*.25)}
