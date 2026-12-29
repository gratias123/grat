"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const compression = require("compression");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { askGemini, AI_BUSY } = require("./lib/assistant");
const { sb, bucket, publicUrl, baseUrl, hasServiceKey } = require("./lib/supabase");
const { CATEGORIES, FORMATS, MAX_FILE_MB, slugify, CATEGORY_SLUGS } = require("./lib/constants");
const { renderPage, sitemap, robots } = require("./lib/seo");
const { BY_SLUG, COLLECTIONS, belongs } = require("./lib/collections");
const studio = require("./lib/studio");
const photos = require("./lib/photos");
const discovery = require("./lib/discovery");
const adminAuth = require("./lib/admin-auth");
const psdWriter = require("./lib/psd-writer");
const { runAiDesigner } = require("./lib/ai-designer");
try { require("./scripts/ensure-runtime").ensureRuntime(); } catch (_) {}

const PORT = process.env.PORT || 3e3;
const PAGE_SIZE = 24;
const SORTS = ["recent", "popular", "downloads", "liked", "oldest"];
const ORIENTATIONS = new Set(["wide", "tall", "square"]);
const ASSET_TYPES = new Set(["template", "resource"]);

const shortDesc = (d) => {
  const f = /installez les polices gratuites (.+?) \(Google Fonts\)/.exec(d || "");
  const s = String(d || "").replace(/ Fichier PSD à \d+ calques? : .*?(?= Textes modifiables| \d+×\d+ px\.)/, "").replace(/ Textes modifiables avec l’outil texte : .*?\(Google Fonts\)\./, "").replace(/ \d+×\d+ px\./, "").replace(" Libre d’usage pour vos projets personnels et commerciaux.", "").trim();
  return f ? `${s} Polices gratuites : ${f[1]}.` : s;
};
const COLS = "id, title, description, category, tags, format, file_path, thumb_path, width, height, size, color, downloads, likes, created_at";
const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

const supaOrigin = (() => {
  try { return new URL(baseUrl()).origin; } catch { return null; }
})();
const isProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
const previewFrameAncestors = isProd
  ? ["'self'"]
  : ["'self'", "https://aistudio.google.com", "https://*.google.com", "https://*.googleusercontent.com"];

app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "img-src": ["'self'", "data:", "blob:", "https://images.pexels.com", "https://images.unsplash.com", ...supaOrigin ? [supaOrigin] : []],
      "connect-src": ["'self'", ...supaOrigin ? [supaOrigin] : []],
      "script-src": ["'self'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "frame-ancestors": previewFrameAncestors,
      ...(isProd ? {} : { "upgrade-insecure-requests": null })
    }
  },
  frameguard: isProd ? { action: "sameorigin" } : false,
  crossOriginOpenerPolicy: isProd ? { policy: "same-origin" } : false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(compression());
const discoveryBodyParser = express.json({ limit: "256kb" });
const psdBodyParser = express.json({ limit: "12mb" });
app.use("/api/admin/discovery", discoveryBodyParser);
app.use("/api/studio/export-psd", psdBodyParser);
app.use("/api/studio/ai-designer", express.json({ limit: "256kb" }));
app.use(express.json({ limit: "20kb" }));

const apiLimiter = rateLimit({ windowMs: 6e4, limit: 240, standardHeaders: true, legacyHeaders: false });
const dlLimiter = rateLimit({ windowMs: 6e4, limit: 60, standardHeaders: true, legacyHeaders: false });
const imgLimiter = rateLimit({ windowMs: 6e4, limit: 500, standardHeaders: true, legacyHeaders: false });
const writeLimiter = rateLimit({ windowMs: 6e4, limit: 40, standardHeaders: true, legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 6e4, limit: 15, standardHeaders: true, legacyHeaders: false });

const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (status, message) => Object.assign(new Error(message), { status, expose: true });
const cdn = (s, swr = 300) => `public, max-age=0, s-maxage=${s}, stale-while-revalidate=${swr}`;

function layerInfo(desc) {
  const n = /PSD à (\d+) calques?/.exec(desc || "");
  const list = (/calques? : ([^.]+)\./.exec(desc || "") || [])[1];
  if (!n || !list) return null;
  const names = list.split(", ");
  return {
    count: Number(n[1]),
    names: names.map((x) => x.replace(/ \((modifiable|à personnaliser)\)$/, "")),
    editable: names.filter((x) => /\((modifiable|à personnaliser)\)$/.test(x)).map((x) => x.replace(/ \((modifiable|à personnaliser)\)$/, ""))
  };
}

let SHOWCASE = new Set();
try {
  SHOWCASE = new Set(
    fs.readdirSync(path.join(__dirname, "public", "showcase"))
      .filter((f) => f.endsWith(".webp") && !f.endsWith("-t.webp"))
      .map((f) => f.slice(0, -5))
  );
} catch (_) {}

function showcaseKey(thumbPath) {
  const m = /^\/demo\/thumbs\/([a-z0-9-]+)\.webp$/.exec(String(thumbPath || ""));
  return m && SHOWCASE.has(m[1]) ? m[1] : null;
}

let SCENES = new Set();
try { SCENES = new Set(require("./lib/scenes-index.json")); } catch (_) {}
function sceneUrl(thumbPath) {
  const m = /^\/demo\/thumbs\/([a-z0-9-]+)\.webp$/.exec(String(thumbPath || ""));
  return m && SCENES.has(m[1]) ? publicUrl(`/demo/scenes/${m[1]}.webp`) : null;
}

const safeExternalUrl = (u) => {
  try {
    const x = new URL(String(u || ""));
    return x.protocol === "https:" || x.protocol === "http:" ? x.toString() : null;
  } catch {
    return null;
  }
};

