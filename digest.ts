import type { Story } from "./types";

export const topics = [
  ["模型", "Models", /模型|推理系统/], ["开发", "Development", /开发|编程|工程实践|代码|工具|框架|API|智能体/],
  ["创作", "Media", /生图|视频|音乐|语音|图像|音频|创作|多模态|视觉/],
  ["安全", "Safety", /安全|评估|治理|监管|隐私|规范|政策/],
  ["研究", "Research", /研究|科研|科学|数据|算法|评测|基准/],
  ["产品", "Products", /产品|应用|服务|合作|生态|价格|平台|软件|功能/],
  ["硬件", "Hardware", /机器人|基础设施|硬件|芯片|设备|算力|具身/],
  ["行业", "Industry", /.*/],
] as const;
export function topic(category:string) {
  return topics.findIndex(([, , match]) => match.test(category));
}
export const dayKey = (stamp: number) => new Date(stamp + 28800000).toISOString().slice(0,10);
export const calendar = (s: string) => s && Number.isFinite(Date.parse(s)) ? dayKey(Date.parse(s)) : "";
export const shift = (key: string, days: number) => dayKey(Date.parse(key) + 86400000 * days);
export const deadlineTime = (date = "") => date.length === 10 ? Date.parse(date + "T23:59:59.999+08:00") : Date.parse(date);
export function eventScope(s: Story, now: number) {
  if (s.ended || (s.finalDate && deadlineTime(s.finalDate)+(s.finalDate.includes("T")?86400000:0)<now)) return "archive";
  if (s.closed || deadlineTime(s.deadline)<now || deadlineTime(s.submission)<now) return "closed";
  return s.deadline ? "open" : "unscheduled";
}
export const isOpen = (s: Story, now: number) => s.kind!=="news" && eventScope(s,now)==="open";
export const dueSoon = (items: Story[], now: number) => items.filter(s=>isOpen(s,now)).sort((a,b)=>deadlineTime(a.deadline)-deadlineTime(b.deadline));

export type Cursor = { seen: Record<string,string>; batch: string[]; backfills?: string[]; pending: string[]; revisions: string[]; date: string; since: string };
export function visit(news: Story[], asOf: string, last?: Cursor): Cursor {
  // Publication order is independent of arrival order. Same-day backfills also count.
  const seen = Object.fromEntries(news.map(s=>[s.id, s.revision]));
  const firstDay = shift(asOf,-6);
  const backfills:string[] = [];
  const pending:string[] = [], revisions:string[] = [], batch:string[] = [];
  const prior = new Set(last?.pending), priorChanges = new Set(last?.revisions);
  const previousBackfills=new Set(last?.backfills);
  // Older clients did not distinguish a restored archive from new releases.
  const legacyBatch=new Set(last && !last.backfills ? last.batch : []);
  let changed = false;
  for (const s of news) {
    const known = last && Object.hasOwn(last.seen,s.id);
    const arrival = last ? !known : s.added >= firstDay;
    const updated = last ? known && last.seen[s.id] !== s.revision : s.change && s.change.day >= firstDay;
    if (arrival) batch.push(s.id);
    const published=calendar(s.publishedAt);
    if (published<firstDay && (s.added>=firstDay || previousBackfills.has(s.id) ||
        (arrival && (!last || published<last.date)) ||
        (legacyBatch.has(s.id) && published<shift(last!.date,-6)))) backfills.push(s.id);
    if (arrival || prior.has(s.id)) pending.push(s.id);
    if (updated || priorChanges.has(s.id) || (arrival && s.change && s.change.day >= (last?.date || firstDay))) revisions.push(s.id);
    if (arrival || updated) changed = true;
  }
  return {seen,backfills,batch:changed?batch:(last?.batch||[]).filter(id=>Object.hasOwn(seen,id)),pending,revisions,date:asOf,since:!last ? "" : changed ? last.date : last.since};
}
// Preserve unread receipts while keeping historical imports out of the new-release count.
export function readingLists(cursor: Cursor) {
  const backfills=new Set(cursor.backfills);
  const recent=(id:string)=>!backfills.has(id);
  const batch=new Set(cursor.batch.filter(recent));
  const pending=new Set(cursor.pending.filter(recent));
  return {pending,batch,backfills};
}

export const matches = (s: Story, search: string) => {
  const words = search.toLowerCase().trim().split(/\s+/);
  const text = [s.title,s.summary,s.organization,s.category,s.en?.title,s.en?.summary,s.eligibility,s.benefit,s.en?.eligibility,s.en?.benefit,s.location,s.team,s.region,s.cycle,s.en?.location,s.en?.team,s.en?.region,s.en?.cycle,...s.details||[],...s.en?.details||[],...s.modelIds].join(" ").toLowerCase();
  return words.every(w=>text.includes(w));
};
export function validCursor(value: unknown): value is Cursor {
  const cursor = value as Cursor;
  return Boolean(cursor && cursor.seen && typeof cursor.seen === "object" &&
    Array.isArray(cursor.batch) && (!cursor.backfills || Array.isArray(cursor.backfills)) &&
    Array.isArray(cursor.pending) && Array.isArray(cursor.revisions) &&
    typeof cursor.date === "string" && typeof cursor.since === "string");
}
