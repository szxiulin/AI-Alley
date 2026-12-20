"use client";

import {Directory} from "./Directory";
import { useState, useRef, useEffect, useMemo } from "react";
import { ArrowRight, ArrowLeft, Bookmark, CalendarDays, CheckCheck, ChevronDown, ChevronRight, Search, Sun, Moon, X, Layers3, RotateCcw } from "lucide-react";
import { type ReaderData, type Story } from "./types";
import { calendar, readingLists, dueSoon, matches, shift } from "./digest";
import { useProgress, type Bridge } from "./progress";
import { stamp, StoryCard } from "./StoryList";
import { Models, PersonalEstimate } from "./ModelBrowser";
import { englishCompany, modelQuotes, money } from "./models";
import { modelUpdates } from "./watch";
import { modelCopy } from "./model-copy";
import "./reader.css";

const itemUrl=(s:Story)=>"#item/"+s.id;
const modelUrl=(id:string)=>"#model/"+encodeURIComponent(id);
const byRelease=(a:Story,b:Story)=>Date.parse(b.publishedAt||b.added)-Date.parse(a.publishedAt||a.added) || a.id.localeCompare(b.id);
const byAdded=(a:Story,b:Story)=>b.added.localeCompare(a.added)||byRelease(a,b);
const byEdit=(a:Story,b:Story)=>(b.change?.day||"").localeCompare(a.change?.day||"")||byRelease(a,b);
function route(){
  const [page,id]=location.hash.slice(1).split("/");
  if (!["home","news","models","model","events","competitions","opportunities","saved","item","changes","week"].includes(page)) {
    return {page:"home",id:""};
  }
  try { return { page,id:decodeURIComponent(id||"") }; }
  catch { return {page:"home",id:""}; }
}

