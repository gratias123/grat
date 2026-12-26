"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const dns = require("dns").promises;
const net = require("net");
const sharp = require("sharp");
const { CATEGORIES, slugify } = require("./constants");
const photos = require("./photos");

const ROOT = path.join(__dirname, "..");
const DATA_DIR = path.join(ROOT, "data");
const ORIGINALS_DIR = path.join(DATA_DIR, "storage", "originals");
const QUEUE_FILE = path.join(DATA_DIR, "discovery-queue.json");
const IMPORTED_FILE = path.join(DATA_DIR, "imported-assets.json");
const WATCHES_FILE = path.join(DATA_DIR, "discovery-watches.json");
const IMPORTED_PUB = path.join(ROOT, "public", "imported");
const THUMBS_DIR = path.join(IMPORTED_PUB, "thumbs");
const PREVIEWS_DIR = path.join(IMPORTED_PUB, "previews");

const MAX_BYTES = 12 * 1024 * 1024;
const MIME_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const UA = "GratLabAssets/2.0 (+https://gratlab-assets.vercel.app)";

const ALLOWED_HOSTS = [
  "wikimedia.org", "upload.wikimedia.org", "openverse.org", "api.openverse.org",
  "staticflickr.com", "live.staticflickr.com", "flickr.com", "stocksnap.io",
  "nappy.co", "metmuseum.org", "images.metmuseum.org", "clevelandart.org",
  "openaccess-cdn.clevelandart.org", "si.edu", "nypl.org", "rijksmuseum.nl",
  "europeana.eu", "rawpixel.com", "images.pexels.com", "pexels.com",
  "images.unsplash.com", "unsplash.com"
];

const FR_EN = {
  afrique: "africa", africain: "african", africaine: "african",
  affiche: "poster", affiches: "poster", branding: "branding",
  marque: "brand", identite: "identity", identité: "identity",
  logo: "logo", logos: "logo", carte: "card", cartes: "card",
  visite: "business card", restaurant: "restaurant", cafe: "coffee", café: "coffee",
  boulangerie: "bakery", menu: "menu", mode: "fashion", textile: "textile",
  wax: "african textile", packaging: "packaging", emballage: "packaging",
  beaute: "beauty", beauté: "beauty", cosmetique: "cosmetics", cosmétique: "cosmetics",
  interface: "ui", dashboard: "dashboard", mobile: "mobile",
  web: "web", bureau: "office", espace: "workspace", travail: "work",
  portrait: "portrait", architecture: "architecture", minimaliste: "minimal",
  minimal: "minimal", moderne: "modern", editorial: "editorial", éditorial: "editorial",
  abstrait: "abstract", texture: "texture", fond: "background",
  papier: "paper", lin: "linen", botanique: "botanical", nature: "nature",
  ville: "city", marche: "market", marché: "market", nourriture: "food",
  cuisine: "food", evenement: "event", événement: "event", concert: "concert",
  musique: "music", sport: "sport", technologie: "technology", tech: "technology",
  produit: "product", bouteille: "bottle", cv: "resume", presentation: "presentation",
  présentation: "presentation", carrousel: "carousel", brochure: "brochure",
  flyer: "flyer", illustration: "illustration", icone: "icon", icône: "icon",
  plage: "beach", fleur: "flower", fleurs: "flowers", soleil: "sunset"
};

const WORKFLOW_STAGES = [
  "found",
  "verified",
  "imported",
  "qa_checked",
  "classified",
  "validated",
  "published",
  "rejected"
];

function ensureDirs() {
  for (const d of [DATA_DIR, ORIGINALS_DIR, IMPORTED_PUB, THUMBS_DIR, PREVIEWS_DIR]) {
    fs.mkdirSync(d, { recursive: true });
  }
}

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  ensureDirs();
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

const clean = (s, n = 160) =>
  String(s || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, n);

