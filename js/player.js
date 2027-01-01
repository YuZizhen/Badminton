/* 自己：第一人称的双手、球拍和挥拍动作 */
// 自己：手臂和球拍（挂在镜头上）
const vm=new THREE.Group();cam.add(vm);
// Blender meshes in local space. The forearms stretch between the animated elbows and wrists.
const detailed={};
// 右手和前臂是一整块网格（models/hand.js）：手指固定在拍柄上，前臂绕手腕转向手肘。
const wristPivot=V(...handMesh.wrist),foreDir=V(...handMesh.fore),DOWN=V(0,-1,0);
const wristAxis=V(...handMesh.axis).negate(),WRIST_MAX=.68,gripShapes=[]; // 手腕最多弯约 40 度
function rigRightHand(geo,material,parent){
  const palm=new THREE.Bone(),forearm=new THREE.Bone();
  forearm.position.copy(wristPivot);forearm.quaternion.setFromUnitVectors(DOWN,foreDir);palm.add(forearm);
  const pos=geo.attributes.position,ids=[],weights=[],v=V();
  for(let i=0;i<pos.count;i++){
    const t=clamp((v.fromBufferAttribute(pos,i).sub(wristPivot).dot(foreDir)+.028)/.075,0,1),w=t*t*(3-2*t);
    ids.push(0,1,0,0);weights.push(1-w,w,0,0)
  }
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));
  geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  const skin=material.clone();skin.skinning=skin.morphTargets=skin.morphNormals=true;skin.roughness=.63;
  const mesh=new THREE.SkinnedMesh(geo,skin);
  mesh.add(palm);palm.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton([palm,forearm]));
  mesh.frustumCulled=false;
  parent.add(mesh);parent.userData.forearm=forearm;gripShapes.push(mesh)
}
// 发球的左手（models/hand-left.js）：X 指尖，Y 手背，Z 拇指一侧，手腕在原点；形态 0 捏球，1 松开
const serveShapes=[];
function rigServeHand(geo,material,parent){
  const palm=new THREE.Bone(),fore=new THREE.Bone(),pos=geo.attributes.position,ids=[],w=[];palm.add(fore);
  for(let i=0;i<pos.count;i++){const t=clamp((.028-pos.getX(i))/.075,0,1),k=t*t*(3-2*t);ids.push(0,1,0,0);w.push(1-k,k,0,0)}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ids,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(w,4));
  const skin=material.clone();skin.skinning=skin.morphTargets=skin.morphNormals=true;skin.roughness=.63;
  const mesh=new THREE.SkinnedMesh(geo,skin);mesh.add(palm);palm.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton([palm,fore]));mesh.frustumCulled=false;
  parent.add(mesh);parent.userData.forearm=fore;serveShapes.push(mesh)
}
function loadPlayer(parent){
  const [palette,data]=window.playerMeshes,parts={},materials={};
  function unpack(s,T){ // ~ 开头的由 models/pack.py 打包过：每个轴分开，只记和上一个顶点的差
    const zip=s[0]==='~',b=Uint8Array.from(atob(zip?s.slice(1):s),c=>c.charCodeAt(0));if(!zip)return new T(b.buffer);
    const two=T.BYTES_PER_ELEMENT===2,n=two?b.length/2:b.length,rows=n/3,out=new T(n);
    for(let k=0;k<3;k++)for(let r=0,i=k*rows,v=0;r<rows;r++,i++){if(two){const z=b[i]|b[i+n]<<8;v+=z>>1^-(z&1)}else v+=b[i];out[r*3+k]=v}
    return out}
  for(const [part,key,xyz,norm,tint,idx,bpos,bnorm] of data.filter(d=>d[0]!=='grip').concat(handMesh.parts,handLeft.parts)){
    const group=parts[part]??=new THREE.Group();
    const geo=new THREE.BufferGeometry(),pos=Float32Array.from(unpack(xyz,Int16Array),v=>v/40000);
    if(part==='arm'||part==='larm')for(let j=1;j<pos.length;j+=3)pos[j]/=.36;
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    geo.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(unpack(norm,Int8Array),n=>n/127),3));
    if(tint)geo.setAttribute('color',new THREE.BufferAttribute(unpack(tint,Uint8Array),3,true));
    geo.setIndex(new THREE.BufferAttribute(unpack(idx,Uint16Array),1));
    if(part==='left'){ // 模型里是右手的形状，左右镜像成真正的左手：手背朝自己时拇指在右
      const P=geo.attributes.position.array,Q=geo.attributes.normal.array,I=geo.index.array;
      for(let j=0;j<P.length;j+=3){P[j]*=-1;Q[j]*=-1}
      for(let j=0;j<I.length;j+=3){const k=I[j+1];I[j+1]=I[j+2];I[j+2]=k}
    }
    if(bpos){ // 反手握拍：同一套顶点的第二个形状
      geo.morphAttributes.position=[new THREE.BufferAttribute(Float32Array.from(unpack(bpos,Int16Array),v=>v/40000),3)];
      geo.morphAttributes.normal=[new THREE.BufferAttribute(Float32Array.from(unpack(bnorm,Int8Array),v=>v/127),3)]
    }
    if(part.startsWith('hair')||['face','spectator','pants','spectatorHair','spectatorHead','elbows'].includes(part)){
      detailed[part]=geo;
      if(part.startsWith("hair")){
        const uv=[];
        for(let i=0;i<pos.length;i+=3)uv.push(Math.atan2(pos[i],pos[i+2])/6.283+.5,pos[i+1]*6);
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      }
      if(part==='face'){
        const uv=[];
        for(let j=0;j<pos.length/3;j++)uv.push(.5+pos[3*j]/.256,.5+pos[3*j+1]/.256);
        geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
      }
      continue
    }
    const [hex,roughness,metalness]=palette[key];
    const mat=materials[key]??=M(parseInt(hex,16),{roughness,metalness,vertexColors:!!tint,side:THREE.DoubleSide});
    if(key==='skin'||key==='knit'){
      const uv=[];
      for(let i=0;i<pos.length;i+=3){
        const y=part==='arm'||part==='larm'?pos[i+1]*.36:pos[i+1];
        uv.push((pos[i]+pos[i+2]*.56)*7,y*7)
      }
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      grain.wrapT=grain.wrapS=THREE.RepeatWrapping;
      mat.bumpMap=grain;mat.bumpScale=key==='skin'?.000052:.00019
    }
    if(key==='skin')mat.emissive.copy(C(0x231109));
    if(part==="grip"&&key==="skin")rigRightHand(geo,mat,group);
    else if(part==='lserve'&&key==='skin')rigServeHand(geo,mat,group);
    else{if(bpos)mat.morphTargets=mat.morphNormals=true;const o=add(geo,mat,0,0,0,group);if(bpos){o.updateMorphTargets();(part==='lserve'?serveShapes:gripShapes).push(o)}}
  }
  // Use filtered strings at playing distance to avoid subpixel flicker.

  const bed=new THREE.ShapeGeometry(new THREE.Shape(ovalPts(.102,.127).map(a=>new THREE.Vector2(...a))));
  const xy=bed.attributes.position;
  for(let i=0;i<xy.count;i++)bed.attributes.uv.setXY(i,xy.getX(i)/.218+.5,xy.getY(i)/.259+.5);
  add(bed,new THREE.MeshBasicMaterial({map:strT,transparent:true,depthWrite:false,side:2}),0,.465,0,parts.racket);
  // A slim dark wrist support covers the joint during the left hand raise.
  const wrap=parts.band.clone();
  wrap.scale.set(1.01,.55,1.06);
  wrap.children.forEach(o=>o.material=o.material===materials.knit?materials.rubber:materials.trim);
  parts.larm.add(wrap);wrap.position.y=.443;
  // Hand, octagonal handle and frame share the same local axes in Blender.
  parts.racket.add(parts.grip);
  parent.add(parts.racket,parts.left,parts.larm,parts.lserve);
  delete window.playerMeshes;
  return parts
}
const {racket:mine,grip,left:lhand,larm,lserve}=loadPlayer(vm);
const SV={k:0,out:9,p:V(-.35,-.8,-.4),pin:V(.137,-.059,.038),off:V(),ax:V(.05,-1,-.1).normalize()}; // pin：指尖捏住的位置；ax：球头朝向；off：捏点到球头
{const X=V(.42,.3,-.86).normalize(),Z=V(.7,.65,.3).addScaledVector(X,-V(.7,.65,.3).dot(X)).normalize();lserve.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,V().crossVectors(Z,X),Z));
  const d=V(-.4,-.46,.8).normalize().applyQuaternion(lserve.quaternion.clone().invert());const o=X.clone().addScaledVector(SV.ax,-X.dot(SV.ax)).normalize();SV.off.copy(SV.ax).multiplyScalar(.068).addScaledVector(o,.03);lserve.userData.forearm.quaternion.setFromUnitVectors(V(-1,0,0),d)}
