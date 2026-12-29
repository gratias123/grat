"use strict";
const fs = require("fs");
const path = require("path");
const OV = () => process.env.OPENVERSE_BASE || "https://api.openverse.org/v1";
const WM = () => process.env.WIKIMEDIA_BASE || "https://commons.wikimedia.org/w/api.php";
const UA = "GratLabAssets/1.0 (+https://gratlab-assets.vercel.app)";
const PAGE = 20;
const MAX_BYTES = 4.2 * 1024 * 1024;
const HOSTS = ["wikimedia.org", "staticflickr.com", "flickr.com", "stocksnap.io", "nappy.co", "metmuseum.org", "clevelandart.org", "si.edu", "nypl.org", "rijksmuseum.nl", "europeana.eu", "openverse.org", "rawpixel.com"];
const MIME = /^image\/(jpeg|png|webp)$/i;
const OV_ID = /^ov-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WM_ID = /^wm-\d{1,12}$/;
const LIB_ID = /^lib-[a-z0-9-]{1,80}$/;
const FR = {
  afrique: "africa", africain: "african", africaine: "african", marché: "market", marche: "market", nature: "nature", ville: "city", plage: "beach", mer: "sea", océan: "ocean", montagne: "mountain", forêt: "forest", foret: "forest", désert: "desert", desert: "desert", fleur: "flower", fleurs: "flowers", arbre: "tree", ciel: "sky", coucher: "sunset", soleil: "sun", nuit: "night", pluie: "rain", neige: "snow", riz: "rice", nourriture: "food", cuisine: "cooking", repas: "meal", fruit: "fruit", fruits: "fruits", légumes: "vegetables", café: "coffee", thé: "tea", boisson: "drink", bureau: "office", travail: "work", ordinateur: "computer", technologie: "technology", téléphone: "phone", telephone: "phone", livre: "book", livres: "books", école: "school", ecole: "school", étudiant: "student", enfant: "child", enfants: "children", famille: "family", femme: "woman", homme: "man", portrait: "portrait", personne: "person", sujet: "portrait", sport: "sport", football: "football", musique: "music", danse: "dance", route: "road", voiture: "car", moto: "motorcycle", bateau: "boat", avion: "airplane", pont: "bridge", maison: "house", architecture: "architecture", village: "village", paysage: "landscape", animal: "animal", animaux: "animals", oiseau: "bird", chat: "cat", chien: "dog", cheval: "horse", vache: "cow", tissu: "fabric", mode: "fashion", bijou: "jewelry", argent: "money", agriculture: "agriculture", champ: "field", eau: "water", feu: "fire", abstrait: "abstract", texture: "texture", fond: "background", vide: "empty", mariage: "wedding", fête: "party", fete: "party", santé: "health", sante: "health", médecin: "doctor", medecin: "doctor", commerce: "shop", boutique: "store", restaurant: "restaurant", chef: "chef", traiteur: "catering", patisserie: "pastry", pâtisserie: "pastry", boulangerie: "bakery", coiffure: "hairstyle", beaute: "beauty", beauté: "beauty", cosmetique: "cosmetics", cosmétique: "cosmetics", culture: "culture", festival: "festival", concert: "concert", profession: "business", entrepreneur: "entrepreneur", formation: "training", atelier: "workshop"
};
const buildLicenseTrace = ({ license, licenseVersion, licenseUrl, creator, source, landing }) => {
  const isPdm = /pdm|public domain|pd\b/i.test(String(license || ""));
  const licName = isPdm ? "Domaine public" : "CC0";
  const licUrl = httpUrl(licenseUrl) || (isPdm ? "https://creativecommons.org/publicdomain/mark/1.0/" : "https://creativecommons.org/publicdomain/zero/1.0/");
  const author = creator || "Auteur non précisé";
  const src = source || "Source officielle";
  return {
    license: licName,
    licenseVersion: licenseVersion || "1.0",
    licenseUrl: licUrl,
    attribution: isPdm ? `${author} — ${src} (Domaine public)` : `${author} — ${src} (CC0 1.0)`,
    commercialOk: true,
    modificationRights: true,
    redistributionNotes: isPdm ? "Usage commercial, modification et redistribution autorisés (domaine public)." : "Usage commercial, modification et redistribution autorisés sans obligation d’attribution (CC0 1.0).",
    verifiedAt: new Date().toISOString().slice(0, 10),
    pageUrl: httpUrl(landing)
  };
};
const translate = (q) => String(q || "").toLowerCase().split(/\s+/).filter(Boolean).map((w) => FR[w] || w).join(" ");
const cache = new Map();
const remember = (k, v, ttl) => {
  if (cache.size > 400) cache.delete(cache.keys().next().value);
  cache.set(k, { v, until: Date.now() + ttl });
  return v;
};
const recall = (k) => {
  const c = cache.get(k);
  if (c && c.until > Date.now()) return c.v;
  cache.delete(k);
  return null;
};
const trace = (where, r) => r.text().then((t) => console.error("photos", where, r.status, t.slice(0, 200))).catch(() => {});
const fail = (status, message) => Object.assign(new Error(message), { status, expose: true });
async function get(url, opt = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), opt.timeout || 8000);
  try {
    return await fetch(url, { signal: ctl.signal, redirect: opt.manual ? "manual" : "follow", headers: { "User-Agent": UA, Accept: opt.accept || "application/json", ...(opt.headers || {}) } });
  } finally {
    clearTimeout(t);
  }
}
let token = { v: null, until: 0 };
async function authHeaders() {
  const id = process.env.OPENVERSE_CLIENT_ID, secret = process.env.OPENVERSE_CLIENT_SECRET;
  if (!id || !secret) return {};
  if (token.v && token.until > Date.now()) return { Authorization: `Bearer ${token.v}` };
  try {
    const r = await fetch(`${OV()}/auth_tokens/token/`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA }, body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }) });
    const d = await r.json();
    if (d.access_token) token = { v: d.access_token, until: Date.now() + Math.max(60, (d.expires_in || 3600) - 120) * 1000 };
  } catch {
  }
  return token.v ? { Authorization: `Bearer ${token.v}` } : {};
}
const httpUrl = (u) => (/^https?:\/\//i.test(String(u || "")) ? String(u) : null);
const licenseLabel = (l) => (String(l).toLowerCase() === "pdm" ? "Domaine public" : "CC0");
const SOURCES = { flickr: "Flickr", wikimedia: "Wikimedia Commons", stocksnap: "StockSnap", nappy: "Nappy", met: "Metropolitan Museum", clevelandmuseum: "Cleveland Museum of Art", smithsonian: "Smithsonian", nypl: "NYPL", rijksmuseum: "Rijksmuseum", europeana: "Europeana" };
const sourceLabel = (s) => SOURCES[String(s || "").toLowerCase()] || String(s || "Source").slice(0, 40);
const clean = (s, n = 140) => String(s || "").replace(/<[^>]*>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim().slice(0, n);
let blockedUntil = 0;
async function openverse({ q, page, orientation, type }) {
  if (blockedUntil > Date.now()) throw fail(429, "Openverse en pause");
  const p = new URLSearchParams({ q, license: "cc0,pdm", page: String(page), page_size: String(PAGE), mature: "false", category: type === "illustration" ? "illustration" : "photograph" });
  if (["wide", "tall", "square"].includes(orientation)) p.set("aspect_ratio", orientation);
  const r = await get(`${OV()}/images/?${p}`, { headers: await authHeaders() });
  if (r.status === 429) blockedUntil = Date.now() + 10 * 60 * 1000;
  if (!r.ok) { await trace("openverse", r); throw fail(502, `Openverse ${r.status}`); }
  const d = await r.json();
  return {
    total: d.result_count || 0,
    hasMore: page < (d.page_count || 0),
    items: (d.results || []).filter((x) => /^[0-9a-f-]{36}$/i.test(x.id) && /^(cc0|pdm)$/i.test(x.license)).map((x) => {
      const creator = clean(x.creator || "", 80) || null;
      const source = sourceLabel(x.source || x.provider);
      const landing = httpUrl(x.foreign_landing_url);
      const traceMeta = buildLicenseTrace({ license: x.license, licenseVersion: x.license_version, licenseUrl: x.license_url, creator, source, landing });
      return {
        id: `ov-${x.id}`,
        title: clean(x.title || (x.tags && x.tags[0] && x.tags[0].name) || "Photo", 90),
        creator,
        creatorUrl: httpUrl(x.creator_url),
        source,
        landing,
        originalUrl: httpUrl(x.url),
        w: x.width || null,
        h: x.height || null,
        ...traceMeta
      };
    })
  };
}
const WM_QUERIES = (q) => [`${q} filetype:bitmap incategory:CC-Zero`, `${q} filetype:bitmap incategory:"Public domain"`, `${q} filetype:bitmap`];
async function wikimediaOne({ q, page, orientation }) {
  const p = new URLSearchParams({ action: "query", format: "json", generator: "search", gsrsearch: q, gsrnamespace: "6", gsrlimit: "50", gsroffset: String((page - 1) * 50), prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "600", origin: "*" });
  const r = await get(`${WM()}?${p}`);
  if (!r.ok) { await trace("wikimedia", r); throw fail(502, `Wikimedia ${r.status}`); }
  const d = await r.json();
  const pages = Object.values((d.query && d.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
  const items = [];
  for (const pg of pages) {
    const ii = pg.imageinfo && pg.imageinfo[0];
    if (!ii || !MIME.test(ii.mime || "")) continue;
    const em = ii.extmetadata || {};
    const lic = clean(em.LicenseShortName && em.LicenseShortName.value, 40);
    if (!/^(cc0|cc[- ]?zero|public domain|pd\b)/i.test(lic)) continue;
    const ratio = ii.width / ii.height;
    if (orientation === "wide" && ratio < 1.25 || orientation === "tall" && ratio > 0.8 || orientation === "square" && (ratio < 0.85 || ratio > 1.15)) continue;
    const creator = clean(em.Artist && em.Artist.value, 80) || null;
    const landing = httpUrl(ii.descriptionurl);
    const traceMeta = buildLicenseTrace({ license: lic, licenseVersion: "1.0", licenseUrl: httpUrl(em.LicenseUrl && em.LicenseUrl.value), creator, source: "Wikimedia Commons", landing });
    items.push({
      id: `wm-${pg.pageid}`,
      title: clean(String(pg.title || "").replace(/^File:/, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " "), 90) || "Photo",
      creator,
      creatorUrl: null,
      source: "Wikimedia Commons",
      landing,
      originalUrl: httpUrl(ii.url),
      w: ii.width,
      h: ii.height,
      ...traceMeta
    });
  }
  return { items, more: pages.length >= 50 && Boolean(d.continue) };
}
async function wikimedia({ q, page, orientation }) {
  const rs = await Promise.allSettled(WM_QUERIES(q).map((x) => wikimediaOne({ q: x, page, orientation })));
  const ok = rs.filter((x) => x.status === "fulfilled").map((x) => x.value);
  if (!ok.length) throw rs[0].reason;
  const seen = new Set(), items = [];
  for (const v of ok) for (const it of v.items) if (!seen.has(it.id)) { seen.add(it.id); items.push(it); }
  return { total: items.length, hasMore: ok.some((v) => v.more), items: items.slice(0, PAGE) };
}
let localCache = null;
let localMtime = 0;
const INDEX_FILE = path.join(__dirname, "library-index.json");
const DISK_CACHE = path.join(__dirname, "..", "data", "photos-cache");
const local = () => {
  try {
    const st = fs.statSync(INDEX_FILE);
    if (!localCache || st.mtimeMs !== localMtime) {
      localCache = JSON.parse(fs.readFileSync(INDEX_FILE, "utf8"));
      localMtime = st.mtimeMs;
    }
  } catch {
    if (!localCache) localCache = [];
  }
  return localCache;
};
const fold = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const ALL_WORDS = new Set(["tout", "tous", "all", "gratlab", "stock"]);
const localSearch = (raw, orientation, type = "") => {
  const qFold = fold(raw).trim();
  const isAll = !qFold || ALL_WORDS.has(qFold);
  const words = isAll ? [] : qFold.split(/\s+/).filter(Boolean);
  const scored = [];
  for (const it of local()) {
    const itemType = it.type || "photo";
    if (type === "illustration" && itemType !== "illustration") continue;
    if (type === "texture" && itemType !== "texture" && !(it.tags || []).some((t) => ["texture", "motif", "wax", "kente", "marbre", "papier"].includes(fold(t)))) continue;
    if (type === "photo" && !isAll && words.length === 0 && itemType !== "photo") continue;
    if (type === "photo" && itemType === "illustration" && !words.some((w) => ["fond", "texture", "wax", "motif", "illustration", "banniere", "cle"].includes(w))) {
      // Still allow browsing all visuals when browsing "Tout" / empty
      if (!isAll) continue;
    }
    const r = (it.w || 1) / (it.h || 1);
    if (orientation === "wide" && r < 1.2) continue;
    if (orientation === "tall" && r > 0.85) continue;
    if (orientation === "square" && (r < 0.82 || r > 1.18)) continue;
    if (!words.length) {
      scored.push({ it, score: itemType === "photo" ? 2 : 1 });
      continue;
    }
    const titleF = fold(it.title);
    const tagsF = (it.tags || []).map(fold);
    const hay = [titleF, fold(it.source), ...tagsF].join(" ");
    let hits = 0, score = 0;
    for (const w of words) {
      if (tagsF.includes(w)) { hits++; score += 6; }
      else if (tagsF.some((t) => t.includes(w))) { hits++; score += 4; }
      else if (titleF.includes(w)) { hits++; score += 3; }
      else if (hay.includes(w)) { hits++; score += 1; }
    }
    if (hits === words.length) scored.push({ it, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map(({ it: { tags, ...it } }) => ({
    ...it,
    thumb: `/library/${it.id.slice(4)}-t.webp`,
    full: `/library/${it.id.slice(4)}.webp`
  }));
};
const localUrl = (id, size) => (LIB_ID.test(id) && local().some((x) => x.id === id) ? `/library/${id.slice(4)}${size === "full" ? "" : "-t"}.webp` : null);
const safeDiskKey = (id, size) => `${String(id).replace(/[^a-z0-9_-]/gi, "")}_${size === "full" ? "f" : "t"}`;
function readDiskPhoto(id, size) {
  try {
    const base = path.join(DISK_CACHE, safeDiskKey(id, size));
    const metaPath = base + ".json";
    if (!fs.existsSync(metaPath)) return null;
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    const binPath = base + "." + (meta.ext || "jpg");
    if (!fs.existsSync(binPath)) return null;
    return { buf: fs.readFileSync(binPath), type: meta.type || "image/jpeg", title: meta.title || "Photo" };
  } catch {
    return null;
  }
}
function writeDiskPhoto(id, size, im) {
  try {
    fs.mkdirSync(DISK_CACHE, { recursive: true });
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[im.type] || "jpg";
    const base = path.join(DISK_CACHE, safeDiskKey(id, size));
    fs.writeFileSync(base + "." + ext, im.buf);
    fs.writeFileSync(base + ".json", JSON.stringify({ type: im.type, ext, title: im.title || "Photo" }));
  } catch {}
}
async function search({ q = "", page = 1, orientation = "", type = "photo", remote = false }) {
  const rawQ = String(q || "").trim();
  page = Math.min(50, Math.max(1, page | 0 || 1));
  const allLocal = localSearch(rawQ, orientation, type);
  // Fast local-first serving: return instantly from stored library unless user explicitly requests remote web search or local has 0 hits
  if (!remote && allLocal.length > 0) {
    const start = (page - 1) * PAGE;
    const slice = allLocal.slice(start, start + PAGE);
    return {
      total: allLocal.length,
      hasMore: start + PAGE < allLocal.length,
      items: slice,
      page,
      query: rawQ || "Tout",
      localOnly: true
    };
  }
  const mine = page === 1 ? allLocal.slice(0, PAGE) : [];
  try {
    const r = await searchRemote({ q: rawQ || "africa", page, orientation, type });
    return mine.length ? { ...r, items: [...mine, ...r.items], total: r.total + allLocal.length } : r;
  } catch (e) {
    if (allLocal.length) {
      const start = (page - 1) * PAGE;
      return { total: allLocal.length, hasMore: start + PAGE < allLocal.length, items: allLocal.slice(start, start + PAGE), page, query: rawQ || "Tout", localOnly: true, degraded: true };
    }
    throw e;
  }
}
async function searchRemote({ q = "", page = 1, orientation = "", type = "photo" }) {
  q = translate(String(q).replace(/[^\p{L}\p{N}\s'-]/gu, " ").trim().slice(0, 80)) || "landscape";
  page = Math.min(50, Math.max(1, page | 0 || 1));
  const key = `s|${q}|${page}|${orientation}|${type}`;
  const hit = recall(key);
  if (hit) return hit;
  let res = null, firstErr = null;
  try {
    res = await openverse({ q, page, orientation, type });
  } catch (e) {
    firstErr = e;
    if (!e.expose && e.status !== 429) console.error("photos openverse", e.name, e.message, e.cause && e.cause.code);
  }
  if ((!res || !res.items.length) && type !== "illustration") {
    try {
      const w = await wikimedia({ q, page, orientation });
      if (w.items.length || !res) res = w;
    } catch (e) {
      if (!res) throw firstErr || e;
    }
  }
  if (!res) throw firstErr || fail(502, "Source indisponible");
  res = { ...res, page, query: q, degraded: Boolean(firstErr) };
  return remember(key, res, res.items.length ? 10 * 60 * 1000 : 60 * 1000);
}
async function details(id) {
  const key = `d|${id}`;
  const hit = recall(key);
  if (hit) return hit;
  let d;
  if (OV_ID.test(id)) {
    const r = await get(`${OV()}/images/${id.slice(3)}/`, { headers: await authHeaders() });
    if (!r.ok) throw fail(r.status === 404 ? 404 : 502, "Photo indisponible");
    const x = await r.json();
    if (!/^(cc0|pdm)$/i.test(x.license)) throw fail(404, "Photo indisponible");
    d = { thumb: `${OV()}/images/${id.slice(3)}/thumb/`, full: httpUrl(x.url), title: clean(x.title, 90) };
  } else if (WM_ID.test(id)) {
    const p = new URLSearchParams({ action: "query", format: "json", pageids: id.slice(3), prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "1600", origin: "*" });
    const r = await get(`${WM()}?${p}`);
    if (!r.ok) throw fail(502, "Photo indisponible");
    const j = await r.json();
    const pg = Object.values((j.query && j.query.pages) || {})[0];
    const ii = pg && pg.imageinfo && pg.imageinfo[0];
    const lic = clean(ii && ii.extmetadata && ii.extmetadata.LicenseShortName && ii.extmetadata.LicenseShortName.value, 40);
    if (!ii || !/^(cc0|cc[- ]?zero|public domain|pd\b)/i.test(lic)) throw fail(404, "Photo indisponible");
    d = { thumb: ii.thumburl || ii.url, full: ii.thumburl || ii.url, title: clean(String(pg.title || "").replace(/^File:/, ""), 90) };
  } else throw fail(400, "Identifiant invalide");
  return remember(key, d, 60 * 60 * 1000);
}
const hostOk = (u) => {
  try {
    const x = new URL(u);
    const allow = process.env.PHOTOS_ALLOW_HTTP === "1";
    if (x.protocol !== "https:" && !(allow && x.protocol === "http:")) return false;
    if (allow) return true;
    return HOSTS.some((h) => x.hostname === h || x.hostname.endsWith("." + h));
  } catch {
    return false;
  }
};
async function fetchImage(url, headers = {}) {
  let u = url;
  for (let i = 0; i < 4; i++) {
    if (!hostOk(u)) return null;
    const r = await get(u, { accept: "image/*", timeout: 10000, headers, manual: true });
    if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
      u = new URL(r.headers.get("location"), u).toString();
      continue;
    }
    if (!r.ok) return null;
    const type = String(r.headers.get("content-type") || "").split(";")[0].trim();
    if (!MIME.test(type)) return null;
    const len = Number(r.headers.get("content-length") || 0);
    if (len > MAX_BYTES) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > MAX_BYTES) return null;
    return { buf, type };
  }
  return null;
}
async function image(id, size) {
  const cached = readDiskPhoto(id, size);
  if (cached) return cached;
  const d = await details(id);
  const auth = OV_ID.test(id) ? await authHeaders() : {};
  let out = null;
  if (size === "full" && d.full) out = await fetchImage(d.full);
  if (!out) out = await fetchImage(d.thumb, auth);
  if (!out) throw fail(502, "Image indisponible");
  const result = { ...out, title: d.title };
  writeDiskPhoto(id, size, result);
  return result;
}
module.exports = { search, image, translate, localUrl, PAGE, OV_ID, WM_ID, LIB_ID };
