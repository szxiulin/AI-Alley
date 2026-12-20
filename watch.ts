import type { ReaderData } from "./types";

// One snapshot per followed version. Dates of verification alone do not generate alerts.
export type ModelState={access:string; terms:string; price:string; release:string};
export type Watchlist=Record<string,ModelState>;
export function modelState(data:ReaderData,id:string):ModelState|undefined {
  const m=data.models.find(m=>m.id===id);
  if(!m) return;
  const offers=data.pricing.offers.filter(o=>o.modelId===id)
    .map(o=>JSON.stringify([o.providerId,o.endpoint,o.unit,o.currency,o.rates,o.validThrough,o.mapping,o.note]))
    .sort();
  const peers=data.models.filter(other=>m.series && other.series===m.series&&other.company===m.company&&other.releasedAt>=m.releasedAt)
    .map(other=>other.id+"@"+other.releasedAt).sort();
  return {access:m.access,terms:m.license,price:JSON.stringify([m.price,offers]),release:JSON.stringify([m.releasedAt,peers])};
}
export function modelUpdates(data:ReaderData,watch:Watchlist) {
  return Object.entries(watch).flatMap(([id,prior])=>{
    const current=modelState(data,id);
    if(!current||!prior) return [];
    const fields=(["access","terms","price","release"] as const).filter(k=>prior[k]!==current[k]);
    return fields.length?[{id,fields}]:[];
  });
}
