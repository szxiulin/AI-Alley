import {useState, Fragment} from "react";
import {CalendarPlus, ChevronLeft, ChevronRight, Search} from "lucide-react";
import {calendar, dayKey, deadlineTime, eventScope, matches, shift, topic, topics} from "./digest";
import {StoryCard, stamp, type Session} from "./StoryList";
import {englishCompany} from "./models";
import type {ReaderData, Story} from "./types";

const programs:Record<string,string[]>={access:["内测与试用","Early access"],grant:["资助","Grants"],fellowship:["奖学金与研究员","Fellowships"],credits:["额度与算力","Compute & credits"],program:["开发者与开源计划","Developer programs"]};
const profiles:Record<string,string[]>={student:["在校学生","Student"],phd:["博士生","PhD student"],faculty:["教师与研究者","Researcher"],maintainer:["开源维护者","Maintainer"],startup:["初创团队","Startup"]};
const unique=(values:string[])=>[...new Set(values)].filter(Boolean).sort((a,b)=>a.localeCompare(b,"zh-CN"));
const due=(s:Story)=>deadlineTime(s.deadline);
export const deadlineDay=(s:Story)=>dayKey(due(s)-(s.deadline!.includes("T")?1:0));
const daysLeft=(s:Story,day:string)=>(Date.parse(deadlineDay(s))-Date.parse(day))/86400000;
const fresh=(a:Story,b:Story)=>(b.verified||"").localeCompare(a.verified||"")||a.title.localeCompare(b.title,"zh");
export function directoryGroup(s:Story,now:number){
  const status=eventScope(s,now);
  if(s.kind==="competition") return status==="archive"?"archive":s.deadline?"list":"unknown";
  return status==="open"?"list":status==="unscheduled"?"rolling":"ended";
}
export function audienceMatch(s:Story,profile:string[]){
  return !profile.length || !s.audience?.length || profile.some(key=>s.audience!.includes(key));
}
const title=(s:Story,en:boolean)=>en&&s.en?s.en.title:s.title;
function dateCode(t:number){return new Date(t).toISOString().replace(/[-:]/g,"").replace(/\.\d{3}/,"")}
export function calendarFile(rows:Story[],now:number,en:boolean){
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//AI Alley//Deadlines//EN"];
  for(const s of rows){
    if(eventScope(s,now)!=="open") continue;
    const time=s.deadline!.includes("T"),day=deadlineDay(s);
    const name=((s.kind==="opportunity"?(en?"Apply · ":"申请 · "):(en?"Register · ":"报名 · "))+title(s,en))
      .replace(/\\/g,"\\\\").replace(/\r?\n/g,"\\n").replace(/[,;]/g,"\\$&");
    lines.push("BEGIN:VEVENT","UID:"+s.id+"@alley.invalid","DTSTAMP:"+dateCode(now),
      time?"DTSTART:"+dateCode(due(s)):"DTSTART;VALUE=DATE:"+day.replaceAll("-",""),
      "SUMMARY:"+name,"URL:"+s.sourceUrl,"END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.map(line=>{
    let size=0,result="";
    for(const char of line){
      const bytes=new TextEncoder().encode(char).length;
      if(size+bytes>75){result+="\r\n ";size=1}
      result+=char;size+=bytes;
    }
    return result;
  }).join("\r\n")+"\r\n";
}
function download(rows:Story[],now:number,en:boolean){
  const link=document.createElement("a");
  link.href=URL.createObjectURL(new Blob([calendarFile(rows,now,en)],{type:"text/calendar;charset=utf-8"}));
  link.download="ai-alley-deadlines.ics";link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),5000);
}

