import {test} from "node:test";
import assert from "node:assert/strict";
import {compare,sections,snapshot,windowStart} from "./review.mjs";
const base=snapshot({items:[{kind:"news",id:"a",title:"A"}],models:[{id:"b"}]});
const records=()=>Object.fromEntries(sections.map(k=>[k,{
  sources:["https://example.org/a","https://example.com/b"],findings:"Found notices",unchanged:"Same terms verified",gaps:[]
}]));
test("review covers at least 14 calendar days and older gaps",()=>{
  assert.equal(windowStart("2026-12-20","2026-12-20"),"2026-12-07");
  assert.equal(windowStart("2026-11-15","2026-12-20"),"2026-11-15");
});
test("a news-only refresh, duplicate hosts, unexplained zeroes and unresolved gaps are incomplete",()=>{
  const r=records();
  assert.ok(Object.values(compare(base,base,r)).every(x=>!x.problems.length));
  delete r.model;
  r.competition.sources=["https://example.org/a","https://www.example.org/b"];
  r.opportunity.unchanged="";
  r.news.gaps=["Issuer unavailable"];
  assert.ok(Object.values(compare(base,base,r)).every(x=>x.problems.length));
});
test("counts come from record changes, never agent-supplied totals",()=>{
  const after=snapshot({items:[{kind:"news",id:"a",title:"B"},{kind:"competition",id:"c"}],models:[]});
  const r=compare(base,after,records());
  assert.deepEqual(r.news.changed,["a"]);
  assert.deepEqual(r.competition.added,["c"]);
  assert.deepEqual(r.model.removed,["b"]);
  assert.ok(r.model.problems.length);
});
