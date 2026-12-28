"use strict";
const fs = require("fs");
const path = require("path");
const { CATEGORIES } = require("./constants");

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const IMPORTED_FILE = path.join(__dirname, "..", "data", "imported-assets.json");

let baseCache = null;
function loadBaseRows() {
  if (baseCache) return baseCache;
  let manifest = [];
  let flagship = new Set();
  try {
    manifest = require(path.join(__dirname, "..", "scripts", "demo-manifest.json"));
  } catch {
    manifest = [];
  }
  try {
    flagship = new Set(require(path.join(__dirname, "..", "scripts", "assets", "studio7")).list.map((x) => x[0]));
  } catch {
    flagship = new Set();
  }
  const showcaseKeys = new Set([
    "affiche-festival-jazz-nuit",
    "story-cafe-specialite",
    "post-mode-africaine-wax",
    "menu-boulangerie-artisanale",
    "banniere-lancement-tech-braise",
    "fond-soie-aurore",
    "cartes-de-visite-papier",
    "motif-wax-terracotta",
    "post-cosmetique-sauge",
    "illustration-atelier-creatif",
    "affiche-restaurant-maquis",
    "texture-lin-botanique",
    "certificat-nuit-et-or",
    "mockup-telephone-face",
    "flyer-entreprise-sable",
    "post-flash-info-rouge",
    "miniature-youtube-cobalt",
    "affiche-festival-culturel-soleil",
    "identite-marque-kora",
    "ui-dashboard-analytics",
    "cv-designer-minimal"
  ]);
  const EXTRA_FLAGSHIP = [
    {
      title: "Identité de marque — Kora Studio",
      description: "Planche d’identité visuelle complète : logo géométrique, déclinaison monochrome, spécimens typographiques, palette chromatique hex et carte de visite. 100 % modifiable dans GratLab Studio. 1400×1400 px.",
      category: "Logos & Branding",
      tags: ["branding", "logo", "identite", "charte", "palette", "carte", "editable"],
      format: "psd",
      file_path: "/demo/files/identite-marque-kora.psd",
      thumb_path: "/demo/thumbs/identite-marque-kora.webp",
      width: 1400,
      height: 1400,
      size: 540000,
      color: "#0B0D11"
    },
    {
      title: "UI Dashboard — Analytique SaaS",
      description: "Maquette d’interface web sombre pour produit SaaS : barre latérale, indicateurs clés, graphique mensuel et canaux d’acquisition. Chaque bloc, chiffre et barre est modifiable dans GratLab Studio. 1600×1000 px.",
      category: "Icônes & UI",
      tags: ["ui", "ux", "dashboard", "saas", "interface", "web", "analytics", "editable"],
      format: "psd",
      file_path: "/demo/files/ui-dashboard-analytics.psd",
      thumb_path: "/demo/thumbs/ui-dashboard-analytics.webp",
      width: 1600,
      height: 1000,
      size: 520000,
      color: "#0B0D11"
    },
    {
      title: "CV Minimal — Designer & Produit",
      description: "Modèle de CV éditorial A4 prêt à imprimer avec en-tête sombre, colonne compétences et expériences hiérarchisées. Textes d’exemple fictifs à remplacer directement dans GratLab Studio. 1240×1754 px.",
      category: "Print & papeterie",
      tags: ["cv", "resume", "carriere", "print", "a4", "minimal", "editable"],
      format: "psd",
      file_path: "/demo/files/cv-designer-minimal.psd",
      thumb_path: "/demo/thumbs/cv-designer-minimal.webp",
      width: 1240,
      height: 1754,
      size: 460000,
      color: "#0B0D11"
    },
    {
      title: "Story Café de spécialité",
      description: "Modèle de story verticale 9:16 pour café, salon de thé ou torréfacteur. Tous les textes, badge, bouton et photo de fond sont modifiables à l’identique dans GratLab Studio. 1080×1920 px.",
      category: "Réseaux sociaux",
      tags: ["story", "instagram", "café", "restaurant", "vertical", "editable"],
      format: "psd",
      file_path: "/demo/files/story-cafe-specialite.psd",
      thumb_path: "/demo/thumbs/story-cafe-specialite.webp",
      width: 1080,
      height: 1920,
      size: 420000,
      color: "#221811"
    },
    {
      title: "Menu Boulangerie — Ardoise",
      description: "Carte imprimable au format A4 pour boulangerie, salon de thé ou brunch. Modifiez les intitulés, prix et photo de fond directement dans GratLab Studio. 1240×1754 px.",
      category: "Print & papeterie",
      tags: ["menu", "boulangerie", "restaurant", "carte", "print", "editable"],
      format: "psd",
      file_path: "/demo/files/menu-boulangerie-artisanale.psd",
      thumb_path: "/demo/thumbs/menu-boulangerie-artisanale.webp",
      width: 1240,
      height: 1754,
      size: 480000,
      color: "#1B1D1F"
    },
    {
      title: "Motif géométrique — Wax & Or",
      description: "Motif géométrique original inspiré des archives textiles en indigo, terre cuite et ocre doré. Cartouche et textes entièrement modifiables dans GratLab Studio. 1400×1400 px.",
      category: "Motifs & Textures",
      tags: ["motif", "wax", "afrique", "textile", "géométrique", "pattern", "editable"],
      format: "psd",
      file_path: "/demo/files/motif-wax-terracotta.psd",
      thumb_path: "/demo/thumbs/motif-wax-terracotta.webp",
      width: 1400,
      height: 1400,
      size: 510000,
      color: "#1B2234"
    },
    {
      title: "Texture papier — Lin botanique",
      description: "Texture de papier coton artisanal avec ombres d’olivier naturelles. Parfait pour faire-part, papeterie, cosmétique et couvertures éditoriales. 1400×1400 px.",
      category: "Motifs & Textures",
      tags: ["texture", "papier", "lin", "botanique", "minimaliste", "nature", "editable"],
      format: "psd",
      file_path: "/demo/files/texture-lin-botanique.psd",
      thumb_path: "/demo/thumbs/texture-lin-botanique.webp",
      width: 1400,
      height: 1400,
      size: 460000,
      color: "#EFE9DF"
    },
    {
      title: "Arrière-plan — Soie aurore",
      description: "Fond abstrait 16:9 en soie sombre avec reflet bleu et ambre pour présentations, bannières web et pages d’accueil. Textes et boutons modifiables dans GratLab Studio. 1920×1080 px.",
      category: "Arrière-plans",
      tags: ["arrière-plan", "fond", "soie", "sombre", "bannière", "web", "editable"],
      format: "psd",
      file_path: "/demo/files/fond-soie-aurore.psd",
      thumb_path: "/demo/thumbs/fond-soie-aurore.webp",
      width: 1920,
      height: 1080,
      size: 390000,
      color: "#0D1018"
    },
    {
      title: "Illustration — Atelier créatif",
      description: "Illustration éditoriale à la gouache d’un studio de création lumineux. Cartouche éditorial et typographie entièrement modifiables dans GratLab Studio. 1600×1200 px.",
      category: "Illustrations",
      tags: ["illustration", "atelier", "design", "gouache", "éditorial", "studio", "editable"],
      format: "psd",
      file_path: "/demo/files/illustration-atelier-creatif.psd",
      thumb_path: "/demo/thumbs/illustration-atelier-creatif.webp",
      width: 1600,
      height: 1200,
      size: 490000,
      color: "#F3EDE2"
    }
  ];
  const demoThumbsExist = fs.existsSync(path.join(__dirname, "..", "public", "demo", "thumbs"));
  const showcaseDir = path.join(__dirname, "..", "public", "showcase");
  const hasShowcase = (m) => {
    const key = path.basename(m.thumb_path || "", ".webp");
    return fs.existsSync(path.join(showcaseDir, `${key}.webp`));
  };
  let catalog135 = [];
  try {
    catalog135 = require("./catalog-135-meta.json");
  } catch {
    catalog135 = [];
  }
  let catalogPro53 = [];
  try {
    catalogPro53 = require("./catalog-pro53-meta.json");
  } catch {
    catalogPro53 = [];
  }
  let catalogPro35 = [];
  try {
    catalogPro35 = require("./catalog-pro35-meta.json");
  } catch {
    catalogPro35 = [];
  }
  let catalogPro17 = [];
  try {
    catalogPro17 = require("./catalog-pro17-meta.json");
  } catch {
    catalogPro17 = [];
  }
  let catalogPro10 = [];
  try {
    catalogPro10 = require("./catalog-pro10-meta.json");
  } catch {
    catalogPro10 = [];
  }
  const combined = [...catalogPro53, ...catalogPro35, ...catalogPro17, ...catalogPro10, ...manifest, ...EXTRA_FLAGSHIP, ...catalog135];
  const visible = demoThumbsExist ? combined : combined.filter(hasShowcase);
  const rank = (m) => {
    const key = path.basename(m.thumb_path || "", ".webp");
    if (m.proSeries) return 5;
    if (showcaseKeys.has(key)) return 4;
    if (m.collectionCode) return 3;
    if (flagship.has(m.title)) return 2;
    if (m.category === "Icônes & UI") return 0;
    return 1;
  };
  const sorted = [...visible].sort((a, b) => rank(b) - rank(a));
  const baseTime = Date.UTC(2026, 11, 22, 23, 55, 45);
  baseCache = sorted.map((m, i) => ({
    id: sorted.length - i,
    downloads: 0,
    likes: 0,
    created_at: new Date(baseTime - i * 3600 * 1000).toISOString(),
    updated_at: new Date(baseTime - i * 3600 * 1000).toISOString(),
    published: true,
    editable: true,
    imported: false,
    ...m
  }));
  return baseCache;
}