function Month({month,select,chosen,change,rows,today,en}:{month:string;select:(d:string)=>void;chosen:string;change:(m:string)=>void;rows:Story[];today:string;en:boolean}){
  const first=month+"-01", start=shift(first,-((new Date(first).getUTCDay()+6)%7));
  const counts=new Map<string,number>();
  for(const s of rows){const d=deadlineDay(s);counts.set(d,(counts.get(d)||0)+1)}
  function move(by:number){change(shift(first,by).slice(0,7));select("")}
  return <section className="dir-month">
    <header><button aria-label={en?"Previous month":"上月"} onClick={()=>move(-1)}><ChevronLeft size={17}/></button>
      <b>{month}</b><button aria-label={en?"Next month":"下月"} onClick={()=>move(32)}><ChevronRight size={17}/></button>
      <button onClick={()=>{change(today.slice(0,7));select("")}}>{en?"This month":"本月"}</button></header>
    <div>{(en?"Mon Tue Wed Thu Fri Sat Sun":"一 二 三 四 五 六 日").split(" ").map(w=><small key={w}>{w}</small>)}
    {Array.from({length:42},(_,i)=>{
      const date=shift(start,i),count=counts.get(date);
      if(!date.startsWith(month))return <span key={date}/>;
      return <button key={date} aria-label={date+" · "+(count||0)} disabled={!count} aria-pressed={chosen===date} aria-current={date===today?"date":undefined} onClick={()=>select(chosen===date?"":date)}>
        {+date.slice(8)}{count&&<b>{count}</b>}</button>
    })}</div>
  </section>
}

