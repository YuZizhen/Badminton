/* 人物：球拍、身体、三位对手和裁判的外形（LOOK 是每个人的名字和配色） */
/* ---------- 球拍 ---------- */
const ovalPts=(w,h,n=64)=>[...Array(n)].map((_,i)=>{const a=i/n*Math.PI*2,s=Math.sin(a),c=Math.cos(a);return[Math.sign(c)*Math.abs(c)**.88*w,Math.sign(s)*Math.abs(s)**.88*h*(s<0?1.04:1)]});
// 拍线的交叉阴影与压印共用一张透明贴图，缩小时使用 mipmap。
const strT=tex(1024,1024,(g,w,h)=>{
  for(const [color,width,offset] of [['#17212d88',5,2],['#fff',3.7,0]]){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();
    for(let i=-12;i<=12;i++){
      const x=512+i*41+offset,y=512+i*36+offset;
      g.moveTo(x,0);g.lineTo(x,h);g.moveTo(0,y);g.lineTo(w,y)
    }g.stroke()
  }
  const stamp=document.createElement('canvas');stamp.width=stamp.height=512;
  feather(stamp.getContext('2d'),256,256,400,'#bc1f30');
  g.globalCompositeOperation='source-atop';g.drawImage(stamp,256,256)
});
const gripT=c=>tex(64,128,(g)=>{g.fillStyle=c;g.fillRect(0,0,64,128);for(let y=-32;y<128;y+=16){g.strokeStyle='#0007';g.lineWidth=3;g.beginPath();g.moveTo(0,y+16);g.lineTo(64,y);g.stroke();g.strokeStyle='#fff4';g.lineWidth=1.5;g.beginPath();g.moveTo(0,y+19);g.lineTo(64,y+3);g.stroke()}});
function racket(p,L){const g=new THREE.Group();p.add(g); // 原点在手，+y 指向拍头，拍面中心 HEAD
  const fr=gloss(L.frame),ac=gloss(L.accent),sh=gloss(L.shaft,{metalness:.5});
  const gm=new THREE.MeshStandardMaterial({map:gripT(L.grip),roughness:.85});add(lathe([[-.105,0],[-.105,.0175],[-.098,.0185],[-.088,.0155],[.07,.0132],[.076,.0125],[.085,.0095],[.11,.0052]],18),gm,0,0,0,g);
  add(cyl(.0141,.0141,.012,18),ac,0,.068,0,g);add(cyl(.0036,.0042,.24,10),sh,0,.215,0,g);add(cyl(.0043,.0045,.045,10),ac,0,.15,0,g);
  add(lathe([[.3,.004],[.318,.0052],[.332,.0085],[.34,.0065]],12),fr,0,0,0,g).scale.z=.75;
  const curve=(w,h,a,b,cl)=>{const q=ovalPts(w,h,96).slice(a,b);return new THREE.CatmullRomCurve3(q.map(v=>V(v[0],v[1]+.465,0)),cl)};
  const tube=(c,r,m,cl,n)=>{const o=add(new THREE.TubeGeometry(c,n,r,14,cl),m,0,0,0,g);return o};
  tube(curve(.104,.13,0,96,true),.0052,fr,true,110);tube(curve(.1042,.1302,14,35,false),.0058,ac,false,30);tube(curve(.1042,.1302,60,68,false),.0058,ac,false,12);tube(curve(.1042,.1302,76,84,false),.0058,ac,false,12);
  // 沿拍框安置护线钉，实例化后只增加一次绘制。
  const ports=ovalPts(.102,.128,76).map(([x,y])=>({x,y:y+.465,z:0,sx:1,sy:1,sz:1.1}));
  inst(g,ball3(.0022,8),M(0x202631),ports);
  const ink=gloss(0x19283b),foil=gloss(0xeab562,{metalness:.65});
  for(const i of [11,36,58,85]){
    tube(curve(.104,.13,i,i+3,false),.00555,ink,false,6);
    tube(curve(.104,.13,i+2,i+3+1,false),.00565,foil,false,4)
  }
  for(const y of [.116,.21,.214,.296])add(cyl(.0046,.0046,.002,16),foil,0,y,0,g);
  const s=new THREE.Shape(ovalPts(.1025,.1285).map(a=>new THREE.Vector2(...a))),sg=new THREE.ShapeGeometry(s),uv=sg.attributes.uv,ps=sg.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i)/.22+.5,ps.getY(i)/.27+.5);
  add(sg,new THREE.MeshBasicMaterial({map:strT,color:C(L.string),transparent:true,opacity:.88,side:2,depthWrite:false}),0,.465,0,g);
  g.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true});return g}
