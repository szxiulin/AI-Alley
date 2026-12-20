import { useState } from "react";
import { ArrowUpRight, Bookmark, CheckCheck, Circle, ChevronRight, ArrowRight } from "lucide-react";
import type { Story, ReaderData } from "./types";
import type { Bridge, useProgress } from "./progress";
import { calendar, topic, topics, deadlineTime, eventScope } from "./digest";
import { englishCompany } from "./models";

const contestFacts = [
  ["eligibility","参与资格","Eligibility"], ["team","组队","Team requirements"],
  ["location","地点","Location"], ["benefit","奖励","Awards"],
] as const;
const opportunityFacts = [
  ["eligibility","参与资格","Eligibility"], ["region","地区","Region"],
  ["cycle","申请周期","Application cycle"], ["benefit","权益","Benefits"],
] as const;

export type Session = ReturnType<typeof useProgress>;
export function stamp(value:string,en:boolean,year=false) {
  if(!value||!Number.isFinite(Date.parse(value))) return "—";
  if(!en) {
    const key=calendar(value);
    return (year?key.slice(0,4)+"年":"")+Number(key.slice(5,7))+"月"+Number(key.slice(8))+"日";
  }
  return new Intl.DateTimeFormat(en?"en-US":"zh-CN",{timeZone:"Asia/Shanghai",month:en?"short":"numeric",day:"numeric",...(year?{year:"numeric"}:{})}).format(new Date(value));
}
export function cutoff(date:string,en:boolean) {
  if(!date) return "";
  if(date.includes("T") && (Date.parse(date)+28800000)%86400000===0) return stamp(new Date(Date.parse(date)-1).toISOString(),en,true)+" · 24:00";
  const time=date.includes("T") ? new Date(date).toLocaleTimeString("en-GB",{timeZone:"Asia/Shanghai",hour:"2-digit",minute:"2-digit"}) : "";
  return stamp(date,en,true)+(time?" · "+time:"");
}
const labels:Record<string,string[]>={title:["标题","headline"],summary:["摘要","summary"],body:["正文","article"],sourceUrl:["来源","source"],publishedAt:["发布日期","publication date"]};
export function updates(s:Story,en:boolean) {
  const change=s.change;
  if(!change) return en?"Updated since your last visit":"上次访问后已修订";
  const date=change.oldDate&&calendar(s.publishedAt)!==change.oldDate ? change.oldDate+" → "+calendar(s.publishedAt) : "";
  return [stamp(change.day,en)+(en?" · Revised ":" 修订"), change.fields.map(f=>labels[f]?.[en?1:0]).filter(Boolean).join(en?", ":"、"),date && " · "+date].join("");
}
type Props={story:Story;progress:Session;data:ReaderData;bridge?:Bridge;detail?:boolean;changes?:boolean};
export function StoryCard({story:s,progress:p,data,bridge,detail,changes}:Props) {
  const en=p.en;
  const [original,show]=useState(false);
  const copy=en&&s.en&&!original?s.en:s;
  const saved=!!p.entries[s.id]?.saved;
  const read=p.entries[s.id]?.read===s.revision;
  const news=s.kind==="news";
  const facts=s.kind==="competition"?contestFacts:opportunityFacts;
  const type=news?(s.category==="人物观点"?(en?"Opinion":"人物观点"):topics[topic(s.category)][en?1:0]):s.kind==="competition"?(en?"Competition":"竞赛"):(en?"Opportunity":"机会");
  const title=copy.title;
  const linked=s.modelIds.map(id=>data.models.find(m=>m.id===id)).filter(m=>!!m);
  const companion=detail&&data.items.find(other=>other.kind!==s.kind &&
    other.sourceUrl.replace(/\/$/,"")===s.sourceUrl.replace(/\/$/,""));
  const ended=eventScope(s,Date.now())==="archive";
  const form=s.format&&({online:["线上","Online"],offline:["线下","In person"],hybrid:["线上线下","Hybrid"],unknown:["",""]})[s.format][+en];
  const shared=s.deadline&&s.submission&&deadlineTime(s.deadline)===deadlineTime(s.submission);
  const past=eventScope(s,Date.now())==="closed";
  return <article className={"al-story"+(detail?" is-full":"")+(read?" is-read":"")}>
    <div className="al-meta">
      <b>{en?englishCompany(s.organization):s.organization}</b>
      <span>{type}</span>{form&&<span>{form}</span>}
      {news&&<time dateTime={s.publishedAt}>{stamp(s.publishedAt,en,detail)}</time>}
      {news&&s.added>calendar(s.publishedAt)&&<span className="al-added">{en?"Added ":"收录于 "}{stamp(s.added,en)}</span>}
      {en&&!s.en&&<span lang="en">Chinese original</span>}
      <button className="al-mark" aria-pressed={saved} aria-label={(saved?(en?"Unsave ":"取消收藏 "):(en?"Save ":"收藏 "))+copy.title} disabled={p.busy} onClick={()=>p.apply([s],{saved:!saved})}><Bookmark size={18} fill={saved?"currentColor":"none"}/></button>
    </div>
    {(changes||detail&&s.change)&&<div className="al-correction">{updates(s,en)}</div>}
    <div lang={copy===s?"zh-CN":"en"}>
      {detail?<h1>{copy.title}</h1>:<h2><a href={"#item/"+s.id}>{copy.title}</a></h2>}
      <p>{copy.summary}</p>
      {detail&&copy.details?.map(line=><p key={line} className="al-context">{line}</p>)}
      {!detail&&news&&!!copy.details?.length&&<details className="al-note"><summary>{en?"Show details":"展开详情"}</summary>{copy.details.map(line=><p key={line}>{line}</p>)}</details>}
    </div>
    {!news&&<div className="al-facts">
      <strong>{ended?(en?"Event ended":"已结束"):s.closed&&!s.deadline&&!s.submission?(en?"Closed":"已截止"):s.rolling?(en?"Rolling applications":"滚动申请"):s.deadline?
        ((shared?(en?"Register and submit by ":"报名及交件截止 "):s.kind==="opportunity"?(en?"Apply by ":"申请截止 "):(en?"Register by ":"报名截止 "))+cutoff(s.deadline,en)+
          (past||s.closed?(en?" · Closed":" · 已截止"):"")):s.submission?
        ((en?"Submit by ":"交件截止 ")+cutoff(s.submission,en)+(deadlineTime(s.submission)<Date.now()?(en?" · Closed":" · 已截止"):"")):
        (en?"Deadline unconfirmed":"截止时间待核实")}</strong>
      {detail&&ended&&s.deadline&&<div>{en?"Registration deadline ":"报名截止 "}{cutoff(s.deadline,en)}</div>}
      {s.submission&&(!shared||ended)&&(s.deadline||ended)&&<div>{en?"Submission deadline ":"交件截止 "}{cutoff(s.submission,en)}</div>}
      {s.finalDate&&<div>{en?"Final ":"决赛 "}{cutoff(s.finalDate,en)}</div>}
      {facts.map(([key,zh,label])=>{
        const value=copy[key];
        if(!value&&!detail&&!(key==="eligibility"&&s.kind==="competition")) return null;
        return <p key={key}><b>{en?label:zh}</b>{" "}
          {value?<span lang={copy===s?"zh-CN":"en"}>{value}</span>:<span className="al-unknown">{en?"Unconfirmed":"待核实"}</span>}
        </p>;
      })}
      {detail&&s.verified&&<div>{en?"Checked ":"核实于 "}{stamp(s.verified,en,true)}</div>}
      {detail&&<small>{en?"Times in Beijing (UTC+8)":"时间均为北京时间"}</small>}
    </div>}
    <div className="al-actions">
      {companion&&<a href={"#item/"+companion.id} className="al-model-link">{news?(en?"Application details":"查看申请条件"):(en?"Related news":"查看相关资讯")}<ChevronRight size={13}/></a>}
      {linked.map(m=><a key={m.id} href={"#model/"+encodeURIComponent(m.id)} className="al-model-link">{m.name}<ChevronRight size={13}/></a>)}
      {detail&&en&&s.en&&<button onClick={()=>show(!original)}>{original?"Read in English":"View in Chinese"}</button>}
      {detail&&bridge&&<a href={bridge.detail(s.id)}>{en?"Full local record (ZH)":"本地完整档案"}<ArrowRight size={13}/></a>}
      <a href={s.sourceUrl} target="_blank" rel="noreferrer" onClick={()=>{if(!read) void p.apply([s],{read:true});}}>{en?"Source":"原文"}<ArrowUpRight size={14}/></a>
      {news&&<button className="al-read" disabled={p.busy} title={title} aria-label={read?(en?"Mark unread":"标为未读"):(en?"Mark read":"标为已读")} onClick={()=>p.apply([s],{read:!read})}>{read?<CheckCheck size={15}/>:<Circle size={11}/>}{read?(en?"Read":"已读"):(en?"Mark read":"标为已读")}</button>}
    </div>
  </article>;
}
