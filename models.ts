// Public, read-only data contracts. Editorial notes and raw articles never belong here.
export interface Model {
  id: string; name: string; aliases: string[]; company: string; modality: string; series: string;
  releasedAt: string; price: string; context: string; access: string; license: string;
  params: string; summary: string; sourceUrl: string; sourceName: string;

}
export interface Release {
  id: string; title: string; line: string; itemId?: string; date: string; sourceUrl: string; kind: string; modality: string;
}
export interface Rate {
  label: string; input?: number; output?: number; item?: number; cacheRead?: number; cacheWrite?: number; storage?: number; inputSecond?: number;
}
export interface Offer {
  id: string; modelId: string; providerId: string; endpoint: string; sources: string[]; rates: Rate[];
  note: string; currency: string; unit: string; mapping: string; validThrough?: string;
}
export interface Pricing {
  checkedAt: string;
  sources: { id: string; name: string; url: string; checkedAt?: string }[];
  providers: { id: string; name: string; kind: string }[];
  offers: Offer[];
}
// Use the edition's date for both the home estimate and the model calculator.
export function modelQuotes(pricing: Pricing, modelId: string, date: string) {
  const day = date.slice(0, 10);
  const listed = pricing.offers.filter(o => o.modelId === modelId && o.mapping === "exact" && o.rates.length);
  const provider = (o: Offer) => pricing.providers.find(p => p.id === o.providerId);
  const active = listed.filter(o => (!o.validThrough || o.validThrough >= day) && o.sources.length &&
    o.sources.every(id => {
      const check = pricing.sources.find(s => s.id === id)?.checkedAt;
      return check && check <= day;
    })).sort((a,b) => Number(provider(b)?.kind === "official") - Number(provider(a)?.kind === "official"));
  return { listed, active, provider };
}
type Identity = Pick<Model, "name" | "aliases" | "id">;
type NewsLink = { id: string; title: string; sourceUrl: string };
const clean = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[‐‑‒–—−_]/gu, "-").trim();
// Keep decimal points: 4.1 and 41 are different versions.
const key = (s: string) => clean(s).replace(/[\s-]+/gu, "");
const unsafeAliases = new Set(["flux3.1", "geminiomniflash", "deepseekflash", "geminitranscribelive", "minicpmocr"]);
function names(model: Identity) {
  return [model.name, ...model.aliases.filter(alias => !unsafeAliases.has(key(alias)))];
}

