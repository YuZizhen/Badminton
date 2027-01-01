/* 画面基础：渲染器、画质、材质和建模工具 */
/* ---------- 画面：渲染器、材质、后期 ---------- */
const COARSE=matchMedia('(pointer:coarse)').matches;
const ren=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
ren.outputEncoding=THREE.sRGBEncoding;ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;
const sc=new THREE.Scene();sc.fog=new THREE.Fog(0,16,46);
const cam=new THREE.PerspectiveCamera(75,1,.06,90);sc.add(cam);cam.rotation.order='YXZ';
const C=c=>new THREE.Color(c).convertSRGBToLinear(); // 颜色统一在线性空间里算
const opt=o=>{o={...o};if(o.emissive!==undefined)o.emissive=C(o.emissive);return o};
const M=(c,o)=>new THREE.MeshStandardMaterial({color:C(c),roughness:.72,...opt(o)}),B=(c,o)=>new THREE.MeshBasicMaterial({color:C(c),...o});
const gloss=(c,o)=>new THREE.MeshPhysicalMaterial({color:C(c),roughness:.32,metalness:.25,clearcoat:1,clearcoatRoughness:.12,...opt(o)});
const lit=(c,k,o)=>{const m=B(c,o);m.color.multiplyScalar(k);return m}; // 自发光，k>1 会泛光
/* 画贴图。画完立刻把像素取出来自己保管：手机内存紧张时，浏览器可能清空画布，球场、广告牌就会变黑。
   万一画出来是空的就重画。f 不画东西的（大屏幕）留着画布，以后反复重画。 */
function tex(w,h,f,data){let c,t;const live=f.length===0;
  for(let n=0;n<3;n++){c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});f(g,w,h);if(live)break;
    const d=g.getImageData(0,0,w,h).data,q=Math.max(1,(w*h/9973|0))*4;let some=false;for(let i=3;i<d.length&&!some;i+=q)some=d[i]>0;
    if(some){t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat);t.flipY=true;t.generateMipmaps=true;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.unpackAlignment=4;t.needsUpdate=true;break}
    c.width=c.height=0}
  if(t)c.width=c.height=0;else t=new THREE.CanvasTexture(c);t.anisotropy=8;if(!data)t.encoding=THREE.sRGBEncoding;return t}