function Brand({en}:{en:boolean}) {
  return <a href="#home" className="al-brand">
    <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="15.5" stroke="currentColor" strokeWidth="2"/>
      <circle cx="18" cy="18" r="9" stroke="currentColor" strokeWidth="1.4" opacity=".6"/>
      <path fill="currentColor" opacity=".17" d="M18 18V2.5A15.5 15.5 0 0 1 30 8Z"/>
      <path stroke="currentColor" strokeLinecap="round" strokeWidth="2.5" d="M18 18 31 7"/>
      <circle cx="18" cy="18" r="3" fill="currentColor"/>
    </svg>{en?"AI Alley":"AI 翻倒巷"}</a>;
}
function Find({en,data}:{en:boolean;data:ReaderData}) {
  const dialog=useRef<HTMLDialogElement>(null), input=useRef<HTMLInputElement>(null);
  const [text,type]=useState("");
  const q=text.trim().toLowerCase();
  function open(){dialog.current?.showModal();input.current?.focus();input.current?.select();}
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k" || e.key==="/"&&!(e.target as Element)?.closest("input, textarea, select, [contenteditable]")){
        e.preventDefault();open();
      }
    }
    window.addEventListener("keydown",key);
    return ()=>window.removeEventListener("keydown",key);
  },[]);
  const models=q?data.models.filter(m=>q.split(/\s+/).every(word=>[m.name,m.id,m.company,...m.aliases,modelCopy[m.id]?.[0],m.summary].join(" ").toLowerCase().includes(word))):[];
  const items=q?data.items.filter(s=>matches(s,q)).sort(byRelease):[];
  const sections=[
    {title:en?"Models":"模型",rows:models.map(m=>({id:m.id,url:modelUrl(m.id),title:m.name}))},
    ...(["competition","opportunity"] as const).map(kind=>({title:kind==="competition"?(en?"Competitions":"竞赛"):(en?"Opportunities":"机会"),rows:items.filter(s=>s.kind===kind).map(s=>({id:s.id,url:itemUrl(s),title:en&&s.en?s.en.title:s.title}))})),
    {title:en?"News":"资讯",rows:items.filter(s=>s.kind==="news").map(s=>({id:s.id,url:itemUrl(s),title:en&&s.en?s.en.title:s.title}))},
  ];
  const hint=en?"Search stories, models and events":"搜索资讯、模型、竞赛与机会";
  return <>
    <button className="al-find" aria-label={hint} onClick={open}><Search size={17}/><span>{en?"Search":"搜索"}</span><kbd>⌘ K</kbd></button>
    <dialog className="al-dialog" aria-label={hint} ref={dialog} onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
      <div><div className="al-find-box"><Search size={20}/><input ref={input} value={text} placeholder={hint} aria-label={hint} onChange={e=>type(e.target.value)} onKeyDown={e=>{if(e.key==="Enter" && dialog.current){const hit=dialog.current.querySelector("a");hit?.click();}}}/><button aria-label={en?"Close":"关闭"} onClick={()=>dialog.current?.close()}><X size={19}/></button></div>
      <div className="al-hits">
        {!q&&<div className="al-recent">{(en?"Try":"试试")}{["Nano Banana 3","GPT-Live","Hackathon"].map(name=><button key={name} onClick={()=>type(name)}>{name}</button>)}</div>}
        {q&&!models.length&&!items.length&&<p>{en?"No matches. Try a shorter keyword.":"没有匹配项，试试更短的关键词。"}</p>}
        {sections.filter(section=>section.rows.length).map(section=><section key={section.title}><h3>{section.title} · {section.rows.length}</h3>
          {section.rows.map(row=><a key={row.id} href={row.url} onClick={()=>dialog.current?.close()}>{row.title}<ChevronRight size={15}/></a>)}</section>)}
      </div></div>
    </dialog>
  </>;
}
function Sidebar({data,en,soon}:{data:ReaderData;en:boolean;soon:Story[]}) {
  const image=data.models.find(m=>m.id==="nano-banana-3")||data.models.find(m=>m.modality==="image");
  const quotes=modelQuotes(data.pricing,image?.id||"",data.asOf);
  const offer=quotes.active.find(o=>o.unit==="image");
  const provider=offer?(quotes.provider(offer)?.name||offer.providerId):"";
  const [index,choose]=useState(0);
  const rate=offer?.rates[index];
  return <aside className="al-rail">
    <section>
      <div className="al-rail-heading"><h2><CalendarDays size={19}/>{en?"Upcoming deadlines":"近期截止"}</h2><small>{en?"UTC+8":"北京时间"}</small></div>
      {soon.slice(0,4).map(s=>{
        const day=calendar(s.deadline!);
        const time=s.deadline!.includes("T")?new Date(s.deadline!).toLocaleTimeString("en-GB",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit"}):"";
        return <a className="al-due" key={s.id} href={itemUrl(s)}><time dateTime={s.deadline}>{day.slice(5).replace("-",".")}</time>
          <div><b>{en&&s.en?s.en.title:s.title}</b><span>{s.kind==="opportunity"?(en?"Application":"申请截止"):(en?"Registration":"报名截止")}{time&&" · "+time}</span></div><ChevronRight size={15}/></a>;
      })}
      {!soon.length&&<p>{en?"No confirmed deadlines ahead.":"目前没有已确认的后续截止日期。"}</p>}
      <a href="#competitions" className="al-next">{en?"Competitions":"全部竞赛"}<ArrowRight size={15}/></a>
      <a href="#opportunities" className="al-next">{en?"Opportunities":"全部机会"}<ArrowRight size={15}/></a>
    </section>
    {image&&<section className="al-spot">
      <div className="al-eyebrow"><Layers3 size={16}/>{en?"MODEL SPOTLIGHT":"模型速查"}<i/> {en?"Image":"图像"}</div>
      <h2><a href={modelUrl(image.id)}>{image.name}<ArrowRight size={19}/></a></h2>
      <p>{en?modelCopy[image.id]?.[1]||modelCopy[image.id]?.[0]||image.access:image.license||image.access}</p>
      {!offer&&<div className="mdl"><PersonalEstimate model={image} en={en} compact /></div>}
      {offer&&rate?.item!=null&&<><div className="al-calc"><select aria-label={en?"Output resolution":"输出分辨率"} value={index} onChange={e=>choose(+e.target.value)}>{offer.rates.map((r,i)=><option key={i} value={i}>{en?r.label.replace(/输出图/,""):r.label}</option>)}</select>
        <strong>{money(rate.item*100,offer.currency)} <small>/ {en?"100 images":"100 张"}</small></strong></div>
        <small>{en?englishCompany(provider):provider} · {en?"Output only. Inputs and extra layers billed separately.":"仅计图像输出，输入与额外图层另计。"}</small></>}
    </section>}
  </aside>;
}
function PageBar({days,en,news,day,pick}:{days:string[];en:boolean;news:Story[];day:string;pick:(day:string)=>void}) {
  const totals=days.map(d=>news.filter(s=>calendar(s.publishedAt)===d).length);
  const peak=Math.max(1,...totals);
  return <div className="al-week" aria-label={en?"By publication date":"按原文发布日期查看"}>
    {days.map((d,i)=>{
      const label=stamp(d,en)+" · "+totals[i]+(en?" published":" 条发布");
      return <button key={d} title={label} aria-label={label} aria-pressed={day===d} onClick={()=>pick(day===d?"":d)}>
        <i style={{height:Math.max(2,Math.round(27*totals[i]/peak))}}/><span>{d.slice(8)}</span>
      </button>;
    })}
  </div>;
}

export function Reader({data,bridge}:{data:ReaderData;bridge?:Bridge}){
  const p=useProgress(data,bridge),{en}=p;
  const [target,go]=useState(route);
  const {id}=target;
  const page=target.page==="item" && !data.items.some(s=>s.id===id) ? "home" : target.page;
  const [limit,more]=useState(15);
  const lastDirectory=useRef("");
  const [day,pick]=useState("");
  const [now,tick]=useState(Date.now);
  const model=page==="model"||page==="models";
  const home=["home","changes","week"].includes(page);
  const saved=page==="saved",detail=page==="item";
  const directory=["news","competitions","opportunities"].includes(page)?page:page==="events"?"competitions":"";
  const directoryPage=directory||(detail?lastDirectory.current:"");
  useEffect(()=>{if(!detail)lastDirectory.current=directory},[directory,detail]);
  const item=detail?data.items.find(s=>s.id===id):undefined;
  const news=useMemo(()=>data.items.filter(s=>s.kind==="news"),[data]);
  const upcoming=useMemo(()=>dueSoon(data.items,now),[data,now]);
  const revised=new Set(p.cursor.revisions);
  const days=Array.from({length:7},(_,index)=>shift(data.asOf,index-6));
  const fresh=page==="home",changes=page==="changes";
  const watching=data.models.filter(m=>Object.hasOwn(p.watch,m.id));
  const alerts=useMemo(()=>modelUpdates(data,p.watch),[data,p.watch]);
  const savedCount=Object.values(p.entries).filter(s=>s.saved).length+watching.length;
  const chosen=data.models.find(m=>m.id===id);
  const {pending,batch,backfills}=readingLists(p.cursor);
  const bump={access:en?"Access":"使用方式",terms:en?"License":"许可",price:en?"Pricing":"价格",release:en?"Version":"版本"};
  useEffect(()=>{
    function move(){
      const next=route();
      if(next.page!=="item" && next.page!=="model"){more(15);pick("");}
      go(next);window.scrollTo({top:0,behavior:"instant"});
    }
    const timer=window.setInterval(()=>tick(Date.now()),60000);
    window.addEventListener("hashchange",move);
    return ()=>{window.clearInterval(timer);window.removeEventListener("hashchange",move);};
  },[]);
  useEffect(()=>{if(item?.kind==="news"&&p.entries[item.id]?.read!==item.revision) void p.apply([item],{read:true});},[item?.id]);
  const headings = [[en?"Home":"首页","home"],[en?"News":"资讯","news"],[en?"Models":"模型","models"],[en?"Competitions":"竞赛","competitions"],[en?"Opportunities":"机会","opportunities"],[en?"Saved":"收藏","saved"]];
  const sub = home ? p.cursor.since ? (en?"Since the "+stamp(p.cursor.since,en)+" edition":stamp(p.cursor.since,en)+" 版之后") : stamp(days[0],en)+" — "+stamp(data.asOf,en) : "";
  const heading = saved?(en?"Saved":"我的收藏"):p.cursor.since?(en?"Catch up":"上次来访后"):(en?"This week":"本周速览");
  let list:Story[]=[];
  if(saved) list=data.items.filter(s=>p.entries[s.id]?.saved).sort(byAdded);
  if(home) list=news.filter(s=>day ? calendar(s.publishedAt)===day : fresh?pending.has(s.id):changes?revised.has(s.id):backfills.has(s.id))
    .sort(changes&&!day?byEdit:fresh?(a,b)=>Number(batch.has(b.id))-Number(batch.has(a.id))||byRelease(a,b):byRelease);
  const tabs:[[string,string,number],[string,string,number],[string,string,number]]=[
    ["home",p.cursor.since?(en?"Unread":"待阅读"):(en?"New":"新增资讯"),pending.size],["changes",en?"Revisions":"重要修订",revised.size],
    ["week",en?"Backfills":"往期补录",backfills.size]
  ];
  const owner=item?.kind==="competition"?"competitions":item?.kind==="opportunity"?"opportunities":"news";
  const active=model?"models":saved?"saved":detail?owner:directory||"home";
  const lang=en?"en":"zh-CN";
  const section=(s:Story,full=false)=><StoryCard story={s} key={s.id} progress={p} data={data} bridge={bridge} detail={full} changes={changes&&!day}/>;
  return <div className="alley" lang={lang} data-color={p.dark===null?"system":p.dark?"dark":"light"}>
    <a className="al-skip" href="#content" onClick={e=>{e.preventDefault();document.getElementById("content")?.focus();}}>{en?"Skip to content":"跳到正文"}</a>
    <header className="al-header"><div className="al-wrap">
      <Brand en={en}/>
      <nav aria-label={en?"Navigation":"导航"}>{headings.map(([label,key])=><a href={"#"+key} key={key} aria-current={active===key?"page":undefined}>
        {key==="saved"&&<Bookmark size={15}/>}{label}{key==="saved"&&savedCount>0&&<small>{savedCount}</small>}</a>)}</nav>
      <div className="al-tools"><Find en={en} data={data}/><button onClick={p.toggleLang} lang={en?"zh-CN":"en"} title={en?"切换到中文":"Switch to English"}>{en?"中文":"EN"}</button>
        <button onClick={p.toggleDark} aria-label={en?"Toggle theme":"切换明暗主题"}><Moon className="moon" size={17}/><Sun className="sun" size={17}/></button>
        {bridge&&<details className="al-local"><summary>{en?"Local":"工作台"}<ChevronDown size={14}/></summary><div>{bridge.links.map(link=><a href={link.url} key={link.url}>{en?link.en:link.label}</a>)}</div></details>}
      </div></div>
    </header>
    {p.problem&&<p role="alert" className="al-error">{en?"Could not persist your changes. Check your browser storage or connection.":"更改未能保存，请检查浏览器存储或服务连接。"}</p>}
    <main className="al-wrap" id="content" tabIndex={-1}>
    {directoryPage&&<div hidden={detail}><Directory key={directoryPage} kind={directoryPage==="competitions"?"competition":directoryPage==="opportunities"?"opportunity":"news"} data={data} p={p} now={now}/></div>}
    {directory?null:model?<>{chosen&&<div className="al-follow">
      <button aria-pressed={Object.hasOwn(p.watch,id)} onClick={()=>p.follow(id,Object.hasOwn(p.watch,id))}><Bookmark size={15}/>{Object.hasOwn(p.watch,id)?(en?"Following":"已关注"):(en?"Follow model":"关注型号")}</button>
      {alerts.some(a=>a.id===id)&&<button onClick={()=>p.follow(id)}>{en?"Acknowledge changes":"确认本次变化"}</button>}
    </div>}<Models data={data} id={id} query="" en={en}/></>:<div className="al-grid"><section className="al-column">
      {detail?<><a className="al-back" href={"#"+owner}><ArrowLeft size={16}/>{headings.find(x=>x[1]===owner)?.[0]}</a>
        {item?section(item,true):<h1>{en?"Record unavailable":"该条目暂不可用"}</h1>}</>:<>
        <div className="al-title"><div>
          <div className="al-date"><i/>{home?sub:(en?"Updated ":"更新于 ")+stamp(data.asOf,en,true)}</div>
          <h1>{heading}</h1>
        </div>{home&&<PageBar days={days} en={en} day={day} pick={d=>{pick(d);more(15);}} news={news}/>}</div>
        {home&&upcoming.length>0&&<a className="al-compact-due" href={itemUrl(upcoming[0])}><CalendarDays size={15}/><b>{stamp(upcoming[0].deadline!,en)} {en?"due":"截止"}</b><span>{en&&upcoming[0].en?upcoming[0].en.title:upcoming[0].title}</span><ChevronRight size={15}/></a>}
        {(saved||home)&&watching.map(m=>{
          const alert=alerts.find(a=>a.id===m.id);
          if(!saved&&!alert) return null;
          return <div key={m.id} className="al-watch">
            <a href={modelUrl(m.id)}>{m.name} ›</a>
            <span>{alert?alert.fields.map(k=>bump[k]).join(" · ")+(en?" changed":"有变化"):(en?"Following":"已关注")}</span>
            <button onClick={()=>p.follow(m.id,!alert)}>{alert?(en?"Acknowledge":"标为已看"):(en?"Unfollow":"取消关注")}</button>
          </div>;
        })}
        {home&&<div className="al-tabs">{tabs.map(([href,label,n])=><a key={href} href={"#"+href} onClick={()=>{pick("");more(15);}} aria-current={page===href&&!day?"page":undefined}>{label}<span>{n}</span></a>)}
        </div>}
        {home&&(fresh||changes||day)&&<div className="al-sub">
          {day?<button onClick={()=>pick("")}>{stamp(day,en)} {en?"published":"发布"} · {list.length}<X size={13}/></button>:
          <span>{changes?(en?"Updated headlines, dates and reporting":"仅含标题、日期、正文或来源的变动"):(p.cursor.since?(en?batch.size+" new since last edition · Includes earlier unread":("本次新增 "+batch.size+" 条，保留此前未读")):(en?"Published this week":"本周发布"))}</span>}
          {!day&&list.length>0&&<button disabled={p.busy} onClick={()=>p.apply(list,{read:true},true)}><CheckCheck size={16}/>{en?"Mark all read":"本批标为已读"}</button>}
        </div>}
        {page==="week"&&!day&&<div className="al-sub"><span>{en?"Earlier publications added to the archive":"历史补录，按原文发布日期排列"}</span>
          {list.some(s=>p.entries[s.id]?.read!==s.revision)&&<button disabled={p.busy} onClick={()=>p.apply(list.filter(s=>p.entries[s.id]?.read!==s.revision),{read:true},true)}><CheckCheck size={16}/>{en?"Mark all read":"本批标为已读"}</button>}
        </div>}
        {p.last&&<div className="al-undo" role="status"><span>{en?"Marked as read":"已标记为已读"} · {p.last.ids.length}</span><button disabled={p.busy} onClick={p.undo}><RotateCcw size={14}/>{en?"Undo":"撤销"}</button></div>}
        {list.slice(0,limit).map(s=>section(s))}
        {!list.length&&!(saved&&watching.length)&&<div className="al-empty"><CheckCheck size={28}/><h2>{saved?(en?"No saved stories yet":"暂无收藏"):home&&!day?(en?"You're all caught up":"已读完本批内容"):(en?"No results":"暂无匹配内容")}</h2>
          <a href="#news">{en?"Browse all news":"浏览全部资讯"} <ArrowRight size={16}/></a></div>}
        {list.length>limit&&<button className="al-more" onClick={()=>more(limit+20)}>{en?"Show more":"加载更多"} · {list.length-limit}<ChevronDown size={16}/></button>}
      </>}
    </section><Sidebar data={data} en={en} soon={upcoming}/></div>}
    </main>
    <footer className="al-wrap al-bottom"><span>{en?"AI Alley":"AI 翻倒巷"}　/　{data.asOf}</span><span>{en?bridge?"Local edition":"Reading progress stays in this browser":bridge?"本地工作区":"阅读进度保存在当前浏览器"}</span></footer>
  </div>;
}
