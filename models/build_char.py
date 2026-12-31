# 对手人物（简洁卡通运动风）。整身连续网格 + 骨骼权重，动作由游戏里的 poseOp 驱动。
# 运行：python3 models/build_char.py（需要 bpy、numpy、scikit-image），生成 char.js 和 char.blend
import numpy as np,json,base64,sys
from pathlib import Path
from skimage.measure import marching_cubes
import bpy
out=Path(__file__).resolve().parent
A=np.array
def nrm(v):v=A(v,float);return v/np.linalg.norm(v)
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(p,c,r):
    q=(p-A(c))/A(r);k0=np.linalg.norm(q,axis=1);k1=np.linalg.norm(q/A(r),axis=1);return k0*(k0-1)/np.maximum(k1,1e-6)
def cone(p,a,b,ra,rb): # 圆头锥
    a=A(a,float);b=A(b,float);d=b-a;t=np.clip((p-a)@d/(d@d),0,1);return np.linalg.norm(p-a-t[:,None]*d,axis=1)-(ra+(rb-ra)*t)
def prof(p,a,d,ts,rs,flat=1.): # 沿轴变半径；ts 以米计
    q=p-A(a);t=q@A(d);r=np.interp(t,ts,rs);w=q-t[:,None]*A(d);w=w*A([1,1,1/flat]);o=np.maximum(np.maximum(ts[0]-t,t-ts[-1]),0)
    return np.sqrt(np.maximum(np.linalg.norm(w,axis=1)-r,0)**2+o**2)+np.minimum(np.linalg.norm(w,axis=1)-r,0)*(o==0)
def smoothprof(ts,rs,n=60):
    from scipy.interpolate import PchipInterpolator as P
    t=np.linspace(ts[0],ts[-1],n);return t,P(ts,rs)(t)
# 关节（以髋为原点）
SH=.172;SY=.405;UA=.29;FA=.27;LX=.085;LY=-.05;TH=.43;SK=.43
adir=lambda s:nrm((s*.74,-.67,0));ldir=lambda s:nrm((s*.05,-1,0))
sh=lambda s:A((s*SH,SY,0.));hp=lambda s:A((s*LX,LY,0.))
# ---- 皮肤：手臂、腿、脖子 ----
at,ar=smoothprof([0,.05,.12,.2,.27,.30,.35,.42,.50,.56],[.032,.041,.044,.040,.0345,.0345,.0385,.036,.0275,.026])
lt,lr=smoothprof([.17,.20,.25,.36,.43,.48,.56,.66,.78,.86],[.071,.071,.068,.055,.050,.049,.056,.050,.034,.032])
def skin(p):
    d=prof(p,(0,.44,-.012),nrm((0,1,.14)),*smoothprof([0,.05,.2],[.06,.047,.045]))
    for s in(-1,1):
        d=np.minimum(d,prof(p,sh(s),adir(s),at,ar))
        q=p.copy();a=hp(s);t=(q-a)@ldir(s);q[:,2]+=.012*np.exp(-((t-.57)/.09)**2) # 小腿肚在后
        d=np.minimum(d,prof(q,a,ldir(s),lt,lr))
    return d
# ---- 球衣 ----
ty=[-.13,-.08,0,.08,.16,.25,.33,.39,.43,.465,.495];tw=[.170,.167,.156,.145,.146,.158,.166,.162,.134,.090,.057];td=[.127,.125,.115,.102,.1,.107,.107,.098,.084,.066,.052]
from scipy.interpolate import PchipInterpolator as PI
W=PI(ty,tw);D=PI(ty,td)
def torso(p,g=0):
    y=np.clip(p[:,1],ty[0],ty[-1]);w=W(y)+g;d=D(y)+g;z=p[:,2]-.006*ss(.15,.35,y)+.004
    e=(np.abs(p[:,0]/w)**2.3+np.abs(z/d)**2.3)**(1/2.3);return (e-1)*np.minimum(w,d)*.9
def folds(p): # 布褶
    x,y,z=p.T;f=.0032*np.sin(46*y+16*np.abs(x)+5*np.sin(9*x+1)+2*np.sin(20*z))*ss(.22,.02,y)
    f+=.0026*np.sin(70*(np.abs(x)-.8*y)+3*z*20)*np.exp(-(((np.abs(x)-.15)/.05)**2+((y-.30)/.07)**2));return f
