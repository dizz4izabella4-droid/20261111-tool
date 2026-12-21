// 練習問題（practice.js）の形と答えを確かめる。node math-i/tests/practice.test.cjs
const fs=require('fs'),path=require('path'),vm=require('vm');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../practice.js'),'utf8'),ctx);
const PX=ctx.window.MATHI_PX;let bad=0;const ng=m=>{bad++;console.log('NG',m)};
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const units=[...html.matchAll(/n:'([^']+)',g:\[/g)].length;
if(PX.length!==units)ng(`単元数 ${PX.length} != ${units}`);
PX.forEach((u,i)=>u.forEach((q,k)=>{const id=i+'-'+k;
 if(!q.q||!q.h||!q.e)ng(id+' 文が空');
 if(q.o.length!==3||new Set(q.o).size!==3)ng(id+' 選択肢');
 if(!(q.a>=0&&q.a<q.o.length))ng(id+' 正解番号');}));
// 計算で答えを確かめる（正解の選択肢の文字列と照合）
// 番号は「中学のおさらい（b:1）」を除いた並び
const PM=PX.map(u=>u.filter(q=>!q.b&&!q.x)),PE=PX.map(u=>u.filter(q=>q.x)),PB=PX.map(u=>u.filter(q=>q.b));
PX.forEach((u,i)=>{if(!u[0].b||PB[i].length!==1)ng(i+' おさらいは各単元の最初に1問')});
const pick=(A,i,k)=>A[i][k].o[A[i][k].a];
const ans=(i,k)=>pick(PM,i,k);
const eq=(i,k,v)=>{if(ans(i,k)!==v)ng(`${i}-${k} 正解が ${ans(i,k)}、計算では ${v}`)};
const eb=(i,v)=>{if(pick(PB,i,0)!==v)ng(`おさらい${i} 正解が ${pick(PB,i,0)}、計算では ${v}`)};
if(![-2,0,1,5].every(x=>3*(x+2)===3*x+6))ng('b0');eb(0,'3x＋6');eb(1,String(5**2));eb(2,'x＝'+(7-1)/2);
eb(3,[1,2,3,4,5,6,7,8,9,10].filter(x=>x%3===0).length+'個');eb(4,String((-3)**2));eb(5,String(Math.hypot(3,4)));
eb(6,String(5+7+9));eb(7,String(Math.abs(1-(-4))));eb(8,(3**2===9&&(-3)**2===9)?'x＝±3':'?');eb(9,String(8*5/2));
const poly=f=>[-3,-1,0,1,2,5].every(x=>Math.abs(f(x))<1e-9);
if(!poly(x=>(x+2)*(x+5)-(x*x+7*x+10)))ng('0-0');eq(0,0,'x²＋7x＋10');
if(!poly(x=>(x+3)*(x-3)-(x*x-9)))ng('0-1');eq(0,1,'(x＋3)(x−3)');
if(!poly(x=>(x-3)*(x+2)-(x*x-x-6)))ng('0-2');eq(0,2,'(x−3)(x＋2)');
eq(1,0,String(Math.sqrt(16)));if(Math.abs(2*Math.sqrt(3)-Math.sqrt(12))>1e-12)ng('1-1');eq(1,1,'2√3');
if(Math.abs(Math.SQRT2/2-1/Math.SQRT2)>1e-12)ng('1-2');eq(1,2,'√2/2');
const solve=(f,expect)=>{for(let x=-10;x<=10;x+=0.25){if(f(x)!==expect(x))return false}return true};
if(!solve(x=>x+3>5,x=>x>2))ng('2-0');eq(2,0,'x＞2');
if(!solve(x=>2*x-1<=7,x=>x<=4))ng('2-1');eq(2,1,'x≦4');
if(!solve(x=>3-2*x<9,x=>x>-3))ng('2-2');eq(2,2,'x＞−3');
const A=[1,2,3],B=[2,3,4];eq(3,0,'{'+A.filter(x=>B.includes(x)).join(',')+'}');
eq(3,1,'{'+[...new Set([...A,...B])].sort().join(',')+'}');
if((-2)**2!==4)ng('3-2');eq(3,2,'正しくない（反例 x＝−2）');
eq(4,0,'(0, −4)');eq(4,1,'上に凸（山形）');{const p=6/2,q=p*p-6*p+5;eq(4,2,`(${p}, ${q<0?'−'+(-q):q})`)}
eq(5,0,'1/2');if(Math.abs(Math.cos(Math.PI/3)-.5)>1e-12)ng('5-1');eq(5,1,'1/2');if(Math.abs(Math.tan(Math.PI/4)-1)>1e-12)ng('5-2');eq(5,2,'1');
eq(6,0,String((4+6+8)/3));eq(6,1,String((3+5)/2));{const d=[2,4,6],m=4,v=d.reduce((a,x)=>a+(x-m)**2,0)/3;if(Math.abs(v-8/3)>1e-12)ng('6-2');eq(6,2,'8/3')}
eq(7,0,String(Math.abs(-7)));eq(7,1,'x＝3, −3');if(!solve(x=>Math.abs(x-1)<2,x=>-1<x&&x<3))ng('7-2');eq(7,2,'−1＜x＜3');
if(!solve(x=>x*x-4>0,x=>x<-2||x>2))ng('8-0');eq(8,0,'x＜−2, 2＜x');
if(!solve(x=>(x-1)*(x-4)<=0,x=>1<=x&&x<=4))ng('8-1');eq(8,1,'1≦x≦4');
if(!solve(x=>x*x+1>0,()=>true))ng('8-2');eq(8,2,'すべての実数');
eq(9,0,String(6*4/2));eq(9,1,String(.5*6*8*Math.sin(Math.PI/2)));if(Math.abs(.5*4*5*Math.sin(Math.PI/3)-5*Math.sqrt(3))>1e-9)ng('9-2');eq(9,2,'5√3');

