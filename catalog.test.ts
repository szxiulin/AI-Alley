import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { linkModels } from "./models";
import { modelCopy } from "./model-copy";
import { visit } from "./digest";
import type { ReaderData } from "./types";

const data:ReaderData=JSON.parse(readFileSync("catalog.json","utf8"));
const news=data.items.filter(s=>s.kind==="news");
test("public edition has first-visit news, events, translations and matching profiles",()=>{
  assert.ok(visit(news,data.asOf).pending.length);
  assert.ok(data.items.some(s=>s.kind==="competition") && data.items.some(s=>s.kind==="opportunity"));
  for(const s of data.items) assert.ok(s.en?.title.trim() && s.en.summary.trim());
  assert.deepEqual(Object.keys(modelCopy).sort(),data.models.map(m=>m.id).sort());
  for(const m of data.models) assert.ok(modelCopy[m.id].every(s=>s.trim()));
  const links=linkModels(data.models,news,data.releases);
  for(const s of news) for (const id of links[s.id]) assert.ok(s.modelIds.includes(id), s.title);
  const preview=news.find(s=>s.modelIds.includes("qwen4-max-preview"));
  assert.ok(preview && !preview.modelIds.includes("qwen4-max"));
  assert.ok(news.some(s=>s.modelIds.includes("gemini-4-live") && s.modelIds.includes("gemini-4-live-translate")));
});
test("no supplier rates, rankings, performance tables or raw articles travel with the release",()=>{
  assert.ok(!("boards" in data) && !("scores" in data));
  for(const section of [data.pricing.sources,data.pricing.providers,data.pricing.offers]) assert.equal(section.length,0);
  for(const m of data.models) assert.ok(!("results" in m) && !m.price);
  for(const s of data.items) assert.ok(!s.body);
});

import { englishCompany } from "./models";
test("retired publication data stays out of the catalog and reading queue",()=>{
  for(const item of data.items) {
    assert.ok(!("field" in item || "focus" in item || "focusEn" in item));
    assert.doesNotMatch(item.sourceUrl,/arxiv\.org\/|\/papers\//i);
    assert.notEqual(item.category,"研究论文");
  }
});
test("English views cover organization labels, event facts and model notes",()=>{
  for (const s of data.items) assert.doesNotMatch([englishCompany(s.organization),s.en?.title,s.en?.summary].join(" "),/\p{Script=Han}/u);
  for (const m of data.models) assert.doesNotMatch([englishCompany(m.company),...modelCopy[m.id]].join(" "),/\p{Script=Han}/u);
});
test("published entries have no duplicate headlines or links to third-party standings",()=>{
  assert.equal(new Set(data.items.map(s=>s.title)).size,data.items.length);
  for(const s of data.items) {
    assert.doesNotMatch(s.sourceUrl,/leaderboard|artificialanalysis\.ai|\/rankings|vals\.ai\/(?:index|benchmarks|scores)|huggingface\.co\/papers\//i);
    assert.doesNotMatch([s.category,s.summary,s.en?.summary,s.title,s.en?.title].join(" "),/排行榜|榜单|榜首|排名第|leaderboards?|ranked #/i);
  }
});

import { audienceMatch, calendarFile, deadlineDay, directoryGroup } from "./Directory";
import { eventScope, matches } from "./digest";
import { cutoff } from "./StoryList";
test("event views keep entry, submission and final dates distinct",()=>{
  const now=Date.parse("2026-12-20T10:00:00+08:00");
  const s={...data.items.find(x=>x.kind==="competition")!,deadline:"",submission:"2026-12-01",closed:false,ended:false,finalDate:""};
  assert.equal(directoryGroup(s,now),"unknown");
  assert.equal(directoryGroup({...s,finalDate:"2026-12-19"},now),"archive");
  assert.equal(eventScope({...s,deadline:"2027-01-01"},now),"closed");
  const c={...s,deadline:"2027-01-01T00:00:00+08:00",submission:""};
  assert.equal(deadlineDay(c),"2026-12-31");
  assert.match(cutoff(c.deadline,false),/12月31日 · 24:00/);
  assert.equal(directoryGroup(c,now),"list");
});
test("calendar exports exclude unconfirmed dates, closed calls, profiles and private state",()=>{
  const now=Date.parse("2026-12-20");
  const s={...data.items.find(x=>x.kind==="opportunity")!,deadline:"2027-01-01",closed:false,ended:false,submission:"",title:"项目，A;B\nEND:VEVENT"};
  const file=calendarFile([s,{...s,closed:true},{...s,deadline:"",submission:"2027-01-03"}],now,false);
  assert.equal(file.match(/BEGIN:VEVENT/g)?.length,1);
  assert.equal(file.match(/\r\nEND:VEVENT/g)?.length,1);
  assert.match(file,/DTSTART;VALUE=DATE:20270101/);
  assert.ok(file.split("\r\n").every(l=>Buffer.byteLength(l)<=75));
  assert.ok(!file.includes("audience")&&!file.includes("reader_state"));
});
test("unknown audiences stay visible and program facts are searchable",()=>{
  const s=data.items.find(x=>x.kind==="opportunity")!;
  assert.ok(audienceMatch({...s,audience:[]},["phd"]));
  assert.ok(!audienceMatch({...s,audience:["startup"]},["phd"]));
  assert.ok(audienceMatch({...s,audience:["startup","student"]},["student","phd"]));
  assert.ok(matches({...s,benefit:"研究经费示例"},"研究经费示例"));
});
test("separate sections retain supplementary facts without copying original bodies",()=>{
  for(const kind of ["competition","opportunity"]){
    const rows=data.items.filter(s=>s.kind===kind);
    for(const key of ["eligibility","benefit"] as const){
      assert.ok(rows.some(s=>s[key]));
      for(const s of rows) assert.equal(!!s[key],!!s.en?.[key]);
    }
  }
  assert.ok(news.some(s=>s.details?.length));
  for(const s of news)assert.ok(!s.body && !s.details?.includes(s.summary));
});

test("both languages index every available note and event field",()=>{
  for(const s of data.items){
    assert.ok(s.en);
    assert.equal(s.en.details?.length,s.details?.length);
    assert.doesNotMatch(JSON.stringify(s.en),/\p{Script=Han}/u);
    for(const key of ["team","location","region","cycle","benefit","eligibility"] as const){
      assert.equal(!!s.en[key],!!s[key]);
      if(s.en[key]) assert.ok(matches(s,s.en[key]!));
    }
    for(const line of s.en.details||[]) assert.ok(matches(s,line));
  }
});

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StoryCard, type Session } from "./StoryList";

test("every English list card and detail renders the corresponding English edition",()=>{
  const progress={en:true, entries:{}, busy:false} as Session;
  for(const story of data.items){
    const edition=story.en!;
    const fields=[edition.title,edition.summary,...edition.details||[],edition.team,edition.location,
      edition.region,edition.cycle,edition.benefit,edition.eligibility].filter(Boolean);
    for(const detail of [true,false]){
      const html=renderToStaticMarkup(createElement(StoryCard,{story,progress,data,detail}));
      assert.doesNotMatch(html,/\p{Script=Han}/u,story.id);
      for(const field of fields){
        const escaped=renderToStaticMarkup(createElement("span",null,field)).slice(6,-7);
        assert.ok(html.includes(escaped),story.id);
      }
      if(detail&&story.kind!=="news"){
        const labels=story.kind==="competition"?["Team requirements","Location"]:["Region","Application cycle"];
        for(const label of labels) assert.ok(html.includes(label));
      }
    }
  }
});