function loadImportedRows() {
  try {
    const raw = JSON.parse(fs.readFileSync(IMPORTED_FILE, "utf8"));
    if (!Array.isArray(raw)) return [];
    return raw.map((x) => ({
      id: Number(x.numericId) || 5001,
      discoveryId: x.discoveryId,
      title: x.title,
      description: x.description || "",
      category: x.category || "Digital & web",
      tags: Array.isArray(x.tags) ? x.tags : [],
      format: x.format || "webp",
      file_path: x.preview_path || x.file_path,
      thumb_path: x.thumb_path,
      preview_path: x.preview_path || x.file_path,
      width: Number(x.width) || 0,
      height: Number(x.height) || 0,
      size: Number(x.size) || 0,
      color: x.color || "#14171D",
      downloads: Number(x.downloads) || 0,
      likes: Number(x.likes) || 0,
      created_at: x.created_at || new Date().toISOString(),
      updated_at: x.updated_at || new Date().toISOString(),
      published: x.published !== false,
      creator: x.creator || "Inconnue",
      source: x.source || "official",
      sourceLabel: x.sourceLabel || x.source || "Source officielle",
      sourceUrl: x.sourceUrl || null,
      license: x.license || "Inconnue",
      commercialOk: x.commercialOk === true ? true : x.commercialOk === false ? false : null,
      attributionRequired: Boolean(x.attributionRequired),
      qualityScore: Number(x.qualityScore) || 0,
      editable: false,
      imported: true
    }));
  } catch {
    return [];
  }
}

