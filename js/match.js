/* 比赛：状态、计分、发球规则和每一分的流程 */
/* ---------- 比赛状态 ---------- */
let lv=0,phase='serveOp',auto=true,drill=false,paused=false,score=[0,0],server=1,wait=1,rally=0,aim=0,freeze=0,slow=0,slowK=1,shake=0,punch=0,whip=0,yaw=0,pitch=0,bob=0;
let stat={top:0,rally:0,win:0};let best={top:0,rally:0};try{best={...best,...JSON.parse(localStorage.getItem('luoyu')||'{}')}}catch(e){}
const me={x:0,z:3.8,y:0,jy:0,jv:0,cx:0,cz:3.8,plan:null,pend:null,cool:0,sw:9,kind:'',c:V(),side:1,high:false};
const ball={tr:null,t:0,by:'',p:V(0,1,-3),v:V(0,-1,0)};
const at=(tr,t)=>{const f=clamp(t/DT,0,tr.pts.length-1.001),i=f|0,k=f-i,a=tr.pts[i],b=tr.pts[Math.min(i+1,tr.pts.length-1)];return V(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k))};
function say(t,s){const c=$('call');if(auto)return;c.textContent=t;if(s){const e=document.createElement('small');e.textContent=s;c.append(e)}c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}

/* 球的播放快慢：只改时间流逝，不改球路。
   我的杀球出拍时最快，再慢慢收；高球过了最高点后落得快一点，临近击球时收到固定的 DROP，光圈和起跳都按它对时。
   对手在 rally 里用同一个倍率走时间，所以接球难度不变。 */
const DROP=1.12;
const falls=()=>ball.tr&&ball.tr.peak>3&&ball.kind!=='smash';
const tw=()=>LV[lv].ts*(me.high&&falls()?DROP:1); // 击球时机的宽松度，按真实时间保持不变
function pace(dt){let k=1;
  if(ball.by==='me'&&ball.kind==='slice')return ball.r=1+.5*Math.exp(-ball.t/.12);
  if(ball.by==='me'&&ball.kind==='smash')return ball.r=1.35+(.55+.3*(ball.q||0))*Math.exp(-ball.t/.13);
  if(falls()&&ball.v.y<0)k=ball.by==='op'&&me.plan?mix(DROP,1.28,clamp((me.plan.t-ball.t-.42)/.3,0,1)):1.28;
  return ball.r=mix(ball.r||1,k,1-Math.exp(-dt*9))}
function launch(p,v,by){ball.tr=fly(p,v,true);ball.t=0;ball.r=1;ball.by=by;ball.p.copy(p);trail.length=0;rally++;
  if(by==='me')planOp();else planMe()}
// 单打发球规则：发球方得分为双数站右区、单数站左区，发到对角；court=1 时你在右区（对手也在他的右区），-1 时都在左区
const SHORT=1.98;let court=1;
const setCourt=()=>{court=drill?-court:score[server]%2?-1:1},serving=()=>phase==='serveMe'||phase==='serveOp'||(phase==='point'&&wait<.9);
const serveX=()=>-court*(1.3-clamp(aim,-1,1)*court*.95); // 按左右方向在对角发球区里选落点
const inServe=t=>t.x*(t.z>0?court:-court)>=-.03&&Math.abs(t.z)>=SHORT-.03; // 只看发球区，边线和底线另判
const SY=2.45,JV=3.1; // 站立击球高度、起跳初速
let manual=true;const dir={x:0,z:0};
function land(){if(tut){phase='point';wait=.7;server=1;landSound();if(ball.by==='op')say('没打到','再来一次');return}
  const t=ball.tr,mineHit=ball.by==='me',sv=rally===1&&!drill,inn=!t.hit&&(!sv||inServe(t))&&Math.abs(t.x)<=W+.03&&Math.abs(t.z)<=L+.03&&(mineHit?t.z<0:t.z>0);
  const w=(inn?mineHit:!mineHit)?0:1;landSound();if(!auto){stat.rally=Math.max(stat.rally,rally)}
  phase='point';wait=drill?.9:1.5;server=drill?1:w;if(!drill)score[w]++;setCourt();
  if(w===0){cheer(ball.kind==='smash'?.6:.35);if(mineHit&&inn&&ball.kind==='smash'){slow=.45;slowK=.35}say(inn?(ball.kind==='smash'?'杀球得分！':ball.kind==='slice'?'劈吊得分！':ball.kind==='push'?'推球得分！':ball.kind==='net'?'放网得分！':'得分'):sv?'对手发球失误':t.hit?'对手打下网了':'对手打出界了',me.kind==='whiff'&&me.sw<1.2?'你没碰到球':'')}
  else{cheer(.16);say(sv&&mineHit?'你发球失误':!mineHit?'没接到':t.hit?'你打下网了':'你打出界了')}
  hud();const[a,b]=score,m=Math.max(a,b);if(!drill&&m>=11&&(Math.abs(a-b)>=2||m>=15))phase='over'}
function next(){if(tut&&!onward())return;rally=0;op.plan=null;me.plan=null;ball.by='';if(server===0){phase='serveMe';wait=.35}else{phase='serveOp';wait=tut?2:1.1}}
function serveOp(){phase='rally';rally=0;const p=V(op.x-.15,1.05,op.z+.55);ball.p.copy(p);op.c.copy(p);op.sw=0;op.act=Object.assign(op.act||{},{type:'serve',c:p.clone(),t:0,J:0,ux:0,uz:1});ball.kind='lift';trailPow=.3;const bad=!drill&&Math.random()<LV[lv].err*.6,x=court*(bad?rnd(2.9,3.2):rnd(.4,2.2));
  if(tut){launch(p,tut.i===4?arc(p,rnd(-.4,.6),2.2,.5,.3):arc(p,rnd(-.5,.7),4.7,1.02,.6),'op');serveSound(true);return}
  launch(p,drill||Math.random()<.65?arc(p,x,rnd(4.2,5.9),1.02,.6):arc(p,x,2.4,.3,.14),'op');serveSound(true)}
function hud(){$('s0').textContent=drill?stat.top||'0':score[0];$('s1').textContent=score[1];$('n0').textContent=drill?'最快 km/h':'你';for(const e of[$('s1'),$('n1'),$('score').children[2]])e.hidden=drill;$('n1').textContent=LOOK[venue].name;drawBig(drill?0:score[0],score[1],server);$('n0').className=server===0?'on':'';$('n1').className=server===1?'on':''}
let tipOld='';function tip(t){if(t!==tipOld){tipOld=t;$('tip').textContent=t;$('tip').hidden=!t}}
