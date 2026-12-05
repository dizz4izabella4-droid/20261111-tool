/* 制作: dizz。窓口相談の模擬記録。 */
"use strict";
const KEY="payroll_window_case_midori_r9_v1";
const lines={
 reception:"みどり商店です。給与支払報告書、出す前に見てもらえますか",
 cover:"期限、2月1日でしたよね。曜日までは覚えてなくて",
 sort:"3人とも近所なので、全部A市でいいかなと思って",
 moved:"あ、丙さん、夏に引っ越したって言ってたような…",
 address:"先輩：1月1日時点の住所、どこに書いてあります？",
 sorted:"じゃあ丙さんの分は、別の封筒ですね",
 compare:"甲さんの分は、台帳を見ながら写しました",
 compareSheets:"台帳の年計と、明細の金額欄を並べて見てもらえますか",
 deposit:"台帳のこの列、振込額なんですよ…あれ？",
 annual:"支払金額って、どの時点の金額ですかね",
 corrected:"差し引く前の額でしたか。直しておきます",
 review:"乙さんは、年末調整の書類どおりのはずです",
 reviewed:"よかった、乙さんは大丈夫ですね",
 summary:"最後に総括表、これで合ってますか",
 all:"総人員って、丙さんも数えるんでしたっけ",
 margin:"様式の欄外に、欄の説明がありますよ",
 ordinary:"普通徴収はゼロなので、理由書は要らないですよね",
 issue:"源泉徴収票って、これを出せば本人に渡さなくていいんですか",
 distinction:"本人に渡す分と、税務署の扱いは別の話なんですね",
 returned:"訂正したら、また持ってきます"
};
const titles=["受付","提出先の仕分け","甲の帳票照合","乙の帳票照合","A市分の総括表","源泉徴収票の相談","案内メモと返却"];
const by=id=>document.getElementById(id);
const yen=n=>Number(n).toLocaleString("ja-JP")+"円";
const people=Object.keys(payrollPeople);
const fields=["受給者総人員","報告人員","特別徴収","普通徴収","明細書"];
const base=["3","3","3","0","2"];
const initial=()=>({version:1,step:0,phase:"open",spoken:["reception"],dest:{甲:"",乙:"",丙:""},selected:"",amount:"2850000",fixed:null,edits:{},summaryFixed:false,proof:[],log:[],errors:{sort:0,amount:0,summary:0},done:false});
let s=initial();
try{
 const raw=localStorage.getItem(KEY);
 if(raw){
  const saved=JSON.parse(raw);
  const phases=[["open","cover"],["sort","result"],["compare","select","flag","edit","result"],["review","result"],["summary","proof"],["issue","result"],["return","done"]];
  if(saved?.version===1&&Number.isInteger(saved.step)&&phases[saved.step]?.includes(saved.phase)&&
    Array.isArray(saved.spoken)&&saved.spoken.length&&saved.spoken.every(k=>Object.hasOwn(lines,k))&&
    people.every(p=>["","A市","B町"].includes(saved.dest?.[p]))&&typeof saved.amount==="string"&&
    ["","支払金額","給与所得控除後の金額","所得控除の額の合計額","源泉徴収税額"].includes(saved.selected)&&
    [null,payrollPeople.甲.amounts[0]].includes(saved.fixed)&&saved.edits&&
    Object.entries(saved.edits).every(([k,v])=>/^[0-3]$/.test(k)&&typeof v==="string")&&
    Array.isArray(saved.proof)&&saved.proof.every(k=>["ordinary","employee","deemed"].includes(k))&&
    Array.isArray(saved.log)&&saved.log.every(v=>typeof v?.label==="string"&&typeof v.undone==="boolean")&&
    ["sort","amount","summary"].every(k=>Number.isSafeInteger(saved.errors?.[k])&&saved.errors[k]>=0)&&
    typeof saved.done==="boolean"&&typeof saved.summaryFixed==="boolean")s=saved;
 }
}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}}
function add(parent,tag,text=""){
 const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;
}
function button(parent,label,fn){
 const b=add(parent,"button",label);b.type="button";b.onclick=fn;return b;
}
function record(label,undone=false){s.log.push({label,undone});}
function speak(id){if(id)s.spoken.push(id);}
function show(id,focus="title"){speak(id);save();render(focus);}
function enter(step,phase,id){s.step=step;s.phase=phase;show(id);}
function hint(text){by("feedback").textContent=text;}
function desk(parent,pair=false){const node=add(parent,"div");node.className="desk"+(pair?" pair":"");return node;}
function paper(parent,label,id){
 const node=add(parent,"section");node.className="paper";add(node,"h3",label);
 if(id){node.id=id;node.tabIndex=-1;}return node;
}
function row(parent,label,value){const p=add(parent,"p");add(p,"strong",label+" ");add(p,"span",value);return p;}
function controls(parent){const node=add(parent,"div");node.className="actions";return node;}
function number(v){const n=v.normalize("NFKC").trim();return /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(n)?Number(n.replaceAll(",","")):NaN;}
function input(parent,label,value,update){
 const field=add(add(parent,"label",label),"input");
 field.value=value;field.inputMode="numeric";field.autocomplete="off";
 field.oninput=()=>{update(field.value);save();};return field;
}
function undo(parent,label,fn){const b=button(parent,label,fn);b.className="undo";return b;}
function detail(parent,label,fill){
 const box=add(parent,"details"),opener=add(box,"summary",label);fill(box);
 const close=button(box,"閉じる",()=>{box.open=false;opener.focus();});
 close.className="undo";return box;
}
function next(parent,step,phase,id){button(parent,"次の書類へ",()=>enter(step,phase,id));}
function evidence(parent,key,label,text){
 const box=paper(parent,label);
 add(box,"p",text);
 const attached=s.proof.includes(key);
 const b=button(box,attached?"添付済み（取り消す）":"この行をメモに添付",()=>{
  if(attached)s.proof=s.proof.filter(v=>v!==key);else s.proof.push(key);
  record(label+(attached?"の添付を取り消し":"をメモに添付"),attached);
  save();render("proof-"+key);
 });
 b.id="proof-"+key;b.setAttribute("aria-pressed",String(attached));
}
function reception(parent){
 const cover=paper(desk(parent),s.phase==="open"?"みどり商店の書類束":"提出案内と表紙");
 if(s.phase==="open"){button(cover,"書類を開く",()=>enter(0,"cover","cover"));return;}
 const group=desk(cover,true);
 row(paper(group,"提出案内"),"提出期限","令和9年2月1日（月）");
 row(paper(group,"表紙"),"令和9年度","令和8年分");
 button(parent,"明細を仕分ける",()=>enter(1,"sort","sort"));
}
function sorting(parent){
 const group=desk(parent);
 for(const person of people){
  const p=payrollPeople[person],sheet=paper(group,person+"の個人別明細");
  row(sheet,"令和9年1月1日の住所",p.current);
  if(person==="丙")row(sheet,"住所の履歴","前年はA市。令和8年6月にB町へ転居。");
  row(sheet,"提出先",s.dest[person]||"未仕分け");
  if(s.phase==="result")continue;
  const options=controls(sheet);
  for(const city of ["A市","B町"]){
   const b=button(options,person+"を"+city+"へ",()=>{
    s.dest[person]=city;save();render("sort-"+person+city);
   });
   b.id="sort-"+person+city;b.setAttribute("aria-pressed",String(s.dest[person]===city));
  }
 }
 if(s.phase==="result"){undo(parent,"仕分けの確定を取り消す",()=>{record("仕分けの確定を取り消し",true);enter(1,"sort","sort");});next(parent,2,"compare","compare");return;}
 button(parent,"仕分けを確定",()=>{
  const wrong=people.filter(p=>s.dest[p]!==payrollPeople[p].current);
  if(wrong.length){
   if(wrong.some(p=>!s.dest[p])){hint("提出先が未仕分けの明細があります。");return;}
   record(wrong.join("・")+"の提出先を取り消し",true);
   wrong.forEach(p=>s.dest[p]="");
   s.errors.sort++;show(wrong.includes("丙")&&s.errors.sort===1?"moved":"address","sort-"+wrong[0]+"A市");
   hint("仕分けを見直してください。ほかの明細はそのままです。");
   return;
  }
  record("A市に甲・乙、B町に丙");enter(1,"result","sorted");
 });
}
function compareA(parent){
 const group=desk(parent,s.phase!=="compare");
 const ledger=paper(group,"甲の給与台帳（年計）","ledger");
 const a=payrollPeople.甲.amounts;
 row(ledger,"課税対象給与・賞与の支給総額",yen(a[0]));
 row(ledger,"差引支給額（手取り）",yen(a[1]));
 if(s.phase==="compare"){button(parent,"個人別明細を台帳と並べる",()=>{s.phase="select";show("compareSheets","individual");});return;}
 const sheet=paper(group,"甲の個人別明細（模擬見本）","individual");
 const more=add(sheet,"details");
 add(more,"summary","明細のほかの金額欄を見る");
 for(const [i,k] of payrollFields.slice(1).entries()){
  const value=i===0?s.fixed??a[1]:a[i+1];
  const field=add(i>1?more:sheet,"div");
  if(i>1&&s.selected===k)more.open=true;
  row(field,k,yen(value));
  if(s.phase==="select"||s.phase==="flag"){
   const b=button(field,k+"を選ぶ",()=>{s.selected=k;s.phase="flag";save();render("flag");});
   b.setAttribute("aria-pressed",String(s.selected===k));
  }
 }
 sheet.append(more);
 if(s.phase==="flag"){
  const b=button(parent,s.selected+"を要訂正にする",()=>{
   if(s.selected!==payrollFields[1]){record(s.selected+"の訂正指定を取り消し",true);s.selected="";s.phase="select";show("annual","individual");hint("年計が載る欄を、台帳と突き合わせてください。");return;}
   s.phase="edit";record("甲の支払金額を要訂正に指定");save();render("amount");
  });b.id="flag";
 }
 if(s.phase==="edit"){
  const badge=add(sheet,"p","要訂正：支払金額");badge.className="stamp";
  const f=input(sheet,"支払金額の模擬訂正値（円）",s.amount,v=>s.amount=v);f.id="amount";
  button(parent,"甲の訂正を確定",()=>{
   if(number(s.amount)!==a[0]){
    s.errors.amount++;record("甲の訂正値は未確定（判定を取り消し）",true);
    show(s.errors.amount===1?"deposit":"annual","amount");
    hint("入力は保持しました。台帳の年計で、総額と振込額の違いを確認してください。");return;
   }
   s.fixed=a[0];record("甲の支払金額 "+yen(a[1])+" → "+yen(s.fixed));enter(2,"result","corrected");
  });
  undo(parent,"要訂正の指定を取り消す",()=>{record("甲の要訂正指定を取り消し",true);s.selected="";s.phase="select";show(null,"individual");});
 }
 if(s.phase==="result"){
  next(parent,3,"review","review");
  undo(parent,"甲の訂正確定を取り消す",()=>{s.fixed=null;s.phase="edit";record("甲の訂正確定を取り消し",true);show(null,"amount");});
 }
}
function compareB(parent){
 const group=desk(parent,true),a=payrollPeople.乙.amounts;
 for(const label of ["乙の個人別明細","乙の確定した年末調整記録"]){
  const box=paper(group,label);
  payrollFields.slice(2).forEach((k,i)=>row(box,k,yen(a[i+2])));
 }
 if(s.phase==="review")button(parent,"3項目を照合し、一致を記録",()=>{record("乙の明細と年末調整記録は一致");enter(3,"result","reviewed");});
 else next(parent,4,"summary","summary");
}
function summary(parent){
 const group=desk(parent,true);
 const pack=paper(group,"A市分の書類束");
 row(pack,"甲・乙","ともに特別徴収");row(pack,"B町分","丙（A市分には含めない）");
 const sheet=paper(group,"A市分の総括表（模擬）");
 fields.forEach((k,i)=>{
  if(i===4){row(sheet,k,"2枚（固定）");return;}
  if(s.phase==="proof"){row(sheet,k,(s.edits[i]??base[i])+"人");return;}
  if(Object.hasOwn(s.edits,i)){
   const f=input(sheet,k,s.edits[i],v=>s.edits[i]=v);f.id="count-"+i;
   undo(sheet,k+"の訂正だけを取り消す",()=>{delete s.edits[i];record(k+"の訂正を取り消し",true);show(null,"pick-"+i);});
  }else{
   row(sheet,k,base[i]+"人");
   const b=button(sheet,k+"を訂正",()=>{s.edits[i]=base[i];save();render("count-"+i);});b.id="pick-"+i;
  }
 });
 detail(parent,"様式の欄外説明",box=>add(box,"p","受給者総人員は事業所全体。報告人員は提出先分で、徴収方法別の合計および明細書の枚数と突き合わせます。"));
 if(s.phase==="summary"){
  button(parent,"総括表の訂正を確定",()=>{
   if([0,3].some(i=>Object.hasOwn(s.edits,i))||number(s.edits[1]??base[1])!==2||number(s.edits[2]??base[2])!==2){
    s.errors.summary++;record("総括表の訂正案は未確定（判定を取り消し）",true);
    show(Object.hasOwn(s.edits,0)&&s.errors.summary===1?"all":"margin");
    hint("事業所全体の人数と、提出先ごとの人数・徴収区分・明細数を比較してください。不要な訂正はその欄だけ取り消せます。");return;
   }
   s.summaryFixed=true;record("A市の報告人員・特別徴収を各3人から2人に訂正");enter(4,"proof","ordinary");
  });
 }else{
  evidence(parent,"ordinary","提出案内：普通徴収の理由書","A市分は普通徴収0人。普通徴収となる人がいる場合の理由書・仕切り紙は提出先の案内を確認します。");
  next(parent,5,"issue","issue");
  undo(parent,"総括表の訂正確定を取り消す",()=>{s.summaryFixed=false;s.proof=s.proof.filter(k=>k!=="ordinary");record("総括表の訂正確定を取り消し",true);enter(4,"summary","summary");});
 }
}
function issue(parent){
 evidence(parent,"employee","確認資料：受給者への交付","源泉徴収票は従業員への交付が別に必要です。");
 evidence(parent,"deemed","確認資料：税務署へのみなし提出",payrollQuestions.find(q=>q.title.startsWith("対象の源泉徴収票")).explain);
 if(s.phase==="result"){button(parent,"案内メモへ",()=>enter(6,"return"));return;}
 button(parent,"交付の案内を確認",()=>{
  if(!["employee","deemed"].every(v=>s.proof.includes(v))){hint("根拠未記入。交付とみなし提出の両方の資料をメモに添えてください。");return;}
  record("従業員への交付と税務署へのみなし提出を区別");enter(5,"result","distinction");
 });
}
function returnCase(parent){
 const complete=s.fixed!==null&&s.summaryFixed&&["ordinary","employee","deemed"].every(k=>s.proof.includes(k));
 const note=paper(desk(parent),"みどり商店への案内メモ");
 row(note,"期限","令和9年2月1日（月）");
 row(note,"丙の提出先",s.dest.丙+"（令和9年1月1日の住所地）");
 row(note,"甲の支払金額",s.fixed===null?"未確定":yen(s.fixed)+"（給与台帳の年計）");
 row(note,"A市分の総括表",s.summaryFixed?"報告人員2人・特別徴収2人":"未確定");
 row(note,"普通徴収の理由書",s.proof.includes("ordinary")?"普通徴収0人。提出案内の該当行を確認済み":"根拠未記入");
 row(note,"源泉徴収票",["employee","deemed"].every(k=>s.proof.includes(k))?"本人への交付は必要。対象分は税務署へのみなし提出を確認済み":"根拠未記入");
 for(const [label,href] of [
  ["現行の訂正・仕切り紙の手順は提出先の案内を参照（上越市の案内例）","https://www.city.joetsu.niigata.jp/soshiki/zeimu/kyuuyoshiharaihoukokusho.html"],
  ["源泉徴収票の提出と交付の参照（国税庁 No.7411）","https://www.nta.go.jp/taxes/shiraberu/taxanswer/hotei/7411.htm"]
 ])add(add(note,"p"),"a",label).href=href;
 add(note,"p","この記録は模擬訂正です。実際の提出・受付は行いません。");
 if(s.done){add(parent,"p","返却済み（模擬）");return;}
 if(!s.proof.includes("ordinary"))button(parent,"普通徴収の提出案内に戻る",()=>enter(4,"proof","ordinary"));
 if(!["employee","deemed"].every(k=>s.proof.includes(k)))button(parent,"源泉徴収票の確認資料に戻る",()=>enter(5,"issue","issue"));
 const b=button(parent,"案内メモを添えて返却",()=>{if(!complete)return;s.done=true;s.phase="done";record("案内メモを添えて返却（模擬）");show("returned");});
 b.disabled=!complete;
}
function render(focus){
 const parent=by("body");parent.replaceChildren();by("next").replaceChildren();hint("");
 by("stage").textContent="みどり商店｜窓口相談　"+(s.step+1)+" / 7";
 by("title").textContent=titles[s.step];
 const latest=lines[s.spoken.at(-1)];
 if(by("spoken").textContent!==latest)by("spoken").textContent=latest;
 const scene=by("speech").querySelector("picture");
 scene.hidden=s.step!==0;
 [reception,sorting,compareA,compareB,summary,issue,returnCase][s.step](parent);
 const history=by("case-history");
 history.replaceChildren();
 detail(history,"会話履歴",box=>{const list=add(box,"ol");s.spoken.forEach(id=>add(list,"li",lines[id]));});
 detail(history,"対応記録",box=>{
  if(!s.log.length)add(box,"p","まだ対応記録はありません。");
  const list=add(box,"ul");
  s.log.forEach(entry=>add(list,"li",(entry.undone?"取り消し：":"")+entry.label));
 });
 if(focus)by(focus)?.focus();
}
by("speech").querySelector("img").addEventListener("error",()=>{by("speech").querySelector("picture").style.display="none";});
render();
