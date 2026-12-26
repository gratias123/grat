"use strict";
const path = require("path");

const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

let cache = null;
function loadRows() {
  if (cache) return cache;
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
    "post-mode-africaine-wax",
    "banniere-lancement-tech-braise",
    "cartes-de-visite-papier",
    "post-cosmetique-sauge",
    "affiche-restaurant-maquis",
    "certificat-nuit-et-or",
    "mockup-telephone-face",
    "flyer-entreprise-sable",
    "post-flash-info-rouge",
    "miniature-youtube-cobalt",
    "affiche-festival-culturel-soleil"
  ]);
  const rank = (m) => {
    const key = path.basename(m.thumb_path || "", ".webp");
    if (showcaseKeys.has(key)) return 3;
    if (flagship.has(m.title)) return 2;
    if (m.category === "Icônes & UI") return 0;
    return 1;
  };
  const sorted = [...manifest].sort((a, b) => rank(b) - rank(a));
  const baseTime = Date.UTC(2026, 11, 22, 23, 55, 45);
  cache = sorted.map((m, i) => ({
    id: sorted.length - i,
    downloads: 0,
    likes: 0,
    created_at: new Date(baseTime - i * 3600 * 1000).toISOString(),
    updated_at: new Date(baseTime - i * 3600 * 1000).toISOString(),
    published: true,
    ...m
  }));
  return cache;
}

function queryBuilder(rows) {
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
        let out = rows.filter((r) => r.published && filters.every((fn) => fn(r)));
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

function searchLocal(rows, args = {}) {
  let out = rows.filter((r) => r.published);
  if (args.cat) out = out.filter((r) => r.category === args.cat);
  if (args.fmt) out = out.filter((r) => r.format === args.fmt);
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
      const hay = norm(`${r.title} ${(r.tags || []).join(" ")} ${r.category} ${r.description || ""}`);
      return terms.every((t) => hay.includes(t));
    });
  }
  const sortBy = args.sort_by || "recent";
  out = [...out].sort((a, b) => {
    if (sortBy === "downloads" || sortBy === "popular") return (b.downloads - a.downloads) || (b.id - a.id);
    if (sortBy === "liked") return (b.likes - a.likes) || (b.id - a.id);
    if (sortBy === "oldest") return a.id - b.id;
    return b.id - a.id;
  });
  const off = Math.max(0, Number(args.off) || 0);
  const lim = Math.max(1, Number(args.lim) || 24);
  return { total: out.length, items: out.slice(off, off + lim) };
}

function createLocalClient() {
  const rows = loadRows();
  return {
    from() {
      return queryBuilder(rows);
    },
    async rpc(fn, args = {}) {
      if (fn === "ga_search_assets") {
        return { data: searchLocal(rows, args), error: null };
      }
      if (fn === "ga_bump") {
        const row = rows.find((r) => r.id === args.asset_id);
        if (!row) return { data: null, error: null };
        const col = args.col === "downloads" ? "downloads" : "likes";
        row[col] = Math.max(0, (row[col] || 0) + (Number(args.delta) || 0));
        return { data: row[col], error: null };
      }
      if (fn.startsWith("ga_admin")) {
        return { data: null, error: { code: "42501", message: "Administration hors ligne (Supabase non configuré)" } };
      }
      return { data: null, error: null };
    }
  };
}

module.exports = { createLocalClient };