// Keep runtime local overrides for base rows (e.g. local admin edits)
const localOverrides = new Map();
const localDeleted = new Set();

function getAllRows(includeUnpublished = false) {
  const base = loadBaseRows()
    .filter((r) => !localDeleted.has(r.id))
    .map((r) => localOverrides.has(r.id) ? { ...r, ...localOverrides.get(r.id) } : r);
  const imported = loadImportedRows().filter((r) => !localDeleted.has(r.id));
  const merged = [...imported, ...base];
  return includeUnpublished ? merged : merged.filter((r) => r.published);
}

function queryBuilder() {
  const filters = [];
  let sortSpec = null;
  let lim = Infinity;
  let single = false;

  const q = {
    select() { return q; },
    eq(k, v) { filters.push((r) => r[k] === v); return q; },
    neq(k, v) { filters.push((r) => r[k] !== v); return q; },
    order(k, opt) { sortSpec = { k, asc: Boolean(opt && opt.ascending) }; return q; },
    limit(n) { lim = n; return q; },
    maybeSingle() { single = true; return q; },
    then(resolve, reject) {
      try {
        let out = getAllRows(false).filter((r) => filters.every((fn) => fn(r)));
        if (sortSpec) {
          const { k, asc } = sortSpec;
          out = [...out].sort((a, b) => {
            const av = a[k] ?? 0;
            const bv = b[k] ?? 0;
            if (av === bv) return b.id - a.id;
            return asc ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
          });
        }
        out = out.slice(0, lim);
        resolve({ data: single ? (out[0] || null) : out, error: null });
      } catch (err) {
        if (reject) reject(err);
      }
    }
  };
  return q;
}