const HEAD=.465;
function poseRacket(r,hand,head,face){tmp.subVectors(head,hand).normalize();const y=tmp.clone(),z=(face||V(0,0,1)).clone().addScaledVector(y,-(face||V(0,0,1)).dot(y)).normalize(),x=V().crossVectors(y,z);r.position.copy(hand);r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
// 通过关节中心拟合变半径指节，指腹略扁，末端圆收。
function digit(g,skin,coords,radii){
  const path=new THREE.CatmullRomCurve3(coords.map(v=>V(...v))),n=32,m=16;
  const geo=new THREE.TubeGeometry(path,n,1,m,false),p=geo.attributes.position;
  for(let i=0;i<=n;i++){
    const u=i/n,t=path.getUtoTmapping(u)*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t));
    const r=mix(radii[j],radii[j+1],t-j),c=path.getPointAt(u);
    for(let k=0;k<=m;k++){
      const a=i*(m+1)+k,v=V().fromBufferAttribute(p,a).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(a,v.x,v.y,v.z)
    }
  }
  geo.computeVertexNormals();add(geo,skin,0,0,0,g)
}
function gripHand(r,skin,k=1){
  const g=new THREE.Group();r.add(g);g.scale.setScalar(k);
  const palm=add(loft([[-.052,.005,.006],[-.042,.023,.018],[-.024,.03,.02],[.01,.033,.02],[.034,.027,.017],[.044,.006,.006]],32),skin,.012,-.004,-.021,g);
  palm.rotation.z=.12;
  for(let i=0;i<4;i++){
    const y=[-.035,-.016,.004,.026][i],d=[.83,.95,1,.94][i],a=i===3?.002:0;
    const knuckle=add(ball3(.011*d,14),skin,.024,y,-.026,g);
    knuckle.scale.set(1.15,.96,1.02);
    digit(g,skin,[[.017,y,-.024],[.027,y,-.009],[.021,y+a,.012],[.008,y+a,.019],[-.009,y+a,.018],[-.017,y,.01],[-.019,y,.004]],
      [.012,.0118,.0116,.011,.0098,.007,.0002].map(v=>v*d))
  }
  digit(g,skin,[[.003,.009,-.024],[-.014,.015,-.021],[-.024,.025,-.006],[-.022,.039,.009],[-.014,.049,.016],[-.008,.054,.016]],
    [.021,.018,.014,.0115,.009,.0002]);
  const nail=add(ball3(.008),M(0xe7b399,{roughness:.42}),-.022,.045,.017,g);nail.scale.set(.75,1,.28);nail.rotation.set(.1,-.7,-.52);
  g.traverse(o=>o.castShadow=true);return g
}

/* ---------- 人物 ---------- */
const LOOK=[
 {name:'小满',num:'7',skin:0xf7c8aa,hair:0x4a2a1a,style:0,real:'xiaoman',a:'#f2742b',a2:'#c23c0c',b:'#fff3e2',c:'#ffc64a',short:0x243047,shoe:0xf4f4f0,sole:0xf2742b,sock:0xffffff,band:0,bulk:.95,rk:{frame:0xe8442c,accent:0xf6f1e4,shaft:0x2a2e36,grip:'#f2f2ee',string:0xffffff}},
 {name:'阿岳',num:'11',real:'ayue',skin:0xc98a62,hair:0x14100e,style:1,a:'#d01f35',a2:'#86101f',b:'#ffffff',c:'#ffffff',short:0x0d1d49,shoe:0xffffff,sole:0x24b6e8,sock:0xe9f4ff,band:0xf4f7ff,bulk:1.08,rk:{frame:0x1f6fe0,accent:0xe9f4ff,shaft:0xd7dde6,grip:'#1b2a55',string:0xf4ff9a}},
 {name:'沈停云',num:'1',real:'shen',skin:0xd9a27c,hair:0x0d0c10,style:2,a:'#f1f2f4',a2:'#c9ccd2',b:'#1a1c26',c:'#d3a13c',short:0x101016,shoe:0x18181e,sole:0xe2b654,sock:0x18181e,band:0,bulk:1.02,rk:{frame:0x17171d,accent:0xe2b654,shaft:0xb98f36,grip:'#a5182d',string:0xffe7a8}}];
