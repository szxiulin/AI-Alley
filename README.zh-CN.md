# AI 翻倒巷

[English](README.md) · [Agent 一键安装](#agent-一键安装) · [资讯渠道](CHANNELS.md) · [更新 Skill](skills/update-ai-alley/SKILL.md) · [分发说明](NOTICE.md)

AI 翻倒巷把 AI 资讯、模型档案、竞赛和申请机会放在同一个中英文阅读器里。仓库提供[资讯渠道](CHANNELS.md)和[更新 Skill](skills/update-ai-alley/SKILL.md)，方便你从原始公告出发，核实、整理并展示自己的资讯合集。

[![中文首页按新增、重要修订和近期补录整理资讯，右侧列出近期截止事项和关联模型](docs/screenshots/zh-home.png)](docs/screenshots/zh-home.png)

**从上次读到的地方继续。** 首页把新增、修订和补录分开。点选柱状图中的一天查看当天资讯，右侧可以直接打开即将截止的项目。

## Agent 一键安装

把**这个 GitHub 仓库的网址**粘贴到能联网、读写本机文件并运行终端的编程 Agent 中，在同一条消息里加一句话即可。无需手动下载源码或运行命令。

```text
https://github.com/szxiulin/AI-Alley
帮我安装
```

Agent 会克隆仓库、安装依赖、构建并启动网站，返回中英文访问链接。随仓库提供的[更新 Skill](skills/update-ai-alley/SKILL.md) 可直接使用，无需全局安装。

**换个会话也能更新。** 在克隆好的 AI-Alley 项目根目录打开新的 Agent 会话，说“帮我更新资讯”。支持 [AGENTS.md](AGENTS.md) 的 Agent 会按仓库内的 [Skill](skills/update-ai-alley/SKILL.md) 检索资讯、模型、竞赛和机会。首次安装只展示随附内容。其他工具可以直接指定该 Skill 路径。

<details>
<summary>给 Agent 的安装与更新步骤</summary>

收到本仓库链接和安装请求后，请直接完成以下操作。

1. 检查 Git、Node.js 22.13 或更高版本和 npm。缺少工具时说明具体缺项和适合当前系统的安装方法。
2. 将用户提供的 GitHub 仓库根地址作为 `REPO_URL`，执行 `git clone "$REPO_URL" AI-Alley`，然后进入 `AI-Alley`。已有同仓库的工作副本时复用它，保留本地修改。若同名目录属于其他项目，改用空闲目录。
3. 在包含 `package.json` 和 `catalog.json` 的根目录执行 `npm ci --ignore-scripts` 和 `npm run build`。重复安装时可复用与锁文件一致的依赖。
4. 阅读 [CHANNELS.md](CHANNELS.md) 和 [skills/update-ai-alley/SKILL.md](skills/update-ai-alley/SKILL.md)，运行 `npm run --silent channels` 验证渠道索引。后续收到内容更新请求时，从项目根目录读取并执行该 Skill。
5. 运行 `npm start` 启动独立后台进程。等命令退出，再单独执行 `npm run status` 验证。默认端口 4318 忙时会自动选择空闲端口。使用实际输出的地址。不要直接启动 serve.mjs 或复用其他项目的进程。
6. 验证 `/?lang=zh`、`/?lang=en` 和 `/catalog.json`，返回带实际端口的完整链接、项目目录及停止和重启方法。安装时保留现有内容，不启动定时采集，不发布或推送。

</details>

## 从资讯到行动

| 展开资讯 | 核对参赛条件 | 查看申请机会 |
| --- | --- | --- |
| [![手机端按主题与机构筛选并展开资讯说明](docs/screenshots/zh-news.png)](docs/screenshots/zh-news.png) | [![Dark Factory 竞赛的报名及交件时间、组队人数和地点](docs/screenshots/zh-contest.png)](docs/screenshots/zh-contest.png) | [![深色模式下的微软研究资助详情，含地区、周期与资助金额](docs/screenshots/zh-opportunity.png)](docs/screenshots/zh-opportunity.png) |

### 从发布消息查到模型使用条件

点击资讯下方的型号进入档案。以 Nano Banana 3 为例，同一页可以查使用入口、权重许可和相关发布记录，也可以输入单价估算费用。

[![Nano Banana 3 模型档案与费用估算，右侧是相关资讯和发布记录](docs/screenshots/zh-model.png)](docs/screenshots/zh-model.png)

### 按截止日期找竞赛

先按年份、参赛资格或线上线下形式筛选，再切到日历。点击带数字的日期查看当天截止的项目，或把报名截止时间导出到个人日历。

[![竞赛截止日历，显示近七天和三十天截止数量、筛选条件与日历导出入口](docs/screenshots/zh-calendar.png)](docs/screenshots/zh-calendar.png)

截图来自 2026-12-20 版，点击图片可查看原图。网页按需手动更新，只需四个静态文件，无需账号、API 密钥、后台采集服务或数据库。

## 本地运行

需要 Node.js 22.13 或更高版本和 npm。在项目根目录运行

```sh
npm ci --ignore-scripts
npm run build
npm start
```

默认地址为[中文首页](http://127.0.0.1:4318/?lang=zh)和[英文首页](http://127.0.0.1:4318/?lang=en)。仅监听本机。端口冲突时以命令输出为准。

| 命令 | 用途 |
| --- | --- |
| `npm start` | 后台启动。重复执行会复用本项目的服务。 |
| `npm run status` | 查看实际地址并比对四个静态文件。 |
| `npm run restart` | 重新构建后加载新内容，保留原端口。 |
| `npm run restart -- 4400` | 指定空闲端口。 |
| `npm stop` | 只停止当前副本的服务。 |

关闭 Agent 会话后服务继续运行，重启电脑后需重新启动。使用静态主机时只部署 dist 中的四个文件。

## 阅读与检索

**2026-12-20** 版收录 **1,028 条信息**，另有 **195 份模型档案**。统计包含已结束的活动。实际申请前请核对主办方最新通知。

| 栏目 | 可以查什么 |
| --- | --- |
| [AI 资讯 · 716 条](http://127.0.0.1:4318/?lang=zh#news) | 检索标题、摘要和补充说明，按主题、机构、日期筛选，区分原始发布时间、收录时间和修订记录。 |
| [竞赛 · 279 项](http://127.0.0.1:4318/?lang=zh#competitions) | 查看参赛资格、组队要求、线上或线下形式、地点与奖励，分别跟踪报名、交件和决赛时间。 |
| [机会 · 33 项](http://127.0.0.1:4318/?lang=zh#opportunities) | 按项目类型和适用人群筛选，核对地区、申请周期、权益及是否滚动开放。 |
| [模型 · 195 份](http://127.0.0.1:4318/?lang=zh#models) | 查具体版本、关联资讯、调用方式和权重许可，按自己输入的单价估算费用。 |

- 按 **⌘K**、**Ctrl+K** 或 **/** 跨栏目搜索。尝试搜索 **Nano Banana 3**，分别查看托管模型和 DemoLab 示例项目的使用条件。
- 首次访问时，首页显示截至版本日期的近七天内容。再次访问时，新增、补录和修订分别展示，未读完的内容会保留。
- 英文详情页可切回中文核对。活动详情中缺少证据的字段标为“待核实”。精确到时刻的截止时间统一按北京时间显示。日历只导出已确认且尚未到期的报名或申请截止时间。
- 阅读进度、关注、收藏和人群偏好保存在当前浏览器的站点存储中，清除站点数据即可重置。阅读器没有接入行为统计。打开来源会访问第三方网站，安装依赖会连接软件包仓库。

## 使用渠道与 Skill 更新

1. 从[资讯渠道](CHANNELS.md)查找厂商公告、模型仓库、主办方规则和申请入口。以下命令离线列出当前版本的来源域名，也能按栏目、域名查看具体链接。

   ```sh
   npm run --silent channels
   npm run --silent channels -- competition
   npm run --silent channels -- news openai.com
   ```

2. 将[更新 Skill](skills/update-ai-alley/SKILL.md)交给能联网检索的编程助手，或按文件中的步骤手工维护。启动网页不会自动采集信息。可以直接使用下面的提示词。

   > 帮我更新资讯

3. 全站更新前运行 `npm run review -- begin`，至少回查 14 天。在 [catalog.json](catalog.json) 中核对版本、日期并查重，依据事实独立撰写中英文内容。在 [model-copy.ts](model-copy.ts) 维护英文模型说明。只为核查通过的变更更新 [rights.json](rights.json)。仅补译时保留原条目标识和阅读进度。
4. 按 Skill 填写四栏核查记录，再运行 `npm run review -- check`。检查会对比实际条目，零变更要写明依据，来源不足或存在缺口时标记部分完成。核查记录和服务状态只保存在本机 `.alley/`，每次 begin 会开启新一轮。完成以下验证后运行 `npm run restart` 和 `npm run status`。

```sh
npm run check
npm test
node validate.mjs
npm run build
node validate.mjs --dist
```

在完整且已提交的 Git 发布仓库运行 `node audit.mjs --require-commit --require-dist`。发布检查要求使用维护者的 GitHub 隐私邮箱和账号和 UTC 时间。附加 `--local-only` 可检查本地身份、远程地址、引用日志和不可达对象。附加 `--stdin` 可逐行输入需要额外排查的个人信息。源码压缩包不含 Git 历史，Git 专项检查需在完整仓库执行。

## 许可与分发

程序代码采用 [MIT 许可](LICENSE)。整理的资讯、译文和链接指向的第三方材料有各自的权利边界。[来源登记](rights.json) 记录出处、收录依据和内容摘要值。摘要值只能校验内容是否变化。再次分发前请阅读[分发说明](NOTICE.md)，或换用有权发布的自有内容。

当前版本不提供论文栏目、第三方排名、跑分表、供应商价目表、来源全文或附件。静态包已将依赖许可写入 JavaScript 文件，部署有权发布的版本时请保留这些声明。