function matchOrientation(r, orientation) {
  if (!orientation || !r.width || !r.height) return true;
  const ratio = r.width / r.height;
  if (orientation === "wide") return ratio >= 1.2;
  if (orientation === "tall") return ratio <= 0.85;
  if (orientation === "square") return ratio > 0.85 && ratio < 1.2;
  return true;
}

function searchLocal(args = {}) {
  let out = getAllRows(false);
  if (args.cat) out = out.filter((r) => r.category === args.cat);
  if (args.fmt) out = out.filter((r) => r.format === args.fmt);
  if (args.orientation) out = out.filter((r) => matchOrientation(r, args.orientation));
  if (args.type === "template") out = out.filter((r) => !r.imported);
  if (args.type === "resource") out = out.filter((r) => Boolean(r.imported));
  if (args.sector) {
    const sec = norm(args.sector);
    out = out.filter((r) => norm(`${r.sector || ""} ${r.collectionSlug || ""} ${(r.tags || []).join(" ")}`).includes(sec));
  }
  if (args.style) {
    const st = norm(args.style);
    out = out.filter((r) => norm(`${r.styleTag || ""} ${(r.tags || []).join(" ")}`).includes(st));
  }
  if (args.event) {
    const ev = norm(args.event);
    out = out.filter((r) => norm(`${r.eventType || ""} ${(r.tags || []).join(" ")} ${r.title}`).includes(ev));
  }
  if (Array.isArray(args.ids)) {
    const idSet = new Set(args.ids);
    out = out.filter((r) => idSet.has(r.id));
  }
  const terms = norm(args.q || "")
    .split(/\s+/)
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
  if (terms.length) {
    out = out.filter((r) => {
      const hay = norm(`${r.title} ${(r.tags || []).join(" ")} ${r.category} ${r.description || ""} ${r.sourceLabel || ""}`);
      return terms.every((t) => hay.includes(t));
    });
  }
  const sortBy = args.sort_by || "recent";
  out = [...out].sort((a, b) => {
    if (sortBy === "downloads" || sortBy === "popular") return (b.downloads - a.downloads) || (b.id - a.id);
    if (sortBy === "liked") return (b.likes - a.likes) || (b.id - a.id);
    if (sortBy === "oldest") return a.id - b.id;
    // Keep flagship templates first on default home/recent unless imported newer
    return (b.created_at > a.created_at ? 1 : b.created_at < a.created_at ? -1 : b.id - a.id);
  });
  const off = Math.max(0, Number(args.off) || 0);
  const lim = Math.max(1, Number(args.lim) || 24);
  return { total: out.length, items: out.slice(off, off + lim) };
}

function updateImportedRow(id, patch) {
  try {
    const raw = JSON.parse(fs.readFileSync(IMPORTED_FILE, "utf8"));
    const idx = raw.findIndex((x) => Number(x.numericId) === id);
    if (idx === -1) return null;
    raw[idx] = { ...raw[idx], ...patch, updated_at: new Date().toISOString() };
    fs.writeFileSync(IMPORTED_FILE, JSON.stringify(raw, null, 2));
    return raw[idx];
  } catch {
    return null;
  }
}

function deleteImportedRow(id) {
  try {
    const raw = JSON.parse(fs.readFileSync(IMPORTED_FILE, "utf8"));
    const idx = raw.findIndex((x) => Number(x.numericId) === id);
    if (idx === -1) return null;
    const [removed] = raw.splice(idx, 1);
    fs.writeFileSync(IMPORTED_FILE, JSON.stringify(raw, null, 2));
    return removed;
  } catch {
    return null;
  }
}

