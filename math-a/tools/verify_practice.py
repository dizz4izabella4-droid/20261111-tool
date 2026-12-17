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
