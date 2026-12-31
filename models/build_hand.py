# 右手 + 前臂（握拍）。Blender 5.x: blender --background --factory-startup --python models/build_hand.py
# 需要 scikit-image（只用它的 marching cubes）。输出 hand.js（游戏读取）和 hand.blend（可以手动改）。
# 单位毫米。建模坐标：X 向右，Y 沿拍柄指向拍头，Z 朝向玩家的眼睛；拍柄中心线是 Y 轴。
import bpy, base64, json, math
import numpy as np
from pathlib import Path
from skimage.measure import marching_cubes
out=Path(__file__).resolve().parent
A=lambda *v:np.array(v,dtype=np.float32)
def smin(a,b,k):
 h=np.maximum(k-np.abs(a-b),0)/k
 return np.minimum(a,b)-h*h*k*.25
def cone(p,a,b,ra,rb):
 a,b=A(*a),A(*b);d=b-a;t=np.clip(((p-a)@d)/(d@d),0,1)
 return np.linalg.norm(p-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def egg(p,c,axes,r):
 q=(p-A(*c))@np.array(axes,dtype=np.float32).T
 r=A(*r);k0=np.linalg.norm(q/r,axis=-1);k1=np.linalg.norm(q/(r*r),axis=-1)
 return k0*(k0-1)/np.maximum(k1,1e-5)
def frame(y,x): # 以 y 为长轴的正交基
 y=np.array(y,float);y/=np.linalg.norm(y);x=np.array(x,float);x-=y*(x@y);x/=np.linalg.norm(x)
 return [x,y,np.cross(x,y)]
def chain(p,pts,k=5):
 d=None
 for a,b in zip(pts,pts[1:]):
  c=cone(p,a[:3],b[:3],a[3],b[3]);d=c if d is None else smin(d,c,k)
 return d
# ---- 关节 ----
WRIST=(41,-90,20)
KN=[(27,-1,24),(45,-10,13),(53,-28,-2),(52,-47,-14)]           # 食、中、无名、小指掌指关节
FINGERS=[
 [(27,-1,24,10.6),(29,20,18,9.4),(25,37,3,9.6),(17,42,-14,8.6),(3,42,-25,8.5),(-11,38,-25,7.6),(-17,36,-22,6.6)],
 [(45,-10,13,11),(46,0,-8,9.8),(38,5,-25,9.9),(20,6,-31,8.8),(3,5,-28,8.7),(-13,2,-25,7.8),(-21,0,-17,6.8)],
 [(53,-28,-2,10.4),(49,-20,-20,9.3),(37,-15,-32,9.5),(19,-14,-32,8.5),(3,-15,-28,8.3),(-13,-18,-24,7.5),(-21,-19,-15,6.5)],
 [(52,-47,-14,9.4),(46,-40,-28,8.2),(34,-35,-35,8.3),(19,-34,-31,7.4),(6,-35,-27,7.3),(-8,-37,-24,6.6),(-16,-38,-19,5.8)]]
WEB=(-2,-34,21)
THUMB=[(22,-68,22,13),(-3,-37,22,12),(-18,-14,17,9.9),(-23.5,-4,13,10.2),(-24.5,10,7,9.2),(-23.5,19,4,7.4)]
# 反手握拍：拇指伸直，指腹按在拍柄的小斜棱上；食指收低一点，掌心留空
KN_B=[(30,-4,24),(48,-11,13),(55,-28,-2),(54,-47,-14)]
FINGERS_B=[[(30,-4,24,10.6),(34,14,14,9.4),(30,26,0,9.6),(20,29,-16,8.6),(5,29,-27,8.5),(-10,26,-26,7.6),(-17,25,-22,6.6)]]+[
 [(k[0],k[1],k[2],f[0][3]),(f[1][0]+2.5,*f[1][1:])]+[(a+1,b,c-1,q) for a,b,c,q in f[2:]] for k,f in zip(KN_B[1:],FINGERS[1:])]
WEB_B=(5,-35,25)
THUMB_B=[(24,-68,23,13),(2,-39,27,12),(-9.5,-13,25,9.9),(-13,-1,23.2,10),(-15.8,16,21,9.2),(-16.5,26,19.6,7.4)]
FORE=np.array([.42,-.88,-.22]);FORE/=np.linalg.norm(FORE)         # 前臂方向
def forearm(p):
 q=p-A(*WRIST);X,Y,Z=frame(FORE,(.8,.38,.42));t=q@A(*Y)
 back=np.maximum(8-t,0)*.75;u,v=q@A(*X),q@A(*Z);s=np.clip(t/330,0,1)
 bump=lambda c,w:np.exp(-((s-c)/w)**2)
 a=23.5+21*s**1.05*(1-.16*s)+5*bump(.62,.25);b=17+25*s**1.0*(1-.14*s)+3*bump(.6,.25)
 n=np.sqrt((u/a)**2+(v/b)**2+(back/20)**2);r=np.sqrt(u*u+v*v+back*back)
 d=np.where(n>1e-4,r-r/np.maximum(n,1e-4),-b)
 return np.maximum(d*.9,t-345)
def body(p,back=False):
 kn,fingers,thumb,web=(KN_B,FINGERS_B,THUMB_B,WEB_B) if back else (KN,FINGERS,THUMB,WEB)
 w=A(*WRIST);palm=None
 for (k,r) in zip(kn,(13.5,13.8,13,11.5)):
  k=A(*k);d=cone(p,tuple(w+(k-w)*.2),tuple(k+np.array([-3,-3,-5])*.6),9.5,r);palm=d if palm is None else smin(palm,d,15)
 # 掌根、大鱼际、虎口
 palm=smin(palm,egg(p,(20,-52,14),frame((-.62,.78,.05),(1,0,0)),(17,34,16)),16)
 palm=smin(palm,egg(p,(48,-66,-4),frame((.1,.95,-.25),(1,0,0)),(13,28,14)),14)
 palm=smin(palm,cone(p,web,tuple(A(*kn[0])+A(-3,-13,-2)),8,9),14)
 palm=smin(palm,forearm(p),22)
 th=chain(p,thumb,6);palm=smin(palm,th,11)
 fs=[chain(p,f,5) for f in fingers]
 # 相邻手指只留浅缝，指根和手掌圆滑相接
 g=fs[0]
 for f in fs[1:]:g=smin(g,f,2.2)
 d=smin(palm,g,10)
 # 指节骨点和手背肌腱
 for k,r in zip(kn,(7.2,8,7.2,6.2)):
  k=A(*k);o=k+np.array([.55,.25,.75])*5.2
  d=smin(d,np.linalg.norm(p-o,axis=-1)-r*.86,9)
  d=smin(d,cone(p,tuple(w+(o-w)*.25+np.array([.5,0,.8])*7),tuple(o),3,3.6)+.2,6)
 # 尺骨头
 d=smin(d,np.linalg.norm(p-(w+np.array([19,-12,1])),axis=-1)-6.5,14)
 return d
def grid(lo,hi,h):
 ax=[np.arange(a,b,h,dtype=np.float32) for a,b in zip(lo,hi)];n=[len(a) for a in ax];f=np.empty(n,np.float32)
 for i in range(0,n[0],24):
  g=np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1);f[i:i+24]=body(g)
 return f
