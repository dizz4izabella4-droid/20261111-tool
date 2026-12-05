/* 制作: dizz。独立した教材用の算定。 */
function getHomeLossStudy(x) {
  const errors=[];
  const empty=v=>v==null||v==="";
  const date=v=>{
    if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v))return null;
    const d=new Date(v+"T00:00:00Z");
    return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v?v:null;
  };
  const invalid=k=>{errors.push(k);return null;};
  const dt=(v,k)=>empty(v)?null:date(v)??invalid(k);
  const nm=(v,k,min=0)=>empty(v)?null:Number.isSafeInteger(v)&&v>=min?v:invalid(k);
  const tri=(v,k)=>empty(v)||v==="unconfirmed"?null:v==="yes"?true:v==="no"?false:invalid(k);
  const fail=()=>({ok:false,errors,results:{}});
  if(!x||typeof x!=="object"||Array.isArray(x)){invalid("input");return fail();}
  const {mode="compare",taxYear:y}=x, transfer=date(x.transferDate);
  if(!["replacement","loanBalance","compare"].includes(mode))invalid("mode");
  if(!Number.isSafeInteger(y)||transfer&&+transfer.slice(0,4)!==y)invalid("taxYear");
  if(!transfer)invalid("transferDate");
  if(errors.length)return fail();
  if(y<2026||y>2027)return {ok:true,scope:"out_of_scope",results:{}};
  const loss=nm(x.lossAmount,"lossAmount",1),old=dt(x.oldHomeAcquisitionDate,"oldHomeAcquisitionDate");
  const common={
    loss:loss===null?null:tri(x.lossAmountConfirmed,"lossAmountConfirmed"),
    asset:tri(x.residentialAsset,"residentialAsset"),
    tenure:old===null?null:old<`${y-5}-01-01`,
    provenance:tri(x.acquisitionDateConfirmed,"acquisitionDateConfirmed"),
    exclusions:tri(x.exclusionsCleared,"exclusionsCleared"),
    other:tri(x.otherRequirementsConfirmed,"otherRequirementsConfirmed")
  };
  const cf=x.carryforward??{}, judge=nm(cf.judgeYear,"carryforward.judgeYear");
  const status=(...values)=>values.includes(false)?"not_eligible":values.includes(null)?"unconfirmed":"eligible";
  const result=(conditions,amount,extra={})=>{
    const st=status(...Object.values(conditions));
    let carryforward=null;
    if(judge!==null){
      const income=nm(cf.totalIncome,"carryforward.totalIncome");
      const checks={
        within:judge>=y+1&&judge<=y+3,
        first:tri(cf.timelyFirstReturn,"carryforward.timelyFirstReturn"),
        continuous:tri(cf.continuousFiling,"carryforward.continuousFiling"),
        totalIncome:income===null?null:income<=30000000,
        carryOther:tri(cf.otherRequirementsConfirmed,"carryforward.otherRequirementsConfirmed"),
        ...extra
      };
      carryforward={judgeYear:judge,conditions:checks,status:status(...Object.values(conditions),...Object.values(checks))};
    }
    return {conditions,status:st,amount:st==="eligible"?amount:null,carryforward};
  };
  const results={};
  if(mode!=="loanBalance"){
    const rp=x.replacement??{},a=dt(rp.acquisitionDate,"replacement.acquisitionDate"),r=dt(rp.residenceDate,"replacement.residenceDate");
    if(a&&r&&r<a)invalid("replacement.residenceDate");
    const unused=tri(rp.newHomeUnused,"replacement.newHomeUnused");
    const conditions={...common,
      acquisition:a===null?null:a>=`${y-1}-01-01`&&a<=`${y+1}-12-31`,
      residence:!a||!r?null:r<=`${+a.slice(0,4)+1}-12-31`,
      floor:tri(rp.floorAreaConfirmed,"replacement.floorAreaConfirmed"),
      acquisitionLoan:tri(rp.loanAtAcquisitionYearEnd,"replacement.loanAtAcquisitionYearEnd"),
      area:!r?null:r<"2028-01-01"||unused===false?true:unused===true?tri(rp.disasterAreaCheckCleared,"replacement.disasterAreaCheckCleared"):null
    };
    let over=null,ex=null;
    const extra={};
    if(judge!==null){
      over=tri(rp.landOver500,"replacement.landOver500");
      if(over===true)ex=nm(rp.excess500Loss,"replacement.excess500Loss");
      if(ex!==null&&loss!==null&&ex>loss)invalid("replacement.excess500Loss");
      extra.loan=tri(cf.replacementLoanAtJudgeYearEnd,"carryforward.replacementLoanAtJudgeYearEnd");
      extra.areaLoss=over===false||over===true&&ex!==null&&tri(rp.excess500Confirmed,"replacement.excess500Confirmed")===true?true:null;
    }
    const rr=results.replacement=result(conditions,loss,extra);
    if(rr.carryforward?.status==="eligible")rr.carryforward.basisBeforeOffset=loss-(over===true?ex:0);
  }
  if(mode!=="replacement"){
    const lb=x.loanBalance??{},c=dt(lb.contractDate,"loanBalance.contractDate");
    if(c&&c>transfer)invalid("loanBalance.contractDate");
    const balance=nm(lb.balanceBeforeContract,"loanBalance.balanceBeforeContract"), price=nm(x.salePrice,"salePrice");
    const diff=balance===null||price===null?null:balance-price;
    results.loanBalance=result({...common,contract:c?true:null,qualified:tri(lb.qualified,"loanBalance.qualified"),positive:diff===null?null:diff>0},Math.min(loss,diff));
  }
  return errors.length?fail():{ok:true,scope:"in_scope",mode,simultaneousApplication:false,results};
}
if(typeof module!=="undefined")module.exports=getHomeLossStudy;