// 皮肤与织物共用固定微纹理，避免改变比赛的随机序列。
const grain=tex(256,256,(g,w,h)=>{
  const a=g.createImageData(w,h);
  for(let i=0;i<w*h;i++){
    const v=128+36*Math.sin(i*125.66+i*i*.0167);
    a.data.set([v,v,v,255],4*i)
  }
  g.putImageData(a,0,0)
},true);
const skinFinish={roughness:.58,bumpMap:grain,bumpScale:.000042,emissive:0x251009};
const shirtT=L=>tex(1024,512,(g,w,h)=>{g.fillStyle=L.a;g.fillRect(0,0,w,h);const f=w/2; // 正面在中央，背面在两端
  if(L.style===0){g.fillStyle=L.b;g.fillRect(0,h*.36,w,26);g.fillStyle=L.c;g.fillRect(0,h*.36+34,w,8)}
  else if(L.style===1){for(let i=0;i<9;i++){g.fillStyle=i%2?L.b:L.c;g.globalAlpha=.9-i*.09;g.beginPath();g.moveTo(f-260,h-i*34);g.lineTo(f+260,h-150-i*34);g.lineTo(f+260,h-134-i*34);g.lineTo(f-260,h+16-i*34);g.fill()}g.globalAlpha=1}
  else{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(.25,'#0000');r.addColorStop(1,L.c);g.fillStyle=r;g.fillRect(0,0,w,h);g.strokeStyle=L.b;g.lineWidth=5;for(const s of[-1,1])for(let i=0;i<3;i++){g.beginPath();g.moveTo(f+s*(40+i*18),h);g.quadraticCurveTo(f+s*(60+i*18),h*.45,f+s*(190+i*12),h*.1);g.globalAlpha=1-i*.3;g.stroke()}g.globalAlpha=1}
  g.fillStyle=L.b;for(const x of[w*.25,w*.75]){g.globalAlpha=.85;g.fillRect(x-7,0,14,h);g.globalAlpha=1}
  const logo=document.createElement('canvas');logo.width=logo.height=80;
  feather(logo.getContext('2d'),40,40,46,L.style===0?'#fff':L.b);g.drawImage(logo,f+32,h*.27-40);g.textAlign='center';g.fillStyle=L.style===0?'#fff':L.b;g.font='900 54px '+FONT;g.fillText('落羽',f,h*(L.style===0?.33:.5)+(L.style===0?0:4));
  g.font='900 60px '+FONT;for(const x of[0,w])g.fillText(L.name,x,h*.3);
  const shade=g.createLinearGradient(0,0,0,h);
  for(const [y,c] of [[0,'#240b0688'],[.18,'#240b0600'],[.45,'#ffffff08'],[.82,'#15050633'],[1,'#23090755']])shade.addColorStop(y,c);
  g.fillStyle=shade;g.fillRect(0,0,w,h);
  for(const k of [-1,1]){
    g.strokeStyle='#12090935';g.lineWidth=3;g.beginPath();g.moveTo(f+k*76,0);g.quadraticCurveTo(f+k*168,55,f+k*204,202);g.stroke();
    g.strokeStyle='#ffffff35';g.lineWidth=2;g.stroke()
  }
  for(let i=0;i<60;i++){g.strokeStyle=i%2?'#0000000c':'#ffffff0c';g.lineWidth=rnd(4,16);const x=rnd(0,w);g.beginPath();g.moveTo(x,rnd(0,h));g.quadraticCurveTo(x+rnd(-60,60),h*.6,x+rnd(-90,90),h);g.stroke()}});
