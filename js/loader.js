/* 加载：按顺序下载并运行各个文件，显示百分比 */
{
// [文件, 大约多少 KB]。后面的文件会用到前面的；新文件一般加在 ui.js 前面。大小只用来算百分比，不用很准
const FILES=[
  ['three.min.js',603],
  ['models/player.js',2425],
  ['models/hand.js',379],
  ['models/hand-left.js',353],
  ['models/people.js',1261],
  ['js/core.js',2],
  ['js/sound-data.js',953],
  ['js/sound.js',9],
  ['js/render.js',10],
  ['js/characters.js',27],
  ['js/venues.js',25],
  ['js/effects.js',5],
  ['js/opponent.js',17],
  ['js/player.js',15],
  ['js/match.js',5],
  ['js/tutorial.js',3],
  ['js/shots.js',6],
  ['js/loop.js',12],
  ['js/intro.js',6],
  ['js/ui.js',8]
];
const box=document.getElementById('load'),num=box.querySelector('b'),bar=box.querySelector('i'),msg=box.querySelector('p'),menu=document.getElementById('menu');
const total=FILES.reduce((s,f)=>s+f[1],0),got=FILES.map(()=>0),local=location.protocol==='file:',DOWN=.88; // 下载占 88%，其余是搭球馆
let ran=0,shown=0,failed=false;
const show=()=>{const d=got.reduce((s,g,i)=>s+g*FILES[i][1],0)/total,p=local?ran/FILES.length:d*DOWN+ran/FILES.length*(1-DOWN);
  shown=Math.max(shown,Math.min(99,Math.floor(p*100)));num.textContent=shown+'%';bar.style.transform=`scaleX(${shown/100})`;box.setAttribute('aria-valuenow',shown)};
const rest=ms=>new Promise(r=>setTimeout(r,ms));
function fail(){if(failed)return;failed=true;box.classList.add('bad');msg.textContent='加载没有成功，请检查网络后重试';const b=document.createElement('button');b.textContent='重试';b.onclick=()=>location.reload();msg.after(b);b.focus()}

// 网站会让浏览器把文件存 10 分钟。no-cache 是先问一声有没有更新：没变就用存好的，变了才重新下载，更新后不会新旧混用
// 网页本身、样式和这个文件在运行前就已经打开了，所以另外比对网站的更新时间，旧了就换成新的并重新打开一次
async function fresh(){const ask=u=>fetch(u,{cache:'no-cache'}),r=await ask(location.href.split('#')[0]),m=r.ok&&Date.parse(r.headers.get('last-modified'));
  if(!m||Math.abs(m-Date.parse(document.lastModified))<2000||sessionStorage.getItem('luoyu-new')===String(m))return;
  await Promise.all([r.text(),...['css/style.css','js/loader.js'].map(u=>ask(u).then(x=>x.text()))]);sessionStorage.setItem('luoyu-new',m);location.reload();return new Promise(()=>{})}
async function download(i,tries=3){const[name,kb]=FILES[i];
  for(;;)try{const r=await fetch(name,{cache:'no-cache'});if(!r.ok)throw Error(r.status);
      if(!r.body){const t=await r.text();got[i]=1;show();return t}
      const rd=r.body.getReader(),dec=new TextDecoder();let n=0,t='';
      for(;;){const{done,value}=await rd.read();if(done)break;n+=value.length;t+=dec.decode(value,{stream:true});got[i]=Math.min(.99,n/1000/kb);show()}
      got[i]=1;show();return t+dec.decode()
    }catch(e){if(!--tries)throw e;await rest(800)}}
function run(i,text){return new Promise((ok,no)=>{const s=document.createElement('script');
  if(text===undefined){s.src=FILES[i][0];s.onload=ok;s.onerror=no;document.head.append(s)}
  else{s.textContent=text+'\n//# sourceURL='+new URL(FILES[i][0],location.href);document.head.append(s);ok()}})}

// 浏览器要等人点一下或按个键才允许出声，所以用“点击进入”这一下启动声音，首页一出现就能听到打球声
function enterTap(){return new Promise(ok=>{msg.textContent='';const b=document.createElement('button');b.textContent='点击进入';msg.replaceWith(b);box.classList.add('ready');box.removeAttribute('role');
  const go=e=>{if(e.type==='keydown'){if(e.repeat||/^(Tab|Escape|Shift|Control|Alt|Meta|CapsLock|F\d+)$/.test(e.key))return;e.preventDefault()}box.removeEventListener('click',go);removeEventListener('keydown',go,true);sound();ok()};
  box.addEventListener('click',go);addEventListener('keydown',go,true)})}

(async()=>{menu.inert=true;show();let broke=false;const oops=()=>broke=true;addEventListener('error',oops);
  // 双击本地文件打开时，浏览器不允许用 fetch 读文件，直接按顺序加载
  const texts=local?[]:FILES.map((_,i)=>download(i));texts.forEach(t=>t.catch(()=>{}));
  if(!local)await Promise.all([Promise.race([fresh().catch(()=>{}),rest(5000)]),...texts]);
  msg.textContent='正在布置球馆';await rest(30);
  for(let i=0;i<FILES.length;i++){await run(i,local?undefined:await texts[i]);if(broke)throw Error(FILES[i][0]);ran++;show();if(FILES[i][1]>20||i>FILES.length-3)await rest(16)}
  removeEventListener('error',oops);
  await Promise.race([rest(1500),new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))]); // 第一帧画好了再揭开
  num.textContent='100%';bar.style.transform='none';await enterTap();menu.inert=false;box.classList.add('done');await rest(350);box.remove()
})().catch(e=>{console.error(e);fail()});
}
