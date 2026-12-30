// Validates filaments.js, settings.js and hu.js. Usage: node check.mjs [--links]   (--links also HTTP-checks every reference URL)
import { readFileSync } from "node:fs";
import vm from "node:vm";

const ctx = { window: {} };
for (const f of ["filaments.js", "settings.js", "hu.js"]) vm.runInNewContext(readFileSync(new URL(`./${f}`, import.meta.url), "utf8"), ctx, { filename: f });
const { FILAMENTS, GENERAL_REFS, SETTINGS, SETTING_GROUPS, HU } = ctx.window;
const errors = [];
const err = (id, m) => errors.push(`${id}: ${m}`);
const str = (v) => typeof v === "string" && v.length > 0;
const FITS = ["yes", "enclosed", "partial", "unlisted", "no"];
const AMS = ["yes", "no-lite", "no", "partial", "unlisted"];
const RATING_KEYS = ["ease", "strength", "toughness", "flexibility", "heat", "outdoor"];

// --- filaments ---
const ids = new Set();
for (const f of FILAMENTS) {
  const id = f.id ?? "(no id)";
  if (!/^[a-z0-9-]+$/.test(f.id ?? "")) err(id, "id must be lowercase-kebab");
  if (ids.has(f.id)) err(id, "duplicate id");
  ids.add(f.id);
  for (const k of ["name", "fullName", "category", "summary", "heatDeflectionC"]) if (!str(f[k])) err(id, `missing ${k}`);
  for (const k of RATING_KEYS) if (!Number.isInteger(f.ratings?.[k]) || f.ratings[k] < 1 || f.ratings[k] > 5) err(id, `ratings.${k} must be 1–5`);
  for (const k of ["nozzle", "bed", "speed"]) { const r = f.print?.[k]; if (!Array.isArray(r) || r.length !== 2 || !(r[0] <= r[1])) err(id, `print.${k} must be [min, max]`); }
  for (const k of ["enclosure", "dryBeforeUse", "hardenedNozzle"]) if (typeof f.print?.[k] !== "boolean") err(id, `print.${k} must be boolean`);
  if (!str(f.print?.fan)) err(id, "print.fan must be string");
  if (typeof f.density !== "number") err(id, "density must be number");
  for (const k of ["tags", "uses", "pros", "cons", "tips", "refs"]) if (!Array.isArray(f[k]) || !f[k].length) err(id, `${k} must be non-empty array`);
  if (!FITS.includes(f.bambu?.fit)) err(id, `bambu.fit must be one of ${FITS}`);
  if (!AMS.includes(f.bambu?.ams)) err(id, `bambu.ams must be one of ${AMS}`);
  for (const k of ["profile", "plate", "note"]) if (!str(f.bambu?.[k])) err(id, `missing bambu.${k}`);

  // Hungarian overlay
  const h = HU.filaments[f.id];
  if (!h) { err(id, "missing HU.filaments entry"); continue; }
  for (const k of ["fullName", "summary", "fan", "heatDeflectionC"]) if (!str(h[k])) err(id, `HU missing ${k}`);
  for (const k of ["uses", "pros", "cons", "tips"]) if (h[k]?.length !== f[k]?.length) err(id, `HU ${k} has ${h[k]?.length} items, EN has ${f[k]?.length}`);
  for (const k of ["plate", "note"]) if (!str(h.bambu?.[k])) err(id, `HU missing bambu.${k}`);
  if (!HU.categories[f.category]) err(id, `HU.categories missing "${f.category}"`);
  for (const t of f.tags ?? []) if (!HU.tags[t]) err(id, `HU.tags missing "${t}"`);
}
for (const k of Object.keys(HU.filaments)) if (!ids.has(k)) err(k, "HU.filaments has unknown id");

// --- settings ---
const sids = new Set();
for (const s of SETTINGS) {
  const id = `setting ${s.id}`;
  if (!/^[a-z0-9-]+$/.test(s.id ?? "") || sids.has(s.id)) err(id, "id must be unique lowercase-kebab");
  sids.add(s.id);
  if (!SETTING_GROUPS.includes(s.group)) err(id, `unknown group "${s.group}"`);
  for (const k of ["name", "typical", "what", "tip", "bambu"]) if (!str(s[k])) err(id, `missing ${k}`);
  if (!Array.isArray(s.fixes) || !s.fixes.length) err(id, "fixes must be non-empty array");
  const h = HU.settings[s.id];
  if (!h) { err(id, "missing HU.settings entry"); continue; }
  for (const k of ["name", "typical", "what", "tip", "bambu"]) if (!str(h[k])) err(id, `HU missing ${k}`);
  for (const k of ["increase", "decrease"]) if (!!s[k] !== !!h[k]) err(id, `HU/EN mismatch on ${k}`);
  if (h.fixes?.length !== s.fixes?.length) err(id, `HU fixes has ${h.fixes?.length} items, EN has ${s.fixes?.length}`);
}
for (const k of Object.keys(HU.settings)) if (!sids.has(k)) err(k, "HU.settings has unknown id");
for (const g of SETTING_GROUPS) if (!str(HU.settingGroups[g])) err(g, "HU.settingGroups missing");

// --- references ---
const allRefs = [...GENERAL_REFS, ...FILAMENTS.flatMap((f) => f.refs ?? []), ...SETTINGS.flatMap((s) => s.refs ?? [])];
for (const r of allRefs) if (!r.label || !/^https:\/\//.test(r.url ?? "")) err("refs", `bad ref ${JSON.stringify(r)}`);

if (process.argv.includes("--links")) {
  const urls = [...new Set(allRefs.map((r) => r.url))];
  await Promise.all(urls.map(async (u) => {
    try { const res = await fetch(u, { redirect: "follow", headers: { "user-agent": "Mozilla/5.0" } }); if (!res.ok) err("link", `${res.status} ${u}`); }
    catch (e) { err("link", `${e.message} ${u}`); }
  }));
}

if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`OK: ${FILAMENTS.length} filaments, ${SETTINGS.length} settings, ${allRefs.length} references, Hungarian complete`);