const PSD_GROUP_LABELS = {
  "00_GUIDES": "00 — Guides et repères",
  "01_BACKGROUND": "01 — Arrière-plan",
  "02_TEXTURES": "02 — Textures et voiles",
  "03_IMAGES_PRINCIPALES": "03 — Photos principales",
  "04_IMAGES_SECONDAIRES": "04 — Photos secondaires",
  "05_TITRES": "05 — Titres modifiables",
  "06_TEXTES": "06 — Textes & informations",
  "07_FORMES": "07 — Formes et encadrés",
  "08_ELEMENTS_DECORATIFS": "08 — Éléments décoratifs",
  "09_LOGOS": "09 — Emplacements logo",
  "10_COORDONNEES": "10 — Contacts & coordonnées"
};
const LAYER_CACHE = new Map();
function realLayerInfo(sk, description) {
  if (!sk) return layerInfo(description);
  if (LAYER_CACHE.has(sk)) return LAYER_CACHE.get(sk);
  const fp = path.join(__dirname, "public", "studio", "templates", `${sk}.json`);
  try {
    if (!fs.existsSync(fp)) {
      const fb = layerInfo(description);
      LAYER_CACHE.set(sk, fb);
      return fb;
    }
    const doc = JSON.parse(fs.readFileSync(fp, "utf8"));
    const objs = (doc.pages && doc.pages[0] && doc.pages[0].objects) || [];
    const groups = new Set();
    const editable = [];
    const names = [];
    for (const o of objs) {
      if (o.group) groups.add(PSD_GROUP_LABELS[o.group] || o.group);
      if (o.name) names.push(o.name);
      if (o.type === "text" && o.text) editable.push(`${o.name || "Texte"} : « ${String(o.text).replace(/\n/g, " ").slice(0, 42)} »`);
      else if (o.type === "image") editable.push(`${o.name || "Image"} (remplaçable)`);
    }
    const out = {
      count: objs.length,
      names: [...groups, ...names].slice(0, 32),
      groups: [...groups],
      editable: editable.slice(0, 24),
      real: true
    };
    LAYER_CACHE.set(sk, out);
    return out;
  } catch {
    return layerInfo(description);
  }
}

function publicAsset(r) {
  const isImported = Boolean(r.imported);
  const isPsd = r.format === "psd";
  const sk = showcaseKey(r.thumb_path);
  const isStudio = !isImported && studio.has(r.file_path);
  const thumb = isImported ? r.thumb_path : (sk ? `/showcase/${sk}-t.webp` : publicUrl(r.thumb_path));
  const scene = isImported ? (r.preview_path || r.file_path) : (sk ? `/showcase/${sk}.webp` : sceneUrl(r.thumb_path));
  const preview = isImported
    ? (r.preview_path || r.file_path)
    : (sk ? `/showcase/${sk}.webp` : (!isPsd && r.file_path ? publicUrl(r.file_path) : publicUrl(r.thumb_path.replace("/demo/thumbs/", "/demo/previews/"))));
  return {
    id: r.id,
    slug: `${r.id}-${slugify(r.title)}`,
    title: r.title,
    description: shortDesc(r.description),
    category: r.category,
    tags: r.tags || [],
    format: r.format,
    width: r.width,
    height: r.height,
    size: r.size,
    color: r.color,
    downloads: r.downloads || 0,
    likes: r.likes || 0,
    createdAt: r.created_at,
    transparent: (r.tags || []).includes("fond transparent"),
    layers: isImported ? null : realLayerInfo(sk, r.description),
    studio: isStudio,
    editable: isImported ? false : isStudio,
    imported: isImported,
    origin: isImported ? "imported" : "gratlab",
    proSeries: Boolean(r.proSeries),
    styleTag: r.styleTag || null,
    sector: r.sector || null,
    eventType: r.eventType || null,
    designType: r.designType || null,
    creator: isImported ? (r.creator || "Inconnue") : "GratLab Assets",
    source: isImported ? (r.source || "official") : "gratlab",
    sourceLabel: isImported ? (r.sourceLabel || r.source || "Source officielle") : "GratLab Studio",
    sourceUrl: isImported ? safeExternalUrl(r.sourceUrl) : null,
    license: isImported ? (r.license || "Inconnue") : "Usage libre GratLab",
    commercialOk: isImported ? (r.commercialOk === true ? true : r.commercialOk === false ? false : null) : true,
    attributionRequired: Boolean(r.attributionRequired),
    qualityScore: isImported ? (Number(r.qualityScore) || 0) : 100,
    collectionCode: r.collectionCode || null,
    collectionSlug: r.collectionSlug || null,
    thumb,
    scene,
    preview
  };
}

const parseId = (v) => {
  const id = Number(v);
  if (!Number.isSafeInteger(id) || id < 1) throw fail(400, "Identifiant invalide");
  return id;
};

function requireAdmin(req, res, next) {
  const token = adminAuth.extractToken(req);
  if (!adminAuth.verifyToken(token)) {
    return res.status(401).json({ error: "Accès refusé. Connectez-vous pour continuer." });
  }
  req.adminToken = token;
  next();
}

async function adminRpc(req, fn, args = {}) {
  const { data, error } = await sb().rpc(fn, { p_token: process.env.ADMIN_TOKEN || req.adminToken, ...args });
  if (error) {
    if (error.code === "42501") throw fail(401, "Accès refusé");
    throw error;
  }
  return data;
}

const noStore = (res) => res.set("Cache-Control", "no-store");
app.use("/api", apiLimiter);
app.use("/api/admin", (req, res, next) => { noStore(res); next(); });

let ALL = { at: 0, rows: null };
async function allAssets() {
  if (ALL.rows && Date.now() - ALL.at < 30000) return ALL.rows;
  const { data, error } = await sb().from("ga_assets").select(COLS).order("id", { ascending: false }).limit(5e3);
  if (error) throw error;
  ALL = { at: Date.now(), rows: data };
  return data;
}
async function collectionRows(c) {
  return (await allAssets()).filter((r) => belongs(c, r));
}
const coverFit = (r) => {
  const k = r.width / (r.height || 1);
  return k >= 0.7 && k <= 1.5 && !/^icone/i.test(String(r.file_path).split("/").pop());
};
const pickCovers = (rows, n) => {
  const show = rows.filter((r) => showcaseKey(r.thumb_path));
  const good = rows.filter((r) => !showcaseKey(r.thumb_path) && coverFit(r));
  const rest = rows.filter((r) => !showcaseKey(r.thumb_path) && !coverFit(r));
  return show.concat(good, rest).slice(0, n);
};
async function collectionSummary(c, n) {
  const rows = await collectionRows(c);
  return {
    slug: c.slug,
    title: c.title,
    lead: c.lead,
    count: rows.length,
    cover: rows[0] ? publicAsset(rows[0]) : null,
    covers: pickCovers(rows, n).map((r) => {
      const a = publicAsset(r);
      return a.transparent ? { ...a, color: "#ecece8" } : a;
    })
  };
}

