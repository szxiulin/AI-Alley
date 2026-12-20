// Digests identify reviewed bytes. They are not a grant of rights.
import {createHash} from "node:crypto";
import {lstatSync,readFileSync} from "node:fs";
// These published routes require an encoded path or a public article identifier.
const sourceRoutes = new Set([
  "https://dny.ai/program?4d7b828f_page=3",
  "https://www.modelscope.cn/events/439/%E6%AF%94%E8%B5%9B%E4%BB%8B%E7%BB%8D",
  "https://ai.xm.gov.cn/detail/article-detail.html?id=2026c40news0005",
  "https://console.volcengine.com/ark/region%3Acn-beijing/docs/model-release-announcement",
  "https://qwen.ai/blog?id=qwen3.8-omni-flash",
  "https://qwen.ai/blog?id=qwen4-max",
  "https://seed.bytedance.com/zh/blog/seed-stem-%E8%AE%A1%E5%88%92-%E5%88%86%E5%AD%90%E9%80%86%E5%90%88%E6%88%90%E6%8C%91%E6%88%98%E8%B5%9B%E5%90%AF%E5%8A%A8",
  "https://www.itei.cn/News/column/show.aspx?code=3706&colcode=10",
  "https://www.microsoft.com/en-us/research/articles/agent-lightning-v1-0-%E5%BC%80%E6%BA%90%EF%BC%9A%E9%9D%A2%E5%90%91%E7%9C%9F%E5%AE%9Eagent-harness%E7%9A%84%E8%BD%BB%E9%87%8F%E7%BA%A7%E5%BC%BA%E5%8C%96%E5%AD%A6%E4%B9%A0%E6%A1%86%E6%9E%B6/"
]);
export function publicUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return false;
  if (sourceRoutes.has(value)) return true;
  if (!/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9._~/-]*$/.test(value)) return false;
  try {
    const url = new URL(value);
    return url.href === value && url.hostname.length <= 253 &&
      /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) &&
      !/(?:^|\.)(?:local|localhost|internal|invalid|test|onion|lan|home|corp|arpa|nip\.io|sslip\.io)$/.test(url.hostname);
  } catch { return false; }
}



