/* 制作: dizz */
export function parseInteger(value, unit="円"){
  const text=String(value??"").normalize("NFKC").trim();
  const suffix=unit.normalize("NFKC");
  const unsigned=unit==="円"?text.replace(/^¥\s*/,""):text;
  const numeral=(unsigned.endsWith(suffix)?unsigned.slice(0,-suffix.length):unsigned).trim();
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(numeral))return null;
  const number=Number(numeral.replaceAll(",",""));
  return Number.isSafeInteger(number)?number:null;
}
export function drillUnit(id){return Math.floor((Number(id.slice(1))-1)/4);}
export function nextDrill(pool, seen, last, wrong){
  const left=pool.filter(id=>!seen.includes(id));
  const pairs=[["d10","d11"],["d13","d14"],["d15","d16"],["d17","d18"],["d21","d22"]];
  const eligible=left.filter(id=>!pairs.some(pair=>pair.includes(last)&&pair.includes(id)));
  const choices=eligible.length?eligible:left;
  return (wrong&&last?choices.find(id=>drillUnit(id)===drillUnit(last)):null)||choices[0]||null;
}