async function getMeta() {
  const data = await allAssets();
  const byCat = {}, byFmt = {}, covers = {}, rowsByCat = {};
  let downloads = 0;
  let templatesCount = 0;
  let resourcesCount = 0;
  for (const r of data) {
    byCat[r.category] = (byCat[r.category] || 0) + 1;
    byFmt[r.format] = (byFmt[r.format] || 0) + 1;
    (rowsByCat[r.category] = rowsByCat[r.category] || []).push(r);
    downloads += r.downloads || 0;
    if (r.imported) resourcesCount++; else templatesCount++;
  }
  for (const k of Object.keys(rowsByCat)) {
    const p = pickCovers(rowsByCat[k], 2);
    const sel = p.length && p[0].width / (p[0].height || 1) > 1.3 ? p.slice(0, 1) : p;
    covers[k] = sel.map((r) => {
      const sk = showcaseKey(r.thumb_path);
      return {
        thumb: r.imported ? r.thumb_path : (sk ? `/showcase/${sk}-t.webp` : publicUrl(r.thumb_path)),
        color: /^icone/i.test(String(r.file_path).split("/").pop()) ? "#ecece8" : r.color || "#e8e8e8"
      };
    });
  }
  return {
    categories: CATEGORIES.map((name) => ({ name, slug: slugify(name), count: byCat[name] || 0, covers: covers[name] || [] })),
    formats: Object.entries(byFmt).map(([name, count]) => ({ name, count })),
    total: data.length,
    templatesCount,
    resourcesCount,
    downloads,
    uploadEnabled: hasServiceKey()
  };
}

function matchOrientationAsset(a, orientation) {
  if (!orientation || !a.width || !a.height) return true;
  const r = a.width / a.height;
  if (orientation === "wide") return r >= 1.2;
  if (orientation === "tall") return r <= 0.85;
  if (orientation === "square") return r > 0.85 && r < 1.2;
  return true;
}

async function searchAssets({ q = "", category = null, format = null, orientation = "", type = "", sector = "", style = "", event = "", sort = "recent", ids = null, page = 1, lim = PAGE_SIZE }) {
  const validOri = ORIENTATIONS.has(orientation) ? orientation : "";
  const validType = ASSET_TYPES.has(type) ? type : "";
  const { data, error } = await sb().rpc("ga_search_assets", {
    q: String(q).slice(0, 100),
    cat: CATEGORIES.includes(category) ? category : null,
    fmt: FORMATS.has(String(format)) ? String(format) : null,
    orientation: validOri || null,
    type: validType || null,
    sector: sector ? String(sector).slice(0, 60) : null,
    style: style ? String(style).slice(0, 60) : null,
    event: event ? String(event).slice(0, 60) : null,
    sort_by: SORTS.includes(sort) ? sort : "recent",
    ids,
    lim,
    off: (page - 1) * lim
  });
  if (error) throw error;
  let items = data.items.map(publicAsset);
  let total = data.total;
  // Ensure filters apply consistently even on external Supabase RPCs that ignore extra args
  if (validOri) items = items.filter((a) => matchOrientationAsset(a, validOri));
  if (validType === "template") items = items.filter((a) => !a.imported);
  if (validType === "resource") items = items.filter((a) => a.imported);
  return { items, page, pageSize: lim, total, hasMore: page * lim < total };
}

app.get("/api/meta", ah(async (req, res) => {
  res.set("Cache-Control", cdn(60));
  res.json(await getMeta());
}));

