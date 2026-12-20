# AI Alley

[简体中文](README.zh-CN.md) · [Agent quickstart](#agent-quickstart) · [Source guide](CHANNELS.md) · [Update Skill](skills/update-ai-alley/SKILL.md) · [Distribution notices](NOTICE.md)

AI Alley brings AI news, model profiles, competitions and opportunities into one bilingual reader. Use the [source guide](CHANNELS.md) and [update Skill](skills/update-ai-alley/SKILL.md) to find announcements, verify the details and publish your own collection.

[![Home shows new stories, revisions and backfills beside upcoming deadlines and a featured model](docs/screenshots/en-home.png)](docs/screenshots/en-home.png)

**Pick up where you left off.** Home separates new stories from corrections and older additions. Select a day in the chart to narrow the feed, or open an upcoming deadline from the sidebar.

## Agent quickstart

Paste **this GitHub repository’s URL** into a coding agent with network, local file and terminal access. Add this one sentence to the same message. No manual download or terminal commands required.

```text
https://github.com/szxiulin/AI-Alley
Install this for me.
```

The agent clones the repository, installs dependencies, builds the site and starts a local preview. It returns links to both languages. The bundled [update Skill](skills/update-ai-alley/SKILL.md) works directly from the project without a global install.

**Start a fresh session** in the cloned AI-Alley root and say “Update AI Alley”. Agents that read [AGENTS.md](AGENTS.md) follow the bundled [Skill](skills/update-ai-alley/SKILL.md) to review news, models, competitions and opportunities. For other tools specify the Skill path directly. Installation alone displays the included edition.

<details>
<summary>Installation and update instructions for agents</summary>

When the user provides this repository URL and asks for installation, carry out the following steps.

1. Check for Git, Node.js 22.13 or later and npm. If a prerequisite is missing, identify it and explain how to install it on this system.
2. Set `REPO_URL` to the GitHub repository root URL supplied by the user. Run `git clone "$REPO_URL" AI-Alley` and enter `AI-Alley`. Reuse an existing checkout of the same repository and preserve local edits. Choose an unused directory if another project occupies that name.
3. In the root containing `package.json` and `catalog.json`, run `npm ci --ignore-scripts` and `npm run build`. On repeat installations, reuse dependencies if they match the lockfile.
4. Read [CHANNELS.md](CHANNELS.md) and [skills/update-ai-alley/SKILL.md](skills/update-ai-alley/SKILL.md). Run `npm run --silent channels` to verify the source index. For subsequent content refresh requests, read and follow that Skill from the project root.
5. Run `npm start` to launch the detached background preview. After the command exits, run `npm run status` separately. If port 4318 is busy the launcher chooses a free port. Use the URLs it reports. Do not run serve.mjs directly or reuse another checkout’s service.
6. Verify `/?lang=en`, `/?lang=zh` and `/catalog.json`. Return complete URLs with the actual port, the checkout location and stop and restart instructions. Preserve the included edition during setup. Do not schedule collection, publish or push.

</details>

## From a headline to a decision

| Expand a story | Check team rules | Review a grant |
| --- | --- | --- |
| [![Mobile news filters with a story expanded](docs/screenshots/en-news.png)](docs/screenshots/en-news.png) | [![Dark Factory registration and submission deadline, team size and location](docs/screenshots/en-contest.png)](docs/screenshots/en-contest.png) | [![Microsoft research funding in dark mode with region, application cycle and benefits](docs/screenshots/en-opportunity.png)](docs/screenshots/en-opportunity.png) |

### Follow a release to its model

Select a model linked below a story. The Nano Banana 3 profile puts access options, weight availability and related announcements together. Enter your own rate to estimate usage costs.

[![Nano Banana 3 model profile with a cost calculator, related stories and release history](docs/screenshots/en-model.png)](docs/screenshots/en-model.png)

### Find competitions by deadline

Filter by year, eligibility or format, then switch to the calendar. Select a numbered date to see which registrations close that day, or export upcoming deadlines to your own calendar.

[![Competition calendar with seven-day and thirty-day counts, filters and a registration date export](docs/screenshots/en-calendar.png)](docs/screenshots/en-calendar.png)

Screenshots show the 2026-12-20 edition. Select an image for a closer look. Updates are manual. The reader runs as four static files without an account, API key, background collector or database.

## Run locally

Use Node.js 22.13 or later and npm. From the project root, run

```sh
npm ci --ignore-scripts
npm run build
npm start
```

Default links are [English](http://127.0.0.1:4318/?lang=en) and [简体中文](http://127.0.0.1:4318/?lang=zh). The service listens on loopback only. Use the printed links if the port changes.

| Command | Action |
| --- | --- |
| `npm start` | Start in the background or reuse this checkout’s preview. |
| `npm run status` | Print live URLs and compare all four served files with the build. |
| `npm run restart` | Load a new build and retain the port. |
| `npm run restart -- 4400` | Select a specific free port. |
| `npm stop` | Stop only this checkout’s service. |

The service survives closing the agent session. Start it again after reboot. On static hosting serve only the four files in dist.

## Read the collection

The **2026-12-20** edition contains **1,028 entries** and **195 model profiles**. Counts include archived events. Check the organizer's current rules before applying.

| Section | What you can do |
| --- | --- |
| [News · 716](http://127.0.0.1:4318/?lang=en#news) | Search stories and expanded notes. Filter by topic, organization and date. Compare the publication date with the date an older item entered the collection. |
| [Competitions · 279](http://127.0.0.1:4318/?lang=en#competitions) | Check eligibility, team requirements, format, venue and awards. Track registration, submission and finals separately. |
| [Opportunities · 33](http://127.0.0.1:4318/?lang=en#opportunities) | Filter by program and audience. Compare regions, application cycles, benefits and rolling calls. |
| [Models · 195](http://127.0.0.1:4318/?lang=en#models) | Find a specific version, related announcements, access routes and weight terms. Estimate costs with rates you enter. |

- Press **⌘K**, **Ctrl+K** or **/** to search across sections. Try **Nano Banana 3** and compare the hosted model with the separate DemoLab example.
- On the first visit, Home covers the seven days ending on the edition date. Return visits distinguish new stories, older additions and corrections. Unfinished reading carries over.
- English detail pages can switch back to the Chinese record. Missing event facts are marked unconfirmed. Timed deadlines use Beijing time (UTC+8). Calendar exports include confirmed upcoming registration or application deadlines.
- Bookmarks, follows, audience choices and reading state stay in this browser for the current origin. Clear site data to reset them. The reader uses no analytics. Opening a source contacts its publisher. Installing dependencies contacts the package registry.

## Maintain an edition

1. Start with the [source guide](CHANNELS.md). List the current edition's source hosts or inspect a particular host offline.

   ```sh
   npm run --silent channels
   npm run --silent channels -- competition
   npm run --silent channels -- news openai.com
   ```

2. Give a coding assistant with web access the [Update Skill](skills/update-ai-alley/SKILL.md), or follow it manually. The Skill is a written workflow. Starting the site does not run it. A sample request follows.

   > Update AI Alley

3. Before a full review run `npm run review -- begin` and cover at least 14 days. Reconcile versions, dates and duplicates in [catalog.json](catalog.json). Write original notes in both languages. Maintain English model descriptions in [model-copy.ts](model-copy.ts). Update [rights.json](rights.json) for reviewed changes only. Preserve IDs and reading progress when adding translations.
4. Follow the Skill to document all four sections, then run `npm run review -- check`. It compares actual records and requires reasons for zero changes. Missing evidence or gaps mean partial coverage. Review and service state stay in local `.alley/`. Each begin starts a new review. After the checks below run `npm run restart` and `npm run status`.

```sh
npm run check
npm test
node validate.mjs
npm run build
node validate.mjs --dist
```

For a clean, complete Git release checkout, run `node audit.mjs --require-commit --require-dist`. This release audit expects the maintainer’s GitHub noreply identity and UTC timestamps. Add `--local-only` to check local identity, remotes, reflogs and unreachable objects. Use `--stdin` for extra private terms, one per line. The source ZIP excludes Git history, so run the Git audit in a checkout.

## What can be reused

[MIT](LICENSE) covers the software. The editorial catalog, translations and linked third-party materials have separate rights. The [register](rights.json) tracks sources, inclusion decisions and hashes. A matching hash verifies content integrity only. Review [NOTICE.md](NOTICE.md) before redistribution or replace the edition with material you can publish.

The edition excludes a paper feed, third-party rankings, score tables, provider rate sheets, source articles and attachments. The site bundles software notices with the JavaScript. Keep those notices when deploying an authorized edition.