function faceT(L){return tex(1024,1024,(g,w,h)=>{
  const skin='#'+L.skin.toString(16).padStart(6,'0');
  g.fillStyle=skin;g.fillRect(0,0,w,h);
  g.translate(512,512);g.scale(4,-4);
  let seed=352+L.style;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  function soft(x,y,a,b,c){
    g.save();g.translate(x,y);g.scale(a,b);
    const grad=g.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
  }
  const line=(c,r,x,y,a,b,u,v)=>{g.strokeStyle=c;g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,u,v);g.stroke()};
  const disk=(c,x,y,r)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  soft(0,-74,85,52,L.style===2?'#30202565':'#58262024');
  soft(0,49,43,40,'#ffdebf44');soft(0,-67,21,5,'#74291860');
  soft(0,-26,16,15,'#cc593440');soft(0,-33,19,6,'#59201a88');
  soft(0,-23,6,4,'#ffebcba0');
  for(const k of [-1,1]){
    g.save();g.scale(k,1);
    soft(45,-14,28,18,'#c755382f');soft(47,-3,19,7,'#ffe3c969');
    soft(30,15,25,14,'#54292088');soft(30,2,18,6,'#803c3455');
    soft(8,-32,5,2.5,'#3b1815cc');line('#53211cc0',1,5,-32,9,-30,11,-32);
    line('#7631241f',.48,16,-33,22,-39,25,-51);
    const rise=L.style===1?3:1;
    for(let j=0;j<85;j++){
      const t=j/85,x=12+t*39,y=21+(4+L.style)*Math.sin(t*2.94)+rise*t+rand()*3;
      line('#28191688',.4+rand()*.7,x,y-1,x+2,y+4-t*5,x+4,y+3-t*5)
    }
    g.save();g.beginPath();g.moveTo(16,9);g.bezierCurveTo(23,15,34,16,44,11);
    g.bezierCurveTo(36,6,26,5,16,9);g.clip();g.fillStyle='#dbccc0';g.fillRect(14,4,34,14);
    disk('#251b18',29,10.7,5.85);disk('#62402b',29,10.6,4.9);disk('#140e0d',29,11,3.4);
    soft(29,15,23,5,'#1b1010bb');disk('#f5faff',29-k*2,12,1.05);g.restore();
    line('#321914',1.02,16,9,29,19,45,11);line('#773c2c91',.8,17,12,31,22,45,13);
    line('#70322b88',.7,16,9,30,3.5,44,11);line('#ffdfbe70',.85,20,5,32,2,42,8);
    g.restore()
  }
  soft(0,-56,27,9,'#a23a3699');
  for(const k of [-1,1]){
    g.save();g.scale(k,1);g.fillStyle='#9646399e';g.beginPath();g.moveTo(0,-52);g.quadraticCurveTo(6,-49,24,-56);g.quadraticCurveTo(11,-64,0,-62);g.fill();
    line('#4d2420cc',1.15,0,-56,11,-55,24,-56);g.restore()
  }
  soft(0,-59,13,2,'#ffccaf80');
  for(let j=0;j<19000;j++){
    const x=rand()*148-74,y=rand()*175-106;
    disk(y< -42&&L.style===2?'#47262139':j%2?'#85392216':'#fff0dd1a',x,y,.12+rand()*.32)
  }
})}
function headMesh(p,L,skin){const g=new THREE.Group();p.add(g);const fm=new THREE.MeshStandardMaterial({map:faceT(L),vertexColors:LOOK.includes(L),emissive:C(L.skin).multiplyScalar(.055),roughness:.56,bumpMap:grain,bumpScale:.000055});
  const headGeo=detailed.face.clone(),xyz=headGeo.attributes.position;
  for(let i=0;i<xyz.count;i++){
    const y=xyz.getY(i),jaw=clamp((-y-.024)*17,0,1);
    xyz.setX(i,xyz.getX(i)*(1+jaw*[-.06,.065,.012][L.style]));
  }
  headGeo.computeVertexNormals();
  const face=add(headGeo,fm,0,0,0,g);
  face.scale.x=[.99,1.04,.96][L.style];
  face.scale.y=[.97,1,1.035][L.style];
  const st=L.style,hm=M(L.hair,{roughness:.64,side:2,bumpMap:grain,bumpScale:.00014});
  const cap=add(detailed['hair'+st],hm,0,0,0,g);
  cap.scale.y=face.scale.y;
  for(const k of [-1,1]){
    const ear=add(ball3(.022,18),skin,k*.078*face.scale.x,-.009,-.003,g);
    ear.scale.set(.45,1.12,.69);ear.rotation.z=-k*.18;
    const inner=add(ball3(.011,14),M(0xa66450),k*.084*face.scale.x,-.007,.006,g);
    inner.scale.set(.34,1.22,.46)
  }
  if(st===2){const b=add(ball3(.031,14),hm,0,.1,-.092,g);b.scale.set(1,1,.9);const t=add(new THREE.TorusGeometry(.021,.006,8,16),M(0xe2b654,{metalness:.8,roughness:.3}),0,.088,-.077,g);t.rotation.x=1}
  if(L.band){const h=add(loft([[.035,.095,.114,-.005],[.037,.096,.115,-.005],[.05,.094,.113,-.005],[.064,.09,.11,-.006]],64),M(L.band,{side:2,roughness:.9}),0,0,0,g)}
  g.scale.setScalar(1.035);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function human(p,L){const g=new THREE.Group();p.add(g);const k=L.bulk||1,skin=M(L.skin,{...skinFinish}),kit=new THREE.MeshStandardMaterial({map:shirtT(L),roughness:.82,bumpMap:grain,bumpScale:.00016}),sl=M(L.a,{side:2,roughness:.8}),tr=M(L.b,{side:2,roughness:.75}),sh=M(L.short,{side:2,roughness:.82}),so=M(L.sock,{roughness:.95}),shoe=M(L.shoe,{roughness:.45}),sole=M(L.sole,{roughness:.6}),b={g,skin,L};
  const mesh=(ge,m,q=g)=>{const o=add(ge,m,0,0,0,q);o.castShadow=true;o.frustumCulled=false;return o};
  b.torso=new THREE.Group();g.add(b.torso); // 原点在胯，+y 到颈根 .52
  const jersey=mesh(loft([[-.085,.158*k,.118*k],[-.08,.168*k,.129*k],[.02,.158*k,.118*k],[.13,.15*k,.106*k],[.26,.17*k,.114*k,.006],[.355,.184*k,.114*k,.004,.12],[.42,.186*k,.096*k,-.004,.1],[.462,.158*k,.082*k,-.008],[.492,.1,.068,-.005],[.515,.057,.056,0]],72,7),kit,b.torso);
  const pos=jersey.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const waist=Math.exp(-((y-.055)**2)/.016);
    const fold=.0045*waist*Math.sin(85*y+14*x+1.2*Math.sin(x*22))+.0028*Math.sin(63*x+9*y)*Math.exp(-((y-.18)**2)/.045);
    pos.setZ(i,z+fold*z/.12)
  }
  jersey.geometry.computeVertexNormals();jersey.receiveShadow=true;
  const co=mesh(new THREE.TorusGeometry(.0555,.0065,12,36),tr,b.torso);co.position.y=.513;co.rotation.x=Math.PI/2+.12;
  b.hip=mesh(loft([[-.17,.07,.07],[-.15,.128*k,.1*k],[-.09,.153*k,.112*k],[-.02,.148*k,.108*k],[.03,.13*k,.09*k]],28),sh);
  b.neck=limb(g,[[[0,.06],[.3,.0515],[.7,.05],[1,.054]],skin]);b.head=headMesh(g,L,skin);
  b.legs=[0,1].map(()=>{const f=new THREE.Group();g.add(f);const up=mesh(loft([[-.115,.018,.022,.012],[-.1,.037,.036,.01],[-.05,.041,.045,0],[.0,.04,.05,-.006],[.05,.044,.036,.008],[.1,.047,.028,.014],[.145,.038,.021,.018],[.165,.012,.01,.022]],20),shoe,f);up.geometry.rotateX(Math.PI/2);
      const s=mesh(loft([[-.12,.024,.011],[-.105,.041,.013],[-.03,.039,.013],[.05,.049,.013],[.12,.05,.013],[.16,.034,.011],[.176,.01,.008]],20),sole,f);s.geometry.rotateX(Math.PI/2);s.position.y=-.032;for(const x of[-1,1]){const t=mesh(box(.004,.014,.06),sole,f);t.position.set(x*.0425,.0,.01);t.rotation.x=.5}
      for(let i=0;i<4;i++){
        const lace=mesh(cyl(.002,.002,.058,8),tr,f);
        lace.rotation.z=Math.PI/2;lace.position.set(0,.042-i*.003,.004+i*.016)
      }
      const c=mesh(cyl(.036,.041,.05,16),so,f);c.position.set(0,.045,-.045);
      return{a:limb(g,[[[0,.08*k],[.25,.083*k],[.6,.072*k],[.85,.056*k],[1,.052*k]],skin],[[[0,.09*k],[.2,.098*k],[.35,.095*k],[.46,.094*k],[.54,.091*k],[.55,.087*k]],sh],[[[.512,.093*k],[.527,.094*k],[.548,.094*k]],tr]),
        b:limb(g,[[[0,.05*k],[.12,.05*k],[.3,.058*k],[.5,.047*k],[.75,.034],[1,.032]],skin],[[[.6,.046],[.62,.0455],[.8,.0385],[1,.037]],so]),f,k:mesh(ball3(.0535*k,14),skin)}});
  b.arms=[0,1].map(()=>({s:mesh(ball3(.0605*k,16),sl),a:limb(g,[[[0,.056*k],[.3,.051*k],[.56,.048*k],[.68,.048*k],[.84,.04*k],[1,.034*k]],skin],[[[0,.0605*k],[.25,.0615*k],[.52,.061*k],[.56,.062*k],[.565,.052*k]],sl],[[[.51,.063*k],[.53,.063*k],[.555,.063*k]],tr]),e:mesh(ball3(.0365*k,12),skin),b:limb(g,[[[0,.035*k],[.18,.042*k],[.31,.041*k],[.55,.033*k],[.88,.025],[1,.026]],skin])}));
  const lh=new THREE.Group();g.add(lh);b.lh=lh;openHand(lh,skin,.92);b.wrist=limb(g,[[[0,.031],[.1,.034],[.9,.034],[1,.031]],tr]);return b}
