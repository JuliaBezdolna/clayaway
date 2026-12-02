// 3D animations of glossary terms (step by step, ClayArena shooter, real clay flight from the game physics).
// Source: the ClayArenaPromo project (src/glossary/*3d.js, three.js), exported here by its scripts/export_clayaway.mjs into
// docs/shared/3d/ (built JS, CSS, models, recorded voice, i18n/<lang>.json, blocks.json + blocks-<lang>.json). Do not edit
// docs/shared/3d/ by hand.
// This script puts the 3D block of each term into its glossary page in every language that has a blocks file:
// uk — docs/glossary/<id>/index.html (blocks.json), other languages — docs/<lang>/glossary/<id>/index.html (blocks-<lang>.json,
// since 02.12.2026). The scene texts follow <html lang> (i18n/<lang>.json); the recorded voice is Ukrainian, so the scenes are
// silent in the other languages.
// The block goes where the 2D animation was (<div data-clay-term>), or before «Детально» (uk). The 3D replaces the 2D animation
// of docs/shared/sims.js on these pages (owner's decision, 23.11.2026): strip2d() takes out the 2D (its old heading «Спробуйте
// самі», the <div data-clay-term> and the animation scripts; speak.js stays for the 🔊 button, glossary-search.js loads
// terms.js itself). A language without its blocks file keeps the 2D animation.
// Idempotent: a page that already has the block (class="l3") gets it refreshed in place. build_seo.mjs calls it at the end;
// it can also run alone:  bun scripts/build_glossary3d.mjs   (or node)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";

const DOCS = resolve(import.meta.dirname, "../docs");
const D3 = `${DOCS}/shared/3d`;
const LANGS = ["uk", "en", "de", "fr", "it", "pt", "pl", "cs", "hu", "fi", "lt"];
const strip2d = (h, rel) => h
  .replace(/<h2>Спробуйте самі<\/h2>\r?\n?/, "")
  .replace(/<div data-clay-term="[^"]*"[^>]*><\/div>\r?\n?/, "")
  .replace(/<script src="[^"]*shared\/terms\.js"><\/script><script src="[^"]*shared\/sims-text-[a-z]{2}\.js"><\/script><script src="[^"]*shared\/sims\.min\.js"><\/script><script>ClaySims\.auto\(\)<\/script>/,
    `<script src="${rel}speak.js" defer></script>`);
export function buildGlossary3d() {
  if (!existsSync(`${D3}/blocks.json`)) { console.log("glossary 3D: no docs/shared/3d/blocks.json, skipped"); return 0; }
  // ?v=<hash>: the export keeps the entry names (assets/call3d.js, glossary3d.css), so without it browsers keep the old copy
  const ver = (p) => createHash("sha1").update(readFileSync(`${D3}/${p}`)).digest("hex").slice(0, 8);
  let n = 0; const done = [];
  for (const lang of LANGS) {
    const bf = `${D3}/${lang === "uk" ? "blocks.json" : `blocks-${lang}.json`}`;
    if (!existsSync(bf)) continue;
    const blocks = JSON.parse(readFileSync(bf, "utf8"));
    const dir = lang === "uk" ? `${DOCS}/glossary` : `${DOCS}/${lang}/glossary`;
    const up = lang === "uk" ? "../../" : "../../../";
    const rel = `${up}shared/3d/`;
    const css = `<link rel="stylesheet" href="${rel}glossary3d.css?v=${ver("glossary3d.css")}">`;
    for (const [id, b] of Object.entries(blocks)) {
      const f = `${dir}/${id}/index.html`;
      if (!existsSync(f)) { console.log(`WARNING: glossary 3D: no ${lang} page for ${id}`); continue; }
      let h = readFileSync(f, "utf8");
      if (h.includes('http-equiv="refresh"')) continue;
      const head = b.head || "<h2>Подивіться в 3D</h2>";
      const block = b.html + `\n<script type="module" src="${rel}${b.script}?v=${ver(b.script)}"></script>\n`;
      const h0 = h;
      if (h.includes('class="l3"')) {   // already there: refresh it in place when the export changed it
        h = h.replace(/<link rel="stylesheet" href="[^"]*shared\/3d\/glossary3d\.css[^"]*">/, css);
        const a = h.indexOf(head), m = a < 0 ? null : h.slice(a).match(/<script type="module" src="[^"]*shared\/3d\/[^"]*"><\/script>\n/);
        if (a < 0 || !m) { console.log(`WARNING: glossary 3D: broken block on ${lang}/${id}`); continue; }
        h = h.slice(0, a) + block + h.slice(a + m.index + m[0].length);
      } else {
        const sim = h.search(/<div data-clay-term="/);
        if (sim >= 0) h = h.slice(0, sim) + block + h.slice(sim);   // the 2D animation follows «Що це»: the 3D takes its place
        else if (lang === "uk" && h.includes("<h2>Детально</h2>")) h = h.replace("<h2>Детально</h2>", block + "<h2>Детально</h2>");
        else { console.log(`WARNING: glossary 3D: no place for the block on ${lang}/${id}`); continue; }
        if (!h.includes(css)) h = h.replace("</head>", `${css}\n</head>`);
      }
      h = strip2d(h, `${up}shared/`);
      if (h !== h0) { writeFileSync(f, h); n++; }
    }
    done.push(`${lang} ${Object.keys(blocks).length}`);
  }
  console.log(`glossary 3D: ${n} pages updated; terms with 3D per language: ${done.join(", ")}`);
  return n;
}
if (import.meta.main || process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) buildGlossary3d();
