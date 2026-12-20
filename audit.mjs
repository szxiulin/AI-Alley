// Run from the public repository root. All output is aggregate, including errors.
import { execFileSync } from "node:child_process";
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { validateCatalog } from "./validate.mjs";
import { checkEdition, rightsCheck, digest } from "./rights.mjs";

const identity = "szxiulin <193915239+szxiulin" + "@users.noreply.github.com>";
const maxBytes = 16 * 1024 * 1024;
const allowedDirs = new Set(["docs", "docs/screenshots", ".github", ".github/workflows", "skills", "skills/update-ai-alley", "dist"]);
// Only reviewed page captures are allowed. Never exempt an image directory or extension.
const screenshots = new Map([
  ["docs/screenshots/en-calendar.png", "6fd0155a3e6efdfd72a0a8d06ae98714d6cbd36e44555973e8e49920ecc1b5eb"],
  ["docs/screenshots/en-contest.png", "652a82bdca35893c59c360d636525872eeef72cb27d8dc4859bfff59f3a957ef"],
  ["docs/screenshots/en-home.png", "d3e39358804c89a261b6ce20026923d81d1147cbad17ea943a4c936706dad216"],
  ["docs/screenshots/en-model.png", "d545f385f509450a79646796293bf887a88fae30c78ddc654f57494481bbf769"],
  ["docs/screenshots/en-news.png", "254c0ce2248be94aa2620cdbbe8c689972dbfd21b06fab66bbbce0d13c0e0638"],
  ["docs/screenshots/en-opportunity.png", "9ef5c1f832269b657b8032cfc1a6ca77780ffdf9d212d127a0fcf6815847711a"],
  ["docs/screenshots/zh-calendar.png", "2a53dad6712bda52786a403500d090a1849dfab8a2e3db4b9687c48810c5dcd1"],
  ["docs/screenshots/zh-contest.png", "43e824c20a56ef28efc60a0455f84b993c440ae63b7024db11756c6b8267bc4d"],
  ["docs/screenshots/zh-home.png", "6a99faee7dca9a1ffcfd5e28362ef99b269816ce20cd00342b871952c229e1c6"],
  ["docs/screenshots/zh-model.png", "60e1f600b762864e593a38470f0cb0f89d86d7a823aba57b8bd0a29d3070f091"],
  ["docs/screenshots/zh-news.png", "5a4e38652baaa9cdef58fe41138f011c263d22e273fcd5458f972bedf61db970"],
  ["docs/screenshots/zh-opportunity.png", "61455f8f96958df000717347af010aca833984ec871680ae93694eb9d0d41f3f"],
]);
export function reviewedScreenshot(path, bytes) {
  return screenshots.has(path) && screenshots.get(path) === digest(bytes);
}
const publicFiles = new Set([
  ...screenshots.keys(),
  "AGENTS.md", "preview.mjs", "local.mjs", "review.mjs", "review.test.mjs", ".gitignore", "LICENSE", "NOTICE.md", "CHANNELS.md", "channels.mjs", "README.md", "README.zh-CN.md", "index.html",
  "package.json", "package-lock.json", "tsconfig.json", "catalog.json",
  ".github/workflows/check.yml", "skills/update-ai-alley/SKILL.md",
  "dist/index.html", "dist/app.js", "dist/app.css", "dist/catalog.json", "rights.json",
  "Directory.tsx", "ModelBrowser.tsx", "Reader.tsx", "StoryList.tsx", "audit.mjs", "audit.test.mjs",
  "build.mjs", "catalog.test.ts", "digest.test.ts", "digest.ts", "main.tsx", "model-copy.ts",
  "models.css", "models.test.ts", "models.ts", "progress.ts", "reader.css", "rights.mjs",
  "serve.mjs", "types.ts", "validate.mjs", "validate.test.mjs", "watch.test.ts", "watch.ts",
]);

export function allowedFile(path) {
  if (/(?:secret|private|pass|cookie|credential|auth|env|token|key|session|cert|jwt|pwd|login|localstorage|id_(?:rsa|ed\d+)|\.pem|\.p12|\.pfx)/i.test(path)) return false;
  return publicFiles.has(path);
}

