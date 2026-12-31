# 左手 + 前臂（发球时捏住羽毛球）。用法同 build_hand.py，输出 hand-left.js 和 hand-left.blend。
# 单位毫米。手的坐标：X 指尖方向，Y 手背方向，Z 拇指一侧；手腕在原点。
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
# ---- 关节：HOLD 拇指和食指从两侧捏住球裙，OPEN 是松手后张开 ----
WRIST=(0,0,0);FORE=np.array([-1.,0,0])
KN=[(88,5,25),(92,8,5),(87,5,-14),(78,0,-31)]
F0=[[(88,5,25,10.6),(125,-10,22,9.4),(142,-34,18,8.4),(146,-54,16,6.9)],
 [(92,8,5,10.8),(133,-6,-2,9.5),(149,-32,-7,8.5),(146,-53,-9,7)],
 [(87,5,-14,10.3),(125,-5,-22,9),(143,-28,-28,8),(143,-48,-30,6.6)],
 [(78,0,-31,9.2),(108,-8,-41,8),(123,-25,-47,7.2),(125,-41,-49,5.9)]]
T0=[(24,-10,20,13.5),(60,-26,43,11.6),(97,-42,58,10),(116,-55,61,9.2),(127,-63,60,7.4)]
F1=[[(88,5,25,10.6),(128,-2,30,9.4),(150,-12,31,8.4),(168,-24,31,6.9)],
 [(92,8,5,10.8),(136,2,4,9.5),(161,-9,3,8.5),(180,-22,2,7)],
 [(87,5,-14,10.3),(128,0,-21,9),(152,-10,-25,8),(170,-22,-27,6.6)],
 [(78,0,-31,9.2),(109,-4,-42,8),(127,-12,-48,7.2),(141,-21,-51,5.9)]]
T1=[(24,-10,20,13.5),(56,-22,48,11.6),(85,-30,68,10),(101,-36,76,9.2),(111,-41,80,7.4)]
def forearm(p):
 q=p-A(*WRIST);X,Y,Z=frame(FORE,(0,0,1));t=q@A(*Y)
 back=np.maximum(8-t,0)*.75;u,v=q@A(*X),q@A(*Z);s=np.clip(t/330,0,1.15)
 bump=lambda c,w:np.exp(-((s-c)/w)**2)
 a=23.5+21*s**1.05*(1-.16*s)+5*bump(.62,.25);b=17+25*s**1.0*(1-.14*s)+3*bump(.6,.25)
 n=np.sqrt((u/a)**2+(v/b)**2+(back/20)**2);r=np.sqrt(u*u+v*v+back*back)
 d=np.where(n>1e-4,r-r/np.maximum(n,1e-4),-b)
 return np.maximum(d*.9,t-520)
def body(p,back=False):
 fingers,thumb=(F1,T1) if back else (F0,T0)
 w=A(*WRIST);palm=None
 for k,r in zip(KN,(12.5,13,12.4,11)):
  k=A(*k);d=cone(p,tuple(k*.2),tuple(k+A(-3,-4,0)),10,r);palm=d if palm is None else smin(palm,d,15)
 th=chain(p,thumb,6)
 palm=smin(palm,egg(p,(36,-13,24),frame((.8,-.3,.42),(0,0,1)),(15,30,14)),16)  # 大鱼际
 palm=smin(palm,egg(p,(38,-10,-21),frame((1,0,-.1),(0,0,1)),(12,32,13)),14)    # 小鱼际
 m=A(*thumb[1][:3]);palm=smin(palm,cone(p,tuple(m*.9+A(0,3,-8)),(78,-6,22),8,8.5),14) # 虎口
 palm=smin(palm,forearm(p),22);palm=smin(palm,th,11)
 fs=[chain(p,f,5) for f in fingers];g=fs[0]
 for f in fs[1:]:g=smin(g,f,2.2)
 d=smin(palm,g,10)
 for k,r in zip(KN,(7.2,8,7.2,6.2)): # 指节骨点和肌腱
  o=A(*k)+A(1,6,0);d=smin(d,np.linalg.norm(p-o,axis=-1)-r*.86,9);d=smin(d,cone(p,tuple(o*.25+A(0,8,0)),tuple(o),3,3.6)+.2,6)
 return smin(d,np.linalg.norm(p-A(-12,9,-19),axis=-1)-6.5,14)
def sdf(p,back=False):return body(np.asarray(p,np.float32),back)
def grad(p,back=False):
 e=.6;return np.stack([(sdf(p+np.eye(3)[i]*e,back)-sdf(p-np.eye(3)[i]*e,back)) for i in range(3)],-1)
H=1.7;lo,hi=A(-540,-90,-75),A(200,45,95)
ax=[np.arange(a,b,H,dtype=np.float32) for a,b in zip(lo,hi)];fld=np.empty([len(a) for a in ax],np.float32)
for i in range(0,len(ax[0]),24):fld[i:i+24]=body(np.stack(np.meshgrid(ax[0][i:i+24],ax[1],ax[2],indexing='ij'),-1))
v,f,_,_=marching_cubes(fld,0,spacing=(H,)*3);v=v+lo
# ---- Blender：减面、平滑 ----
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.unit_settings.scale_length=.001
def obj(name,v,f,color,rough):
 me=bpy.data.meshes.new(name);me.from_pydata([tuple(map(float,a)) for a in v],[],[tuple(map(int,a)) for a in f]);me.validate()
 o=bpy.data.objects.new(name,me);S.collection.objects.link(o);m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.roughness=rough;me.materials.append(m)
 for q in me.polygons:q.use_smooth=True
 return o