// 2026-12-17 追加の4・5問目
if(!poly(x=>(x-4)**2-(x*x-8*x+16)))ng('0-3');eq(0,3,'x²−8x＋16');
if(!poly(x=>(2*x+3)*(x+1)-(2*x*x+5*x+3)))ng('0-4');eq(0,4,'(2x＋3)(x＋1)');
if(Math.abs(Math.sqrt(2)*Math.sqrt(8)-4)>1e-12)ng('1-3');eq(1,3,'4');
if(Math.abs(Math.sqrt(18)+Math.sqrt(2)-4*Math.sqrt(2))>1e-12)ng('1-4');eq(1,4,'4√2');
if(!solve(x=>x/2>3,x=>x>6))ng('2-3');eq(2,3,'x＞6');
{let n=0;for(let x=-10;x<=10;x++)if(x>1&&x<=4)n++;eq(2,4,n+'個')}
eq(3,3,'{'+[1,2,3,4,5].filter(x=>![1,2].includes(x)).join(',')+'}');
if(!solve(x=>!(x>3)||x>1,()=>true))ng('3-4');eq(3,4,'正しい');
eq(4,3,'x＝−1');{let mn=1e9;for(let x=-5;x<=5;x+=.01)mn=Math.min(mn,(x-2)**2+1);if(Math.abs(mn-1)>1e-6)ng('4-4');eq(4,4,'1')}
if(![10,25,60,77].every(d=>{const t=d*Math.PI/180;return Math.abs(Math.sin(t)**2+Math.cos(t)**2-1)<1e-12}))ng('5-3');eq(5,3,'1');
eq(5,4,String(Math.round(8*Math.cos(Math.PI/3)*1e9)/1e9));
eq(6,3,'5');eq(6,4,String(9-1));
eq(7,3,String(Math.abs(3-5)));if(!solve(x=>Math.abs(x+2)>=3,x=>x<=-5||x>=1))ng('7-4');eq(7,4,'x≦−5, 1≦x');
if(!solve(x=>x*x-3*x<0,x=>0<x&&x<3))ng('8-3');eq(8,3,'0＜x＜3');
if(!solve(x=>(x-2)**2<=0,x=>x===2))ng('8-4');eq(8,4,'x＝2');
if(Math.abs(.5*6*10*Math.sin(Math.PI/6)-15)>1e-9)ng('9-3');eq(9,3,'15');
if(Math.abs(.5*4*4*Math.sin(Math.PI/4)-4*Math.SQRT2)>1e-9)ng('9-4');eq(9,4,'4√2');

// 文章題（おさらいを除いた番号で6問目＝k=5）
if(!poly(x=>(x+3)*(x+1)-(x*x+4*x+3)))ng('0-5');eq(0,5,'x²＋4x＋3');
if(Math.abs(Math.sqrt(18)-3*Math.SQRT2)>1e-12)ng('1-5');eq(1,5,'3√2 cm');
eq(2,5,Math.floor(1000/120)+'個');eq(3,5,(30-(18+15-8))+'人');
{let mx=-1e9;for(let t=0;t<=4;t+=.001)mx=Math.max(mx,-5*t*t+20*t);eq(4,5,Math.round(mx)+' m')}
eq(5,5,Math.round(10*Math.sin(Math.PI/6))+' m');eq(6,5,[60,70,80,70,70].reduce((a,b)=>a+b)/5+'点');
for(let x=480;x<=520;x+=.25)if((Math.abs(x-500)<=5)!==(495<=x&&x<=505))ng('7-5 '+x);eq(7,5,'495≦x≦505');
if(!solve(x=>x>0&&x*x<16,x=>0<x&&x<4))ng('8-5');eq(8,5,'0＜x＜4');
eq(9,5,Math.round(.5*8*10*Math.sin(Math.PI/6))+' m²');

