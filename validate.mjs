// Public snapshot contract. Validate only published fields, with no network or database access.
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { checkEdition, publicUrl } from "./rights.mjs";

const text = v => typeof v === "string" && v.length <= 2048 && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v);
const label = v => text(v) && v.trim().length > 0;
const identifier = v => label(v) && /^[a-z0-9][a-z0-9_.-]{0,127}$/i.test(v) &&
  !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(v);
const digest = v => typeof v === "string" && /^[a-f0-9]{20}$/.test(v);
const bool = v => typeof v === "boolean";
const price = v => Number.isFinite(v) && v >= 0;
const optional = valid => v => v === undefined || valid(v);
const emptyOr = valid => v => v === "" || valid(v);
const oneOf = (...values) => v => values.includes(v);
const list = (valid, min = 0) => v => Array.isArray(v) && v.length >= min && v.every(valid);
const distinct = (valid, min = 0) => v => list(valid, min)(v) && new Set(v).size === v.length;
const record = v => v !== null && typeof v === "object" && !Array.isArray(v);
const shape = fields => v => record(v) &&
  Object.keys(v).every(k => Object.hasOwn(fields, k)) &&
  Object.entries(fields).every(([k, valid]) => valid(Object.hasOwn(v, k) ? v[k] : undefined));

function day(v) {
  return typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) &&
    Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
}
const instant = v => day(v) || (typeof v === "string" && day(v.slice(0, 10)) &&
  /^.{10}T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)$/.test(v) && Number.isFinite(Date.parse(v)));
const releaseDate = v => day(v) || (typeof v === "string" && /^\d{4}-(?:0[1-9]|1[012])$/.test(v));

export { publicUrl };
const fact = v => label(v) && v.length<=512 && !/https?:|www\.|@|[<>\n]/i.test(v);
const edition = shape({
  title: label, summary: label, eligibility: optional(emptyOr(fact)), benefit: optional(emptyOr(fact)),
  details: optional(v => distinct(fact, 1)(v) && v.length <= 2),
  team: optional(fact), location: optional(fact), region: optional(fact), cycle: optional(fact),
});
const change = shape({
  day, oldDate: optional(day), fields: distinct(oneOf("title", "summary", "sourceUrl", "publishedAt", "body"), 1),
});
const base = {
  id: digest, revision: digest, added: day, title: label, summary: label, organization: label,
  category: label, sourceUrl: publicUrl, en: edition, modelIds: distinct(identifier),
};
const news = shape({ ...base, details:optional(v=>distinct(x=>fact(x)&&x.length<=128,1)(v)&&v.length<=2), kind: oneOf("news"), publishedAt: instant, change: optional(change) });
const event = shape({
  ...base, kind: oneOf("opportunity", "competition"), publishedAt: emptyOr(instant),
  deadline: emptyOr(instant), submission: emptyOr(instant), verified: day, closed: bool, ended: bool,
  rolling: bool, year: optional(v => Number.isInteger(v) && v >= 1900 && v <= 9999),
  eligibility: emptyOr(fact), benefit: emptyOr(fact), format:optional(oneOf("online","offline","hybrid","unknown")),
  team:optional(fact),location:optional(fact),finalDate:optional(instant),
  program:optional(oneOf("access","credits","program","grant","fellowship")),
  audience:optional(distinct(oneOf("student","phd","faculty","maintainer","startup"))),
  region:optional(fact),cycle:optional(fact),
});
const model = shape({
  id: identifier, name: label, company: label, modality: identifier, series: text, releasedAt: emptyOr(releaseDate),
  aliases: distinct(label), params: text, price: text, summary: text, access: text, license: text, context: text,
  sourceUrl: publicUrl, sourceName: label,
});
const release = shape({
  id: identifier, title: label, line: label, itemId: optional(emptyOr(digest)), date: day, sourceUrl: publicUrl,
  kind: oneOf("model", "product", "api"), modality: emptyOr(identifier),
});
const rate = shape({
  label, input: optional(price), output: optional(price), item: optional(price), storage: optional(price),
  cacheRead: optional(price), cacheWrite: optional(price), inputSecond: optional(price),
});
const offer = shape({
  id: identifier, modelId: identifier, providerId: identifier, endpoint: label, sources: distinct(identifier, 1),
  note: text, currency: oneOf("USD", "CNY"), unit: oneOf("token", "image", "input", "minute", "session-minute",
    "video-second", "video", "video-duration", "characters", "song", "video-io"),
  mapping: oneOf("exact", "listing", "alias", "family"), validThrough: optional(day),
  purchaseFee: optional(shape({ percent: price, fixed: price })),
  rates: list(v => rate(v) && Object.keys(v).length > 1, 1),
});
const source = shape({ id: identifier, name: label, url: publicUrl, checkedAt: optional(day) });
const provider = shape({ id: identifier, name: label, kind: oneOf("official", "cloud", "aggregator", "inference") });
const array = Array.isArray;
const envelope = shape({
  version: oneOf(1), asOf: day, items: array, models: array, releases: array,
  pricing: shape({ checkedAt: day, sources: array, providers: array, offers: array }),
});

