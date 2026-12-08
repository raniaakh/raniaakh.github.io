// Ambil daftar tulisan dari Google Sheet (ekspor XLSX, supaya link smart chip ikut),
// ambil isi tiap Google Doc (ekspor HTML), lalu tulis halaman statis ke folder dist/.
import { mkdir, writeFile, copyFile, rm, readdir } from "node:fs/promises";
import XLSX from "xlsx";
import { parse } from "node-html-parser";
import config from "./config.mjs";
import { homePage, postPage, notFoundPage } from "./templates.mjs";

const OUT = new URL("./dist/", import.meta.url);

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function get(url, as = "text") {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`Gagal mengambil ${url} (HTTP ${res.status}). Pastikan aksesnya "Anyone with the link can view".`);
  return as === "buffer" ? Buffer.from(await res.arrayBuffer()) : res.text();
}

// ---------- Sheet ----------
function cellDate(cell) {
  if (!cell || cell.v === "" || cell.v == null) return null;
  if (typeof cell.v === "number") {
    // Nomor seri tanggal spreadsheet: hari sejak 30 Des 1899.
    const ms = Date.UTC(1899, 11, 30) + Math.round(cell.v * 86400000);
    const d = new Date(ms);
    return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate() };
  }
  const t = String(cell.v).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return { y: +m[1], m: +m[2] - 1, d: +m[3] };
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // anggap format M/D/YYYY bawaan Sheets
  if (m) return { y: +m[3], m: +m[1] - 1, d: +m[2] };
  return null;
}
const truthy = (v) => /^(y|ya|yes|true|1|v|✓|x)$/i.test(String(v ?? "").trim());

async function readSheet() {
  const buf = await get(`https://docs.google.com/spreadsheets/d/${config.sheetId}/export?format=xlsx`, "buffer");
  const wb = XLSX.read(buf);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const range = XLSX.utils.decode_range(ws["!ref"]);
  const col = {};
  for (let c = range.s.c; c <= range.e.c; c++) {
    const h = ws[XLSX.utils.encode_cell({ r: range.s.r, c })];
    if (h && h.v != null) col[String(h.v).trim().toLowerCase()] = c;
  }
  for (const need of ["title", "content", "category", "status"]) {
    if (!(need in col)) throw new Error(`Kolom "${need}" tidak ditemukan di baris pertama Sheet.`);
  }
  const at = (r, name) => (name in col ? ws[XLSX.utils.encode_cell({ r, c: col[name] })] : undefined);
  const rows = [];
  const allCats = [];
  for (let r = range.s.r + 1; r <= range.e.r; r++) {
    // Kategori dihitung dari semua baris, apa pun statusnya, supaya kategori yang belum terisi tetap terlihat.
    const cat = String(at(r, "category")?.v ?? "").trim();
    if (cat && !allCats.includes(cat)) allCats.push(cat);
    const title = String(at(r, "title")?.v ?? "").trim();
    const content = at(r, "content");
    const docUrl = content?.l?.Target || (String(content?.v ?? "").match(/https:\/\/docs\.google\.com\/document\/d\/[\w-]+/) || [])[0];
    if (!title || !docUrl) continue; // baris yang belum diisi lengkap dilewati
    rows.push({
      no: at(r, "no")?.v ?? r,
      title,
      docUrl,
      category: String(at(r, "category")?.v ?? "").trim() || "Lainnya",
      status: String(at(r, "status")?.v ?? "").trim().toLowerCase(),
      published: cellDate(at(r, "published_date")) || cellDate(at(r, "created_date")),
      featured: truthy(at(r, "is_featured")?.v),
      eps: Number(at(r, "eps")?.v) || null,
      series: String(at(r, "series")?.v ?? "").trim(),
      insight: String(at(r, "insight")?.v ?? "").trim()
    });
  }
  return { rows, allCats };
}