function openHand(p,skin,k=1,curl=.35){const g=new THREE.Group();p.add(g);g.scale.setScalar(k); // +y 指尖，掌心 -z
  const nail=M(0xe1ad94,{roughness:.46});
  add(loft([[-.061,.022,.019],[-.046,.026,.022],[-.034,.029,.022],[-.009,.036,.018],[.023,.041,.015],[.039,.039,.012],[.049,.024,.006],[.051,.001,.001]],32),skin,0,0,0,g);
  const pad=add(ball3(.019),skin,-.019,-.009,-.007,g);pad.scale.set(.88,1.55,.73);pad.rotation.z=-.35;
  for(const [x,y,tilt,l,d] of [[-.03,.037,.14,.94,1],[-.01,.041,.04,1,1],[.01,.04,-.055,.95,.95],[.029,.032,-.18,.76,.83]]){
    const a=new THREE.Group();g.add(a);a.position.set(x,y,0);a.rotation.z=tilt;a.scale.set(d,l,d);
    digit(a,skin,[[0,-.011,0],[0,.002,0],[0,.019,-.003],[0,.034,-.006],[0,.046,-curl*.03],[0,.057,-curl*.048],[0,.068,-curl*.071],[0,.073,-curl*.085],[0,.076,-curl*.095]],
      [.011,.0104,.009,.0096,.0083,.0084,.0076,.0058,.0002]);
    const n=add(ball3(.006),nail,0,.068,-curl*.071+.008,a);n.scale.set(.89,1.08,.23);n.rotation.x=-curl*2
  }
  digit(g,skin,[[-.019,-.024,-.007],[-.033,-.012,-.012],[-.046,.003,-.016],[-.054,.02,-.024],[-.059,.036,-.029],[-.06,.043,-.032]],
    [.016,.015,.012,.011,.009,.0002]);
  const n=add(ball3(.007),nail,-.064,.033,-.022,g);n.scale.set(.92,1.1,.23);n.rotation.set(-.3,-.65,.3);
  g.traverse(o=>o.castShadow=true);return g}