H=1.7;end=np.array(WRIST)+FORE*350
lo=np.minimum(A(-48,-120,-60),end-60);hi=np.maximum(A(88,62,62),end+60)
v,f,_,_=marching_cubes(grid(lo,hi,H),0,spacing=(H,)*3);v=v+lo
def sdf(p,back=False):return body(np.asarray(p,np.float32),back)
def grad(p,back=False):
 e=.6;return np.stack([(sdf(p+np.eye(3)[i]*e,back)-sdf(p-np.eye(3)[i]*e,back)) for i in range(3)],-1)
# ---- Blender：减面、平滑 ----
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.unit_settings.scale_length=.001
def obj(name,v,f,color,rough):
 me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]);me.validate()
 o=bpy.data.objects.new(name,me);S.collection.objects.link(o);m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.roughness=rough;me.materials.append(m)
 for q in me.polygons:q.use_smooth=True
 return o
ob=obj('hand',v,f[:,::-1],(.72,.35,.2),.6)
bpy.context.view_layer.objects.active=ob
m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,17000/len(f));bpy.ops.object.modifier_apply(modifier='d')
def tri(o):
 me=o.data;me.calc_loop_triangles();p=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',p);t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);return p.reshape(-1,3),t.reshape(-1,3)
P,T=tri(ob);N=grad(P);N/=np.linalg.norm(N,axis=1)[:,None]
n0=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
if (n0*N[T[:,0]]).sum()<0:T=T[:,::-1]
# ---- 反手手型：同一套顶点，先跟着各节骨头走，再贴到反手的表面上 ----
def turn(a,b): # 把方向 a 转到 b 的旋转矩阵
 a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
