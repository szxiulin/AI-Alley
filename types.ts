import type { Model, Pricing, Release } from "./models";

export interface Edition {
  details?:string[]; team?:string; location?:string; region?:string; cycle?:string;
  title: string; summary: string; eligibility?: string; benefit?: string;
}
export interface Story extends Edition {
  id: string; kind: "news" | "competition" | "opportunity";
  organization: string; category: string; sourceUrl: string; publishedAt: string;
  added: string; revision: string; modelIds: string[]; en?: Edition;
  format?:"online"|"offline"|"hybrid"|"unknown"; finalDate?:string;
  program?:string; audience?:string[];
  change?: { day: string; fields: string[]; oldDate?: string };
  deadline?: string; submission?: string; closed?: boolean; ended?: boolean;
  verified?: string; rolling?: boolean; year?: number; body?: string;
}
export interface ReaderData {
  version: 1; asOf: string; items: Story[]; models: Model[]; releases: Release[];
  pricing: Pricing;
}