const safeHttpUrl = (u) => {
  try {
    const x = new URL(String(u || ""));
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
};

function translateQuery(q) {
  return String(q || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => FR_EN[w] || FR_EN[w.normalize("NFD").replace(/[\u0300-\u036f]/g, "")] || w)
    .join(" ")
    .slice(0, 100) || "editorial design";
}

function isPrivateIp(ip) {
  const fam = net.isIP(ip);
  if (fam === 4) {
    const p = ip.split(".").map(Number);
    if (p[0] === 10 || p[0] === 127 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true;
    if (p[0] >= 224) return true;
    return false;
  }
  if (fam === 6) {
    const lo = ip.toLowerCase();
    return lo === "::1" || lo === "::" || lo.startsWith("fe80:") || lo.startsWith("fc") || lo.startsWith("fd") || lo.startsWith("::ffff:127.") || lo.startsWith("::ffff:10.") || lo.startsWith("::ffff:192.168.");
  }
  return true;
}

async function assertSafeUrl(rawUrl) {
  let u;
  try { u = new URL(String(rawUrl || "")); } catch { throw Object.assign(new Error("URL distante invalide"), { status: 400, expose: true }); }
  if (u.protocol !== "https:") {
    throw Object.assign(new Error("Seules les sources HTTPS vérifiées sont autorisées"), { status: 400, expose: true });
  }
  const host = u.hostname.toLowerCase();
  if (!ALLOWED_HOSTS.some((h) => host === h || host.endsWith("." + h))) {
    throw Object.assign(new Error("Domaine source non autorisé"), { status: 400, expose: true });
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw Object.assign(new Error("Adresse réseau bloquée"), { status: 400, expose: true });
    return u.toString();
  }
  const addrs = await dns.lookup(host, { all: true }).catch(() => []);
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) {
    throw Object.assign(new Error("Hôte distant non vérifiable ou réseau privé bloqué"), { status: 400, expose: true });
  }
  return u.toString();
}

async function safeFetchJson(url, headers = {}, timeout = 9000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": UA, Accept: "application/json", ...headers } });
    if (!r.ok) throw Object.assign(new Error(`Source HTTP ${r.status}`), { status: r.status === 429 ? 429 : 502, expose: true });
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

async function safeDownloadImage(rawUrl) {
  let current = rawUrl;
  for (let hop = 0; hop < 4; hop++) {
    const safe = await assertSafeUrl(current);
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 14000);
    try {
      const r = await fetch(safe, {
        signal: ctl.signal,
        redirect: "manual",
        headers: { "User-Agent": UA, Accept: "image/jpeg,image/png,image/webp,image/*;q=0.8" }
      });
      if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
        current = new URL(r.headers.get("location"), safe).toString();
        continue;
      }
      if (!r.ok) throw Object.assign(new Error(`Téléchargement impossible (${r.status})`), { status: 502, expose: true });
      const mime = String(r.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!MIME_EXT[mime]) {
        throw Object.assign(new Error("Format d’image non pris en charge (JPG, PNG, WebP uniquement)"), { status: 400, expose: true });
      }
      const cl = Number(r.headers.get("content-length") || 0);
      if (cl > MAX_BYTES) throw Object.assign(new Error("Fichier trop volumineux (max 12 Mo)"), { status: 400, expose: true });
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_BYTES) throw Object.assign(new Error("Fichier trop volumineux (max 12 Mo)"), { status: 400, expose: true });
      if (buf.length < 1024) throw Object.assign(new Error("Image vide ou invalide"), { status: 400, expose: true });
      return { buf, mime, ext: MIME_EXT[mime], finalUrl: safe };
    } finally {
      clearTimeout(t);
    }
  }
  throw Object.assign(new Error("Trop de redirections"), { status: 502, expose: true });
}

function getSourcesStatus() {
  return [
    { id: "openverse", label: "Openverse (CC0 / PDM / CC-BY)", available: true, requiresKey: false, note: "API officielle active. Aucun scraping." },
    { id: "wikimedia", label: "Wikimedia Commons", available: true, requiresKey: false, note: "API officielle active (domaine public et CC0)." },
    {
      id: "pexels",
      label: "Pexels",
      available: Boolean(process.env.PEXELS_API_KEY),
      requiresKey: true,
      envVar: "PEXELS_API_KEY",
      note: process.env.PEXELS_API_KEY ? "Clé active." : "Ajoutez PEXELS_API_KEY dans l’environnement pour activer."
    },
    {
      id: "unsplash",
      label: "Unsplash",
      available: Boolean(process.env.UNSPLASH_ACCESS_KEY),
      requiresKey: true,
      envVar: "UNSPLASH_ACCESS_KEY",
      note: process.env.UNSPLASH_ACCESS_KEY ? "Clé active." : "Ajoutez UNSPLASH_ACCESS_KEY dans l’environnement pour activer."
    },
    {
      id: "pinterest",
      label: "Pinterest",
      available: false,
      requiresKey: true,
      envVar: "PINTEREST_API_TOKEN",
      note: "Accès API partenaire officiel requis (aucune extraction non autorisée)."
    }
  ];
}

