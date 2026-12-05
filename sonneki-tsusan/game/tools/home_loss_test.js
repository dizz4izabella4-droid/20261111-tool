/* 制作: dizz */
const assert=require("node:assert/strict");
const study=require("../../home-loss.js");
const yes="yes";
const input={taxYear:2027,transferDate:"2027-12-31",lossAmount:2e7,lossAmountConfirmed:yes,residentialAsset:yes,oldHomeAcquisitionDate:"2021-12-31",acquisitionDateConfirmed:yes,exclusionsCleared:yes,otherRequirementsConfirmed:yes,salePrice:25e6,replacement:{acquisitionDate:"2027-01-01",residenceDate:"2027-12-31",floorAreaConfirmed:yes,loanAtAcquisitionYearEnd:yes,newHomeUnused:yes,landOver500:yes,excess500Loss:3e6,excess500Confirmed:yes},loanBalance:{contractDate:"2027-12-30",balanceBeforeContract:3e7,qualified:yes},carryforward:{judgeYear:2028,totalIncome:3e7,timelyFirstReturn:yes,continuousFiling:yes,otherRequirementsConfirmed:yes,replacementLoanAtJudgeYearEnd:yes}};
function check(change, expected){
  const x=JSON.parse(JSON.stringify(input));
  change(x);
  const out=study(x);
  const r=out.results.replacement,l=out.results.loanBalance;
  assert.deepEqual(out.ok&&out.scope==="in_scope"?[r.amount,l.amount,r.carryforward?.status,r.carryforward?.basisBeforeOffset]:out.scope||"invalid",expected);
}
check(()=>{},[2e7,5e6,"eligible",17e6]);
check(x=>x.transferDate="2028-01-01","invalid");
for(const d of ["2028-01-01","2028-02-29"])check(x=>{x.taxYear=2028;x.transferDate=d},"out_of_scope");
check(x=>x.loanBalance.balanceBeforeContract=25e6,[2e7,null,"eligible",17e6]);
check(x=>x.loanBalance.balanceBeforeContract=25e6+1,[2e7,1,"eligible",17e6]);
check(x=>x.lossAmount=3e6,[3e6,3e6,"eligible",0]);
check(x=>x.oldHomeAcquisitionDate="2022-01-01",[null,null,"not_eligible",undefined]);
check(x=>x.replacement.residenceDate="2028-01-01",[null,5e6,"unconfirmed",undefined]);
check(x=>Object.assign(x.replacement,{residenceDate:"2028-01-01",disasterAreaCheckCleared:yes}),[2e7,5e6,"eligible",17e6]);
check(x=>Object.assign(x.replacement,{residenceDate:"2028-01-01",newHomeUnused:"no"}),[2e7,5e6,"eligible",17e6]);
check(x=>x.carryforward.totalIncome=3e7+1,[2e7,5e6,"not_eligible",undefined]);
for(const year of [2029,2030])check(x=>{x.taxYear=2026;x.transferDate="2026-12-31";x.oldHomeAcquisitionDate="2020-12-31";x.loanBalance.contractDate="2026-12-30";x.carryforward.judgeYear=year},[2e7,5e6,year===2029?"eligible":"not_eligible",year===2029?17e6:undefined]);
check(x=>{x.taxYear=2026;x.transferDate="2026-02-30"},"invalid");
check(x=>x.replacement.excess500Confirmed="unconfirmed",[2e7,5e6,"unconfirmed",undefined]);
check(x=>delete x.carryforward,[2e7,5e6,undefined,undefined]);
console.log("16 boundary cases passed");