segs=[]
w0=np.array(WRIST,float)
for a,b,q in zip(KN,KN_B,(13.5,13.8,13,11.5)):segs.append((w0,np.array(a,float),w0,np.array(b,float),q))
for F,G_ in [*zip(FINGERS,FINGERS_B),(THUMB,THUMB_B)]:
 for i in range(len(F)-1):segs.append((np.array(F[i][:3],float),np.array(F[i+1][:3],float),np.array(G_[i][:3],float),np.array(G_[i+1][:3],float),(F[i][3]+F[i+1][3])/2))
def follow(P):
 W=np.zeros(len(P));Q=np.zeros_like(P,dtype=float)
 for a,b,c,d,q in segs:
  u=b-a;s=np.clip(((P-a)@u)/(u@u),0,1);dist=np.linalg.norm(P-a-s[:,None]*u,axis=1)-q
  w=np.exp(-np.clip(dist,-3,40)/1.6);Q+=w[:,None]*(c+s[:,None]*(d-c)+(P-a-s[:,None]*u)@turn(u,d-c).T);W+=w
 w=np.where((P-w0)@FORE>0,np.exp(((P-w0)@FORE).clip(0,40)/3),0);Q+=w[:,None]*P;W+=w
 return Q/W[:,None]
PB=follow(P)
for _ in range(12):
 g=grad(PB,True);g/=np.maximum(1e-6,np.linalg.norm(g,axis=1))[:,None];PB=PB-g*np.clip(sdf(PB,True),-3,3)[:,None]*.8
NB=grad(PB,True);NB/=np.linalg.norm(NB,axis=1)[:,None]
E=np.r_[T[:,:2],T[:,1:]];l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(PB[E[:,0]]-PB[E[:,1]],axis=1)
print('morph: residual',float(np.abs(sdf(PB,True)).max()),'stretch 99.9%',float(np.quantile(l1/np.maximum(l0,.3),.999)),'max move',float(np.linalg.norm(PB-P,axis=1).max()))
# ---- 肤色：缝隙变暗，指节和指尖偏红 ----
rgb=np.ones_like(P)
handle=lambda p:np.hypot(p[:,0]/.9,p[:,2])-17
ao=np.ones(len(P))
for s,w in ((3,.22),(8,.2),(16,.16)):
 q=P+N*s;occ=np.clip(1-np.minimum(sdf(q),np.where(q[:,1]>-110,handle(q),99))/s,0,1);ao-=w*occ
rgb*=ao[:,None]
def warm(c,r,k):
 g=np.exp(-(np.linalg.norm(P-np.array(c),axis=1)/r)**2)*k;rgb[:,1]*=1-g;rgb[:,2]*=1-g*1.1