function classifyCategory(text, type) {
  const s = String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/logo|brand|identity|identite|monogram|packaging|label|etiquette/.test(s)) return "Logos & Branding";
  if (/mockup|phone|iphone|laptop|device|screen|frame/.test(s)) return "Mockups";
  if (/ui\b|ux\b|dashboard|interface|app\b|wireframe|icon|icone/.test(s)) return "Icônes & UI";
  if (/pattern|motif|texture|fabric|wax|textile|linen|lin\b|paper|papier/.test(s)) return "Motifs & Textures";
  if (/background|abstract|gradient|wallpaper|fond\b|soie|sky/.test(s)) return "Arrière-plans";
  if (/illustration|drawing|sketch|art\b|gouache|watercolor|painting/.test(s) || type === "illustration") return "Illustrations";
  if (/poster|affiche|flyer|menu|brochure|card|visite|resume|cv\b|print|magazine|book/.test(s)) return "Print & papeterie";
  if (/social|instagram|story|youtube|banner|banniere|carousel|carrousel/.test(s)) return "Réseaux sociaux";
  return "Digital & web";
}

function computeQualityScore({ width, height, title, creator, license, commercialOk, isDuplicate }) {
  let score = 0;
  const maxDim = Math.max(width || 0, height || 0);
  const minDim = Math.min(width || 0, height || 0);
  if (maxDim >= 1600 && minDim >= 900) score += 40;
  else if (maxDim >= 1200 && minDim >= 700) score += 32;
  else if (maxDim >= 800) score += 20;
  else if (maxDim >= 400) score += 10;

  if (width && height) {
    const ratio = width / height;
    if (ratio >= 0.45 && ratio <= 2.4) score += 15;
    else score += 6;
  }
  if (title && title.length >= 6 && title.toLowerCase() !== "photo") score += 15;
  if (creator && creator !== "Inconnue") score += 10;
  if (license && license !== "Inconnue") score += 10;
  if (commercialOk === true) score += 10;
  if (isDuplicate) score = Math.max(0, score - 25);
  return Math.min(100, Math.max(0, Math.round(score)));
}

function buildAutoDescription(item) {
  const src = item.sourceLabel || item.source || "une source officielle";
  const lic = item.license && item.license !== "Inconnue" ? `sous licence ${item.license}` : "à licence à vérifier";
  const dims = item.width && item.height ? ` (${item.width}×${item.height} px)` : "";
  const use = item.commercialOk === true
    ? "Réutilisable comme ressource visuelle ou fond dans GratLab Studio."
    : "Vérifiez les conditions d’attribution avant usage commercial.";
  return `Ressource importée depuis ${src}${dims}, ${lic}. ${use}`;
}

async function computeDhash(buf) {
  const { data } = await sharp(buf)
    .grayscale()
    .resize(9, 8, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let bits = "";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const idx = y * 9 + x;
      bits += data[idx] > data[idx + 1] ? "1" : "0";
    }
  }
  return BigInt("0b" + bits).toString(16).padStart(16, "0");
}

function hammingHex(a, b) {
  if (!a || !b || a.length !== b.length) return 64;
  let diff = BigInt("0x" + a) ^ BigInt("0x" + b);
  let count = 0;
  while (diff > 0n) {
    count += Number(diff & 1n);
    diff >>= 1n;
  }
  return count;
}

function loadQueue() {
  return readJson(QUEUE_FILE, []);
}

function saveQueue(items) {
  writeJson(QUEUE_FILE, items);
}

function loadImported() {
  return readJson(IMPORTED_FILE, []);
}

function saveImported(items) {
  writeJson(IMPORTED_FILE, items);
}

function loadWatches() {
  return readJson(WATCHES_FILE, []);
}

function saveWatches(items) {
  writeJson(WATCHES_FILE, items);
}

