/* 基础：小工具、球场尺寸、球的飞行计算 */
const $=i=>document.getElementById(i),V=(x,y,z)=>new THREE.Vector3(x,y,z),clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a,b)=>a+Math.random()*(b-a),mix=(a,b,k)=>a+(b-a)*k;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W=2.59,L=6.7,NET=1.55;

/* ---------- 球的飞行：重力 + 平方空气阻力（终端速度约 6.7 m/s） ---------- */
const G=9.81,K=.218,DT=1/120;
function fly(p,v,rec){ // 模拟到落地；rec 为 true 时记录轨迹
  let x=p.x,y=p.y,z=p.z,a=v.x,b=v.y,c=v.z,t=0,netY=null,hit=false,peak=y;const pts=rec?[[x,y,z]]:null;
  while(y>.03&&t<6){
    const s=Math.hypot(a,b,c),oz=z;
    a-=K*s*a*DT;b-=(G+K*s*b)*DT;c-=K*s*c*DT;
    x+=a*DT;y+=b*DT;z+=c*DT;t+=DT;if(y>peak)peak=y;
    if(oz*z<=0&&netY===null&&oz!==0){netY=y;if(rec&&y<NET&&Math.abs(x)<3.05){hit=true;z=Math.sign(oz)*.06;c=Math.sign(oz)*.35;a*=.08;b=Math.min(0,b*.1)}}
    if(rec)pts.push([x,y,z]);
  }
  return{x,z,t,netY,pts,hit,peak,T:t};
}
const dirv=(p,tx,tz,el,sp)=>{const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz)||1,h=Math.cos(el)*sp;return V(dx/d*h,Math.sin(el)*sp,dz/d*h)};
function arc(p,tx,tz,el,margin){ // 固定仰角求球速；过不了网就抬高仰角
  const want=Math.hypot(tx-p.x,tz-p.z);let v;
  for(;el<1.35;el+=.07){let lo=1,hi=130;
    for(let i=0;i<18;i++){const m=(lo+hi)/2,r=fly(p,dirv(p,tx,tz,el,m));Math.hypot(r.x-p.x,r.z-p.z)<want?lo=m:hi=m}
    v=dirv(p,tx,tz,el,hi);const r=fly(p,v);if(r.netY!==null&&r.netY>NET+margin)break}
  return v}
function flat(p,tx,tz,sp){ // 固定球速求角度，用于杀球
  const s=Math.sign(tz);let v;
  for(let far=Math.abs(tz);far<6.5;far+=.25){let lo=-1.2,hi=.3;
    for(let i=0;i<16;i++){const m=(lo+hi)/2,r=fly(p,dirv(p,tx,s*far,m,sp));Math.hypot(r.x-p.x,r.z-p.z)<Math.hypot(tx-p.x,s*far-p.z)?lo=m:hi=m}
    v=dirv(p,tx,s*far,hi,sp);const r=fly(p,v);if(r.netY!==null&&r.netY>NET+.05)break}
  return v}
