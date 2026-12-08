const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500;700&family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&family=JetBrains+Mono:wght@400;600&display=swap">`;

// Google Tag Manager: snippet resmi, supaya pemicu "All Pages" (event gtm.js) ikut jalan.
const gtm = (id) => id ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(id)}');</script>
` : "";

function head({ config, title, description, url, type = "website" }) {
  return `<!DOCTYPE html>
<html lang="id">
<head>
${gtm(config.gtmId)}<meta charset="utf-8">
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

const topbar = (config) => `<div class="wrap"><header class="top">
  <a class="name" href="index.html"><span class="avatar"><img src="rania.jpg" alt="" width="800" height="800"></span>${esc(config.siteName)}</a>
  <nav><a href="index.html" aria-current="page">Tulisan</a><a href="${esc(config.worksUrl)}" target="_blank" rel="noopener">Kode ↗</a></nav>
</header></div>`;

const footer = (config) => `<footer class="band"><div class="wrap foot">
  <span>Selain menulis karya, aku juga menulis kode. <a href="${esc(config.worksUrl)}" target="_blank" rel="noopener">Lihat Kode ↗</a></span>
  <span class="mail">${esc(config.email)}</span>
</div></footer>`;

// Episode yang judulnya bukan nama serial (serial dari satu Doc) menyebut nama serialnya di label.
const label = (p) => p.episodes
  ? `${p.category} · ${p.episodes} episode`
  : `${p.category}${p.seriesKey && p.title !== p.seriesKey ? ` · ${p.seriesKey}` : ""}${p.seriesKey && p.eps ? ` · Eps ${p.eps}` : ""}`;

const item = (p) => `<a class="item" href="${esc(p.slug)}.html" data-cat="${esc(p.category)}">
  <q>${esc(p.insight)}</q>
  <h3>${esc(p.title)}</h3>
  <span>${esc(label(p))} · ${esc(p.dateShort)} ${esc(p.year)}</span>
</a>`;