function detectDuplicate(candidate, existing) {
  for (const ex of existing) {
    if (candidate.sha256 && ex.sha256 && candidate.sha256 === ex.sha256) {
      return { duplicate: true, kind: "exact_sha256", matchId: ex.id, matchTitle: ex.title, distance: 0 };
    }
    if (candidate.dhash && ex.dhash) {
      const dist = hammingHex(candidate.dhash, ex.dhash);
      if (dist <= 6) {
        return { duplicate: true, kind: "visual_dhash", matchId: ex.id, matchTitle: ex.title, distance: dist };
      }
    }
    if (candidate.externalKey && ex.externalKey && candidate.externalKey === ex.externalKey) {
      return { duplicate: true, kind: "same_source_id", matchId: ex.id, matchTitle: ex.title, distance: 0 };
    }
  }
  return { duplicate: false, kind: null, matchId: null, matchTitle: null, distance: null };
}

function normalizeOpenverseItem(x, includeBy) {
  const lic = String(x.license || "").toLowerCase();
  const allowed = includeBy ? /^(cc0|pdm|by|by-sa)$/i.test(lic) : /^(cc0|pdm)$/i.test(lic);
  if (!allowed || !/^[0-9a-f-]{36}$/i.test(x.id || "")) return null;
  const fullUrl = safeHttpUrl(x.url);
  const thumbUrl = safeHttpUrl(x.thumbnail) || `https://api.openverse.org/v1/images/${x.id}/thumb/`;
  if (!fullUrl) return null;
  const isCc0 = lic === "cc0" || lic === "pdm";
  const license = lic === "pdm" ? "Domaine public" : lic === "cc0" ? "CC0" : `CC ${lic.toUpperCase()}`;
  const title = clean(x.title || (x.tags && x.tags[0] && x.tags[0].name) || "Ressource Openverse", 110);
  const creator = clean(x.creator || "", 80) || "Inconnue";
  const category = classifyCategory(`${title} ${(x.tags || []).map((t) => t.name).join(" ")}`, x.category);
  const item = {
    externalKey: `openverse:${x.id}`,
    source: "openverse",
    sourceLabel: clean(x.source || x.provider || "Openverse", 40) + " (Openverse)",
    sourceUrl: safeHttpUrl(x.foreign_landing_url),
    downloadUrl: fullUrl,
    previewUrl: `/photos/img/ov-${x.id}`,
    remoteThumb: thumbUrl,
    title,
    creator,
    license,
    commercialOk: isCc0 ? true : null,
    attributionRequired: !isCc0,
    width: Number(x.width) || null,
    height: Number(x.height) || null,
    tags: (x.tags || []).map((t) => clean(t.name, 28).toLowerCase()).filter(Boolean).slice(0, 8),
    category
  };
  item.qualityScore = computeQualityScore({ ...item, isDuplicate: false });
  item.description = buildAutoDescription(item);
  return item;
}

async function searchOpenverse(q, { page = 1, includeBy = false, orientation = "" } = {}) {
  const p = new URLSearchParams({
    q,
    license: includeBy ? "cc0,pdm,by" : "cc0,pdm",
    page: String(page),
    page_size: "16",
    mature: "false"
  });
  if (["wide", "tall", "square"].includes(orientation)) p.set("aspect_ratio", orientation);
  const base = process.env.OPENVERSE_BASE || "https://api.openverse.org/v1";
  const data = await safeFetchJson(`${base}/images/?${p}`);
  return (data.results || []).map((x) => normalizeOpenverseItem(x, includeBy)).filter(Boolean);
}

