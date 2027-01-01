/* 界面和输入：菜单、设置、暂停，键盘、鼠标和触屏 */
/* ---------- 界面与输入 ---------- */
function start(d,l){if(!l)unlearn();sound();stick.hidden=!manual;drill=d;auto=false;level(1);paused=false;score=[0,0];stat={top:0,rally:0};server=1;court=1;aim=0;$('menu').hidden=true;$('hud').hidden=false;next();wait=1.3;hud();if(!d&&!l)enter();grab();document.activeElement&&document.activeElement.blur()}
function record(){best.top=Math.max(best.top,stat.top);best.rally=Math.max(best.rally,stat.rally);try{localStorage.setItem('luoyu',JSON.stringify(best))}catch(e){}showBest()}
function showBest(){$('best').textContent=best.top?`你的纪录：最快杀球 ${best.top} km/h，最长 ${best.rally} 拍`:''}
function menu(t,p){leave();if(!tut)record();unlearn();$('mt').textContent=t;$('mp').textContent=p;$('menu').hidden=false;$('hud').hidden=true;auto=true;drill=false;level(HOME_VOL);grab();ring.style.opacity=arrow.style.opacity=jcue.style.opacity=0;letGo()}
function finish(){const w=score[0]>score[1];if(w)party();crowdU.c.value=1;menu(w?'赢了':'再来',`${score[0]} : ${score[1]}，最快杀球 ${stat.top} km/h，最长一回合 ${stat.rally} 拍。`);score=[0,0];next();wait=3.5;level(HOME_VOL,2.8)}
// 打球时隐藏并锁住鼠标，暂停和回到菜单时放开；浏览器不允许锁定时，只隐藏指针
let esc=0;const locked=()=>document.pointerLockElement===cv;
function grab(){const on=!auto&&!paused;document.body.classList.toggle('play',on);try{if(!on){if(locked())document.exitPointerLock()}else if(!locked()&&document.body.classList.contains('mouse')){const q=cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{})}}catch(e){}}
document.addEventListener('pointerlockchange',()=>{if(locked()&&(auto||paused)){document.exitPointerLock();return}if(!locked()&&!auto&&!paused){esc=performance.now();$('pause').click()}});
for(const n of['pointerdown','pointermove'])addEventListener(n,e=>document.body.classList.toggle('mouse',e.pointerType==='mouse'),true);
let resume=null;
function pause(v){if(auto)return;if(v)$('quit').before($('opts'));drop();paused=v;if(intro)intro.s=0;grab();$('pz').hidden=!v;}
$('play').onclick=()=>seen?start(false):learn();$('learn').onclick=learn;$('skip').onclick=()=>{if(tut)start(false)};$('drill').onclick=()=>start(true);
$('pause').onclick=()=>pause(!paused);$('go').onclick=()=>pause(false);
const quit=$('quit');quit.onclick=()=>{paused=false;$('pz').hidden=true;menu('落羽','第一视角羽毛球。自己跑位、起跳，等光圈收紧变红的那一刻出手。');score=[0,0];next()};
function mute(v){muted=v;if(ac){master.gain.value=v?0:.8;playback()}for(const x of $('snd').children)x.setAttribute('aria-pressed',(x.dataset.m==='1')===v)}
for(const b of $('snd').children)b.onclick=()=>mute(b.dataset.m==='1');
function settings(v){if(v)$('ok').before($('opts'));$('set').hidden=!v;$('menu').inert=v;$(v?'ok':'gear').focus()} // 首页和暂停界面共用同一组选项（opts），打开哪边就放到哪边
$('gear').onclick=()=>settings(true);$('ok').onclick=()=>settings(false);$('set').onclick=e=>{if(e.target===$('set'))settings(false)};
$('lv').onclick=e=>{const b=e.target.closest('button');if(!b)return;lv=+b.dataset.l;setVenue(lv);showVs();drawBig(0,0,-1);for(const x of $('lv').children)x.setAttribute('aria-pressed',x===b)};
for(const b of $('rn').children)b.onclick=()=>{manual=b.dataset.r==='1';for(const x of $('rn').children)x.setAttribute('aria-pressed',x===b)};
for(const b of $('pad').children){b.addEventListener('pointerdown',e=>{e.preventDefault();if(e.pointerType==='mouse'||b.dataset.k==='jump'){tap(b.dataset.k);return}if(auto||paused)return;drop();src='touch';aim=0;hold={b,id:e.pointerId,x:e.clientX,y:e.clientY,dy:0,at:ball.t,plan:me.plan,dx:0};b.classList.add('held')});b.addEventListener('click',e=>{if(e.detail===0)tap(b.dataset.k)})}
// 触屏：按住击球键左右滑选方向，松手出手；一直按着不放，最后一刻自动打出去
const face=()=>{const c=hold.b.classList;c.toggle('l',aim<-.12);c.toggle('r',aim>.12);hold.b.firstElementChild.style.transform=`translateX(${aim*4}px)`};
function drop(){if(!hold)return;hold.b.classList.remove('held','l','r');hold.b.firstElementChild.style.transform='';hold=null}
function fire(){const h=hold;drop();tap(h.b.dataset.k,Math.abs(h.dx)<12&&Math.abs(h.dy)<14&&(ball.t-h.at)/tw()<.18&&h.plan&&h.plan===me.plan?h.at:undefined,h.sl)}
addEventListener('pointermove',e=>{if(!hold||e.pointerId!==hold.id)return;hold.dx=e.clientX-hold.x;hold.dy=e.clientY-hold.y;hold.sl=pulled(hold.dx/60,(hold.b.dataset.k==='net'?-1:1)*hold.dy/60);const a=Math.max(0,Math.abs(hold.dx)-8)/52;aim=Math.sign(hold.dx)*Math.min(1,a);face()});
addEventListener('pointerup',e=>{if(hold&&e.pointerId===hold.id)fire()});
addEventListener('pointercancel',e=>{if(hold&&e.pointerId===hold.id)hold.sl?fire():drop()}); // 滑到屏幕底部被系统打断，也照样打出去
const KEY={KeyJ:'smash',Space:'jump',KeyK:'net',KeyL:'lift'},dn={};
addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('set').hidden){settings(false);return}if(auto)return;if(tut&&!paused&&e.code==='Enter'){e.preventDefault();start(false);return}if(e.code==='Escape'){if(performance.now()-esc>300)$('pause').click();return}if(paused&&e.code==='KeyQ'){quit.click();return}
  if(KEY[e.code]&&!(e.code==='Space'&&e.target.tagName==='BUTTON')){e.preventDefault();if(!e.repeat){if(e.code!=='Space'&&!(src==='mouse'&&still<.5))src='key';tap(KEY[e.code],undefined,e.shiftKey)}}dn[e.code]=1;ka()});