function createLocalClient() {
  return {
    from() {
      return queryBuilder();
    },
    async rpc(fn, args = {}) {
      if (fn === "ga_search_assets") {
        return { data: searchLocal(args), error: null };
      }
      if (fn === "ga_bump") {
        const rows = loadBaseRows();
        const row = rows.find((r) => r.id === args.asset_id);
        if (!row) {
          const imp = loadImportedRows().find((r) => r.id === args.asset_id);
          if (!imp) return { data: null, error: null };
          const col = args.col === "downloads" ? "downloads" : "likes";
          const next = Math.max(0, (imp[col] || 0) + (Number(args.delta) || 0));
          updateImportedRow(args.asset_id, { [col]: next });
          return { data: next, error: null };
        }
        const col = args.col === "downloads" ? "downloads" : "likes";
        const cur = localOverrides.get(row.id) || {};
        const next = Math.max(0, ((cur[col] ?? row[col]) || 0) + (Number(args.delta) || 0));
        localOverrides.set(row.id, { ...cur, [col]: next });
        return { data: next, error: null };
      }
      if (fn === "ga_admin_stats") {
        const rows = getAllRows(true);
        const byCat = {};
        const byCatDl = {};
        const byFmt = {};
        let downloads = 0, likes = 0, published = 0, bytes = 0;
        for (const r of rows) {
          if (r.published) published++;
          byCat[r.category] = (byCat[r.category] || 0) + 1;
          byCatDl[r.category] = (byCatDl[r.category] || 0) + (r.downloads || 0);
          const fmt = String(r.format || "png").toLowerCase();
          byFmt[fmt] = (byFmt[fmt] || 0) + 1;
          downloads += r.downloads || 0;
          likes += r.likes || 0;
          bytes += Number(r.size) || 0;
        }
        const top = [...rows]
          .sort((a, b) => (b.downloads - a.downloads) || (b.likes - a.likes))
          .slice(0, 8)
          .map((r) => ({ id: r.id, title: r.title, downloads: r.downloads || 0, likes: r.likes || 0 }));
        return {
          data: {
            total: rows.length,
            published,
            drafts: rows.length - published,
            downloads,
            likes,
            bytes,
            byCategory: CATEGORIES.map((name) => ({ name, count: byCat[name] || 0, downloads: byCatDl[name] || 0 })),
            byFormat: Object.entries(byFmt).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
            top,
            imported: rows.filter((r) => r.imported).length
          },
          error: null
        };
      }
      if (fn === "ga_admin_list") {
        let out = getAllRows(true);
        if (args.cat) out = out.filter((r) => r.category === args.cat);
        if (args.st === "published") out = out.filter((r) => r.published);
        if (args.st === "draft") out = out.filter((r) => !r.published);
        const terms = norm(args.q || "").split(/\s+/).filter(Boolean);
        if (terms.length) {
          out = out.filter((r) => {
            const hay = norm(`${r.title} ${(r.tags || []).join(" ")} ${r.category} ${r.sourceLabel || ""}`);
            return terms.every((t) => hay.includes(t));
          });
        }
        const off = Math.max(0, Number(args.off) || 0);
        const lim = Math.max(1, Number(args.lim) || 30);
        return { data: { total: out.length, items: out.slice(off, off + lim) }, error: null };
      }
      if (fn === "ga_admin_update") {
        const id = Number(args.p_id);
        const patch = args.p || {};
        const imp = updateImportedRow(id, patch);
        if (imp) return { data: { ...imp, id: imp.numericId }, error: null };
        const base = loadBaseRows().find((r) => r.id === id);
        if (!base) return { data: null, error: null };
        const cur = localOverrides.get(id) || {};
        const next = { ...cur, ...patch, updated_at: new Date().toISOString() };
        localOverrides.set(id, next);
        return { data: { ...base, ...next }, error: null };
      }
      if (fn === "ga_admin_delete") {
        const id = Number(args.p_id);
        const imp = deleteImportedRow(id);
        if (imp) return { data: { file_path: imp.file_path, thumb_path: imp.thumb_path }, error: null };
        const base = loadBaseRows().find((r) => r.id === id);
        if (!base) return { data: null, error: null };
        localDeleted.add(id);
        return { data: { file_path: base.file_path, thumb_path: base.thumb_path }, error: null };
      }
      return { data: null, error: null };
    }
  };
}

module.exports = { createLocalClient, loadImportedRows, getAllRows };