def jersey(p):
    d=torso(p)
    for s in(-1,1):
        t,r=smoothprof([-.04,.03,.10,.21],[.034,.0520,.0605,.0715]);d=smin(d,prof(p,sh(s)+A((-s*.004,-.013,0)),adir(s),t,r),.045)
    d=d+folds(p)
    d=smax(d,-(p[:,1]+.115),.006)
    c=nrm((0,1,.30));d=smax(d,(p-A((0,.483,0)))@c,.006) # 领口
    return d
def shell(f,th): # 掏空，边缘有厚度
    return lambda p:np.maximum(f(p),-(f(p)+th))
def collar(p):
    q=p-A((0,.489,0));c=nrm((0,1,.30));h=q@c;r=q-h[:,None]*c;R=np.sqrt((r[:,0]/.0595)**2+(r[:,2]/.0555)**2);return np.hypot((R-1)*.057,h*.42)-.0042
def shorts(p):
    y=p[:,1];w=np.interp(y,[-.2,-.12,-.05,.02,.06],[.149,.147,.140,.118,.106]);dd=np.interp(y,[-.2,-.12,-.05,.02,.06],[.108,.109,.104,.086,.076])
    e=(np.abs(p[:,0]/w)**2.3+np.abs((p[:,2]+.006)/dd)**2.3)**(1/2.3);d=(e-1)*np.minimum(w,dd)*.9;d=smax(d,-(y+.155),.02);d=smax(d,y-.055,.01)
    for s in(-1,1):
        t,r=smoothprof([0,.08,.18,.30],[.075,.088,.091,.0985]);d=smin(d,smax(prof(p,hp(s),nrm((s*.09,-1,0)),t,r),-s*p[:,0]+.003,.006),.03)
    d+=.0028*np.sin(38*p[:,0]+24*p[:,1])*ss(-.05,-.2,y)
    return d
def sock(p):
    d=1e9*np.ones(len(p))
    for s in(-1,1):
        q=p.copy();a=hp(s);t=(q-a)@ldir(s);q[:,2]+=.012*np.exp(-((t-.57)/.09)**2);e=prof(q,a,ldir(s),lt,lr+.004)-.0012*np.sin(t*420)*(t>.68)*(t<.715)
        d=np.minimum(d,smax(e,.675-t,.004))
    return d
# ---- 鞋（脚的局部坐标：+z 脚尖，-y 地面；左右镜像）----
def outline(p,g=0):
    z=p[:,2];w=np.interp(z,[-.112,-.09,-.03,.04,.09,.13,.158,.172],[.018,.033,.034,.041,.046,.041,.026,.006])+g;cx=np.interp(z,[-.1,.0,.09,.17],[0,.002,.003,-.008])
    return np.maximum(np.abs(p[:,0]-cx)-w,np.maximum(-.116-g-z,z-.174-g))*.8
def upper(p):
    x,y,z=p.T;top=np.interp(z,[-.115,-.09,-.03,.01,.05,.10,.14,.17],[.045,.062,.056,.045,.026,.006,-.006,-.02])
    d=smax(smax(outline(p,-.002),y-top+(x*x)*9,.022),-(y+.040),.004);return smax(d,-ell(p,(0,.075,-.052),(.027,.05,.034)),.008)
def sole(p):
    y=p[:,1];z=p[:,2];b=-.046+.010*ss(.10,.17,z)+.003*np.exp(-((z+.01)/.03)**2);return smax(smax(outline(p,.003+.003*(y<-.03)),y+.026-.004*ss(-.02,-.1,z),.005),b-y,.004)
def lace(p):
    d=1e9*np.ones(len(p))
    for i in range(4):
        z=.006+i*.021;y=np.interp(z,[.0,.05,.10],[.050,.028,.009]);d=np.minimum(d,cone(p,(-.018,y-.004,z),(.018,y-.004,z),.0036,.0036))
    return d
def stripe(p): # 鞋侧装饰
    u=np.maximum(np.abs((p[:,2]-.012)-(p[:,1]+.01)*.9)-.010,-1);return np.maximum(np.abs(upper(p)-.001)-.0022,np.maximum(u,np.maximum(-.022-p[:,1],p[:,1]-.024)))
