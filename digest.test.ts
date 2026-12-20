import test from "node:test";
import assert from "node:assert/strict";
import { visit, calendar, dueSoon, deadlineTime, matches, validCursor } from "./digest";
import type {Story} from "./types";
const entry = (id:string,added:string,revision="a") => ({id,added,revision,publishedAt:"2020-01-01",modelIds:[]}) as unknown as Story;
test("arrivals, corrections and retained unread survive a same-day refresh",()=>{
 const x = entry("old","2026-12-01"), y = entry("new","2026-12-15");
 const first = visit([x,y],"2026-12-19");
 assert.deepEqual(first.pending,["new"]);
 const all = [{...x,revision:"b"},y,entry("late","2026-12-01")];
 const again = visit(all,"2026-12-19", first);
 assert.deepEqual(again.pending,["new","late"]);
 assert.deepEqual(again.batch,["late"]);
 assert.deepEqual(again.revisions,["old"]);
 assert.deepEqual(visit(all,"2026-12-19",again),again);
 assert.deepEqual(visit(all,"2026-12-19",{...again,pending:[],revisions:[]}).pending,[]);
 assert.equal(validCursor([]),false);
});
test("retired entries leave the visit batch without resetting unread progress",()=>{
 const day="2026-12-19", keep=entry("keep",day), gone=entry("gone",day);
 const prior=visit([keep,gone],day);
 const result=visit([keep],day,{...prior,revisions:["gone"]});
 assert.deepEqual(result.batch,["keep"]);
 assert.deepEqual(result.pending,["keep"]);
 assert.deepEqual(result.backfills,["keep"]);
 assert.deepEqual(result.revisions,[]);
 assert.deepEqual(Object.keys(result.seen),["keep"]);
});
test("end-of-day China date, explicitly closed and unknown dates",()=>{
 const date = "2026-12-21";
 assert.equal(calendar("2026-12-20T16:00:00Z"),date);
 assert.equal(deadlineTime(date),Date.parse("2026-12-21T15:59:59.999Z"));
 const open = {...entry("a",date),deadline:date};
 const set = [open,{...open,closed:true},{...open,deadline:"",submission:date}];
 assert.deepEqual(dueSoon(set,deadlineTime(date)),[open]);
 assert.deepEqual(dueSoon(set,deadlineTime(date)+1),[]);
});
test("search English edition as well as original title",()=>{
 const s={...entry("1",""),title:"开源工具",en:{title:"Tools",summary:"Local app"}};
 assert.ok(matches(s,"工具 LOCAL")); assert.ok(!matches(s,"tools test"));
});

import { eventScope, readingLists } from "./digest";
test("a submission date does not establish registration or the end of an event",()=>{
  const now=deadlineTime("2026-12-19");
  const one:Story={...entry("c","2026-10-10"),kind:"competition",submission:"2026-12-18"};
  assert.equal(eventScope(one,now),"closed");
  assert.equal(eventScope({...one,ended:true},now),"archive");
  assert.equal(eventScope({...one,submission:"2026-12-21"},now),"unscheduled");
  assert.equal(eventScope({...one,deadline:"2026-12-15",submission:"2026-12-21"},now),"closed");
  assert.equal(dueSoon([one,{...one,submission:"2026-12-21"}],now).length,0);
});
test("older imports stay in Backfills across batches without marking them read",()=>{
 const recent={...entry("first","2026-12-17"),publishedAt:"2026-12-16"};
 const imported=entry("archive","2026-10-04");
 const original=visit([recent],"2026-12-19");
 const current=visit([recent,imported],"2026-12-19",original);
 const migrated=visit([recent,imported],"2026-12-19",{...current,backfills:undefined});
 const next=visit([recent,imported,{...recent,id:"other",added:"2026-12-29",publishedAt:"2026-12-29"}],"2026-12-29",current);
 for (const state of [current,migrated,next]) {
   const lists=readingLists(state);
   assert.ok(lists.backfills.has("archive"));
   assert.ok(!lists.batch.has("archive")&&!lists.pending.has("archive"));
   assert.ok(lists.pending.has("first") && state.pending.includes("archive"));
 }
});
