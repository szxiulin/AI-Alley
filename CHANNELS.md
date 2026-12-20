# Source guide · 资讯渠道

[English guide](README.md) · [中文说明](README.zh-CN.md) · [Update Skill](skills/update-ai-alley/SKILL.md)

Use these starting points to find a primary source. Save the specific announcement, model card or rule page with each entry. Check access and reuse terms before collecting material.

沿下列入口查找一手公告、模型卡或赛事细则。每条记录保留对应的原始链接。收集前检查访问方式和内容使用条款。

| Section / 栏目 | Starting points / 入口 | Verify / 核对重点 |
| --- | --- | --- |
| Product news / 产品动态 | [OpenAI](https://openai.com/news/) · [Anthropic](https://www.anthropic.com/news) · [Google AI](https://blog.google/technology/ai/) · [Qwen](https://qwen.ai/blog) | Announcement date, rollout, eligible plans / 公告日期、实际开放范围、套餐限制 |
| Models and tools / 模型与工具 | [Qwen models](https://huggingface.co/Qwen) · [DeepSeek repositories](https://github.com/deepseek-ai) | Exact version, files, code and weight licenses / 具体版本、下载文件、代码和权重各自的许可 |
| Competitions / 竞赛 | [Kaggle](https://www.kaggle.com/competitions) · [Devpost](https://devpost.com/hackathons) · [天池](https://tianchi.aliyun.com/competition) | Locate organizer rules. Check team size, venue, eligibility, registration and submission / 沿线索查主办方规则，分清组队、地点、资格、报名和交件时间 |
| Programs / 项目机会 | [MATS](https://www.matsprogram.org/apply) · [SPAR](https://sparai.org/) · [Schmidt Center](https://www.ericandwendyschmidtcenter.org/become-a-fellow) · [Microsoft Research](https://www.microsoft.com/en-us/research/) | Current cohort, region, funding, audience and dates / 当期项目、地区、资助、适用对象和申请周期 |

## Explore the current edition / 查看当前收录渠道

```sh
npm run --silent channels
npm run --silent channels -- news
npm run --silent channels -- model huggingface.co
npm run --silent channels -- competition www.kaggle.com
npm run --silent channels -- opportunity www.matsprogram.org
```

The command works offline. With no host it lists hosts alphabetically with the number of distinct source links. Supply an exact host to see its links. Sections are `all`, `news`, `model`, `competition` and `opportunity`. This index reflects the checked-in edition. It does not contact publishers or test whether an event is still open.

命令在本机读取当前版本。默认按字母顺序输出域名和去重链接数，指定栏目与完整域名可列出具体链接。它不会联网抓取或判断申请是否仍开放。

## Review a lead / 核实线索

1. Search from the last reliable review through today. Cover at least the past 14 days and revisit open calls with approaching deadlines.

   从上次可靠核查日期续查，至少覆盖最近 14 天，复核临近截止的项目。
2. Follow the source to the specific version or edition. A demo repository can have a different license from its underlying model. A competition can accept submissions after registration closes.

   核对具体版本和届次。演示代码与底层模型可能采用不同许可。报名结束后仍可能允许已报名队伍交件。
3. Record only supported facts in your own words in both languages. Check dates, geography and units. If the terms restrict reuse, seek independent issuer evidence or omit the unsupported fields.

   根据证据自行编写中英文短讯，核对日期、地区与单位。遇到使用限制时查找独立主办方证据，无法确认的字段留空。
4. Compare with the existing catalog, update the [source register](rights.json) and follow the [release checks](skills/update-ai-alley/SKILL.md). Keep private evidence outside the release.

   与已有条目查重，更新来源登记并按 Skill 执行发布检查。内部核查材料留在发布目录之外。
