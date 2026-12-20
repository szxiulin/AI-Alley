// Offline index of source hosts. Only output links from the reviewed edition.
import { readFileSync, lstatSync } from "node:fs";
import { validateCatalog } from "./validate.mjs";
import { checkEdition } from "./rights.mjs";
import { contentRisks } from "./audit.mjs";

const [section="all", host, ...extra] = process.argv.slice(2);
if (!["all","news","competition","opportunity","model"].includes(section) ||
    extra.length || (host && !/^[a-z0-9.-]+$/i.test(host))) {
  console.error("Usage: node channels.mjs [all|news|competition|opportunity|model] [host]");
  process.exit(1);
}
const path="catalog.json";
const stat=lstatSync(path);
if (!stat.isFile() || stat.nlink!==1 || stat.size>16*1024*1024) throw new Error("Invalid catalog file");
const text=readFileSync(path,"utf8");
const data=JSON.parse(text);
if (!validateCatalog(data).ok || checkEdition(data).length || contentRisks(text).length)
  throw new Error("Check the public catalog and register before listing sources");
const groups=new Map();
for (const row of [...data.items,...data.models]) {
  const kind=row.kind || "model";
  if (section!=="all" && section!==kind) continue;
  const key=new URL(row.sourceUrl).hostname;
  if(host && key!==host.toLowerCase()) continue;
  if(!groups.has(key)) groups.set(key,new Set());
  groups.get(key).add(row.sourceUrl);
}
if (!groups.size) {
  console.error("No matching sources in this edition.");
  process.exitCode=1;
}
for (const key of [...groups.keys()].sort()) {
  const links=[...groups.get(key)].sort();
  if(host) console.log(links.join("\n"));
  else console.log(key+"\t"+links.length);
}