for k in KN:warm(np.array(k)+[5,2,8],13,.13)
for F in FINGERS:warm(F[2][:3],11,.12);warm(F[-1][:3],12,.16)
warm(THUMB[2][:3],12,.1);warm(THUMB[-1][:3],13,.15)
rgb[:,1:]*=(.975+.025*np.sin(P[:,0]*.11+np.sin(P[:,1]*.05))*np.cos(P[:,2]*.13))[:,None]
rgb=np.clip(rgb*[.87,.80,.765],0,1)
# ---- 拇指指甲：贴在指背上的薄片 ----
def nail(thumb,up,back):
 a,b=np.array(thumb[-3][:3]),np.array(thumb[-1][:3]);ax=(b-a)/np.linalg.norm(b-a);up=np.array(up,float);up-=ax*(up@ax);up/=np.linalg.norm(up);sd=np.cross(ax,up);nv=[];c=a+(b-a)*.74
 for i in range(11):
  t=i/10*2-1
  for j in range(11):
   u=j/10*2-1;w=6.3*(1-.12*t*t)*math.sqrt(max(0,1-abs(t)**5*.45))
   p=c+ax*(t*7.6-1.2*u*u*(1 if t>0 else -1)*abs(t))+sd*(u*w)+up*16
   for _ in range(14):p=p-up*float(sdf(p[None],back)[0])*.8
   nv.append(p+up*(.55*(1-max(abs(t),abs(u))**6)-.12))
 nv=np.array(nv);nf=np.array([q for i in range(10) for j in range(10) for q in ((i*11+j,i*11+j+1,(i+1)*11+j+1),(i*11+j,(i+1)*11+j+1,(i+1)*11+j))])
 if np.cross(nv[nf[90,1]]-nv[nf[90,0]],nv[nf[90,2]]-nv[nf[90,0]])@up<0:nf=nf[:,::-1]
 NN=np.zeros_like(nv)
 for q in nf:NN[q]+=np.cross(nv[q[1]]-nv[q[0]],nv[q[2]]-nv[q[0]])
 return nv,nf,NN/np.linalg.norm(NN,axis=1)[:,None]
nv,nf,NN=nail(THUMB,(-.55,.1,.83),False);nvB,_,NNB=nail(THUMB_B,(-.6,.05,.8),True)
na=obj('nail',nv,nf,(.75,.45,.36),.4)
for o,v in ((ob,PB),(na,nvB)): # Blender 里也能拖动 backhand 形态键看反手
 o.shape_key_add(name='forehand');o.shape_key_add(name='backhand').data.foreach_set('co',np.asarray(v,np.float32).ravel())
at=ob.data.color_attributes.new('skin','FLOAT_COLOR','POINT');at.data.foreach_set('color',np.c_[rgb,np.ones(len(P))].astype(np.float32).ravel())
# ---- 导出到球拍坐标：x=Z，y=Y，z=-X ----
G=lambda p:np.stack([p[:,2],p[:,1],-p[:,0]],-1)
LOW=A(0,-26,0) # 整只手沿拍柄往后移，掌根盖住柄尾
enc=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def pack(key,p,n,c,t,pb,nb):return ['grip',key,enc(np.round((G(p)+LOW)*40).astype('<i2')),enc(np.round(G(n)*127).astype('i1')),enc(np.round(c*255).astype('u1')) if c is not None else None,enc(t.astype('<u2')),enc(np.round((G(pb)+LOW)*40).astype('<i2')),enc(np.round(G(nb)*127).astype('i1'))]
assert len(P)<65536
axis=np.array(KN[1])*.5+np.array(KN[2])*.5-np.array(WRIST);axis=axis/np.linalg.norm(axis) # 手腕到指节的方向
j={'axis':[round(float(x),5) for x in G(axis[None])[0]],'wrist':[round(float(x)/1000,5) for x in G(np.array([WRIST]))[0]+LOW],'fore':[round(float(x),5) for x in G(FORE[None])[0]],'parts':[pack('skin',P,N,rgb,T,PB,NB),pack('nail',nv,NN,None,nf,nvB,NNB)]}
(out/'hand.js').write_text('window.handMesh='+json.dumps(j,separators=(',',':'))+';',encoding='utf8')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hand.blend'),compress=True)
print('hand',len(P),'verts',len(T),'tris')
