import {readFile,writeFile} from "node:fs/promises";
let assets={};
for(const name of ["index.html","style.css","pipeline.css","app.js"]){
  const file=await readFile(""+name,"utf8");
  assets["/"+name]={file,type:name.endsWith(".js")?"text/javascript":name.endsWith(".html")?"text/html":"text/css"};
}
const source=await readFile("source.mjs","utf8");
await writeFile("dist/server/index.js",'const assets='+JSON.stringify(assets)+';\n'+source);
