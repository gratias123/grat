"use strict";
const { slugify } = require("./constants");
const { COLLECTIONS, HOME_FAQ } = require("./collections");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const SITE = "GratLab Assets";
const ver = (f) => {
  try {
    return crypto.createHash("md5").update(fs.readFileSync(path.join(__dirname, "..", "public", f))).digest("hex").slice(0, 8);
  } catch {
    return "0";
  }
};
const V = { css: ver("styles.css"), js: ver("app.js"), photos: ver("photos.js"), resData: ver("resources-data.js") };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c");
const approx = (n) => (n >= 10 ? `${Math.floor(n / 10) * 10}+` : "");
const trunc = (s, n) => {
  s = String(s || "").replace(/\s+/g, " ").trim();
  return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s;
};
const absolute = (base, u) => /^https?:/.test(u) ? u : base + u;
const mb = (b) => b > 1048576 ? (b / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(b / 1024)) + " Ko";
const safeHref = (u) => /^https?:\/\//i.test(String(u || "")) ? String(u) : "";

const INTRO = {
  "Mockups": { h: "Mockups à télécharger", t: "Maquettes réalistes pour présenter une interface mobile, une carte de visite ou une identité visuelle en contexte." },
  "Réseaux sociaux": { h: "Modèles pour réseaux sociaux", t: "Posts Instagram, stories verticales, bannières de lancement et miniatures YouTube aux dimensions exactes." },
  "Digital & web": { h: "Digital et web", t: "Bannières promotionnelles, visuels web et supports numériques prêts à adapter dans GratLab Studio." },
  "Print & papeterie": { h: "Print et papeterie", t: "Affiches, flyers, menus, CV, cartes de visite et certificats calibrés pour l’impression haute définition." },
  "Logos & Branding": { h: "Logos et branding", t: "Planches d’identité visuelle, monogrammes, palettes chromatiques et déclinaisons de marque modifiables." },
  "Motifs & Textures": { h: "Motifs et textures", t: "Motifs géométriques originaux et textures papier artisanales pour emballages, fonds et éditions." },
  "Arrière-plans": { h: "Arrière-plans", t: "Fonds haute résolution pour présentations, bannières web, pages d’accueil et créations social media." },
  "Icônes & UI": { h: "Interfaces et composants UI", t: "Maquettes de tableaux de bord, écrans SaaS et éléments d’interface entièrement personnalisables." },
  "Illustrations": { h: "Illustrations", t: "Compositions éditoriales et scènes graphiques prêtes à intégrer dans vos projets." }
};

