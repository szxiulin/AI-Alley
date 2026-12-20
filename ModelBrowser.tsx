"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, ArrowUpRight, ArrowRight, Search } from "lucide-react";
import { englishCompany, estimate, modelQuotes, money, type Model, type Offer, type Pricing } from "./models";
import { modelCopy, englishFact } from "./model-copy";
import type { ReaderData } from "./types";
import "./models.css";

const kinds: Record<string, [string, string]> = {
  llm: ["语言", "Language"], vlm: ["视觉语言", "Vision-language"], image: ["图像生成", "Image generation"],
  "image-edit": ["图像编辑", "Image editing"], video: ["视频", "Video"], omni: ["多模态", "Multimodal"],
  audio: ["音频", "Audio"], embedding: ["向量与检索", "Retrieval"], scientific: ["科学与工程", "Science"],
  robotics: ["机器人与操作", "Robotics"],
};
const modality = (name: string, en: boolean) => kinds[name]?.[en ? 1 : 0] || name;
const company = (name: string, en: boolean) => en ? englishCompany(name) : name;
const modelHref = (id: string) => "#model/" + encodeURIComponent(id);
const english = (model: Model) => Object.hasOwn(modelCopy, model.id) ? modelCopy[model.id] : undefined;
const han = (s: string) => /[\u3400-\u9fff]/u.test(s);
const normalize = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\s_‑–-]/gu, "");

function Source({ url, children }: { url: string; children: ReactNode }) {
  return /^https?:\/\//i.test(url) ?
    <a href={url} target="_blank" rel="noreferrer noopener" className="mdl-source">{children} <ArrowUpRight size={13} aria-hidden="true" /></a>
    : <>{children}</>;
}
function Copy({ en, text }: { en: boolean; text: string }) {
  const value = en ? englishFact(text) : text;
  return en && han(value) ? <><span className="mdl-lang">ZH</span> <span lang="zh-CN">{value}</span></> : <>{value}</>;
}

type Props = { data: ReaderData; en: boolean; id: string; query: string };
export function Models({ data, en, id, query }: Props) {
  const model = data.models.find(m => m.id === id);
  if (id && !model) return <section className="mdl"><h1>{en ? "Model not in this edition" : "本期未收录该模型"}</h1><a href="#models">{en ? "All models" : "所有模型"}</a></section>;
  if (model) return <Profile key={id} data={data} model={model} en={en} />;
  return <Directory data={data} en={en} query={query} />;
}

function Directory({ data, en, query }: Omit<Props, "id">) {
  const [kind, setKind] = useState("");
  const [vendor, setVendor] = useState("");
  const [term, setTerm] = useState("");
  const [pricedOnly, setPricedOnly] = useState(false);
  const [limit, setLimit] = useState(30);
  const covered = new Set(data.pricing.offers.filter(o => o.mapping === "exact").map(o => o.modelId));
  const available = [...new Set(data.models.map(m => m.modality))];
  const vendors = [...new Set(data.models.map(m => m.company))].sort((a, b) => company(a, en).localeCompare(company(b, en), en ? "en" : "zh-CN"));
  const terms = [query, term].join(" ").trim().split(/\s+/).filter(Boolean).map(normalize);
  const visible = data.models.filter(m => {
    if (kind && kind !== m.modality || vendor && vendor !== m.company || pricedOnly && !covered.has(m.id)) return false;
    const haystack = [m.name, m.id, m.company, englishCompany(m.company), m.series, ...m.aliases, modality(m.modality, true), modality(m.modality, false), m.summary, english(m)?.[0] || ""].map(normalize);
    return terms.every(t => haystack.some(s => s.includes(t)));
  }).sort((a, b) => b.releasedAt.localeCompare(a.releasedAt) || a.name.localeCompare(b.name));
  const reset = () => { setTerm(""); setKind(""); setVendor(""); setPricedOnly(false); setLimit(30); };
  return <section className="mdl">
    <div className="mdl-head"><h1>{en ? "Model library" : "模型库"}</h1>
      <span role="status">{visible.length} / {data.models.length}</span></div>
    <div className="mdl-filter">
      <label className="mdl-search"><Search size={17} aria-hidden="true" />
        <input type="search" aria-label={en ? "Search models" : "搜索模型"} value={term} onChange={e => {setTerm(e.target.value); setLimit(30);}} placeholder={en ? "Name, company or task" : "模型名、公司或用途"} />
      </label>
      <select aria-label={en ? "Modality" : "类型"} value={kind} onChange={e => {setKind(e.target.value); setLimit(30);}}>
        <option value="">{en ? "All modalities" : "全部类型"}</option>
        {available.map(k => <option key={k} value={k}>{modality(k, en)}</option>)}
      </select>
      <select aria-label={en ? "Provider" : "机构"} value={vendor} onChange={e => {setVendor(e.target.value); setLimit(30);}}>
        <option value="">{en ? "All organizations" : "全部机构"}</option>
        {vendors.map(name => <option key={name} value={name}>{company(name, en)}</option>)}
      </select>
      {covered.size > 0 && <label className="mdl-priced"><input type="checkbox" checked={pricedOnly} onChange={e => {setPricedOnly(e.target.checked); setLimit(30);}}/>{en ? "With prices" : "有明确报价"}</label>}
    </div>
    {(kind || vendor || term || pricedOnly) && <button type="button" className="mdl-link" onClick={reset}>{en ? "Reset filters" : "清除筛选"}</button>}
    {query && <p className="mdl-note">{en ? "Global search" : "全站搜索"} · {query}</p>}
    <div className="mdl-grid">
      {visible.slice(0, limit).map(m => <a key={m.id} className="mdl-card" href={modelHref(m.id)}>
        <div className="mdl-accent">{company(m.company, en)} <span>·</span> {modality(m.modality, en)}</div>
        <h2>{m.name}</h2>
        <p><Copy en={en} text={en ? english(m)?.[0] || m.summary : m.summary} /></p>
        <div className="mdl-meta"><time>{m.releasedAt}</time>{covered.has(m.id) && <span>{en ? "Pricing" : "含报价"}</span>}<ArrowRight size={17} aria-hidden="true" /></div>
      </a>)}
    </div>
    {!visible.length && <p className="mdl-note">{en ? "No models match these filters." : "没有找到符合条件的模型。"}</p>}
    {visible.length > limit && <button type="button" className="mdl-more" onClick={() => setLimit(limit + 30)}>{en ? "Show more models" : "查看更多模型"}</button>}
  </section>;
}

