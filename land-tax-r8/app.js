/* 自作部分のみ：無許可の情報取得・抽出・分析・再現・再利用・改変・公開等は許諾しません。例外・正規制作AIの許諾範囲はRIGHTS参照。 Original portions only: unauthorized information acquisition, extraction, analysis, reproduction, reuse, modification or publication is not permitted where authorization is required. Ordinary play, existing permissions, third-party licenses, legal/GitHub rights and authorized production agents are unaffected. RIGHTS: https://github.com/dizz4izabella4-droid/20261111-tool/blob/main/RIGHTS.md */
/* 制作: dizz */
import {parseInteger,nextDrill,drillUnit} from "./logic.js";
const KEY="landTaxR8.v1", YEAR=2026;
document.addEventListener("keydown",event=>{
  if(event.repeat&&(event.key==="Enter"||event.key===" ")&&
     (event.target instanceof HTMLButtonElement||event.key==="Enter"))event.preventDefault();
});
const el=id=>document.getElementById(id);
const [title,notice,content,feedback,next]=["title","notice","content","feedback","next"].map(el);
const add=(parent,tag,text="")=>{const node=document.createElement(tag);node.textContent=text;parent.append(node);return node;};
function button(parent,label,action,primary=false){
  const b=add(parent,"button",label);b.type="button";
  if(primary)b.className="primary";
  b.onclick=e=>{if(b.isConnected&&!b.disabled){e.preventDefault();action();}};
  return b;
}
function panel(parent){const node=add(parent,"section");node.className="panel";return node;}
function details(parent,label){
  const node=add(parent,"details");add(node,"summary",label);return node;
}
const money=n=>n.toLocaleString("ja-JP")+"円";
const fresh=()=>({schema:1,taxYear:YEAR,dataVersion:1,chapters:{},cases:{},drill:null,onboardingDone:false,location:null});
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
let state=fresh(), storageNote="";
try{
  const raw=localStorage.getItem(KEY);
  if(raw){
    const parsed=JSON.parse(raw);
    if(parsed?.schema!==1||parsed.taxYear!==YEAR||parsed.dataVersion!==1)throw Error();
    state={...fresh(),...parsed};
    for(const key of ["chapters","cases"])if(!object(state[key])){state[key]={};storageNote="一部の保存を初期化しました。";}
  }
}catch{
  storageNote="保存を読み込めなかったため、この教材を初期状態で開きました。";
}
function save(){
  try{localStorage.setItem(KEY,JSON.stringify(state));}
  catch{storageNote="進捗を保存できません。この画面を開いている間は続けられます。";notice.textContent=storageNote;}
}
async function load(name){
  const response=await fetch("./data/2026/"+name+".json");
  if(!response.ok)throw Error("HTTP "+response.status);
  const data=await response.json();
  if(data.version!==1||(name!=="sources"&&data.taxYear!==YEAR)||!Array.isArray(data.items??data.sources))throw Error("教材の版が一致しません");
  return data.items??data.sources;
}
const datasets={};
await Promise.all(["chapters","cases","drills","sources","meta"].map(async name=>{
  try{datasets[name]=await load(name);}catch(error){datasets[name]=null;console.error(name,error.message);}
}));
const chapters=datasets.chapters??[],cases=datasets.cases??[],drills=datasets.drills??[];
const sourceMap=new Map((datasets.sources??[]).map(source=>[source.sourceId,source]));
const meta=datasets.meta?.[0];
if(meta)document.querySelector(".scope").textContent=meta.fiscalYear+"｜賦課期日 "+meta.assessmentDate+"｜"+meta.scope;
const drillSources=meta?.drillSources??[];
function sources(parent,ids){
  const refs=details(parent,"前提と公式出典");
  if(!datasets.sources)add(refs,"p","出典データを読み込めませんでした。");
  for(const id of ids){
    const source=sourceMap.get(id);
    if(source)add(add(refs,"p"),"a",source.title).href=source.url;
  }
}
const attempt=()=>({draft:{},tries:0,result:null});
function validAttempt(p){
  return object(p)&&object(p.draft)&&Number.isInteger(p.tries)&&p.tries>=0&&[null,"correct","assisted"].includes(p.result);
}
function locationValid(loc){
  return loc?.mode==="chapter"&&chapters.some(c=>c.id===loc.id)||
    loc?.mode==="case"&&cases.some(c=>c.id===loc.id)||
    loc?.mode==="drill"&&drills.length&&state.drill;
}
let location=null;
function render(moveFocus=false){
  title.textContent="どこから始めますか";
  notice.textContent=storageNote;
  for(const node of [content,feedback,next])node.replaceChildren();
  if(!location)home();
  else if(location.mode==="chapter")chapter(chapters.find(c=>c.id===location.id));
  else if(location.mode==="case")caseView(cases.find(c=>c.id===location.id));
  else drill();
  if(moveFocus)title.focus();
}
function go(mode,id){
  location=mode?{mode,id}:null;
  if(location)state.location=location;
  save();render(true);
}
el("home").onclick=()=>go();
function status(p){return p?.done?"完了":p?"途中":"未着手";}
function home(){
  const intro=panel(content);
  add(intro,"p","まず学び、架空の窓口で判断します。単元や案件は最初から自由に選べます。");
  const actions=add(intro,"div");actions.className="actions";
  if(chapters.length)button(actions,"学ぶ → 窓口で判断する",()=>{
    const ch=chapters.find(c=>!state.chapters[c.id]?.done);
    ch?go("chapter",ch.id):el("cases-menu").focus();
  },true);
  if(drills.length)button(actions,"反復ドリル",()=>go("drill"));
  if(locationValid(state.location)){
    const last=state.location;
    button(actions,"続きから",()=>go(last.mode,last.id));
  }
  const lesson=panel(content);
  add(lesson,"h3","学習・6章");
  chapters.forEach((c,i)=>button(add(lesson,"p"),"第"+(i+1)+"章 "+c.title+"｜"+status(state.chapters[c.id]),()=>go("chapter",c.id)));
  if(!datasets.chapters)add(lesson,"p","章データを読み込めませんでした。");
  const practice=panel(content);
  const heading=add(practice,"h3","窓口実践・2件");heading.id="cases-menu";heading.tabIndex=-1;
  cases.forEach((c,i)=>button(add(practice,"p"),"ケース"+(i===0?"A":"B")+" "+c.title+"｜"+status(state.cases[c.id]),()=>go("case",c.id)));
  if(!datasets.cases)add(practice,"p","案件データを読み込めませんでした。");
  if(!datasets.drills)add(content,"p","ドリルデータを読み込めませんでした。");
}
function actions(parent){const node=add(parent,"div");node.className="actions";return node;}
function radio(parent,name,label,list,value,update){
  const box=add(parent,"fieldset");add(box,"legend",label);
  list.forEach((option,i)=>{
    const lab=add(box,"label");lab.className="option";
    const field=add(lab,"input");
    field.type="radio";field.name=name;field.value=i;field.checked=value===i;
    field.onchange=()=>{update(i);save();};
    add(lab,"span",option);
  });
  return box;
}
function numeric(parent,label,draft){
  const field=add(add(parent,"label",label),"input");
  field.inputMode="numeric";field.autocomplete="off";field.value=draft.yen??"";
  field.oninput=()=>{draft.yen=field.value;save();};
  return field;
}
function grade(p,check,why,hint,done,solution=why){
  if(p.result){
    feedback.textContent=(p.result==="correct"?"✓ 正解。":"→ 解説で確認（支援あり）。")+(p.result==="correct"?why:solution);
    button(next,"次へ",done,true);
    return;
  }
  const form=content.querySelector("form");
  const b=add(form,"button","確認する");b.className="primary";
  function offer(){
    if(p.tries<3||next.childElementCount)return;
    button(next,"解説を見て進む",()=>{p.result="assisted";save();render(true);});
  }
  if(p.tries&&p.lastMessage)feedback.textContent=p.lastMessage;
  offer();
  form.onsubmit=e=>{
    e.preventDefault();
    if(!form.isConnected||p.result||e.submitter?.disabled)return;
    const result=check();
    if(result.ok){p.result="correct";save();render(true);return;}
    if(result.invalid){feedback.textContent=result.message;return;}
    p.tries++;
    if(!Object.hasOwn(p,"firstWrong"))p.firstWrong=structuredClone(p.draft);
    p.lastMessage="× "+result.message+(p.tries>=2&&hint?" ヒント："+hint:"");
    save();feedback.textContent=p.lastMessage;offer();
  };
}
function question(parent,item,p){
  const [prompt,answer,why,choices,wrong,unit="円"]=item;
  const form=add(parent,"form");
  let read;
  if(choices){
    radio(form,"answer",prompt,choices,p.draft.choice,v=>p.draft.choice=v);
    read=()=>p.draft.choice;
  }else{
    numeric(form,prompt+"（入力単位："+unit+"、整数）",p.draft);
    read=()=>parseInteger(p.draft.yen,unit);
  }
  return ()=>{const value=read();return value==null
    ?{invalid:true,message:choices?"選択肢を選んでください。":"指定の単位で、非負の整数を正しい桁区切りで入力してください。"}
    :{ok:value===answer,message:choices?wrong?.[value]||"選んだ区分を資料と突き合わせてください。":why};};
}
function chapter(c){
  const limit=c.beats.length+c.example.length;
  let p=state.chapters[c.id];
  if(!object(p)||!Number.isInteger(p.at)||p.at<0||p.at>limit+1||!validAttempt(p.practice)){
    if(p)notice.textContent="この章の保存を初期化しました。";
    p=state.chapters[c.id]={at:0,practice:attempt()};
    save();
  }
  title.textContent=c.title;
  if(p.at<c.beats.length){
    const [row,question,explanation]=c.beats[p.at];
    const speech=add(content,"p",question);speech.className="speech";
    const flow=add(content,"ol");flow.className="flow";
    c.rows.forEach((label,i)=>{
      const li=add(flow,"li",(row===i?"確認中：":"")+label);
      if(row===i)li.setAttribute("aria-current","step");
    });
    add(content,"p",explanation);
  }else if(p.at<limit){
    add(content,"h3","架空資料で見る手本");
    const steps=add(content,"ol");
    c.example.slice(0,p.at-c.beats.length+1).forEach(line=>add(steps,"li",line));
  }else if(p.at===limit){
    add(content,"h3","小実習");
    const q=p.practice;
    const check=q.result?null:question(content,c.practice,q);
    grade(q,check,c.practice[2],"図と手本を振り返ってください。",()=>{
      p.at++;p.done=true;state.onboardingDone=chapters.every(ch=>state.chapters[ch.id]?.done);
      save();render(true);
    });
  }else{
    add(content,"p",p.practice.result==="assisted"?"完了（支援あり）":"完了（自力正答）");
    const following=chapters[chapters.indexOf(c)+1];
    add(content,"p",following?"次は「"+following.title+"」です。":"窓口実践で資料を読んで判断しましょう。");
    if(following)button(content,"次の章へ",()=>go("chapter",following.id),true);
    else cases.forEach((item,i)=>button(add(content,"p"),"ケース"+(i?"B":"A")+" "+item.title,()=>go("case",item.id)));
    button(content,"この章を読み直す",()=>{delete state.chapters[c.id];render(true);});
  }
  if(p.at<limit)button(next,p.at===limit-1?"小実習へ":"次へ",()=>{p.at++;save();render(true);},true);
  if(c.tables&&p.at>=c.beats.length){
    const comparison=details(content,"住宅用地と商業地等の負担調整表");
    for(const [label,rows] of c.tables){
      const table=add(comparison,"table");
      add(table,"caption",label);
      const header=add(add(table,"thead"),"tr");
      for(const col of ["負担水準","決定課標"])add(header,"th",col).scope="col";
      const body=add(table,"tbody");
      for(const [level,standard] of rows){
        const tr=add(body,"tr");
        add(tr,"th",level).scope="row";
        add(tr,"td",standard);
      }
    }
  }
  sources(content,c.sources);
}
function caseView(c){
  let p=state.cases[c.id];
  const ids=c.docs.map(doc=>doc[0]);
  if(!object(p)||!Number.isInteger(p.at)||!c.steps[p.at]||!Array.isArray(p.steps)||
     p.steps.length!==c.steps.length||!p.steps.every(validAttempt)||!Array.isArray(p.opened)||!p.opened.every(id=>ids.includes(id))){
    if(p)notice.textContent="この案件の保存を初期化しました。";
    p=state.cases[c.id]={at:0,steps:c.steps.map(attempt),opened:[],tab:ids[0],done:false};
    save();
  }
  const step=c.steps[p.at],a=p.steps[p.at], rows=c.docs.flatMap(d=>d[2]).concat(c.worksheetRows??[]);
  title.textContent=c.title;
  add(content,"p","窓口実践　"+(p.at+1)+" / "+c.steps.length).className="meta";
  const speech=add(content,"p",p.done?"対応メモを受け取りました。":step.line);speech.className="speech";
  const grid=add(content,"div");grid.className="grid";
  const docs=add(grid,"section"), work=add(grid,"section");
  add(docs,"h3","預かった資料");
  if(step.focusDocIds.length)add(docs,"p","今回の参照："+c.docs.filter(d=>step.focusDocIds.includes(d[0])).map(d=>d[1]).join("、")).className="meta";
  const tabs=actions(docs);
  c.docs.forEach(doc=>{
    const b=button(tabs,doc[1]+(p.opened.includes(doc[0])?" ✓":""),()=>{
      p.tab=doc[0];
      if(!p.opened.includes(doc[0]))p.opened.push(doc[0]);
      save();render();document.getElementById("doc-"+doc[0])?.focus();
    });
    b.id="doc-"+doc[0];b.setAttribute("aria-pressed",String(p.tab===doc[0]&&p.opened.includes(doc[0])));
  });
  const doc=c.docs.find(d=>d[0]===p.tab);
  if(doc&&p.opened.includes(doc[0])){
    const paper=panel(docs);paper.classList.add("paper");
    add(paper,"h3",doc[1]);
    doc[2].forEach(([id,label,amount, note])=>{
      const text=label+(amount==null?"":"　"+money(amount))+(note?"　"+note:"");
      if(step.type==="evidence"&&!a.result){
        const lab=add(paper,"label");lab.className="option";
        const box=add(lab,"input");box.type="checkbox";box.checked=a.draft[id]===true;
        box.onchange=()=>{a.draft[id]=box.checked;save();};
        add(lab,"span",text);
      }else add(paper,"p",text);
    });
  }
  add(work,"h3",step.task);
  const history=details(content,"対応記録を読み返す");
  c.steps.slice(0,p.at+1).forEach((entry,i)=>{
    add(history,"p",entry.line);
    if(p.steps[i].result)add(history,"p",(p.steps[i].result==="assisted"?"支援あり：":"確認済み：")+entry.why);
  });
  sources(content,c.sources);
  if(step.type==="finish"){
    if(step.principle)add(work,"p",step.principle);
    add(work,"p",step.why);
    if(p.done){add(work,"p","返却済み（模擬）");button(work,"学習ホームへ",()=>go());}
    else {
      const b=button(work,"対応メモと書類を返却",()=>{
        if(p.done||!p.steps.slice(0,p.at).every(x=>x.result))return;
        p.done=true;a.result="correct";save();render(true);
      },true);
      b.disabled=!p.steps.slice(0,p.at).every(x=>x.result);
    }
    return;
  }
  let check,solution=step.why;
  if(!a.result){
    const form=add(work,"form");
    if(step.type==="open")check=()=>({ok:p.opened.length===ids.length,invalid:p.opened.length!==ids.length,message:"未確認の資料を開いてください。"});
    if(step.type==="sort"){
      const entries=Object.entries(step.expected);
      for(const [id] of entries){
        const row=rows.find(r=>r[0]===id);
        radio(form,id,row[1]+(row[2]==null?"":" "+money(row[2]))+(row[3]?"："+row[3]:""),step.choices,a.draft[id],v=>a.draft[id]=v);
      }
      check=()=>{
        if(entries.some(([id])=>a.draft[id]==null))return {invalid:true,message:"対象行をすべて仕分けてください。"};
        const wrong=entries.filter(([id,value])=>a.draft[id]!==value);
        return {ok:!wrong.length,message:"見直す行："+wrong.map(([id])=>rows.find(r=>r[0]===id)[1]).join("、")};
      };
      solution=entries.map(([id,v])=>rows.find(r=>r[0]===id)[1]+" → "+step.choices[v]).join("／")+"。"+step.why;
    }
    if(step.type==="evidence"){
      solution=step.expected.map(id=>rows.find(r=>r[0]===id)[1]).join("、")+"。"+step.choices[step.reason]+"。"+step.why;
      radio(form,"reason","判断理由",step.choices,a.draft.reason,v=>a.draft.reason=v);
      check=()=>{
        const chosen=rows.filter(([id])=>a.draft[id]===true).map(([id])=>id);
        if(!chosen.length||a.draft.reason==null)return {invalid:true,message:"資料の行と判断理由を選んでください。"};
        const matches=chosen.length===step.expected.length&&chosen.every(id=>step.expected.includes(id));
        return {ok:matches&&a.draft.reason===step.reason,message:matches?"選んだ根拠と判断理由が一致していません。":"根拠に添える資料の行を見直してください。"};
      };
    }
    if(step.type==="yen"){
      numeric(form,step.task,a.draft);
      check=()=>{const num=parseInteger(a.draft.yen);return num==null?{invalid:true,message:"正しい円整数を入力してください。"}:{ok:num===step.expected,message:step.hint};};
    }
  }
  grade(a,check,step.why,step.hint,()=>{p.at++;save();render(true);},solution);
}
function startDrill(pool,review=false){
  state.drill={pool,seen:[],current:pool[0],attempts:{},review};
  go("drill");
}
function drill(){
  title.textContent="反復ドリル";
  const known=new Set(drills.map(x=>x[0]));
  let d=state.drill;
  if(d&&(!object(d)||!Array.isArray(d.pool)||!d.pool.every(id=>known.has(id))||
     !Array.isArray(d.seen)||!d.seen.every(id=>d.pool.includes(id))||!object(d.attempts)||
     !Object.values(d.attempts).every(validAttempt)||(d.current!==null&&!d.pool.includes(d.current)))){
    d=state.drill=null;save();notice.textContent="ドリルの保存を初期化しました。";
  }
  if(!d){
    if(!drills.length){add(content,"p","ドリルを読み込めませんでした。");return;}
    button(content,"全24問を始める",()=>startDrill(drills.map(x=>x[0])),true);
    (meta?.drillTitles??chapters.map(ch=>ch.title)).forEach((label,i)=>button(add(content,"p"),label+"（4問）",()=>startDrill(drills.filter(x=>drillUnit(x[0])===i).map(x=>x[0]))));
    return;
  }
  if(!d.current){
    const all=Object.values(d.attempts);
    const weak=d.seen.filter(id=>d.attempts[id]?.tries>0||d.attempts[id]?.result==="assisted");
    add(content,"p",d.review?"復習セットを完了しました。":"セットを完了しました。");
    add(content,"p","自力正答 "+all.filter(a=>a.result==="correct").length+"件 ／ 支援あり "+all.filter(a=>a.result==="assisted").length+"件 ／ 苦手 "+weak.length+"件");
    if(weak.length){
      const list=details(content,"苦手だった設問");
      weak.forEach(id=>add(list,"p",drills.find(x=>x[0]===id)[1]));
      button(content,"苦手だけ復習",()=>startDrill([...new Set(weak)],true));
    }
  }else{
    const [id,raw,answer,why,choices,wrong,inputUnit]=drills.find(x=>x[0]===d.current);
    const prompt=raw;
    add(content,"p",(d.review?"苦手復習":"セット")+" "+(d.seen.length+1)+" / "+d.pool.length);
    if(!d.attempts[id]){d.attempts[id]=attempt();save();}
    const a=d.attempts[id],check=a.result?null:question(content,[prompt,answer,why,choices,wrong,inputUnit],a);
    if(a.result)add(content,"p",prompt);
    const unit=drillUnit(id);
    sources(content,drillSources[unit]??[]);
    grade(a,check,why,["1月1日の所有・現況・登記地積を区別します。","標準宅地の価格と各筆の評価を区別します。","現況、勧告の有無、工事資料を確認します。","床面積10倍と戸数×200㎡を分けます。","住宅と商業地等の負担水準の分母を分けます。","評価・本則・決定課標と土地だけの合計を確認します。"][unit],()=>{
      d.seen.push(id);
      d.current=nextDrill(d.pool,d.seen,id,a.tries>0);
      save();render(true);
    });
  }
  const reset=details(content,"ドリルの進捗をリセット");
  button(reset,"このドリルだけ最初から",()=>{state.drill=null;save();render(true);});
}
render();
