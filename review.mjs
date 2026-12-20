import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {checkEdition,digest} from "./rights.mjs";
import {validateCatalog} from "./validate.mjs";
import {read,write} from "./local.mjs";

export const sections=["news","model","competition","opportunity"];
export function windowStart(asOf,today) {
  const earliest=new Date(Date.parse(today)-13*86400000).toISOString().slice(0,10);
  return asOf<earliest?asOf:earliest;
}
export function snapshot(data) {
  return Object.fromEntries(sections.map(k=>[k,Object.fromEntries(
    (k==="model"?data.models:data.items.filter(s=>s.kind===k))
      .map(row=>[row.id,digest(JSON.stringify(row))])
  )]));
}
const meaningful=s=>typeof s==="string"&&s.trim().length>=6;
function sourceHost(value) {
  try{
    const url=new URL(value);
    if(url.protocol==="https:" && !url.username && !url.password && url.hostname.includes("."))
      return url.hostname.replace(/^www\./,"");
  }catch{}
}
export function compare(before,after,review) {
  const results={};
  for(const key of sections){
    const old=before[key],now=after[key],entry=review?.[key];
    const added=Object.keys(now).filter(id=>!Object.hasOwn(old,id));
    const changed=Object.keys(now).filter(id=>Object.hasOwn(old,id)&&now[id]!==old[id]);
    const removed=Object.keys(old).filter(id=>!Object.hasOwn(now,id));
    const sources=Array.isArray(entry?.sources)?entry.sources:[];
    const hosts=new Set(sources.map(sourceHost));
    const problems=[];
    if(hosts.size<2||hosts.has(undefined)) problems.push("Check primary pages on at least two different hosts");
    if(!meaningful(entry?.findings)) problems.push("Describe checks and findings");
    if(!added.length&&!changed.length&&!meaningful(entry?.unchanged)) problems.push("Explain why there are no verified changes");
    if(removed.length) problems.push("Restore missing IDs or resolve the removal separately");
    if(!Array.isArray(entry?.gaps)||entry.gaps.length) problems.push("Report unresolved coverage gaps");
    results[key]={before:Object.keys(old).length,after:Object.keys(now).length,added,changed,removed,hosts:hosts.size,problems};
  }
  return results;
}
function run(action){
  const data=JSON.parse(readFileSync("catalog.json","utf8"));
  const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
  const hashes=snapshot(data);
  if(action==="begin"){
    const start=windowStart(data.asOf,today);
    if(!validateCatalog(data).ok||checkEdition(data).length) throw new Error("Invalid baseline");
    const report=Object.fromEntries(sections.map(k=>[k,{sources:[],findings:"",unchanged:"",gaps:[]}]));
    write("baseline",{start,today,hashes});
    write("review",report);
    console.log("Review",start,"through",today,"(UTC+8). Fill .alley/review.json for",sections.join(", "));
    return;
  }
  if(action!=="check") throw new Error("Use npm run review -- begin or npm run review -- check");
  const base=read("baseline");
  if(!base) throw new Error("Missing review baseline");
  const results=compare(base.hashes,hashes,read("review"));
  console.log(JSON.stringify({from:base.start,through:base.today,results},null,2));
  if(base.today!==today||base.start>windowStart(data.asOf,today)||!validateCatalog(data).ok||checkEdition(data).length||
    sections.some(k=>results[k].problems.length)){
    console.error("Incomplete review. Check dates, catalog, register and all four sections.");
    process.exitCode=1;
  } else console.log("Coverage records complete. Source quality requires editorial verification.");
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) run(process.argv[2]);
