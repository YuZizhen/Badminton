/* 声音：播放、音量和时机。录音本身在 sound-data.js */
/* ---------- 声音：全部实时合成 ---------- */
const SMASH_CLIP=true,SMASH_VOL=1.1,SMASH_LEAD=.06,SMASH=SOUND_DATA.smash;let smashB=null,smashing=null,early=null; // SMASH_CLIP 改成 false 就用回原来合成的杀球声；SMASH_LEAD：录音开头到第一声脆响的秒数
const HIT_CLIP=true,HITS={
  clear:{vol:1.85,from:0.018,b64:SOUND_DATA.clear},
  raise:{vol:0.6,from:0,b64:SOUND_DATA.raise},
  drive:{vol:0.64,from:0,b64:SOUND_DATA.drive},
  slice:{vol:0.92,from:0,b64:SOUND_DATA.slice},
  net:{vol:0.36,from:0,b64:SOUND_DATA.net},
  drop:{vol:0.32,from:0,b64:SOUND_DATA.drop}
};let hitting=null; // 高远球 clear、挑球 raise、平抽 drive；HIT_CLIP 改成 false 就用回原来合成的声音
const LAND_VOL=.8;let landB=null; // 球落地的声音
const OPEN_VOL=.75;let openB=null,openAt=0; // 开场：观众低声交谈，接着掌声和欢呼
const CHEER_VOL=1.2,CHEER=SOUND_DATA.cheer;
const AMBIENT_ON=false,AMBIENT=AMBIENT_ON?.013:0; // 球馆背景的沙沙声：先关着，改成 true 就会响；.013 是音量
const HOME_VOL=.25; // 首页自动对打时的音量，改成 0 就不出声
let ac,out,master,verb,crowd,muted=false;
/* iPhone 静音时也出声：告诉系统这是在播放媒体（iOS 17 起），这样会暂停别的 App 正在放的音乐；
   关掉游戏声音时改回 ambient，不打扰别的 App。更旧的系统没有这个接口，改为循环播放一段无声的音频。 */
let hush0=null;
function playback(){const on=!muted&&!document.hidden,s=navigator.audioSession;
  if(s){try{s.type=on?'playback':'ambient'}catch(e){}return}
  if(!/iPhone|iPad|iPod/.test(navigator.userAgent))return;
  if(!hush0){if(!on)return;const n=4000,d=new DataView(new ArrayBuffer(44+n)),w=(i,t)=>[...t].forEach((c,j)=>d.setUint8(i+j,c.charCodeAt(0)));
    w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);for(let i=0;i<n;i++)d.setUint8(44+i,128);
    hush0=new Audio(URL.createObjectURL(new Blob([d],{type:'audio/wav'})));hush0.loop=true}
  if(on){const p=hush0.play();p&&p.catch(()=>{})}else hush0.pause()}
// 切到后台就停，回来再接着响；来电等打断之后，碰一下屏幕就恢复
function wake(){if(!ac||document.hidden)return;playback();if(ac.state!=='running')ac.resume().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){playback();ac.suspend().catch(()=>{})}else wake()});
addEventListener('pointerup',()=>{if(ac&&ac.state!=='running')wake()});
function sound(){playback();if(ac){ac.resume();return}
  try{ac=new(window.AudioContext||webkitAudioContext)();master=ac.createGain();master.gain.value=muted?0:.8;master.connect(ac.destination);out=ac.createGain();out.gain.value=auto?HOME_VOL:1;out.connect(master);
    verb=ac.createConvolver();const n=ac.sampleRate*1.3,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3.5}verb.buffer=b;const w=ac.createGain();w.gain.value=.35;verb.connect(w);w.connect(out);
    const s=noise(4,true),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=520;f.Q.value=.5;crowd=ac.createGain();crowd.gain.value=AMBIENT;s.connect(f);f.connect(crowd);crowd.connect(out);s.start();
    ac.decodeAudioData(Uint8Array.from(atob(SMASH),c=>c.charCodeAt(0)).buffer,b=>smashB=b,()=>{});
    for(const h of Object.values(HITS))ac.decodeAudioData(Uint8Array.from(atob(h.b64),c=>c.charCodeAt(0)).buffer,b=>h.buf=b,()=>{});
    ac.decodeAudioData(Uint8Array.from(atob(CHEER),c=>c.charCodeAt(0)).buffer,b=>cheerB=b,()=>{});
    ac.decodeAudioData(Uint8Array.from(atob(SOUND_DATA.land),c=>c.charCodeAt(0)).buffer,b=>landB=b,()=>{});
    ac.decodeAudioData(Uint8Array.from(atob(SOUND_DATA.open),c=>c.charCodeAt(0)).buffer,b=>{openB=b;if(openAt)introSound()},()=>{})}catch(e){ac=null}}