function releaseTitle(title:string) {
  if (/^[a-zA-Z0-9. -]+ 发布$/.test(title)) return title.replace(/ 发布$/, " released");
  if (/^[a-zA-Z0-9. -]+ 正式版$/.test(title)) return title.replace(/ 正式版$/, " reaches general availability");
  return englishFact(title);
}

function Profile({ data, en, model }: {data: ReaderData; en: boolean; model: Model}) {
  const details = en ? english(model) : undefined;
  const { id } = model;
  const news = data.items.filter(item => item.kind === "news" && item.modelIds.includes(id)).sort((a,b) => b.publishedAt.localeCompare(a.publishedAt));
  const releases = useMemo(() => {
    const linked = new Set(news.map(n=>n.id));
    return data.releases.filter(r => r.itemId && linked.has(r.itemId)).sort((a,b) => b.date.localeCompare(a.date));
  }, [data, id]);
  const related = data.models.filter(m => m.id !== id && m.modality === model.modality)
    .sort((a, b) => Number(b.company === model.company) - Number(a.company === model.company) || b.releasedAt.localeCompare(a.releasedAt)).slice(0, 5);
  const specs = [
    [en ? "Access" : "使用方式", details?.[1] || model.access],
    [en ? "License & weights" : "权重与许可", details?.[2] || model.license],
    [en ? "Context" : "上下文", model.context],
    [en ? "Parameters" : "参数规模", model.params],
  ].filter(([,value]) => value);
  const byItem = new Map(news.map(n => [n.id, n]));
  return <div className="mdl">
    <a href="#models" className="mdl-back"><ArrowLeft size={16} aria-hidden="true" /> {en ? "Model library" : "模型库"}</a>
    <header className="mdl-intro">
      <div className="mdl-accent">{company(model.company, en)} <span>·</span> {modality(model.modality, en)} {model.releasedAt && <> · <time>{model.releasedAt}</time></>}</div>
      <h1>{model.name}</h1>
      <p><Copy en={en} text={details?.[0] || model.summary} /></p>
      {model.sourceUrl && <Source url={model.sourceUrl}>{en ? "Model source" : model.sourceName || "模型来源"}</Source>}
    </header>
    <div className="mdl-layout">
      <div>
        <section className="mdl-section">
          <h2>{en ? "Using this model" : "使用条件"}</h2>
          {specs.length ? <dl className="mdl-specs">{specs.map(([k, v]) => <div key={k}><dt>{k}</dt><dd><Copy en={en} text={v} /></dd></div>)}</dl> :
            <p className="mdl-note">{en ? "No access terms recorded." : "暂无使用条件记录。"}</p>}
          {en && details && <details><summary>Original Chinese description</summary><p lang="zh-CN">{[model.summary, model.access, model.license, model.context, model.params].filter(Boolean).join(" ")}</p></details>}
        </section>
        <Prices pricing={data.pricing} model={model} en={en} date={data.asOf} />
      </div>
      <aside>
        {!!news.length && <section className="mdl-section">
          <h2>{en ? "Related stories" : "相关资讯"}</h2>
          <ul className="mdl-list">{news.map(n => <li key={n.id}>
            <time>{n.publishedAt.slice(0,10)}</time>
            <a href={"#item/" + encodeURIComponent(n.id)}><Copy en={en} text={en ? n.en?.title || n.title : n.title} /></a>
          </li>)}</ul>
        </section>}
        {!!releases.length && <section className="mdl-section">
          <h2>{en ? "Release history" : "发布记录"}</h2>
          <ul className="mdl-list">{releases.map(r => <li key={r.id}>
            <time>{r.date}</time><Source url={r.sourceUrl}><Copy en={en} text={en ? byItem.get(r.itemId || "")?.en?.title || releaseTitle(r.title) : r.title}/></Source>
          </li>)}</ul>
        </section>}
        {!!related.length && <section className="mdl-section">
          <h2>{en ? "Similar models" : "同类模型"}</h2>
          <ul className="mdl-list">{related.map(m => <li key={m.id}><a href={modelHref(m.id)}>{m.name} <ArrowRight size={14} aria-hidden="true" /></a><small>{company(m.company, en)}</small></li>)}</ul>
        </section>}
      </aside>
    </div>
  </div>;
}