# ---- 头（原点在头中心，+z 朝前）----
# 脸型：正面宽度、正中轮廓、下颌线分别用曲线控制；y 单位米
HY=[-.125,-.112,-.098,-.084,-.070,-.055,-.040,-.022,-.004,.014,.032]
FACES={ # 半宽, 正中前轮廓, 后轮廓（下颌线）, 下巴底
 'A':([.012,.0190,.0265,.0365,.0480,.0592,.0682,.0757,.0800,.0826,.0835],[.0760,.0790,.0800,.0772,.0792,.0806,.0798,.0808,.0796,.0838,.0862],-.1090),
 'B':([.017,.0245,.0320,.0420,.0525,.0615,.0690,.0742,.0780,.0806,.0818],[.0790,.0820,.0826,.0788,.0802,.0815,.0803,.0812,.0798,.0850,.0868],-.1160),
 'C':([.018,.0265,.0355,.0465,.0575,.0668,.0740,.0793,.0828,.0848,.0855],[.0745,.0775,.0788,.0768,.0790,.0806,.0800,.0810,.0802,.0840,.0862],-.1040)}
HB=[.050,.040,.024,.004,-.016,-.040,-.072,-.093,-.104,-.109,-.111]
def headf(K):
    w_,f_,cb=FACES[K];Wd=PI(HY,w_);Fr=PI(HY,f_);Bk=PI(HY,HB);yt=.032;H=.096;yr=cb+.027
    def imp(p):
        y=p[:,1];yc=np.minimum(yr+.009*np.logaddexp(0,(y-yr)/.009),yt);w=Wd(yc);f=Fr(yc);b=Bk(yc);up=np.clip((y-yt)/H,0,None);dn=np.clip((yr-y)/.027,0,None);q=np.where(y>yt,up,dn)
        c=b+(f-b)*np.where(yc<-.05,.50,.46);z=p[:,2];P2=np.where(z>c,1.95+.3*ss(-.075,-.01,y),2.);a=np.where(z>c,f-c,c-b)
        e=(np.abs(p[:,0])/w)**P2+(np.abs(z-c)/a)**P2;return np.sqrt(e**(2/P2)+q*q)-1
    def base(p):
        e=8e-4;v=imp(p);g=np.stack([imp(p+A(o)*e)-imp(p-A(o)*e) for o in((1,0,0),(0,1,0),(0,0,1))],1)/(2*e);return v/np.maximum(np.linalg.norm(g,axis=1),6.)
    zn=float(Fr(-.034));zm=float(Fr(-.062))
    def head(p):
        m=p.copy();m[:,0]=np.abs(m[:,0]);d=base(p)
        d=smax(d,-ell(m,(.036,-.004,.1045),(.027,.017,.022)),.018) # 眼窝，很浅
        n=smin(cone(p,(0,.010,.0760),(0,-.029,zn+.0065),.0055,.0062),ell(p,(0,-.0325,zn+.0085),(.0078,.0066,.0078)),.008);n=smin(n,ell(m,(.0078,-.0355,zn+.0015),(.0052,.0042,.0062)),.006);d=smin(d,n,.013)
        e=ell(m@np.array([[.97,0,.24],[0,1,0],[-.24,0,.97]]),(.0835,-.012,.010),(.0080,.0245,.0155));e=smax(e,-ell(m,(.0930,-.010,-.002),(.0055,.015,.0085)),.004);d=smin(d,e,.006)
        return smin(d,cone(p,(0,-.04,-.030),(0,-.17,-.034),.044,.044),.012)
    return head
def scalp(a,b): # 方位角 a（0=前，右为正），仰角 b → 头皮上的点
    c=A((0,.030,-.012));n=A((np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)));return c+n*A((.083,.092,.097)),n
CR=A((0,.033,-.0125));RR=A((.0865,.0965,.1005));CROWN=nrm((.12,.80,-.62))
def strand(n0,fl,ln,w,th,off,n=7): # 沿头皮走的一撮头发；fl(n) 给出流向，off 是根、中、尖离头皮的高度
    u=nrm(n0);P_=[];N_=[]
    for i in range(n):
        s=i/(n-1);P_.append(CR+u*RR*(1+np.interp(s,[0,.5,1],off)));N_.append(u);d=fl(u);d=nrm(d-u*(d@u));u=nrm(u+d*ln/(n-1)/.093)
    s=np.linspace(0,1,n);return A(P_),A(N_),w*np.interp(s,[0,.35,.7,1],[.75,1,.72,.05]),th*np.interp(s,[0,.4,.8,1],[.9,1,.7,.12])
