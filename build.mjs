import { build } from "esbuild";
import { readFileSync, mkdirSync, writeFileSync, lstatSync, existsSync } from "node:fs";
import { validateCatalog } from "./validate.mjs";
import { contentRisks } from "./audit.mjs";
import { checkEdition } from "./rights.mjs";

for (const name of ["catalog.json","index.html","NOTICE.md","LICENSE"]) {
  const stat=lstatSync(name);
  if (!stat.isFile() || stat.nlink!==1) throw new Error("Unexpected release input");
}
const snapshot=readFileSync("catalog.json","utf8");
const data=JSON.parse(snapshot);
if (!validateCatalog(data).ok || checkEdition(data).length || contentRisks(snapshot).length) {
  throw new Error("Snapshot failed disclosure checks. Run node validate.mjs and node audit.mjs.");
}
const {outputFiles}=await build({
  entryPoints:["main.tsx"], bundle:true, minify:true, treeShaking:true,
  target:"es2022", outfile:"app.js", legalComments:"eof", sourcemap:false,
  define:{"process.env.NODE_ENV":'"production"'}, write:false,
});
const assets=new Map([["catalog.json",snapshot],["index.html",readFileSync("index.html","utf8")]]);
for(const file of outputFiles){
  const name=file.path.split(/[\\/]/).pop();
  if(!["app.js","app.css"].includes(name)) throw new Error("Unexpected output");
  const notices = name==="app.js" ? "\n/*!\n"+["LICENSE","NOTICE.md"].map(n=>readFileSync(n,"utf8").replaceAll("*/","* /")).join("\n")+"\n*/\n" : "";
  assets.set(name,file.text+notices);
}
if (assets.size!==4 || [...assets.values()].some(body=>contentRisks(body).length)) throw new Error("Unsafe release output");
mkdirSync("dist",{recursive:true});
if(!lstatSync("dist").isDirectory()) throw new Error("Unsafe output path");
for(const [name,content] of assets){
  const file="dist/"+name;
  if(existsSync(file)&&(!lstatSync(file).isFile()||lstatSync(file).nlink!==1)) throw new Error("Unsafe output file");
  writeFileSync(file,content);
}
console.log("Built",assets.size,"static files in dist/");