const faqHtml = (faq) => `<section class="block faq" aria-labelledby="hf"><h2 id="hf">Questions fréquentes</h2>${faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</section>`;
const faqLd = (faq) => ({ "@type": "FAQPage", mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
const collLinks = (base, except) => `<section class="block" aria-labelledby="hcl"><h2 id="hcl">Collections populaires</h2><ul class="chips collinks">${COLLECTIONS.filter((c) => c.slug !== except).map((c) => `<li><a class="chip" href="/collections/${c.slug}">${esc(c.title)}</a></li>`).join("")}</ul></section>`;
const HOME_DESC = "Plateforme créative de modèles éditables et ressources graphiques : branding, réseaux sociaux, affiches, UI/UX, menus, CV et photos CC0. Modifiez directement dans GratLab Studio.";

const ICON = {
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-9.3-9A5.3 5.3 0 0 1 12 6.5 5.3 5.3 0 0 1 21.3 12C19 16.4 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  dl: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v12m0 0-4-4m4 4 4-4M4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  edit: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  share: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  zoom: '<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5M11 8v6M8 11h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  eye: '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  search: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
};

const ratioOf = (a) => {
  const r = a.width && a.height ? a.width / a.height : 0.8;
  return Math.min(1.65, Math.max(0.68, r)).toFixed(3);
};

function card(a, i = 9) {
  const eager = i < 6;
  const imgSrc = a.scene || a.thumb;
  const isNative = Boolean(a.scene && a.width && a.height);
  const ratio = isNative ? (a.width / a.height).toFixed(4) : ratioOf(a);
  const typeLabel = a.imported ? (a.sourceLabel || "Ressource") : "Éditable";
  return `<li class="card" data-id="${a.id}" data-cat="${esc(a.category)}" data-origin="${a.imported ? "resource" : "template"}" style="--tint:${esc(a.color || "#ecece8")}">
<div class="card-media">
<a href="/a/${esc(a.slug)}" class="card-link" aria-label="${esc(a.title)}">
<span class="card-img${a.transparent ? " transp" : ""}" style="aspect-ratio:${ratio}"><img src="${esc(imgSrc)}" alt="${esc(a.title)}" width="${a.width || 640}" height="${a.height || 800}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></span></a>
<div class="card-hover">
<div class="card-hover-top">
<button class="icon-pin" type="button" data-quick="${a.id}" aria-label="Aperçu rapide de « ${esc(a.title)} »">${ICON.eye}</button>
<button class="fav-pin" type="button" data-fav="${a.id}" aria-pressed="false" aria-label="Ajouter « ${esc(a.title)} » aux favoris">${ICON.heart}</button>
<a class="dl-pin" href="/api/assets/${a.id}/download" rel="nofollow" download aria-label="Télécharger « ${esc(a.title)} »">${ICON.dl}</a>
</div>
<div class="card-hover-bot">
${a.studio ? `<a class="edit-pin" href="/studio/${a.id}">${ICON.edit}<span>Personnaliser</span></a>` : `<a class="edit-pin alt" href="/a/${esc(a.slug)}"><span>Voir la fiche</span></a>`}
</div>
</div>
</div>
<div class="card-meta">
<a class="card-title" href="/a/${esc(a.slug)}">${esc(a.title)}</a>
<p class="card-sub"><span>${esc(a.category)}</span><span aria-hidden="true">·</span><span>${a.width}×${a.height}</span><span aria-hidden="true">·</span><span class="${a.imported ? "origin-res" : "origin-tpl"}">${esc(typeLabel)}</span></p>
</div>
</li>`;
}

const grid = (items, id = "") => `<ul class="grid"${id ? ` id="${id}"` : ""}>${items.map(card).join("")}</ul>`;
const shortOf = (name) => trunc((INTRO[name] || { t: "" }).t, 96);

function catCards(meta) {
  return meta.categories.filter((c) => c.count > 0).map((c) => {
    const imgs = (c.covers || []).map((v) => (typeof v === "string" ? { thumb: v, color: "#e8e8e8" } : v));
    return `<li class="catcard"><a href="/c/${c.slug}">
<span class="catcard-imgs">${imgs.map((v) => `<img src="${esc(v.thumb)}" alt="" loading="lazy" decoding="async" style="--tint:${esc(v.color)}">`).join("")}</span>
<span class="catcard-body"><span class="catcard-name">${esc(c.name)}</span><span class="catcard-desc">${esc(shortOf(c.name))}</span><span class="catcard-n">${c.count} ressource${c.count > 1 ? "s" : ""}</span></span></a></li>`;
  }).join("");
}

function collCards(list) {
  return list.map((c) => {
    const imgs = c.covers || (c.cover ? [c.cover] : []);
    return `<li class="colcard"><a href="/collections/${c.slug}">
<span class="colcard-imgs n${imgs.length}">${imgs.map((a) => `<img src="${esc(a.thumb)}" alt="" loading="lazy" decoding="async" style="--tint:${esc(a.color)}">`).join("")}</span>
<span class="colcard-name">${esc(c.title)}</span><span class="colcard-desc">${esc(trunc(c.lead, 110))}</span><span class="colcard-n">${c.count} ressource${c.count > 1 ? "s" : ""}</span></a></li>`;
  }).join("");
}

const section = (id, title, inner, more) => `<section class="block" aria-labelledby="${id}"><div class="sec-head"><h2 id="${id}">${title}</h2>${more ? `<a class="more-link" href="${more[0]}">${more[1]}</a>` : ""}</div>${inner}</section>`;

function homeHero(meta, pool) {
  const isLand = (a) => a && a.width >= a.height * 1.15;
  const isPort = (a) => a && a.height >= a.width * 0.95;
  const landPool = pool.filter(isLand);
  const portPool = pool.filter(isPort);
  const used = new Set();
  const findFrom = (arr, re) => {
    const hit = arr.find((a) => !used.has(a.id) && re.test(a.title)) || arr.find((a) => !used.has(a.id)) || pool[0];
    if (hit) used.add(hit.id);
    return hit;
  };
  const decks = [
    {
      label: "Mariages & Célébrations",
      back: findFrom(landPool, /roses aquarelle|mariage.*alliances/i),
      side: findFrom(portPool, /noir & rose poudré/i),
      front: findFrom(portPool, /affiche mariage prestige/i)
    },
    {
      label: "Formations & Business",
      back: findFrom(landPool, /bannière web académie/i),
      side: findFrom(portPool, /retouche mobile/i),
      front: findFrom(portPool, /sommet business & finances/i)
    },
    {
      label: "Églises & Concerts Live",
      back: findFrom(landPool, /bannière conférence jeunesse/i),
      side: findFrom(portPool, /mois de grâce/i),
      front: findFrom(portPool, /concert gospel/i)
    },
    {
      label: "Food, Beauté & VIP",
      back: findFrom(landPool, /bannière pâtisserie/i),
      side: findFrom(portPool, /coiffure & tresses/i),
      front: findFrom(portPool, /soirée blanche rooftop/i)
    }
  ].filter((d) => d.front && d.side && d.back);

  const shot = (a, cls, eager) => a ? `<a class="hero-card ${cls}" href="/studio/${a.id}" aria-label="Personnaliser ${esc(a.title)} dans GratLab Studio"><img src="${esc(a.scene || a.thumb)}" alt="${esc(a.title)}" width="${a.width}" height="${a.height}"${eager ? ' fetchpriority="high"' : ' loading="eager"'} decoding="async"><span class="hc-cap">${esc(trunc(a.title, 32))}</span></a>` : "";
  const quick = [
    ["Anniversaires & Mariages", "/collections/anniversaires-mariages-celebrations"],
    ["Décès & Hommages", "/collections/deces-hommages-funerailles"],
    ["Églises", "/collections/eglises-communications-religieuses"],
    ["Formations & Business", "/collections/education-formation-associations"],
    ["Restauration & Packaging", "/collections/restauration-alimentation"],
    ["Concerts & Soirées", "/collections/musique-concerts-soirees"],
    ["Ressources", "/photos"]
  ];
  return `<section class="hero-pro" aria-labelledby="h1">
<div class="hero-pro-in">
  <div class="hero-copy">
    <p class="hero-kicker">Bibliothèque PSD & Studio graphique</p>
    <h1 id="h1">Des affiches prêtes à publier, 100 % modifiables.</h1>
    <p class="hero-lead">Découvrez nos ${meta.total} modèles et créations photographiques haute définition pour célébrations, hommages, églises, formations, restaurants et marques. Personnalisez chaque calque dans GratLab Studio et exportez en PNG, JPG, WebP, PDF ou vrai PSD.</p>
    <form class="gal-search" role="search" action="/explorer" method="get" autocomplete="off">
      <label class="sr" for="q2">Rechercher un design</label>
      ${ICON.search}
      <input id="q2" name="q" type="search" placeholder="Mariage, décès, veillée, formation, business, yaourt, concert…" enterkeyhint="search" aria-autocomplete="list" aria-controls="q2Suggest">
      <button class="btn primary" type="submit">Rechercher</button>
      <div class="suggest-pop" id="q2Suggest" role="listbox" hidden></div>
    </form>
    <div class="hero-actions">
      <a class="btn dark big" href="/studio/new">${ICON.edit}Ouvrir GratLab Studio</a>
      <a class="btn big" href="/explorer">Explorer les ${meta.total} modèles</a>
    </div>
    <ul class="hero-quick" aria-label="Accès rapides">${quick.map(([l, u]) => `<li><a href="${u}">${esc(l)}</a></li>`).join("")}</ul>
  </div>
  <div class="hero-showcase">
    <div class="hero-stage" id="heroStage" aria-label="Sélection animée de créations phares modifiables">
      ${decks.map((d, i) => `<div class="hero-deck${i === 0 ? " is-active" : ""}" data-hero-deck="${i}" data-label="${esc(d.label)}" aria-hidden="${i === 0 ? "false" : "true"}">
        ${shot(d.back, "hc-back", i === 0)}
        ${shot(d.side, "hc-side", i === 0)}
        ${shot(d.front, "hc-front", i === 0)}
      </div>`).join("")}
    </div>
    ${decks.length > 1 ? `<div class="hero-controls" aria-label="Navigation de la sélection">
      <button type="button" class="hc-arrow" data-hero-dir="-1" aria-label="Sélection précédente">‹</button>
      <div class="hero-dots" role="tablist" aria-label="Thèmes mis en avant">
        ${decks.map((d, i) => `<button type="button" class="hc-dot${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0 ? "true" : "false"}" data-hero-go="${i}" aria-label="${esc(d.label)}"><span class="hc-bar"></span></button>`).join("")}
      </div>
      <span class="hc-label" id="heroLabel">${esc(decks[0].label)}</span>
      <button type="button" class="hc-arrow" data-hero-dir="1" aria-label="Sélection suivante">›</button>
    </div>` : ""}
  </div>
</div>
</section>`;
}

function galleryTabsSection(showcase) {
  const counts = {};
  for (const a of showcase) counts[a.category] = (counts[a.category] || 0) + 1;
  const cats = Object.keys(counts);
  return `<section class="wall-wrap" id="modeles" aria-labelledby="hwall">
<div class="wall-head">
  <div>
    <h2 id="hwall">Réalisations à la une</h2>
    <p class="muted">Chaque vignette est rendue depuis le document éditable d’origine. Cliquez pour personnaliser ou télécharger.</p>
  </div>
  <a class="more-link" href="/explorer">Tout le catalogue →</a>
</div>
<div class="filter-bar" role="tablist" aria-label="Filtrer la galerie" id="homeTabs">
<button type="button" class="ftab" role="tab" aria-selected="true" data-hcat="">Tout <span>${showcase.length}</span></button>
${cats.map((c) => `<button type="button" class="ftab" role="tab" aria-selected="false" data-hcat="${esc(c)}">${esc(c)} <span>${counts[c]}</span></button>`).join("")}
</div>
<ul class="masonry" id="homeGrid">${showcase.map(card).join("")}</ul>
<p class="wall-foot"><a class="btn dark big" href="/explorer">Parcourir tout le catalogue →</a></p>
</section>`;
}

const USE_CASES = [
  { role: "Commerçants & Restaurants", title: "Menus, flyers et affiches promo", desc: "Changez les prix, plats, dates et coordonnées en quelques clics avant impression ou partage WhatsApp.", href: "/c/print-papeterie", cta: "Voir les supports print" },
  { role: "Entrepreneurs & Marques", title: "Identités visuelles & cartes", desc: "Déclinez un logo, une palette chromatique, une carte de visite ou un certificat prêt à présenter.", href: "/c/logos-branding", cta: "Explorer le branding" },
  { role: "Community Managers", title: "Posts, stories & miniatures", desc: "Des gabarits aux bonnes dimensions pour Instagram, YouTube et campagnes de lancement produit.", href: "/c/reseaux-sociaux", cta: "Voir les formats sociaux" },
  { role: "Développeurs & Équipes Produit", title: "Dashboards UI & mockups", desc: "Présentez une application, un écran SaaS ou un prototype mobile dans une maquette nette et éditable.", href: "/c/icones-ui", cta: "Découvrir l’UI/UX" }
];

function useCasesBand() {
  return section("huc", "Pensé pour chaque métier", `<ul class="use-grid">${USE_CASES.map((u) => `<li><a class="use-card" href="${u.href}"><span class="use-role">${esc(u.role)}</span><h3>${esc(u.title)}</h3><p>${esc(u.desc)}</p><span class="use-cta">${esc(u.cta)} →</span></a></li>`).join("")}</ul>`);
}

function studioBand(pool) {
  const find = (re) => pool.find((a) => re.test(a.title)) || pool[0];
  const findLand = (re) => pool.find((a) => a.width >= a.height * 1.15 && re.test(a.title)) || pool.find((a) => a.width >= a.height * 1.15) || pool[0];
  const p1 = find(/atelier marketing|formation design/i);
  const p2 = findLand(/bannière web académie|bannière pâtisserie|yaourt/i);
  const p3 = find(/anniversaire éditorial|soirée blanche|pool party/i);
  const shot = (a, cls) => a ? `<a class="fan-shot ${cls}" href="/studio/${a.id}" aria-label="Modifier ${esc(a.title)} dans Studio"><img src="${esc(a.scene || a.thumb)}" alt="${esc(a.title)}" loading="lazy" decoding="async"></a>` : "";
  return `<section class="studio-band" aria-labelledby="hs">
<div class="studio-band-in">
<div class="sb-copy">
<p class="sb-kicker">GratLab Studio</p>
<h2 id="hs">Éditez chaque calque directement dans votre navigateur.</h2>
<p class="sb-lead">Remplacez un texte, changez les couleurs ou la typographie, importez vos images, activez les repères magnétiques et exportez en PNG, JPG, WebP ou PDF haute définition.</p>
<ul class="sb-points">
  <li>Multi-pages, calques nommés et historique annuler/rétablir</li>
  <li>Grille, marges de sécurité et alignement précis</li>
  <li>Sauvegarde automatique dans votre navigateur (Mon espace)</li>
</ul>
<div class="sb-actions">
<a class="btn primary big" href="/studio/new">${ICON.edit}Lancer le Studio</a>
<a class="sb-link" href="/espace">Voir mes projets →</a>
</div>
</div>
<div class="sb-fan">
${shot(p2, "f-back")}
${shot(p3, "f-right")}
${shot(p1, "f-front")}
</div>
</div>
</section>`;
}

const LICENCE = `<section class="trio" aria-label="Avantages GratLab Assets">
<div><span class="trio-num">01</span><h2>Aperçu fidèle à l’éditable</h2><p>Chaque modèle vedette affiche le rendu exact de son document à calques. Aucune mauvaise surprise à l’ouverture.</p></div>
<div><span class="trio-num">02</span><h2>Gratuit et sans inscription</h2><p>Personnalisez vos modèles, sauvegardez vos projets dans votre navigateur et exportez en HD sans filigrane.</p></div>
<div><span class="trio-num">03</span><h2>Sources & licences transparentes</h2><p>Nos créations originales sont libres d’usage. Chaque ressource importée mentionne sa source officielle, son auteur et sa licence.</p></div>
</section>`;

const crumbs = (...items) => `<nav class="crumbs" aria-label="Fil d’Ariane">${items.map((x, i) => (i ? '<span aria-hidden="true">/</span>' : "") + (x[1] ? `<a href="${x[1]}">${esc(x[0])}</a>` : `<span aria-current="page">${esc(x[0])}</span>`)).join("")}</nav>`;
const SORT_OPTS = [["recent", "Plus récents"], ["liked", "Plus populaires"], ["downloads", "Plus téléchargés"]];

function toolbar(meta, f = {}) {
  const act = f.category || "";
  const chips = `<a class="chip" href="/explorer" data-cat=""${!act ? ' aria-current="true"' : ""}>Tout</a>` + meta.categories.filter((c) => c.count > 0).map((c) => `<a class="chip" href="/explorer?category=${c.slug}" data-cat="${esc(c.name)}"${act === c.name ? ' aria-current="true"' : ""}>${esc(c.name)}</a>`).join("");
  const sort = f.sort === "popular" ? "downloads" : f.sort || "recent";
  const ori = f.orientation || "";
  const tp = f.type || "";
  const hasAny = Boolean(f.q || f.format || ori || tp || act || (f.sort && f.sort !== "recent"));
  return `<div class="toolbar" id="toolbar">${meta.categories.length ? `<nav class="chips scroll" id="chips" aria-label="Filtrer par catégorie">${chips}</nav>` : ""}
<div class="selects">
<label class="sel"><span>Type</span><select id="type"><option value="">Tous</option><option value="template"${tp === "template" ? " selected" : ""}>Modèles éditables</option><option value="resource"${tp === "resource" ? " selected" : ""}>Ressources importées</option></select></label>
<label class="sel"><span>Dimensions</span><select id="orientation"><option value="">Toutes</option><option value="wide"${ori === "wide" ? " selected" : ""}>Paysage</option><option value="tall"${ori === "tall" ? " selected" : ""}>Portrait</option><option value="square"${ori === "square" ? " selected" : ""}>Carré</option></select></label>
<label class="sel"><span>Format</span><select id="format"><option value="">Tous</option>${meta.formats.map((x) => `<option value="${esc(x.name)}"${f.format === x.name ? " selected" : ""}>${esc(x.name.toUpperCase())} (${x.count})</option>`).join("")}</select></label>
<label class="sel"><span>Trier par</span><select id="sort">${SORT_OPTS.map(([v, l]) => `<option value="${v}"${sort === v ? " selected" : ""}>${l}</option>`).join("")}</select></label>
<button class="btn ghost small" id="resetBtn" type="button"${hasAny ? "" : " hidden"}>Réinitialiser</button></div></div>`;
}

const results = (l, label) => `<p class="result-line" id="resultLine" role="status" aria-live="polite">${label || ""}</p>`;
const moreBlock = (l) => `<p id="loadingRow" class="muted" role="status" hidden>Chargement…</p>
<div id="error" class="empty" role="alert" hidden><h2>Chargement impossible</h2><p>La liste n’a pas pu être récupérée. Vérifiez votre connexion puis réessayez.</p><button class="btn" id="retryBtn" type="button">Réessayer</button></div>
<div class="more"><button class="btn" id="moreBtn" type="button"${l.hasMore ? "" : " hidden"}>Afficher plus</button></div>
<div id="empty" class="empty" role="status"${l.total ? " hidden" : ""}><h2 id="emptyTitle">${l.total ? "Aucun résultat" : "Aucune ressource pour le moment"}</h2><p id="emptyText">${l.total ? "" : "De nouveaux fichiers arrivent bientôt. Revenez un peu plus tard."}</p><button class="btn" id="resetBtn2" type="button" hidden>Réinitialiser les filtres</button></div>`;
function resultLabel(total, f) {
  if (!total) return "";
  return `${total} ressource${total > 1 ? "s" : ""}${f && f.q ? ` pour « ${esc(f.q)} »` : ""}`;
}

function detail(a, meta, similar, dlError) {
  const L = a.layers;
  const sample = Boolean(L && L.editable.length);
  const when = (() => { try { return new Date(a.createdAt).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }); } catch { return ""; } })();
  const fmt = a.format.toUpperCase();
  const srcLink = safeHref(a.sourceUrl);
  const commercialLabel = a.commercialOk === true ? "Autorisé" : a.commercialOk === false ? "Non autorisé" : "À vérifier";
  return `<article class="detail" itemscope itemtype="https://schema.org/ImageObject">
${crumbs(["Accueil", "/"], [a.category, "/c/" + slugify(a.category)], [a.title])}
<div class="detail-grid">
<div class="detail-main">
<div class="ctx-switch" role="tablist" aria-label="Contexte d’aperçu" id="ctxSwitch">
  <button type="button" role="tab" aria-selected="true" data-ctx="exact">Aperçu exact</button>
  <button type="button" role="tab" aria-selected="false" data-ctx="frame">Cadre éditorial</button>
  <button type="button" role="tab" aria-selected="false" data-ctx="phone">Écran mobile</button>
</div>
<div class="detail-media ctx-exact${a.transparent ? " transp" : ""}" id="detailStage" style="--tint:${esc(a.color)}">
  <button type="button" id="zoomBtn" class="zoom" aria-label="Agrandir l’aperçu" data-src="${esc(a.preview)}"${a.transparent ? ' data-transparent="1"' : ""}>
    <img src="${esc(a.preview)}" alt="Aperçu de ${esc(a.title)}" width="${a.width}" height="${a.height}" fetchpriority="high" itemprop="contentUrl">
    <span class="zoom-hint">${ICON.zoom}Agrandir</span>
  </button>
</div>
<section class="detail-about"><h2 class="sub">À propos de cette ressource</h2><p class="detail-desc" itemprop="description">${esc(a.description)}</p>
${a.imported ? `<p class="note"><b>Ressource importée (non éditable en calques).</b> Source : ${esc(a.sourceLabel || a.source)} · Auteur : ${esc(a.creator || "Inconnue")} · Licence : ${esc(a.license || "Inconnue")}${a.attributionRequired ? " (attribution recommandée/requise)" : ""}.</p>` : ""}
${sample ? `<p class="note"><b>Textes d’exemple à personnaliser.</b> Les noms, dates et coordonnées affichés sont fictifs : remplacez-les avant toute utilisation.</p>` : ""}
${L ? `<details class="fold" open><summary>Voir les calques du fichier (${L.count} objet${L.count > 1 ? "s" : ""}${L.groups && L.groups.length ? ` · ${L.groups.length} dossiers PSD` : ""})</summary>${L.groups && L.groups.length ? `<h3 class="sub">Dossiers PSD structurés</h3><ul class="layers">${L.groups.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>` : ""}${L.editable.length ? `<h3 class="sub">Éléments modifiables (textes & photos)</h3><ul class="layers">${L.editable.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${!L.real ? `<ul class="layers">${L.names.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}${a.format === "psd" ? `<p class="note">Vrai fichier PSD multicalques généré depuis GratLab Studio. Export PNG, JPG, WebP, PDF et PSD immédiat.</p>` : ""}</details>` : ""}
${a.tags.length ? `<h3 class="sub">Mots-clés</h3><ul class="tags">${a.tags.map((t) => `<li><a href="/explorer?q=${encodeURIComponent(t)}">${esc(t)}</a></li>`).join("")}</ul>` : ""}</section>
</div>
<aside class="detail-side" aria-label="Informations et téléchargement">
<p class="d-cat"><a href="/c/${slugify(a.category)}">${esc(a.category)}</a>${a.imported ? ' <span class="d-origin">· Ressource importée</span>' : ' <span class="d-origin ok">· Modèle 100 % éditable</span>'}</p>
<h1 itemprop="name">${esc(a.title)}</h1>
${dlError ? `<p class="alert" role="alert">Ce fichier est momentanément indisponible. Réessayez plus tard.</p>` : ""}
${a.studio ? `<p class="actions-row"><a class="btn dark big" href="/studio/${a.id}" data-studio="${a.id}">${ICON.edit}Personnaliser dans GratLab Studio</a></p>` : ""}
<p class="actions-row"><a class="btn primary big" data-dl="${esc(a.title)}" href="/api/assets/${a.id}/download" rel="nofollow" download>${ICON.dl}${a.studio ? "Télécharger le visuel (HD)" : `Télécharger en ${esc(fmt)}`}</a></p>
<p class="actions-row two"><button class="btn" type="button" data-fav="${a.id}" aria-pressed="false" data-label="true"><span class="fav-ico">${ICON.heart}</span><span class="fav-txt">Ajouter aux favoris</span></button><button class="btn" type="button" id="shareBtn">${ICON.share}Partager</button></p>
<dl class="specs">
  <div><dt>Format</dt><dd>${esc(fmt)}</dd></div>
  <div><dt>Dimensions</dt><dd>${a.width} × ${a.height} px</dd></div>
  <div><dt>Source</dt><dd>${esc(a.sourceLabel || (a.imported ? a.source : "GratLab Studio"))}</dd></div>
  <div><dt>Licence</dt><dd>${esc(a.license || "Usage libre")}</dd></div>
</dl>
<details class="fold fold-specs"><summary>Provenance et détails techniques</summary><dl class="specs">
  <div><dt>Auteur</dt><dd>${esc(a.creator || "GratLab Assets")}</dd></div>
  <div><dt>Usage commercial</dt><dd>${esc(commercialLabel)}</dd></div>
  ${L ? `<div><dt>Calques</dt><dd>${L.count}</dd></div>` : ""}
  <div><dt>Poids</dt><dd>${mb(a.size)}</dd></div>
  ${when ? `<div><dt>Ajouté le</dt><dd>${esc(when)}</dd></div>` : ""}
  ${srcLink ? `<div><dt>Lien source</dt><dd><a href="${esc(srcLink)}" target="_blank" rel="noopener noreferrer">Ouvrir la source ↗</a></dd></div>` : ""}
</dl></details>
<p class="lic">${a.imported ? "Ressource indexée depuis une API officielle. Vérifiez toujours les conditions spécifiques de la licence avant usage commercial." : "Utilisation libre pour des projets personnels et commerciaux. La revente du fichier tel quel n’est pas autorisée."}</p>
</aside></div>
${similar && similar.length ? section("hs", "Vous pourriez aussi aimer", grid(similar), ["/c/" + slugify(a.category), "Toute la catégorie"]) : ""}
</article>
<dialog id="lightbox" class="lightbox" aria-label="Aperçu agrandi"><button class="close" id="lbClose" type="button" aria-label="Fermer">×</button><div class="lb-bg" role="group" aria-label="Fond de l’aperçu"><button type="button" data-bg="checker" aria-pressed="true">Transparent</button><button type="button" data-bg="light" aria-pressed="false">Clair</button><button type="button" data-bg="dark" aria-pressed="false">Sombre</button></div><div class="lb-scroll bg-checker"><img id="lbImg" alt="" src=""></div></dialog>`;
}

function renderPage(template, ctx) {
  const { kind, base, meta, list, asset, category, slug } = ctx;
  let title, desc, canonical, og = absolute(base, "/og.png"), robotsTag = "index, follow, max-image-preview:large", ld = [];
  let main = "", q = "";
  const org = { "@type": "Organization", "@id": base + "/#org", name: SITE, url: base + "/", logo: base + "/favicon.svg" };
  const site = { "@type": "WebSite", "@id": base + "/#site", url: base + "/", name: SITE, inLanguage: "fr", publisher: { "@id": base + "/#org" }, potentialAction: { "@type": "SearchAction", target: base + "/explorer?q={search_term_string}", "query-input": "required name=search_term_string" } };
  const itemList = (items, url) => ({ "@type": "ItemList", url, numberOfItems: items.length, itemListElement: items.map((a, i) => ({ "@type": "ListItem", position: i + 1, url: `${base}/a/${a.slug}`, name: a.title, image: absolute(base, a.thumb) })) });
  const crumbLd = (...it) => ({ "@type": "BreadcrumbList", itemListElement: it.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: url })) });

  if (kind === "home") {
    title = `${SITE} — Bibliothèque PSD & Studio graphique pour la communication africaine`;
    desc = HOME_DESC;
    canonical = base + "/";
    const proItems = list.items.filter((a) => a.proSeries);
    const otherItems = list.items.filter((a) => !a.proSeries);
    const orderRe = [/kora/i, /maquis/i, /sérum|serum/i, /jazz/i, /boulangerie/i, /dashboard/i, /cv|minimal/i, /wax.*soie|mode/i, /soie/i, /café|cafe/i, /soleil/i, /téléphone|telephone/i, /illustration|atelier/i, /youtube/i, /certificat/i, /terracotta/i, /flyer/i, /flash/i, /papier|visite/i, /olivier|lin/i];
    const rankOf = (a) => {
      if (a.imported) return 50;
      const idx = orderRe.findIndex((re) => re.test(a.title));
      return idx === -1 ? 99 : idx;
    };
    const showcase = [...proItems, ...[...otherItems].sort((a, b) => rankOf(a) - rankOf(b))].slice(0, 36);
    const topCols = (ctx.collections || []).slice(0, 6);
    const pick = (re, n = 4) => list.items.filter((a) => re.test(`${a.title} ${a.sector || ""} ${a.collectionSlug || ""} ${(a.tags || []).join(" ")}`)).slice(0, n);
    const themedBand = (id, heading, items, href, cta) => items.length ? section(id, heading, grid(items), [href, cta]) : "";
    const photosBand = section("hph", "Ressources & photos libres CC0", `<p class="lead tight">Parcourez des photos vérifiées CC0 et domaine public issues d’Openverse et Wikimedia Commons, avec traçabilité complète des licences.</p><ul class="chips">${["Afrique", "Portrait", "Nourriture", "Restaurant", "Mode", "Beauté", "Architecture", "Culture", "Commerce", "Formation", "Texture"].map((t) => `<li><a class="chip" href="/photos?q=${encodeURIComponent(t)}">${esc(t)}</a></li>`).join("")}</ul>`, ["/photos", "Toutes les ressources CC0 →"]);
    main = homeHero(meta, proItems.length ? proItems : showcase)
      + themedBand("hnew", "Nouveautés — Édition Prestige & Photo", proItems.slice(0, 12), "/explorer", "Voir tout le catalogue →")
      + galleryTabsSection(showcase)
      + themedBand("hdeuil", "Décès, hommages & faire-part", pick(/deces|obseques|remerciements|in memoriam|celebration de vie|itineraire/i, 4), "/collections/deces-hommages-funerailles", "Voir les hommages →")
      + themedBand("htrain", "Formations, ateliers & business", pick(/formation|atelier|sommet|business|academie|concours/i, 4), "/collections/education-formation-associations", "Voir les formations →")
      + themedBand("hevents", "Églises, veillées & concerts live", pick(/eglise|veillee|grace|culte|concert|gospel|pool party|soiree blanche/i, 4), "/collections/eglises-communications-religieuses", "Explorer →")
      + themedBand("hbday", "Anniversaires, mariages & invitations", pick(/mariage|save the date|faire-part|anniversaire|celebration/i, 4), "/collections/anniversaires-mariages-celebrations", "Voir la collection →")
      + themedBand("hpack", "Étiquettes, stickers & packaging produits", pick(/etiquette|sticker|packaging|shito|yaourt|bissap|jus/i, 4), "/collections/textile-packaging-publicite", "Voir le packaging →")
      + themedBand("hfood", "Restaurants, pâtisserie & traiteurs", pick(/patisserie|traiteur|gateau|menu|jollof|restaurant|maquis/i, 4), "/collections/restauration-alimentation", "Voir la collection →")
      + themedBand("hbeauty", "Beauté, coiffure & cosmétiques", pick(/coiffure|tresses|tarifs|cosmetique|beaute|sérum/i, 4), "/collections/beaute-mode-prestations", "Explorer →")
      + useCasesBand()
      + studioBand(proItems.length ? proItems : showcase)
      + (topCols.length ? section("hk", "Collections thématiques", `<ul class="col-strip">${topCols.map((c) => {
        const cov = (c.covers && c.covers[0]) || c.cover;
        return `<li class="cs-card"><a href="/collections/${c.slug}">${cov ? `<span class="cs-img" style="--tint:${esc(cov.color || "#ecece8")}"><img src="${esc(cov.scene || cov.thumb)}" alt="" loading="lazy" decoding="async"></span>` : ""}<span class="cs-body"><strong>${esc(c.title)}</strong><span>${esc(trunc(c.lead, 90))}</span></span></a></li>`;
      }).join("")}</ul>`, ["/collections", "Toutes les collections →"]) : "")
      + photosBand
      + LICENCE + faqHtml(HOME_FAQ);
    ld = [org, site, itemList(showcase, canonical), faqLd(HOME_FAQ)];
  } else if (kind === "explore") {
    const f = ctx.filters;
    q = f.q;
    title = f.q ? `${f.q} — résultats | ${SITE}` : `Catalogue & Modèles — ${SITE}`;
    desc = "Explorez les modèles éditables et ressources graphiques : filtrez par catégorie, type, orientation et format.";
    canonical = base + "/explorer";
    if (ctx.noindexQuery) robotsTag = "noindex, follow";
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Catalogue"])}<h1>Catalogue de ressources</h1><p class="lead">Recherchez par mot-clé, filtrez par usage, dimensions ou format, puis ouvrez directement dans GratLab Studio ou téléchargez.</p></section>
<section class="block" id="catalogue" aria-label="Catalogue">${toolbar(meta, f)}${results(list, resultLabel(list.total, f))}${grid(list.items, "grid")}${moreBlock(list)}</section>`;
    ld = [org, site, itemList(list.items, canonical), crumbLd(["Accueil", base + "/"], ["Catalogue", canonical])];
  } else if (kind === "categories") {
    title = `Catégories — ${SITE}`;
    desc = "Toutes les catégories de GratLab Assets : branding, réseaux sociaux, UI/UX, print, mockups et plus.";
    canonical = base + "/categories";
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Catégories"])}<h1>Catégories</h1><p class="lead">Parcourez la bibliothèque par univers créatif.</p></section>
<section class="block"><ul class="catcards big">${catCards(meta)}</ul></section>`;
    ld = [org, site, crumbLd(["Accueil", base + "/"], ["Catégories", canonical])];
  } else if (kind === "collections") {
    title = `Collections — ${SITE}`;
    desc = "Collections thématiques : branding, cartes de visite, affiches, menus, CV, UI et plus.";
    canonical = base + "/collections";
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Collections"])}<h1>Collections</h1><p class="lead">Des sélections éditoriales organisées par besoin concret.</p></section>
<section class="block"><ul class="colcards">${collCards(ctx.collections)}</ul></section>`;
    ld = [org, site, crumbLd(["Accueil", base + "/"], ["Collections", canonical])];
  } else if (kind === "workspace") {
    title = `Mon espace — ${SITE}`;
    desc = "Retrouvez vos projets enregistrés dans GratLab Studio et vos ressources favorites.";
    canonical = base + "/espace";
    robotsTag = "noindex, follow";
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Mon espace"])}<h1>Mon espace créatif</h1><p class="lead">Vos projets GratLab Studio et vos favoris sont conservés localement dans ce navigateur, sans compte requis.</p></section>
<section class="block ws" id="workspace">
  <div class="ws-tabs" role="tablist" aria-label="Sections de mon espace">
    <button type="button" class="ws-tab" role="tab" aria-selected="true" data-ws="projects">Projets Studio <span id="wsProjCount">0</span></button>
    <button type="button" class="ws-tab" role="tab" aria-selected="false" data-ws="favs">Favoris <span id="wsFavCount">0</span></button>
    <a class="btn primary small ws-new" href="/studio/new">${ICON.edit}Nouveau design</a>
  </div>
  <div id="wsProjectsPanel">
    <p id="wsProjLoading" class="muted">Chargement de vos projets…</p>
    <ul class="ws-grid" id="wsProjGrid"></ul>
    <div id="wsProjEmpty" class="empty fancy" hidden><h2>Aucun projet Studio enregistré</h2><p>Créez une composition ou personnalisez un modèle : vos sauvegardes apparaîtront ici automatiquement.</p><a class="btn primary" href="/studio/new">Créer un premier projet</a></div>
  </div>
  <div id="wsFavsPanel" hidden>
    <p id="wsFavLoading" class="muted" hidden>Chargement de vos favoris…</p>
    <ul class="grid" id="grid"></ul>
    <div id="wsFavEmpty" class="empty fancy" hidden><h2>Aucun favori pour l’instant</h2><p>Cliquez sur le cœur d’une ressource pour la retrouver ici à tout moment.</p><a class="btn primary" href="/explorer">Explorer le catalogue</a></div>
  </div>
</section>`;
    ld = [org, site];
  } else if (kind === "favorites") {
    title = `Mes favoris — ${SITE}`;
    desc = "Retrouvez les ressources que vous avez mises de côté.";
    canonical = base + "/favoris";
    robotsTag = "noindex, follow";
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Mon espace", "/espace"], ["Favoris"])}<h1>Mes favoris</h1><p class="lead">Vos favoris sont enregistrés dans ce navigateur. Retrouvez aussi vos créations dans <a class="textlink" href="/espace">Mon espace</a>.</p></section>
<section class="block" id="catalogue" aria-label="Favoris">${results(list, "")}<ul class="grid" id="grid"></ul>
<p id="favLoading" class="muted" role="status">Chargement…</p>
<div id="error" class="empty" role="alert" hidden><h2>Chargement impossible</h2><p>Vos favoris n’ont pas pu être récupérés. Vérifiez votre connexion puis réessayez.</p><button class="btn" id="retryBtn" type="button">Réessayer</button></div>
<div class="more"><button class="btn" id="moreBtn" type="button" hidden>Afficher plus</button></div>
<div id="favEmpty" class="empty fancy" hidden><h2>Aucun favori pour l’instant</h2><p>Touchez le cœur d’une ressource pour la garder ici et la retrouver plus tard.</p><a class="btn primary" href="/explorer">Explorer les ressources</a></div></section>`;
    ld = [org, site];
  } else if (kind === "category") {
    const i = INTRO[category] || { h: category, t: "" };
    title = `${i.h} — ${SITE}`;
    desc = trunc(`${i.t} Libres d’usage.`, 158);
    canonical = `${base}/c/${slug}`;
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Catégories", "/categories"], [category])}<h1>${esc(i.h)}</h1><p class="lead">${esc(i.t)}</p></section><section class="block" id="catalogue">${toolbar({ ...meta, categories: [] }, {})}${results(list, resultLabel(list.total))}${grid(list.items, "grid")}${moreBlock(list)}</section>${collLinks(base)}`;
    ld = [org, site, { "@type": "CollectionPage", name: i.h, url: canonical, description: i.t, isPartOf: { "@id": base + "/#site" } }, itemList(list.items, canonical), crumbLd(["Accueil", base + "/"], ["Catégories", base + "/categories"], [category, canonical])];
  } else if (kind === "collection") {
    const c = ctx.collection;
    title = `${c.title} — ${SITE}`;
    desc = trunc(c.lead + " Libres d’usage, sans inscription.", 158);
    canonical = `${base}/collections/${c.slug}`;
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Collections", "/collections"], [c.h])}<h1>${esc(c.h)}</h1><p class="lead">${esc(c.lead)}</p></section><section class="block" id="catalogue">${results(list, resultLabel(list.total))}${grid(list.items, "grid")}${moreBlock(list)}</section><section class="block prose">${c.body.map((t) => `<p>${esc(t)}</p>`).join("")}<p><a class="btn" href="/explorer">Voir tout le catalogue</a></p></section>` + faqHtml(c.faq) + collLinks(base, c.slug);
    ld = [org, site, { "@type": "CollectionPage", name: c.h, url: canonical, description: c.lead, isPartOf: { "@id": base + "/#site" } }, itemList(list.items, canonical), faqLd(c.faq), crumbLd(["Accueil", base + "/"], ["Collections", base + "/collections"], [c.h, canonical])];
  } else if (kind === "photos") {
    title = `Ressources pour graphistes (PNG, SVG, Photos, Palettes, Polices) — ${SITE}`;
    desc = "Bibliothèque complète pour graphistes : badges, icônes et ornements PNG/SVG transparents recolorables, photos et textures HD stockées localement, palettes HEX/CSS, polices TTF et formats prêts à créer.";
    canonical = base + "/photos";
    const topics = ["Tout", "Afrique", "Portrait", "Cuisine", "Mariage", "Anniversaire", "Beauté", "Wax", "Église", "Formation", "Boisson", "Hommage", "Texture", "Fond"];
    main = `<section class="page-head">${crumbs(["Accueil", "/"], ["Ressources"])}<h1>Ressources pour graphistes</h1><p class="lead">Éléments graphiques PNG transparents &amp; SVG recolorables, photos et textures HD stockées localement, palettes de direction artistique, polices TTF à télécharger et formats prêts pour le Studio.</p></section>
<div class="block rv" id="resVault">
<div class="rv-tabs" id="rvTabs" role="tablist" aria-label="Types de ressources">
<button type="button" class="rv-tab on" role="tab" aria-selected="true" data-rtab="elements">Éléments PNG / SVG</button>
<button type="button" class="rv-tab" role="tab" aria-selected="false" data-rtab="photos">Photos &amp; fonds HD</button>
<button type="button" class="rv-tab" role="tab" aria-selected="false" data-rtab="textures">Textures &amp; motifs</button>
<button type="button" class="rv-tab" role="tab" aria-selected="false" data-rtab="palettes">Palettes HEX</button>
<button type="button" class="rv-tab" role="tab" aria-selected="false" data-rtab="fonts">Polices (.ttf)</button>
<button type="button" class="rv-tab" role="tab" aria-selected="false" data-rtab="formats">Formats &amp; grilles</button>
</div>
<section id="rvElements" aria-label="Badges, icônes et ornements vectoriels"></section>
<section class="photos" id="photos" aria-label="Photos et textures libres" hidden>
<form class="pf" id="pf" role="search" autocomplete="off"><label class="sr" for="pq">Rechercher une photo</label><input id="pq" name="q" type="search" placeholder="Essayez « cuisine », « portrait », « wax », « mariage »…" enterkeyhint="search"><label class="sel"><span>Format</span><select id="po"><option value="">Tous</option><option value="wide">Paysage</option><option value="tall">Portrait</option><option value="square">Carré</option></select></label><label class="sel"><span>Type</span><select id="pt"><option value="photo">Photos &amp; fonds</option><option value="texture">Textures &amp; motifs</option><option value="illustration">Illustrations</option></select></label><button class="btn primary" type="submit">Rechercher</button></form>
<ul class="chips scroll" id="ptopics" aria-label="Thèmes">${topics.map((t) => `<li><button class="chip" type="button" data-q="${esc(t === "Tout" ? "" : t)}">${esc(t)}</button></li>`).join("")}</ul>
<p class="result-line" id="pstatus" role="status" aria-live="polite"></p>
<ul class="pgal" id="pg"></ul>
<div id="perr" class="empty" role="alert" hidden><h2>Recherche indisponible</h2><p id="perrText">La recherche de photos n’a pas répondu. Réessayez dans un instant.</p><button class="btn" id="pretry" type="button">Réessayer</button></div>
<div id="pempty" class="empty" role="status" hidden><h2>Aucun visuel trouvé</h2><p>Essayez un autre mot, ou retirez le filtre de format.</p></div>
<div class="more"><button class="btn" id="pmore" type="button" hidden>Afficher plus</button></div>
</section>
<section id="rvPalettes" aria-label="Palettes de couleurs" hidden></section>
<section id="rvFonts" aria-label="Polices à télécharger" hidden></section>
<section id="rvFormats" aria-label="Formats réseaux sociaux et impression" hidden></section>
<p class="note pnote2">Toutes les ressources (PNG transparents, SVG vectoriels, photos stockées localement, palettes et polices TTF) sont libres d’usage personnel et commercial, sans inscription.</p>
</div>
<dialog id="pdlg" class="pdlg" aria-label="Détail du visuel"><button class="close" id="pclose" type="button" aria-label="Fermer">×</button><div class="pd-img"><img id="pdimg" alt="" src=""></div><div class="pd-side"><h2 id="pdtitle"></h2><p class="muted" id="pdcredit"></p><p class="actions-row"><a class="btn primary big" id="pdstudio" href="/studio/new">${ICON.edit}Utiliser dans le Studio</a></p><p class="actions-row"><a class="btn big" id="pddl" href="#" download>${ICON.dl}Télécharger</a></p><p class="actions-row two"><button class="btn" id="pdcopy" type="button">Copier le crédit</button><a class="btn" id="pdsrc" href="#" target="_blank" rel="noopener noreferrer">Voir la source</a></p><p class="lic" id="pdlic"></p></div></dialog>
<script src="/resources-data.js?v=${V.resData}" defer></script>
<script src="/photos.js?v=${V.photos}" defer></script>`;
    ld = [org, site, { "@type": "CollectionPage", name: "Ressources pour graphistes", url: canonical, description: desc, isPartOf: { "@id": base + "/#site" } }, crumbLd(["Accueil", base + "/"], ["Ressources", canonical])];
  } else if (kind === "asset") {
    const a = asset, cs = slugify(a.category);
    title = `${a.title} | ${SITE}`;
    desc = trunc(a.description, 158);
    canonical = `${base}/a/${a.slug}`;
    og = absolute(base, a.format === "svg" ? a.thumb : a.preview);
    main = detail(a, meta, ctx.similar, ctx.dlError);
    ld = [org, site, {
      "@type": "ImageObject", name: a.title, description: a.description, contentUrl: absolute(base, a.preview), thumbnailUrl: absolute(base, a.thumb),
      encodingFormat: { psd: "image/vnd.adobe.photoshop", png: "image/png", svg: "image/svg+xml", jpg: "image/jpeg", webp: "image/webp" }[a.format],
      width: a.width, height: a.height, keywords: a.tags.join(", "), license: base + "/#licence",
      creator: { "@type": "Person", name: a.creator || SITE },
      datePublished: a.createdAt, acquireLicensePage: canonical, isAccessibleForFree: true, inLanguage: "fr"
    }, crumbLd(["Accueil", base + "/"], [a.category, `${base}/c/${cs}`], [a.title, canonical])];
  } else {
    title = `Visuel introuvable — ${SITE}`;
    desc = HOME_DESC;
    canonical = base + "/";
    robotsTag = "noindex, follow";
    main = `<section class="page-head"><h1>Cette ressource n’existe plus</h1><p class="lead">Elle a peut-être été retirée. Voici les derniers ajouts.</p></section><section class="block">${grid(list.items.slice(0, 12))}</section>`;
  }

  const head = `<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="${robotsTag}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:site_name" content="${SITE}"><meta property="og:locale" content="fr_FR">
<meta property="og:type" content="${kind === "asset" ? "article" : "website"}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(og)}">${kind === "asset" ? `<meta property="og:image:alt" content="${esc(asset.title)}">` : '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(og)}">
<script type="application/ld+json">${json({ "@context": "https://schema.org", "@graph": ld })}<\/script>`;
  const f = ctx.filters || {};
  const boot = json({
    collection: ctx.collection ? ctx.collection.slug : null,
    kind,
    category: kind === "explore" ? (f.category || null) : category || null,
    categorySlug: slug || null,
    assetId: asset ? asset.id : null,
    total: list.total,
    page: list.page,
    hasMore: list.hasMore,
    filters: kind === "explore" ? f : null,
    assetTitle: asset ? asset.title : null,
    assetSlug: asset ? asset.slug : null
  });
  const navCur = { home: "home", explore: "explore", category: "explore", categories: "explore", collections: "explore", collection: "explore", favorites: "workspace", workspace: "workspace", photos: "photos" }[kind];
  let out = template
    .replace("/styles.css", `/styles.css?v=${V.css}`)
    .replace("/app.js", `/app.js?v=${V.js}`)
    .replace("<!--HEAD-->", () => head)
    .replace("<!--MAIN-->", () => main)
    .replace("<!--BOOT-->", () => `<script type="application/json" id="boot">${boot}<\/script>`)
    .replace("<!--NAVCATS-->", () => meta.categories.filter((c) => c.count > 0).map((c) => `<li><a href="/c/${c.slug}">${esc(c.name)}</a></li>`).join(""))
    .replace("<!--YEAR-->", String(new Date().getFullYear()))
    .replace("<!--Q-->", () => esc(q));
  if (navCur) out = out.replace(`data-nav="${navCur}"`, `data-nav="${navCur}" aria-current="page"`);
  return out;
}

