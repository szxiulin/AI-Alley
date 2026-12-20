import assert from "node:assert/strict";
import { test } from "node:test";
import { publicUrl, validateCatalog } from "./validate.mjs";

const day = "2026-12-01";
const sourceUrl = "https://example.org/models/edition";
const sourceName = "Example";
const title = "Model Alpha";
const summary = "Sample summary";
const id = "f".repeat(20);

function sample() {
  return {
    version: 1, asOf: day,
    items: [{ id, title, summary, sourceUrl, kind: "news", added: day, organization: sourceName, category: "AI",
      revision: id, modelIds: ["alpha"], publishedAt: day, en: { title, summary } }],
    models: [{ id: "alpha", name: "Alpha", aliases: [], series: "", company: sourceName, modality: "llm", summary,
      sourceUrl, sourceName, price: "", params: "", access: "", license: "", context: "", releasedAt: "2026-12" }],
    releases: [{ id: "release", title, date: day, sourceUrl, line: "Alpha", kind: "model", modality: "llm", itemId: id }],
    pricing: {
      checkedAt: day,
      providers: [{ id: "direct", name: sourceName, kind: "official" }],
      sources: [{ id: "price", name: "Price", url: sourceUrl, checkedAt: day }],
      offers: [{ id: "direct-price", modelId: "alpha", providerId: "direct", endpoint: "alpha", currency: "USD",
        mapping: "exact", unit: "token", note: "", sources: ["price"], rates: [{ label: "Standard", input: 0, output: 2 }] }],
    },
  };
}

test("accepts a complete snapshot, partial release month and a date-only deadline", () => {
  const data = sample();
  const event = { ...data.items[0], id: "a".repeat(20), kind: "competition", deadline: day, submission: "",
    verified: day, closed: false, ended: false, rolling: false, year: 2026, en: { title, summary, eligibility: "Open" }, eligibility: "Open", benefit: "" };
  data.items.push(event);
  assert.equal(validateCatalog(data).ok, true);
  event.deadline = "2026-02-30";
  assert.equal(validateCatalog(data).ok, false);
});

test("requires canonical HTTPS references without query strings or fragments", () => {
  assert.equal(publicUrl(sourceUrl), true);
  assert.equal(publicUrl(sourceUrl + "?id=12&lang=en#models"), false);
  for (const url of [
    "http://example.org/", sourceUrl + "#part", sourceUrl + "?id=1", "", "javascript:void(0)", "//example.org", "https://127.0.0.1/", "https://[::1]/", "http://x.localhost/",
    "https://localhost", "https://example.org:8443", "https://user" + "@example.org/",
    "https://192-168-1-1.nip.io", "https://account.local", sourceUrl + "?unknown=yes",
    sourceUrl + "?id=ok&ID=another", sourceUrl + "?lang=en%26extra%3Dyes", sourceUrl + "#%3Fquery",
    sourceUrl + "/%00part", "https://example.org/a%5Cb",
  ]) assert.equal(publicUrl(url), false);
});

test("rejects unapproved fields, unsafe values, empty rates and internal identifiers without echoing them", () => {
  for (const alter of [
    d => d.items[0].body = "PRIVATE_MARKER", d => d.items[0].en.privateField = "PRIVATE_MARKER",
    d => d.models[0].results = [{ rawText: "PRIVATE_MARKER" }], d => d.items[0].added = "2026-13-01",
    d => d.releases[0].id = ["deadbeef", "1234", "abcd", "1111", "f".repeat(12)].join("-"),
    d => d.items[0].revision = "PRIVATE_MARKER", d => d.pricing.offers[0].rates = [{ label: "Unknown" }],
    d => d.pricing.offers[0].rates[0].output = -1, d => d.items[0].rank = 1,
    d => d.items[0].publishedAt = "2026-01-02T03:04", d => d.items[0].title = null,
    d => d.extra = { private: true }, d => d.items[0] = null,
  ]) {
    const data = sample();
    alter(data);
    const result = validateCatalog(data);
    assert.equal(result.ok, false);
    assert.ok(!JSON.stringify(result).includes("PRIVATE_MARKER"));
  }
});

test("detects duplicate records, broken links and impossible chronology across sections", () => {
  for (const alter of [
    d => d.items.push(d.items[0]), d => d.items[0].modelIds.push("other"), d => d.items[0].modelIds.push("alpha"),
    d => d.releases[0].itemId = "a".repeat(20), d => d.pricing.sources = [], d => d.pricing.providers = [],
    d => d.pricing.offers[0].modelId = "other", d => d.boards = [], d => d.scores = [],
    d => d.items[0].change = { day: "2025-10-11", fields: ["title"] }, d => d.asOf = "2026-01-01",
  ]) {
    const data = sample();
    alter(data);
    assert.equal(validateCatalog(data).ok, false);
  }
});

