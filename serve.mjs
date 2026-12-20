// The preview exposes the reader assets only. No directory server or write endpoints.
import { createServer } from "node:http";
import { readFileSync, lstatSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { validateCatalog } from "./validate.mjs";
import { contentRisks } from "./audit.mjs";
import { checkEdition } from "./rights.mjs";
import { read, write } from "./local.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const assets=new Map();
if(!lstatSync("dist").isDirectory()) throw new Error("Expected dist directory");
for(const [name,type] of [["index.html","text/html"],["app.js","text/javascript"],["app.css","text/css"],["catalog.json","application/json"]]){
  const file="dist/"+name;
  if(!lstatSync(file).isFile()) throw new Error("Expected regular file");
  const bytes=readFileSync(file);
  if (contentRisks(bytes.toString()).length) throw new Error("Unsafe preview asset");
  if(name==="catalog.json"){
    const data=JSON.parse(bytes);
    if (!validateCatalog(data).ok || checkEdition(data).length) throw new Error("Unreviewed catalog");
  }
  assets.set("/"+name,{type,bytes,compressed:gzipSync(bytes)});
}
assets.set("/",assets.get("/index.html"));
if(pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
let port=Number(process.argv[2]||4318);
const id=process.send && process.argv[3];
const server=createServer((request,response)=>{
  if (!["127.0.0.1:"+port,"localhost:"+port].includes(request.headers.host)) {response.writeHead(403);response.end();return;}
  if(id) response.setHeader("X-Alley-Instance",id);
  const name=request.url.split("?")[0];
  const file=assets.get(name);
  if(!["GET","HEAD"].includes(request.method)){response.writeHead(405,{Allow:"GET, HEAD"});response.end();return;}
  if(!file){response.writeHead(404);response.end();return;}
  const gzip=/\bgzip\b/.test(request.headers["accept-encoding"]||"");
  const payload=gzip?file.compressed:file.bytes;
  response.writeHead(200,{"Content-Type":file.type+"; charset=utf-8","Cache-Control":"no-cache",
    "X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"no-referrer",
    "Cross-Origin-Resource-Policy":"same-origin","Permissions-Policy":"geolocation=(), camera=(), microphone=()",
    "Content-Length":payload.length,Vary:"Accept-Encoding",...(gzip?{"Content-Encoding":"gzip"}:{})});
  response.end(request.method==="HEAD"?undefined:payload);
});
server.once("error",err=>{
  if(id && err.code==="EADDRINUSE" && process.argv[4]==="auto") server.listen(0,"127.0.0.1");
  else throw err;
});
server.once("listening",()=>{
  port=server.address().port;
  if(!id){console.log("AI Alley · http://127.0.0.1:"+port+"/");return}
  write("preview",{id,port});
  process.send({id,port});
  const timer=setInterval(()=>{
    try { if(read("preview")?.id===id) return; } catch(err) { if(err instanceof SyntaxError) return; }
    clearInterval(timer);
    server.close();
    server.closeAllConnections();
  },400);
});
server.listen(port,"127.0.0.1");
}