type Props={kind:Story["kind"];data:ReaderData;p:Session;now:number};
export function Directory({kind,data,p,now}:Props){
  const en=p.en,t=(cn:string,eng:string)=>en?eng:cn;
  const news=kind==="news",contest=kind==="competition",opp=kind==="opportunity",today=dayKey(now);
  const [filters,setFilters]=useState<Record<string,string>>({});
  const [limit,more]=useState(24);
  const [month,setMonth]=useState(today.slice(0,7)),[day,pick]=useState("");
  const [profile,setProfile]=useState<string[]>(()=>{
    try{const a=JSON.parse(localStorage.getItem("alley.audience")||"[]");return Array.isArray(a)?a.filter(k=>Object.hasOwn(profiles,k)):[]}catch{return []}
  });
  const [unread,freeze]=useState<Set<string>>();
  const [font,size]=useState("normal");
  const all=data.items.filter(s=>s.kind===kind);
  const f=(key:string)=>filters[key]||"";
  function set(key:string,value:string){
    setFilters(prev=>({...prev,[key]:value}));more(24);pick("");
    if(key==="read")freeze(value==="unread"?new Set(all.filter(s=>p.entries[s.id]?.read!==s.revision).map(s=>s.id)):undefined)
  }
  function clear(){setFilters({});freeze(undefined);pick("");more(24);setMonth(today.slice(0,7))}
  function toggleProfile(key:string){
    const a=profile.includes(key)?profile.filter(k=>k!==key):[...profile,key];
    setProfile(a);more(24);try{localStorage.setItem("alley.audience",JSON.stringify(a))}catch{}
  }
  const tab=f("tab")||"list";
  const sort=f("sort");
  const when=(s:Story)=>sort==="added"?s.added:sort==="changed"?s.change?.day||"":calendar(s.publishedAt);
  const base=all.filter(s=>{
    if(f("query")&&!matches(s,f("query")))return false;
    if(f("read")==="saved"&&!p.entries[s.id]?.saved || f("read")==="unread"&&!unread?.has(s.id))return false;
    if(news)return (!f("company")||s.organization===f("company"))&&(!f("category")||s.category===f("category"))&&
      (!f("topic")||topic(s.category)===+f("topic"))&&(sort!=="changed"||s.change)&&(!f("range")||when(s)>=shift(today,1-Number(f("range"))));
    if(opp)return audienceMatch(s,profile);
    return (!f("year")||String(s.year||"unknown")===f("year"))&&(!f("format")||s.format===f("format"))&&
      (!f("elig")||!!s.eligibility&&/学生|高校/.test(s.eligibility)===(f("elig")==="student"));
  });
  const pool=base.filter(s=>!opp||!f("type")||s.program===f("type"));
  const open=(s:Story)=>eventScope(s,now)==="open";
  const group=(s:Story)=>directoryGroup(s,now);
  const calendarRows=contest?pool.filter(s=>group(s)==="list"):[];
  const results=pool.filter(s=>news||(tab==="calendar"?group(s)==="list"&&deadlineDay(s).startsWith(day||month):
    group(s)===tab&&(!contest||tab!=="list"||!f("within")||open(s)&&(f("within")==="all"||daysLeft(s,today)<=+f("within")))));
  const posted=(s:Story)=>Date.parse(s.publishedAt||s.added);
  results.sort((a,b)=>{
    if(news)return when(b).localeCompare(when(a))||posted(b)-posted(a);
    if(tab==="archive")return (b.year||0)-(a.year||0)||fresh(a,b);
    if(tab!=="list"&&tab!=="calendar"||sort==="verified"&&tab==="list")return fresh(a,b);
    return Number(open(b))-Number(open(a))||(open(a)?due(a)-due(b):due(b)-due(a))||fresh(a,b);
  });
  function section(s:Story){
    if(news)return stamp(when(s),en,true);
    if(tab==="archive")return String(s.year||t("年份未标明","Year unknown"));
    if(tab==="calendar")return stamp(deadlineDay(s),en,true);
    if(!contest||tab!=="list"||sort==="verified")return "";
    if(!open(s))return t("报名已截止，赛事进行中","Registration closed");
    const left=daysLeft(s,today);
    return left<=3?t("3 天内截止","Within 3 days"):left<=7?t("本周内","Within a week"):left<=14?t("两周内","Within two weeks"):left<=30?t("30 天内","Within 30 days"):t("更晚截止","Later");
  }
  const select=(key:string,label:string,options:string[][])=><select value={f(key)} aria-label={label} onChange={e=>set(key,e.target.value)}><option value="">{label}</option>
    {options.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select>;
  const chip=(k:string,v:string,l:string,n?:number)=><button key={v} aria-pressed={(k==="tab"?tab:f(k))===v} onClick={()=>set(k,v)}>{l}{n!=null&&<span>{n}</span>}</button>;
  const statusTabs=contest?[["list",t("列表","List")],["calendar",t("日历","Calendar")],["unknown",t("截止未公布","No deadline")],["archive",t("往届赛事","Past events")]]:
    [["list",t("有截止日期","Deadlines")],["rolling",t("无固定截止","No fixed date")],["ended",t("已结束","Closed")]];
  const quick=(within:string,saved=false)=>{clear();setFilters({within,read:saved?"saved":""})};
  const active=pool.filter(s=>open(s)&&(!contest||tab!=="list"||!f("within")||f("within")==="all"||daysLeft(s,today)<=+f("within")));
  const visible=results.slice(0,limit);
  return <section className={"dir dir-"+kind+" font-"+font}>
    <header className="dir-title"><div><div className="al-date">{stamp(today,en,true)}</div>
      <h1>{news?t("AI 资讯","AI news"):contest?t("竞赛","Competitions"):t("机会","Opportunities")}</h1></div>
      {news?<select aria-label={t("阅读字号","Text size")} value={font} onChange={e=>size(e.target.value)}>
        <option value="normal">{t("标准字号","Regular")}</option><option value="large">{t("大字号","Large")}</option><option value="serif">{t("宋体","Serif")}</option></select>:
        <button className="dir-export" disabled={!active.length} onClick={()=>download(active,now,en)}><CalendarPlus size={16}/>{contest?t("导出报名截止日历","Export registration dates"):t("导出申请截止日历","Export application dates")}</button>}
    </header>
    {contest&&<div className="dir-stats">{[
      [t("7 天内截止","Next 7 days"),all.filter(s=>open(s)&&daysLeft(s,today)<=7).length,()=>quick("7")],
      [t("30 天内截止","Next 30 days"),all.filter(s=>open(s)&&daysLeft(s,today)<=30).length,()=>quick("30")],
      [t("我关注的","Saved & open"),all.filter(s=>open(s)&&p.entries[s.id]?.saved).length,()=>quick("all",true)],
      [t("截止未公布","No deadline"),all.filter(s=>group(s)==="unknown").length,()=>{clear();set("tab","unknown")}]
    ].map(([label,n,act])=><button key={String(label)} onClick={act as ()=>void}><strong>{String(n)}</strong>{String(label)}</button>)}</div>}
    {opp&&<><div className="dir-pills">{chip("type","",t("全部","All"))}{Object.entries(programs).map(([k,l])=>chip("type",k,l[+en],base.filter(s=>s.program===k&&group(s)!=="ended").length))}</div>
      <div className="dir-pills"><b>{t("我是","Audience")}</b>{Object.entries(profiles).map(([k,l])=><button key={k} aria-pressed={profile.includes(k)} onClick={()=>toggleProfile(k)}>{l[+en]}</button>)}</div></>}
    {!news&&<div className="al-tabs">{statusTabs.map(([k,l])=>chip("tab",k,l,pool.filter(s=>group(s)===(k==="calendar"?"list":k)).length))}</div>}
    <div className="al-controls">
      <label className="dir-search"><Search size={16}/><input type="search" value={f("query")} placeholder={t("搜索当前栏目","Search this section")} aria-label={t("栏目搜索","Search section")} onChange={e=>set("query",e.target.value)}/></label>
      {news&&<>
        {select("topic",t("全部主题","Topics"),topics.map(([zh,english],i)=>[String(i),t(zh,english)]))}
        {select("category",t("全部类型","Categories"),unique(all.map(s=>s.category)).map(v=>[v,en?categoryNames[v]||v:v]))}
        {select("company",t("全部公司","Organizations"),unique(all.map(s=>s.organization)).map(v=>[v,en?englishCompany(v):v]))}
        {select("range",t("全部时间","Any time"),[["7",t("近 7 天","Last 7 days")],["30",t("近 30 天","Last 30 days")]])}
        {select("sort",t("按发布时间","Publication"),[["added",t("按收录时间","Date added")],["changed",t("修订记录","Revisions")]])}
      </>}
      {contest&&<>
        {select("year",t("全部年份","All years"),unique(all.map(s=>String(s.year||"unknown"))).reverse().map(v=>[v,v==="unknown"?t("年份未标明","Unknown year"):v]))}
        {select("format",t("赛事形式","Format"),[["online",t("线上","Online")],["offline",t("线下","In person")],["hybrid",t("线上线下","Hybrid")],["unknown",t("未公布","Unspecified")]])}
        {select("elig",t("参赛资格","Eligibility"),[["student",t("包含学生资格","Includes students")],["other",t("其他已明确资格","Other stated criteria")]])}
        {tab==="list"&&select("sort",t("截止最近","Deadline"),[["verified",t("最近核实","Recently checked")]])}
      </>}
      {select("read",t("全部状态","All items"),[...(news?[["unread",t("未读","Unread")]]:[]),["saved",t("已收藏","Saved")]])}
      <button className="dir-clear" onClick={()=>{clear();if(opp){setProfile([]);try{localStorage.setItem("alley.audience","[]")}catch{}}}}>{t("重置","Reset")}</button>
      <small aria-live="polite">{results.length}{t(" 条"," results")}</small>
    </div>
    {contest&&tab==="list"&&<div className="dir-pills">{chip("within","",t("全部","All"))}{[7,14,30].map(n=>chip("within",String(n),n+t(" 天内"," days")))}{chip("within","all",t("报名中","Open"))}</div>}
    {contest&&tab==="calendar"&&<Month {...{month,en,today}} select={pick} chosen={day} change={setMonth} rows={calendarRows}/>}
    {news&&results.length>0&&<div className="dir-read"><button onClick={()=>p.apply(visible,{read:true},true)}>{t("本页标为已读","Mark visible as read")}</button>{p.last&&<button onClick={p.undo}>{t("撤销","Undo")}</button>}</div>}
    <div className="dir-results">{visible.map((s,i)=><Fragment key={s.id}>
      {section(s)&&(!i||section(visible[i-1])!==section(s))&&<h2 className="dir-group">{section(s)}</h2>}
      <StoryCard story={s} progress={p} data={data} changes={sort==="changed"}/>
    </Fragment>)}</div>
    {!results.length&&<div className="al-empty">{t("没有匹配的条目","No matching entries")}</div>}
    {limit<results.length&&<button className="al-more" onClick={()=>more(limit+24)}>{t("加载更多","Show more")} · {results.length-limit}</button>}
  </section>
}

const categoryNames:Record<string,string>={
  "本地模型": "Local models",
  "推理系统": "Inference systems",
  "创作工具": "Creative tools",
  "模型": "Models",
  "研究": "Research",
  "使用政策": "Usage policies",
  "行业评测": "Industry evaluations",
  "产品工程": "Product engineering",
  "多模态模型": "Multimodal models",
  "开发工具": "Developer tools",
  "模型平台": "Model platforms",
  "本地推理": "Local inference",
  "个人助手": "Personal assistants",
  "协作工具": "Collaboration tools",
  "图像生成": "Image generation",
  "研究工具": "Research tools",
  "智能体评测": "Agent evaluation",
  "编程工具": "Coding tools",
  "实时语音": "Real-time speech",
  "机器人": "Robotics",
  "行业模型": "Domain models",
  "训练技术": "Training methods",
  "研究模型": "Research models",
  "实时多模态": "Real-time multimodality",
  "三维生成": "3D generation",
  "行业研究": "Industry research",
  "API 变更": "API changes",
  "政策建议": "Policy proposals",
  "桌面助手": "Desktop assistants",
  "训练系统": "Training systems",
  "语言模型": "Language models",
  "脑机接口与 AI": "Brain–computer interfaces",
  "智能体工具": "Agent tools",
  "AI科研": "AI science",
  "音乐生成": "Music generation",
  "数字人模型": "Avatars",
  "3D 重建": "3D reconstruction",
  "安全与风险评估": "Risk assessment",
  "AI影响评估": "AI impact",
  "企业产品": "Enterprise products",
  "视频生成": "Video generation",
  "音频模型": "Audio models",
  "视频模型": "Video models",
  "科学研究": "Scientific research",
  "科学与工程模型": "Science and engineering models",
  "语音识别": "Speech recognition",
  "科学与工程": "Science and engineering",
  "语音模型": "Voice models",
  "企业AI": "Enterprise AI",
  "算力平台": "Compute platforms",
  "AI安全": "AI security",
  "无线感知": "Wireless sensing",
  "地理空间AI": "Geospatial AI",
  "多模态检索": "Multimodal retrieval",
  "开发者计划": "Developer programs",
  "开源模型": "Open models",
  "模型动态": "Model updates",
  "模型与开源": "Models and open source",
  "科研工具": "Scientific tools",
  "科研应用": "Scientific applications",
  "AI 应用": "AI applications",
  "AI 安全": "AI safety",
  "研究进展": "Research progress",
  "前沿研究": "Frontier research",
  "产业动态": "Industry developments",
  "人物观点": "Opinion",
  "具身智能": "Embodied AI",
  "模型发布": "Model releases",
  "模型与产品": "Models and products",
  "研究评测": "Research evaluation",
  "产品更新": "Product updates",
  "图像模型": "Image models",
  "研究报告": "Research reports",
  "API 更新": "API updates",
  "数据集": "Datasets",
  "开源项目": "Open source projects",
  "科研模型": "Scientific models",
  "产业研究": "Market research",
  "模型与工具": "Models and tools",
  "语音与多模态": "Speech and multimodality",
  "服务更新": "Service updates",
  "研究与开发": "R&D",
  "模型工具": "Model tools",
  "产品动态": "Product news",
  "产品与研究": "Products and research",
  "产品与应用": "Products and applications",
  "产品与工具": "Products and tools",
  "产业应用": "Industry applications",
  "价格与产品": "Pricing changes",
  "安全动态": "Security updates",
  "AI应用": "Applied AI",
  "工具与技术": "Tools and technology",
  "产业与研究": "Industry and research",
  "开源与工具": "Open source tools",
  "研究动态": "Research news",
  "产品与生态": "Product ecosystems",
  "安全与治理": "Safety and governance",
  "工程实践": "Engineering",
  "3D工具": "3D tools",
  "视觉模型": "Vision models",
  "公司动态": "Company news",
  "应用案例": "Case studies",
  "文本模型": "Text models",
  "工程模型": "Engineering models",
  "图像编辑": "Image editing",
  "硬件动态": "Hardware updates",
  "生活工具": "Everyday tools",
  "产品与开源": "Products and open source",
  "开发者更新": "Developer updates",
  "行业动态": "Industry news",
  "人才招聘": "Hiring",
  "开源工具": "Open-source utilities",
  "商业动态": "Business news",
  "视频工具": "Video tools",
  "基础设施": "Infrastructure",
  "研究与政策": "Research and policy",
  "产品合作": "Partnerships",
  "融资动态": "Funding",
  "本地 AI": "Local AI",
  "算力与产业": "Computing industry",
  "检索工具": "Search tools",
  "办公工具": "Office tools"
};