// よくあるまちがい（k=6）
if(!poly(x=>(x+3)**2-(x*x+6*x+9)))ng('0-6');eq(0,6,'x²＋6x＋9');
eq(1,6,String(Math.sqrt(9)+Math.sqrt(16)));
if(!solve(x=>-x>=4,x=>x<=-4))ng('2-6');eq(2,6,'x≦−4');
{const c=[8,6,3].filter(x=>x%2===0&&x%4!==0);if(c.length!==1||c[0]!==6)ng('3-6');eq(3,6,'x＝6')}
eq(4,6,'(−4, 0)');if(Math.abs(Math.sin(Math.PI/3)-Math.sqrt(3)/2)>1e-12)ng('5-6');eq(5,6,'√3/2');
{const d=[1,2,3,100];if(d.reduce((a,b)=>a+b)/4!==26.5||(d[1]+d[2])/2!==2.5)ng('6-6');eq(6,6,'中央値（2.5）')}
eq(7,6,String(Math.abs(-2)+Math.abs(3)));
if(!solve(x=>x*x>9,x=>x<-3||x>3))ng('8-6');eq(8,6,'x＜−3, 3＜x');
eq(9,6,String(Math.round(.5*6*6*Math.sin(5*Math.PI/6)*1e9)/1e9));