export function validateCatalog(data) {
  const issues = {};
  const problem = name => { issues[name] = (issues[name] ?? 0) + 1; };
  if (!envelope(data)) return { ok: false, issues: { envelope: 1 } };
  const { items, models, releases, pricing, asOf } = data;
  const { sources, providers, offers } = pricing;
  const sections = { items, models, releases, sources, providers, offers };
  const rules = { items: v => v?.kind === "news" ? news(v) : event(v), models: model, releases: release,
    sources: source, providers: provider, offers: offer };
  const counts = {};
  for (const [section, rows] of Object.entries(sections)) {
    counts[section] = rows.length;
    for (const row of rows) if (!rules[section](row)) problem(section + "-schema");
  }
  if (Object.keys(issues).length) return { ok: false, counts, issues };
  if (!items.length || !models.length) problem("missing-core-content");
  for (const [section, rows] of Object.entries(sections)) {
    const keys = rows.map(row => row.id);
    if (new Set(keys).size !== keys.length) problem(section + "-duplicate");
  }
  const newsIds = new Set(items.filter(i => i.kind === "news").map(i => i.id));
  const modelIds = new Set(models.map(m => m.id));
  const providerIds = new Set(providers.map(p => p.id));
  const sourceIds = new Set(sources.map(s => s.id));
  for (const i of items) {
    if (/\p{Script=Han}/u.test(JSON.stringify(i.en)) ||
        i.details?.length !== i.en.details?.length ||
        ["eligibility","benefit","team","location","region","cycle"].some(k =>
          !!i[k] !== !!i.en[k] || (!(k in i) && k in i.en))) problem("translation");
    if ((i.kind==="competition" && ["program","audience","cycle","region"].some(k=>k in i)) ||
        (i.kind==="opportunity" && ["team","location","format","finalDate"].some(k=>k in i))) problem("event-fields");
    if (i.organization==="arXiv" || i.category==="研究论文" ||
        /^https:\/\/(?:[^/]+\.)?arxiv\.org\//i.test(i.sourceUrl)) problem("excluded-publication");
    if (i.modelIds.some(id => !modelIds.has(id))) problem("item-model");
    if (i.added > asOf || i.change?.day > asOf || i.change?.day < i.added || i.verified > asOf) problem("item-chronology");
    if (i.change?.oldDate && !i.change.fields.includes("publishedAt")) problem("change-date");
    if (i.rolling && (i.deadline || i.kind !== "opportunity")) problem("event-deadline");
  }
  for (const r of releases) if (r.itemId && !newsIds.has(r.itemId)) problem("release-item");
  for (const o of offers) {
    if (!modelIds.has(o.modelId)) problem("offer-model");
    if (!providerIds.has(o.providerId)) problem("offer-provider");
    if (o.sources.some(id => !sourceIds.has(id))) problem("offer-source");
  }
  if (pricing.checkedAt > asOf || sources.some(s => s.checkedAt > asOf)) {
    problem("snapshot-chronology");
  }
  return { ok: !Object.keys(issues).length, counts, issues };
}

function readSnapshot(path) {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.size > 16 * 1024 * 1024 || stat.nlink !== 1) throw new Error();
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const checked = fstatSync(fd);
    if (checked.dev !== stat.dev || checked.ino !== stat.ino || !checked.isFile()) throw new Error();
    return readFileSync(fd);
  } finally { closeSync(fd); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const bytes = readSnapshot("catalog.json");
    const data=JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    const report = validateCatalog(data);
    if(report.ok) for(const issue of checkEdition(data)){
      report.ok=false;
      report.issues[issue]=1;
    }
    if (process.argv.includes("--dist") && (!lstatSync("dist").isDirectory() ||
      !readSnapshot("dist/catalog.json").equals(bytes))) {
      report.ok = false;
      report.issues["build-mismatch"] = 1;
    }
    if (process.argv.includes("--dist")) {
      const js=readSnapshot("dist/app.js").toString();
      if (!["LICENSE","NOTICE.md"].every(p=>js.includes(readSnapshot(p).toString().replaceAll("*/","* /")))) {
        report.ok=false;
        report.issues["missing-notices"]=1;
      }
    }
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
  } catch {
    console.error("Validation incomplete. Check the snapshot file, encoding and JSON format.");
    process.exitCode = 2;
  }
}