import {readFileSync} from "node:fs";
import {checkEdition, rightsCheck} from "./rights.mjs";
test("the release register rejects old score tables, unreviewed text, links and model translations",()=>{
  const data=JSON.parse(readFileSync("catalog.json"));
  assert.deepEqual(checkEdition(data),[]);
  for(const change of [
    d=>d.scores=[{rank:1}], d=>d.boards=[], d=>d.models[0].results=[{value:4}],
    d=>d.models[0].price="unreviewed", d=>d.pricing.offers.push(sample().pricing.offers[0]),
    d=>d.items[0].en.summary="another version", d=>d.items[0].sourceUrl="https://example.org/data",
    d=>d.items.push(sample().items[0]), d=>d.releases[0].title="old publication"
  ]) {
    const copy=structuredClone(data);
    change(copy);
    assert.ok(checkEdition(copy).length);
  }
  const manifest=JSON.parse(readFileSync("rights.json"));
  assert.ok(rightsCheck(data,manifest,"old translated material").length);
});

test("retired fields, score pages and unreviewed variants fail independently of digests",()=>{
  const data=JSON.parse(readFileSync("catalog.json"));
  const manifest=JSON.parse(readFileSync("rights.json"));
  const text=readFileSync("model-copy.ts");
  const article=data.items.find(s=>s.sourceUrl.includes("vals.ai/research/"));
  assert.ok(article);
  const route=data.items.find(s=>s.sourceUrl.includes("?")).sourceUrl;
  const page=data.items.find(s=>s.sourceUrl.includes("dny.ai/program?")).sourceUrl;
  assert.equal(publicUrl(page),true);
  assert.equal(publicUrl(page+"&ref=x"),false);
  assert.equal(publicUrl(page.slice(0,-1)+"4"),false);
  assert.equal(publicUrl(route),true);
  assert.equal(publicUrl(route+"&ref=copy"),false);
  assert.equal(publicUrl(route+"#private"),false);
  for (const patch of [{field:"vision"},{focus:"text"},{focusEn:"text"},{category:"研究论文"},
     {sourceUrl:"https://arxiv.org/abs/2610.12345v1"}]) {
    const copy=structuredClone(data);
    Object.assign(copy.items[0],patch);
    assert.equal(validateCatalog(copy).ok,false);
    assert.ok(rightsCheck(copy,manifest,text).some(k=>k==="excluded-publication" || k==="unreviewed-source"));
  }
  for (const url of ["https://www.vals.ai/benchmarks/",article.sourceUrl+"-copy",
      "https://x.com/thsottiaux/status/1234567890123456789","https://huggingface.co/papers/trending",
      "https://github.com/leaderboard","https://www.modelscope.cn/events/440/"]) {
    const copy=structuredClone(data);
    copy.items[0].sourceUrl=url;
    assert.ok(rightsCheck(copy,manifest,text).includes("unreviewed-source"));
  }
  const relabeled=structuredClone(data);
  relabeled.items[0].en.summary="Top models ranked #1 and #2";
  assert.ok(rightsCheck(relabeled,manifest,text).includes("third-party-data"));
  const bad=structuredClone(manifest);
  const entry=bad.models[data.models[0].id];
  entry.source="https://example.org/";
  assert.ok(rightsCheck(data,bad,text).includes("source-register"));
  const swapped=structuredClone(data);
  swapped.releases[0].itemId=data.items.find(s=>s.kind==="competition").id;
  assert.ok(rightsCheck(swapped,manifest,text).includes("unreviewed-release"));
});

test("editorial fields reject embedded links, private exports and unbounded notes",()=>{
  for (const details of [["https://example.org/file"],[["example","example.org"].join("@")],["<script>"],["a","b","c"],["x".repeat(129)]]) {
    const d=sample();d.items[0].details=details;
    assert.equal(validateCatalog(d).ok,false);
  }
  for(const field of ["body","attachments","audience","internalNotes","scores","rank"]) {
    const d=sample();d.items[0][field]="internal";
    assert.equal(validateCatalog(d).ok,false);
  }
});

test("English facts must match the source fields and pass the same disclosure rules", () => {
  const data=sample(), item=data.items[0];
  item.details=["背景","来源"];
  item.en.details=["Context","Source"];
  assert.ok(validateCatalog(data).ok);
  for(const value of [undefined,["Context"],["中文","Source"],["Context","https://example.org"],["Context","<tag>"]]){
    item.en.details=value;
    assert.equal(validateCatalog(data).ok,false);
  }
  item.en.details=["Context","Source"];
  item.en.team="Three";
  assert.equal(validateCatalog(data).ok,false);
});
