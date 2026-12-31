const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const code=fs.readFileSync(__dirname+"/app.js","utf8");
const check=fs.readFileSync(__filename,"utf8").split("// START IMPORT CHECKS\n")[1];
const context={assert,console,URL,TextEncoder,TextDecoder,Blob,crypto:require("node:crypto").webcrypto,
 window:{addEventListener(){}},document:{addEventListener(){},querySelector(){return null}},
 localStorage:{getItem(){},setItem(){}},FormData:class{constructor(f){return Object.entries(f.fields)}}};
vm.runInNewContext(code.slice(0,code.lastIndexOf('if(typeof fetch'))+'\nrender=()=>{};toast=()=>{};\n'+check,context);
return;
// START IMPORT CHECKS
const sample=["Example DACH","(Junior) Controller / Financial Analyst (m/w/d)","Munich, Bavaria, Germany · 10 hours ago · 22 people clicked apply","Hybrid","Full-time","https://www.linkedin.com/jobs/view/1234567890/?trackingId=demo","About the job","SAP, TM1, Excel, Power BI. Margenprüfung, Profit-Center-Buchungen und KPI-Report. Analyse von Abweichungen. Ad-hoc-Reports. Onboarding benefits."].join("\n");
const item=extractJob(sample);assert.equal(item.company,"Example DACH");assert.equal(item.source,"LinkedIn");assert.equal(item.city,"Munich");assert.equal(item.type,"Full-time");assert.equal(item.url,"https://www.linkedin.com/jobs/view/1234567890/");
assert.equal(postingAge(sample).upperMs,11*3600000);
assert.equal(postingAge("vor 29 Stunden").upperMs,maxAge);
assert(postingAge("30 hours ago").upperMs>maxAge);
assert(postingAge("1 day ago").upperMs>maxAge);
assert(postingAge("Reposted 3 hours ago").repost);
assert.equal(postingAge("vor 15 Minuten").upperMs,960000);
assert.equal(postingAge("Heute").upperMs,24*3600000);
assert.equal(postingAge("Gestern").upperMs,48*3600000);
assert.equal(boardSource("https://linkedin.com.fake.example/jobs/view/22/"),"linkedin.com.fake.example");
const xing=extractJob(["Financial Analyst","Startup GmbH","Berlin · vor 8 Stunden","Full-time","https://www.xing.com/jobs/berlin-financial-analyst-123?utm_source=feed","Stellenbeschreibung","KPI reporting and margin analysis"].join("\n"));
assert.equal(xing.source,"XING");assert.equal(xing.url,"https://www.xing.com/jobs/berlin-financial-analyst-123/");
let terms=analyze({...item,description:sample},blankProfile(1)).missing.map(k=>k.name);
for(const key of ["TM1","Profit centre accounting","Margin analysis","Ad hoc reporting","KPI reporting","Variance analysis"])assert(terms.includes(key),key);
assert(!terms.includes("Onboarding"));
assert.equal(analyze({...item,description:sample},blankProfile(1)).fit,null);
let before=state;state=fresh();go=()=>{};
function importSample(desc,confirm){let fields={...item,description:desc,manualScore:"",publishedLocal:"",ageConfirmed:confirm?"on":""};saveBoardEntry({id:"paste-job",dataset:{},fields});return state.applications[0]}
let rec=importSample(sample,true);assert.equal(rec.proof,"estimated");assert(eligibleTime(rec));assert(!eligibleTime(rec,Date.now()+20*3600000));assert.equal(state.searchLog[0].source,"LinkedIn");
state=fresh();assert(!eligibleTime(importSample(sample,false)));
state=fresh();assert(!eligibleTime(importSample(sample.replace("10 hours ago","1 day ago"),true)));
state=fresh();addApplication({...item,source:"Manual JD",description:sample});assert.equal(state.applications[0].source,"LinkedIn");state.searchLog[0].source="Manual JD";repairSourceLabels();assert.equal(state.searchLog[0].source,"LinkedIn");
state=before;console.log("PASS LinkedIn fields, terms, English and German ages, history routing and source repair");