// ---------- Doc ----------
function styleMap(root) {
  const css = root.querySelectorAll("style").map((s) => s.text).join("\n");
  const map = {};
  for (const [, cls, body] of css.matchAll(/\.(c\d+)\{([^}]*)\}/g)) {
    map[cls] = {
      b: /font-weight:\s*(700|bold)/.test(body),
      i: /font-style:\s*italic/.test(body),
      u: /text-decoration:\s*underline/.test(body)
    };
  }
  return map;
}
function realHref(href) {
  try {
    const u = new URL(href);
    if (u.hostname === "www.google.com" && u.pathname === "/url") return u.searchParams.get("q") || href;
  } catch {}
  return href;
}
function inline(node, styles) {
  let out = "";
  for (const child of node.childNodes) {
    if (child.nodeType === 3) { out += esc(child.text); continue; }
    const tag = child.tagName?.toLowerCase();
    if (tag === "br") { out += "<br>"; continue; }
    if (tag === "img") continue; // gambar diambil terpisah oleh figures()
    let html = inline(child, styles);
    if (!html.trim()) { out += html; continue; }
    if (tag === "a" && child.getAttribute("href")) {
      html = `<a href="${esc(realHref(child.getAttribute("href")))}" target="_blank" rel="noopener">${html}</a>`;
    }
    const st = (child.getAttribute?.("class") || "").split(/\s+/).reduce((a, c) => {
      const s = styles[c]; if (s) { a.b ||= s.b; a.i ||= s.i; } return a;
    }, { b: false, i: false });
    if (st.i) html = `<em>${html}</em>`;
    if (st.b) html = `<strong>${html}</strong>`;
    out += html;
  }
  return out;
}
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Gambar di Doc disimpan sebagai file di dist/img/ (ditulis di akhir build).
const images = new Map();
function pngSize(buf) {
  return buf.length > 24 && buf.toString("ascii", 1, 4) === "PNG" ? { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) } : null;
}
async function figures(el, docId) {
  const out = [];
  for (const img of el.querySelectorAll("img")) {
    const src = img.getAttribute("src") || "";
    let buf, ext;
    const data = src.match(/^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/);
    if (data) { ext = data[1].replace("jpeg", "jpg"); buf = Buffer.from(data[2], "base64"); }
    else if (/^https?:/.test(src)) { buf = await get(src, "buffer"); ext = "png"; }
    else continue;
    const name = `img/${docId.slice(0, 10)}-${images.size + 1}.${ext}`;
    images.set(name, buf);
    const alt = (img.getAttribute("alt") || img.getAttribute("title") || "").trim();
    const size = pngSize(buf);
    const dims = size ? ` width="${size.w}" height="${size.h}"` : "";
    out.push(`<figure><img src="${name}" alt="${esc(alt)}"${dims} loading="lazy">${alt ? `<figcaption>${esc(alt)}</figcaption>` : ""}</figure>`);
  }
  return out;
}

// Penanda episode untuk serial yang ditulis dalam satu Doc:
// baris tanggal ("Selasa, 7 Mei 2019"), "Prolog"/"Epilog", atau Heading 1.
const HARI = "senin|selasa|rabu|kamis|jum.?at|sabtu|minggu|ahad";
const isMarker = (tag, text) =>
  tag === "h1" ||
  /^(prolog|prologue|epilog|epilogue)$/i.test(text) ||
  new RegExp(`^(${HARI}),?\\s+\\d{1,2}\\s+\\p{L}+\\s+\\d{4}\\.?$`, "iu").test(text);

