// The private workspace owner is the only person who can read the initial profiles.
// Credentials, identity headers and applicant information are never forwarded to job boards.
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cross-Origin-Resource-Policy":"same-origin"};
const json=(v,status=200)=>Response.json(v,{status,headers});
const limit=30*3600000;
const boards={
 raisin:"Raisin",solarisbank:"Solaris",superchat:"Superchat",caronsale:"CarOnSale",
 project_a_ventures_management_gmbh:"Project A",projectaservicesgmbhcokg:"Project A Services",
 tide:"Tide",adyen:"Adyen",freenow:"FREENOW",constellrgmbh:"constellr",secondfoundationgermany:"Second Foundation",
 alpineeagle:"Alpine Eagle",braineffectjobs:"BRAINEFFECT",apaleo:"Apaleo",marvelfusion:"Marvel Fusion",
 isaraerospace:"Isar Aerospace",bitgo:"BitGo",financialtechnologypartners:"FT Partners",
 autoscout24:"AutoScout24",celonis:"Celonis",moia:"MOIA",alaika:"Alaika",wolt:"Wolt",via:"Via"
};
const german=/(?:\bgermany\b|\bdeutschland\b|\bberlin\b|frankfurt|münchen|munich|hamburg|köln|cologne|d[uü]sseldorf|stuttgart|potsdam|bonn\b|leipzig|freiburg|han(?:n)?over|bremen|karlsruhe|nuremberg|nürnberg|dresden|mannheim|augsburg|essen\b|dortmund|darmstadt|mainz|wiesbaden|d\W?a\W?ch.{0,8}germany)/i;
const finance=/(?:financ|finanz|buchhalt|accounting|accountant|accounts (payable|receivable)|bilanz|rechnungs|controll(?:er|ing)|steuer|banking|bank (?:intel|oper)|treasury|liquidity|credit|kredit|valuation|invest(?:ment|ing|or)|equity|fund (?:management|accounting|ops)|portfolio|compliance|forensic|risk|risiko|fraud|payments?|asset management|capital markets|transaction|due diligence|money laundering|audit|controllership|regulatory reporting|deposits?|\b(?:aml|kyc|afc|cdd|fp\s?&\s?a|m&a|tax|cfo|controlling)\b)/i;
const zone=/(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d))$/i;
function fresh(value,now=Date.now()){
 const age=now-Date.parse(value);
 return typeof value==="string"&&zone.test(value)&&age>=0&&age<=limit;
}
function clean(s){
 const entities={lt:"<",gt:">",amp:"&",nbsp:" ",quot:'"',apos:"'",ndash:"–",rsquo:"’",bull:"•"};
 const decode=v=>v.replace(/&(lt|gt|amp|nbsp|quot|apos|ndash|rsquo|bull|#\d+|#x[0-9a-f]+);/gi,(_,k)=>{
  if(k[0]!=="#")return entities[k.toLowerCase()]||" ";
  const n=k[1]==="x"?parseInt(k.slice(2),16):+k.slice(1);
  return n>0&&n<=0x10ffff?String.fromCodePoint(n):" ";
 });
 return decode(decode(String(s||"").slice(0,120000))).replace(/<\/?(?:br|p|h[1-6]|li|div)\b[^>]*>/gi,"\n").replace(/<[^>]*>/g," ").replace(/[ \t]+/g," ").replace(/ *\n[\s\n]*/g,"\n").trim().slice(0,16000);
}
async function requestBoard(board,id=""){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),5500);
 try{
  const path="https://boards-api.greenhouse.io/v1/boards/"+board+"/jobs"+(id?"/"+id:"");
  const res=await fetch(path,{headers:{Accept:"application/json"},signal:controller.signal,redirect:"error"});
  if(!res.ok)throw Error("Unavailable");
  return await res.json();
 }finally{clearTimeout(timer)}
}
async function runPool(list,fn){
 let at=0;
 await Promise.all(Array.from({length:Math.min(5,list.length)},async()=>{while(at<list.length)await fn(list[at++])}));
}
let lastFeed, pending;
async function collect(){
 const work=[],sources=[],failed=[],jobs=[];
 await runPool(Object.keys(boards),async board=>{
  try{
   const data=await requestBoard(board);
   if(!Array.isArray(data.jobs))throw Error();
   sources.push(boards[board]);
   for(const j of data.jobs){
    if(!/^\d+$/.test(j.id)||!german.test(j.location?.name)||!finance.test(j.title))continue;
    // The edit time can rule out old posts. It never qualifies a vacancy.
    if(j.first_published&&!fresh(j.first_published))continue;
    if(!j.first_published&&Date.parse(j.updated_at)<Date.now()-limit)continue;
    work.push({j,board});
   }
  }catch{failed.push(boards[board])}
 });
 work.sort((a,b)=>(Date.parse(b.j.first_published||b.j.updated_at)||0)-(Date.parse(a.j.first_published||a.j.updated_at)||0));
 let skipped=0,errors=0;
 await runPool(work.slice(0,22),async({j,board})=>{
  try{
   const data=await requestBoard(board,j.id);
   const published=data.first_published||j.first_published;
   if(!fresh(published)||String(j.id)!==String(data.id)||!german.test(data.location?.name||j.location.name)||!finance.test(data.title||j.title))return;
   if(data.application_deadline&&Date.parse(data.application_deadline)<=Date.now())return;
   const url=new URL(data.absolute_url||j.absolute_url);
   if(url.protocol!=="https:"||url.username||url.password)return;
   const description=clean(data.content);
   if(!description)return;
   jobs.push({id:"gh-"+board+"-"+j.id,postedAt:new Date(published).toISOString(),title:clean(data.title||j.title),company:clean(data.company_name||boards[board]),city:clean(data.location?.name||j.location.name),url:url.href,description,source:"Employer · Greenhouse",proof:"first_published",closeAt:data.application_deadline||""});
  }catch{errors++}
 });
 skipped=Math.max(0,work.length-22);
 return {jobs:jobs.filter(j=>fresh(j.postedAt)).sort((a,b)=>Date.parse(b.postedAt)-Date.parse(a.postedAt)),sources:sources.sort(),failed:failed.sort(),skipped,errors,checkedAt:new Date().toISOString()};
}
async function feed(){
 if(lastFeed&&Date.now()-Date.parse(lastFeed.checkedAt)<300000)return lastFeed;
 if(!pending)pending=collect().then(result=>lastFeed=result).finally(()=>{pending=null});
 return pending;
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(request.method!=="GET")return json({error:"Method not supported"},405);
 if(path==="/api/profiles"){
  const email=request.headers.get("oai-authenticated-user-email");
  if(!request.headers.get("oai-authenticated-user-id")||!email||!env.WORKSPACE_OWNER||email.toLowerCase()!==env.WORKSPACE_OWNER.toLowerCase())return json({error:"Owner sign-in required"},403);
  try{
   const seed=JSON.parse(Array.from({length:5},(_,i)=>env["APPLICANTS_"+i]).join(""));
   if(seed.length!==2)throw Error();
   return json({profiles:seed});
  }catch{return json({error:"Profile setup unavailable"},503)}
 }
 if(path==="/api/feed"){
  const info=await feed(),now=Date.now();
  return json({...info,jobs:info.jobs.filter(j=>fresh(j.postedAt,now)),now});
 }
 const a=assets[path==="/"?"/index.html":path];
 if(!a?.file)return json({error:"Not found"},404);
 return new Response(a.file,{headers:{...headers,"content-type":a.type+"; charset=utf-8","Content-Security-Policy":"default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'"}});
}};
