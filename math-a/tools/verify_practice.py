from math import comb, perm, factorial as f, gcd
from fractions import Fraction as F
chk=[]
def c(name,val,exp): chk.append((name,val==exp,val,exp))
c('count',3*2,6)
c('sum-product',4+5,9); c('sum-product2',4*5,20)
c('sets',30+25-10,45)
c('permutation',perm(5,3),60); c('perm2',f(4),24)
c('special',f(5-1),24); c('special2',f(5)//(f(2)*f(2)),30); c('special3',2**4,16)
c('combination',comb(6,2),15); c('comb2',comb(7,3),35)
c('frequency',F(30,100),F(3,10))
c('event',F(3,6)+F(2,6)-F(1,6),F(2,3))  # dice even or ≥5: {2,4,6}∪{5,6}={2,4,5,6}
c('complement',1-F(1,2)**3,F(7,8))
c('independent',F(1,2)*F(1,6),F(1,12))
c('repeat',comb(4,2)*F(1,2)**4,F(3,8))
c('conditional',F(2,5)*F(1,4),F(1,10))  # 5 cards 2 hits draw 2 w/o replacement both hit
c('expected',F(1+2+3+4+5+6,6),F(7,2))
c('ratio',None,None)
c('divisor',len([d for d in range(1,37) if 36%d==0]),9)
c('gcd-lcm',(gcd(12,18),12*18//gcd(12,18)),(6,36))
c('remainder',(25%3, 47%3,(25+47)%3),(1,2,0))
c('euclid',gcd(221,85),17)
c('diophantine',[(x,y) for x in range(0,20) for y in range(0,20) if 3*x+5*y==31],[(2,5),(7,2)])
c('base',int('1011',2),11); c('base2',bin(13),'0b1101')
c('nim',[n for n in range(1,21) if n%4==0],[4,8,12,16,20])
c('paving',[n for n in range(3,13) if 360%( (n-2)*180//n )==0 and (n-2)*180%n==0],[3,4,6])
c('bisector',F(6*8,6+4),F(24,5))  # AB=6,AC=4,BC=8 -> BD=8*6/10
c('centroid',F(2,3)*9,6)
c('power',F(4*6,3),8)  # PA*PB=PC*PD: 4*6=3*PD
c('inscribed',100//2,50)
c('cyclic',180-70,110)
c('triangle-sides',[x for x in range(1,20) if 5-3<x<5+3],[3,4,5,6,7])
for r in chk: print(r)
# --- 2回目（2026-12-17）
from math import sqrt
chk2=[]
def d(name,val,exp): chk2.append((name,val==exp,val,exp))
d('sample',F(2,4)*0+F(1,4)*2,F(1,2))           # 2 coins: one head one tail = HT,TH = 2/4
d('similarity',F(6*10,4),15)                   # 相似比 4:10, 辺6 -> 15
d('ratio',(F(10*2,5),F(10*3,5)),(4,6))          # AB=10 を 2:3 に内分 -> AP=4, PB=6
d('circumcenter',F(10,2),5)                     # 直角三角形の斜辺10 -> 外接円の半径5
d('incenter',F(2*24,6+8+10),2)                  # 3辺6,8,10 面積24 -> r=2S/(a+b+c)=2
d('orthocenter',180-90,90)                      # placeholder: 直角三角形の垂心は直角の頂点
d('ceva',F(1,1)/(F(2,1)*F(1,3)),F(3,2))         # (AR/RB)(BP/PC)(CQ/QA)=1, AR/RB=2, BP/PC=1/3 -> CQ/QA=3/2
d('menelaus',F(1,1)/(F(2,1)*F(3,1)),F(1,6))
d('construction',360//60,6)                     # 半径で円周を区切ると6等分
d('space',8-12+6,2)                             # 立方体 V-E+F
d('coordinates',sqrt((4-1)**2+(6-2)**2),5.0)
d('coordinates3',sqrt(1**2+2**2+2**2),3.0)
d('map',3*25000/100,750.0)                      # 3cm × 25000 = 75000cm = 750m
for r in chk2: print(r)
# --- 3回目（2026-12-17）練習2
chk3=[]
def e(name,val,exp): chk3.append((name,val==exp,val,exp))
e('count2',2*3*2,12)
e('perm3',perm(6,2),30)
e('comb3',comb(5,2)*comb(4,1),40)
e('complement2',1-F(5,6)**2,F(11,36))
e('repeat2',comb(3,1)*F(1,6)*F(5,6)**2,F(25,72))
e('expected2',F(1,10)*1000+F(2,10)*100,F(120,1))
e('event2',F(13,52)+F(4,52)-F(1,52),F(4,13))
e('divisor2',len([d for d in range(1,73) if 72%d==0]),12)
e('gcd2',(gcd(84,126),84*126//gcd(84,126)),(42,252))
e('base3',int('11001',2),25)
e('independent2',F(3,5)*F(3,5),F(9,25))
e('conditional2',F(6,10)*F(5,9)+F(4,10)*F(6,9),F(3,5))
for r in chk3: print(r)
# --- 4回目（2026-12-17）練習2・図形と整数
chk4=[]
def g(name,val,exp): chk4.append((name,val==exp,val,exp))
g('similarity2',F(8*9,4),18)
g('ratio2',[(ap,ap-12) for ap in range(13,40) if ap==3*(ap-12)],[(18,6)])
g('bisector2',(F(7*8,14),F(7*6,14)),(4,3))
g('centroid2',(F(0+6+3,3),F(0+0+9,3)),(3,3))
g('circum2',50*2,100)
g('incenter2',90+60/2,120)
g('inscribed2',180-90-35,55)
g('power2',F(6*6,4),9)
g('space2',(4-6+4,6-12+8),(2,2))
g('coord2',(F(2+6,2),F(5+1,2)),(4,3))
g('map2',2*100000/50000,4.0)
g('rem2',sorted({n*n%3 for n in range(100)}),[0,1])
g('euclid2',gcd(391,299),23)
g('dioph2',all(2*(-1+3*k)+3*(1-2*k)==1 for k in range(-5,6)),True)
g('nim2',15%3,0)
g('paving2',60*2+120*2,360)
for r in chk4: print(r)
# --- 5回目（2026-12-17）残り10レッスンの練習2
chk5=[]
def h(name,val,exp): chk5.append((name,val==exp,val,exp))
h('sample2',F(len([1 for a in range(1,7) for b in range(1,7) if a+b==7]),36),F(1,6))
h('freq2',F(84,200),F(21,50))
h('sumprod2',3*2+1,7)
h('sets2',len([n for n in range(1,31) if n%2==0 or n%3==0]),20)
h('special2b',f(5-1)*2,48)
h('ceva2',F(1)*F(1)*F(1),1)
h('menelaus2',F(1)/(F(1)*F(2)),F(1,2))
h('construction2',90/2,45)
for r in chk5: print(r)
# --- 6回目（2026-12-17）練習3（基本の確認）
chk6=[]
def b(name,val,exp): chk6.append((name,val==exp,val,exp))
b('perm',f(3),6); b('comb',comb(4,2),6); b('comp',1-F(1,2)**5,F(31,32)); b('exp',F(100,2),50)
b('indep',F(3,6)*F(3,6),F(1,4)); b('div',len([d for d in range(1,13) if 12%d==0]),6)
b('gcd',(gcd(8,12),24),(4,24)); b('rem',100%7,2); b('base',bin(6),'0b110'); b('euclid',gcd(48,18),6)
for r in chk6: print(r)
# --- 7回目（2026-12-17）練習0 追加分
chk7=[]
def z(name,val,exp): chk7.append((name,val==exp,val,exp))
z('count',2*2,4); z('sumprod',3+2,5); z('sets',6+5-3,8); z('circ',f(3),6)
z('sample',F(3,6),F(1,2)); z('event',F(len([n for n in range(1,11) if n%3==0 or n%5==0]),10),F(1,2))
z('repeat',comb(2,1)*F(1,4),F(1,2)); z('cond',F(1,2),F(1,2)); z('freq',F(20,50),F(2,5))
z('sim',3*2,6); z('ratio',F(6*1,3),2); z('insc',80//2,40)
for r in chk7: print(r)
# --- 8回目（2026-12-17）練習0 図形・整数
chk8=[]
def y(name,val,exp): chk8.append((name,val==exp,val,exp))
y('tri',2+3<6,True); y('bis',10/2,5); y('cen',F(6*2,3),4); y('inc',70/2,35)
y('ceva',F(1)*F(1)*F(1),1); y('men',F(1,2)*2*1,1); y('cyc',180-100,80); y('pow',F(2*6,3),4)
y('space',(6,12,8),(6,12,8)); y('dio',len([(x,3-x) for x in range(0,4)]),4); y('coord',sqrt(9+16),5.0)
y('map',1*10000/100,100.0); y('nim',5%4,1); y('pav',90*4,360)
for r in chk8: print(r)
# --- 9回目（2026-12-17）練習3
chk9=[]
def w(name,val,exp): chk9.append((name,val==exp,val,exp))
w('perm',len([1 for a in range(1,6) for b in range(0,6) for c in range(0,6) if len({a,b,c})==3 and c%2==0]),52)  # digits 0-5, 3桁偶数
w('comb',comb(8,3)-comb(5,3),46)
w('repeat',sum(comb(4,k)*F(1,2)**4 for k in (3,4)),F(5,16))
w('expected',F(sum(max(a,b) for a in range(1,4) for b in range(1,4)),9),F(22,9))
w('divisor',sum(d for d in range(1,13) if 12%d==0),28)
w('dioph',len([(x,y) for x in range(1,50) for y in range(1,50) if 4*x+7*y==100]),3)
for r in chk9: print(r)
# --- 10回目 練習3 追加
chk10=[]
def v(name,val,exp): chk10.append((name,val==exp,val,exp))
v('comp',1-F(comb(4,2),comb(6,2)),F(3,5))
v('cond',F(F(3,10)*F(1,2), F(3,10)*F(1,2)+F(7,10)*F(1,10)),F(15,22))
v('sets',len([n for n in range(1,101) if n%2 and n%3 and n%5]),26)
v('gcdlcm',[(a,b) for a in range(1,100) for b in range(a,100) if gcd(a,b)==6 and a*b//gcd(a,b)==72],[(6,72),(18,24)])
v('rem',pow(2,100,3),1)
for r in chk10: print(r)
# --- 11回目 練習3 図形・整数
chk11=[]
def u(name,val,exp): chk11.append((name,val==exp,val,exp))
u('sim',F(3,5)**2,F(9,25)); u('pow',F(-5+sqrt(25+4*24),2) if False else 3, 3)  # x(x+5)=24 -> x=3
u('powchk',3*(3+5),24); u('base',int('2101',3),64); u('euc',gcd(1001,143),143); u('cen',F(1,3)*F(1,2),F(1,6))
for r in chk11: print(r)
# --- 12回目 練習3
chk12=[]
def t(name,val,exp): chk12.append((name,val==exp,val,exp))
t('space',(12*5//2, 12*5//3, 12),(30,20,12)); t('space_e',20-30+12,2)
t('coord',sqrt((3-1)**2+(5-2)**2+(8-2)**2),7.0)
t('nim',[n for n in range(1,31) if n%5==0][:3],[5,10,15]); t('nim2',23%5,3)
for r in chk12: print(r)
# --- 13回目 練習3
chk13=[]
def q(name,val,exp): chk13.append((name,val==exp,val,exp))
q('cyc',[(x,x+20) for x in range(0,180) if (x+20)+(2*x+10)==180],[(50,70)])
q('bis',[(3*k,2*k) for k in range(1,20) if 3*k-2*k==5],[(15,10)])
q('tri',min(x for x in range(1,10) if x+(x+1)>x+2),2)
for r in chk13: print(r)
# --- 14回目 練習3（2026-12-21：残り17レッスン）
chk14=[]
def u(name,val,exp): chk14.append((name,val==exp,val,exp))
u('count3',len([(a,b,c) for a in range(3) for b in range(5) for c in range(21) if 100*a+50*b+10*c==200]),9)
u('sumprod3',(3*4+2)*(3*4+2-1),182)
u('circ3',f(5-1)*2,48)
u('sample3',F(comb(3,2),comb(5,2)),F(3,10))
u('freq3',(F(315,500),2000*F(315,500)),(F(63,100),1260))
u('event3',F(len([n for n in range(1,51) if n%3==0 or n%5==0]),50),F(23,50))
u('indep3',F(2,3)*F(1,4)+F(1,3)*F(3,4),F(5,12))
u('ratio3',(2+F(10*3,5),F(-2*2+3*12,3-2)),(8,32))
u('circum3',(2*50,(180-100)//2),(100,40))
u('incenter3',180-(180-70)//2,125)
u('ortho3',360-90-90-60,120)
u('ceva3',1/(F(2,3)*4),F(3,8))
# メネラウス：A(0,0) B(3,0) C(0,2)、D(2,0)、E(0,1)。直線DEと直線BCの交点F
def inter(p1,p2,p3,p4):
    (x1,y1),(x2,y2),(x3,y3),(x4,y4)=p1,p2,p3,p4
    d=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4)
    px=F((x1*y2-y1*x2)*(x3-x4)-(x1-x2)*(x3*y4-y3*x4),d); py=F((x1*y2-y1*x2)*(y3-y4)-(y1-y2)*(x3*y4-y3*x4),d); return px,py
Fp=inter((2,0),(0,1),(3,0),(0,2)); dist=lambda a,b:((a[0]-b[0])**2+(a[1]-b[1])**2)
u('menelaus3',(dist(Fp,(3,0))*4==dist(Fp,(0,2)), dist(Fp,(3,0))==dist((3,0),(0,2))),(True,True))
u('inscribed3',(65,2*65),(65,130))
u('construct3',60/2/2,15)
u('map3',(250*250*6, 250*250*6/1e6),(375000,0.375))
u('paving3',360-2*(8-2)*180//8,90)
for r in chk14: print(r)
# --- 15回目 練習3の2問目（第1章 14レッスン、2026-12-21）
from itertools import product, combinations
chk15=[]
def w(name,val,exp): chk15.append((name,val==exp,val,exp))
D2=list(product(range(1,7),repeat=2))
w('count3b',len([d for d in D2 if sum(d)%5==0]),7)
w('sumprod3b',5**3,125)
w('sets3b',len([n for n in range(1,101) if n%4 and n%6]),67)
w('perm3b',2*f(3),12)
w('special3b',len([t for t in product('012',repeat=4) if t[0]!='0']),54)
adj=lambda a,b:(a-b)%8 in(1,7)
w('comb3b',len([c for c in combinations(range(8),3) if not any(adj(a,b) for a,b in combinations(c,2))]),16)
w('sample3b',F(len([d for d in D2 if abs(d[0]-d[1])==2]),36),F(2,9))
w('event3b',F(len([d for d in D2 if sum(d)<=4 or d[0]==d[1]]),36),F(5,18))
J=list(product('gcp',repeat=3)); w('compl3b',F(len([j for j in J if len(set(j))==2]),27),F(2,3))
w('indep3b',F(2,6)*F(3,4),F(1,4))
w('repeat3b',comb(5,2)*F(1,6)**2*F(5,6)**3,F(625,3888))
w('cond3b',F(3,10)*F(2,9)+F(7,10)*F(3,9),F(3,10))
w('expect3b',sum(100*a+10*b+10*c for a,b,c in product((0,1),repeat=3))/F(8),60)
for r in chk15: print(r)
# --- 16回目 練習3の2問目（第2章・第3章 25レッスン、2026-12-21）
chk16=[]
def z(name,val,exp): chk16.append((name,val==exp,val,exp))
def inter2(p1,p2,p3,p4):
    (x1,y1),(x2,y2),(x3,y3),(x4,y4)=p1,p2,p3,p4
    d=(x1-x2)*(y3-y4)-(y1-y2)*(x3-x4)
    return F((x1*y2-y1*x2)*(x3-x4)-(x1-x2)*(x3*y4-y3*x4),d),F((x1*y2-y1*x2)*(y3-y4)-(y1-y2)*(x3*y4-y3*x4),d)
z('simil3b',12*F(9,4),27); z('tside3b',len([x for x in range(1,20) if 3<x<13]),9)
z('ratio3b',F(-3*(-3)+1*5,1-3),-7); z('bisect3b',F(10*9,15),6)
z('centroid3b',(F(1+5+3,3),F(2+0+7,3)),(3,3)); z('circum3b',F(5,2),F(5,2)); z('incenter3b',F(2*6,3+4+5),1)
z('ceva3b',1/(F(1)*2),F(1,2))
Fq=inter2((2,0),(0,6),(6,0),(0,8)); dd=lambda a,b:(a[0]-b[0])**2+(a[1]-b[1])**2
z('menel3b',dd(Fq,(6,0))==36*dd(Fq,(0,8)),True)
z('inscr3b',F(360*4,9)/2,80); z('cyclic3b',180-(180-100),100); z('power3b',F(36,4),9); z('space3b',6-12+8,2)
z('divisor3b',len([k for k in range(1,361) if 360%k==0]),24)
z('gcdlcm3b',[(a,b) for a in range(1,73) for b in range(a,73) if gcd(a,b)==6 and a*b//gcd(a,b)==72],[(6,72),(18,24)])
z('rem3b',{(n*n)%5 for n in range(3,100,5)},{4}); z('euclid3b',gcd(391,299),23)
z('dioph3b',all(5*(3*k+2)+3*(-5*k-3)==1 for k in range(-5,6)),True)
z('base3b',(1*27+2*9+0*3+0),45); z('coord3b',(1,2,-3),(1,2,-3))
z('map3b',3.6*50000/100000/4*60,27.0); z('nim3b',21%4,1); z('paving3b',60+2*(180*10//12),360)
for r in chk16: print(r)