function serveHand(dt){ // 前臂从左下角伸进来，捏着球裙；球打出去以后松手、收回画面外
  const on=phase==='serveMe';if(on)SV.out=0;else SV.out+=dt;const live=on||SV.out<.5;lserve.visible=live;if(!live){SV.p.set(-.3,-.75,-.45);return}
  const tall=innerWidth<innerHeight,t=on||SV.out<.12?V(tall?-.06:-.1,tall?-.44:-.37,tall?-.66:-.62):V(-.34,-.75,-.45);SV.p.lerp(t,1-Math.exp(-dt*(on?14:9)));
  lserve.position.copy(SV.p).sub(tmp.copy(SV.pin).applyQuaternion(lserve.quaternion).add(SV.off));
  SV.k=mix(SV.k,on?0:1,1-Math.exp(-dt*(on?30:22)));for(const o of serveShapes)o.morphTargetInfluences[0]=SV.k;
  if(on){cam.updateMatrixWorld(true);ball.p.copy(cam.localToWorld(SV.p.clone()));ball.v.copy(SV.ax).applyQuaternion(cam.quaternion)}}
vm.traverse(o=>o.castShadow=false);const meS=blob(.8);meS.material.opacity=.4;
const REST={h:V(.238,-.128,-.54),r:V(.218,.259,-.825)};
const hand=REST.h.clone(),head=REST.r.clone(),lpos=V(-.4,-.8,-.4);

