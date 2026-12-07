const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&family=Instrument+Sans:wght@400;500;600&display=swap">`;

function head({ title, description, url, type = "website" }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<link rel="canonical" href="${esc(url)}">
${FONTS}
<link rel="stylesheet" href="site.css">
</head>`;
}

function topbar(config) {
  return `<div class="wrap"><header class="top">
  <a class="name" href="index.html">${esc(config.siteName)}</a>
  <nav><a href="index.html" aria-current="page">Tulisan</a><a href="${esc(config.worksUrl)}" target="_blank" rel="noopener">Works ↗</a></nav>
</header></div>`;
}

function footer(config) {
  return `<div class="wrap"><div class="foot">
  <span>Selain menulis, aku juga membuat website. <a href="${esc(config.worksUrl)}" target="_blank" rel="noopener">Lihat Works ↗</a></span>
  <span>${esc(config.email)}</span>
</div></div>`;
}

const WINDOW = `<svg class="window" viewBox="0 0 500 400" role="img" aria-label="Ilustrasi jendela kamar saat senja">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky1)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient>
<linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sun)" stop-opacity=".45"/><stop offset="1" stop-color="var(--sun)" stop-opacity="0"/></linearGradient>
<clipPath id="pane"><rect x="70" y="30" width="360" height="250" rx="120" ry="120"/></clipPath>
</defs>
<g clip-path="url(#pane)">
<rect x="70" y="30" width="360" height="250" fill="url(#sky)"/>
<circle cx="300" cy="190" r="46" fill="var(--sun)"/>
<path d="M60 230 Q160 170 260 215 T450 200 V290 H60Z" fill="var(--hill1)"/>
<path d="M60 260 Q180 215 300 250 T450 240 V290 H60Z" fill="var(--hill2)"/>
</g>
<rect x="70" y="30" width="360" height="250" rx="120" ry="120" fill="none" stroke="var(--frame)" stroke-width="10"/>
<line x1="250" y1="34" x2="250" y2="278" stroke="var(--frame)" stroke-width="6"/>
<line x1="74" y1="170" x2="426" y2="170" stroke="var(--frame)" stroke-width="6"/>
<rect x="40" y="280" width="420" height="16" rx="4" fill="var(--frame)"/>
<path d="M70 296 H430 L470 400 H30Z" fill="url(#glow)"/>
<g transform="translate(110 238)"><rect x="0" y="22" width="34" height="20" rx="4" fill="var(--rose)"/>
<path d="M17 24 C 4 10, 2 -2, 8 -10 M17 24 C 22 6, 30 -2, 36 -4 M17 24 C 14 8, 18 -6, 22 -14" stroke="var(--frame)" stroke-width="3" fill="none" stroke-linecap="round"/></g>
<g transform="translate(330 252)"><rect x="0" y="6" width="30" height="22" rx="5" fill="var(--bg)" stroke="var(--frame)" stroke-width="3"/>
<path d="M30 12 q10 0 10 8 t-10 6" fill="none" stroke="var(--frame)" stroke-width="3"/>
<path d="M9 0 q-4 -8 2 -14 M19 0 q-4 -8 2 -14" stroke="var(--muted)" stroke-width="2" fill="none" stroke-linecap="round"/></g>
<g transform="translate(190 330) rotate(-6)"><rect width="120" height="56" rx="3" fill="var(--bg)" stroke="var(--frame)" stroke-width="3"/>
<line x1="60" y1="2" x2="60" y2="54" stroke="var(--frame)" stroke-width="2"/>
<g stroke="var(--muted)" stroke-width="2"><line x1="10" y1="16" x2="50" y2="16"/><line x1="10" y1="26" x2="46" y2="26"/><line x1="10" y1="36" x2="50" y2="36"/><line x1="70" y1="16" x2="110" y2="16"/><line x1="70" y1="26" x2="100" y2="26"/></g></g>
</svg>`;

const epsLabel = (p) => (p.seriesKey && p.eps ? ` · Eps ${p.eps}` : "");

export function homePage({ config, posts, cats, featured }) {
  const years = [...new Set(posts.map((p) => p.year))];
  const list = years.map((y) => `<div class="year" data-year>
  <h3>${esc(y)}</h3>
  <div class="posts">${posts.filter((p) => p.year === y).map((p) => `
    <a class="post" href="${esc(p.slug)}.html" data-cat="${esc(p.category)}"><h4>${esc(p.title)}</h4><span class="when">${esc(p.dateShort)}</span><span class="cat">${esc(p.category)}${esc(epsLabel(p))}</span><p>${esc(p.excerpt)}</p></a>`).join("")}
  </div>
</div>`).join("\n");

  return `${head({ title: config.siteTitle, description: config.intro, url: config.siteUrl })}
