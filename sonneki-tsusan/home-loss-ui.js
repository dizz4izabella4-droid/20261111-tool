/* 制作: dizz */
const groups=[
  ["共通",[
    ["taxYear","所得の対象年","integer"],["transferDate","譲渡日","date"],["lossAmount","別途算定した譲渡損失（円）","integer"],
    ["lossAmountConfirmed","譲渡損失額を確認した"],["residentialAsset","対象となる居住用資産である"],
    ["oldHomeAcquisitionDate","旧物件の税務上の取得日","date"],["acquisitionDateConfirmed","取得日の引継ぎ等を確認した"],
    ["exclusionsCleared","適用除外なし"],["otherRequirementsConfirmed","その他の共通要件を満たす"]]],
  ["買換え型",[
    ["replacement.acquisitionDate","新居取得日","date"],["replacement.residenceDate","居住開始日（実績または見込み）","date"],
    ["replacement.floorAreaConfirmed","床面積要件（50㎡以上等）を満たす"],["replacement.loanAtAcquisitionYearEnd","取得年末に適格ローンあり"],
    ["replacement.newHomeUnused","未使用住宅である"],["replacement.disasterAreaCheckCleared","区域による除外なし"]],"replacement"],
  ["旧住宅ローン残高型",[
    ["loanBalance.contractDate","売買契約日","date"],["loanBalance.balanceBeforeContract","契約日前日のローン残高（円）","integer"],
    ["loanBalance.qualified","適格ローン（償還期間10年以上等）である"],["salePrice","譲渡対価（円）","integer"]],"loanBalance"],
  ["繰越年の確認（任意）",[
    ["carryforward.judgeYear","判定する所得年（空欄なら省略）","integer"],["carryforward.timelyFirstReturn","発生年の期限内申告済み"],
    ["carryforward.continuousFiling","連続申告済み"],["carryforward.totalIncome","判定年の合計所得金額（円）","integer"],
    ["carryforward.otherRequirementsConfirmed","その他の繰越条件を満たす"]]],
  ["買換え型の繰越条件",[
    ["carryforward.replacementLoanAtJudgeYearEnd","判定年末に適格ローンあり"],["replacement.landOver500","敷地が500㎡を超える"],
    ["replacement.excess500Loss","500㎡超部分の確認済み損失（円）","integer"],["replacement.excess500Confirmed","超過部分の損失額を確認した"]],"replacement"]
];
const form=document.querySelector("#study"), output=document.querySelector("#results");
const integerFields=new Set(),labels={};
for(const [title,fields,mode] of groups){
  const box=document.createElement("fieldset");
  if(mode)box.dataset.mode=mode;
  box.innerHTML=`<legend>${title}</legend>`+fields.map(([name,label,type])=>{
    labels[name]=label;
    if(type==="integer")integerFields.add(name);
    const control=type?`<input name="${name}" ${type==="date"?'type="date"':'inputmode="numeric"'}>`:
      `<select name="${name}"><option value="unconfirmed">未確認</option><option value="yes">はい（確認済み）</option><option value="no">いいえ</option></select>`;
    return `<label>${label}${control}</label>`;
  }).join("");
  document.querySelector("#groups").append(box);
}
const checks={loss:"譲渡損失額",asset:"居住用資産",tenure:"譲渡年1月1日時点で所有5年超",provenance:"取得日の引継ぎ等",exclusions:"適用除外なし",other:"その他の共通要件",acquisition:"新居の取得期間",residence:"居住開始期限",floor:"床面積要件",acquisitionLoan:"取得年末の適格ローン",area:"災害危険区域等の条件",contract:"契約日",qualified:"旧住宅ローンの適格性",positive:"ローン残高が対価を超える",within:"譲渡翌年から3年以内",first:"発生年の期限内申告",continuous:"連続申告",totalIncome:"合計所得3,000万円以下",carryOther:"その他の繰越条件",loan:"判定年末の適格ローン",areaLoss:"500㎡超部分の確認"};
const statuses={eligible:"条件を満たす（練習）",not_eligible:"対象外（練習）",unconfirmed:"未確認"};
const yen=n=>n.toLocaleString("ja-JP")+"円";
function sync(){
  for(const box of form.querySelectorAll("[data-mode]")){
    box.hidden=box.disabled=form.elements.mode.value!=="compare"&&form.elements.mode.value!==box.dataset.mode;
  }
  output.replaceChildren();
}
form.addEventListener("input",sync);
sync();
function add(parent,tag,value){
  const node=document.createElement(tag);node.textContent=value;parent.append(node);return node;
}
function list(parent,conditions){
  const ul=add(parent,"ul","");
  for(const [k,v] of Object.entries(conditions))add(ul,"li",checks[k]+"："+(v===null?"未確認":v?"OK":"NG"));
}
form.addEventListener("submit",event=>{
  event.preventDefault();
  const input={};
  for(const [name,raw] of new FormData(form)){
    const [a,b]=name.split(".");
    const value=integerFields.has(name)&&raw!==""?(/^[0-9]+$/.test(raw)?Number(raw):NaN):raw;
    if(b)(input[a]??={})[b]=value;else input[a]=value;
  }
  const data=getHomeLossStudy(input);
  output.replaceChildren();
  add(output,"h2","算定結果");
  if(!data.ok){add(output,"p","入力内容や日付の前後関係を確認してください。 "+[...new Set(data.errors)].map(k=>labels[k]??k).join("、"));return;}
  if(data.scope==="out_of_scope"){add(output,"p","演習範囲外です。法的な適用可否は判定していません。");return;}
  for(const [mode,r] of Object.entries(data.results)){
    const card=add(output,"article","");
    add(card,"h3",mode==="replacement"?"買換え型":"旧住宅ローン残高型");
    add(card,"p",statuses[r.status]);
    list(card,r.conditions);
    if(r.amount!==null){
      add(card,"strong","その年の通算の対象となり得る譲渡損失額："+yen(r.amount));
      add(card,"p","総合所得への実際の充当額ではありません。");
    }
    const c=r.carryforward;
    if(c){
      add(card,"h4",c.judgeYear+"年の繰越可否（練習）");
      add(card,"p",statuses[c.status]);
      list(card,c.conditions);
      add(card,"p","実際の繰越残高・控除額は算定しません。");
      if(c.basisBeforeOffset!==undefined)add(card,"p","500㎡超部分を除いた発生額（参考）："+yen(c.basisBeforeOffset)+"。これは繰越残高ではありません。");
    }
  }
});