async function searchWikimedia(q, { page = 1, orientation = "" } = {}) {
  const base = process.env.WIKIMEDIA_BASE || "https://commons.wikimedia.org/w/api.php";
  const p = new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: `${q} filetype:bitmap`,
    gsrnamespace: "6",
    gsrlimit: "24",
    gsroffset: String((page - 1) * 24),
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "1200",
    origin: "*"
  });
  const data = await safeFetchJson(`${base}?${p}`);
  if (data && data.error && data.error.info) {
    throw Object.assign(new Error(`Wikimedia indisponible : ${clean(data.error.info, 90)}`), { status: 503, expose: true });
  }
  const pages = Object.values((data.query && data.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  const out = [];
  for (const pg of pages) {
    const ii = pg.imageinfo && pg.imageinfo[0];
    if (!ii || !MIME_EXT[String(ii.mime || "").toLowerCase()]) continue;
    const em = ii.extmetadata || {};
    const rawLic = clean(em.LicenseShortName && em.LicenseShortName.value, 50);
    const isFree = /^(cc0|cc[- ]?zero|public domain|pd\b)/i.test(rawLic);
    const isBy = /^cc[- ]by/i.test(rawLic) && !/nc|nd/i.test(rawLic);
    if (!isFree && !isBy) continue;
    const ratio = ii.width / (ii.height || 1);
    if (orientation === "wide" && ratio < 1.2) continue;
    if (orientation === "tall" && ratio > 0.85) continue;
    if (orientation === "square" && (ratio < 0.85 || ratio > 1.15)) continue;
    const title = clean(String(pg.title || "").replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "), 110) || "Ressource Wikimedia";
    const creator = clean(em.Artist && em.Artist.value, 80) || "Inconnue";
    const license = isFree ? (/cc0|zero/i.test(rawLic) ? "CC0" : "Domaine public") : rawLic;
    const item = {
      externalKey: `wikimedia:${pg.pageid}`,
      source: "wikimedia",
      sourceLabel: "Wikimedia Commons",
      sourceUrl: safeHttpUrl(ii.descriptionurl),
      downloadUrl: safeHttpUrl(ii.thumburl || ii.url),
      previewUrl: isFree ? `/photos/img/wm-${pg.pageid}` : safeHttpUrl(ii.thumburl || ii.url),
      remoteThumb: safeHttpUrl(ii.thumburl || ii.url),
      title,
      creator,
      license,
      commercialOk: isFree ? true : isBy ? true : null,
      attributionRequired: isBy,
      width: Number(ii.width) || null,
      height: Number(ii.height) || null,
      tags: [clean(q.split(/\s+/)[0] || "design", 24).toLowerCase()],
      category: classifyCategory(title, "photo")
    };
    item.qualityScore = computeQualityScore({ ...item, isDuplicate: false });
    item.description = buildAutoDescription(item);
    out.push(item);
  }
  return out.slice(0, 16);
}

async function searchPexels(q, { page = 1, orientation = "" } = {}) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) throw Object.assign(new Error("PEXELS_API_KEY non configurée"), { status: 400, expose: true });
  const p = new URLSearchParams({ query: q, page: String(page), per_page: "16" });
  if (orientation === "wide") p.set("orientation", "landscape");
  if (orientation === "tall") p.set("orientation", "portrait");
  if (orientation === "square") p.set("orientation", "square");
  const data = await safeFetchJson(`https://api.pexels.com/v1/search?${p}`, { Authorization: key });
  return (data.photos || []).map((ph) => {
    const title = clean(ph.alt || `Photo Pexels ${ph.id}`, 110);
    const item = {
      externalKey: `pexels:${ph.id}`,
      source: "pexels",
      sourceLabel: "Pexels",
      sourceUrl: safeHttpUrl(ph.url),
      downloadUrl: safeHttpUrl(ph.src && (ph.src.large2x || ph.src.large || ph.src.original)),
      previewUrl: safeHttpUrl(ph.src && (ph.src.medium || ph.src.large)),
      remoteThumb: safeHttpUrl(ph.src && ph.src.medium),
      title,
      creator: clean(ph.photographer || "", 80) || "Inconnue",
      license: "Pexels License",
      commercialOk: true,
      attributionRequired: false,
      width: Number(ph.width) || null,
      height: Number(ph.height) || null,
      tags: q.split(/\s+/).filter(Boolean).slice(0, 6),
      category: classifyCategory(title, "photo")
    };
    item.qualityScore = computeQualityScore({ ...item, isDuplicate: false });
    item.description = buildAutoDescription(item);
    return item;
  }).filter((x) => x.downloadUrl);
}

async function searchUnsplash(q, { page = 1, orientation = "" } = {}) {
  const key = process.env.UNSPLASH_ACCESS_KEY;
  if (!key) throw Object.assign(new Error("UNSPLASH_ACCESS_KEY non configurée"), { status: 400, expose: true });
  const p = new URLSearchParams({ query: q, page: String(page), per_page: "16" });
  if (orientation === "wide") p.set("orientation", "landscape");
  if (orientation === "tall") p.set("orientation", "portrait");
  if (orientation === "square") p.set("orientation", "squarish");
  const data = await safeFetchJson(`https://api.unsplash.com/search/photos?${p}`, { Authorization: `Client-ID ${key}` });
  return (data.results || []).map((ph) => {
    const title = clean(ph.alt_description || ph.description || `Photo Unsplash ${ph.id}`, 110);
    const item = {
      externalKey: `unsplash:${ph.id}`,
      source: "unsplash",
      sourceLabel: "Unsplash",
      sourceUrl: safeHttpUrl(ph.links && ph.links.html),
      downloadUrl: safeHttpUrl(ph.urls && (ph.urls.regular || ph.urls.full)),
      previewUrl: safeHttpUrl(ph.urls && (ph.urls.small || ph.urls.regular)),
      remoteThumb: safeHttpUrl(ph.urls && ph.urls.small),
      title,
      creator: clean(ph.user && ph.user.name || "", 80) || "Inconnue",
      license: "Unsplash License",
      commercialOk: true,
      attributionRequired: true,
      width: Number(ph.width) || null,
      height: Number(ph.height) || null,
      tags: q.split(/\s+/).filter(Boolean).slice(0, 6),
      category: classifyCategory(title, "photo")
    };
    item.qualityScore = computeQualityScore({ ...item, isDuplicate: false });
    item.description = buildAutoDescription(item);
    return item;
  }).filter((x) => x.downloadUrl);
}

