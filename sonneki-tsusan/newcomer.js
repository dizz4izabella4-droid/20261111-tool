/* 制作: dizz。架空の研修ケース NC-001。 */
"use strict";
const key="newcomer_progress_v1";
const screens=["intro","year","expense","inquiry","reply","math","breakdown","review","handoff","supplement","recheck","done"];
const docs=[
  ["店舗賃貸借契約書・家賃領収書","第三者から借りた事業専用店舗。家賃は月50,000円×12か月＝600,000円。用途欄が事業専用のため按分不要。",0,"契約書の用途欄を確認してください。"],
  ["自宅通信費請求書と事業割合メモ","年間120,000円。この教材の利用時間記録では事業50%（60,000円）。この割合は本件の記録に基づきます。",1,"全額では私用を含み、ゼロでは根拠のある事業分を落とします。"],
  ["家族旅行の領収書","宿泊費80,000円。但し書きは「家族旅行」。私用は経費になりません。",2,"但し書きの用途を確認してください。"],
  ["かすれたレシート","30,000円。品名も用途も読めません。照会するまで用途を断定できません。",3,"根拠なしに全額・按分・私用と断定できません。"],
  ["地域情報誌の広告掲載料の請求書・領収書","210,000円。費目は広告掲載料で、用途は自社サービスの宣伝です。",0,"費目と用途を確認してください。"]
];
const review=[
  ["書類の種類",0,"提出用確定申告書と青色申告決算書が揃っています。"],
  ["年分",1,"決算書の年分欄が空欄です。"],
  ["決算書の青色申告特別控除前の所得",0,"確定した計算結果の2,100,000円と一致します。"],
  ["申告書の事業所得の欄",2,"控除後の欄へ同額を転記せず、担当者に照会します。"]
];
const paper="<p>提出用確定申告書：令和8年分</p><p>青色申告決算書：年分は空欄、青色申告特別控除前の所得は2,100,000円。</p>";
const corrected="<p>補足提出：年分記入済みの青色申告決算書（令和8年分、青色申告特別控除前2,100,000円）</p>";
const title=document.querySelector("#title"), screen=document.querySelector("#screen"), feedback=document.querySelector("#feedback");
let p={version:1,s:"intro",i:0};
try {
  const saved=JSON.parse(localStorage.getItem(key));
  const limit={expense:4,review:3,recheck:1}[saved?.s]??0;
  if(saved?.version===1&&screens.includes(saved.s)&&Number.isInteger(saved.i)&&saved.i>=0&&saved.i<=limit)p=saved;
} catch {}
function go(s,i=0,message=""){
  p={version:1,s,i};
  try{localStorage.setItem(key,JSON.stringify(p));}catch{}
  render(message);
  title.focus();
}
function view(heading,html){title.textContent=heading;screen.innerHTML=html;}
function action(label,fn){
  const b=document.createElement("button");
  b.type="button";b.textContent=label;b.onclick=fn;
  screen.append(b);
}
function quiz(question,choices,correct,hint,next,gate=()=>true){
  const f=document.createElement("form");
  f.innerHTML=`<fieldset><legend>${question}</legend>${choices.map((v,i)=>`<label><input type="radio" name="answer" value="${i}"> ${v}</label>`).join("")}</fieldset><button>回答を確認する</button>`;
  f.onsubmit=e=>{
    e.preventDefault();
    if(!gate()){feedback.textContent="先に資料を開いて、根拠を確認してください。";return;}
    const answer=new FormData(f).get("answer");
    if(answer===null){feedback.textContent="選択肢を1つ選んでください。";return;}
    if(Number(answer)!==correct){feedback.textContent="不正解。"+hint;return;}
    next();
  };
  screen.append(f);
}
function render(message=""){
  resetLink.hidden=p.s==="intro"||p.s==="done";
  feedback.textContent=message;
  const categories=["全額","事業分だけ","対象外","確認待ち"];
  const matches=["一致","不足","担当者に照会"];
  switch(p.s){
  case "intro":
    view("必要経費の計算から確定申告受付まで","<p>NC-001 来訪者A（架空）。個人で営むデザイン業（サービス業、商品在庫なし）、青色申告者。所得税は紙で提出します。令和8年分の売上は年間集計表で確認済みの3,000,000円。収入・費用はすべて令和8年分です。</p><p>証ひょうは取引の事実を示す書類、照会は問い合わせて確認することです。必要経費は事業に必要な費用。家事関連費は事業と私用の両方に関わる費用で、根拠のある事業分を分けます。</p><p>架空資料による模擬演習です。自治体や税務署の内部手順・決裁を示すものではありません。書類は送信されません。</p>");
    action("はじめる",()=>go("year"));break;
  case "year":
    view("来訪者の本人確認と対象年分を確認しましょう","<p>来訪者A（架空）：本人確認済みカード</p><p>年間集計表：令和8年分。</p>");
    quiz("対象年分",["令和7年分","令和8年分","令和9年分"],1,"案件の前提は令和8年分です。前提文をもう一度確認してください。",()=>go("expense",0,"正解。令和8年分です。"));break;
  case "expense": {
    const i=p.i,[name,evidence,correct,hint]=docs[i];
    view("資料を開いて経費を分類しましょう",`<details><summary>資料を開く：D${i+1} ${name}</summary><p>${evidence}</p></details>`);
    quiz("取扱いを選択",categories,correct,hint,()=>{
      const next=["用途欄が事業専用のため按分不要です。","記録に基づく事業分は60,000円です。","家族旅行は私用です。","現時点では確認待ちです。","自社サービスの広告費です。"];
      go(i===3?"inquiry":i===4?"math":"expense",i<3?i+1:0,"正解。"+next[i]);
    },()=>screen.querySelector("details").open);break;
  }
  case "inquiry":
    view("D4は確認待ちです","<p>品名と用途が不明なため、確定計算には進めません。</p>");
    action("照会する",()=>go("reply"));break;
  case "reply":
    view("D4の照会回答を確認しましょう","<details><summary>回答を開く：D4-R 購入店の明細の写し</summary><p>事業専用のプリンターインク・用紙 30,000円。</p></details>");
    quiz("確定区分",categories,0,"照会回答で事業専用の消耗品と確認できました。",()=>go("expense",4,"正解。30,000円を全額算入します。"),()=>screen.querySelector("details").open);break;
  case "math": {
    view("経費計と、青色申告特別控除前の所得を計算しましょう","<p>売上3,000,000円。確定した資料の金額は順に600,000円、通信費120,000円の事業50%、私用80,000円は対象外、照会済み30,000円、広告210,000円です。</p><form><label>経費計（円）<input name='expense' inputmode='numeric' autocomplete='off'></label><label>青色申告特別控除前の所得（円）<input name='income' inputmode='numeric' autocomplete='off'></label><button>計算を確認する</button></form>");
    screen.querySelector("form").onsubmit=e=>{
      e.preventDefault();
      const [cost,income]=new FormData(e.currentTarget).values();
      if(!/^\d+$/.test(cost)||!/^\d+$/.test(income)){feedback.textContent="未確定。空欄や小数を避け、カンマなしの円整数を2つ入力してください。";return;}
      if(+cost!==900000){
        feedback.textContent="不正解。"+({980000:"家族旅行の私用分を除いてください。",960000:"通信費は根拠のある事業分だけです。",870000:"照会で確定した事業用消耗品を加えてください。"}[+cost]??"確定した資料の事業分を足し直してください。");return;
      }
      if(+income!==2100000){feedback.textContent="不正解。売上から確定経費を引いてください。";return;}
      go("breakdown",0,"正解。計算が確定しました。");
    };break;
  }
  case "breakdown":
    view("確定した計算の内訳","<p>経費900,000円＝600,000＋60,000＋0＋30,000＋210,000</p><p>青色申告特別控除前の所得2,100,000円＝3,000,000－900,000</p>");
    action("提出書類の確認へ",()=>go("review"));break;
  case "review": {
    const i=p.i,[q,answer,hint]=review[i];
    view("提出用申告書と青色申告決算書を突き合わせましょう",paper);
    quiz(q,matches,answer,hint,()=>go(i===3?"handoff":"review",i===3?0:i+1,"正解。"+hint));break;
  }
  case "handoff":
    view("不足を案内し、確認を担当者に引き継ぎましょう",paper);
    quiz("どのように案内しますか",["決算書の年分欄が空欄であることを伝え、確認を担当者に引き継ぐ","受理できないと告げて書類を返す","受付者が勝手に年分を記入する"],0,"受理を拒否する判断や、受付側による書類への記入は行いません。不足を伝え、担当者に引き継いでください。",()=>go("supplement",0,"正解。不足を案内して引き継ぎました。"));break;
  case "supplement":
    view("補足資料が届きました","<p>補足資料を開いて再確認します。ここでの進行条件はゲームの演出で、法的な受理拒否とは別です。</p>");
    action("補足資料を開く",()=>go("recheck"));break;
  case "recheck":
    view("補足資料でもう一度突き合わせましょう",corrected+"<p>提出用確定申告書：令和8年分。</p>");
    quiz(p.i===0?"年分":"青色申告特別控除前の所得",matches,0,"補足資料の記載をもう一度確認してください。",()=>p.i===0?go("recheck",1,"正解。年分は一致しています。"):go("done",0,"正解。補足資料の金額も一致しています。"));break;
  case "done":
    view("ゲーム内の受付を完了しました（模擬）","<p>受付は税額・申告内容の承認ではありません。国税庁の紙提出では控えに収受日付印を押しません。電子申告は受信通知で確認できます。</p>");
    action("最初から（新任者向けのみ）",reset);break;
  }
}
function reset(){
  if(!confirm("新任者向けの進捗だけをリセットしますか？"))return;
  try{localStorage.removeItem(key);}catch{}
  p={version:1,s:"intro",i:0};render();title.focus();
}
const resetLink=document.createElement("button");
resetLink.type="button";
resetLink.textContent="新任者向けの進捗をリセット";
resetLink.onclick=reset;
document.querySelector("footer").prepend(resetLink);
render(p.s==="intro"?"":"保存した進捗を再開しました。");