function rateLabel(s:string, en:boolean) {
  if (!en) return s;
  const label = englishFact(s);
  return han(label) ? "ZH · " + s : label;
}

const pricePages: Record<string,string> = {
  Google:"https://aistudio.google.com/docs/pricing",
  OpenAI:"https://openai.com/business/pricing/",
  DeepSeek:"https://api-docs.deepseek.com/quick_start/pricing/",
};

const defaultUnit: Record<string,string> = {llm:"token",vlm:"token",omni:"token",embedding:"token",audio:"minute",video:"video-second"};
export function PersonalEstimate({model,en,compact=false}:{model:Model;en:boolean;compact?:boolean}) {
  const [mode,switchMode]=useState(defaultUnit[model.modality] || "image");
  const [rate,setRate]=useState("");
  const [quantity,setQuantity]=useState(mode==="token"?"1000000":compact?"100":"1");
  const page=pricePages[model.company];
  const value=rate.trim()&&quantity.trim()&&Number(rate)>=0&&Number.isFinite(Number(rate))
    ? estimate({label:"",item:+rate,input:+rate},mode,+quantity) : null;
  const unitLabels = {token:["百万 token","1M tokens"],image:["张","image"],"video-second":["秒","second"],minute:["分钟","minute"],video:["次","request"]};
  const unit=unitLabels[mode as keyof typeof unitLabels][en?1:0];
  return <div className={"mdl-calc manual-estimate"+(compact?" compact":"")}>
    <div className="mdl-quantity">
      {!compact&&<label className="mdl-field">{en?"Price per":"计费单位"}
        <select value={mode} onChange={e=>{switchMode(e.target.value);setRate("");setQuantity(e.target.value==="token"?"1000000":"1");}}>
          {Object.entries(unitLabels).map(([k,l])=><option key={k} value={k}>{l[en?1:0]}</option>)}
        </select>
      </label>}
      <label className="mdl-field">{en?"Your rate":"自填单价"} · USD / {unit}
        <input type="number" min="0" step="any" autoComplete="off" inputMode="decimal" placeholder={en?"Enter rate":"输入单价"} value={rate} onChange={e=>setRate(e.target.value)}/>
      </label>
      {!compact&&<label className="mdl-field">{mode==="token"?(en?"Tokens":"token 数"):(en?"Quantity":"用量")}
        <input type="number" min="0" step="any" autoComplete="off" value={quantity} onChange={e=>setQuantity(e.target.value)}/>
      </label>}
    </div>
    <div className="mdl-total"><span>{compact?(en?"100 images":"100 张估算"):(en?"Subtotal":"单项小计")}</span>
      <output aria-live="polite">{value===null?"—":money(value,"USD")}</output></div>
    {page&&<div className="mdl-citations"><Source url={page}>{model.company} · {en?"Official pricing":"官方定价"}</Source></div>}
    {!compact&&<small>{en?"Uses the rate you enter for one billing unit. Other charges are excluded.":"只计算所填单价对应的费用，其他计费项另计。"}</small>}
  </div>;
}