function sitemap(base, assets) {
  const { CATEGORIES } = require("./constants");
  const u = (loc, extra = "", lm) => `<url><loc>${esc(loc)}</loc>${lm ? `<lastmod>${new Date(lm).toISOString().slice(0, 10)}</lastmod>` : ""}${extra}</url>`;
  const latest = assets.reduce((m, a) => a.createdAt > m ? a.createdAt : m, assets[0] ? assets[0].createdAt : new Date());
  const rows = [
    u(base + "/", "", latest),
    u(base + "/explorer", "", latest),
    u(base + "/categories", "", latest),
    u(base + "/collections", "", latest),
    u(base + "/photos", "", latest),
    ...CATEGORIES.filter((c) => assets.some((a) => a.category === c)).map((c) => u(`${base}/c/${slugify(c)}`, "", latest)),
    ...COLLECTIONS.map((c) => u(`${base}/collections/${c.slug}`, "", latest)),
    ...assets.map((a) => u(`${base}/a/${a.slug}`, `<image:image><image:loc>${esc(absolute(base, a.thumb))}</image:loc><image:title>${esc(a.title)}</image:title></image:image>`, a.createdAt))
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${rows.join("\n")}
</urlset>`;
}

const robots = (base) => `User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin
Disallow: /favoris
Disallow: /espace
Disallow: /studio

Sitemap: ${base}/sitemap.xml
`;

module.exports = { renderPage, sitemap, robots };
