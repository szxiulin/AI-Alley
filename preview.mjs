import {spawn} from "node:child_process";
import {setTimeout as wait} from "node:timers/promises";
import {randomUUID} from "node:crypto";
import {readFileSync} from "node:fs";
import {read,write} from "./local.mjs";

const [action="start",arg]=process.argv.slice(2);
const valid=p=>Number.isInteger(p)&&p>0&&p<=65535;
const url=p=>"http://127.0.0.1:"+p+"/";
const state=read("preview");
const port=Number(arg??state?.port??4318);
if(!valid(port)||!["start","stop","restart","status"].includes(action)) throw new Error("Invalid preview command or port");

async function running(s) {
  if(!s?.id||!valid(s.port)) return false;
  try {
    const r=await fetch(url(s.port),{method:"HEAD",redirect:"error",signal:AbortSignal.timeout(1500)});
    return r.ok&&r.headers.get("x-alley-instance")===s.id;
  } catch {return false}
}
async function verify(s) {
  for(const file of ["index.html","app.js","app.css","catalog.json"]) {
    const r=await fetch(url(s.port)+file,{redirect:"error",signal:AbortSignal.timeout(5000)});
    if(r.headers.get("x-alley-instance")!==s.id||!r.ok||
      !readFileSync("dist/"+file).equals(Buffer.from(await r.arrayBuffer())))
      throw new Error("Preview differs from dist. Run npm run restart.");
  }
  console.log("AI Alley running",url(s.port)+"?lang=zh",url(s.port)+"?lang=en");
}

async function stop() {
  // The owning server observes its own record. Never signal a PID from disk.
  write("preview",{port:state.port});
  for(let i=0;i<40;i++){
    await wait(150);
    if(!await running(state)) return;
  }
  throw new Error("Preview did not stop");
}
async function start() {
  const id=randomUUID();
  const child=spawn(process.execPath,["serve.mjs",String(port),id,arg?"fixed":"auto"],{
    detached:true,stdio:["ignore","ignore","ignore","ipc"],windowsHide:true
  });
  try {
    const started=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error("Preview startup timeout")),15000);
      child.once("error",reject);
      child.once("exit",()=>{clearTimeout(timer);reject(new Error("Cannot start preview. Check build and port."))});
      child.once("message",s=>{clearTimeout(timer);resolve(s)});
    });
    if(started.id!==id||!valid(started.port)) throw new Error("Invalid preview");
    await verify(started);
  } finally {
    if(child.connected) child.disconnect();
    child.unref();
  }
}
const live=await running(state);
if(action==="stop"){
  if(live) await stop();
  console.log("AI Alley stopped");
} else if(action==="status"||live&&action==="start"){
  if(!live){console.log("AI Alley stopped");process.exitCode=1}
  else if(arg&&state.port!==port) throw new Error("Already running. Use npm run restart -- "+port);
  else await verify(state);
} else {
  if(live) {
    await import("./serve.mjs"); // Validate the replacement before stopping the existing site.
    await stop();
  }
  await start();
}