// 坐着的人（主裁判）
function seated(p,L,x,y,z,ry,watch=0){const h=human(p,L);h.g.position.set(x,y,z);h.g.rotation.y=ry;const hip=V(0,.12,0),c=V(0,.62,.02);h.hip.position.copy(hip);h.torso.position.copy(hip);h.torso.rotation.x=.04;const hd=V(0,.81,.05);span(h.neck,c,hd);h.head.position.copy(hd);h.head.rotation.y=watch;
  h.legs.forEach((g,i)=>{const s=i?1:-1,a=V(s*.09,.08,.03),n=V(s*.12,.1,.46),f=V(s*.12,-.36,.46);span(g.a,a,n);span(g.b,n,f);g.k.position.copy(n);g.f.position.set(s*.12,-.39,.51)});
  h.arms.forEach((g,i)=>{const s=i?1:-1,a=V(s*.19,.55,0),n=V(s*.25,.3,.1),b=V(s*.12,.18,.34);span(g.a,a,n);span(g.b,n,b);g.s.position.copy(a);g.e.position.copy(n);const m=i?h.lh:add(ball3(.038,10),h.skin,0,0,0,h.g);m.position.copy(b);m.rotation.set(1.7,0,0)});h.wrist.visible=false;h.g.remove(h.wrist);return h}
const OFFICIAL={skin:0xcf9a78,hair:0x1a1614,style:2,name:'裁判',a:'#1d2430',b:'#b8c0cc',c:'#1d2430',short:0x171b24,shoe:0x111111,sole:0x222222,sock:0x171b24,bulk:1};

/* ---------- 写实人物：Microsoft Rocketbox（MIT），models/people.js ---------- */
const PD=window.peopleData;delete window.peopleData;
const PB={names:PD.bones.map(b=>b[0]),rest:PD.bones.map(b=>new THREE.Matrix4().fromArray(b[1]))},PGEO={};
function pGeo(n){if(PGEO[n])return PGEO[n];const u=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer),m=PD.meshes[n],g=new THREE.BufferGeometry(),at=(k,a,i,z)=>g.setAttribute(k,new THREE.BufferAttribute(a,i,!!z));
  at('position',Float32Array.from(u(m[0],Int16Array),v=>v/16000),3);at('normal',Float32Array.from(u(m[1],Int8Array),v=>v/127),3);at('uv',Float32Array.from(u(m[2],Uint16Array),v=>v/65535),2);at('skinIndex',Uint16Array.from(u(m[3],Uint8Array)),4);at('skinWeight',Float32Array.from(u(m[4],Uint8Array),v=>v/255),4);g.setIndex(new THREE.BufferAttribute(u(m[5],Uint16Array),1));return PGEO[n]=g}