def lock(p,S):
    P_,N_,w,h=S;best=np.full(len(p),1e9);res=np.full(len(p),1e9)
    for i in range(len(P_)-1):
        a,b=P_[i],P_[i+1];d=b-a;L=np.linalg.norm(d);T=d/L;t_=np.clip((p-a)@d/(L*L),0,1);q=p-a-t_[:,None]*d;n=nrm(N_[i]+N_[i+1]);n=nrm(n-T*(n@T));s=np.cross(T,n)
        W_=w[i]+(w[i+1]-w[i])*t_;H_=h[i]+(h[i+1]-h[i])*t_;x=q@s;y=q@n;y=np.where(y<0,-1,1)*np.hypot(y,q@T)
        e=(np.abs(x)/W_)**1.55+(np.abs(y+.25*H_*(x/W_)**2)/H_)**1.8;v=(e**(1/1.7)-1)*np.minimum(W_,H_)*1.1;res=np.minimum(res,v)
    return res
def sph(a,b):return A((np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)))
def mkhair0():
    L=[]
    def flow(side,down=.0):return lambda u:(u-CROWN*(u@CROWN))/max(.25,np.linalg.norm(u-CROWN*(u@CROWN)))+A((side,-down,0))
    # 刘海：几束大的，都从右往左扫，互相压住，尖端错落
    for a,b,ln,sd,w,o in((-1.02,.74,.066,-.12,.0150,(.08,.16,.08)),(-.74,.90,.086,.02,.0175,(.10,.20,.11)),(-.46,1.0,.100,.10,.0180,(.12,.225,.135)),(-.18,1.06,.112,.18,.0190,(.13,.245,.155)),(.12,1.06,.114,.27,.0190,(.13,.25,.155)),(.42,.99,.104,.33,.0185,(.12,.235,.14)),(.72,.88,.084,.30,.0170,(.10,.20,.11))):
        L.append(strand(sph(a,b),flow(sd,.45),ln,w,.0095,o,9))
    return L
H0=mkhair0()
# 整体是一个干净的发型体，再沿发旋方向刻出大发束
HX=nrm(np.cross(CROWN,(0,0,1)));HF=nrm(np.cross(HX,CROWN))
def hair0(p):
    q=p-A((0,.035,-.0135));u=q/np.maximum(np.linalg.norm(q,axis=1),1e-6)[:,None];c=np.clip(u@CROWN,-1,1);th=np.arccos(c);ph=np.arctan2(u@HX,u@HF)
    k=(ph/(2*np.pi)*13+.8*th+.42*np.sin(3*ph+1)+.22*np.sin(5*ph+2))%1.;ridge=(.5-.5*np.cos(2*np.pi*k))**.7 # 每束中间鼓，两边是细沟
    d=ell(p,(0,.036,-.0140),(.0925,.1040,.1080))-.0062*ridge*ss(.15,.9,th)
    a=np.abs(np.arctan2(p[:,0],p[:,2]+.012));line=np.interp(a,[0,.5,.85,1.05,1.25,1.42,1.62,1.9,2.4,3.15],[.066,.062,.048,.022,-.010,-.014,.018,-.022,-.054,-.060])
    d=smax(d,line+.011*(1-ridge)*ss(1.6,1.9,a)-p[:,1],.005)
    for S in H0:
        lo,hi=S[0].min(0)-.022,S[0].max(0)+.022;m=((p>lo)&(p<hi)).all(1)
        if m.any():d[m]=smin(d[m],lock(p[m],S),.0035)
    return d
# ---- 取面、减面、法线 ----
def grad(f,v,e=6e-4):
    g=np.stack([f(v+A(o)*e)-f(v-A(o)*e) for o in((1,0,0),(0,1,0),(0,0,1))],1);return g/np.maximum(np.linalg.norm(g,axis=1),1e-9)[:,None]
bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,f,lo,hi,h,ratio,off=(0,0,0)):
    ax=[np.arange(l,u+h,h) for l,u in zip(lo,hi)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);V=np.concatenate([f(c) for c in np.array_split(G,max(1,len(G)//400000))]).reshape([len(a) for a in ax])
    v,t,_,_=marching_cubes(V,0,spacing=(h,)*3);v=v+A(lo);t=t[:,::-1]
    me=bpy.data.meshes.new(name);me.from_pydata(v.tolist(),[],t.tolist());ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    m=ob.modifiers.new('d','DECIMATE');m.ratio=ratio;dg=bpy.context.evaluated_depsgraph_get();me2=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));ob.modifiers.clear();ob.data=me2
    v=A([q.co[:] for q in me2.vertices]);me2.calc_loop_triangles();t=A([q.vertices[:] for q in me2.loop_triangles])
    for _ in range(2):v=v-grad(f,v)*np.clip(f(v),-h,h)[:,None]*.8 # 拉回曲面，去掉减面误差
    n=grad(f,v);fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if ((fn*n[t[:,0]]).sum(1)>0).mean()<.5:t=t[:,::-1]
    for q,c in zip(me2.vertices,v):q.co=c
    for q in me2.polygons:q.use_smooth=True
    ob.rotation_euler=(np.pi/2,0,0);ob.location=off;print(name,len(v),len(t),flush=True);return v,n,t
# 骨骼：0 髋 1 躯干 2/3 上臂 4/5 前臂 6/7 大腿 8/9 小腿（偶数=他的右边 -x）
def two(a,b,w):return np.stack([a,b,np.round(w*255)],1).astype(np.uint8)
def wbody(v):
    r=np.zeros((len(v),3),np.uint8);x=v[:,0];s=np.where(x<0,-1,1);k=(x>=0).astype(int)
    ta=np.where(x<0,(v-sh(-1))@adir(-1),(v-sh(1))@adir(1));arm=(np.abs(x)>.13)&(v[:,1]>.0)&(ta>.0)
    leg=v[:,1]<-.05;tl=np.where(x<0,(v-hp(-1))@ldir(-1),(v-hp(1))@ldir(1))
    r[:]=two(np.ones(len(v)),np.ones(len(v)),np.zeros(len(v)))
    r[arm]=two(2+k,4+k,ss(UA-.038,UA+.038,ta))[arm];r[leg]=two(6+k,8+k,ss(TH-.05,TH+.05,tl))[leg];return r
def wjersey(v):
    x=v[:,0];k=(x>=0).astype(int);ta=np.where(x<0,(v-sh(-1))@adir(-1),(v-sh(1))@adir(1));sg=np.where(x<0,-1,1)[:,None];rel=v-A((SH,SY,0))*np.concatenate([sg,sg*0+1,sg],1);ax_=np.concatenate([sg*adir(1)[0],sg*0+adir(1)[1],sg*0],1);rad=np.linalg.norm(rel-ta[:,None]*ax_,axis=1);w=ss(-.080,.110,ta)*ss(.150,.085,rad)
    h=ss(.17,-.04,v[:,1]);lo=v[:,1]<.18;r=two(np.ones(len(v)),2+k,w);r[lo]=two(np.ones(len(v)),np.zeros(len(v)),h)[lo];return r
def wshorts(v):
    x=v[:,0];k=(x>=0).astype(int);return two(np.zeros(len(v)),6+k,ss(-.03,-.17,v[:,1])*ss(-.002,.030,np.abs(x)+.004)*1.)
def split(v,n,t,w): # 正面和背面各用半张贴图，接缝处复制顶点
    fz=n[t].mean(1)[:,2]>=0;V=[];key={};T=[]
    for tri,f in zip(t,fz):
        q=[]
        for i in tri:
            k=(int(i),bool(f))
            if k not in key:key[k]=len(V);V.append(k)
            q.append(key[k])
        T.append(q)
    i=A([a for a,_ in V]);return v[i],n[i],A(T),w[i] if w is not None else None,A([b for _,b in V]).astype(np.uint8)
P=[]
def b64(a):return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
def put(name,v,n,t,w=None,side=None):
    assert len(v)<65536;P.append([name,b64(np.round(v*32000).astype('<i2')),b64(np.round(n*127).astype(np.int8)),b64(t.astype('<u2')),b64(w) if w is not None else 0,b64(side) if side is not None else 0])
# 切口：(点, 朝外的法线, 只处理哪些面)
CUT={'jersey':[(A((0,-.082,0)),A((0,-1.,0)),lambda c:c[:,1]<.05)]+[(sh(s)+adir(s)*.172,adir(s),lambda c,s=s:s*c[:,0]>.215) for s in(-1,1)],
 'shorts':[(A((0,-.288,0)),A((0,-1.,0)),lambda c:c[:,1]<-.2)]}
def slice_(v,t,cuts):
    for o,nn,sel in cuts:
        d=(v-o)@nn;V=list(v);E={};T=[];s=sel(v[t].mean(1))
        def mid(i,j):
            k=(min(i,j),max(i,j))
            if k not in E:E[k]=len(V);V.append(v[i]+(v[j]-v[i])*d[i]/(d[i]-d[j]))
            return E[k]
        for q,on in zip(t,s):
            q=[int(x) for x in q];out_=[d[x]>0 for x in q];k=sum(out_)
            if not on or k==0:T.append(q);continue
            if k==3:continue
            while not((k==1 and out_[0])or(k==2 and not out_[0])):q=q[1:]+q[:1];out_=out_[1:]+out_[:1]
            a,b,c=q
            if k==1:x,y=mid(a,b),mid(a,c);T+=[[x,b,c],[x,c,y]]
            else:T.append([a,mid(a,b),mid(a,c)])
        v=A(V);t=A(T);u,iv=np.unique(t,return_inverse=True);v=v[u];t=iv.reshape(t.shape)
    return v,t
PARTS={
 'skin':(lambda p:smax(skin(p),(p[:,1]-.60),.003),(-.70,-.94,-.11),(.70,.62,.10),.0075,.24,wbody,0,(0,0,0)),
 'jersey':(jersey,(-.40,-.14,-.14),(.40,.53,.14),.0055,.17,wjersey,1,(0,0,0)),
 'collar':(collar,(-.09,.44,-.09),(.09,.53,.09),.003,.25,lambda v:two(np.ones(len(v)),np.ones(len(v)),np.zeros(len(v))),0,(0,0,0)),
 'shorts':(shorts,(-.24,-.31,-.15),(.24,.07,.14),.0055,.17,wshorts,1,(0,0,0)),
 'sock':(sock,(-.19,-.95,-.07),(.19,-.70,.07),.0055,.25,wbody,0,(0,0,0)),
 'upper':(upper,(-.06,-.055,-.13),(.06,.08,.19),.004,.2,None,0,(.6,0,0)),
 'sole':(sole,(-.06,-.055,-.13),(.06,.08,.19),.004,.2,None,0,(.6,0,0)),
 'lace':(lace,(-.06,-.055,-.13),(.06,.08,.19),.0022,.2,None,0,(.6,0,0)),
 'stripe':(stripe,(-.06,-.055,-.13),(.06,.08,.19),.0022,.2,None,0,(.6,0,0)),
 'headA':(headf('A'),(-.11,-.18,-.13),(.11,.14,.115),.0028,.27,None,0,(1,0,0)),
 'headB':(headf('B'),(-.11,-.18,-.13),(.11,.14,.115),.0028,.27,None,0,(1.3,0,0)),
 'headC':(headf('C'),(-.11,-.18,-.13),(.11,.14,.115),.0028,.27,None,0,(1.6,0,0)),
 'hair0':(hair0,(-.13,-.10,-.15),(.13,.18,.14),.0026,.24,None,0,(1,0,0))}
if __name__=='__main__':
    only=[a for a in sys.argv[1:] if a in PARTS];js=out/'char.js';old={}
    if only:old={q[0]:q for q in json.loads(js.read_text(encoding='utf8')[len('window.charMesh='):-1])}
    for nm,(f,lo,hi,h,r,w,sp,off) in PARTS.items():
        if only and nm not in only:P.append(old[nm]);continue
        v,n,t=mesh(nm,f,lo,hi,h,r,off)
        if sp: # 领口、袖口、下摆、裤腿、裤腰开口
            v,t=slice_(v,t,CUT[nm]);n=grad(f,v)
        w=w(v) if w else None
        put(nm,*split(v,n,t,w)) if sp else put(nm,v,n,t,w)
    js.write_text('window.charMesh='+json.dumps(P,separators=(',',':'))+';',encoding='utf8');print(js.stat().st_size)
    if not only:bpy.ops.wm.save_as_mainfile(filepath=str(out/'char.blend'),compress=True)