<body>
${topbar(config)}
<main class="wrap">
  <section class="intro">
    <div><h1>${esc(config.headline)}</h1><p>${esc(config.intro)}</p></div>
    ${WINDOW}
  </section>
  ${featured ? `<a class="featured" href="${esc(featured.slug)}.html">
    <div><span class="lbl">Tulisan pilihan · ${esc(featured.category)}</span><h2>${esc(featured.title)}</h2><p class="meta">${esc(featured.dateLong)} · ${featured.minutes} menit baca</p></div>
    <p>${esc(featured.excerpt)}</p>
  </a>` : ""}
  <section class="archive" aria-labelledby="arsip">
    <div class="ahead">
      <h2 id="arsip">Semua tulisan</h2>
      <div class="chips" role="group" aria-label="Filter kategori">
        ${["Semua", ...cats].map((c, i) => `<button class="chip" type="button" aria-pressed="${i === 0}" data-c="${esc(c)}">${esc(c)}</button>`).join("")}
      </div>
    </div>
    ${posts.length ? list : `<p class="empty">Belum ada tulisan yang terbit. Ubah status di Sheet menjadi "published" untuk menampilkannya.</p>`}
    <p class="empty" id="none" hidden>Belum ada tulisan di kategori ini.</p>
  </section>
</main>
${footer(config)}
<script>
{
const chips=document.querySelectorAll(".chip"),none=document.getElementById("none");
chips.forEach(b=>b.addEventListener("click",()=>{
  const c=b.dataset.c;let shown=0;
  chips.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  document.querySelectorAll(".post").forEach(p=>{const on=c==="Semua"||p.dataset.cat===c;p.hidden=!on;if(on)shown++});
  document.querySelectorAll("[data-year]").forEach(y=>{y.hidden=!y.querySelector(".post:not([hidden])")});
  none.hidden=shown>0;
}));
}
</script>
</body>
</html>`;
}

export function postPage({ config, post: p, seriesList, related }) {
  const url = `${config.siteUrl}${p.slug}.html`;
  const idx = seriesList ? seriesList.indexOf(p) : -1;
  const next = idx >= 0 ? seriesList[idx + 1] : null;
  const seriesBox = seriesList && seriesList.length > 1 ? `<section class="series" aria-label="Daftar episode">
    <h2>${esc(p.seriesKey)}</h2>
    <ol>${seriesList.map((s) => s === p
      ? `<li><span><b>Eps ${esc(s.eps ?? "?")}</b>${esc(s.title)}</span></li>`
      : `<li><a href="${esc(s.slug)}.html"><b>Eps ${esc(s.eps ?? "?")}</b>${esc(s.title)}</a></li>`).join("")}</ol>
    ${next ? `<a class="nextep" href="${esc(next.slug)}.html">Lanjut ke Eps ${esc(next.eps ?? "")} →</a>` : ""}
  </section>` : "";
  const wa = `https://wa.me/?text=${encodeURIComponent(`${p.title} — ${url}`)}`;

  return `${head({ title: `${p.title} · ${config.siteTitle}`, description: p.excerpt, url, type: "article" })}
<body>
<div class="progress" id="progress"></div>
${topbar(config)}
<main>
<article class="read">
  <a class="back" href="index.html">← Semua tulisan</a>
  <span class="lbl">${esc(p.category)}${esc(epsLabel(p))}</span>
  <h1>${esc(p.title)}</h1>
  <div class="meta"><span>${esc(p.dateLong)}</span><span>${p.minutes} menit baca</span></div>
  <div class="body">
${p.html}
  </div>
  <p class="end" aria-hidden="true">· · ·</p>
  ${seriesBox}
  <div class="share">
    <a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Bagikan ke WhatsApp</a>
    <button class="btn" type="button" id="copy" data-url="${esc(url)}">Salin link</button>
  </div>
  ${related.length ? `<section class="more"><h2>Tulisan lainnya</h2><div class="cards">${related.map((r) => `
    <a class="card" href="${esc(r.slug)}.html"><span>${esc(r.category)}${esc(epsLabel(r))}</span><h4>${esc(r.title)}</h4><p>${esc(r.excerpt)}</p></a>`).join("")}
  </div></section>` : ""}
</article>
</main>
${footer(config)}
<script>
{
const bar=document.getElementById("progress");
addEventListener("scroll",()=>{const h=document.documentElement.scrollHeight-innerHeight;bar.style.width=(h>0?Math.min(100,scrollY/h*100):0)+"%"},{passive:true});
const copy=document.getElementById("copy");
copy.addEventListener("click",()=>{
  const url=copy.dataset.url,ok=()=>{copy.textContent="Link tersalin";setTimeout(()=>copy.textContent="Salin link",1600)};
  try{navigator.clipboard.writeText(url).then(ok,()=>{copy.textContent=url})}catch(e){copy.textContent=url}
});
}
</script>
</body>
</html>`;
}

export function notFoundPage({ config }) {
  return `${head({ title: `Halaman tidak ditemukan · ${config.siteTitle}`, description: config.intro, url: config.siteUrl })}
<body>
${topbar(config)}
<main class="read"><h1>Halaman ini tidak ada.</h1><p class="empty">Mungkin tulisannya sudah dipindah atau judulnya berubah. <a href="index.html">Kembali ke semua tulisan</a>.</p></main>
${footer(config)}
</body>
</html>`;
}