function add(g,m,x=0,y=0,z=0,p=sc){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(a,b,h,n=12)=>new THREE.CylinderGeometry(a,b,h,n),ball3=(r,n=16)=>new THREE.SphereGeometry(r,n,Math.ceil(n*.75));
const FONT='"PingFang SC","Microsoft YaHei",sans-serif';
const hemi=new THREE.HemisphereLight(0xffffff,0x445544,.4),sun=new THREE.DirectionalLight(0xffffff,1),rim=new THREE.DirectionalLight(0xffffff,.5);
sun.position.set(2.5,14,4.5);sun.castShadow=true;sun.shadow.mapSize.set(COARSE?1024:2048,COARSE?1024:2048);sun.shadow.radius=3;sun.shadow.normalBias=.02;sun.shadow.bias=-.0004;
Object.assign(sun.shadow.camera,{left:-5,right:5,top:9,bottom:-9,near:4,far:22});rim.position.set(-9,6,-10);sc.add(hemi,sun,rim);

// 画质 2：泛光 + 阴影；1：阴影；0：流畅
let qual=2,exposure=1,rt=null;const fsq=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),fsc=new THREE.Scene(),fcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);fsc.add(fsq);fsq.frustumCulled=false;
const pass=(u,f)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 v;uniform sampler2D a;'+f,depthTest:false,depthWrite:false,toneMapped:false});
const pBright=pass({a:{value:null},px:{value:new THREE.Vector2()}},'uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=min(texture2D(a,v+o*px).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.95,2.2,l),1.);}');
const pBlur=pass({a:{value:null},d:{value:new THREE.Vector2()}},'uniform vec2 d;void main(){vec3 c=texture2D(a,v).rgb*.227;c+=(texture2D(a,v+d*1.385).rgb+texture2D(a,v-d*1.385).rgb)*.316;c+=(texture2D(a,v+d*3.231).rgb+texture2D(a,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const pOut=pass({a:{value:null},b:{value:null},c:{value:null},e:{value:1}},`uniform sampler2D b,c;uniform float e;
vec3 fit(vec3 x){vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return a/b;}
void main(){vec3 x=texture2D(a,v).rgb+texture2D(b,v).rgb*.35+texture2D(c,v).rgb*.4;vec2 q=v-.5;x*=1.-dot(q,q)*.45;
x*=e/.6;x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=fit(x);x=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x;x=clamp(x,0.,1.);
gl_FragColor=vec4(mix(x*12.92,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x)),1.);}`);
const canHDR=ren.capabilities.isWebGL2&&!!ren.extensions.get('EXT_color_buffer_float');
function setQual(q){qual=q===2&&!canHDR?1:q;ren.toneMapping=qual===2?THREE.NoToneMapping:THREE.ACESFilmicToneMapping;ren.toneMappingExposure=exposure;
  ren.setPixelRatio(Math.min(devicePixelRatio,qual===2?2:qual?1.6:1.15));sun.castShadow=qual>0;for(const o of thin)o.count=qual?o.full:o.full*.45|0;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true});resize()}
function resize(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
  if(rt){for(const k in rt)rt[k].dispose();rt=null}if(qual<2)return;const s=ren.getDrawingBufferSize(new THREE.Vector2()),o={type:THREE.HalfFloatType,format:THREE.RGBAFormat},R=k=>new THREE.WebGLRenderTarget(Math.max(1,s.x/k|0),Math.max(1,s.y/k|0),{...o,depthBuffer:false});
  rt={m:new THREE.WebGLMultisampleRenderTarget(s.x,s.y,{...o,stencilBuffer:true}),a:R(4),b:R(4),c:R(14),d:R(14)}}
function run(m,to){fsq.material=m;ren.setRenderTarget(to);ren.render(fsc,fcam)}
function blur(a,b){for(const[f,t,x,y]of[[a,b,1,0],[b,a,0,1],[a,b,1,0],[b,a,0,1]]){pBlur.uniforms.a.value=f.texture;pBlur.uniforms.d.value.set(x/a.width,y/a.height);run(pBlur,t)}}
function draw(){if(!rt){ren.setRenderTarget(null);ren.render(sc,cam);return}
  ren.setRenderTarget(rt.m);ren.render(sc,cam);pBright.uniforms.a.value=rt.m.texture;pBright.uniforms.px.value.set(1/rt.m.width,1/rt.m.height);run(pBright,rt.a);blur(rt.a,rt.b);
  pBlur.uniforms.a.value=rt.a.texture;pBlur.uniforms.d.value.set(1/rt.a.width,0);run(pBlur,rt.c);blur(rt.c,rt.d);
  const u=pOut.uniforms;u.a.value=rt.m.texture;u.b.value=rt.a.texture;u.c.value=rt.c.texture;u.e.value=exposure;run(pOut,null)}

/* ---------- 建模工具 ---------- */
const UP=V(0,1,0),tmp=V(),tmp2=V(),q0=new THREE.Quaternion();
const lathe=(p,n=16)=>new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(a[1],a[0])),n);
function smooth(p,k=5){const c=new THREE.CatmullRomCurve3(p.map(a=>V(a[1],a[0],0)),false,'catmullrom',.5);return c.getPoints((p.length-1)*k).map(v=>[v.y,Math.max(0,v.x)])}
// 放样：每圈 [y, 半宽, 半厚, z 偏移, 方度]；正面 +z 对应贴图中央
function loft(rings,n=24,k=3){const P=[],U=[],I=[],R=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<k;j++){const g=m=>{const a=rings[Math.max(0,i-1)][m]||0,b=rings[i][m]||0,c=rings[i+1][m]||0,d=rings[Math.min(rings.length-1,i+2)][m]||0,t=j/k;return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)};R.push([0,1,2,3,4].map(g))}
  R.push([0,1,2,3,4].map(m=>rings[rings.length-1][m]||0));
  R.forEach((r,i)=>{for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,e=1-(r[4]||0)*.5,s=Math.sin(a),c=Math.cos(a);P.push(-Math.sign(s)*Math.abs(s)**e*Math.max(0,r[1]),r[0],-Math.sign(c)*Math.abs(c)**e*Math.max(0,r[2])+r[3]);U.push(j/n,i/(R.length-1))}});
  for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;I.push(a,a+1,b,a+1,b+1,b)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal;for(let i=0;i<R.length;i++){const a=i*(n+1),b=a+n,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;for(const q of[a,b])N.setXYZ(q,x/l,y/l,z/l)}return g}
// 肢体：单位长度，span 时沿长度拉伸
function limb(p,...parts){const g=new THREE.Group();p.add(g);for(const[prof,m]of parts){const o=new THREE.Mesh(lathe(smooth(prof).map(a=>[a[0]-.5,a[1]]),18),m);o.castShadow=true;o.frustumCulled=false;g.add(o)}return g}
function span(o,a,b){tmp.subVectors(b,a);const l=tmp.length()||.001;o.position.addVectors(a,b).multiplyScalar(.5);o.scale.set(1,l,1);o.quaternion.setFromUnitVectors(UP,tmp.divideScalar(l))}
function joint(a,b,l1,l2,bend){const d=V().subVectors(b,a);let l=d.length();if(l>l1+l2-.01){d.multiplyScalar((l1+l2-.01)/l);b.copy(a).add(d);l=l1+l2-.01}const h=Math.sqrt(Math.max(0,l1*l1-(l/2)**2));return a.clone().addScaledVector(d,.5).addScaledVector(bend,h)}
// 把一组静态物体按材质合并，减少绘制次数
function bake(src,to){src.updateMatrixWorld(true);const by=new Map();src.traverse(o=>{if(o.isMesh){if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)}});
  for(const[m,os]of by){const P=[],N=[],U=[],I=[];for(const o of os){const g=o.geometry.clone().applyMatrix4(o.matrixWorld),n=P.length/3,p=g.attributes;for(const[d,s]of[[P,p.position],[N,p.normal],[U,p.uv]])for(let i=0;i<s.array.length;i++)d.push(s.array[i]);if(g.index)for(let i=0;i<g.index.count;i++)I.push(n+g.index.getX(i));else for(let i=0;i<p.position.count;i++)I.push(n+i)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);const o=new THREE.Mesh(g,m);o.receiveShadow=true;to.add(o)}}
const glowT=tex(64,64,(g)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.25,'#ffffffaa');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64)});
const glow=(s,o=1,c=0xffffff)=>{const p=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:c,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));p.scale.set(s,s,1);return p};
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function feather(g,x,y,s,c){g.save();g.translate(x,y);g.rotate(.5);g.scale(s,s);g.fillStyle=c;g.beginPath();g.moveTo(0,.5);g.bezierCurveTo(-.34,.2,-.3,-.3,.04,-.55);g.bezierCurveTo(.3,-.25,.28,.2,0,.5);g.fill();g.globalCompositeOperation='destination-out';g.lineWidth=.035;g.beginPath();g.moveTo(0,.45);g.quadraticCurveTo(.04,0,.03,-.4);g.stroke();g.globalCompositeOperation='source-over';g.strokeStyle=c;g.lineWidth=.05;g.beginPath();g.moveTo(0,.48);g.lineTo(-.03,.72);g.stroke();g.restore()}
