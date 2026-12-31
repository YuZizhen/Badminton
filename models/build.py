# Blender 5.x --background --factory-startup --python models/build.py
import bpy, math, base64, json
import numpy as np
from pathlib import Path
from math import sin,cos,pi,sqrt
from mathutils import Vector as V
out=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.threads_mode='FIXED'
scene.render.threads=4
scene.unit_settings.system='METRIC'
scene.unit_settings.scale_length=.001
# Coordinates in millimetres. +Y runs along the shaft. Separate local spaces for the game rig.
parts={}
palette={
 'skin':('dc9e79',.59,0),'nail':('dcab93',.42,0),'graphite':('152332',.23,.35),
 'jade':('07c4ad',.24,.23),'gold':('f4be65',.26,.48),'ivory':('f9f8e9',.31,.08),
 'rubber':('10161d',.76,0),'tape':('24262a',.78,0),'string':('fff8e1',.47,0),
 'print':('d32b30',.58,0),'knit':('f3f1e6',.92,0),'trim':('106864',.87,0)}
def color(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
mats={}
for key,(c,r,m) in palette.items():
 mat=bpy.data.materials.new(key);mat.diffuse_color=(*color(c),1);mat.roughness=r;mat.metallic=m;mats[key]=mat
def mesh(part,mat,verts,faces):
 vs,fs=parts.setdefault((part,mat),([],[]));n=len(vs)
 vs.extend(verts);fs.extend(tuple(n+j for j in f) for f in faces)
def surface(part,mat,rings,cap=True):
 n=len(rings[0]);k=len(rings);f=[]
 for i in range(k-1):
  for j in range(n):
   a=i*n+j;b=i*n+(j+1)%n;f.append((a,b,b+n,a+n))
 if cap:f.extend([tuple(reversed(range(n))),tuple(range((k-1)*n,k*n))])
 mesh(part,mat,[v for row in rings for v in row],f)
def loft(part,mat,rows,n=32):
 surface(part,mat,[[(x+rx*cos(a),y,z-rz*sin(a)) for a in (j*2*pi/n for j in range(n))] for x,y,z,rx,rz in rows])
def tube(part,mat,points,n=12):
 rings=[];ref=V((0,0,1));ps=[V(q[:3]) for q in points]
 for i,q in enumerate(points):
  d=(ps[min(len(ps)-1,i+1)]-ps[max(0,i-1)]).normalized()
  if abs(d.dot(ref))>.98:ref=V((1,0,0))
  u=d.cross(ref).normalized();ref=u.cross(d).normalized()
  rings.append([tuple(ps[i]+q[3]*(u*cos(2*pi*j/n)-ref*sin(2*pi*j/n))) for j in range(n)])
 surface(part,mat,rings)
def blob(part,mat,x,y,z,a,b,c):
 loft(part,mat,[(x,y+b*sin(t),z,max(.04,a*cos(t)),max(.04,c*cos(t))) for t in [pi*(j/10-.5) for j in range(11)]],16)
# Right-hand surface, in millimetres. One continuous mesh through the wrist.
p='grip'
loft(p,'skin',[(40,-113,10,21,17),(40,-96,10,25,19),(38,-83,8,27,20),
 (33,-67,2,29,22),(29,-51,-3,27,24),(27,-30,-7,26,24),
 (24,-12,-8,24,21),(24,4,-10,19,17),(21,14,-13,13,12),(16,20,-15,5,6)])
# Broad metacarpal plane and subtle extensor ridges leading to the finger bases.
loft(p,'skin',[(45,-86,2,9,9),(40,-70,-6,18,15),(32,-55,-13,22,15),
 (28,-35,-15,24,16),(24,-12,-16,21,14),(20,4,-15,14,12),(18,12,-12,7,8)])
for i in range(4):
 y=1-i*18
 tube(p,'skin',[(54,-83,-1,3),(46,(y-92)*.5,-18+2*i,3.1),(31,y-4,-27+1.3*i,3)])
# Index separated, with a curved proximal phalanx following the grip.
tube(p,'skin',[(35,-20,-10,14),(32,-3,-15,12.6),(25,8,-17,11.4),
 (13,15,-20,10.6),(2,15,-22,9.5),(-10,11,-21,9.2),(-19,5,-14,9.4),
 (-24,-1,-6,8.5),(-23,-7,2,7.7),(-18,-10,8,6),(-15,-11,10,2)])
# Middle, ring and little finger have different lengths, knuckle heights and taper.
for i,(y,r,reach) in enumerate([(-25,10.2,23),(-44.5,9.9,22.8),(-62.5,8.9,22.4)]):
 tube(p,'skin',[(33,y-3,-15,r*1.24),(24,y+1,-21,r*1.17),(15,y+4,-23,r*1.04),
  (5,y+6,-24,r*.96),(-7,y+6,-22,r*1.02),(-16,y+3,-17,r*.93),
  (-reach,y,-6,r*.98),(-reach+1,y-4,5,r*.9),(-reach+6,y-8,14,r*.86),
  (-reach+11,y-10,18,r*.74),(-reach+15-i*2,y-11,19,r*.57),(-reach+18-i*2,y-12,19,r*.13)])
# Thenar pad, angled thumb and nail.
loft(p,'skin',[(35,-90,10,15,13),(30,-73,14,19,16),(26,-55,15,21,18),
 (19,-38,17,17,16),(11,-22,19,12,13),(4,-10,22,11,11),(-2,1,22,10,10),
 (-7,12,23,9.6,10),(-9,18,22,8,8),(-10,22,21,5.6,5),(-10,24,21,1,1)])
# Anatomical cross-sections. The game blends the distal forearm into the palm.
rows=[]
for j in range(90):
 t=j/89
 row=[]
 for a in np.arange(48)*pi/24:
  bell=lambda u,w:math.exp(-((t-u)/w)**2)
  width=24.3+21*bell(.73,.36)+5.4*t+1.7*bell(.044,.038)
  r=width+bell(.54,.32)*(1.9*cos(3*a+2*t)+1.2*cos(4*a-t))+.62*bell(.21,.14)*cos(7*a+t)
  row.append((40+4*sin(t*pi)+r*cos(a),-90-355*t,9+4*sin(t*pi)+r*(.8+.16*t)*sin(a)))
 rows.append(row)
surface(p,'skin',rows)
# Convex thumbnail, aligned with the last segment.
nail=[]
for i in range(9):
 t=i/8;row=[];half=5.8*(1-.19*(2*t-1)**4)
 for j in range(11):
  u=j/5-1
  row.append((-4.9-5*t+half*u,6+12*t+1.7*u-1.3*u*u,33.7-3.0*t*t-1.7*u*u))
 nail.append(row)
mesh(p,'nail',[v for row in nail for v in row],[(j,j+1,j+12,j+11) for i in range(8) for j in range(i*11,i*11+10)])
# Turn the entire hand onto the wide bevel.
for key in [('grip','skin'),('grip','nail')]:
 vs,_=parts[key];a=.27
 # Sweep the heel towards the forearm without changing thumb contact.
 def gripSpace(x,y,z):
  t=min(1,max(0,(-y-20)/70))*max(min(1,max(0,(x-3)/29)),min(1,max(0,(-y-78)/12)))
  t=t*t*(3-2*t)
  if y < -90:t=1
  return (x*cos(a)+z*sin(a),y,z*cos(a)-x*sin(a)-22*t)
 vs[:]=[gripSpace(*v) for v in vs]
p='left'
loft(p,'skin',[(0,-63,0,21,18),(0,-42,0,27,20),(0,-12,0,35,18),(0,21,0,41,15),(0,38,0,38,12),(0,45,0,24,6)])
for x,y,l,d,lean in [(-30,35,78,9.6,-13),(-10,41,85,9.8,-4),(11,39,79,9.1,5),(30,31,63,7.9,13)]:
 blob(p,'skin',x,y,1,d+1,12,d+1)
 tube(p,'skin',[(x*.36,-30,15,3.6),(x*.76,10,13,3.4),(x,y,8,4)])
 tube(p,'skin',[(x+t*lean,y+l*t,1-25*t*t,d*r) for t,r in [(-.13,1.12),(0,1),(.28,.86),(.44,.97),(.59,.79),(.72,.84),(.87,.77),(.955,.61),(1,.13)]])
 blob(p,'nail',x+lean*.88,y+.88*l,-11.8,5,6.5,1.5)
blob(p,'skin',-19,-9,-7,18,28,16)
tube(p,'skin',[(-19,-24,-6,15),(-36,-5,-14,14),(-49,11,-19,11),(-56,29,-28,10),(-58,41,-36,9),(-58,48,-40,2)])
# Anatomical forearm cross sections, varying flexor and extensor mass.
for p,side in [('larm',-1)]:
 rows=[]
 for j in range(81):
  t=j/80;row=[]
  for a in np.arange(64)*pi/32:
   gauss=lambda c,w:math.exp(-((t-c)/w)**2)
   r=23+24*gauss(.21,.35)+9*(1-t)+2*gauss(.93,.06)
   r+=gauss(.43,.31)*(2.3*cos(3*a+side*t*2)+1.4*sin(4*a-t))
   r+=gauss(.79,.18)*1.1*cos(7*a+t*4)
   if t>.963:r*=1-.4*((t-.963)/.037)**2
   row.append((side*5*sin(t*pi)+r*cos(a),360*(t-.5),-r*(.94-.13*t)*sin(a)))
  rows.append(row)
 surface(p,'skin',rows)
# Ribbed terry sweatband
for m,a,b in [('trim',0,1),('knit',2,6),('trim',7,8),('knit',9,33),('trim',34,35),('knit',36,40),('trim',41,42)]:
 rows=[]
 for j in range(a,b+2):
  r=32-j*.075-(1.7 if j in [0,43] else 0)
  rows.append([((r+.5*cos(i*pi))*cos(i*pi/72),j-21.5,-.86*(r+.5*cos(i*pi))*sin(i*pi/72)) for i in range(144)])
 if a==0:rows.insert(0,[(x*.76,y+2,z*.69) for x,y,z in rows[0]])
 if b==42:rows.append([(x*.76,y-2,z*.69) for x,y,z in rows[-1]])
 surface('band',m,rows,False)
# Graphite racket. True elliptical beam, recessed eyelets, individual interlaced strings.
p='racket'
def shaft(m,rows,n=24):loft(p,m,[(0,y,0,r,r) for y,r in rows],n)
# Eight flats in the XZ cross-section. Strings lie in XY; the wide flats have normals +/-Z.
profile8=[(.55,.86),(1,.33),(1,-.33),(.55,-.86),(-.55,-.86),(-1,-.33),(-1,.33),(-.55,.86)]
def handle(m,levels):
 for k in range(8):
  side=[profile8[k],profile8[(k+1)%8]]
  mesh(p,m,[(x*r,y,z*r) for y,r in levels for x,z in side],[(i,i+1,i+3,i+2) for i in range(0,2*len(levels)-2,2)])
handle('rubber',[(-109,18),(-106,20),(-100,19),(-94,17.4),(67,15),(78,13)])
shaft('rubber',[(-109,17.9),(-108,18)])
handle('gold',[(-105,20),(-103,19.8)])
handle('tape',[(-101,19.6),(-92,18.4),(67,16.2)])
def spiral(t):
 k=int(t)%8;f=t-int(t)
 x,z=[a+(b-a)*f for a,b in zip(profile8[k],profile8[(k+1)%8])]
 y=-98+t*1.62;r=18.4-(y+92)*2.2/159+max(0,-92-y)*.132
 return (x*r,y,z*r,.41)
tube(p,'tape',[spiral(i/8) for i in range(808)],6)
handle('rubber',[(62,16.55),(68,16.4),(75,14.7),(85,11)])
shaft('graphite',[(62,15),(73,14),(84,11),(100,5),(112,4.1),(313,3.7),(324,6),(333,9)])
for y,r,h,m in [(102,4.9,4,'gold'),(118,4.25,56,'jade'),(177,4.23,2,'gold'),(182,4.2,1,'ivory'),(281,3.99,29,'jade'),(313,4.4,2,'gold')]:
 shaft(m,[(y,r),(y+h,r)])
def oval(a):
 c,s=cos(a),sin(a)
 return V((104*c*(1+.055*s),465+130*s,0))
for i in range(192):
 a=i%96
 m='gold' if a in (5,6,24,54,75,76,91) else 'jade' if 7<=a<=23 or 77<=a<=90 else 'ivory' if 25<=a<=28 or 55<=a<=58 else 'graphite'
 rows=[]
 for t in (i*pi/96,(i+1)*pi/96):
  v=oval(t);u=(oval(t+.001)-oval(t-.001)).cross(V((0,0,1))).normalized()
  rows.append([tuple(v+u*(4.7*cos(j*pi/8))+V((0,0,6.3*sin(j*pi/8)))) for j in range(16)])
 surface(p,m,rows,False)
# Intersections with inner rim. Red shuttle stencil printed directly on the strings.
for axis in (0,1):
 for i in range(22 if not axis else 25):
  offset=(i-10.5)*8.7 if not axis else (i-12)*9.6
  if axis:
   mid=0;span=101*sqrt(1-(offset/127)**2)*(1+.055*offset/130)
  else:
   mid=6*(offset/104)**2;span=127*sqrt(1-(offset/101)**2)
  def pt(t):
   x,y=(t,offset) if axis else (offset,t)
   return (x,y+465,.28*cos(pi*(t/(8.7 if axis else 9.6)+i+(.5 if axis else 0))),.39)
  for k in (-1,1):
   x,y,z,r=pt(mid+k*span)
   blob(p,'rubber',x,y,0,1.6,1.6,2.3)
  for a,b in zip(np.linspace(mid-span,mid+span,25),np.linspace(mid-span,mid+span,25)[1:]):
   x,y,z,r=pt((a+b)/2);y-=465;x-=y*.35
   ink=(-32<y<40 and abs(x)<(y+48)*.31 and abs(x)>2) or (y+42)**2+x*x<49
   tube(p,'print' if ink else 'string',[pt(a),pt(b)],5)
# Shared face topology. Sculpted nasal bridge, eye sockets, cheeks, chin and lips.
profile=[(-116,3,4,42),(-113,30,31,41),(-98,51,55,29),(-68,66,77,13),(-28,76,89,4),(20,79,94,-2),(56,78,95,-6),(88,65,80,-8),(108,38,47,-8),(116,1,1,-8)]
rows=[]
for j in range(109):
 i=min(j//12,8);t=j/12-i
 a,b,c,d=(np.array(profile[max(0,min(9,k))]) for k in (i-1,i,i+1,i+2))
 y,w,h,z=.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
 row=[]
 for k in range(112):
  angle=(k/112-.5)*pi*2
  x=w*sin(angle);f=cos(angle)
  def bump(cx,cy,sx,sy):return math.exp(-((abs(x)-cx)/sx)**2-((y-cy)/sy)**2)
  relief=5*bump(41,-15,20,21)-3*bump(30,11,15,10)+4*bump(30,26,21,9)
  relief+=8*bump(0,-7,7,27)+9*bump(0,-26,9,9)+5*bump(11,-30,6,6)-3*bump(7,-34,4,3)
  relief+=3*bump(7,-52,17,4)+4*bump(0,-60,17,5)-2*bump(0,-56,22,2)+4*bump(0,-89,21,11)
  # Eyelid roll, under-eye hollow, philtrum and softened jaw.
  relief+=4*bump(30,10,13,6)-1.4*bump(30,17,15,2)+1.8*bump(30,4,14,3)
  relief+=1.2*bump(4,-44,3,7)-1.8*bump(0,-70,17,5)-2*bump(32,-41,12,22)
  relief-=2.5*bump(55,-55,20,21)
  row.append((x,y,z+h*f+relief*max(f,0)**2))
 rows.append(row)
surface('face','skin',rows)
# Hair caps with combed tapered locks. Different hairlines and flow for the three players.
import random
palette['hair']=('241c1a',.56,0)
mats['hair']=bpy.data.materials.new('Hair')
mats['hair'].diffuse_color=(*color('241c1a'),1)
for st in range(3):
 rng=random.Random(70+st);part='hair'+str(st)
 def scalp(a,u,offset):
  front=max(0,cos(a));side=sin(a)
  edge=-.02+.66*front**.63+.56*min(0,cos(a))-.1*math.exp(-((abs(side)-.94)/.11)**2)
  edge+=[-.21+.095*side,.015,.024][st]*front
  t=math.asin(edge)+(pi/2-math.asin(edge))*u
  theta=a+[.54,-.34,.14][st]*sin(u*pi*.75)
  r=1+.045*front+.022*sin(14*a+u*7)*front
  return V(((88*r+offset)*cos(t)*sin(theta)-5*u,(132+offset+front*[7,13,3][st]*(1-u))*sin(t)+2,(108*r+offset)*cos(t)*cos(theta)-6))
 rows=[]
 for j in range(26):
  rows.append([tuple(scalp(i*pi/64,j/25,-11 if j==0 else 0)) for i in range(128)])
 surface(part,'hair',rows,False)
 for i in range(246):
  a=2*pi*i/246+rng.uniform(-.018,.018);f=max(0,cos(a));s=rng.uniform(.45,1)
  low=rng.uniform(-.025,.08)-f*[.16,.035,.045][st]*s
  end=rng.uniform(.42,.77);width=rng.uniform(.009,.045);rows=[]
  for j in range(12):
   t=j/11;u=low+(end-low)*t;b=a+.07*sin(t*5+a*7)+.17*t+.13*sin(t*pi)*sin(23*a)
   w=width*(.025+sin(pi*t)**.67)
   lift=(.15+sin(pi*t)**.85)*s*(3+f*[9,15,5][st])
   rows.append([tuple(scalp(b+w*cos(k*pi/3),u,lift+sin(k*pi/3)*w*39-2)) for k in range(6)])
  surface(part,'hair',rows)
# Compact seated spectators for instancing across the grandstands.
loft('spectator','graphite',[(0,0,0,157,115),(0,170,25,147,104),(0,345,48,183,123),(0,422,53,200,109),(0,469,55,155,95),(0,498,55,68,70)],10)
for side in [-1,1]:
 tube('spectator','graphite',[(side*146,397,53,68),(side*181,346,64,62),(side*201,267,80,53)],6)
 tube('elbows','skin',[(side*201,267,80,43),(side*208,161,98,38),(side*108,139,266,31),(side*58,143,293,34)],6)
 tube('pants','graphite',[(side*80,8,0,87),(side*99,18,300,73),(side*117,-33,368,62),(side*116,-298,381,40),(side*112,-363,428,43),(side*112,-364,525,33)],7)
loft('spectatorHead','skin',[(0,465,54,50,47),(0,520,65,49,49),(0,531,90,58,75),(0,586,69,81,95),(0,645,60,85,98),(0,708,52,67,68)],9)
loft('spectatorHair','rubber',[(0,587,-3,80,49),(0,655,42,93,114),(0,699,48,85,108),(0,737,42,57,67),(0,747,35,22,28)],10)
# Fuse soft tissue and bake curvature into vertex tints. Save editable pieces and compact WebGL buffers.
packed=[]
for (part,mat),(vs,fs) in parts.items():
 me=bpy.data.meshes.new(part+'_'+mat);me.from_pydata(vs,[],fs);me.update()
 ob=bpy.data.objects.new(me.name,me);scene.collection.objects.link(ob)
 bpy.context.view_layer.objects.active=ob;ob.select_set(True)
 if mat=='skin' and part in ('grip','left'):
  me.remesh_voxel_size=1.05 if part=="grip" else 1.32
  bpy.ops.object.voxel_remesh()
  smooth=ob.modifiers.new('Blend anatomy','SMOOTH');smooth.factor=1.15;smooth.iterations=10 if part=="grip" else 10
  bpy.ops.object.modifier_apply(modifier=smooth.name)
  dec=ob.modifiers.new('Game resolution','DECIMATE');dec.ratio=.205 if part=="grip" else .32
  bpy.ops.object.modifier_apply(modifier=dec.name)
 me=ob.data;me.materials.append(mats[mat]);me.update()
 for f in me.polygons:f.use_smooth=True
 def read(arr,key,n,dtype=np.float32):
  a=np.empty(len(arr)*n,dtype=dtype);arr.foreach_get(key,a);return a.reshape((-1,n))
 pos=read(me.vertices,'co',3);normal=read(me.vertices,'normal',3)
 rgb=np.ones_like(pos)
 if mat=='skin' and part not in ("face","spectatorHead","elbows"):
  edges=read(me.edges,'vertices',2,np.int32);i,j=np.concatenate([edges,edges[:,::-1]]).T
  delta=pos[j]-pos[i];shade=np.zeros(len(pos))
  np.add.at(shade,i,(normal[i]*delta).sum(1)/np.maximum(.01,np.linalg.norm(delta,axis=1)))
  ao=np.clip(shade/np.maximum(1,np.bincount(i,minlength=len(pos))),0,.4)
  rgb*=1-ao[:,None]*1.35
  # Low-frequency warmth and tendon shading, baked in object space.
  x,y,z=pos.T
  rgb[:,1:]*=(.96+.037*np.sin(x*.13+np.sin(y*.063))*np.cos(z*.15))[:,None]
  if part in ('grip','left'):
   hot=np.exp(-((pos[:,0]+18)/16)**2) if part=='grip' else np.exp(-((pos[:,1]-35)/12)**2)
   rgb[:,1:]*=1-.21*hot[:,None]
   if part=='grip':
    # Soft warm knuckles, contact shadow against the overgrip, muted wrist furrows.
    u=.964*x-.267*z;v=.267*x+.964*z
    joint=np.exp(-((u-12)/21)**2-((v+28)/12)**2)*np.exp(-((y+25)/49)**2)
    contact=np.clip((23-np.hypot(u,v))/9,0,1)*np.clip((y+103)/22,0,1)
    rgb*=1-.32*contact[:,None]
    rgb[:,1:]*=1-.14*joint[:,None]
    rgb[:,1]*=.946
    rgb[:,2]*=.925
    rgb*=.81+.055*np.cos(v[:,None]*.09+y[:,None]*.024)
  else:
   rgb*=1-.22*np.exp(-((pos[:,1]-130)/26)**2)[:,None] if part=='arm' else 1
 if part=='face':
  x,y,z=pos.T
  def mask(a,b,w,h):return np.exp(-((abs(x)-a)/w)**2-((y-b)/h)**2)*np.clip(z/65,0,1)
  rgb*=(1-.18*mask(32,13,20,10)-.14*mask(0,-35,17,5)-.11*mask(56,18,11,39))[:,None]
  rgb[:,1:]*=1-.12*mask(45,-16,23,20)[:,None]-.09*mask(0,-25,14,15)[:,None]
 idx=read(me.loop_triangles,'vertices',3,np.int32)
 assert len(pos)<65536 and np.max(np.abs(pos))*40<32767,part
 def encode(a):return base64.b64encode(a.tobytes()).decode()
 if mat not in ("string","print"):
  packed.append([part,mat,encode(np.round(pos*40).astype('<i2')),encode(np.round(normal*127).astype('i1')),encode(np.round(rgb*255).astype('u1')) if mat=="skin" else None,encode(idx.astype('<u2'))])
 ob.select_set(False)
 if part=="face":ob.location=(360,110,0)
 if part.startswith('hair'):ob.location=(360,110,0);ob.hide_set(part!='hair0')
 if part.startswith("spectator") or part in ("pants","elbows"):ob.location=(940,0,0)
 if part=='left':ob.location.x=-310
 if part in ('arm','larm'):ob.location=(46 if part=='arm' else -310,-257,32 if part=='arm' else 0)
 if part=='band':ob.location=(-310,-90,0)
print('Baked',len(packed),'draws')
(out/'player.js').write_text('window.playerMeshes='+json.dumps([palette,packed],separators=(',',':'))+';',encoding='utf8')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'player.blend'),compress=True)

