/* 自作部分のみ：無許可の情報取得・抽出・分析・再現・再利用・改変・公開等は許諾しません。例外・正規制作AIの許諾範囲はRIGHTS参照。 Original portions only: unauthorized information acquisition, extraction, analysis, reproduction, reuse, modification or publication is not permitted where authorization is required. Ordinary play, existing permissions, third-party licenses, legal/GitHub rights and authorized production agents are unaffected. RIGHTS: https://github.com/dizz4izabella4-droid/20261111-tool/blob/main/RIGHTS.md */
/* 制作: dizz。年分別の損益通算・繰越控除計算。法令適合をこの教材だけで認定しない。 */
(function(global){
"use strict";
const policy2026=Object.freeze({
  normalizeDividend(g){if(g.major&&g.dm==="separate")return {dm:"total",majorFix:true};return {dm:g.dm,majorFix:false};},
  isNisa(g){return g.account==="nisa";},
  canOffsetListedDividend(g,dm,nisa){return dm==="separate"&&g.file&&!nisa;},
  canOffsetHomeLoss(g,realNet){return realNet<0&&g.rhome;},
  longInclusion(value){return value/2;},
  oneTimeInclusion(value){return value/2;},
  canUseStockCarry(g){return g.file&&g.cont;},
  canUseFuturesCarry(g){return g.file&&g.cont;},
  canUsePureCarry(g){return g.blue;},
  canCarryNewPure(g){return g.blue;},
  canCarryNewStock(g,nisa){return g.file&&!nisa;},
  canCarryNewFutures(g){return g.file;},
  stockProjectionYears:3
});
function createRuleRegistry(){
  const entries=new Map();
  function register(taxYear,calculate,policy){
    if(!Number.isInteger(taxYear))throw new TypeError("taxYear must be an integer");
    if(typeof calculate!=="function")throw new TypeError("calculate must be a function");
    if(policy===null||typeof policy!=="object")throw new TypeError("policy must be an object");
    if(entries.has(taxYear))throw new Error("taxYear already registered: "+taxYear);
    entries.set(taxYear,Object.freeze({taxYear,calculate,policy:Object.freeze(policy)}));
  }
  function has(taxYear){return entries.has(taxYear);}
  function getPolicy(taxYear){const e=entries.get(taxYear);return e?e.policy:null;}
  function run(taxYear,input,formatYen){const e=Number.isInteger(taxYear)?entries.get(taxYear):undefined;if(!e)return {ok:false,taxYear,code:"UNSUPPORTED_TAX_YEAR",result:null};return {ok:true,taxYear,result:e.calculate(input,formatYen,e.policy)};}
  function years(){return Array.from(entries.keys()).sort((a,b)=>a-b);}
  return Object.freeze({register,has,getPolicy,run,years});
}
function calculate2026(g,formatYen,policy){
  const yen=formatYen;
  const normalized=policy.normalizeDividend(g),dm=normalized.dm,majorFix=normalized.majorFix;
  const nisa=policy.isNisa(g),listed=nisa?0:g.listed,canOff=policy.canOffsetListedDividend(g,dm,nisa);
  let realty=g.realty,rExcl=0;
  if(realty<0){const L=Math.abs(realty);rExcl=Math.min(L,g.landint+g.villa);realty=-(L-rExcl);}
  let cshort=g.cshort,clong=g.clong,cExcl=0;
  if(g.golf>0){let rem=g.golf;
    if(clong<0){const u=Math.min(Math.abs(clong),rem);clong+=u;rem-=u;cExcl+=u;}
    if(rem>0&&cshort<0){const u=Math.min(Math.abs(cshort),rem);cshort+=u;rem-=u;cExcl+=u;}}
  const misc=g.misc<0?0:g.misc,miscCut=g.misc<0?Math.abs(g.misc):0;
  const onetime=g.onetime<0?0:g.onetime,salary=g.salary<0?0:g.salary;
  let stockLoss=0,stockNet=0,divSep=canOff?Math.max(0,g.div):0,divUse=0;
  if(listed<0){stockLoss=Math.abs(listed);if(divSep>0){divUse=Math.min(stockLoss,divSep);stockLoss-=divUse;divSep-=divUse;}}
  else if(listed>0)stockNet=listed;
  const realNet=g.rlong+g.rshort,realToTotal=policy.canOffsetHomeLoss(g,realNet)?Math.abs(realNet):0;
  const futNet=g.fut,futLoss=futNet<0?Math.abs(futNet):0;
  let cshortNet=cshort,clongNet=clong,inAb=null;
  if(cshortNet<0&&clongNet>0){const u=Math.min(Math.abs(cshortNet),clongNet);cshortNet+=u;clongNet-=u;inAb={f:"短期の赤字",t:"長期の黒字",a:u};}
  else if(clongNet<0&&cshortNet>0){const u=Math.min(Math.abs(clongNet),cshortNet);clongNet+=u;cshortNet-=u;inAb={f:"長期の赤字",t:"短期の黒字",a:u};}
  const K={int:Math.max(0,g.int),div:(dm==="total"?Math.max(0,g.div):0)+Math.max(0,g.unldiv),realty:Math.max(0,realty),biz:Math.max(0,g.biz),salary:salary,misc:Math.max(0,misc)};
  let keijou=K.int+K.div+K.realty+K.biz+K.salary+K.misc;
  let jS=Math.max(0,cshortNet),jL=Math.max(0,clongNet),ich=Math.max(0,onetime),fo=Math.max(0,g.forest),re=Math.max(0,g.retire);
  const before={keijou,jS,jL,ich,fo,re};
  let lK=(g.biz<0?Math.abs(g.biz):0)+(realty<0?Math.abs(realty):0);
  let lJ=(cshortNet<0?Math.abs(cshortNet):0)+(clongNet<0?Math.abs(clongNet):0);
  let lF=g.forest<0?Math.abs(g.forest):0;
  const trace=[];
  const t1=[];
  if(lK>0){const u=Math.min(keijou,lK);keijou-=u;lK-=u;t1.push(["不動産・事業の赤字 → 経常所得グループ内",formatYen(u)+" 充当／残り "+formatYen(-lK)]);}
  if(lJ>0){const u=Math.min(ich,lJ);ich-=u;lJ-=u;t1.push(["譲渡の赤字 → 一時所得",formatYen(u)+" 充当／残り "+formatYen(-lJ)]);}
  if(t1.length)trace.push({s:"第1次通算",o:"同じグループの中で相殺",r:t1});
  const t2=[];
  if(lK>0){
    if(jS>0){const u=Math.min(jS,lK);jS-=u;lK-=u;t2.push(["経常の赤字 → 総合譲渡（短期）",formatYen(u)+" 充当"]);}
    if(lK>0&&jL>0){const u=Math.min(jL,lK);jL-=u;lK-=u;t2.push(["経常の赤字 → 総合譲渡（長期）",formatYen(u)+" 充当"]);}
    if(lK>0&&ich>0){const u=Math.min(ich,lK);ich-=u;lK-=u;t2.push(["経常の赤字 → 一時所得",formatYen(u)+" 充当"]);}
    t2.push(["経常の赤字 残り",formatYen(-lK)]);}
  if(lJ>0){if(keijou>0){const u=Math.min(keijou,lJ);keijou-=u;lJ-=u;t2.push(["譲渡の赤字 → 経常所得グループ",formatYen(u)+" 充当"]);}t2.push(["譲渡の赤字 残り",formatYen(-lJ)]);}
  if(realToTotal>0){let rem=realToTotal;
    if(keijou>0){const u=Math.min(keijou,rem);keijou-=u;rem-=u;t2.push(["居住用財産の譲渡損失 → 経常所得グループ",formatYen(u)+" 充当"]);}
    if(rem>0&&jS>0){const u=Math.min(jS,rem);jS-=u;rem-=u;t2.push(["居住用財産の譲渡損失 → 短期譲渡",formatYen(u)+" 充当"]);}
    if(rem>0&&jL>0){const u=Math.min(jL,rem);jL-=u;rem-=u;t2.push(["居住用財産の譲渡損失 → 長期譲渡",formatYen(u)+" 充当"]);}
    if(rem>0&&ich>0){const u=Math.min(ich,rem);ich-=u;rem-=u;t2.push(["居住用財産の譲渡損失 → 一時所得",formatYen(u)+" 充当"]);}
    lK+=rem;if(rem>0)t2.push(["居住用財産の譲渡損失 残り",formatYen(-rem)]);}
  if(t2.length)trace.push({s:"第2次通算",o:"別のグループの黒字へ（経常の赤字は短期譲渡から先に）",r:t2});
  const t3=[];
  if(lK>0&&fo>0){const u=Math.min(fo,lK);fo-=u;lK-=u;t3.push(["不動産・事業の赤字 → 山林所得",formatYen(u)+" 充当"]);}
  if(lJ>0&&fo>0){const u=Math.min(fo,lJ);fo-=u;lJ-=u;t3.push(["譲渡の赤字 → 山林所得",formatYen(u)+" 充当"]);}
  if(lF>0){
    if(keijou>0){const u=Math.min(keijou,lF);keijou-=u;lF-=u;t3.push(["山林の赤字 → 経常所得グループ",formatYen(u)+" 充当"]);}
    if(lF>0&&jS>0){const u=Math.min(jS,lF);jS-=u;lF-=u;t3.push(["山林の赤字 → 短期譲渡",formatYen(u)+" 充当"]);}
    if(lF>0&&jL>0){const u=Math.min(jL,lF);jL-=u;lF-=u;t3.push(["山林の赤字 → 長期譲渡",formatYen(u)+" 充当"]);}
    if(lF>0&&ich>0){const u=Math.min(ich,lF);ich-=u;lF-=u;t3.push(["山林の赤字 → 一時所得",formatYen(u)+" 充当"]);}}
  if(lK>0&&re>0){const u=Math.min(re,lK);re-=u;lK-=u;t3.push(["不動産・事業の赤字 → 退職所得",formatYen(u)+" 充当"]);}
  if(lJ>0&&re>0){const u=Math.min(re,lJ);re-=u;lJ-=u;t3.push(["譲渡の赤字 → 退職所得",formatYen(u)+" 充当"]);}
  if(lF>0&&re>0){const u=Math.min(re,lF);re-=u;lF-=u;t3.push(["山林の赤字 → 退職所得",formatYen(u)+" 充当"]);}
  if(t3.length)trace.push({s:"第3次通算",o:"山林所得 → 退職所得（不動産・事業の損失を先に）",r:t3});
  const residual=lK+lJ+lF;
  const jLh=policy.longInclusion(jL),ichh=policy.oneTimeInclusion(ich),totalIncome=keijou+jS+jLh+ichh;
  let afterTotal=totalIncome,afterStock=(stockLoss>0?0:stockNet+divSep),afterFut=Math.max(0,futNet);
  let nextStock=stockLoss,nextFut=futLoss,nextPure=residual,csUse=0,csR="",cfUse=0,cpUse=0;
  if(g.cstock>0){
    if(!policy.canUseStockCarry(g))csR="要件不充足";
    else if(afterStock>0){csUse=Math.min(g.cstock,afterStock);afterStock-=csUse;nextStock+=g.cstock-csUse;}
    else{nextStock+=g.cstock;csR="控除先なし";}}
  if(g.cfut>0&&policy.canUseFuturesCarry(g)){if(afterFut>0){cfUse=Math.min(g.cfut,afterFut);afterFut-=cfUse;nextFut+=g.cfut-cfUse;}else nextFut+=g.cfut;}
  if(g.cpure>0&&policy.canUsePureCarry(g)){cpUse=Math.min(g.cpure,afterTotal);afterTotal-=cpUse;nextPure+=g.cpure-cpUse;}
  if(residual>0&&!policy.canCarryNewPure(g))nextPure=0;
  if(stockLoss>0&&!policy.canCarryNewStock(g,nisa))nextStock=0;
  if(futLoss>0&&!policy.canCarryNewFutures(g))nextFut=0;
  const taxTotal=Math.max(0,afterTotal-g.ded);
  let dedRest=Math.max(0,g.ded-afterTotal),dedSep=0,dedPath=[];
  let sRS=(realNet>0)?Math.max(0,g.rshort):0,sRL=(realNet>0)?Math.max(0,g.rlong):0;
  let sStock=Math.max(0,afterStock),sUnl=Math.max(0,g.unlisted),sFut=afterFut,sFo=fo,sRe=re;
  if(dedRest>0){let r=dedRest;
    const st=[["土地建物（短期）",()=>sRS,x=>sRS=x],["土地建物（長期）",()=>sRL,x=>sRL=x],["上場株式等",()=>sStock,x=>sStock=x],["一般株式等",()=>sUnl,x=>sUnl=x],["先物取引",()=>sFut,x=>sFut=x],["山林所得",()=>sFo,x=>sFo=x],["退職所得",()=>sRe,x=>sRe=x]];
    st.forEach(([nm,get,set])=>{const c=get();if(r>0&&c>0){const u=Math.min(c,r);set(c-u);r-=u;dedSep+=u;dedPath.push([nm,formatYen(u)]);}});}
  return {g,dm,majorFix,nisa,listed,canOff,realty,rExcl,cshort,clong,cExcl,cshortNet,clongNet,inAb,misc,miscCut,onetime,salary,
    stockLoss,stockNet,divSep,divUse,realNet,realToTotal,futNet,futLoss,K,before,keijou,jS,jL,jLh,ich,ichh,fo,re,
    trace,residual,totalIncome,afterTotal,afterStock,afterFut,nextStock,nextFut,nextPure,csUse,csR,cfUse,cpUse,
    taxTotal,dedRest,dedSep,dedPath,sStock,sUnl,sRS,sRL,sFut,sFo,sRe};
}
const registry=createRuleRegistry();
registry.register(2026,calculate2026,policy2026);
global.TaxRuleRegistry=registry;
global.createTaxRuleRegistry=createRuleRegistry;
global.calculate2026=calculate2026;
global.taxPolicy2026=policy2026;
})(window);