addEventListener('keyup',e=>{delete dn[e.code];ka()});
const ka=()=>{dir.x=(dn.KeyD||dn.ArrowRight?1:0)-(dn.KeyA||dn.ArrowLeft?1:0);dir.z=(dn.KeyS||dn.ArrowDown?1:0)-(dn.KeyW||dn.ArrowUp?1:0)};
const cv=$('gl'),stick=$('stick');let tid=null,tx0=0,ty0=0;
const knob=stick.firstElementChild,center=()=>{tid=null;dir.x=dir.z=0;stick.classList.remove('held');stick.style.left=stick.style.top=knob.style.transform=''},letGo=()=>{drop();center()}; // 松手后摇杆回到左下角
const push=e=>{let x=(e.clientX-tx0)/50,y=(e.clientY-ty0)/50;const n=Math.hypot(x,y);if(n>1){x/=n;y/=n}dir.x=x;dir.z=y;knob.style.transform=`translate(${x*42}px,${y*42}px)`};
cv.addEventListener('pointerdown',e=>{if(auto)return;if(e.pointerType==='mouse'){if(!locked())grab();if(src!=='mouse'){src='mouse';aim=0}tap(e.button===2?'net':e.button===1?'lift':'smash',undefined,e.shiftKey)}
  else if(manual&&tid===null&&e.clientX<innerWidth*.6){src='touch';tid=e.pointerId;stick.classList.add('held');const b=stick.getBoundingClientRect();tx0=b.left+b.width/2;ty0=b.top+b.height/2;
    if(Math.hypot(e.clientX-tx0,e.clientY-ty0)>75){tx0=e.clientX;ty0=e.clientY;stick.style.left=tx0+'px';stick.style.top=ty0+'px'}push(e)}});
addEventListener('pointermove',e=>{if(auto)return;if(e.pointerType==='mouse'){const m=e.movementX;if(Math.abs(m)>1&&!paused){if(src!=='mouse'){src='mouse';aim=0}aim=clamp(aim+m/130,-1,1);still=0}} // 看鼠标往哪边移，不看指针在哪
  else if(e.pointerId===tid)push(e)});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerId===tid)center()});
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused&&!auto)$('pause').click()});
addEventListener('blur',()=>{for(const k in dn)delete dn[k];ka();letGo()});
const showVs=()=>{$('vs').textContent=`对手 ${LOOK[lv].name}，${EVENT[lv]}`},showQ=()=>{for(const x of $('gq').children)x.setAttribute('aria-pressed',(x.dataset.q==='1')===(qual>0))};
for(const b of $('gq').children)b.onclick=()=>{setQual(b.dataset.q==='1'?(COARSE?1:2):0);showQ()};
addEventListener('resize',resize);addEventListener('orientationchange',()=>{letGo();setTimeout(resize,300)});setVenue(0);setQual(COARSE?1:2);showVs();showQ();showBest();drawBig(0,0,-1);next();requestAnimationFrame(frame);
window.luoyu={get tut(){return tut},dir,slice,set man(v){manual=v},tap,start,tick,me,op,ball,get s(){return{court,server,phase,score,rally,stat,auto,wait}},set aim(v){aim=v;src='mouse'},set lv(v){lv=v;setVenue(v)},pause:v=>paused=v,draw,ren,cam,sc,LV,setQual,party,V,skip:()=>opening(true)};