const docCache = new Map();
async function readDoc(url, title) {
  const id = (url.match(/\/document\/d\/([\w-]+)/) || [])[1];
  if (!id) throw new Error(`Link Doc tidak dikenali: ${url}`);
  if (!docCache.has(id)) docCache.set(id, get(`https://docs.google.com/document/d/${id}/export?format=html`));
  const root = parse(await docCache.get(id));
  const styles = styleMap(root);
  // Tiap blok: { html, text, marker } — marker berisi teks penanda episode kalau blok ini penanda.
  const items = [];
  for (const el of root.querySelector("body")?.childNodes || []) {
    const tag = el.tagName?.toLowerCase();
    if (!tag) continue;
    if (tag === "p" || /^h[1-6]$/.test(tag)) {
      for (const f of await figures(el, id)) items.push({ html: f, text: "" });
      const text = el.text.replace(/\s+/g, " ").trim();
      if (!text) continue;
      if (!items.length && norm(text) === norm(title)) continue; // judul di baris pertama Doc
      const html = inline(el, styles).replace(/\s+/g, " ").trim();
      if (/^[-—–=_~*·.\s]{4,}$/.test(text)) { items.push({ html: `<p class="sep" aria-hidden="true">· · ·</p>`, text: "" }); continue; } // garis pemisah ketikan
      const marker = isMarker(tag, text) ? text : null;
      if (/^h[1-2]$/.test(tag)) items.push({ html: `<h2>${html}</h2>`, text, marker });
      else if (/^h/.test(tag)) items.push({ html: `<h3>${html}</h3>`, text, marker });
      else items.push({ html: `<p>${html}</p>`, text, marker });
    } else if (tag === "ul" || tag === "ol") {
      const lis = el.querySelectorAll("li").map((li) => inline(li, styles).trim()).filter(Boolean);
      if (lis.length) items.push({ html: `<${tag}>${lis.map((i) => `<li>${i}</li>`).join("")}</${tag}>`, text: el.text });
    } else if (tag === "hr") {
      items.push({ html: `<p class="sep" aria-hidden="true">· · ·</p>`, text: "" });
    }
  }
  return items;
}

// Pecah blok-blok Doc menjadi episode di tiap penanda. Teks sebelum penanda pertama ikut episode pertama.
function splitEpisodes(items) {
  const eps = [];
  for (const it of items) {
    if (it.marker) eps.push({ title: it.marker, items: [] });
    else if (eps.length) eps[eps.length - 1].items.push(it);
    else (eps.pre ||= []).push(it);
  }
  if (eps.length && eps.pre) eps[0].items.unshift(...eps.pre);
  return eps;
}

function summarize(items) {
  const blocks = items.map((i) => i.html);
  const texts = items.map((i) => i.text).filter(Boolean);
  const words = texts.join(" ").split(/\s+/).filter(Boolean).length;
  const first = texts[0] || "";
  const excerpt = first.length > 180 ? first.slice(0, 180).replace(/\s+\S*$/, "") + "…" : first;
  // Insight cadangan: frasa tebal/miring pertama yang cukup panjang, kalau kolom "insight" di Sheet kosong.
  const marked = blocks.join(" ").match(/<(strong|em)>(.*?)<\/\1>/g) || [];
  const plain = (h) => h.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
  const emphasis = marked.map(plain).find((t) => t.split(/\s+/).length >= 5) || "";
  const firstSentence = (first.match(/^.*?[.!?](\s|$)/) || [first])[0].trim();
  return { html: blocks.join("\n"), words, excerpt, autoInsight: emphasis ? emphasis.replace(/[.,;:]$/, "") + "." : firstSentence };
}

// ---------- Rakit ----------
function slugify(s) {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "tulisan";
}
const sortKey = (p) => (p.published ? p.published.y * 10000 + p.published.m * 100 + p.published.d : 0);

