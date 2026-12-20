import { useEffect, useRef, useState } from "react";
import { validCursor, visit, type Cursor } from "./digest";
import { modelState, type Watchlist } from "./watch";
import type { ReaderData, Story } from "./types";

export type Entry = { saved: boolean; read: string };
export type Entries = Record<string, Entry>;
export interface Bridge {
  initial: Entries;
  update: (ids:string[],change:{read?:boolean;saved?:boolean})=>Promise<void>;
  links: {label:string;en:string;url:string}[];
  detail: (id:string)=>string;
}
type State = {watch: Watchlist; cursor: Cursor; entries: Entries; en:boolean; dark: boolean|null};
const key = "ai-alley.public.v2";
function stored(): Partial<State> {
  try {const value=JSON.parse(localStorage.getItem(key)||"null"); return validCursor(value?.cursor) ? value : {};} catch {return {};}
}
export function initial(data: ReaderData, bridge?:Bridge): State {
  const prior=stored();
  const news=data.items.filter(i=>i.kind==="news");
  const cursor=visit(news,data.asOf,prior.cursor);
  const entries:Entries={};
  for(const s of data.items) {
    const row=bridge?bridge.initial[s.id]:prior.entries?.[s.id];
    if (!row) continue;
    // An old read receipt must never hide a newer revision.
    const read=row.read;
    entries[s.id]={saved:!!row.saved,read:typeof read==="string"?read:""};
  }
  if (bridge) {
    // Reflect a manual “unread” action in the local archive on the next visit.
    for (const s of news) if (prior.entries?.[s.id]?.read && !entries[s.id]?.read && !cursor.pending.includes(s.id) && !cursor.revisions.includes(s.id)) {
      if(s.change && prior.entries[s.id].read !== s.revision) cursor.revisions.push(s.id);
      else cursor.pending.push(s.id);
    }
  }
  const unread=(id:string)=>entries[id]?.read!==cursor.seen[id];
  cursor.pending=cursor.pending.filter(unread);
  cursor.revisions=cursor.revisions.filter(unread);
  const lang=new URLSearchParams(location.search).get("lang");
  return {watch:prior.watch||{},cursor,entries,en: lang ? lang==="en":prior.en===true,dark:typeof prior.dark==="boolean"?prior.dark:null};
}

export function useProgress(data:ReaderData,bridge?:Bridge) {
  const [state,set]=useState(()=>initial(data,bridge));
  const [problem,error]=useState(false);
  const [busy,lock]=useState(false);
  const [last,setLast]=useState<{ids:string[];before:State}|null>(null);
  const blocking=useRef(false);
  useEffect(()=>{
    try {localStorage.setItem(key,JSON.stringify(state));} catch {error(true);}
  },[state]);
  useEffect(()=>{
    document.documentElement.lang=state.en?"en":"zh-CN";
    document.title=state.en?"AI Alley · Reader":"AI 翻倒巷 · 资讯";
  },[state.en]);
  useEffect(()=>{
    function sync(e:StorageEvent) {
      if (e.key!==key || !e.newValue || blocking.current) return;
      const value=stored();
      if (!value.watch||!value.cursor||!value.entries||value.cursor.date!==state.cursor.date) return;
      set(current=>JSON.stringify(current)===e.newValue?current:value as State);
      setLast(null);
    }
    window.addEventListener("storage",sync);
    return ()=>window.removeEventListener("storage",sync);
  },[state.cursor.date]);
  async function apply(stories:Story[], change:{read?:boolean;saved?:boolean}, batch=false) {
    if(blocking.current || !stories.length) return;
    const ids=new Set(stories.map(s=>s.id));
    blocking.current=true; lock(true);
    try {
      if(bridge) await bridge.update([...ids],change);
      setLast(batch ? {ids:[...ids],before:state} : null);
      set(current=>{
        const entries={...current.entries};
        const cursor={...current.cursor};
        for(const s of stories) {
          const old=entries[s.id];
          entries[s.id]={saved:change.saved??old?.saved??false, read:change.read===undefined?old?.read||"":change.read?s.revision:""};
        }
        if(change.read===true){
          cursor.pending=cursor.pending.filter(id=>!ids.has(id));
          cursor.revisions=cursor.revisions.filter(id=>!ids.has(id));
        }
        if(change.read===false) cursor.pending=[...new Set([...cursor.pending,...stories.filter(s=>s.kind==="news").map(s=>s.id)])];
        return {...current,cursor,entries};
      });
    }catch {error(true);} finally {blocking.current=false; lock(false);}
  }
  async function undo() {
    if(blocking.current||!last) return;
    blocking.current=true;lock(true);
    try {
      if(bridge) await bridge.update(last.ids,{read:false});
      set(current=>({...current,entries:last.before.entries,cursor:last.before.cursor}));
      setLast(null);
    }catch{error(true);} finally {blocking.current=false;lock(false);}
  }
  return {...state,busy,problem,apply,undo,last,
    follow:(id:string,remove=false)=>set(current=>{
      const watch={...current.watch};
      const value=modelState(data,id);
      if(value&&!remove) watch[id]=value;
      else delete watch[id];
      return {...current,watch};
    }),
    toggleLang:()=>{const url=new URL(location.href);url.searchParams.delete("lang");history.replaceState(history.state,"",url);set(s=>({...s,en:!s.en}));},
    toggleDark:()=>set(s=>({...s,dark:!(s.dark??matchMedia("(prefers-color-scheme: dark)").matches)})),
  };
}