ob=obj('hand-left',v,f[:,::-1],(.72,.35,.2),.6)
bpy.context.view_layer.objects.active=ob
m=ob.modifiers.new('d','DECIMATE');m.ratio=min(1,15000/len(f));bpy.ops.object.modifier_apply(modifier='d')
def tri(o):
 me=o.data;me.calc_loop_triangles();p=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',p);t=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('vertices',t);return p.reshape(-1,3),t.reshape(-1,3)
P,T=tri(ob);N=grad(P);N/=np.linalg.norm(N,axis=1)[:,None]
n0=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
if (n0*N[T[:,0]]).sum()<0:T=T[:,::-1]
def turn(a,b): # 把方向 a 转到 b 的旋转矩阵
 a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
segs=[]
w0=np.array(WRIST,float)
for a,q in zip(KN,(12.5,13,12.4,11)):segs.append((w0,np.array(a,float),w0,np.array(a,float),q))
for F,G_ in [*zip(F0,F1),(T0,T1)]:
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
# ---- 肤色 ----
rgb=np.ones_like(P);ao=np.ones(len(P))
for s,w in ((3,.22),(8,.2),(16,.16)):ao-=w*np.clip(1-sdf(P+N*s)/s,0,1)
rgb*=ao[:,None]
def warm(c,r,k):
 g=np.exp(-(np.linalg.norm(P-np.array(c),axis=1)/r)**2)*k;rgb[:,1]*=1-g;rgb[:,2]*=1-g*1.1
for k in KN:warm(np.array(k)+[1,8,0],13,.13)
for F in F0:warm(F[1][:3],11,.12);warm(F[-1][:3],12,.16)
warm(T0[2][:3],12,.1);warm(T0[-1][:3],13,.15)
rgb[:,1:]*=(.975+.025*np.sin(P[:,0]*.11+np.sin(P[:,1]*.05))*np.cos(P[:,2]*.13))[:,None]
rgb=np.clip(rgb*[.87,.80,.765],0,1)
# ---- 指甲 ----
def nail(thumb,up,back,k=1.):
 a,b=np.array(thumb[-3 if len(thumb)>4 else -2][:3]),np.array(thumb[-1][:3]);ax=(b-a)/np.linalg.norm(b-a);up=np.array(up,float);up-=ax*(up@ax);up/=np.linalg.norm(up);sd=np.cross(ax,up);nv=[];c=a+(b-a)*(.74 if len(thumb)>4 else .86)
 for i in range(11):
  t=i/10*2-1
  for j in range(11):
   u=j/10*2-1;w=6.3*k*(1-.12*t*t)*math.sqrt(max(0,1-abs(t)**5*.45))
   p=c+ax*(t*7.6*k-1.2*u*u*(1 if t>0 else -1)*abs(t))+sd*(u*w)+up*16
   for _ in range(14):p=p-up*float(sdf(p[None],back)[0])*.8
   nv.append(p+up*(.55*(1-max(abs(t),abs(u))**6)-.12))
 nv=np.array(nv);nf=np.array([q for i in range(10) for j in range(10) for q in ((i*11+j,i*11+j+1,(i+1)*11+j+1),(i*11+j,(i+1)*11+j+1,(i+1)*11+j))])
 if np.cross(nv[nf[90,1]]-nv[nf[90,0]],nv[nf[90,2]]-nv[nf[90,0]])@up<0:nf=nf[:,::-1]
 NN=np.zeros_like(nv)
 for q in nf:NN[q]+=np.cross(nv[q[1]]-nv[q[0]],nv[q[2]]-nv[q[0]])
 return nv,nf,NN/np.linalg.norm(NN,axis=1)[:,None]
nv=[];nvB=[];NN=[];NNB=[];nf=[];c=0
for J0,J1,u0,u1,k in [(T0,T1,(.3,.35,.9),(.2,.8,.55),1.)]+[(a,b,(.9,.35,0),(.45,.9,0),q) for a,b,q in zip(F0,F1,(.88,.9,.86,.72))]:
 a,t,n=nail(J0,u0,False,k);b,_,m=nail(J1,u1,True,k);nv.append(a);nvB.append(b);NN.append(n);NNB.append(m);nf.append(t+c);c+=len(a)
nv,nvB,NN,NNB,nf=map(np.concatenate,(nv,nvB,NN,NNB,nf))
na=obj('nail',nv,nf,(.75,.45,.36),.4)
for o,v in ((ob,PB),(na,nvB)):
 o.shape_key_add(name='hold');o.shape_key_add(name='open').data.foreach_set('co',np.asarray(v,np.float32).ravel())
enc=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def pack(key,p,n,c,t,pb,nb):return ['lserve',key,enc(np.round(p*40).astype('<i2')),enc(np.round(n*127).astype('i1')),enc(np.round(c*255).astype('u1')) if c is not None else None,enc(t.astype('<u2')),enc(np.round(pb*40).astype('<i2')),enc(np.round(nb*127).astype('i1'))]
assert len(P)<65536 and np.abs(P).max()*40<32767
j={'parts':[pack('skin',P,N,rgb,T,PB,NB),pack('nail',nv,NN,None,nf,nvB,NNB)]}
(out/'hand-left.js').write_text('window.handLeft='+json.dumps(j,separators=(',',':'))+';',encoding='utf8')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'hand-left.blend'),compress=True)
print('left',len(P),'verts',len(T),'tris')