async function main() {
  const sheet = await readSheet();
  const rows = sheet.rows.filter((r) => r.status === "published");
  console.log(`Sheet: ${rows.length} baris berstatus published, kategori: ${sheet.allCats.join(", ")}.`);
  // Untuk mencoba satu Doc tanpa mengubah Sheet: PREVIEW_ROW='{"title":"...","docUrl":"...","category":"Serial"}'
  if (process.env.PREVIEW_ROW) {
    const extra = JSON.parse(process.env.PREVIEW_ROW);
    rows.push({ no: 999, status: "published", featured: false, eps: null, series: "", insight: "", published: null, ...extra });
  }
  const used = new Set();
  const posts = [];
  const add = (r, doc, extra) => {
    const seriesKey = extra.seriesKey ?? "";
    const eps = extra.eps ?? r.eps;
    let slug = seriesKey && eps ? `${slugify(seriesKey)}-eps-${eps}` : slugify(r.title);
    if (used.has(slug)) slug = `${slug}-${slugify(String(r.no))}`;
    used.add(slug);
    const p = r.published;
    posts.push({
      ...r, ...doc, ...extra, slug, eps,
      insight: extra.insight || doc.autoInsight,
      minutes: Math.max(1, Math.round(doc.words / config.wordsPerMinute)),
      dateLong: p ? `${p.d} ${BULAN[p.m]} ${p.y}` : "",
      dateShort: p ? `${p.d} ${BULAN[p.m].slice(0, 3)}` : "",
      year: p ? p.y : "Tanpa tanggal",
      seriesKey
    });
    console.log(`  ✓ ${slug}.html (${doc.words} kata)`);
  };
  for (const r of rows) {
    const items = await readDoc(r.docUrl, r.title);
    const isSerial = r.category.toLowerCase() === "serial";
    // Serial dalam satu Doc: baris Serial tanpa "eps" dipecah per penanda (tanggal, Prolog/Epilog, Heading 1).
    const parts = isSerial && !r.eps ? splitEpisodes(items) : [];
    if (parts.length > 1) {
      const seriesKey = r.series || r.title;
      parts.forEach((ep, i) => add({ ...r, title: ep.title }, summarize(ep.items), { seriesKey, eps: i + 1, seriesInsight: r.insight }));
      continue;
    }
    // Serial dikenali dari judulnya: baris Serial dengan judul sama = episode dari serial yang sama.
    add(r, summarize(items), { seriesKey: isSerial ? (r.series || r.title) : "", insight: r.insight });
  }
  posts.sort((a, b) => sortKey(b) - sortKey(a) || Number(b.no) - Number(a.no));

  // Serial: urutkan per nama serial berdasarkan eps.
  const series = {};
  for (const p of posts) if (p.seriesKey) (series[p.seriesKey] ||= []).push(p);
  for (const list of Object.values(series)) list.sort((a, b) => (a.eps ?? 999) - (b.eps ?? 999));

  const cats = [...new Set([...sheet.allCats, ...posts.map((p) => p.category)])]
    .sort((a, b) => ((i) => (i < 0 ? 99 : i))(config.categoryOrder.indexOf(a)) - ((i) => (i < 0 ? 99 : i))(config.categoryOrder.indexOf(b)));
  const featured = posts.find((p) => p.featured) || posts[0] || null;

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  await copyFile(new URL("./site.css", import.meta.url), new URL("site.css", OUT));
  await copyFile(new URL("./assets/rania.jpg", import.meta.url), new URL("rania.jpg", OUT));
  // File di folder static/ disalin apa adanya ke akar situs (mis. file verifikasi Google Search Console).
  for (const f of await readdir(new URL("./static/", import.meta.url))) await copyFile(new URL(`./static/${f}`, import.meta.url), new URL(f, OUT));
  if (images.size) await mkdir(new URL("img/", OUT), { recursive: true });
  for (const [name, buf] of images) await writeFile(new URL(name, OUT), buf);
  await writeFile(new URL("index.html", OUT), homePage({ config, posts, cats, featured, series }));
  await writeFile(new URL("404.html", OUT), notFoundPage({ config }));
  for (const p of posts) {
    const list = p.seriesKey ? series[p.seriesKey] : null;
    const related = posts
      .filter((o) => o !== p && !(list && list.includes(o)))
      .sort((a, b) => (b.category === p.category) - (a.category === p.category))
      .slice(0, 2);
    await writeFile(new URL(`${p.slug}.html`, OUT), postPage({ config, post: p, seriesList: list, related }));
  }
  const urls = ["", ...posts.map((p) => `${p.slug}.html`)].map((u) => `<url><loc>${config.siteUrl}${u}</loc></url>`).join("");
  await writeFile(new URL("sitemap.xml", OUT), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  // Versi teks polos sitemap, cadangan kalau Search Console sulit membaca versi XML.
  await writeFile(new URL("sitemap.txt", OUT), ["", ...posts.map((p) => `${p.slug}.html`)].map((u) => config.siteUrl + u).join("\n") + "\n");
  await writeFile(new URL(".nojekyll", OUT), "");
  console.log(`Selesai: ${posts.length} halaman tulisan di dist/.`);
}

main().catch((e) => { console.error(e.message); process.exit(1); });
