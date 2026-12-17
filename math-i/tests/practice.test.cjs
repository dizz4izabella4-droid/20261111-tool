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
const ans=(i,k)=>PX[i][k].o[PX[i][k].a];
const eq=(i,k,v)=>{if(ans(i,k)!==v)ng(`${i}-${k} 正解が ${ans(i,k)}、計算では ${v}`)};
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
console.log(bad?`練習問題 NG ${bad}件`:`練習問題 OK（${PX.flat().length}問）`);process.exit(bad?1:0);
