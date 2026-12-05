/* 制作: dizz。給与支払報告書の教材専用画面。 */
"use strict";
const key="payroll_study_progress_v1";
const el=id=>document.getElementById(id);
const stageNames=["相談・早見表","個人別明細の見方","記入演習","総括表","指導ロールプレイ"];
const end=payrollQuestions.length;
const fresh=()=>({version:1,index:-1,passed:false,missed:[],retry:false});
let state=fresh();
const questionIndex=i=>Number.isInteger(i)&&i>=0&&i<end;
try {
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved?.version===1&&(questionIndex(saved.index)||saved.index===-1||saved.index===end)&&
     typeof saved.passed==="boolean"&&typeof saved.retry==="boolean"&&Array.isArray(saved.missed)&&saved.missed.every(questionIndex)&&
     (!saved.retry||saved.missed.includes(saved.index)))state=saved;
} catch {}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
function add(parent,tag,label){
  const node=document.createElement(tag);
  node.textContent=label;
  parent.append(node);
  return node;
}
function action(parent,label,fn,wide=false){
  const b=add(parent,"button",label);
  b.type="button";b.onclick=fn;
  if(wide)b.className="choice";
  return b;
}
const money=n=>n.toLocaleString("ja-JP")+"円";
function rows(parent,entries){
  const dl=add(parent,"dl","");
  for(const [k,v] of entries){add(dl,"dt",k);add(dl,"dd",v);}
}
function material(parent,source){
  if(!source||source==="specimen")return;
  if(source==="dates"){
    add(parent,"p","みどり商店（架空）。甲・乙・丙は年末および令和9年1月1日在職、全員特別徴収。丙は令和8年6月に転居しました。");
    rows(parent,Object.entries(payrollPeople).map(([name,p])=>[name,"令和8年1月1日 "+p.old+" ／ 令和9年1月1日 "+p.current]));
    return;
  }
  const person=source[0],kind=source.slice(1),a=payrollPeople[person].amounts;
  if(kind!=="adjust"){
    add(parent,"h3",person+"の給与台帳（年計）");
    rows(parent,[["課税対象給与・賞与の支給総額（年計）",money(a[0])],["差引支給額（手取り）",money(a[1])]]);
  }
  if(kind!=="ledger"){
    add(parent,"h3",person+"の確定した年末調整記録");
    rows(parent,payrollFields.slice(2).map((field,i)=>[field,money(a[i+2])]));
  }
}
function move(index,retry=false){
  state.index=index;state.retry=retry;state.passed=false;
  save();render();el("title").focus();
}
function answer(ok,reason){
  if(state.passed)return;
  const q=payrollQuestions[state.index];
  if(ok)state.passed=true;
  else if(!state.missed.includes(state.index))state.missed.push(state.index);
  save();
  el("feedback").textContent=ok?"正解。"+q.explain:"不正解。"+reason;
  if(ok)showNext();
}
function showNext(){
  for(const control of el("body").querySelectorAll("input,button"))control.disabled=true;
  if(payrollQuestions[state.index].type==="counts"&&!el("corrected-counts")){
    const corrected=add(el("body"),"section","");
    corrected.id="corrected-counts";
    add(corrected,"h3","訂正後のA市分");
    rows(corrected,[["受給者総人員","3人"],["報告人員","2人"],["特別徴収","2人"],["普通徴収","0人"],["明細書","2枚"]]);
  }
  const back=state.retry;
  action(el("next"),back?"振り返りに戻る":"次へ",()=>move(back?end:state.index+1));
}
function number(text){
  const normalized=text.trim().replace(/[０-９]/g,v=>String(v.charCodeAt(0)-0xff10)).replace(/，/g,",");
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(normalized))return null;
  const n=Number(normalized.replaceAll(",",""));
  return Number.isSafeInteger(n)?n:null;
}
function numberForm(parent,q){
  const counts=q.type==="counts", labels=counts?q.labels:[q.label];
  if(counts)add(parent,"p","訂正前：受給者総人員3人／報告人員3人／特別徴収3人／普通徴収0人。明細書は2枚（固定）。");
  const form=add(parent,"form","");
  const fields=labels.map((label,i)=>{
    const input=add(add(form,"label",label),"input","");
    input.inputMode="numeric";
    input.autocomplete="off";
    input.value=counts?q.initial[i]:q.initial??"";
    return input;
  });
  if(state.passed)fields.forEach((f,i)=>f.value=counts?q.answer[i]:q.answer);
  add(form,"button",counts?"訂正を確認する":"記入を確認する");
  form.onsubmit=e=>{
    e.preventDefault();
    const values=fields.map(f=>number(f.value));
    if(values.includes(null)){answer(false,"空欄や桁の区切りを確認し、整数を入力してください。");return;}
    if(counts){
      const [total,reported,special,ordinary]=values;
      const problems=[];
      if(total!==3)problems.push("受給者総人員は事業所全体の3人です。");
      if(reported!==2)problems.push("報告人員はA市分の甲・乙の2人です。");
      if(special!==2||ordinary!==0)problems.push("A市の2人は両方とも特別徴収です。");
      if(reported!==special+ordinary||reported!==2)problems.push("報告人員、徴収方法別の合計、明細書2枚を突き合わせてください。");
      answer(problems.length===0,problems.join(""));
    }else answer(values[0]===q.answer,q.hints[values[0]]??"桁や確認資料の欄を見直してください。");
  };
}
function ordering(parent,q){
  let selected=state.passed?[...q.answer]:[];
  const controls=add(parent,"div","");
  const selectedText=add(parent,"ol","");
  selectedText.setAttribute("aria-label","選んだ順序");
  const redraw=()=>{
    selectedText.replaceChildren();
    selected.forEach(i=>add(selectedText,"li",guidanceParts[i]));
    [...controls.querySelectorAll("button")].forEach((b,i)=>b.disabled=selected.includes(i));
  };
  guidanceParts.forEach((part,i)=>action(controls,part,()=>{selected.push(i);redraw();undo.focus();},true));
  const undo=action(parent,"最後の文を取り消す",()=>{
    const last=selected.pop();redraw();
    if(last!==undefined)controls.querySelectorAll("button")[last].focus();
  },true);
  action(parent,"案内文を確認する",()=>{
    if(selected.includes(1)){answer(false,"こちらで再計算する案内は不要です。給与台帳の確定した金額を使います。");return;}
    const correct=selected.length===3&&selected.every((v,i)=>v===q.answer[i]);
    answer(correct,"先に資料、次に記入欄と金額、最後に誤記の理由と直し方を案内してください。");
  },true);
  redraw();
}
function render(){
  const parent=el("body");
  parent.replaceChildren();el("next").replaceChildren();el("feedback").textContent="";
  if(state.index===-1){
    el("stage").textContent="新任者向け";
    el("title").textContent="みどり商店の給与担当者を案内しましょう";
    add(parent,"p","令和9年度（令和8年分）。架空資料で給与支払報告書の読み方と記入指導を練習します。見本は教材専用で、正式様式ではありません。");
    const picture=add(parent,"picture","");
    picture.className="payroll-counter";
    const mobile=add(picture,"source","");
    mobile.media="(max-width: 600px)";
    mobile.srcset="assets/tax-b-counter-sp.webp";
    mobile.width=720;
    mobile.height=540;
    const illustration=add(picture,"img","");
    illustration.alt="市区町村の窓口で職員が小売店の担当者に説明している";
    illustration.width=1280;
    illustration.height=720;
    illustration.addEventListener("error",()=>picture.remove(),{once:true});
    illustration.src="assets/tax-b-counter-pc.webp";
    const materials=add(parent,"details","");
    add(materials,"summary","確認資料を開く（甲・乙・丙）");
    for(const person of Object.keys(payrollPeople))material(materials,person+"both");
    action(parent,"はじめる",()=>move(0));return;
  }
  if(state.index===end){
    el("stage").textContent="S6 終了・振り返り";
    el("title").textContent="演習が完了しました";
    const checklist=add(parent,"ul","");
    payrollChecklist.forEach(item=>add(checklist,"li",item));
    add(parent,"h3","補足：今回の在職者ケースとは別の取扱い");
    add(parent,"p","年途中の退職者は退職時の住所地に提出します。年中の支払額が30万円以下の退職者は法定の提出を省略できますが、自治体から提出を求められることがあります。電子提出の義務は自治体等の案内も確認します。");
    if(state.missed.length){
      add(parent,"h3","間違えた設問を再挑戦");
      [...state.missed].sort((a,b)=>a-b).forEach(i=>action(parent,payrollQuestions[i].title,()=>move(i,true),true));
    }
    action(parent,"最初から（給与支払報告書のみ）",()=>{
      if(!confirm("給与支払報告書の進捗だけをリセットしますか？"))return;
      try{localStorage.removeItem(key);}catch{}
      state=fresh();render();el("title").focus();
    },true);
    return;
  }
  const q=payrollQuestions[state.index];
  el("stage").textContent="S"+q.stage+" "+stageNames[q.stage-1]+(state.retry?"（再挑戦）":"")+" ／ "+(state.index+1)+" / "+end;
  el("title").textContent=q.title;
  material(parent,q.source);
  if(q.type==="specimen"){
    const amounts=payrollPeople.甲.amounts;
    const values=["A市",...([0,2,3,4].map(i=>money(amounts[i])))];
    add(parent,"p","甲の個人別明細書（模擬見本）");
    payrollFields.forEach((field,i)=>action(parent,field+" "+values[i],()=>answer(i===q.answer,fieldNotes[i]+" 設問の説明と見本の欄を突き合わせてください。"),true));
  }else if(q.type==="amount"||q.type==="counts")numberForm(parent,q);
  else if(q.type==="order")ordering(parent,q);
  else q.options.forEach((option,i)=>action(parent,option,()=>answer(i===q.answer,q.hints[i]),true));
  if(state.passed){el("feedback").textContent="正解。"+q.explain;showNext();}
}
render();
if(state.index>=0&&state.index<end&&!state.passed)el("feedback").textContent="保存した設問から再開しました。";