export function modelResolver(models: Identity[]) {
  const identified = new Map<string, string | null>();
  const patterns = new Set<string>();
  for (const model of models) {
    for (const alias of names(model)) {
      const token = key(alias);
      if (token.length < 3) continue;
      const current = identified.get(token);
      identified.set(token, current !== undefined && current !== model.id ? null : model.id);
      const pattern = clean(alias).split(/[\s-]+/u).map(part => part.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("[\\s-]*");
      patterns.add(pattern);
    }
  }
  // A single longest-first scan keeps "5" out of "5.5", "Quip" out of the base
  // voice model, and a family name out of a more specific unreleased variant.
  const alternatives = Array.from(patterns).sort((a, b) => b.length - a.length);
  const mention = alternatives.length ? new RegExp(
    "(?<![a-z0-9])(?:" + alternatives.join("|") + ")(?![a-z0-9]|[.]\\d|-[a-z0-9]|\\s+(?:pro|plus|turbo|prime|preview|quip|highspeed|nano|mini|lite|flash|translate|instruct|[0-9]{4}|[0-9]+b)\\b)", "gu"
  ) : null;
  const titleIds = (title: string) => {
    const result = new Set<string>();
    if (mention) for (const part of clean(title).matchAll(mention)) {
      const id = identified.get(key(part[0]));
      if (id) result.add(id);
    }
    return [...result];
  };
  return {
    titleIds,
    releaseIds(release: Pick<Release, "id" | "title">) {
      return titleIds(release.title);
    },
  };
}

export function linkModels(models: Model[], news: NewsLink[], releases: Release[]): Record<string, string[]> {
  const resolver = modelResolver(models);
  const links = new Map(news.map(item => [item.id, new Set(resolver.titleIds(item.title))]));
  for (const release of releases) {
    if (!release.itemId || !links.has(release.itemId)) continue;
    for (const id of resolver.releaseIds(release)) links.get(release.itemId)!.add(id);
  }
  return Object.fromEntries([...links].map(([id, set]) => [id, [...set]]));
}

const providers = new Map([
  ["OpenAI & Etched","OpenAI 与 Etched"], ["OpenAI & Upwork","OpenAI 和 Upwork"], ["Tencent Cloud","腾讯云"],
  ["NVIDIA & AWS","NVIDIA 与 AWS"], ["Unitree","宇树科技"], ["Tencent Hunyuan","腾讯混元"],
  ["Strata","Strata 项目"], ["REA","REA 项目","REA 开源项目"], ["Xiaomi","小米"], ["miHoYo","米哈游"],
  ["Volcengine","火山引擎"], ["Moonshot AI","月之暗面"], ["Z.ai","智谱 / Z.ai"], ["StepFun","阶跃星辰 StepFun"],
  ["inclusionAI","蚂蚁百灵","inclusionAI 及研究合作者"], ["Hugging Face community","Hugging Face 社区","Hugging Face / 开源作者"],
  ["Hugging Face & CMU","Hugging Face、卡内基梅隆大学等"], ["MiniMax community","MiniMax 与社区开发者"],
  ["Prime Minister of Canada","加拿大总理府"], ["Google DeepMind & UK government","Google DeepMind / 英国政府"],
  ["Anthropic & GSA","Anthropic / 美国总务管理局 GSA"], ["NVIDIA, UCSD & MIT","NVIDIA / UCSD / MIT 等"],
  ["2077AI","2077AI 与研究合作者"], ["Cribl AI Research Lab","Cribl AI Research Lab 等"],
  ["Hujing Entertainment","虎鲸文娱集团"], ["Hunan Department of Industry and Information Technology","湖南省工业和信息化厅"],
  ["China Graduate Education Association","中国学位与研究生教育学会"], ["China Youth and Children Development Service Center","中国少年儿童发展服务中心"],
  ["China Society of Technology Economics","中国技术经济学会"], ["Guangdong provincial office","广东省“扫黄打非”办公室"],
  ["Soochow University AI Club","东吴大学人工智能应用社"], ["36Kr & Jinfeng","36氪、锦丰集团"],
  ["Chinese Association for Artificial Intelligence","中国人工智能学会"], ["Xiamen Municipal Government","厦门市人民政府"],
  ["Instrumentation Technology & Economy Institute","机械工业仪器仪表综合技术经济研究所等"],
  ["SheNicest & Shanghai Zaowu Weilai","SheNicest、上海造物未来人工智能科技有限公司"],
  ["Beijing Haikai Holdings","北京海开控股（集团）股份有限公司"], ["Zhuhai Human Resources and Social Security Bureau","珠海市人力资源和社会保障局"],
  ["Shenzhen Emergency Management Committee Office","深圳市应急管理委员会办公室"],
  ["NUDT & CICC","国防科技大学系统工程学院、中国指挥与控制学会"],
  ["Collegiate Computing and Digital Literacy Contest Committee","全国大学生计算机应用能力与数字素养大赛组委会"],
  ["Google", "Google Research", "Google DeepMind"], ["Alibaba", "阿里", "阿里巴巴", "阿里云", "Alibaba Cloud", "Alibaba-ATH"],
  ["Tencent", "腾讯", "腾讯混元"], ["StepFun", "阶跃星辰"], ["Kimi", "Kimi（月之暗面）", "Moonshot", "Moonshot AI"],
  ["Z.ai", "智谱", "Zhipu", "Z AI"], ["ByteDance", "字节", "字节跳动 Seed", "ByteDance Seed"],
  ["InclusionAI", "蚂蚁 inclusionAI", "蚂蚁", "蚂蚁百灵及研究合作者"], ["Vidu", "生数科技"],
  ["Microsoft", "Microsoft AI"], ["Black Forest Labs", "Black Forest Labs (via fal)"],
  ["NVIDIA", "NVIDIA 等"], ["SenseNova", "商汤"], ["Baidu", "百度"], ["BAAI", "智源研究院"],
  ["MiniMax", "MiniMax (via fal)"], ["Thinking Machines", "Thinking Machines Lab"],
  ["MNN", "淘宝 MNN"], ["Xi'an Jiaotong University / WeChat AI", "西安交通大学 / 微信 AI"],
  ["NorthCUA", "NorthCUA 团队"], ["NeDO", "NeDO 研究团队"], ["CUA-Master", "CUA-Master 研究团队"],
  ["Volcengine", "火山方舟"], ["SiliconFlow", "硅基流动"], ["Google Cloud · Anthropic", "Google Cloud · Anthropic托管"],
  ["Mistral", "Mistral 托管"],
].flatMap(group => group.map(name => [key(name), group[0]] as const)));
export const englishCompany = (name: string) => providers.get(key(name)) || name.replace(/ (?:研究团队|项目)$/, "");
export function money(value: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 8 }).format(value);
}

// Scope the calculation to documented units. Missing prices stay unknown.
export function estimate(rate: Rate, unit: string, quantity: number, output = 0): number | null {
  if (![quantity, output].every(n => Number.isFinite(n) && n >= 0)) return null;
  if (["image", "video", "song", "characters"].includes(unit) && !Number.isInteger(quantity)) return null;
  const billing = (qty: number, value?: number) => !qty ? 0 : qty * (value ?? NaN);
  let result = NaN;
  if (unit === "token" || unit === "input") result = (billing(quantity, rate.input) + billing(output, rate.output)) / 1e6;
  else if (unit === "characters") result = billing(quantity, rate.item) / 1e6;
  else if (unit === "video-io") result = billing(quantity, rate.item) + billing(output, rate.inputSecond);
  else if (["image", "video", "minute", "session-minute", "song", "video-second", "video-duration"].includes(unit)) result = billing(quantity, rate.item);
  return Number.isFinite(result) ? result : null;
}
