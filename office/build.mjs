// node office/build.mjs <folder>: takes a fresh recording (made in the office's own repo with "node system/demo-law.ts <folder>") and puts it in public/.
import { createHash } from "node:crypto";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const from = process.argv[2], to = join(import.meta.dirname, "public"); if (!from) throw new Error("Say which folder the recording is in");
for (const d of ["assets", "papers"]) { rmSync(join(to, d), { recursive: true, force: true }); cpSync(join(from, d), join(to, d), { recursive: true }); }
cpSync(join(from, "answers.json"), join(to, "answers.json"));
const version = createHash("sha256").update(readFileSync(join(to, "answers.json"))).update(readFileSync(join(to, "demo.js"))).update(readFileSync(join(to, "demo.css"))).digest("hex").slice(0, 10);
const page = readFileSync(join(from, "live.html"), "utf8").replace("<title>The office</title>", `<title>Lex Synovate: the office, a demonstration</title><meta name="description" content="A demonstration of the Lex Synovate office. Every client is made up."><link rel="stylesheet" href="/demo.css?v=${version}"><script src="/demo.js?v=${version}"></script>`)
  .replace('<div id="root">', '<div id="demo" role="note"><p>A demonstration. The clients and matters are made up, and nothing you do here is saved.</p><label>You are <select></select></label><p id="demo-said" role="status"></p></div><div id="root">');
if (!page.includes("/demo.js") || !page.includes('id="demo"')) throw new Error("The office's page has changed shape, so this needs another look");
writeFileSync(join(to, "index.html"), page);