export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const hosts = new Set(
  `1836.online 2026.hackjunction.com a51tx.com agnes-ai.cn ai-for-medicine.devpost.com ai.migudm.cn
  ai.xm.gov.cn aibuildercup.com aiforchurch.com aiforgood.itu.int aigc.wsbqt.com aihackathon.usaii.org
  aiicentre.com aipay.alipay.com aiplaylab.cn aiprotein.sjtu.edu.cn airwallex.hackerearth.com
  aiscuclub.github.io aistudio.google.com alignment.anthropic.com allenai.org amazonappdev2026.devpost.com
  apartresearch.com api-docs.deepseek.com app.pixverse.ai apps.apple.com arcprize.org arthaton.com
  ascend.openbmb.cn asia2026.ifxexpo.com autoclaw.z.ai autoclaw.zhipuai.cn
  aws-agentic-msp.devpost.com aws.amazon.com bayhack.cn beta.fish.audio bfl.ai bharatcode.ai block.xyz
  blog.cloudflare.com blog.deepprinciple.com blog.google blogs.nvidia.com builderr.ai cann-elec.gccorg.com
  carc.hitsz.edu.cn career.anker.com.cn careers.shein.cn challenge.xfyun.cn checkpoint-1.devpost.com
  chiangmai.devfolio.co claude.com cloud.tencent.com codegeist2026.devpost.com
  cognizant-agenticweb.devpost.com cohere.com community.openai.com community.xiaohuanxiong.com
  console.volcengine.com content.antler.co cosmohacks.devpost.com cpipc.acge.org.cn create.gosim.org
  cti.baidu.com deepmind.google deploymentsafety.openai.com dev.meta.ai developer.ant-ling.com
  developer.cloud.tencent.com developer.huawei.com developer.huaweicloud.com developer.nvidia.com
  developers.googleblog.com developers.openai.com devin.ai docs.aws.amazon.com docs.cohere.com
  docs.github.com docs.midjourney.com docs.modelstudio.console.alibabacloud.com docs.qwencloud.com
  docs.volcengine.com docs.z.ai doracc.com dorahacks.io due.xjtu.edu.cn earn.angelhack.com edge0.ai
  elevenlabs.io elorian.ai epochal.com events.cerebralvalley.ai events.mlh.com events.waytoagi.com
  fairylakecompetition.cuhk.edu.cn fib-2027.org filmfreeway.com fintechathon.g-ican.com
  firebasehybridaihackathon.devpost.com fish.audio fmsg.ai forgehacks-december-2026.devpost.com
  forum.trae.cn gemini.google genarrative-clash.devfolio.co genhacks-open.devpost.com getartcraft.com
  github.com gitlab-transcend.devpost.com global-ai-builders-challenge.devpost.com
  gpt-6-3-astra-worlds.openai.chatgpt.site hack4hack.com hackathon-s3.event.zhihu.com
  hackathon.adityauniversity.in hackathon.chain.tw hackathon.d-robotics.cc hackathon.hrflag.com
  hackathon.lexsi.ai hackathon.socar.az hackathon.trillionlabs.co hackathon.ugnas.com hackjunction.cn
  hacklytics2027.web.app hackout-branchout.devpost.com haxfinity.devfolio.co help.aliyun.com
  help.openai.com highschoolhackathon.org hks.2048office.com huacheng.gz-cmc.com huggingface.co
  hy.tencent.ai ideogram.ai imlco.org impossiblefilmfest.com ioai-official.org ioai.artix.tech
  isl.kaust.edu.sa jingrui-ai-competition.youku.com join.tencentmusic.com jw.beijing.gov.cn karpathy.ai
  kiroween.devpost.com kw.beijing.gov.cn kylon.io lablab.ai lablab.build lbsai.amap.com
  learn-ai-basics.devpost.com learn-specs.devpost.com learn.chatgpt.com learn.microsoft.com
  makeathon-9.devfolio.co match.dfrobot.com.cn matrixorigin.cn microsoft.ai mihoyo-gamer.github.io
  mimo.xiaomi.com mind.sabi.com mistral.ai moore.hicool.com nebius.com nebiusglobalaihackathon.devpost.com
  neuralstorm.devpost.com news.southcn.com nvidianews.nvidia.com nvlabs.github.io okathon.cn openai.com
  openclaw.ai opencv26.devpost.com openlet.openatom.tech openmoss.ai otari.ai paris2026.gosim.org
  paypalaihackathon.devpost.com pilot-event.zivox.co.in platform.claude.com
  platform.k12-ai-infrastructure.org qloo.devpost.com qnx.devpost.com qwen.ai rdi.hicool.com reflection.ai
  relate.devpost.com research.google research.meta.ai research.nvidia.com safeguards.anthropic.com
  scienceclawhack.ai sciencepal.ai seed.bytedance.com shenicest.com sheridandatathon.com shipyard.london
  siderius.scitra.org sinceai.ai skyfall.ai sparai.org spatialjoy.rokid.com starfieldlabs.ai
  start-developer-competition-26.devpost.com steelmanlabs.com stem2connect-online-hackathon.devpost.com
  strangerbuilds.com support.claude.com syntax-hacks-2026.devpost.com tamudatathon.com
  tch.cloud.tencent.com the-big-hack-2.devfolio.co thinkingmachines.ai tianchi.aliyun.com
  token.peopleopen.cn tscup-design.com tum.devfolio.co twilio.devpost.com twitchcon-codex.devpost.com
  ugreenhackathon.devpost.com underdog.ai unfairweekend.com v2fun.art wangxinbei.taiji.com.cn
  webzdg.sun0769.com www-prod.media.mit.edu www.aboutamazon.com www.adventure-x.cn www.agentwarehack.com
  www.aholo3d.cn www.ai-race.com.cn www.aicitychallenge.org www.aicomp.cn www.aki.com.cn
  www.alibabacloud.com www.anthropic.com www.archon.tech www.aws-aicd.com www.beyondexpo.com
  www.bjft.gov.cn www.boxuegu.com www.c2.org.cn www.ccf.org.cn www.cspa.org.hk www.datafountain.cn
  www.deepseek.com www.drivendata.org www.edvinci.com www.encodeclub.com www.ericandwendyschmidtcenter.org
  www.frontiermodelforum.org www.gccorg.com www.geekroom.co.in www.gismonyc.org www.hackerrank.com
  www.heygen.com www.hhtz.gov.cn www.hktechathon.com www.honor.com www.htxdao.com www.hunan.gov.cn
  www.inceptionlabs.ai www.isods.org www.itei.cn www.joiniasc.org www.kaggle.com www.kimi.ai www.kimi.com
  www.krea.ai www.liblib.tv www.liquid.ai www.lmsys.org www.lzhu.cn www.matsprogram.org www.me.news
  www.mec.me www.mencap.org.uk www.microsoft.com www.minimax.cn www.minimax.io www.msci-institute.com
  www.nih.gov www.nvidia.com www.omterra.com www.openresponses.org www.oschina.net www.perplexity.ai
  www.pm.gc.ca www.sarvam.ai www.seavideo.tv www.sec.gov www.simonsfoundation.org www.sipac.gov.cn
  www.stepfun.com www.sz.gov.cn www.tongverse.com www.vidu.cn www.wellesleyhacks.org www.wemakedevs.org
  www.xianaihack.com www.xir.cn www.zhipuai.cn x.ai x.com z.ai zhjw.jnu.edu.cn zhrsj.zhuhai.gov.cn
  zindi.world zyrelyx-global-ai-hackathon.devpost.com`.trim().split(/\s+/)
);
// Public event and research pages reviewed individually, without approving a whole host.
const reviewedArticles = new Set([
  "https://alpo.ge/remark.pdf",
  "https://cerebralvalley.ai/e/aie-code-2026-hackathon",
  "https://cmuis-info.andrew.cmu.edu/opportunities",
  "https://coevcon.com/",
  "https://credits.next-router.org/boost/events/wtcc-2026",
  "https://cyxy.qzc.edu.cn/2026/1214/c1571a86163/page.htm",
  "https://dny.ai/program?4d7b828f_page=3",
  "https://feng.ifeng.com/c/8x4ugMhqIxg",
  "https://gx.people.com.cn/n2/2026/1212/c179464-41777452.html",
  "https://hackertube.org/",
  "https://hcompany.ai/blog/h-x-42ai-hackathon-paris-winners",
  "https://lightseek.org/blog/tokenspeed-qwen3-8-flash-next.html",
  "https://mp.weixin.qq.com/s/-QOYaI4AOD1HomCEgVWh4A",
  "https://mp.weixin.qq.com/s/1-NjqhLEYrmibA0QIDzdqg",
  "https://mp.weixin.qq.com/s/AsPCSqeVuOOuc5SjALRoJQ",
  "https://mp.weixin.qq.com/s/Q5d5S3x6NW12vMukeKV0eg",
  "https://news.dayoo.com/guangzhou/202611/07/139995_55021474.htm",
  "https://psycho.unideb.hu/humain-ai/lp_mi_hirek_napi/mi_hirek_20261107.html",
  "https://rikiyat.github.io/blog/weight-space-programming/",
  "https://se.linkedin.com/company/square-one-network",
  "https://sg.linkedin.com/company/theaibuilders",
  "https://tec.ntu.edu.tw/innovation-week/hackathon",
  "https://weibo.com/2/detail/5339493013389852",
  "https://www.52jingsai.com/article-23511-1.html",
  "https://www.agenticbuilders.sg/events/",
  "https://www.agora.io/en/events/evt-9fbQNrSrF546MzC/",
  "https://www.albertschool.com/en/events/hack-the-feed-ai-video-hackathon-paris/",
  "https://www.cqie.edu.cn/uploads/98044313534702081/file/2026/10/20261028135716223_j02ilae6gr4t.pdf",
  "https://www.imf.org/en/meetings/2026/annual/schedule/2026/10/17/per-jacobsson-foundation-lecture-212473",
  "https://www.modelscope.cn/events/439/%E6%AF%94%E8%B5%9B%E4%BB%8B%E7%BB%8D",
  "https://www.sdx.community/events",
  "https://www.vals.ai/blogs/teen-chatbot-reasoning-traces",
  "https://www.vals.ai/research/building-rctbench",
  "https://www.vals.ai/research/can-ai-get-immigration-right",
  "https://www.vals.ai/research/ibm-bob-swebench-multimodal",
  "https://www.vals.ai/research/misalignment-incidents",
  "https://www.vals.ai/research/models-dont-know-what-theyre-good-at",
  "https://www.vals.ai/research/qwen-alibaba-requests",
  "https://www.vals.ai/research/reasoning-effort",
  "https://www.vals.ai/research/room-temperature-magnetic-semiconductors",
  "https://www.vals.ai/research/smoktunowicz-gap-theorem",
  "https://www.vals.ai/research/teen-safety",
  "https://www.vals.ai/research/valkyrie-ga",
  "https://www.viam.com/press-releases/viam-host-nyc-robotics-hackathon-exploring-physical-ai-intel-based-edge-ai-systems",
  "https://www.wam.ae/en/article/c3g7r56-dubai-silicon-oasis-concludes-2nd-middle-east",
  "https://x.com/karpathy/status/2109361546505966046",
  "https://x.com/maxencefaldor/status/2111023397106770026",
  "https://x.com/odysseyml/status/2111589148146749616",
  "https://x.com/thsottiaux/status/2107158998495748264",
  "https://x.com/thsottiaux/status/2109152716954222849",
  "https://x.com/thsottiaux/status/2109430343346581527",
  "https://x.com/thsottiaux/status/2109812216212099456",
  "https://x.com/thsottiaux/status/2110151780478927344",
  "https://x.com/thsottiaux/status/2110750421367287996",
  "https://x.com/thsottiaux/status/2111492673890824348",
  "https://x.com/thsottiaux/status/2111990254408434095",
  "https://x.com/thsottiaux/status/2125784147889393806",
]);
// These two links lead to the event pages. Partner and organizer notices supply the facts.
const eventLinks = new Set(["https://luma.com/spacexai-hvld","https://luma.com/0iufmn6q"]);
const commentary = /^https:\/\/x\.com\/karpathy\/status\//;
const authors = /^https:\/\/x\.com\/(?:thsottiaux|maxencefaldor)\/status\//;
export function basisFor(url) {
  if (eventLinks.has(url)) return "independent-event";
  if (commentary.test(url)) return "attributed-commentary";
  if (authors.test(url)) return "attributed-announcement";
  if (/^https:\/\/(?:x\.com|mp\.weixin\.qq\.com|weibo\.com)\//.test(url)) return "organization-announcement";
  return "original-facts";
}
const shared = new Set([
  "https://www.kimi.com/code/docs/kimi-code/whats-new.html",
  "https://www.kimi.com/help/kimi-code/whats-new",
]);
const only=(row,fields)=>row && typeof row==="object" && !Array.isArray(row) &&
  Object.keys(row).length===fields.length && fields.every(field=>Object.hasOwn(row,field));
const prohibited = /leaderboards?|\/rankings?(?:[/?._-]|$)|\/papers(?:[/?]|$)|\/spaces\/mteb\/|artificialanalysis\.ai\/|arxiv\.org\/|vals\.ai\/(?:benchmarks?|index|scores?|models?)(?:[/?]|$)/i;
const standings = /排行榜|榜单|榜首|排名|名次|leaderboards?|\branked\s+(?:#?\d+|first|second|third)\b|\bVals Index\b/i;
const social = /^https:\/\/x\.com\/(?:Alibaba_Qwen|OpenAIDevs|ideogram_ai|MiniMax_Code|TencentHunyuan|AnthropicAI|reflection_ai|perplexity_ai|OpenAI|AIatMeta|claudeai|MiniMax_AI|AntLingAGI|StepFun_ai|deepseek_ai|MiniMaxAgent|ChatGPT|opencode)\/status\/\d+$/;
export function rightsCheck(data, manifest, modelText) {
  const issues=new Set();
  if (!only(manifest,["edition","catalog","profiles","entries","models"])) return ["source-register"];
  if (standings.test(JSON.stringify(data)) || standings.test(modelText) ||
      "scores" in data || "boards" in data || data.models.some(m=>"results" in m || m.price) ||
      data.pricing.offers.length || data.pricing.providers.length || data.pricing.sources.length) {
    issues.add("third-party-data");
  }
  if (manifest.edition!==data.asOf || manifest.catalog!==digest(JSON.stringify(data)) ||
      manifest.profiles!==digest(modelText)) issues.add("review-required");
  function checkRecord(record,entry,basis) {
    const url=record.sourceUrl;
    if (!publicUrl(url) || prohibited.test(url) ||
        (!reviewedArticles.has(url) && !eventLinks.has(url) && (!hosts.has(new URL(url).hostname) ||
          (url.startsWith("https://x.com/") && !social.test(url))))) issues.add("unreviewed-source");
    if (!only(entry,["source","basis","digest"]) || entry.source!==url ||
        entry.digest!==digest(JSON.stringify(record)) || entry.basis!==basis) issues.add("source-register");
  }
  for (const [key,rows] of [["entries",data.items],["models",data.models]]) {
    if (!manifest[key] || Object.keys(manifest[key]).length!==rows.length) issues.add("source-register");
  }
  const byId=new Map(), seen=new Set();
  for (const item of data.items) {
    const url=item.sourceUrl;
    checkRecord(item,manifest.entries?.[item.id],basisFor(url));
    if (!item.en || (item.kind!=="news" && item.modelIds.length)) issues.add("source-register");
    if (["field","focus","focusEn"].some(k=>k in item) || item.organization==="arXiv" ||
        item.category==="研究论文") issues.add("excluded-publication");
    const canonical=url.replace(/\/$/,"");
    const key=JSON.stringify([item.kind,canonical,...(shared.has(url)?[item.publishedAt,item.title]:[])]);
    if (seen.has(key)) issues.add("duplicate-source");
    seen.add(key);
    byId.set(item.id,item);
  }
  for(const m of data.models) {
    checkRecord(m,manifest.models?.[m.id],"model-facts");
    if (!m.license || !m.access || m.sourceUrl.startsWith("https://x.com/")) issues.add("unreviewed-model");
  }
  for(const r of data.releases) {
    const item=byId.get(r.itemId);
    if (!item?.modelIds.length || item.sourceUrl!==r.sourceUrl || item.title!==r.title ||
        item.publishedAt.slice(0,10)!==r.date) issues.add("unreviewed-release");
  }
  return [...issues];
}

export function checkEdition(data) {
  for (const path of ["rights.json","model-copy.ts"]) {
    const stat=lstatSync(path);
    if (!stat.isFile() || stat.nlink!==1 || stat.size>2**22) throw new Error("Invalid review input");
  }
  return rightsCheck(data,JSON.parse(readFileSync("rights.json","utf8")),readFileSync("model-copy.ts"));
}