// 首页轻、比赛里正常；after 秒后再变，让赢球的欢呼响完
function level(v,after=0){if(!ac)return;const g=out.gain,t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.setTargetAtTime(v,t+after,.06)}
function noise(sec,loop){const s=ac.createBufferSource(),n=ac.sampleRate*sec,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;s.buffer=b;s.loop=!!loop;return s}
function burst(freq,len,vol,type='bandpass',q=.8){if(!ac)return;const s=noise(len),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;f.type=type;f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f);f.connect(g);g.connect(out);g.connect(verb);s.start()}
// 球落地：软木球头碰地，再轻弹两下；落在对面时轻一点
function landSound(){if(!ac)return;if(!landB){burst(300,.06,.35);return}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=landB;g.gain.value=LAND_VOL*(ball.p.z>0?1:.75);s.connect(g);g.connect(out);s.start()}
// 挥空：只有风声，由轻到重再散掉，不像打到球
function whoosh(){if(!ac)return;const s=noise(.24),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;f.type='bandpass';f.Q.value=1.4;f.frequency.setValueAtTime(420,t);f.frequency.linearRampToValueAtTime(1100,t+.1);f.frequency.linearRampToValueAtTime(500,t+.24);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.16,t+.1);g.gain.linearRampToValueAtTime(0,t+.24);s.connect(f);f.connect(g);g.connect(out);s.start()}
function tone(a,b,len,vol){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+len);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(out);g.connect(verb);o.start();o.stop(t+len)}
// 上一声的余响让开，连续杀球不会越叠越响；from 是从录音的第几秒开始放
function smashStop(sec=.02){if(!smashing)return;smashing.g.gain.setTargetAtTime(0,ac.currentTime,sec);smashing.s.stop(ac.currentTime+sec*7);smashing=null}
// 球越快越清脆、越响、余响越长：sp 是出球速度（米/秒），48 最轻，64 就是录音原样，80 最重
const smashK=sp=>clamp((sp-64)/16,-1,1),SOFT=new Float32Array(2049).map((_,i)=>{const x=(i/1024-1)*4,a=Math.abs(x);return Math.sign(x)*(a<.9?a:.9+.27*Math.tanh((a-.9)/.27))}); // SOFT：只把超过 .9 的尖峰压圆，再响也不爆音
function smashClip(sp,v,from){smashStop();const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),pre=ac.createGain(),w=ac.createWaveShaper(),g=ac.createGain(),k=smashK(sp),c=t+.075-from;
  s.buffer=smashB;f.type='highshelf';f.frequency.value=2800;w.curve=SOFT;g.gain.value=v;
  const set=k=>{f.gain.value=k*(k>0?7:6);return SMASH_VOL/4*Math.pow(10,k*(k>0?4.5:3.5)/20)},lv=set(k);
  pre.gain.setValueAtTime(lv,t);pre.gain.setValueAtTime(lv,c+.09);
  if(k>0)pre.gain.linearRampToValueAtTime(lv*(1+k*1.6),c+.75);else pre.gain.setTargetAtTime(lv*Math.pow(.12,-k),c+.09,.16);
  s.connect(f);f.connect(pre);pre.connect(w);w.connect(g);g.connect(out);s.start(0,from);const me_=smashing={s,g};s.onended=()=>{if(smashing===me_)smashing=null}}