app.get("/api/suggest", ah(async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 60);
  const rows = await allAssets();
  if (!q) {
    const popularCats = CATEGORIES.filter((c) => rows.some((r) => r.category === c)).slice(0, 6);
    res.set("Cache-Control", cdn(60));
    return res.json({ queries: ["Affiche", "Menu", "Story", "Logo", "Dashboard", "CV", "Wax", "Mockup"], categories: popularCats, items: [] });
  }
  const tagCounts = new Map();
  const matched = [];
  for (const r of rows) {
    const hay = `${r.title} ${(r.tags || []).join(" ")} ${r.category}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    if (hay.includes(q)) {
      if (matched.length < 5) matched.push(publicAsset(r));
      for (const t of (r.tags || [])) {
        const nt = String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
        if (nt.includes(q)) tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      }
    }
  }
  const cats = CATEGORIES.filter((c) => c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().includes(q));
  const queries = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t).slice(0, 5);
  res.set("Cache-Control", cdn(30));
  res.json({ queries, categories: cats.slice(0, 4), items: matched.map((a) => ({ id: a.id, slug: a.slug, title: a.title, category: a.category, thumb: a.thumb, studio: a.studio })) });
}));

app.get("/api/assets", ah(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  let ids = null;
  if (req.query.ids) {
    ids = String(req.query.ids).split(",").map(Number).filter(Number.isSafeInteger).slice(0, 300);
    if (!ids.length) ids = [0];
  }
  if (req.query.collection) {
    const c = BY_SLUG[String(req.query.collection)];
    if (!c) throw fail(404, "Collection inconnue");
    ids = (await collectionRows(c)).map((r) => r.id);
    if (!ids.length) ids = [0];
  }
  const out = await searchAssets({
    q: req.query.q,
    category: req.query.category,
    format: req.query.format,
    orientation: String(req.query.orientation || ""),
    type: String(req.query.type || ""),
    sector: String(req.query.sector || ""),
    style: String(req.query.style || ""),
    event: String(req.query.event || ""),
    sort: req.query.sort,
    ids,
    page
  });
  res.set("Cache-Control", req.query.ids ? "no-store" : cdn(30));
  res.json(out);
}));

app.get("/api/assets/:id", ah(async (req, res) => {
  const id = parseId(req.params.id);
  const { data: row, error } = await sb().from("ga_assets").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!row) throw fail(404, "Introuvable");
  const { data: similar } = await sb().from("ga_assets").select(COLS).eq("category", row.category).neq("id", id).order("downloads", { ascending: false }).order("id", { ascending: false }).limit(8);
  res.set("Cache-Control", cdn(15));
  res.json({ ...publicAsset(row), similar: (similar || []).map(publicAsset) });
}));

const recentDl = new Map();
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|curl|wget|python-requests|headless/i;
async function fileAvailable(row) {
  if (row.file_path && row.file_path.startsWith("/")) {
    const publicDir = path.resolve(__dirname, "public");
    const rel = row.file_path.replace(/^\/+/, "");
    const f = path.resolve(publicDir, rel);
    return f.startsWith(publicDir + path.sep) && fs.existsSync(f);
  }
  try {
    const r = await fetch(publicUrl(row.file_path), { method: "HEAD", signal: AbortSignal.timeout(5000) });
    return r.ok;
  } catch {
    return false;
  }
}

app.get("/api/assets/:id/download", dlLimiter, ah(async (req, res) => {
  const id = parseId(req.params.id);
  const { data: row, error } = await sb().from("ga_assets").select("title, format, file_path").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!row) throw fail(404, "Introuvable");
  res.set("Cache-Control", "no-store");

  if (row.imported && row.file_path && row.file_path.startsWith("/imported/")) {
    const publicDir = path.resolve(__dirname, "public");
    const abs = path.resolve(publicDir, row.file_path.replace(/^\/+/, ""));
    if (abs.startsWith(path.join(publicDir, "imported") + path.sep) && fs.existsSync(abs)) {
      const nice = row.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "ressource";
      await sb().rpc("ga_bump", { asset_id: id, col: "downloads", delta: 1 });
      return res.set("Content-Type", "image/webp").set("Content-Disposition", `attachment; filename="${nice}.webp"`).sendFile(abs);
    }
  }

  if (!(await fileAvailable(row))) {
    const slug = studio.nameOf(row.file_path);
    const tplPath = path.join(__dirname, "public", "studio", "templates", `${slug}.json`);
    const showPath = path.join(__dirname, "public", "showcase", `${slug}.webp`);
    const reqFmt = String(req.query.format || "").toLowerCase();
    const nice = row.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "design";

    const countDownload = async () => {
      const key = `${req.ip}:${id}`, now = Date.now();
      if (req.method === "GET" && !BOT.test(req.get("user-agent") || "") && !(recentDl.get(key) > now - 6e5)) {
        recentDl.set(key, now);
        if (recentDl.size > 5e3) for (const [k, t] of recentDl) if (t < now - 6e5) recentDl.delete(k);
        await sb().rpc("ga_bump", { asset_id: id, col: "downloads", delta: 1 });
      }
    };

    // Real multi-layer Photoshop PSD generation on demand for every native template!
    if (reqFmt !== "png" && row.format === "psd" && /^[a-z0-9-]+$/i.test(slug) && fs.existsSync(tplPath)) {
      const doc = JSON.parse(fs.readFileSync(tplPath, "utf8"));
      const { buffer, meta } = await psdWriter.buildPsdBuffer(doc);
      await countDownload();
      return res
        .set("Content-Type", "application/octet-stream")
        .set("Content-Disposition", `attachment; filename="${nice}.psd"`)
        .set("X-GratLab-PSD-Layers", String(meta.layers))
        .set("X-GratLab-PSD-Text-Layers", String(meta.textLayers))
        .send(buffer);
    }

    if (SHOWCASE.has(slug) && fs.existsSync(showPath)) {
      const sharp = require("sharp");
      const pngBuf = await sharp(showPath).png({ compressionLevel: 7 }).toBuffer();
      await countDownload();
      return res.set("Content-Type", "image/png").set("Content-Disposition", `attachment; filename="${nice}.png"`).send(pngBuf);
    }
    return res.redirect(302, `/a/${id}-${slugify(row.title)}?dl=indisponible`);
  }
  const key = `${req.ip}:${id}`, now = Date.now();
  const counted = req.method === "GET" && !BOT.test(req.get("user-agent") || "") && !(recentDl.get(key) > now - 6e5);
  if (counted) {
    recentDl.set(key, now);
    if (recentDl.size > 5e3) for (const [k, t] of recentDl) if (t < now - 6e5) recentDl.delete(k);
    await sb().rpc("ga_bump", { asset_id: id, col: "downloads", delta: 1 });
  }
  const nice = row.title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "asset";
  res.redirect(302, `${publicUrl(row.file_path)}?download=${encodeURIComponent(`${nice}.${row.format}`)}`);
}));

const recentLikes = new Map();
app.post("/api/assets/:id/like", writeLimiter, ah(async (req, res) => {
  const id = parseId(req.params.id);
  const undo = Boolean(req.body && req.body.undo);
  const key = `${req.ip}:${id}:${undo ? "u" : "l"}`, now = Date.now();
  if (recentLikes.get(key) > now - 3e4) {
    const { data: row } = await sb().from("ga_assets").select("likes").eq("id", id).maybeSingle();
    if (!row) throw fail(404, "Introuvable");
    return res.json({ likes: row.likes });
  }
  recentLikes.set(key, now);
  if (recentLikes.size > 5e3) for (const [k, t] of recentLikes) if (t < now - 3e4) recentLikes.delete(k);
  const { data, error } = await sb().rpc("ga_bump", { asset_id: id, col: "likes", delta: undo ? -1 : 1 });
  if (error) throw error;
  if (data == null) throw fail(404, "Introuvable");
  res.json({ likes: Math.max(0, data) });
}));

const SVG_UNSAFE = /<script[\s>]|<foreignObject[\s>]|javascript\s*:|on[a-z]+\s*=/i;
const MAGIC = {
  psd: (b) => b.toString("latin1", 0, 4) === "8BPS",
  png: (b) => b[0] === 137 && b.toString("latin1", 1, 4) === "PNG",
  jpg: (b) => b[0] === 255 && b[1] === 216 && b[2] === 255,
  webp: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
  svg: (b) => {
    const head = b.toString("utf8", 0, 200);
    if (!/^\s*(<\?xml|<svg|<!--|<!DOCTYPE svg)/i.test(head)) return false;
    return !SVG_UNSAFE.test(b.toString("utf8", 0, 8192));
  }
};
async function magicOk(filePath, format) {
  try {
    const rangeEnd = format === "svg" ? 8191 : 255;
    const r = await fetch(publicUrl(filePath), { headers: { range: `bytes=0-${rangeEnd}` }, signal: AbortSignal.timeout(5000) });
    if (!r.ok) return false;
    const buf = Buffer.from(await r.arrayBuffer());
    return Boolean(MAGIC[format] && MAGIC[format](buf));
  } catch {
    return false;
  }
}

// --- Admin Auth & First-Run Setup ---
app.get("/api/admin/status", (req, res) => {
  res.json({
    ...adminAuth.getStatus(),
    supabaseConfigured: hasServiceKey(),
    uploadEnabled: hasServiceKey(),
    categories: CATEGORIES,
    formats: [...FORMATS],
    maxMb: MAX_FILE_MB
  });
});

app.post("/api/admin/setup", loginLimiter, (req, res) => {
  const password = req.body && req.body.password;
  const session = adminAuth.setupPassword(password);
  res.status(201).json({
    ok: true,
    session,
    uploadEnabled: hasServiceKey(),
    categories: CATEGORIES,
    formats: [...FORMATS],
    maxMb: MAX_FILE_MB
  });
});

app.post("/api/admin/login", loginLimiter, (req, res) => {
  const status = adminAuth.getStatus();
  if (!status.configured) {
    return res.status(409).json({ error: "Configuration initiale requise.", setupRequired: true });
  }
  const input = adminAuth.extractToken(req) || String(req.body && req.body.password || "");
  const verified = adminAuth.verifyCredentials(input);
  if (!verified) return res.status(401).json({ error: "Identifiant d’administration invalide." });
  res.json({
    ok: true,
    session: verified.session,
    mode: verified.mode,
    uploadEnabled: hasServiceKey(),
    categories: CATEGORIES,
    formats: [...FORMATS],
    maxMb: MAX_FILE_MB
  });
});

app.post("/api/admin/logout", (req, res) => {
  adminAuth.revokeSession(adminAuth.extractToken(req));
  res.json({ ok: true });
});

app.post("/api/admin/upload-urls", writeLimiter, requireAdmin, ah(async (req, res) => {
  const format = String(req.body && req.body.format || "").toLowerCase().replace("jpeg", "jpg");
  if (!FORMATS.has(format)) throw fail(400, "Format accepté : PNG, PSD, JPG, WEBP, SVG");
  const id = crypto.randomBytes(10).toString("hex");
  const filePath = `files/${id}.${format}`, thumbPath = `thumbs/${id}.webp`;
  const [f, t] = await Promise.all([bucket().createSignedUploadUrl(filePath), bucket().createSignedUploadUrl(thumbPath)]);
  if (f.error) throw f.error;
  if (t.error) throw t.error;
  res.json({ format, maxMb: MAX_FILE_MB, file: { path: filePath, url: f.data.signedUrl }, thumb: { path: thumbPath, url: t.data.signedUrl } });
}));

app.post("/api/admin/assets", writeLimiter, requireAdmin, ah(async (req, res) => {
  const b = req.body || {};
  const fm = /^files\/([a-f0-9]{20})\.(png|psd|jpg|webp|svg)$/.exec(String(b.filePath));
  const tm = /^thumbs\/([a-f0-9]{20})\.webp$/.exec(String(b.thumbPath));
  if (!fm || !tm || fm[1] !== tm[1] || fm[2] !== b.format) throw fail(400, "Chemins de fichiers invalides");
  const title = String(b.title || "").trim();
  if (!title || title.length > 120) throw fail(400, "Titre requis (120 caractères max)");
  if (!CATEGORIES.includes(b.category)) throw fail(400, "Catégorie invalide");
  const int = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  const [e1, e2] = await Promise.all([bucket().exists(b.filePath), bucket().exists(b.thumbPath)]);
  if (!e1.data || !e2.data) throw fail(400, "Fichier non reçu : relance l’envoi");
  const [fileOk, thumbOk] = await Promise.all([magicOk(b.filePath, b.format), magicOk(b.thumbPath, "webp")]);
  if (!fileOk || !thumbOk) {
    await bucket().remove([b.filePath, b.thumbPath]);
    throw fail(400, fileOk ? "La miniature doit être une image WEBP valide" : "Le contenu du fichier ne correspond pas au format annoncé");
  }
  const row = {
    title,
    description: String(b.description || "").trim().slice(0, 600),
    category: b.category,
    tags: (Array.isArray(b.tags) ? b.tags : []).map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 12),
    format: b.format,
    file_path: b.filePath,
    thumb_path: b.thumbPath,
    width: int(b.width, 0, 3e4),
    height: int(b.height, 0, 3e4),
    size: int(b.size, 0, MAX_FILE_MB * 1048576),
    color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#222222",
    published: b.published !== false
  };
  const { data, error } = await sb().from("ga_assets").insert(row).select("id").single();
  if (error) {
    await bucket().remove([b.filePath, b.thumbPath]);
    throw error;
  }
  ALL.at = 0;
  res.status(201).json({ id: data.id });
}));

app.get("/api/admin/stats", requireAdmin, ah(async (req, res) => {
  res.json(await adminRpc(req, "ga_admin_stats"));
}));

app.get("/api/admin/assets", requireAdmin, ah(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const lim = 30;
  const data = await adminRpc(req, "ga_admin_list", {
    q: String(req.query.q || "").slice(0, 100),
    cat: CATEGORIES.includes(req.query.category) ? req.query.category : null,
    st: ["published", "draft"].includes(req.query.status) ? req.query.status : "all",
    lim,
    off: (page - 1) * lim
  });
  res.json({
    total: data.total,
    page,
    hasMore: page * lim < data.total,
    items: data.items.map((r) => {
      const a = publicAsset(r);
      return { ...r, thumb: a.thumb, fileUrl: a.preview, slug: a.slug, imported: a.imported, sourceLabel: a.sourceLabel, license: a.license };
    })
  });
}));

app.patch("/api/admin/assets/:id", writeLimiter, requireAdmin, ah(async (req, res) => {
  const id = parseId(req.params.id);
  const b = req.body || {};
  const patch = {};
  if (b.title !== undefined) {
    const t = String(b.title).trim();
    if (!t || t.length > 120) throw fail(400, "Titre requis (120 caractères max)");
    patch.title = t;
  }
  if (b.description !== undefined) patch.description = String(b.description).slice(0, 600);
  if (b.category !== undefined) {
    if (!CATEGORIES.includes(b.category)) throw fail(400, "Catégorie invalide");
    patch.category = b.category;
  }
  if (b.tags !== undefined) {
    if (!Array.isArray(b.tags)) throw fail(400, "Mots-clés invalides");
    patch.tags = b.tags.map((t) => String(t).slice(0, 40));
  }
  if (b.published !== undefined) patch.published = Boolean(b.published);
  if (!Object.keys(patch).length) throw fail(400, "Rien à modifier");
  const row = await adminRpc(req, "ga_admin_update", { p_id: id, p: patch });
  if (!row) throw fail(404, "Introuvable");
  ALL.at = 0;
  res.json({ ok: true, item: { ...row, thumb: publicAsset(row).thumb, slug: `${row.id}-${slugify(row.title)}` } });
}));

const deleteAsset = ah(async (req, res) => {
  const id = parseId(req.params.id);
  const paths = await adminRpc(req, "ga_admin_delete", { p_id: id });
  if (!paths) throw fail(404, "Introuvable");
  let filesRemoved = false;
  if (hasServiceKey() && paths.file_path && !/^\//.test(paths.file_path)) {
    try {
      await bucket().remove([paths.file_path, paths.thumb_path]);
      filesRemoved = true;
    } catch {}
  }
  ALL.at = 0;
  res.json({ ok: true, filesRemoved });
});
app.delete("/api/admin/assets/:id", writeLimiter, requireAdmin, deleteAsset);
app.delete("/api/assets/:id", writeLimiter, requireAdmin, deleteAsset);

// --- Creative Discovery Admin API ---
app.get("/api/admin/discovery/sources", requireAdmin, (req, res) => {
  res.json({ sources: discovery.getSourcesStatus(), stages: discovery.WORKFLOW_STAGES });
});

app.get("/api/admin/discovery/search", requireAdmin, ah(async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  if (!q) throw fail(400, "Saisissez un mot-clé de recherche.");
  const source = String(req.query.source || "all");
  const page = parseInt(req.query.page, 10) || 1;
  const orientation = String(req.query.orientation || "");
  const includeBy = req.query.includeBy === "1";
  const result = await discovery.searchDiscovery({ q, source, page, orientation, includeBy });
  res.json(result);
}));

app.get("/api/admin/discovery/queue", requireAdmin, (req, res) => {
  res.json(discovery.getQueueSummary());
});

app.post("/api/admin/discovery/import", writeLimiter, requireAdmin, ah(async (req, res) => {
  const item = await discovery.importCandidate(req.body && req.body.candidate ? req.body.candidate : req.body);
  res.status(201).json({ ok: true, item });
}));

app.post("/api/admin/discovery/import-batch", writeLimiter, requireAdmin, ah(async (req, res) => {
  const list = Array.isArray(req.body && req.body.candidates) ? req.body.candidates.slice(0, 12) : [];
  if (!list.length) throw fail(400, "Aucun élément sélectionné.");
  const imported = [];
  const errors = [];
  for (const c of list) {
    try {
      imported.push(await discovery.importCandidate(c));
    } catch (e) {
      errors.push({ title: c && c.title || "Élément", error: e.message || "Erreur import" });
    }
  }
  res.json({ ok: true, imported, errors });
}));

app.patch("/api/admin/discovery/item/:id", writeLimiter, requireAdmin, (req, res) => {
  const id = String(req.params.id || "");
  if (!/^dsc-[a-f0-9]{12}$/.test(id)) throw fail(400, "Identifiant invalide");
  const updated = discovery.updateQueueItem(id, req.body || {});
  if (!updated) throw fail(404, "Élément introuvable");
  res.json({ ok: true, item: updated });
});

app.delete("/api/admin/discovery/item/:id", writeLimiter, requireAdmin, (req, res) => {
  const id = String(req.params.id || "");
  if (!/^dsc-[a-f0-9]{12}$/.test(id)) throw fail(400, "Identifiant invalide");
  const removed = discovery.deleteQueueItem(id);
  if (!removed) throw fail(404, "Élément introuvable");
  ALL.at = 0;
  res.json({ ok: true });
});

app.post("/api/admin/discovery/publish/:id", writeLimiter, requireAdmin, (req, res) => {
  const id = String(req.params.id || "");
  if (!/^dsc-[a-f0-9]{12}$/.test(id)) throw fail(400, "Identifiant invalide");
  const result = discovery.publishQueueItem(id);
  ALL.at = 0;
  res.json({ ok: true, ...result });
});

app.get("/api/admin/discovery/watches", requireAdmin, (req, res) => {
  res.json({ watches: discovery.listWatches() });
});

app.post("/api/admin/discovery/watches", writeLimiter, requireAdmin, (req, res) => {
  const watch = discovery.addWatch(req.body || {});
  res.status(201).json({ ok: true, watch });
});

app.delete("/api/admin/discovery/watches/:id", writeLimiter, requireAdmin, (req, res) => {
  const id = String(req.params.id || "");
  if (!/^w-[a-f0-9]{8}$/.test(id)) throw fail(400, "Identifiant invalide");
  if (!discovery.removeWatch(id)) throw fail(404, "Veille introuvable");
  res.json({ ok: true });
});

app.post("/api/admin/discovery/watches/:id/run", writeLimiter, requireAdmin, ah(async (req, res) => {
  const id = String(req.params.id || "");
  if (!/^w-[a-f0-9]{8}$/.test(id)) throw fail(400, "Identifiant invalide");
  const result = await discovery.runWatch(id);
  res.json(result);
}));

app.get("/api/studio/templates", ah(async (req, res) => {
  const rows = await allAssets();
  const items = [];
  for (const r of rows) {
    if (r.imported) continue;
    const d = studio.info(r.file_path);
    if (!d) continue;
    const a = publicAsset(r);
    items.push({ id: a.id, title: a.title, category: a.category, thumb: a.thumb, tags: (a.tags || []).slice(0, 12), w: d.w, h: d.h, texts: d.texts, images: d.images, flagship: Boolean(d.flagship) });
  }
  res.set("Cache-Control", cdn(300, 3600)).json({ items });
}));

app.get("/api/studio/template/:id", ah(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const r = Number.isSafeInteger(id) ? (await allAssets()).find((x) => x.id === id) : null;
  const tplUrl = r && !r.imported ? studio.urlOf(r.file_path) : null;
  if (!r || !tplUrl) return res.status(404).json({ error: "Modèle indisponible dans Studio" });
  const a = publicAsset(r);
  res.set("Cache-Control", cdn(300, 3600)).json({ id: a.id, slug: a.slug, title: a.title, url: tplUrl });
}));

app.get("/api/photos", ah(async (req, res) => {
  try {
    const rawT = String(req.query.t || req.query.type || "photo");
    const safeT = rawT === "illustration" ? "illustration" : rawT === "texture" ? "texture" : "photo";
    const d = await photos.search({ q: String(req.query.q || ""), page: parseInt(req.query.page, 10) || 1, orientation: String(req.query.o || ""), type: safeT, remote: req.query.remote === "1" });
    res.set("Cache-Control", cdn(600, 3600)).json(d);
  } catch (e) {
    if (e.status === 400) throw e;
    res.status(502).set("Cache-Control", "no-store").json({ error: "La recherche de photos est momentanément indisponible. Réessayez dans un instant." });
  }
}));

app.post("/api/studio/export-psd", dlLimiter, ah(async (req, res) => {
  const doc = req.body && req.body.doc;
  if (!doc || typeof doc !== "object" || !Array.isArray(doc.pages) || !doc.pages.length) {
    return res.status(400).json({ error: "Document Studio invalide." });
  }
  const safeName = String(req.body.filename || doc.name || "gratlab-design")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "gratlab-design";
  const { buffer, meta } = await psdWriter.buildPsdBuffer(doc);
  return res
    .set("Cache-Control", "no-store")
    .set("Content-Type", "application/octet-stream")
    .set("Content-Disposition", `attachment; filename="${safeName}.psd"`)
    .set("X-GratLab-PSD-Layers", String(meta.layers))
    .set("X-GratLab-PSD-Text-Layers", String(meta.textLayers))
    .send(buffer);
}));

const aiLimiter = rateLimit({ windowMs: 36e5, limit: 60, standardHeaders: false, legacyHeaders: false, message: { error: AI_BUSY } });
app.post("/api/studio/ai-designer", aiLimiter, async (req, res) => {
  const instruction = String(req.body?.instruction || "").trim();
  const docSummary = req.body?.docSummary;
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
  const brief = req.body?.brief && typeof req.body.brief === "object" ? req.body.brief : null;
  let templatesCatalog = [];
  try {
    const rows = await allAssets();
    for (const r of rows) {
      if (r.imported || !studio.has(r.file_path)) continue;
      const a = publicAsset(r);
      templatesCatalog.push({ id: a.id, title: a.title, category: a.category });
    }
  } catch {
    templatesCatalog = [];
  }
  const result = await runAiDesigner({ instruction, docSummary, history, brief, templatesCatalog });
  if (!result.ok) {
    return res.status(result.status || 503).json({ error: result.error });
  }
  return res.json({ plan: result.plan, model: result.model });
});

app.post("/api/assistant", aiLimiter, async (req, res) => {
  const q = String(req.body?.question || "").trim().slice(0, 600);
  if (!q) return res.status(400).json({ error: "Écrivez votre demande." });
  const answer = await askGemini(q, String(req.body?.context || "").slice(0, 1500));
  return answer ? res.json({ answer }) : res.status(503).json({ error: AI_BUSY });
});

app.get("/api/health", (req, res) => {
  res.set("Cache-Control", "no-store").json({ ok: true, studioCount: studio.count(), flagshipCount: studio.flagshipCount() });
});

app.use("/api", (req, res) => res.status(404).json({ error: "Route inconnue" }));

const TEMPLATE = fs.readFileSync(path.join(__dirname, "views", "index.html"), "utf8");
const SAFE_HOST = /^[a-z0-9.-]+(:\d{1,5})?$/i;
const siteUrl = (req) => {
  const configured = process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  if (configured) return configured.replace(/\/+$/, "");
  const host = String(req.get("host") || "");
  if (SAFE_HOST.test(host)) return `${req.protocol === "https" ? "https" : "http"}://${host}`;
  return "https://gratlab-assets.vercel.app";
};
const html = (res, status, body, maxAge = 60) => {
  res.status(status).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=600`).send(body);
};
const filterParams = (q) => ({
  q: String(q.q || "").trim().slice(0, 100),
  category: CATEGORY_SLUGS[q.category] || (CATEGORIES.includes(q.category) ? q.category : null),
  format: FORMATS.has(String(q.format)) ? String(q.format) : "",
  orientation: ORIENTATIONS.has(String(q.orientation)) ? String(q.orientation) : "",
  type: ASSET_TYPES.has(String(q.type)) ? String(q.type) : "",
  sort: SORTS.includes(q.sort) ? q.sort : "recent"
});

app.get("/", ah(async (req, res) => {
  if (req.query.q || req.query.format || req.query.sort) return res.redirect(301, "/explorer?" + new URLSearchParams(req.query));
  const [meta, list, ...collections] = await Promise.all([
    getMeta(),
    searchAssets({ lim: 48 }),
    ...COLLECTIONS.map((c) => collectionSummary(c, 1))
  ]);
  html(res, 200, renderPage(TEMPLATE, { kind: "home", base: siteUrl(req), meta, list, collections: collections.filter((c) => c.count > 0).slice(0, 12) }));
}));

app.get("/explorer", ah(async (req, res) => {
  const f = filterParams(req.query);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const [meta, list] = await Promise.all([getMeta(), searchAssets({ ...f, page })]);
  html(res, 200, renderPage(TEMPLATE, { kind: "explore", base: siteUrl(req), meta, list, filters: f, noindexQuery: Boolean(f.q || f.format || f.orientation || f.type || f.sort !== "recent" || f.category || page > 1) }), 30);
}));

app.get("/categories", ah(async (req, res) => {
  const meta = await getMeta();
  html(res, 200, renderPage(TEMPLATE, { kind: "categories", base: siteUrl(req), meta, list: { items: [], total: 0 } }));
}));

app.get("/collections", ah(async (req, res) => {
  const [meta, ...all] = await Promise.all([getMeta(), ...COLLECTIONS.map((c) => collectionSummary(c, 3))]);
  const collections = all.filter((c) => c.count > 0);
  html(res, 200, renderPage(TEMPLATE, { kind: "collections", base: siteUrl(req), meta, list: { items: [], total: 0 }, collections }));
}));

app.get("/photos/img/:id", imgLimiter, ah(async (req, res) => {
  const id = String(req.params.id);
  if (photos.LIB_ID.test(id)) {
    const u = photos.localUrl(id, req.query.s === "full" ? "full" : "thumb");
    return u ? res.redirect(302, u) : res.status(404).type("text/plain").send("Image indisponible");
  }
  if (!photos.OV_ID.test(id) && !photos.WM_ID.test(id)) return res.status(400).type("text/plain").send("Identifiant invalide");
  try {
    const size = req.query.s === "full" ? "full" : "thumb";
    const im = await photos.image(id, size);
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[im.type] || "jpg";
    res.set("Content-Type", im.type).set("Cache-Control", cdn(86400, 604800)).set("X-Robots-Tag", "noindex");
    if (req.query.dl === "1") res.set("Content-Disposition", `attachment; filename="${slugify(im.title || "photo").slice(0, 60) || "photo"}.${ext}"`);
    res.send(im.buf);
  } catch (e) {
    res.status(e.status === 404 ? 404 : 502).set("Cache-Control", "no-store").type("text/plain").send("Image indisponible");
  }
}));

app.get("/photos", ah(async (req, res) => {
  const meta = await getMeta();
  html(res, 200, renderPage(TEMPLATE, { kind: "photos", base: siteUrl(req), meta, list: { items: [], total: 0 } }), 300);
}));

app.get("/favoris", ah(async (req, res) => {
  const meta = await getMeta();
  html(res, 200, renderPage(TEMPLATE, { kind: "favorites", base: siteUrl(req), meta, list: { items: [], total: 0 } }), 600);
}));

app.get("/espace", ah(async (req, res) => {
  const meta = await getMeta();
  html(res, 200, renderPage(TEMPLATE, { kind: "workspace", base: siteUrl(req), meta, list: { items: [], total: 0 } }), 600);
}));

app.get("/admin", (req, res) => {
  res.set("X-Robots-Tag", "noindex, nofollow, noarchive").set("Cache-Control", "no-store").sendFile(path.join(__dirname, "views", "admin.html"));
});

const studioShell = (req, res) => {
  res.status(200).set("Content-Type", "text/html; charset=utf-8").set("Cache-Control", "no-cache").set("X-Robots-Tag", "noindex, nofollow").send(studio.shell());
};
app.get("/studio", (req, res) => res.redirect(302, "/studio/new"));
app.get(/^\/studio\/(new|p-[a-z0-9]+|\d+)\/?$/i, studioShell);

app.get("/c/:slug", ah(async (req, res) => {
  const category = CATEGORY_SLUGS[req.params.slug];
  if (!category) return res.redirect(301, "/");
  const [meta, list] = await Promise.all([getMeta(), searchAssets({ category })]);
  html(res, 200, renderPage(TEMPLATE, { kind: "category", base: siteUrl(req), meta, list, category, slug: req.params.slug }));
}));

app.get("/collections/:slug", ah(async (req, res) => {
  const collection = BY_SLUG[req.params.slug];
  if (!collection) return res.redirect(301, "/");
  const ids = (await collectionRows(collection)).map((r) => r.id);
  const [meta, list] = await Promise.all([getMeta(), searchAssets({ ids: ids.length ? ids : [0] })]);
  html(res, 200, renderPage(TEMPLATE, { kind: "collection", base: siteUrl(req), meta, list, collection }));
}));

app.get("/a/:slug", ah(async (req, res) => {
  const id = parseInt(req.params.slug, 10);
  if (!Number.isSafeInteger(id) || id < 1) return res.redirect(301, "/");
  const { data: row, error } = await sb().from("ga_assets").select(COLS).eq("id", id).maybeSingle();
  if (error) throw error;
  const [meta, list] = await Promise.all([getMeta(), searchAssets({ lim: 12 })]);
  if (!row) return html(res, 404, renderPage(TEMPLATE, { kind: "missing", base: siteUrl(req), meta, list }), 30);
  const asset = publicAsset(row);
  if (req.params.slug !== asset.slug) return res.redirect(301, `/a/${asset.slug}`);
  const { data: sim } = await sb().from("ga_assets").select(COLS).eq("category", row.category).neq("id", id).order("downloads", { ascending: false }).order("id", { ascending: false }).limit(8);
  html(res, 200, renderPage(TEMPLATE, { kind: "asset", base: siteUrl(req), meta, list, asset, dlError: req.query.dl === "indisponible", similar: (sim || []).map(publicAsset) }));
}));

app.get("/sitemap.xml", ah(async (req, res) => {
  const data = await allAssets();
  res.set("Content-Type", "application/xml; charset=utf-8").set("Cache-Control", cdn(3600, 86400)).send(sitemap(siteUrl(req), data.map(publicAsset)));
}));
app.get("/robots.txt", (req, res) => res.type("text/plain").set("Cache-Control", cdn(3600, 86400)).send(robots(siteUrl(req))));
const longCache = { maxAge: "30d", index: false, immutable: false };
app.use("/library", express.static(path.join(__dirname, "public", "library"), longCache));
app.use("/showcase", express.static(path.join(__dirname, "public", "showcase"), longCache));
app.use("/studio/img", express.static(path.join(__dirname, "public", "studio", "img"), longCache));
const STUDIO_IMG_FALLBACK = [
  [/elder|patriarch|deuil|memorial|candle/i, "pro-elder-portrait.webp", true],
  [/chef|tilapia|alloco|jollof|skewer|shito|dish|maquis/i, "plat-poisson-braise-maquis.webp"],
  [/bakery|pastry/i, "menu-boulangerie-artisanale.webp"],
  [/juice|yogurt|strawberry|drink/i, "cocktail-jus-tropical-frais.webp"],
  [/wedding|floral|cake/i, "bouquet-mariage-ivoire-or.webp"],
  [/pastor|worship|gospel|pool|party|golden-key/i, "scene-gospel-concert-lumiere.webp"],
  [/skincare|glow|salon|braid/i, "post-cosmetique-sauge.webp"],
  [/wax/i, "motif-wax-terracotta.webp"],
  [/trainer|laptop|edu|mens-gala/i, "portrait-homme-business-costume.webp"],
  [/bday-gold|gold/i, "texture-bokeh-champagne-or.webp"],
  [/woman|bday|host/i, "portrait-femme-gala-or.webp"]
];
app.get("/studio/img/:file", (req, res, next) => {
  const f = String(req.params.file || "");
  if (!/^[a-z0-9._-]+\.(webp|jpg|jpeg|png)$/i.test(f)) return next();
  const rule = STUDIO_IMG_FALLBACK.find(([re]) => re.test(f));
  const target = rule
    ? path.join(__dirname, "public", ...(rule[2] ? ["studio", "img"] : ["library"]), rule[1])
    : path.join(__dirname, "public", "library", "texture-marbre-noir-or.webp");
  if (!fs.existsSync(target)) return next();
  res.set("Cache-Control", cdn(86400, 604800));
  res.sendFile(target);
});
app.use("/studio/bg", express.static(path.join(__dirname, "public", "studio", "bg"), longCache));
app.use("/studio/fonts", express.static(path.join(__dirname, "public", "studio", "fonts"), longCache));
app.use("/fonts", express.static(path.join(__dirname, "public", "fonts"), longCache));
app.use(express.static(path.join(__dirname, "public"), { maxAge: "1h", index: false, extensions: ["html"] }));

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status < 500 || err.expose ? err.message : "Erreur serveur" });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => console.log(`GratLab Assets → http://0.0.0.0:${PORT}`));
}
module.exports = app;