async function searchDiscovery({ q = "", source = "all", page = 1, orientation = "", includeBy = false } = {}) {
  const enQ = translateQuery(q);
  const pg = Math.max(1, Math.min(20, parseInt(page, 10) || 1));
  const sources = [];
  if (source === "all") {
    sources.push("wikimedia", "openverse");
    if (process.env.PEXELS_API_KEY) sources.push("pexels");
    if (process.env.UNSPLASH_ACCESS_KEY) sources.push("unsplash");
  } else {
    sources.push(source);
  }
  const tasks = sources.map(async (s) => {
    if (s === "openverse") return { source: s, items: await searchOpenverse(enQ, { page: pg, includeBy, orientation }) };
    if (s === "wikimedia") return { source: s, items: await searchWikimedia(enQ, { page: pg, orientation }) };
    if (s === "pexels") return { source: s, items: await searchPexels(enQ, { page: pg, orientation }) };
    if (s === "unsplash") return { source: s, items: await searchUnsplash(enQ, { page: pg, orientation }) };
    throw Object.assign(new Error(`Source non disponible (${s})`), { status: 400, expose: true });
  });
  const settled = await Promise.allSettled(tasks);
  const existing = [...loadQueue(), ...loadImported()];
  const items = [];
  const errors = [];
  for (let i = 0; i < settled.length; i++) {
    const r = settled[i];
    if (r.status === "fulfilled") {
      for (const it of r.value.items) {
        const dup = detectDuplicate(it, existing);
        items.push({
          ...it,
          stage: "found",
          duplicate: dup,
          qualityScore: computeQualityScore({ ...it, isDuplicate: dup.duplicate })
        });
      }
    } else {
      errors.push({ source: sources[i], message: r.reason && r.reason.message || "Erreur source" });
    }
  }
  items.sort((a, b) => b.qualityScore - a.qualityScore);
  return { query: q, translatedQuery: enQ, page: pg, items, errors, sources: getSourcesStatus() };
}