const patterns = {
  "local-path": /(?:\/(?:Users|private\/(?:tmp|var\/folders)|var\/folders)\/[^\s/]+|(?<![\w./-])\/home[/][^\s/]+|[a-z]:[\\/]+Users[\\/]+[^\s/\\]+|file:\/{3})/i,
  email: /[\w.+-]{1,100}@[\w-]+(?:\.[a-z0-9-]+)+\b/i,
  phone: /(?:^|[^\w])(?:\+?86[ -]?)?1[3-9]\d{9}(?!\w)/,
  "identity-number": /(?:^|[^\w])\d{6}(?:19|20)\d{2}[01]\d[0-3]\d{4}[\dx](?!\w)/i,
  "local-network": /https?:\/\/(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/i,
  "url-userinfo": /https?:\/\/[^\s/@'"<>]+@/i,
  "sensitive-query": /[?&](?:access_?token|key|api_?key|auth|token|signature|session(?:id)?|x-amz-signature|email|phone)=/i,
  "key-material": /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_|github_pat_|sk-(?:proj-)?|AKIA)[a-z0-9_-]{16,}\b/i,
  "credential-value": /(?:authorization|password|access[_-]?token|api[_-]?key|client[_-]?secret)["']?\s*[:=]\s*["'][^"'\s]{6,}/i,
  "private-fields": /["'](?:rawText|attachments|reader_state|readAt|savedAt|readerNote|source_key|localPath|backups?|reviewNote|editorial|sourceExcerpt|cookie|credentials|token|password|apiKey|privateKey)["']\s*:/i,
  "source-map": /\/\/[#@]\s*sourceMappingURL=|\/\*#\s*sourceMappingURL=/i,
};

// Normalize common URL, JSON and JavaScript escapes before checking bundled text.
function normalized(input) {
  return input.replace(/\\u([\da-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\x([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\\\//g, "/")
    .replace(/(?:%[\da-f]{2})+/gi, s => { try { return decodeURIComponent(s); } catch { return s; } })
    .normalize("NFKC");
}

export function contentRisks(text, terms = []) {
  const decoded = normalized(text);
  const risks = new Set();
  if (text.includes("\0")) risks.add("binary");
  for (const value of new Set([text, decoded])) {
    const body = value.replace(/(?<![\w.+-])contributors@example\.invalid(?![\w.-])/g, "");
    for (const [name, pattern] of Object.entries(patterns)) if (pattern.test(body)) risks.add(name);
    if (terms.length) {
      const lower = value.toLowerCase();
      if (terms.some(term => lower.includes(term))) risks.add("personal-term");
    }
  }
  return [...risks];
}

export function commitRisks(raw, terms = []) {
  const split = raw.indexOf("\n\n");
  if (split < 0) return ["malformed-commit"];
  const headers = raw.slice(0, split).split("\n");
  const sanitized = headers.map(line => line.replace(/^(author|committer) (.+) (\d+ [+-]\d{4})$/, (full, role, who, date) =>
    who === identity ? role + " " + date : full));
  const risks = contentRisks(sanitized.join("\n") + raw.slice(split), terms);
  if (/^co-authored-by:/im.test(raw.slice(split))) risks.push("extra-author");
  const expected = ["author", "committer"].every(key => {
    const lines = headers.filter(line => line.startsWith(key + " "));
    return lines.length === 1 && lines[0].replace(/ \d+ [+-]\d{4}$/, "") === key + " " + identity;
  });
  if (!expected) risks.push("git-identity");
  if (headers.some(h => /^(author|committer) /.test(h) && !/ \+0000$/.test(h))) risks.push("git-timezone");
  if (headers.some(line => !/^(?:tree|parent|author|committer) /.test(line))) risks.push("extra-commit-metadata");
  return risks;
}

function git(...args) {
  return execFileSync("git", ["--no-replace-objects", ...args], {
    stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, GIT_NO_LAZY_FETCH: "1", GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" },
  });
}
const utf8 = bytes => new TextDecoder("utf-8", { fatal: true }).decode(bytes);
const lines = (...args) => utf8(git(...args)).split("\n").filter(Boolean);
const records = (...args) => utf8(git(...args)).split("\0").filter(Boolean);

export function audit(options = {}, terms = []) {
  const issues = {};
  const report = (...risks) => {
    for (const risk of risks) issues[risk] = (issues[risk] ?? 0) + 1;
  };
  if (!lstatSync(".git").isDirectory() || utf8(git("rev-parse", "--show-prefix")).trim()) {
    throw new Error("Expected a standalone public repository");
  }
  const remotes = lines("remote").length;
  if (options.localOnly && remotes) report("remote-configured");
  if (options.localOnly) {
    if (lines("config","--local","--get","user.name")[0] !== "szxiulin" ||
        lines("config","--local","--get","user.email")[0] !== "193915239+szxiulin" + "@users.noreply.github.com") report("local-identity");
    if (lines("reflog","show","--all","--format=%gn <%ge>").some(who=>who!==identity)) report("reflog-identity");
    if (lines("fsck","--full","--no-reflogs","--unreachable","--no-progress").some(line=>line.startsWith("unreachable "))) report("unreachable-objects");
  }
  if (lines("rev-parse", "--is-shallow-repository")[0] !== "false") report("shallow-history");
  for (const ref of lines("for-each-ref", "--format=%(objecttype) %(refname)")) {
    report(...contentRisks(ref, terms));
    // No signed/annotated tags, stash, replacement refs, or refs directly targeting blobs or trees.
    if (!/^commit refs\/(?:heads|remotes|tags)\//.test(ref)) report("unexpected-ref");
  }

  const entries = new Map();
  const snapshots = [];
  const denied = new Set();
  function register(record, staged = false) {
    const pos = record.indexOf("\t");
    if (pos < 0) throw new Error("Malformed git entry");
    const path = record.slice(pos + 1);
    const [mode, typeOrHash, hashOrStage] = record.slice(0, pos).split(" ");
    const hash = staged ? typeOrHash : hashOrStage;
    if (!/^[a-f0-9]{40,64}$/.test(hash)) throw new Error("Invalid object id");
    report(...contentRisks(path, terms));
    if (!allowedFile(path) || !/^100(?:644|755)$/.test(mode) ||
        (staged ? hashOrStage !== "0" : typeOrHash !== "blob") || path.startsWith("dist/")) {
      denied.add(hash);
      report(staged ? "index-path-or-mode" : "history-path-or-mode");
    } else {
      entries.set(hash, path);
      if (["catalog.json","model-copy.ts","rights.json"].includes(path)) snapshots.at(-1).set(path,hash);
    }
  }
  snapshots.push(new Map());
  for (const record of records("ls-files", "--stage", "-z")) register(record, true);
  const commits = lines("rev-list", "--all", "--reflog");
  if (options.requireCommit && !commits.length) report("empty-history");
  for (const hash of commits) {
    snapshots.push(new Map());
    report(...commitRisks(utf8(git("cat-file", "commit", hash)), terms));
    for (const record of records("ls-tree", "-r", "-z", hash)) register(record);
  }
  // Only exact triples from previously reviewed history may use retired schemas.
  // Scan those blobs for disclosures too. Never exempt the index or working tree.
  const priorEditions = [
    ["0891bb77d00e8df06debd85e866646da034bbea15c776d4d183464edcd4747fd", "0c69f9f272c56ba39711c555b236fe1b0c0ce5b6f5feb979d164a800ad50481c", "e32831e8df1fd794a9c0f1d879caa02ca2d9fad639d6268ac3b58ab05089173f"],
    ["124cea8130838248dd9c965c537b844bfc15f9f0191d5ac33e9b19882c48914b", "75561c1db5245f70c92bde9401d18bf0261973b9e9342d44e7d4c43ecd09014e", "e32831e8df1fd794a9c0f1d879caa02ca2d9fad639d6268ac3b58ab05089173f"],
    ["a1b1df5eb26abab57bea84c389f1098b5ff81008895e8b3cce4114a9e0af0d54",
     "62f61a6059988d65b4b993169abc74da1880f50cd9262e0570a72895f43f652c",
     "8b15a59345cd944915fc27258f067c531bbe7eed4127c4ea5d7951c7d4e11ce1"],
    ["87815ad23a0c55379824006f1d72fe0fa4f0505bf2c12ad43b807acee68ee5ce",
     "750972c1680a8d77cfaa1b51024f9519d1e9f0a459ba6e8296d1fb69935b4dd0",
     "e32831e8df1fd794a9c0f1d879caa02ca2d9fad639d6268ac3b58ab05089173f"],
  ];
  const inspect = (path, bytes, fromDisk=false) => {
    if (screenshots.has(path)) {
      if (!reviewedScreenshot(path,bytes)) report("unreviewed-screenshot");
      return;
    }
    const body = utf8(bytes);
    report(...contentRisks(body, terms));
    if (path.endsWith(".json")) {
      const json = JSON.parse(body);
      if ((path === "catalog.json" || path === "dist/catalog.json") &&
          fromDisk && (!validateCatalog(json).ok || checkEdition(json).length)) {
        report("invalid-catalog");
      }
      if (path === "package-lock.json") {
        for (const dep of Object.values(json.packages ?? {})) {
          if (dep.resolved && !dep.resolved.startsWith("https://registry.npmjs.org/")) report("package-source");
        }
      }
    }
  };
  // Determine every historical filename first. A forbidden path is never opened,
  // even if its object was also committed under an allowed name.
  let blobs = 0;
  for (const [hash, path] of entries) {
    if (denied.has(hash)) continue;
    const size = Number(lines("cat-file", "-s", hash)[0]);
    if (!Number.isSafeInteger(size) || size > maxBytes) { report("large-object"); continue; }
    inspect(path, git("cat-file", "blob", hash));
    blobs++;
  }
  for (const files of snapshots) {
    if (!files.size && !commits.length) continue;
    if (files.size!==3 || [...files.values()].some(hash=>denied.has(hash))) {report("unreviewed-tree"); continue;}
    const read = path => git("cat-file","blob",files.get(path));
    if (files!==snapshots[0]) {
      const triple=["catalog.json","rights.json","model-copy.ts"].map(path=>digest(read(path)));
      if (priorEditions.some(known=>known.every((sha,i)=>triple[i]===sha))) continue;
    }
    const data=JSON.parse(utf8(read("catalog.json")));
    if(!validateCatalog(data).ok || rightsCheck(data,JSON.parse(utf8(read("rights.json"))),read("model-copy.ts")).length) report("unreviewed-data");
  }

  const files = new Set();
  function walk(dir = "") {
    for (const name of readdirSync(dir || ".", { encoding: "buffer" })) {
      const path = dir ? dir + "/" + utf8(name) : utf8(name);
      const stat = lstatSync(path);
      if (stat.isSymbolicLink()) { report("symlink"); continue; }
      if (stat.isDirectory() && (path === ".git" || path === "node_modules")) continue;
      if (stat.isDirectory() && path===".alley") {
        for(const name of readdirSync(path)){
          const entry=lstatSync(path+"/"+name);
          if(!["preview.json","baseline.json","review.json"].includes(name)||!entry.isFile()||entry.nlink!==1)
            report("unexpected-local-state");
        }
        continue;
      }
      report(...contentRisks(path, terms));
      if (stat.isDirectory() && allowedDirs.has(path)) { walk(path); continue; }
      if (!stat.isFile() || !allowedFile(path) || stat.nlink !== 1) { report("worktree-path-or-mode"); continue; }
      if (stat.size > maxBytes) { report("large-file"); continue; }
      const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
      try {
        const check = fstatSync(fd);
        if (stat.ino !== check.ino || stat.dev !== check.dev || !check.isFile()) throw new Error("File changed");
        inspect(path, readFileSync(fd), true);
        files.add(path);
      } finally { closeSync(fd); }
    }
  }
  walk();
  if (options.requireCommit && commits.length) {
    if (records("diff","--name-only","--no-ext-diff","--no-textconv","-z","HEAD","--").length ||
        records("diff","--cached","--name-only","--no-ext-diff","--no-textconv","-z","HEAD","--").length)
      report("uncommitted-changes");
    const tracked=new Set(records("ls-files","-z"));
    if ([...files].some(name=>!name.startsWith("dist/") && !tracked.has(name))) report("untracked-release-file");
  }
  const outputs = [...files].filter(name => name.startsWith("dist/"));
  if (options.requireDist || outputs.length) {
    for (const asset of ["index.html", "catalog.json", "app.js", "app.css"]) {
      if (!files.has("dist/" + asset)) report("missing-build-output");
    }
  }
  return { ok: !Object.keys(issues).length, commits: commits.length, blobs, remotes,
    files: files.size, outputs: outputs.length, terms: terms.length, issues };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const flags = new Set(process.argv.slice(2));
    if ([...flags].some(flag => !["--stdin", "--local-only", "--require-dist", "--require-commit"].includes(flag))) throw new Error();
    const terms = flags.has("--stdin")
      ? readFileSync(0, "utf8").split(/\r?\n/).map(term => normalized(term.trim()).toLowerCase()).filter(Boolean) : [];
    if (flags.has("--stdin") && !terms.length) throw new Error();
    const result = audit({ localOnly: flags.has("--local-only"), requireDist: flags.has("--require-dist"),
      requireCommit: flags.has("--require-commit") }, terms);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } catch {
    console.error("Audit incomplete. Check repository root, flags, Git access and UTF-8/JSON validity.");
    process.exitCode = 2;
  }
}