// 击球前一瞬间先放起势，让脆响正好落在碰到球的那一刻
function smashSoon(){const q=me.pend;if(early!==q)early=null;if(!SMASH_CLIP||!ac||!smashB||early===q||q.kind!=='smash'||q.sl||!me.high||me.plan.d>1.2||ball.p.y<1.8)return;const left=(q.t-ball.t)/(ball.r||1);if(left<=SMASH_LEAD){early=q;calmDown(.05);const D=me.plan.d,a=Math.min(q.q,D<.5?1:D<.9?.7:.4,me.plan.late?.7:1);smashClip((ball.p.z<2.8?46:53)+a*a*21+(me.jy>.05?me.plan.jh||0:0)*30,1,Math.min(.045,Math.max(0,SMASH_LEAD-left)))}}
// 高球按击球点分：头顶打的是高远球，低处往上打的是挑球
const serveSound=far=>hitSound(Math.abs(ball.tr.z)<3.4?'net':'clear',.6,far);
const hitName=(k,p)=>k==='push'?'raise':k==='lift'?p.y>1.75?'clear':'raise':k==='net'&&HITS.drop&&(p.y>1.75||Math.abs(p.z)>3.2)?'drop':k; // 头顶或后场打的是吊球，放网声只用在网前
function hitClip(h,v){const t=ac.currentTime;if(hitting){hitting.g.gain.setTargetAtTime(0,t,.03);hitting.s.stop(t+.2)}
  const s=ac.createBufferSource(),g=ac.createGain(),pre=ac.createGain(),w=ac.createWaveShaper();s.buffer=h.buf;pre.gain.value=h.vol/4;w.curve=SOFT;g.gain.value=v*(.9+Math.random()*.1);s.connect(pre);pre.connect(w);w.connect(g);g.connect(out);s.start(0,h.from);const x=hitting={s,g};s.onended=()=>{if(hitting===x)hitting=null}}
let earlyS=null;
function sliceSoon(){const q=me.pend;if(earlyS!==q)earlyS=null;if(!HIT_CLIP||!ac||!HITS.slice||!HITS.slice.buf||earlyS===q||!q.sl||!sliceable(q.kind)||me.plan.d>1.2||ball.p.y<1.8)return;const left=(q.t-ball.t)/(ball.r||1);if(left<=.03){earlyS=q;calmDown(.05);hitClip(HITS.slice,.6+.4*(.55+q.q*.45))}}
function hitSound(kind,p,far,sp){if(!ac)return;if(earlyS&&!far){earlyS=null;if(kind==='slice')return;if(hitting){hitting.s.stop();hitting=null}}calmDown(.05);const v=far?.45:1;if(early&&!far&&kind!=='smash'){smashStop();early=null}
  if(HIT_CLIP&&HITS[kind]&&HITS[kind].buf){hitClip(HITS[kind],(.6+.4*p)*v);return}
  if(kind==='smash'&&SMASH_CLIP&&smashB){if(!early||far)smashClip(sp||64,v,.045);early=null}
  else if(kind==='smash'){burst(2600,.07,1.5*p*v,'highpass');burst(1300,.12,1.75*p*v);tone(420,70,.15,1.3*p*v);tone(170,62,.13,.5*p*v)}
  else if(kind==='slice'){burst(2900,.045,.75*p*v,'highpass');burst(1500,.06,.6*p*v);tone(460,190,.06,.3*p*v)} // 杀球的音色，更轻更薄
  else if(kind==='net'){burst(2100,.035,.3*v);tone(700,480,.04,.12*v)}
  else{burst(1700,.06,.8*v);tone(330,120,.08,.5*v)}}
// 欢呼是一段录好的音频：得分或丢分时响，下一次击球就停；背景沙沙声不变
let cheerB=null,cheering=null;
function calmDown(sec){if(!cheering)return;const{src,g}=cheering,t=ac.currentTime;g.gain.setValueAtTime(g.gain.value,t);g.gain.linearRampToValueAtTime(0,t+sec);src.stop(t+sec);cheering=null}
function cheer(v){crowdU.c.value=Math.min(1,v*1.7);if(!ac||!cheerB||auto)return;calmDown(.035);const src=ac.createBufferSource(),g=ac.createGain();src.buffer=cheerB;src.playbackRate.value=1.05-v*.13;g.gain.value=CHEER_VOL*(.065+.47*v);src.connect(g);g.connect(out);src.start();cheering={src,g};src.onended=()=>{if(cheering&&cheering.src===src)cheering=null}}
// 第一次开始比赛时录音可能还没解码好，解码完再接着放
function introSound(){if(!ac)return;if(!openB){openAt=openAt||ac.currentTime+1e-6;return}const late=openAt?ac.currentTime-openAt:0;openAt=0;if(late&&!intro)return;calmDown(.1);const src=ac.createBufferSource(),g=ac.createGain();src.buffer=openB;g.gain.value=OPEN_VOL;src.connect(g);g.connect(out);src.start(0,late);cheering={src,g};if(intro&&!paused)intro.s=ac.currentTime-late;src.onended=()=>{if(cheering&&cheering.src===src)cheering=null}}
function hush(){if(!ac)return;calmDown(.04);const t=ac.currentTime,g=crowd.gain;g.cancelScheduledValues(t);g.setTargetAtTime(AMBIENT*.27,t,.05);g.setTargetAtTime(AMBIENT,t+.8,.3)}