const PTX=new Map();function pTex(src,col){if(PTX.has(src))return PTX.get(src);const i=new Image(),t=new THREE.Texture(i);t.flipY=false;t.anisotropy=4;if(col)t.encoding=THREE.sRGBEncoding;i.onload=()=>{t.needsUpdate=true};i.src=src;PTX.set(src,t);return t}
for(const k in PD.people){const T=PD.people[k].tex;pTex(T.upper,1);pTex(T.lower,1);pTex(T.head,1);pTex(T.headN);if(T.op)pTex(T.op,1)} // 先解码好，换对手时不会闪黑
function realMan(p,L){const g=new THREE.Group();p.add(g);const D=PD.people[L.real],b={g,L,skin:M(L.skin)},E=()=>{const o=new THREE.Group();g.add(o);return o};
  b.torso=E();b.hip=E();b.neck=E();b.head=E();b.wrist=E();b.lh=E();b.legs=[0,1].map(()=>({a:E(),b:E(),k:E(),f:E()}));b.arms=[0,1].map(()=>({s:E(),a:E(),e:E(),b:E()}));
  // 骨架：手指挂在手上，脚趾挂在脚上，其余骨骼每帧直接给出位置和朝向
  const B={},R={},O={},W={},s1=V();PB.names.forEach((n,i)=>{const o=new THREE.Bone();B[n]=o;W[n]=PB.rest[i];R[n]=new THREE.Quaternion();O[n]=V();PB.rest[i].decompose(O[n],R[n],s1)});
  for(const n of PB.names){const f=/^(.)_Finger(\d)(\d?)$/.exec(n),par=f?(f[3]==='2'?`${f[1]}_Finger${f[2]}1`:f[3]==='1'?`${f[1]}_Finger${f[2]}`:f[1]+'_Hand'):/Toe0/.test(n)?n[0]+'_Foot':null;if(par){B[par].add(B[n]);W[par].clone().invert().multiply(W[n]).decompose(B[n].position,B[n].quaternion,B[n].scale);B[n].userData.q=B[n].quaternion.clone()}else g.add(B[n])}
  const sk=new THREE.Skeleton(PB.names.map(n=>B[n]),PB.rest.map(m=>m.clone().invert()));
  const wear=(n,o)=>{const m=new THREE.MeshStandardMaterial({skinning:true,...o}),q=new THREE.SkinnedMesh(pGeo(n),m);q.bind(sk,new THREE.Matrix4());q.castShadow=q.receiveShadow=true;q.frustumCulled=false;g.add(q);return q},nm=(s,k=1)=>({normalMap:pTex(s),normalScale:new THREE.Vector2(k,-k)}),T=D.tex;
  wear('upper',{map:pTex(T.upper,1),...nm(PD.shared.upperN),roughness:.74});wear('upper',{color:L.a2,roughness:.9,side:1}).castShadow=false;wear('lower',{map:pTex(T.lower,1),...nm(PD.shared.lowerN),roughness:.72,side:2});const hm=pTex(T.head,1);wear(L.real,{map:hm,emissiveMap:hm,emissive:0xffffff,emissiveIntensity:.14,...nm(T.headN,.8),roughness:.82});
  if(T.neck)wear(L.real+'_n',{map:pTex(T.neck,1),roughness:.7});
  if(T.op)wear(L.real+'_o',{map:pTex(T.op,1),alphaTest:.4,side:2,roughness:.85});
  // 尺寸：原点在髋关节上方 5 厘米，和原来的动作一致
  const hy=O.L_Thigh.y+.05,hz=O.L_Thigh.z,off={};for(const n of PB.names)off[n]=O[n].clone().sub(V(0,hy,hz));
  const l1=O.R_UpperArm.distanceTo(O.R_Forearm),l2=O.R_Forearm.distanceTo(O.R_Hand),k1=.43/O.L_Thigh.distanceTo(O.L_Calf),k2=.43/O.L_Calf.distanceTo(O.L_Foot);
  b.mt={x:O.L_UpperArm.x,y:off.L_UpperArm.y,z:off.L_UpperArm.z,ank:O.L_Foot.y};b.B=B;b.bs=1.25;
  // 握拍：拍柄斜穿右手掌心，四指弯起包住
  const AX=V(.50,0,.866).normalize(),GC=V(.088,.034,.002),XP=V(1,0,0).addScaledVector(AX,-AX.x).normalize(),HB=new THREE.Matrix4().makeBasis(XP,AX,V().crossVectors(XP,AX)).transpose(),ez=V(0,0,1),qt=new THREE.Quaternion();
  const curl=(n,a,x=0,y=0)=>{B[n].quaternion.copy(B[n].userData.q).multiply(qt.setFromEuler(new THREE.Euler(x,y,a)))};
  [[1,.75,1.15,.7],[2,.95,1.2,.75],[3,1.05,1.2,.75],[4,1.1,1.15,.7]].forEach(([i,a,c,d])=>{curl('R_Finger'+i,a);curl(`R_Finger${i}1`,c);curl(`R_Finger${i}2`,d)});curl('R_Finger0',.25,0,0);curl('R_Finger01',.5);curl('R_Finger02',.55);
  // 左手两种手型：平时放松；发球前拇指和食指捏住球裙
  let pinched=null;const relax=()=>{for(const i of[1,2,3,4]){curl('L_Finger'+i,.12+.05*i);curl(`L_Finger${i}1`,.22+.05*i);curl(`L_Finger${i}2`,.15)}for(const k of['','1','2'])curl('L_Finger0'+k,0)},pinch=()=>{[[1,.5,.75,.35],[2,.62,.85,.4],[3,.72,.9,.45],[4,.8,.9,.45]].forEach(([i,a,c,d])=>{curl('L_Finger'+i,a);curl(`L_Finger${i}1`,c);curl(`L_Finger${i}2`,d)});curl('L_Finger0',.3);curl('L_Finger01',.15);curl('L_Finger02',.2)},PT=V();relax();
  const m4=new THREE.Matrix4(),X=V(),Y=V(),Z=V(),aim=(n,from,to,pole,s=1)=>{X.subVectors(to,from).normalize();Z.crossVectors(pole,X).negate().normalize();Y.crossVectors(Z,X);B[n].position.copy(from);B[n].quaternion.setFromRotationMatrix(m4.makeBasis(X,Y,Z));B[n].scale.set(s,1,1)};
  const Q=new THREE.Quaternion(),put=(n,qr,P)=>{B[n].position.copy(off[n]).applyQuaternion(qr).add(P);B[n].quaternion.copy(qr).multiply(R[n])},A1=V(),A2=V();
  // 肘（膝）在 a→c 连线外侧，朝 pole 弯
  const bend=(a,j,c,pole)=>{A1.subVectors(c,a).normalize();return A2.copy(pole).addScaledVector(A1,-pole.dot(A1)).normalize()};
  const pads=[0,1].map(()=>{const q=blob(.3);g.add(q);return q}); // 脚底的接触阴影，站着时不显得悬空
  b.sync=()=>{const{hold,SR,H,dd,SL,LH,P,q,pr,pl}=b.raw,hq=b.hip.quaternion;
    put('Pelvis',hq,P);for(const[n,k]of[['Spine',.3],['Spine1',.68],['Spine2',1]]){A1.copy(off[n]).applyQuaternion(hq);A2.copy(off[n]).applyQuaternion(q);Q.copy(hq).slerp(q,k);B[n].position.lerpVectors(A1,A2,k).add(P);B[n].quaternion.copy(Q).multiply(R[n])}
    put('Neck',q,P);Q.copy(q).slerp(b.head.quaternion,.45);B.Neck.quaternion.copy(Q).multiply(R.Neck);B.Head.position.copy(O.Head).sub(O.Neck).applyQuaternion(Q).add(B.Neck.position);B.Head.quaternion.copy(b.head.quaternion).multiply(R.Head);
    for(const[s,S]of[['R',SR],['L',SL]]){const c=s+'_Clavicle';put(c,q,P);A1.copy(X.copy(off[s+'_UpperArm']).sub(off[c])).applyQuaternion(q).normalize();A2.subVectors(S,B[c].position).normalize();Q.setFromUnitVectors(A1,A2);B[c].quaternion.premultiply(Q)}
    // 右臂：先估计前臂方向，定下手掌绕拍柄的角度，再把手腕接回前臂
    let w=H.clone(),e=ik(SR,w,l1,l2+.05,pr);const hr=B.R_Hand;for(let i=0;i<3;i++){X.subVectors(H,e);X.addScaledVector(dd,-X.dot(dd));if(X.lengthSq()<1e-6)X.copy(pr);X.normalize();Z.crossVectors(X,dd);m4.makeBasis(X,dd,Z).multiply(HB);hr.quaternion.setFromRotationMatrix(m4);w.copy(GC).applyQuaternion(hr.quaternion).negate().add(H);const t=w.clone();e=ik(SR,t,l1,l2,pr);b.gap=t.distanceTo(w)}
    hr.position.copy(w);let pb=bend(SR,e,w,pr).clone();aim('R_UpperArm',SR,e,pb);aim('R_Forearm',e,w,pb,Math.min(1.2,e.distanceTo(w)/l2));
    // 前臂跟着手掌转一半
    A1.copy(ez).applyQuaternion(hr.quaternion);A2.copy(A1).applyQuaternion(Q.copy(B.R_Forearm.quaternion).invert());const tw=clamp(Math.atan2(-A2.y,A2.z),-1.8,1.8)*.5;B.R_Forearm.quaternion.multiply(Q.setFromAxisAngle(V(1,0,0),tw));
    if(!!hold!==pinched){pinched=!!hold;(pinched?pinch:relax)()}
    if(hold){X.subVectors(hold,SL).setY(0).normalize();X.x-=.5;X.y=-.1;X.normalize();Y.set(0,-1,0).addScaledVector(X,X.y).normalize();Z.crossVectors(X,Y);const L=B.L_Hand;L.quaternion.setFromRotationMatrix(m4.makeBasis(X,Y,Z)); // 掌心朝下，球头垂在下面
      L.position.set(0,0,0);L.updateMatrixWorld(true);const iv=m4.copy(L.matrixWorld).invert(),tip=(n,l)=>B[n].localToWorld(V(l,0,0)).applyMatrix4(iv);PT.addVectors(tip('L_Finger12',.022),tip('L_Finger02',.024)).multiplyScalar(.5).applyQuaternion(L.quaternion);
      LH.copy(hold).addScaledVector(UP,b.bs*.062).addScaledVector(X,-b.bs*.016).sub(PT)}
    w=LH.clone();e=ik(SL,w,l1,l2,pl);pb=bend(SL,e,w,pl).clone();aim('L_UpperArm',SL,e,pb);aim('L_Forearm',e,w,pb);B.L_Hand.position.copy(w);if(!hold)B.L_Hand.quaternion.copy(B.L_Forearm.quaternion).multiply(Q.copy(R.L_Forearm).invert()).multiply(R.L_Hand);
    b.legs.forEach((l,i)=>{const s=i?'L':'R',f=l.f;A1.set(0,-l.a.scale.y/2,0).applyQuaternion(l.a.quaternion);const a=l.a.position.clone().add(A1),k=l.k.position,n=l.b.position.clone().add(A1.set(0,l.b.scale.y/2,0).applyQuaternion(l.b.quaternion)),kd=V(0,0,1).applyQuaternion(f.quaternion).add(V(0,.1,0)),pk=bend(a,k,n,V().subVectors(k,a).add(V().subVectors(k,n)).normalize().multiplyScalar(a.distanceTo(n)<.84?1:0).addScaledVector(kd,.05)).clone();
      aim(s+'_Thigh',a,k,pk,k1);aim(s+'_Calf',k,n,pk,k2*Math.min(1.1,k.distanceTo(n)/.43));const ft=s+'_Foot';B[ft].position.copy(n);B[ft].quaternion.copy(f.quaternion).multiply(Q.setFromAxisAngle(UP,i?-.26:.26)).multiply(R[ft]);const pd=pads[i];pd.position.copy(V(0,0,.045).applyQuaternion(f.quaternion).add(n)).setY(.013);pd.material.opacity=.75*clamp(1-(n.y-b.mt.ank)/.12,0,1);const t=B[s+'_Toe0'];t.quaternion.copy(t.userData.q).multiply(Q.setFromAxisAngle(ez,-Math.max(0,f.rotation.x)*.7))})};
  return b}