export function homePage({ config, posts, cats, featured, series }) {
  const lead = featured;
  // Arsip dihitung per judul: satu serial = satu entri, berapa pun episodenya.
  const seen = new Set();
  const rest = [];
  for (const p of posts) {
    if (!p.seriesKey) { rest.push(p); continue; }
    if (seen.has(p.seriesKey)) continue;
    seen.add(p.seriesKey);
    const list = series[p.seriesKey];
    rest.push({ ...list[0], title: p.seriesKey, insight: list[0].seriesInsight || list[0].insight, dateShort: p.dateShort, year: p.year, episodes: list.length });
  }
  const serialCount = Object.keys(series).length;
  const stats = [
    [rest.length, "tulisan terbit"],
    [cats.length, "kategori"],
    [serialCount, "serial"]
  ];
  const perCat = cats.map((c) => {
    const n = rest.filter((p) => p.category === c).length;
    const eps = rest.filter((p) => p.category === c && p.episodes).reduce((a, p) => a + p.episodes, 0);
    return [c, !n ? "Masih kosong" : eps ? `${n} serial · ${eps} episode` : `${n} tulisan`];
  });
  return `${head({ config, title: config.siteTitle, description: config.intro, url: config.siteUrl })}
<body>
<div class="stage"><div class="hcard">
  ${topbar(config)}
  <div class="hero">
    <div class="htext">
      <p class="hello">Halo, aku Rania.</p>
      <h1 id="human">Aku menulis dua hal: yang dibaca <span class="m">mesin</span> dan yang dibaca <span class="h">manusia</span>. Yang di layarmu sekarang, keduanya.</h1>
      <pre id="machine" class="src" hidden aria-label="Kalimat yang sama dalam bentuk kode HTML">&lt;h1&gt;
  Aku menulis dua hal:
  yang dibaca &lt;span&gt;mesin&lt;/span&gt;
  dan yang dibaca &lt;span&gt;manusia&lt;/span&gt;.
  Yang di layarmu sekarang, keduanya.
&lt;/h1&gt;</pre>
      <button class="flip" type="button" id="flip" aria-pressed="false">Baca sebagai mesin</button>
    </div>
    <div class="mark" aria-hidden="true"><span class="m">&lt;/&gt;</span><span class="h">“”</span></div>
    <dl class="stats">${stats.map(([n, l]) => `<div><dt>${esc(l)}</dt><dd>${esc(n)}</dd></div>`).join("")}</dl>
  </div>
  <ul class="cats">${perCat.map(([c, n]) => `<li><b>${esc(c)}</b><span>${esc(n)}</span></li>`).join("")}</ul>
</div></div>
<main class="wrap">
  ${lead ? `<a class="lead" href="${esc(lead.slug)}.html">
    <div><span class="kicker">${lead.featured ? "Pilihan" : "Terbaru"} · ${esc(label(lead))} · ${esc(lead.dateLong)}</span><h2>${esc(lead.title)}</h2><p class="meta">${lead.minutes} menit baca</p></div>
    <div><blockquote>“${esc(lead.insight)}”</blockquote><span class="more">Baca tulisannya →</span></div>
  </a>` : ""}
  <section class="archive" aria-labelledby="arsip">
    <div class="ahead">
      <h2 id="arsip">Semua tulisan</h2>
      <div class="chips" role="group" aria-label="Filter kategori">
        ${["Semua", ...cats].map((c, i) => `<button class="chip" type="button" aria-pressed="${i === 0}" data-c="${esc(c)}">${esc(c)}</button>`).join("")}
      </div>
    </div>
    ${rest.length ? `<div class="grid">${rest.map(item).join("")}</div>` : `<p class="empty">Belum ada tulisan yang terbit. Ubah status di Sheet menjadi "published" untuk menampilkannya.</p>`}
    <p class="empty" id="none" hidden>Belum ada tulisan di kategori ini.</p>
  </section>
</main>
${footer(config)}
<script>
{
const flip=document.getElementById("flip"),human=document.getElementById("human"),machine=document.getElementById("machine");
flip.addEventListener("click",()=>{
  const toMachine=machine.hidden;
  machine.hidden=!toMachine;human.hidden=toMachine;
  flip.setAttribute("aria-pressed",String(toMachine));
  flip.textContent=toMachine?"Baca sebagai manusia":"Baca sebagai mesin";
});
const chips=document.querySelectorAll(".chip"),none=document.getElementById("none");
chips.forEach(b=>b.addEventListener("click",()=>{
  const c=b.dataset.c;let shown=0;
  chips.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
  document.querySelectorAll(".archive .item").forEach(p=>{const on=c==="Semua"||p.dataset.cat===c;p.hidden=!on;if(on)shown++});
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

  return `${head({ config, title: `${p.title} · ${config.siteTitle}`, description: p.insight || p.excerpt, url, type: "article" })}
<body>
<div class="progress" id="progress"></div>
<div class="band">
  ${topbar(config)}
  <div class="wrap phead"><div class="inner">
    <a class="back" href="index.html">← Semua tulisan</a>
    <span class="kicker">${esc(label(p))}</span>
    <h1>${esc(p.title)}</h1>
    ${p.insight ? `<p class="insight">“${esc(p.insight)}”</p>` : ""}
    <div class="meta"><span>${esc(p.dateLong)}</span><span>${p.minutes} menit baca</span></div>
  </div></div>
</div>
<main>
<article class="read">
  <div class="body">
${p.html}
  </div>
  <p class="end" aria-hidden="true">· · ·</p>
  ${seriesBox}
  <div class="share">
    <a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">Bagikan ke WhatsApp</a>
    <button class="btn" type="button" id="copy" data-url="${esc(url)}">Salin link</button>
  </div>
  ${related.length ? `<section class="related"><h2>Tulisan lainnya</h2><div class="grid">${related.map(item).join("")}</div></section>` : ""}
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
  return `${head({ config, title: `Halaman tidak ditemukan · ${config.siteTitle}`, description: config.intro, url: config.siteUrl })}
<body>
<div class="band">${topbar(config)}<div class="wrap phead"><div class="inner"><h1>Halaman ini tidak ada.</h1><p class="insight">Mungkin judulnya berubah, atau tulisannya sedang disimpan dulu.</p></div></div></div>
<main class="read"><p><a class="btn" href="index.html">Kembali ke semua tulisan</a></p></main>
${footer(config)}
</body>
</html>`;
}