async function importCandidate(candidate) {
  if (!candidate || typeof candidate !== "object") {
    throw Object.assign(new Error("Candidat invalide"), { status: 400, expose: true });
  }
  const downloadUrl = candidate.downloadUrl;
  if (!downloadUrl) throw Object.assign(new Error("URL de téléchargement manquante"), { status: 400, expose: true });

  ensureDirs();
  const downloaded = await safeDownloadImage(downloadUrl);
  const sha256 = crypto.createHash("sha256").update(downloaded.buf).digest("hex");

  // Validate image decode & inspect real dimensions using sharp
  const meta = await sharp(downloaded.buf, { failOn: "error" }).metadata();
  if (!meta.width || !meta.height) {
    throw Object.assign(new Error("Image corrompue ou dimensions illisibles"), { status: 400, expose: true });
  }
  const dhash = await computeDhash(downloaded.buf);

  const queue = loadQueue();
  const imported = loadImported();
  const dup = detectDuplicate({ sha256, dhash, externalKey: candidate.externalKey }, [...queue, ...imported]);

  const id = `dsc-${crypto.randomBytes(6).toString("hex")}`;
  const origFile = `${id}.${downloaded.ext}`;
  const origPath = path.join(ORIGINALS_DIR, origFile);
  const thumbFile = `${id}-t.webp`;
  const prevFile = `${id}.webp`;

  fs.writeFileSync(origPath, downloaded.buf);

  // Extract dominant average color safely
  let color = "#14171D";
  try {
    const stats = await sharp(downloaded.buf).stats();
    if (stats.dominant) {
      const hex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
      color = `#${hex(stats.dominant.r)}${hex(stats.dominant.g)}${hex(stats.dominant.b)}`;
    }
  } catch { /* fallback color */ }

  await sharp(downloaded.buf)
    .rotate()
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(THUMBS_DIR, thumbFile));

  await sharp(downloaded.buf)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(path.join(PREVIEWS_DIR, prevFile));

  const title = clean(candidate.title || "Ressource importée", 110);
  const creator = clean(candidate.creator || "", 80) || "Inconnue";
  const license = clean(candidate.license || "", 50) || "Inconnue";
  const category = CATEGORIES.includes(candidate.category) ? candidate.category : classifyCategory(title, "photo");
  const tags = Array.isArray(candidate.tags)
    ? candidate.tags.map((t) => clean(t, 28).toLowerCase()).filter(Boolean).slice(0, 10)
    : [];

  const commercialOk = candidate.commercialOk === true ? true : candidate.commercialOk === false ? false : null;
  const qualityScore = computeQualityScore({
    width: meta.width,
    height: meta.height,
    title,
    creator,
    license,
    commercialOk,
    isDuplicate: dup.duplicate
  });

  const stage = dup.duplicate ? "qa_checked" : (qualityScore >= 60 ? "classified" : "qa_checked");
  const now = new Date().toISOString();

  const record = {
    id,
    externalKey: clean(candidate.externalKey || `${candidate.source || "web"}:${sha256.slice(0, 16)}`, 120),
    source: clean(candidate.source || "official", 40),
    sourceLabel: clean(candidate.sourceLabel || candidate.source || "Source officielle", 60),
    sourceUrl: safeHttpUrl(candidate.sourceUrl),
    title,
    description: clean(candidate.description || buildAutoDescription({ sourceLabel: candidate.sourceLabel, license, width: meta.width, height: meta.height, commercialOk }), 400),
    category,
    tags,
    creator,
    license,
    commercialOk,
    attributionRequired: Boolean(candidate.attributionRequired),
    format: downloaded.ext,
    width: meta.width,
    height: meta.height,
    size: downloaded.buf.length,
    color,
    sha256,
    dhash,
    duplicate: dup,
    qualityScore,
    stage,
    originalPath: path.relative(ROOT, origPath),
    thumbPath: `/imported/thumbs/${thumbFile}`,
    previewPath: `/imported/previews/${prevFile}`,
    editable: false,
    imported: true,
    createdAt: now,
    updatedAt: now
  };

  queue.unshift(record);
  saveQueue(queue);
  return record;
}

function updateQueueItem(id, patch = {}) {
  const queue = loadQueue();
  const idx = queue.findIndex((x) => x.id === id);
  if (idx === -1) return null;
  const cur = queue[idx];
  const next = { ...cur };
  if (patch.title !== undefined) {
    const t = clean(patch.title, 120);
    if (!t) throw Object.assign(new Error("Titre requis"), { status: 400, expose: true });
    next.title = t;
  }
  if (patch.description !== undefined) next.description = clean(patch.description, 500);
  if (patch.category !== undefined && CATEGORIES.includes(patch.category)) next.category = patch.category;
  if (Array.isArray(patch.tags)) next.tags = patch.tags.map((t) => clean(t, 28).toLowerCase()).filter(Boolean).slice(0, 12);
  if (patch.stage !== undefined && WORKFLOW_STAGES.includes(patch.stage) && patch.stage !== "published") {
    next.stage = patch.stage;
  }
  next.updatedAt = new Date().toISOString();
  queue[idx] = next;
  saveQueue(queue);
  return next;
}

function deleteQueueItem(id) {
  const queue = loadQueue();
  const idx = queue.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  const [removed] = queue.splice(idx, 1);
  saveQueue(queue);

  // Also unpublish from imported-assets.json if it was published
  const imported = loadImported();
  const nextImported = imported.filter((x) => x.discoveryId !== id);
  if (nextImported.length !== imported.length) saveImported(nextImported);

  // Clean stored files safely within expected directories
  const safeUnlink = (dir, abs) => {
    const resolved = path.resolve(abs);
    if (resolved.startsWith(path.resolve(dir) + path.sep) && fs.existsSync(resolved)) {
      try { fs.unlinkSync(resolved); } catch {}
    }
  };
  if (removed.originalPath) safeUnlink(ORIGINALS_DIR, path.join(ROOT, removed.originalPath));
  if (removed.thumbPath) safeUnlink(THUMBS_DIR, path.join(ROOT, "public", removed.thumbPath.replace(/^\/+/, "")));
  if (removed.previewPath) safeUnlink(PREVIEWS_DIR, path.join(ROOT, "public", removed.previewPath.replace(/^\/+/, "")));
  return true;
}

