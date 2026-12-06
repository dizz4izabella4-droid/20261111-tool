/* 制作: dizz */
export function parseYen(value){
  const text=String(value??"").normalize("NFKC").trim().replace(/^¥\s*/,"").replace(/\s*円$/,"");
  if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(text))return null;
  const number=Number(text.replaceAll(",",""));
  return Number.isSafeInteger(number)?number:null;
}
const pairs=[["d101","d102"],["d201","d202"],["d203","d204"],["d301","d302"],["d401","d402"],["d501","d502"],["d602","d603"]];
export function nextDrill(pool, seen, last, wrong){
  const left=pool.filter(id=>!seen.includes(id));
  const eligible=left.filter(id=>!pairs.some(pair=>pair.includes(last)&&pair.includes(id)));
  const allowed=eligible.length?eligible:left;
  return (wrong&&last?allowed.find(id=>id[1]===last[1]):null)||allowed[0]||null;
}
