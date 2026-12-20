import { test } from "node:test";
import assert from "node:assert/strict";
import { estimate, linkModels, modelQuotes, modelResolver, type Model, type Release } from "./models";

test("home and model quotes prioritize verified official rates as of the edition date", () => {
  const base = { id:"cloud", modelId:"m", providerId:"cloud", endpoint:"test", sources:["check"],
    rates:[{label:"4K",item:0.25}], note:"", currency:"USD", unit:"image", mapping:"exact" };
  const {active} = modelQuotes({
    checkedAt:"2026-12-19", providers:[{id:"direct",name:"Direct",kind:"official"},{id:"cloud",name:"Cloud",kind:"cloud"}],
    sources:[{id:"check",name:"Rates",url:"https://example.org",checkedAt:"2026-12-19"}],
    offers:[base, {...base,id:"stale",validThrough:"2026-12-18"}, {...base,id:"unchecked",sources:["unknown"]},
      {...base,id:"family",mapping:"family"}, {...base,id:"direct",providerId:"direct",rates:[{label:"4K",item:0.20}]}],
  },"m","2026-12-19");
  assert.deepEqual(active.map(o=>o.id),["direct","cloud"]);
  assert.equal((100 * active[0].rates[0].item!).toFixed(2),"20.00");
});

const fixture = (name: string, company = "Example", aliases: string[] = []): Model => ({
  id: name, name, company, aliases, series: "", releasedAt: "", modality: "llm", price: "", context: "", access: "",
  license: "", params: "", summary: "", sourceUrl: "", sourceName: "",
});
test("version boundaries, hyphens, alias collisions and sibling variants", () => {
  const resolver = modelResolver([
    fixture("Opus 5"), fixture("Opus 5.5"), fixture("Voice-1.2"), fixture("Voice-1.2 Quip"),
    fixture("HY4"), fixture("Alpha", "A", ["Shared"]), fixture("Bravo", "B", ["Shared"]),
    fixture("Name (dev)+"), fixture("FLUX 3.1 Image", "BFL", ["FLUX 3.1"]), fixture("FLUX 3.1 Video"),
  ]);
  assert.deepEqual(resolver.titleIds("新款 Opus 5.5 正式发布"), ["Opus 5.5"]);
  assert.deepEqual(resolver.titleIds("Voice‑1.2 Quip，Voice_1.2 QUIP"), ["Voice-1.2 Quip"]);
  assert.deepEqual(resolver.titleIds("FLUX 3.1 Video 发布"), ["FLUX 3.1 Video"]);
  assert.deepEqual(resolver.titleIds("HY4-Preview Shared FLUX 3.1 OPUS 5.1 Voice-1.21 XHY4A"), []);
  assert.deepEqual(resolver.titleIds("测试 Name (dev)+"), ["Name (dev)+"]);
});

test("news links follow item IDs and versioned names, never a shared URL or broad product line", () => {
  const models = [fixture("Studio Lime 3", "Lab", ["Lab Studio Lime 3"]), fixture("Studio Lime 2")];
  const release: Release = { id: "r", title: "Lab Studio Lime 3 发布", date: "", sourceUrl: "", itemId: "launch", line: "Studio Lime 2", kind: "model", modality: "image" };
  const links = linkModels(models, [
    {id:"launch", title:"New image generator", sourceUrl:"https://example.org/blog"},
    {id:"tool", title:"基于 Studio Lime 3 的绘图插件", sourceUrl:"https://example.org/tools"},
    {id:"other", title:"Studio Lime 2.1", sourceUrl:"https://example.org/blog"},
  ], [release, { ...release, itemId: "unpublished" }]);
  assert.deepEqual(links, { launch: ["Studio Lime 3"], tool: ["Studio Lime 3"], other: [] });
});

test("cost examples respect unit sizes and omit unknown prices", () => {
  const rate = { label: "", item: 0.02, input: 1, output: 3 };
  assert.equal(estimate(rate, "image", 100), 2);
  assert.equal(estimate(rate, "image", 1.1), null);
  assert.equal(estimate(rate, "token", 1e6, 2e5), 1.6);
  assert.equal(estimate({ label:"", input: 1 }, "token", 1e6, 1), null);
  assert.equal(estimate(rate, "video-io", 1, 3), null);
  assert.equal(estimate(rate, "token", -1), null);
  assert.equal(estimate(rate, "invalid", 1), null);
});

test("a preview never matches an available stable sibling", () => {
  const stable=fixture("Example 5");
  const preview=fixture("Example 5 Preview");
  assert.deepEqual(modelResolver([stable,preview]).titleIds("Example 5 Preview 发布"), [preview.id]);
  assert.deepEqual(modelResolver([stable]).titleIds("Example 5 Preview 发布"), []);
});
