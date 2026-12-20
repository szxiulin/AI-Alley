import assert from "node:assert/strict";
import test from "node:test";
import {modelState,modelUpdates} from "./watch";
import type {ReaderData} from "./types";
test("tracking considers price, family, license and access but not a repeated check",()=>{
 const m={id:"a",series:"S",company:"A",releasedAt:"2026-01-12",access:"hosted",license:"service",price:""};
 const data={models:[m],pricing:{offers:[],checkedAt:"2026-01-15"}} as unknown as ReaderData;
 const watch={a:modelState(data,"a")!};
 data.pricing.checkedAt="2026-01-16";
 assert.deepEqual(modelUpdates(data,watch),[]);
 const next={...data,models:[{...data.models[0],price:"USD",license:"new terms",access:"weights"},{...data.models[0],id:"b",releasedAt:"2026-01-16"}]};
 assert.deepEqual(modelUpdates(next,watch),[{id:"a",fields:["access","terms","price","release"]}]);
});