function Prices({model, pricing, en, date}: {model:Model; pricing:Pricing; en:boolean; date:string}) {
  const { provider, listed, active } = modelQuotes(pricing, model.id, date);
  const [selected, setSelected] = useState("");
  const offer = active.find(o => o.id === selected) || active[0];
  if (!listed.length && !model.price) return <section className="mdl-section">
    <h2>{en?"Cost calculator":"费用估算"}</h2>
    <PersonalEstimate model={model} en={en}/>
  </section>;
  return <section className="mdl-section">
    <h2>{en ? "Pricing" : "价格与用量"}</h2>
    {!offer ? <p className="mdl-note">{listed.length ? (en ? "No current verified quote." : "报价已到期或缺少核对日期。") :
        model.price ? <Copy text={model.price} en={en} /> : en ? "No exact-version quote on file." : "暂无此版本的明确报价。"}</p> :
      <>
        <label className="mdl-field">{en ? "Provider & endpoint" : "供应商与调用端点"}
          <select value={offer.id} onChange={e => setSelected(e.target.value)}>
            {active.map(o => <option key={o.id} value={o.id}>{company(provider(o)?.name || o.providerId, en)} · {rateLabel(o.endpoint, en)}</option>)}
          </select>
        </label>
        <Calculator key={offer.id} offer={offer} en={en} />
        <div className="mdl-citations">{offer.sources.map(id => {
          const s = pricing.sources.find(src => src.id === id);
          return s && <Source key={s.id} url={s.url}>{en ? (han(s.name) ? "Price source" : s.name) : s.name} · {s.checkedAt}</Source>;
        })}</div>
        {offer.note && <details><summary>{en ? "Billing details" : "计费条件"}</summary><p><Copy text={offer.note} en={en} /></p></details>}
      </>}
  </section>;
}

const units: Record<string, [string, string, number]> = {
  token: ["输入 token", "Input tokens", 1000000], input: ["输入 token", "Input tokens", 1000000],
  image: ["输出图片数", "Output images", 100], minute: ["录音分钟数", "Audio minutes", 60],
  "session-minute": ["会话分钟数", "Session minutes", 60], video: ["视频数", "Videos", 10],
  "video-second": ["输出视频秒数", "Output seconds", 60], "video-duration": ["输出视频秒数", "Output seconds", 60],
  "video-io": ["输出视频秒数", "Output seconds", 60], characters: ["字符数", "Characters", 10000],
  song: ["生成或编辑次数", "Requests", 10],
};
function Calculator({offer, en}:{offer:Offer; en:boolean}) {
  const unit = offer.unit;
  const [rateIndex, setRate] = useState(0);
  const rate = offer.rates[rateIndex];
  const [count, setCount] = useState(String(units[unit]?.[2] ?? 1));
  const [other, setOther] = useState(unit === "token" && rate.output !== undefined ? "200000" : "0");
  const two = unit === "token" || unit === "video-io";
  const total = count && (!two || other) ? estimate(rate, unit, Number(count), Number(other)) : null;
  const output = unit === "token" ? (en ? "Output tokens" : "输出 token") : (en ? "Input seconds" : "输入视频秒数");
  return <div className="mdl-calc">
    <div className="mdl-quantity">
      <label className="mdl-field">{en ? "Tier" : "规格"}
        <select value={rateIndex} onChange={e => setRate(Number(e.target.value))}>
          {offer.rates.map((r, i) => <option key={i} value={i}>{rateLabel(r.label, en)}</option>)}
        </select>
      </label>
      <label className="mdl-field">{units[unit]?.[en ? 1 : 0] || unit}
        <input type="number" min="0" step="any" value={count} onChange={e => setCount(e.target.value)} />
      </label>
      {two && <label className="mdl-field">{output}
        <input type="number" min="0" step="any" value={other} onChange={e => setOther(e.target.value)} />
      </label>}
    </div>
    <div className="mdl-total"><span>{en ? "Estimated subtotal" : "预估小计"}</span>
      <output>{total === null ? (en ? "Check quantity or rate" : "请检查用量或费率") : money(total, offer.currency)}</output>
    </div>
    <p className="mdl-note">{unit === "image" ? (en ? "Image output only. Other inputs, reasoning and layers may cost extra." : "仅计算图片输出。输入、思考及额外图层可能另计。") :
      en ? "Selected tier and displayed units only. Check provider terms for thresholds and other charges." : "按所选档位及上列用量估算，档位门槛与附加费用见计费条件。"}</p>
  </div>;
}