/* ---------- 挥拍动作 ---------- */
let bhK=0,bhRoll=.2,bhW=null; // bhW：头顶反手出手那一刻的手和拍，从这里加速甩到击球点
function arms(dt,inc,l){ // 球拍先收在画面外，再劈进来
  let H=REST.h.clone(),R=REST.r.clone(),rate=11,LP=V(-.45,-.85,-.4);H.y+=Math.sin(bob*.5)*.01;
  if(innerWidth<innerHeight){
    const inset=clamp((.84-innerWidth/innerHeight)*.343,0,.157);
    H.x-=inset;R.x-=inset*1.16;H.y-=.038;R.y-=.068
  }
  // Live rallies: keep the racket below the field of view until the shuttle approaches.
  const narrow=innerWidth<innerHeight;
  if(phase==='rally'){
    H.set(narrow?.149:.266,-.56,-.37);
    R.set(narrow?.209:.345,-.76,-.78);
    rate=13
  }
  if(phase==='serveMe'){H.set(.29,-.36,-.46);R.set(.08,-.47,-.8);}
  const bh=me.side<0&&(inc&&l<(me.high?.95:.55)||me.sw<(me.high&&me.kind==='smash'?.62:.5))&&phase!=='serveMe';bhK=mix(bhK,bh?1:0,1-Math.exp(-dt*(bh?16:7)));
  if(inc&&me.high&&bh&&l>=.55&&l<.95){H.set(-.34,-.34,-.02);R.set(-.8,-.42,.12);rate=10} // 头顶反手：转身时球拍从身前低处收到左肩后，离开画面
  if(inc&&l<.55){rate=14;
    if(me.high&&bh){H.set(-.34,-.3,0);R.set(-.8,-.34,.2);rate=12; // 和正手一样，引拍时整支球拍在画面外，出手才甩进来
      if(me.pend){const rem=me.pend.t-ball.t;
        if(rem<=.1){ // 甩出：肘和手先走，拍头落在后面，最后一下子追上
          if(!bhW)bhW={h:hand.clone(),d:head.clone().sub(hand).normalize(),t:Math.max(rem,.02)};
          const u=clamp(1-rem/bhW.t,0,1),c=cam.worldToLocal(me.plan.c.clone()).clampLength(.62,1.02),D=V(-.06,.9,-.36).normalize();
          const d=bhW.d.clone().applyQuaternion(new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(bhW.d,D),u*u*u));
          H.copy(bhW.h).lerp(c.addScaledVector(D,-HEAD),u*(.5+.5*u));R.copy(H).addScaledVector(d,HEAD);rate=400}}}
    else if(me.high){H.set(.42,.12,.08);R.set(.55,.55,.28);if(l>.03){const c=cam.worldToLocal(me.plan.c.clone()).normalize();LP.set(-.2+c.x*.12,-.06+c.y*.12,-.52)}}
    else{
      // Lead with the wrist, then accelerate the head through the contact point.
      const t=clamp((.45-l/tw())/.42,0,1),lift=t*t*(3-2*t),reach=lift*lift;
      const side=bh?-1:1,wide=narrow?.165:.315;
      H.lerp(V(side*wide,-.206,-.59),lift);
      R.lerp(V(side*(wide+(narrow?.145:.26)),.045,-.84),lift);
      const target=cam.worldToLocal(me.plan.c.clone()).clampLength(.62,1.02);
      const axis=(bh?V(-.72,.3,-.55):V(-.12,.42,-.8)).normalize();
      H.lerp(target.clone().addScaledVector(axis,-HEAD),reach*.86);
      R.lerp(target,reach*.81);
      rate=18+reach*29
    }}
  if(!me.pend)bhW=null;
  const heavy=bh&&me.high&&me.kind==='smash';
  if(me.sw<(heavy?.62:.5)){const c=cam.worldToLocal(me.c.clone());const T=me.sw;
    if(T<=.05||freeze>0){c.clampLength(.62,1.02);const D=bh?(me.high?V(-.06,.9,-.36):V(-.72,.3,-.55)):me.high?V(-.22,.86,-.42):V(-.12,.42,-.8);D.normalize();R=c.clone();H=c.clone().addScaledVector(D,-HEAD);rate=400}
    else if(!me.high&&me.kind!=='whiff'&&rally>1&&T<.44&&!(inc&&l<.4)){
      const s=bh?-1:1,w=narrow?.128:.204;
      const t=clamp((T-.07)/.365,0,1),down=t*t*(3-2*t);
      const punch=me.kind==='net'?.48:1;
      H.set(s*w*(1+.32*down),mix(-.18,-.59,down),mix(-.63,-.37,down));
      R.set(s*(w+.14+down*.05),mix(.11*punch,-.73,down),mix(-.98,-.8,down));
      rate=23
    }
    else if(heavy&&!(inc&&l<.4)){ // 反手杀球收拍：先快后慢甩到右侧，停一下再放下
      const a=clamp((T-.05)/.27,0,1),k=1-(1-a)**3,s=clamp((T-.26)/.22,0,1);
      H.set(mix(.1,.27,k),mix(.02,-.13,k)-.05*s,mix(-.57,-.54,k));R.set(mix(.1,.62,k),mix(.42,.1,k)-.12*s,mix(-.82,-.72,k));rate=T<.48?26:7}
    else if(T<.2){const k=(T-.045)/.155;
      if(bh){if(me.kind==='net'){H.set(-.16,-.26,-.54);R.set(-.36,-.14,-.95);rate=9}
        else if(me.high){H.set(mix(.1,.24,k),mix(.0,-.08,k),-.56);R.set(mix(.12,.54,k),mix(.42,.24,k),mix(-.8,-.76,k));rate=30} // 前臂外旋，拍头从头顶甩向右侧
        else{H.set(mix(-.18,.1,k),mix(-.2,-.1,k),-.52);R.set(mix(-.3,.5,k),mix(-.02,.2,k),mix(-.97,-.72,k));rate=30}}
      else if(me.kind==='net'){H.set(.2,-.28,-.56);R.set(.25,-.2,-1.02);rate=9}
      else if(me.kind==='slice'){H.set(mix(.24,.2,k),mix(-.02,-.17,k),-.6);R.set(mix(.12,.02,k),mix(.38,.12,k),mix(-.86,-1,k));rate=22} // 劈吊：手腕一切就收，拍头不往下砸
      else if(me.high){H.set(mix(.24,.13,k),mix(-.02,-.25,k),-.6);R.set(mix(.1,-.2,k),mix(.36,-.12,k),mix(-.86,-.92,k));rate=34} // 随挥：拍头压向左前方，前臂、手、球拍接近一条线
      else{H.set(mix(.2,-.02,k),mix(-.2,.05,k),-.55);R.set(mix(.1,-.3,k),mix(-.05,.42,k),-.8);rate=30}}
    else rate=me.kind==='net'?6:8}
  const k=1-Math.exp(-dt*rate);hand.lerp(H,k);head.lerp(R,k);tmp.subVectors(head,hand).setLength(HEAD);const hp=hand.clone().add(tmp);
  poseRacket(mine,hand,hp);
  // Forehand ready: the player sees the back of the right hand and the left-facing string bed.
  // Roll around the shaft without displacing the contact point.
  const ready=(1-bhK)*clamp((me.sw-.13)/.29,0,1)*(inc?clamp((l-.05)/.27,0,1):1);
  const roll=ready*ready*(3-2*ready);
  // 反手换握：球拍在手里翻面，手背朝向对面，拇指移到小斜棱上
  // 后场反手人是侧转的：虎口朝自己，手背先朝上、再甩向对面
  bhRoll=mix(bhRoll,me.high&&bh?(me.sw<.5?mix(1.35,.75,clamp((me.sw-.05)/.25,0,1)):1.35):.2,1-Math.exp(-dt*14));
  const cut=me.kind==='slice'&&me.sw<.34?(1-clamp((me.sw-.12)/.22,0,1)):0;
  mine.rotateY(-Math.PI*(1-bhK)-bhRoll*bhK+.72*roll+cut*(me.side<0?-.75:.75));
  for(const o of gripShapes)o.morphTargetInfluences[0]=bhK;
  const wrist=wristPivot.clone().applyQuaternion(grip.quaternion).applyQuaternion(mine.quaternion).add(hand);
  const el=V(hand.x*.55+.2,hand.y-.33,hand.z*.45+.12).lerp(V(hand.x*.4+.4,hand.y*.5-.42,hand.z*.3+.12),bhK);
  if(phase!=='serveMe')el.lerp(V(.14,-.245,.193).add(wrist),roll);
  if(bh&&me.high&&inc)el.lerp(V(hand.x+.4,hand.y-.13,hand.z+.16),clamp((.6-l)/.12,0,1)*bhK); // 反手引拍时抬肘，前臂和球拍接近一条线
  const bone=grip.userData.forearm;
  const local=el.sub(wrist).applyQuaternion(mine.quaternion.clone().invert()).applyQuaternion(grip.quaternion.clone().invert());
  // 手腕弯不过去的部分，由前臂和手肘的位置来补
  const reach=Math.max(.42,local.length()),bend=local.angleTo(wristAxis);
  local.normalize();
  if(bend>WRIST_MAX){const axis=V().crossVectors(wristAxis,local).normalize();local.copy(wristAxis).applyAxisAngle(axis,WRIST_MAX)};
  bone.scale.y=reach/.355;
  bone.quaternion.setFromUnitVectors(V(0,-1,0),local.normalize());
  serveHand(dt);
  lpos.lerp(LP,1-Math.exp(-dt*(me.sw<.2?20:12)));lhand.position.copy(lpos);lhand.rotation.set(-.35,.3,-.25);span(larm,V(lpos.x-.16,lpos.y-.34,lpos.z+.22),V(0,-.035,-.006).applyQuaternion(lhand.quaternion).add(lpos));
}