function publishQueueItem(id) {
  const queue = loadQueue();
  const idx = queue.findIndex((x) => x.id === id);
  if (idx === -1) throw Object.assign(new Error("Élément introuvable dans la file"), { status: 404, expose: true });
  const item = queue[idx];
  if (item.stage === "rejected") {
    throw Object.assign(new Error("Impossible de publier une ressource rejetée"), { status: 400, expose: true });
  }
  const imported = loadImported();
  const existingIdx = imported.findIndex((x) => x.discoveryId === item.id);
  const maxId = imported.reduce((m, x) => Math.max(m, Number(x.numericId) || 5000), 5000);
  const numericId = existingIdx >= 0 ? imported[existingIdx].numericId : maxId + 1;
  const now = new Date().toISOString();

  const publishedRow = {
    numericId,
    discoveryId: item.id,
    externalKey: item.externalKey,
    title: item.title,
    description: item.description,
    category: item.category,
    tags: item.tags,
    format: item.format,
    file_path: item.previewPath,
    thumb_path: item.thumbPath,
    preview_path: item.previewPath,
    width: item.width,
    height: item.height,
    size: item.size,
    color: item.color,
    creator: item.creator,
    source: item.source,
    sourceLabel: item.sourceLabel,
    sourceUrl: item.sourceUrl,
    license: item.license,
    commercialOk: item.commercialOk,
    attributionRequired: item.attributionRequired,
    qualityScore: item.qualityScore,
    sha256: item.sha256,
    dhash: item.dhash,
    editable: false,
    imported: true,
    published: true,
    created_at: existingIdx >= 0 ? imported[existingIdx].created_at : now,
    updated_at: now
  };

  if (existingIdx >= 0) imported[existingIdx] = publishedRow;
  else imported.unshift(publishedRow);
  saveImported(imported);

  item.stage = "published";
  item.publishedAssetId = numericId;
  item.updatedAt = now;
  queue[idx] = item;
  saveQueue(queue);

  return { item, asset: publishedRow };
}

function getQueueSummary() {
  const queue = loadQueue();
  const byStage = {};
  for (const s of WORKFLOW_STAGES) byStage[s] = 0;
  for (const it of queue) byStage[it.stage] = (byStage[it.stage] || 0) + 1;
  return { total: queue.length, byStage, items: queue };
}

function listWatches() {
  return loadWatches();
}

function addWatch({ query, source = "all", category = "" }) {
  const q = clean(query, 80);
  if (!q) throw Object.assign(new Error("Requête requise"), { status: 400, expose: true });
  const watches = loadWatches();
  const w = {
    id: `w-${crypto.randomBytes(4).toString("hex")}`,
    query: q,
    source: ["all", "openverse", "wikimedia", "pexels", "unsplash"].includes(source) ? source : "all",
    category: CATEGORIES.includes(category) ? category : "",
    createdAt: new Date().toISOString(),
    lastRunAt: null,
    lastFoundCount: 0
  };
  watches.unshift(w);
  saveWatches(watches);
  return w;
}

function removeWatch(id) {
  const watches = loadWatches();
  const next = watches.filter((w) => w.id !== id);
  if (next.length === watches.length) return false;
  saveWatches(next);
  return true;
}

async function runWatch(id) {
  const watches = loadWatches();
  const w = watches.find((x) => x.id === id);
  if (!w) throw Object.assign(new Error("Veille introuvable"), { status: 404, expose: true });
  const res = await searchDiscovery({ q: w.query, source: w.source, page: 1 });
  w.lastRunAt = new Date().toISOString();
  w.lastFoundCount = res.items.length;
  saveWatches(watches);
  return { watch: w, ...res };
}

module.exports = {
  WORKFLOW_STAGES,
  getSourcesStatus,
  searchDiscovery,
  importCandidate,
  getQueueSummary,
  updateQueueItem,
  deleteQueueItem,
  publishQueueItem,
  loadImported,
  listWatches,
  addWatch,
  removeWatch,
  runWatch
};
