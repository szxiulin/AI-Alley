import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reviewedScreenshot, allowedFile, contentRisks, commitRisks } from "./audit.mjs";

test("publication file types exclude local data, sensitive filenames and unlisted output", () => {
  for (const path of [
    ".env", ".env.local", "Credentials.ts", "cookies.mjs", "token.tsx", "form.key", "private.ts",
    "catalog.json.bak", "data/radar.sqlite", "../README.md", ".DS_Store", "uploads/1.png", "dist/bundle.js.map",
    "config/.gitconfig", "node_modules/package.json", "history.json", ".git/config", "local.js", "dist/raw.json",
    "dist/app.js.LEGAL.txt", "rules.test.ts","shadow.ts", "dotenv.ts", "env.mjs", "privateKey.ts", "key.ts", "jwt.mjs", "localstorage.ts", "id_ed25519.ts",
  ]) assert.equal(allowedFile(path), false);
  for (const path of [
    "catalog.json", "models.ts", "Reader.tsx", "rights.mjs", "audit.test.mjs", "dist/app.js",
    "rights.json", "README.zh-CN.md", "CHANNELS.md", "channels.mjs", ".github/workflows/check.yml",
  ]) assert.equal(allowedFile(path), true);
});

test("synthetic private markers are rejected without disclosing the match", () => {
  const markers = [
    ["local-path", "/" + "Users/" + "visitor"],
    ["local-path", "/" + "home/" + "visitor"],
    ["local-path", "C:" + "\\Users" + "\\visitor"],
    ["email", ["user", "test.invalid"].join("@")],
    ["phone", "139" + "00000000"],
    ["identity-number", "123456" + "20010101" + "123X"],
    ["local-network", "https://" + "192.168" + ".0.5"],
    ["url-userinfo", "https://" + "name:pass" + "@example"],
    ["sensitive-query", "?" + "signature" + "=placeholder"],
    ["credential-value", "password" + " = " + '"placeholder"'],
    ["private-fields", JSON.stringify({ rawText: "sample" })],
    ["source-map", "//" + "# sourceMapping" + "URL=map"],
    ["key-material", "ghp" + "_" + "x".repeat(25)],
    ["binary", "abc\0def"],
  ];
  for (const [name, marker] of markers) assert.deepEqual(contentRisks(marker), [name]);
});

test("case differences, escaped non-Latin text and encoded URL fragments are checked", () => {
  const term = "sample-user";
  for (const encoded of [term.toUpperCase(), "sample%2Duser", "sample\\x2duser", "sample\\u002duser"]) {
    assert.deepEqual(contentRisks(encoded, [term]), ["personal-term"]);
  }
  const han = "测试";
  assert.deepEqual(contentRisks(encodeURIComponent(han), [han]), ["personal-term"]);
  assert.deepEqual(contentRisks("\\u6d4b\\u8bd5", [han]), ["personal-term"]);
});

test("raw author, committer, full message and additional commit headers are checked", () => {
  const author = "szxiulin <193915239+szxiulin" + "@users.noreply.github.com> 1700000000 +0000";
  const raw = ["tree " + "e".repeat(40), "author " + author, "committer " + author, "", "Publish snapshot"].join("\n");
  assert.deepEqual(commitRisks(raw), []);
  assert.ok(commitRisks(raw + "\n\nCo-" + "authored-by: Example").includes("extra-author"));
  assert.ok(commitRisks(raw + "\n" + author).includes("email"));
  assert.ok(commitRisks(raw.replace("+0000","+0300")).includes("git-timezone"));
  for (const field of ["author", "committer"]) {
    assert.ok(commitRisks(raw.replace(field + " szxiulin", field + " Alias")).includes("git-identity"));
  }
  assert.ok(commitRisks(raw.replace("\n\n", "\ngpgsig test\n\n")).includes("extra-commit-metadata"));
  assert.ok(commitRisks(raw + "\n\nTest marker", ["marker"]).includes("personal-term"));
  assert.ok(contentRisks("p" + "contributors@example.invalid").includes("email"));
});

test("the scanner, its tests and normal lockfile integrity values do not trigger their own checks", () => {
  for (const file of ["./audit.mjs", "./audit.test.mjs"]) {
    assert.deepEqual(contentRisks(readFileSync(new URL(file, import.meta.url), "utf8")), []);
  }
  assert.deepEqual(contentRisks(JSON.stringify({ integrity: "sha512-" + "M".repeat(86) + "==" })), []);
  assert.deepEqual(contentRisks("https://example.org/home/article"), []);
});

test("notices retain the license text of each bundled dependency", () => {
  const normalize=s=>s.replace(/\s+/g," ").trim();
  const notice=normalize(readFileSync(new URL("./NOTICE.md",import.meta.url),"utf8"));
  for (const name of ["react","react-dom","scheduler","lucide-react"]) {
    const file=new URL("./node_modules/"+name+"/LICENSE",import.meta.url);
    const license=normalize(readFileSync(file,"utf8"));
    assert.ok(license.length>100 && notice.includes(license),name);
  }
});

test("each localized README uses only its reviewed screenshots", () => {
  for (const [lang,readme] of [["zh","README.zh-CN.md"],["en","README.md"]]) {
    const text=readFileSync(readme,"utf8");
    const names=["home","model","calendar","news","contest","opportunity"];
    for (const name of names) {
      const path="docs/screenshots/"+lang+"-"+name+".png";
      assert.ok(text.includes(path));
      assert.ok(allowedFile(path));
      const bytes=readFileSync(path);
      assert.ok(reviewedScreenshot(path,bytes));
      assert.equal(reviewedScreenshot(path,bytes.subarray(1)),false);
    }
    assert.equal(text.includes("docs/screenshots/"+(lang==="en"?"zh":"en")+"-"),false);
  }
  assert.equal(allowedFile("docs/screenshots/other.png"),false);
});