// 挑戦（k=7）
if(!poly(x=>(x+1)*(x-1)*(x*x+1)-(x**4-1)))ng('0-7');eq(0,7,'x⁴−1');
if(Math.abs((Math.sqrt(3)+1)*(Math.sqrt(3)-1)-2)>1e-12)ng('1-7');eq(1,7,'2');
if(!solve(x=>2*x-1>3&&x+2<=8,x=>2<x&&x<=6))ng('2-7');eq(2,7,'2＜x≦6');
{const suf=[1,-1].every(x=>x*x===1?x===1:true);if(suf)ng('3-7 逆が成り立ってしまう');eq(3,7,'必要条件')}
{let mx=-1e9;for(let x=0;x<=3;x+=.001)mx=Math.max(mx,x*x-2*x);eq(4,7,String(Math.round(mx)))}
{const r=[];for(let d=0;d<=180;d++)if(Math.abs(Math.sin(d*Math.PI/180)-.5)<1e-9)r.push(d);if(r.join()!=='30,150')ng('5-7 '+r);eq(5,7,'30° と 150°')}
{const d=[2,4,6,8],m=5,v=d.reduce((a,x)=>a+(x-m)**2,0)/4;if(v!==5)ng('6-7');eq(6,7,'√5')}
{const r=[];for(let x=-10;x<=10;x+=.5)if(Math.abs(x-3)===2*x)r.push(x);if(r.join()!=='1')ng('7-7 '+r);eq(7,7,'x＝1')}
{const ok=k=>{for(let x=-20;x<=20;x+=.01)if(!(x*x-4*x+k>0))return false;return true};if(ok(4)||!ok(4.01)||ok(3.9))ng('8-7');eq(8,7,'k＞4')}
if(3*3+4*4!==5*5)ng('9-7');eq(9,7,String(3*4/2));
// 基本の追加分（x:1）
const ex=(i,v)=>{if(pick(PE,i,0)!==v)ng(`追加${i} 正解が ${pick(PE,i,0)}、計算では ${v}`)};
if(!poly(x=>(x+1)*(x+6)-(x*x+7*x+6)))ng('x0');ex(0,'x²＋7x＋6');
if(Math.abs(Math.sqrt(20)-2*Math.sqrt(5))>1e-12)ng('x1');ex(1,'2√5');
if(!solve(x=>3*x<12,x=>x<4))ng('x2');ex(2,'x＜4');
ex(3,'{'+[1,3,5].filter(x=>[3,5,7].includes(x)).join(',')+'}');ex(4,'(1, 5)');
if(Math.abs(Math.cos(Math.PI/6)-Math.sqrt(3)/2)>1e-12)ng('x5');ex(5,'√3/2');
ex(6,String([3,8,1,6,2].sort((a,b)=>a-b)[2]));ex(7,String(Math.abs(-3)+2));
if(!solve(x=>(x-2)*(x-5)<0,x=>2<x&&x<5))ng('x8');ex(8,'2＜x＜5');ex(9,String(.5*6*4));
const ex2=(i,v)=>{if(pick(PE,i,1)!==v)ng(`追加2-${i} 正解が ${pick(PE,i,1)}、計算では ${v}`)};
if(!poly(x=>(x+4)**2-(x*x+8*x+16)))ng('y0');ex2(0,'(x＋4)²');ex2(1,String(Math.round(2*Math.sqrt(3)*Math.sqrt(3))));
if(!solve(x=>x-5>=-2,x=>x>=3))ng('y2');ex2(2,'x≧3');ex2(3,'{'+[...new Set([2,4,4,6])].join(',')+'}');ex2(4,'下に凸（谷形）');
ex2(5,String(Math.sin(Math.PI/2)));ex2(6,String((10+20+30+40)/4));
if(!solve(x=>Math.abs(x)<1,x=>-1<x&&x<1))ng('y7');ex2(7,'−1＜x＜1');
if(!solve(x=>x*x-1>=0,x=>x<=-1||x>=1))ng('y8');ex2(8,'x≦−1, 1≦x');ex2(9,String(Math.round(.5*2*6*Math.sin(Math.PI/6)*1e9)/1e9));
const ex3=(i,v)=>{if(pick(PE,i,2)!==v)ng(`追加3-${i} 正解が ${pick(PE,i,2)}、計算では ${v}`)};
if(!poly(x=>(x+4)*(x-2)-(x*x+2*x-8)))ng('z0');ex3(0,'(x＋4)(x−2)');if(Math.abs(Math.sqrt(27)-3*Math.sqrt(3))>1e-12)ng('z1');ex3(1,'3√3');
if(!solve(x=>4*x+2>10,x=>x>2))ng('z2');ex3(2,'x＞2');ex3(3,'{'+[1,2,3,4].filter(x=>![1,4].includes(x)).join(',')+'}');
if(!poly(x=>(x+1)**2+2-(x*x+2*x+3)))ng('z4');ex3(4,'(−1, 2)');if(Math.abs(Math.tan(Math.PI/3)-Math.sqrt(3))>1e-12)ng('z5');ex3(5,'√3');
ex3(6,'9');ex3(7,'x＝0');if(!solve(x=>x*x-2*x-3>0,x=>x<-1||x>3))ng('z8');ex3(8,'x＜−1, 3＜x');ex3(9,String(.5*10*10));
// 2026-12-21 追加の挑戦2問（おさらいを除いた番号で k=8・9）
if(![-3,-1,0,1,2,5].every(a=>[0,2,-3].every(b=>Math.abs(a*a-b*b-2*b-1-(a+b+1)*(a-b-1))<1e-9)))ng('0-8');eq(0,8,'(a＋b＋1)(a−b−1)');
if(!poly(x=>x**4-5*x*x+4-(x+1)*(x-1)*(x+2)*(x-2)))ng('0-9');eq(0,9,'(x＋1)(x−1)(x＋2)(x−2)');
if(Math.abs(1/(Math.sqrt(3)-Math.SQRT2)-(Math.sqrt(3)+Math.SQRT2))>1e-9)ng('1-8');eq(1,8,'√3＋√2');
{const x=Math.sqrt(5)+1;eq(1,9,String(Math.round(x*x-2*x)))}
if(!solve(x=>2*x-1>3&&x+4<=10,x=>2<x&&x<=6))ng('2-8');eq(2,8,'2＜x≦6');
{const ok=a=>[1,2,3,4].filter(x=>3*x-a<0).length===2;if(!(ok(9)&&ok(6.5)&&!ok(6)&&!ok(9.5)))ng('2-9');eq(2,9,'6＜a≦9')}
eq(3,8,[...Array(20)].map((_,i)=>i+1).filter(x=>x%2===0||x%3===0).length+'個');
if(!solve(x=>!(x>2)||x*x>4,()=>true)||(9>4&&!(-3>2))!==true)ng('3-9');eq(3,9,'十分条件');
{let mx=-1e9;for(let x=0;x<=5;x+=.01)mx=Math.max(mx,x*x-4*x+1);eq(4,8,String(Math.round(mx)))}
{const a=(10-2)/4;if(a!==2)ng('4-9');eq(4,9,'y＝2(x−1)²＋2')}
eq(5,8,'3/4');if(Math.abs(Math.cos(2*Math.PI/3)+.5)>1e-12)ng('5-9');eq(5,9,'120°');
{const d=[3,5,7,9,11],m=7;eq(6,8,String(d.reduce((s,x)=>s+(x-m)**2,0)/5))}eq(6,9,'平均は3増え、分散は変わらない');
if(![3,-2].every(x=>Math.abs(2*x-1)===5))ng('7-8');eq(7,8,'x＝3, −2');
{let mn=1e9;for(let x=-5;x<=8;x+=.01)mn=Math.min(mn,Math.abs(x-1)+Math.abs(x-3));eq(7,9,String(Math.round(mn)))}
if(!solve(x=>x*x-2*x-8<=0,x=>-2<=x&&x<=4))ng('8-8');eq(8,8,'−2≦x≦4');
if(![-3.9,0,3.9].every(a=>a*a-16<0)||[4,-4.5].some(a=>a*a-16<0))ng('8-9');eq(8,9,'−4＜a＜4');
eq(9,8,String(6*Math.sqrt(25-9)/2));if(Math.abs(4*6*Math.sin(Math.PI/3)-12*Math.sqrt(3))>1e-9)ng('9-9');eq(9,9,'12√3');
// 2026-12-21 追加の挑戦3問目（k=10）
if(![-3,-1,0,1,2,5].every(x=>[0,1,-2].every(y=>{const A=x+y;return Math.abs(A*A-3*A-10-(A-5)*(A+2))<1e-9})))ng('0-10');eq(0,10,'(x＋y−5)(x＋y＋2)');
if(Math.abs(Math.sqrt(7-2*Math.sqrt(10))-(Math.sqrt(5)-Math.SQRT2))>1e-12)ng('1-10');eq(1,10,'√5−√2');
if(!solve(x=>3*x-5>2*x&&3*x-5<=4*x,x=>x>5))ng('2-10');eq(2,10,'x＞5');
eq(3,10,'偽（反例 x＝−1）');
{const vx=-1,vy=2;eq(4,10,`(${vx+2}, ${vy-1})`)}
{const s=[];for(let d=0;d<=180;d++)if(Math.abs(Math.sin(d*Math.PI/180)-.5)<1e-9)s.push(d);if(s.join()!=='30,150')ng('5-10');eq(5,10,'30° と 150°')}
eq(6,10,'中央値 4、最頻値 4');
{const s=[];for(let x=-5;x<=5;x+=.5)if(Math.abs(Math.abs(x-2)-(2*x-1))<1e-9)s.push(x);if(s.join()!=='1')ng('7-10');eq(7,10,'x＝1')}
if(!solve(a=>4*a*a-4*(a+6)>0,a=>a<-2||a>3))ng('8-10');eq(8,10,'a＜−2, 3＜a');
if(Math.abs(.5*2*2*Math.sin(2*Math.PI/3)-Math.sqrt(3))>1e-9)ng('9-10');eq(9,10,'√3');
// 2026-12-21 追加の文章題（k=11）
if(!poly(x=>(x+3)*(x-3)-(x*x-9)))ng('0-11');eq(0,11,'x²−9');
if(Math.abs(Math.sqrt(50)-5*Math.SQRT2)>1e-12)ng('1-11');eq(1,11,'5√2 cm');
{let m=0;for(let x=0;x<=10;x++)if(80*(10-x)+120*x<=1000)m=x;eq(2,11,m+'本')}
eq(3,11,(40-(12+9-4))+'人');
{let mx=0;for(let x=0;x<=10;x+=.01)mx=Math.max(mx,x*(10-x));eq(4,11,Math.round(mx)+' cm²')}
eq(5,11,Math.sqrt(100*100-96*96)+' m');
{const d=[60,70,80,90,100],v=d.reduce((s,x)=>s+(x-80)**2,0)/5;if(Math.abs(Math.sqrt(v)-10*Math.SQRT2)>1e-9)ng('6-11');eq(6,11,'10√2 点')}
for(let x=45;x<=55;x+=.25)if((Math.abs(x-50)<=1.5)!==(48.5<=x&&x<=51.5))ng('7-11 '+x);eq(7,11,'48.5≦x≦51.5');
if(!solve(t=>t>=0&&25*t-5*t*t>=20,t=>1<=t&&t<=4))ng('8-11');eq(8,11,'1秒以上4秒以下');
if(Math.abs(.5*6*8*Math.sin(3*Math.PI/4)-12*Math.SQRT2)>1e-9)ng('9-11');eq(9,11,'12√2 m²');
console.log(bad?`練習問題 NG ${bad}件`:`練習問題 OK（${PX.flat().length}問）`);process.exit(bad?1:0);
