/* 新手教学 */
/* ---------- 新手教学：移动、红圈、方向、假动作（劈吊、假放真推） ---------- */
let tut=null,seen=false;try{seen=!!localStorage.getItem('luoyu-tut')}catch(e){}
const beam=add(new THREE.CylinderGeometry(.42,.42,2.4,28,1,true),B(0xffc53d,{transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}));beam.visible=false;
const SPOT=[-1,2.5];
const LESSON=()=>touch?['推左下角的摇杆，跑进黄色光柱','光圈收小、变红的那一刻，点一下“高球”','按住“高球”往左或往右滑，变红时松手','按住“杀球”往下滑，变红时松手：假装杀球，球落网前','网前球：按住“放网”往上滑，变红时松手，假装放网，推到后场']
  :['按 W A S D，跑进黄色光柱','光圈收小、变红的那一刻，按 L 或鼠标中键','出手时鼠标往左或往右移（或按住 A / D），球就往那边飞','变红时按住 Shift 再按鼠标左键或 J：假装杀球，球落网前','网前球：变红时按住 Shift 再按鼠标右键或 K，假装放网，推到后场'],STEP=['移动','红圈','方向','假动作：劈吊','假动作：假放真推'];
function lesson(){const on=!!tut,i=on?tut.i:-1;$('tut').hidden=!on;$('score').hidden=on;beam.visible=i===0;
  stick.classList.toggle('hint',i===0);for(const b of $('pad').children)b.classList.toggle('hint',i>0&&[i===3?'smash':i===4?'net':'lift'].includes(b.dataset.k));if(!on)return;
  const a=LESSON(),f=manual?0:1;$('tut').children[0].textContent=`新手教学 ${Math.min(i,3)-f+1} / ${4-f}　${STEP[i]}`;$('tut').children[1].textContent=a[i];$('skip').textContent=touch?'跳过':'跳过 Enter'}
function learn(){tut={i:manual?0:1,done:false,tries:0,lv};lv=0;start(true,true);if(tut.i===0){phase='free';me.x=.3;me.z=6.4;ball.tr=null;ball.p.set(0,-9,0)}lesson()}
function unlearn(){if(!tut)return;lv=tut.lv;tut=null;seen=true;try{localStorage.setItem('luoyu-tut','1')}catch(e){}lesson()}
function cleared(){if(tut.done)return;tut.done=true;cheer(.3)}
function graded(s,q,e){ // 教学里打出一拍以后的点评；同一步试三次就放行
  const i=tut.i,ok=i===1?q>=.7:i===2?Math.abs(aim)>.35:s===(i===3?'slice':'push');op.plan=null;op.act=null;
  if(ok){cleared();say(['','时机很准','方向对了','骗过对手了','推到后场了'][i])}
  else if(++tut.tries>2){cleared();say('先这样','比赛里慢慢练')}
  else say(i===1?(e<0?'早了一点':'晚了一点'):i===2?'没有偏':i===4?touch?s==='net'?'要往上滑再松手':'按住“放网”':s==='net'?'要按住 Shift':'按 Shift + 放网':touch?s==='smash'?'要往下滑再松手':'按住“杀球”':s==='smash'?'要按住 Shift':'按 Shift + 杀球','再来一次')}
function onward(){ // 一球结束：过关就进下一步，全部学完回到首页
  if(!tut.done)return true;tut.done=false;tut.tries=0;if(++tut.i>4){menu('落羽','教学完成！选好难度就可以开始比赛。'+(manual?'比赛里出现“跳”就起跳，杀球更快。':''));score=[0,0];next();return false}lesson();return true}
