// build-gallery.mjs — rebuilds the MANIFEST gallery with the new look.
// Reads every photo from the existing gallery.html (no filenames are invented).
// Usage:  node build-gallery.mjs            (reads gallery.html -> gallery-new.html)
//         node build-gallery.mjs in.html out.html
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = process.argv[2] || 'gallery.html';
const OUT = process.argv[3] || 'gallery-new.html';
const html = readFileSync(SRC, 'utf8');

// --- helpers ---------------------------------------------------------------
const decode = s => s.replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&rsquo;/g,'’')
  .replace(/&eacute;/g,'é').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"');
const clean = s => decode(String(s).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim());
const attr  = s => String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// --- 1. split the file into album detail chunks (each starts at id="g-…") ---
const pieces = html.split(/id="(g-[^"]+)"/);   // [front, id1, chunk1, id2, chunk2, …]
const TOPICS = ['Learning','Faith & service','Community life'];
const albums = [];

for (let k = 1; k < pieces.length; k += 2) {
  const id = pieces[k];
  const chunk = pieces[k + 1] || '';
  const name = clean((chunk.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [,''])[1]) || id;
  const intro = clean((chunk.match(/<\/h2>\s*<p[^>]*>([\s\S]*?)<\/p>/) || [,''])[1]);
  let topic = 'Community life';
  for (const t of TOPICS) { if (chunk.includes(t) || chunk.includes(t.replace('&','&amp;'))) { topic = t; break; } }

  // walk the chunk: track the current photo-series <h3>, collect every data-lb photo
  const tok = /<h3[^>]*>([\s\S]*?)<\/h3>|<a\b([^>]*\bdata-lb\b[^>]*)>([\s\S]*?)<\/a>/g;
  let m, series = '', photos = [];
  while ((m = tok.exec(chunk))) {
    if (m[1] !== undefined) { series = clean(m[1]); continue; }
    const href = (m[2].match(/href="([^"]+)"/) || [])[1];
    if (!href) continue;
    const alt = clean((m[3].match(/<img[^>]*\balt="([^"]*)"/) || [,''])[1]);
    photos.push({ href, cap: series || alt || name, alt: alt || series || name });
  }
  if (photos.length) albums.push({ id, name, intro: intro || name, topic, photos });
}

const allPhotos = albums.flatMap(a => a.photos);
const topics = [...new Set(albums.map(a => a.topic))];
console.log(`Found ${albums.length} albums, ${allPhotos.length} photographs.`);

// --- 2. build the markup fragments -----------------------------------------
const chips = ['<button class="chip" data-topic="all" aria-pressed="true">All photos</button>']
  .concat(topics.map(t => `<button class="chip" data-topic="${attr(t)}" aria-pressed="false">${attr(t)}</button>`))
  .join('');

const rail = albums.map(a => `
    <button class="acard" data-album="${attr(a.id)}" data-name="${attr(a.name)}" data-intro="${attr(a.intro)}" aria-pressed="false">
      <img src="${attr(a.photos[0].href)}" alt="" loading="lazy">
      <span><i>${attr(a.topic)} · ${a.photos.length} photos</i><b>${attr(a.name)}</b></span>
    </button>`).join('');

const mosaic = albums.flatMap(a => a.photos.map(p => `
      <button class="shot" data-topic="${attr(a.topic)}" data-album="${attr(a.id)}" data-src="${attr(p.href)}" data-cap="${attr(p.cap)}" data-meta="${attr(a.name)}">
        <img src="${attr(p.href)}" alt="${attr(p.alt)}" loading="lazy">
        <figcaption><em>${attr(a.name)}</em>${attr(p.cap)}</figcaption>
      </button>`)).join('');

const covers = albums.slice(0, 3).map(a => `<img src="${attr(a.photos[0].href)}" alt="">`).join('');

// --- 3. drop everything into the redesigned template -----------------------
const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gallery · MANIFEST Organisation Madagascar</title>
<meta name="description" content="Photo gallery of MANIFEST classes, programmes, graduations and events in Madagascar.">
<link rel="canonical" href="https://manintothefullestesteem.netlify.app/gallery.html">
<link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
<meta name="theme-color" content="#0B2234">
<meta property="og:title" content="Gallery · MANIFEST Organisation Madagascar">
<meta property="og:image" content="https://manintothefullestesteem.netlify.app/assets/img/photos/grad_literacy-04.jpg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Jost:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{--ink:#0B2234;--ink2:#061726;--gold:#E3A93C;--gold2:#F7D694;--clay:#C2613C;--sand:#F6F1E8;--paper:#FFFCF7;--muted:#5A6E80;--line:#E6DED1;--w:1280px;--head:66px}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:150px}
body{margin:0;background:var(--paper);color:var(--ink);font:400 16px/1.65 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}a{color:inherit}button,input{font:inherit}
.wrap{width:min(var(--w),100%);margin:0 auto;padding:0 24px}
h1,h2,h3{font-family:Fraunces,Georgia,serif;font-weight:600;line-height:1.05;letter-spacing:-.02em;margin:0 0 12px}
h1{font-size:clamp(2.5rem,6vw,4.4rem)}h2{font-size:clamp(1.8rem,3.2vw,2.7rem)}
.eyebrow{margin:0 0 10px;color:var(--clay);font-size:.72rem;font-weight:700;letter-spacing:.18em;text-transform:uppercase}
.btn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:10px 20px;border:1px solid transparent;border-radius:999px;font-size:.8rem;font-weight:700;letter-spacing:.09em;text-transform:uppercase;text-decoration:none;cursor:pointer;transition:transform .2s,background .2s}
.btn:hover{transform:translateY(-2px)}.btn-gold{background:var(--gold);color:var(--ink2)}.btn-gold:hover{background:var(--gold2)}
.btn-ghost{border-color:rgba(255,255,255,.5);color:#fff}.btn-ghost:hover{background:rgba(255,255,255,.12)}.btn-dark{background:var(--ink);color:#fff}
.site-header{position:sticky;top:0;z-index:40;background:rgba(255,252,247,.93);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.nav-row{display:flex;align-items:center;gap:20px;min-height:var(--head)}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none}.brand img{height:40px;width:auto}
.brand b{font-family:Fraunces,serif;font-size:1.05rem;letter-spacing:.04em}.brand small{display:block;margin-top:3px;font-size:.6rem;font-weight:600;letter-spacing:.2em;color:var(--muted)}
.main-nav{display:flex;align-items:center;gap:22px;margin-left:auto}
.main-nav a{position:relative;font-size:.88rem;font-weight:600;text-decoration:none;padding:6px 0}
.main-nav a::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--gold);transform:scaleX(0);transform-origin:left;transition:transform .22s}
.main-nav a:hover::after,.main-nav a[aria-current]::after{transform:scaleX(1)}
.menu-btn{display:none;margin-left:auto;min-height:42px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:#fff;font-weight:600;cursor:pointer}
.ghero{background:radial-gradient(120% 120% at 85% 0%,#17486B 0%,var(--ink) 55%,var(--ink2) 100%);color:#fff;padding:clamp(26px,4vw,56px) 0 clamp(32px,5vw,62px)}
.ghero h1,.ghero .eyebrow{color:#fff}.ghero .eyebrow{color:var(--gold2)}
.ghero-grid{display:grid;grid-template-columns:minmax(0,1.02fr) minmax(0,1fr);gap:clamp(24px,4vw,56px);align-items:center}
.lead{max-width:44ch;color:rgba(255,255,255,.86);font-size:1.08rem}
.hstats{display:flex;flex-wrap:wrap;gap:10px 28px;margin:22px 0 24px;padding-top:18px;border-top:1px solid rgba(255,255,255,.18)}
.hstats b{display:block;font-family:Fraunces,serif;font-size:1.65rem;line-height:1}
.hstats span{font-size:.74rem;letter-spacing:.14em;text-transform:uppercase;color:var(--gold2)}
.hactions{display:flex;flex-wrap:wrap;gap:12px}
.collage{display:grid;grid-template-columns:1.25fr 1fr;grid-template-rows:repeat(2,minmax(0,1fr));gap:12px;height:min(56vh,460px)}
.collage img{width:100%;height:100%;object-fit:cover;border-radius:12px}.collage img:first-child{grid-row:span 2}
.toolbar{position:sticky;top:var(--head);z-index:30;background:rgba(255,252,247,.96);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}
.toolbar .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 24px}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{min-height:38px;padding:6px 15px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--ink);font-size:.86rem;font-weight:600;cursor:pointer;transition:.18s}
.chip:hover{border-color:var(--ink)}.chip[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff}
.search{position:relative;margin-left:auto}.search input{width:230px;min-height:40px;padding:6px 14px 6px 36px;border:1px solid var(--line);border-radius:999px;background:#fff}
.search svg{position:absolute;left:12px;top:50%;transform:translateY(-50%);opacity:.5}
.count{width:100%;margin:0;color:var(--muted);font-size:.85rem}
.rail-sec{padding:34px 0 6px}.rail-head{display:flex;align-items:baseline;justify-content:space-between;gap:16px;flex-wrap:wrap}
.rail{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(216px,1fr);gap:14px;overflow-x:auto;padding:18px 24px 22px;margin-inline:calc(50% - 50vw);scroll-snap-type:x mandatory}
.rail>*{scroll-snap-align:start}
.acard{position:relative;border:0;border-radius:12px;overflow:hidden;background:var(--ink);color:#fff;cursor:pointer;aspect-ratio:4/3;padding:0}
.acard img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s}
.acard::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,23,38,.05) 35%,rgba(6,23,38,.88))}
.acard:hover img{transform:scale(1.06)}
.acard span{position:absolute;z-index:1;left:14px;right:14px;bottom:12px;text-align:left}
.acard b{display:block;font-family:Fraunces,serif;font-size:1.12rem;line-height:1.15}
.acard i{font-style:normal;font-size:.74rem;letter-spacing:.1em;text-transform:uppercase;color:var(--gold2)}
.acard[aria-pressed="true"]{outline:3px solid var(--gold);outline-offset:2px}
.mosaic-sec{padding:14px 0 70px}
.albumbar{display:none;align-items:center;gap:14px;flex-wrap:wrap;margin:10px 0 22px;padding:14px 18px;border-left:4px solid var(--gold);background:var(--sand);border-radius:0 10px 10px 0}
.albumbar.on{display:flex}.albumbar h3{margin:0}.albumbar p{margin:0;color:var(--muted);font-size:.92rem;max-width:62ch}
.albumbar button{margin-left:auto;min-height:38px;padding:4px 14px;border:1px solid var(--ink);border-radius:999px;background:none;font-weight:600;cursor:pointer}
.mosaic{columns:4 240px;column-gap:14px;margin-top:10px}
.shot{position:relative;width:100%;padding:0;margin:0 0 14px;border:0;border-radius:12px;overflow:hidden;background:var(--sand);cursor:zoom-in;break-inside:avoid}
.shot img{width:100%;height:auto;transition:transform .5s}
.shot figcaption{position:absolute;inset:auto 0 0;padding:34px 14px 12px;background:linear-gradient(transparent,rgba(6,23,38,.85));color:#fff;font-size:.86rem;text-align:left;opacity:0;transform:translateY(8px);transition:.25s}
.shot:hover img{transform:scale(1.04)}.shot:hover figcaption,.shot:focus-visible figcaption{opacity:1;transform:none}
.shot figcaption em{display:block;font-style:normal;font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:var(--gold2)}
.empty{padding:40px 0;text-align:center;color:var(--muted)}.empty button{margin-top:10px}
.lb{width:min(1180px,96vw);max-height:94vh;padding:0;border:0;border-radius:16px;background:#07151F;color:#fff;overflow:hidden}
.lb::backdrop{background:rgba(4,13,22,.88)}
.lb-top{display:flex;align-items:center;gap:14px;padding:12px 16px;border-bottom:1px solid rgba(255,255,255,.12)}
.lb-top strong{font-family:Fraunces,serif}.lb-top .x{margin-left:auto}
.lb img{width:100%;max-height:72vh;object-fit:contain;background:#07151F}
.lb-bot{display:flex;align-items:center;gap:12px;padding:12px 16px;border-top:1px solid rgba(255,255,255,.12);font-size:.9rem}
.lb-bot p{margin:0;color:rgba(255,255,255,.82)}.lb-nav{display:flex;gap:8px;margin-left:auto;align-items:center}
.lb button{min-height:40px;padding:6px 16px;border:1px solid rgba(255,255,255,.35);border-radius:999px;background:none;color:#fff;font-weight:600;cursor:pointer}
.lb button:hover{background:rgba(255,255,255,.14)}
.cta{background:linear-gradient(120deg,var(--clay),#A94E2E);color:#fff;padding:60px 0}
.cta .wrap{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:30px;align-items:center}
.cta h2{color:#fff;max-width:22ch}.cta p{color:rgba(255,255,255,.9);max-width:52ch;margin:0}
footer.site{background:var(--ink2);color:rgba(255,255,255,.75);padding:52px 0 32px;font-size:.92rem}
footer.site .cols{display:grid;grid-template-columns:1.4fr repeat(3,1fr);gap:28px}
footer.site h4{margin:0 0 12px;color:#fff;font-size:.74rem;letter-spacing:.16em;text-transform:uppercase}
footer.site a{display:block;padding:4px 0;text-decoration:none}footer.site a:hover{color:var(--gold2)}
footer.site .fine{margin-top:34px;padding-top:18px;border-top:1px solid rgba(255,255,255,.14);font-size:.82rem}
@media(max-width:960px){.main-nav{display:none}.main-nav.open{display:flex;position:absolute;left:0;right:0;top:var(--head);flex-direction:column;align-items:flex-start;gap:4px;padding:14px 24px 20px;background:var(--paper);border-bottom:1px solid var(--line)}.menu-btn{display:inline-flex}.nav-cta{display:none}.ghero-grid{grid-template-columns:1fr;gap:20px}.collage{height:min(34vh,260px)}.cta .wrap,footer.site .cols{grid-template-columns:1fr}}
@media(max-width:620px){h1{font-size:2.3rem}.search{margin-left:0;width:100%}.search input{width:100%}.mosaic{columns:2 140px;column-gap:10px}.shot{margin-bottom:10px}.shot figcaption{opacity:1;transform:none;font-size:.78rem;padding:24px 10px 9px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<header class="site-header"><div class="wrap nav-row">
  <a class="brand" href="index.html"><img src="assets/img/logo.png" alt="MANIFEST Madagascar"><span><b>MANIFEST</b><small>MADAGASCAR</small></span></a>
  <button class="menu-btn" id="menuBtn" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="main-nav" id="nav" aria-label="Main">
    <a href="index.html">Home</a><a href="about.html">About</a><a href="programmes.html">Programmes</a>
    <a href="events.html">Events</a><a href="gallery.html" aria-current="page">Gallery</a><a href="get-involved.html">Get involved</a>
  </nav>
  <a class="btn btn-gold nav-cta" href="get-involved.html#donate">Donate</a>
</div></header>
<main id="top">
<section class="ghero"><div class="wrap ghero-grid">
  <div>
    <p class="eyebrow">Photo journal</p>
    <h1>Madagascar,<br>in focus.</h1>
    <p class="lead">Every photograph here is a real class, a real pitch, a real graduation across Bongolava, Analanjirofo and Toliara.</p>
    <div class="hstats">
      <div><b>__NPHOTOS__</b><span>Photographs</span></div>
      <div><b>__NALBUMS__</b><span>Albums</span></div>
      <div><b>__NTOPICS__</b><span>Themes</span></div>
    </div>
    <div class="hactions"><a class="btn btn-gold" href="#albums">Browse the albums</a><a class="btn btn-ghost" href="get-involved.html#donate">Support a class</a></div>
  </div>
  <div class="collage">__COVERS__</div>
</div></section>
<div class="toolbar"><div class="wrap">
  <div class="chips" role="group" aria-label="Filter by theme">__CHIPS__</div>
  <label class="search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
    <input id="q" type="search" placeholder="Search: Mahambo, football, graduation" aria-label="Search photos" autocomplete="off"></label>
  <p class="count" id="count" role="status"></p>
</div></div>
<section class="rail-sec" id="albums">
  <div class="wrap rail-head"><div><p class="eyebrow">The collection</p><h2>Jump into an album</h2></div><p style="margin:0;color:var(--muted)">Tap an album to filter the mosaic.</p></div>
  <div class="rail" role="group" aria-label="Albums">__RAIL__</div>
</section>
<section class="mosaic-sec"><div class="wrap">
  <div class="albumbar" id="albumbar"><div><h3 id="abTitle"></h3><p id="abText"></p></div><button type="button" id="abClear">Show all photos</button></div>
  <div class="mosaic" id="mosaic">__MOSAIC__</div>
  <div class="empty" id="empty" hidden><p>No photographs match that search.</p><button class="btn btn-dark" id="reset">Clear search and filters</button></div>
</div></section>
<section class="cta"><div class="wrap">
  <div><p class="eyebrow" style="color:rgba(255,255,255,.85)">Behind every photo</p><h2>A class costs less than the photograph suggests.</h2><p>Chalk, exercise books, a teacher's travel and a meal. Partner with MANIFEST by prayer, by giving, or by coming to teach.</p></div>
  <div class="hactions"><a class="btn btn-gold" href="get-involved.html#donate">Give monthly</a><a class="btn btn-ghost" href="get-involved.html">Volunteer or teach</a></div>
</div></section>
</main>
<dialog class="lb" id="lb" aria-label="Photo viewer">
  <div class="lb-top"><strong id="lbTitle">MANIFEST photo journal</strong><button class="x" id="lbClose" autofocus>Close</button></div>
  <img id="lbImg" alt="">
  <div class="lb-bot"><p id="lbCap"></p><div class="lb-nav"><span id="lbCount" style="opacity:.75"></span><button id="lbPrev">← Prev</button><button id="lbNext">Next →</button></div></div>
</dialog>
<footer class="site"><div class="wrap cols">
  <div><h4>MANIFEST Madagascar</h4><p>Man Into the Fullest ESTeem. Teaching, equipping and empowering marginalised Malagasy children, youth and families since 2020.</p></div>
  <div><h4>Explore</h4><a href="about.html">About</a><a href="programmes.html">Programmes</a><a href="gallery.html">Gallery</a><a href="events.html">Events</a></div>
  <div><h4>Ministries</h4><a href="index.html#loc-mahambo">Mahambo</a><a href="index.html#loc-belobaka">Belobaka</a><a href="index.html#loc-antananarivo">Antananarivo</a><a href="nid-de-lespoir.html">Nid de l'Espoir</a></div>
  <div><h4>Get involved</h4><a href="get-involved.html#donate">Donate</a><a href="get-involved.html">Volunteer</a><a href="get-involved.html">Contact</a></div>
</div><div class="wrap fine">© 2026 MANIFEST Organisation Madagascar. Photographs used with the permission of the communities we serve.</div></footer>
<script>
var shots=[].slice.call(document.querySelectorAll('.shot')),chips=[].slice.call(document.querySelectorAll('.chip')),
cards=[].slice.call(document.querySelectorAll('.acard')),count=document.getElementById('count'),
empty=document.getElementById('empty'),qIn=document.getElementById('q'),bar=document.getElementById('albumbar'),
abTitle=document.getElementById('abTitle'),abText=document.getElementById('abText'),topic='all',album='all',q='';
function apply(){var n=0;shots.forEach(function(s){
  var hay=(s.dataset.cap+' '+s.dataset.meta+' '+s.dataset.album+' '+s.dataset.topic).toLowerCase();
  var ok=(topic==='all'||s.dataset.topic===topic)&&(album==='all'||s.dataset.album===album)&&
    q.split(/\\s+/).filter(Boolean).every(function(t){return hay.indexOf(t)>-1;});
  s.hidden=!ok;if(ok)n++;});
  chips.forEach(function(c){c.setAttribute('aria-pressed',String(c.dataset.topic===topic));});
  cards.forEach(function(c){c.setAttribute('aria-pressed',String(c.dataset.album===album));});
  var card=cards.filter(function(c){return c.dataset.album===album;})[0];
  count.textContent='Showing '+n+' photograph'+(n===1?'':'s')+(album!=='all'&&card?' in '+card.dataset.name:'');
  empty.hidden=n>0;
  if(album==='all'){bar.classList.remove('on');}
  else if(card){bar.classList.add('on');abTitle.textContent=card.dataset.name;abText.textContent=card.dataset.intro||'';}}
chips.forEach(function(c){c.addEventListener('click',function(){topic=c.dataset.topic;apply();});});
cards.forEach(function(c){c.addEventListener('click',function(){album=album===c.dataset.album?'all':c.dataset.album;topic='all';apply();document.querySelector('.mosaic-sec').scrollIntoView({behavior:'smooth',block:'start'});});});
qIn.addEventListener('input',function(){q=qIn.value.trim().toLowerCase();apply();});
document.getElementById('reset').addEventListener('click',function(){topic='all';album='all';q='';qIn.value='';apply();});
document.getElementById('abClear').addEventListener('click',function(){album='all';apply();});
var nav=document.getElementById('nav'),mb=document.getElementById('menuBtn');
mb.addEventListener('click',function(){var o=nav.classList.toggle('open');mb.setAttribute('aria-expanded',o);});
var lb=document.getElementById('lb'),lbImg=document.getElementById('lbImg'),lbCap=document.getElementById('lbCap'),
lbCount=document.getElementById('lbCount'),list=[],i=0,trigger=null;
function show(k){i=(k+list.length)%list.length;var s=list[i];lbImg.src=s.dataset.src;lbImg.alt=s.querySelector('img').alt;
  lbCap.textContent=s.dataset.cap+' — '+s.dataset.meta;lbCount.textContent=(i+1)+' / '+list.length;}
shots.forEach(function(s){s.addEventListener('click',function(){list=shots.filter(function(x){return !x.hidden;});trigger=s;show(list.indexOf(s));if(lb.showModal)lb.showModal();});});
document.getElementById('lbPrev').addEventListener('click',function(){show(i-1);});
document.getElementById('lbNext').addEventListener('click',function(){show(i+1);});
document.getElementById('lbClose').addEventListener('click',function(){lb.close();});
lb.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){e.preventDefault();show(i-1);}if(e.key==='ArrowRight'){e.preventDefault();show(i+1);}});
lb.addEventListener('click',function(e){if(e.target===lb)lb.close();});
lb.addEventListener('close',function(){if(trigger)trigger.focus({preventScroll:true});});
apply();
</script>
</body>
</html>`;

const final = page
  .replace('__NPHOTOS__', String(allPhotos.length))
  .replace('__NALBUMS__', String(albums.length))
  .replace('__NTOPICS__', String(topics.length))
  .replace('__COVERS__', covers)
  .replace('__CHIPS__', chips)
  .replace('__RAIL__', rail)
  .replace('__MOSAIC__', mosaic);

writeFileSync(OUT, final);
console.log(`Wrote ${OUT} (${(final.length/1024).toFixed(0)} KB).`);