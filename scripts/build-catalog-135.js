"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { COLLECTIONS_12, ITEMS } = require("../lib/template-catalog-135");
const { renderDocToSvg, loadFont } = require("../lib/psd-writer");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const OUT_DIR = path.join(ROOT, "public", "showcase");
const META_PATH = path.join(ROOT, "lib", "catalog-135-meta.json");

const FSM = 1.13;
const FR = 0.222;
const baseOff = (fsz) => fsz * FSM * (1 - FR);
const r2 = (n) => Math.round(n * 100) / 100;

let seq = 1000;
const uid = (p) => `${p}${++seq}`;

const mkRect = (x, y, w, h, fill, name, group, opts = {}) => ({
  id: uid("r"), type: "rect", name, group,
  x: r2(x), y: r2(y), width: r2(Math.max(1, w)), height: r2(Math.max(1, h)),
  rx: r2(opts.rx || 0), fill,
  stroke: opts.stroke || null, strokeWidth: opts.strokeWidth || 0,
  strokeDash: opts.strokeDash || undefined,
  angle: opts.angle || 0,
  opacity: opts.opacity ?? 1,
  locked: Boolean(opts.locked),
  replaceable: Boolean(opts.replaceable)
});

const mkEllipse = (x, y, w, h, fill, name, group, opts = {}) => ({
  id: uid("e"), type: "ellipse", name, group,
  x: r2(x), y: r2(y), width: r2(Math.max(1, w)), height: r2(Math.max(1, h)),
  fill,
  stroke: opts.stroke || null, strokeWidth: opts.strokeWidth || 0,
  strokeDash: opts.strokeDash || undefined,
  opacity: opts.opacity ?? 1,
  locked: Boolean(opts.locked),
  replaceable: Boolean(opts.replaceable)
});

const mkPath = (d, fill, name, group, opts = {}) => ({
  id: uid("p"), type: "path", name, group, d,
  x: r2(opts.x || 0), y: r2(opts.y || 0),
  width: r2(opts.width || 100), height: r2(opts.height || 100),
  scaleX: opts.scaleX ?? 1, scaleY: opts.scaleY ?? 1,
  fill: fill || "none",
  stroke: opts.stroke || null, strokeWidth: opts.strokeWidth || 0,
  angle: opts.angle || 0,
  opacity: opts.opacity ?? 1,
  locked: Boolean(opts.locked)
});

function measureTextWidth(str, fontFamily, fontWeight, fontSize, letterSpacing = 0) {
  const { font } = loadFont(fontFamily, fontWeight, false);
  const scale = fontSize / font.unitsPerEm;
  const glyphs = font.stringToGlyphs(String(str || ""));
  let w = 0;
  for (let i = 0; i < glyphs.length; i++) {
    w += glyphs[i].advanceWidth * scale + (i < glyphs.length - 1 ? letterSpacing : 0);
  }
  return w;
}

function fitFontSize(textStr, maxW, fontFamily, fontWeight, idealSize, minSize = 18, letterSpacing = 0) {
  const lines = String(textStr || "").split("\n");
  let sz = idealSize;
  while (sz > minSize) {
    const widest = Math.max(...lines.map((l) => measureTextWidth(l, fontFamily, fontWeight, sz, letterSpacing)));
    if (widest <= maxW) break;
    sz -= 2;
  }
  return sz;
}

const mkText = (str, { x, baseline, width, fontFamily = "DM Sans", fontWeight = 700, fontSize = 36, fill = "#FFFFFF", align = "left", letterSpacing = 0, lineHeight = 1.12, name = "Texte", group = "06_TEXTES", opacity = 1, angle = 0, italic = false, maxW = null, minSize = 14 }) => {
  const sz = maxW ? fitFontSize(str, maxW, fontFamily, fontWeight, fontSize, minSize, letterSpacing) : fontSize;
  return {
    id: uid("t"), type: "text", name, group,
    x: r2(x), y: r2(baseline - baseOff(sz)), baseline: r2(baseline),
    width: r2(width), text: String(str),
    fontFamily, fontWeight, italic, fontSize: sz,
    fill, align, letterSpacing, lineHeight, opacity, angle, editable: true
  };
};

// Decorative helpers
function radialGlow(cx, cy, r, color, opacity = 0.45, name = "Halo lumineux") {
  return mkEllipse(cx - r, cy - r, r * 2, r * 2, {
    type: "radial", cx: 50, cy: 50, r: 50,
    stops: [[0, color, opacity], [0.55, color, opacity * 0.28], [1, color, 0]]
  }, name, "08_ELEMENTS_DECORATIFS");
}

function cornerBrackets(x, y, w, h, len, col, sw = 3, op = 0.75) {
  const d = [
    `M${x},${y + len} L${x},${y} L${x + len},${y}`,
    `M${x + w - len},${y} L${x + w},${y} L${x + w},${y + len}`,
    `M${x},${y + h - len} L${x},${y + h} L${x + len},${y + h}`,
    `M${x + w - len},${y + h} L${x + w},${y + h} L${x + w},${y + h - len}`
  ].join(" ");
  return mkPath(d, "none", "Coins décoratifs", "08_ELEMENTS_DECORATIFS", { stroke: col, strokeWidth: sw, opacity: op, width: w, height: h });
}

function waxBand(x, y, w, h, col1, col2, col3) {
  const objs = [mkRect(x, y, w, h, col1, "Bande wax fond", "02_TEXTURES", { opacity: 0.92 })];
  const step = Math.max(24, h);
  const cols = Math.ceil(w / step);
  let d1 = "", d2 = "";
  for (let i = 0; i < cols; i++) {
    const px = x + i * step;
    const mx = px + step / 2;
    d1 += `M${mx},${y + 3} L${px + step - 4},${y + h / 2} L${mx},${y + h - 3} L${px + 4},${y + h / 2} Z `;
    d2 += `M${mx},${y + h * 0.28} L${mx + step * 0.2},${y + h / 2} L${mx},${y + h * 0.72} L${mx - step * 0.2},${y + h / 2} Z `;
  }
  objs.push(mkPath(d1.trim(), col2, "Losanges wax", "02_TEXTURES", { opacity: 0.9, width: w, height: h }));
  objs.push(mkPath(d2.trim(), col3, "Motifs wax internes", "02_TEXTURES", { opacity: 0.95, width: w, height: h }));
  return objs;
}

function sunburst(cx, cy, radius, rays, col, op = 0.14) {
  let d = "";
  const step = (Math.PI * 2) / rays;
  for (let i = 0; i < rays; i++) {
    const a1 = i * step;
    const a2 = a1 + step * 0.44;
    d += `M${r2(cx)},${r2(cy)} L${r2(cx + Math.cos(a1) * radius)},${r2(cy + Math.sin(a1) * radius)} L${r2(cx + Math.cos(a2) * radius)},${r2(cy + Math.sin(a2) * radius)} Z `;
  }
  return mkPath(d.trim(), col, "Rayons lumineux", "02_TEXTURES", { opacity: op, width: radius * 2, height: radius * 2 });
}

function dotGrid(x, y, cols, rows, gap, dotR, col, op = 0.28) {
  let d = "";
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = x + c * gap;
      const cy = y + r * gap;
      d += `M${cx - dotR},${cy} a${dotR},${dotR} 0 1,0 ${dotR * 2},0 a${dotR},${dotR} 0 1,0 ${-dotR * 2},0 `;
    }
  }
  return mkPath(d.trim(), col, "Trame de points", "02_TEXTURES", { opacity: op, width: cols * gap, height: rows * gap });
}

function starburstPath(cx, cy, points, rOuter, rInner) {
  let d = "";
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const rad = i % 2 === 0 ? rOuter : rInner;
    const px = r2(cx + Math.cos(a) * rad);
    const py = r2(cy + Math.sin(a) * rad);
    d += (i === 0 ? `M${px},${py}` : ` L${px},${py}`);
  }
  return d + " Z";
}

function photoSlot(x, y, w, h, p, label, opts = {}) {
  const isCircle = opts.shape === "circle";
  const isArch = opts.shape === "arch";
  const rx = opts.rx ?? (isCircle ? Math.min(w, h) / 2 : 20);
  const objs = [];
  if (isArch) {
    const rad = w / 2;
    const archD = `M${r2(x)},${r2(y + h)} L${r2(x)},${r2(y + rad)} A${r2(rad)},${r2(rad)} 0 0 1 ${r2(x + w)},${r2(y + rad)} L${r2(x + w)},${r2(y + h)} Z`;
    objs.push(mkPath(archD, p.sf, `Zone photo — ${label}`, "03_IMAGES_PRINCIPALES", { stroke: opts.stroke || p.a1, strokeWidth: opts.strokeWidth || 4, width: w, height: h, opacity: 0.96 }));
    // subtle diagonal sheen inside arch
    const innerD = `M${r2(x + 14)},${r2(y + h - 14)} L${r2(x + 14)},${r2(y + rad)} A${r2(rad - 14)},${r2(rad - 14)} 0 0 1 ${r2(x + w - 14)},${r2(y + rad)} L${r2(x + w - 14)},${r2(y + h - 14)} Z`;
    objs.push(mkPath(innerD, { type: "linear", angle: 155, stops: [[0, p.a1, 0.22], [1, p.bg, 0.35]] }, "Reflet zone photo", "03_IMAGES_PRINCIPALES", { opacity: 0.9 }));
  } else if (isCircle) {
    objs.push(mkEllipse(x, y, w, h, { type: "linear", angle: 145, stops: [[0, p.sf, 1], [1, p.bg, 0.92]] }, `Zone photo — ${label}`, "03_IMAGES_PRINCIPALES", { stroke: opts.stroke || p.a1, strokeWidth: opts.strokeWidth || 5, replaceable: true }));
    objs.push(mkEllipse(x + 14, y + 14, w - 28, h - 28, "none", "Anneau photo interne", "08_ELEMENTS_DECORATIFS", { stroke: opts.stroke || p.a1, strokeWidth: 1.5, strokeDash: [8, 6], opacity: 0.65 }));
  } else {
    objs.push(mkRect(x, y, w, h, { type: "linear", angle: 145, stops: [[0, p.sf, 0.98], [1, p.bg, 0.92]] }, `Zone photo — ${label}`, "03_IMAGES_PRINCIPALES", { rx, stroke: opts.stroke || p.a1, strokeWidth: opts.strokeWidth || 2.5, strokeDash: opts.solid ? undefined : [10, 7], replaceable: true }));
  }
  // Minimal camera/portrait silhouette icon in center
  const cx = x + w / 2;
  const cy = y + h / 2 - (opts.compact ? 8 : 14);
  const ir = Math.max(16, Math.min(w, h) * 0.11);
  objs.push(mkEllipse(cx - ir * 0.65, cy - ir * 0.85, ir * 1.3, ir * 1.3, p.a1, "Icône portrait tête", "04_IMAGES_SECONDAIRES", { opacity: 0.36 }));
  objs.push(mkPath(`M${r2(cx - ir * 1.25)},${r2(cy + ir * 1.45)} Q${r2(cx)},${r2(cy + ir * 0.25)} ${r2(cx + ir * 1.25)},${r2(cy + ir * 1.45)} Z`, p.a1, "Icône portrait buste", "04_IMAGES_SECONDAIRES", { opacity: 0.28, width: ir * 2.5, height: ir * 1.2 }));
  if (label && !opts.hideLabel) {
    const fsz = Math.max(13, Math.min(20, Math.round(Math.min(w, h) * 0.055)));
    objs.push(mkText(label.toUpperCase(), {
      x: x + 16, baseline: cy + ir * 2.0 + fsz, width: w - 32,
      fontFamily: "Space Grotesk", fontWeight: 700, fontSize: fsz,
      fill: p.mu, align: "center", letterSpacing: 1.5, name: "Indication zone photo", group: "04_IMAGES_SECONDAIRES", opacity: 0.85
    }));
  }
  return objs;
}

function logoEmblem(x, y, size, col1, col2) {
  return [
    mkRect(x, y, size, size, col1, "Emblème logo", "09_LOGOS", { rx: Math.round(size * 0.24) }),
    mkEllipse(x + size * 0.54, y + size * 0.14, size * 0.32, size * 0.32, col2, "Accent logo", "09_LOGOS"),
    mkRect(x + size * 0.22, y + size * 0.54, size * 0.56, Math.max(4, size * 0.14), "#FFFFFF", "Trait logo", "09_LOGOS", { rx: 4, opacity: 0.92 })
  ];
}

function drawBadge(x, y, w, h, label, fill, ink, shape = "pill", angle = 0) {
  const objs = [];
  if (shape === "star") {
    const r = Math.min(w, h) / 2;
    objs.push(mkPath(starburstPath(x + w / 2, y + h / 2, 12, r, r * 0.78), fill, "Badge étoile", "08_ELEMENTS_DECORATIFS", { width: w, height: h }));
  } else if (shape === "circle") {
    objs.push(mkEllipse(x, y, w, h, fill, "Badge circulaire", "08_ELEMENTS_DECORATIFS", { stroke: "#FFFFFF", strokeWidth: 2, opacity: 0.98 }));
  } else {
    objs.push(mkRect(x, y, w, h, fill, "Badge texte", "08_ELEMENTS_DECORATIFS", { rx: shape === "tag" ? 12 : h / 2, angle }));
  }
  const lines = String(label).split("\n");
  const fsz = fitFontSize(label, w - 24, "Space Grotesk", 700, Math.min(28, Math.round(h / (lines.length + 1.1))), 13, 0.8);
  const blockH = lines.length * fsz * 1.08;
  const startBase = y + (h - blockH) / 2 + fsz * 0.86;
  objs.push(mkText(label, {
    x: x + 10, baseline: startBase, width: w - 20,
    fontFamily: "Space Grotesk", fontWeight: 700, fontSize: fsz,
    fill: ink, align: "center", letterSpacing: 1.2, lineHeight: 1.06, name: "Texte badge", group: "05_TITRES", angle
  }));
  return objs;
}

// ============================ ARCHÉTYPES GRAPHIQUES (16) ============================

function buildDocObjects(item, seedIdx) {
  const W = item.width;
  const H = item.height;
  const p = item.palette;
  const wide = W / H >= 1.25;
  const tall = H / W >= 1.45;
  const pad = Math.round(Math.min(W, H) * 0.065);
  const isLight = /^#(F|E|D)/i.test(p.bg);
  const onA1 = /^#(FACC|FBBF|EAB3|D4AF|D6C5|C7A7|FEF0|6EE7|F59E)/i.test(p.a1) ? "#0B0D11" : "#FFFFFF";
  const objs = [];

  // 1) Fond dégradé riche (pas un aplat plat !)
  objs.push(mkRect(0, 0, W, H, {
    type: "linear", angle: 135 + (seedIdx % 4) * 20,
    stops: [[0, p.bg], [0.55, isLight ? p.bg : p.sf], [1, p.bg]]
  }, "Fond dégradé principal", "01_BACKGROUND", { locked: true }));

  const ar = item.archetype;

  // ----------- WIDE FORMAT SPECIALS (YouTube 16:9, FB cover, LinkedIn, Landscape, Banner) -----------
  if (wide) {
    objs.push(radialGlow(W * 0.78, H * 0.45, H * 0.72, p.a1, isLight ? 0.14 : 0.34));
    objs.push(radialGlow(W * 0.15, H * 0.85, H * 0.55, p.a2, isLight ? 0.1 : 0.18));
    objs.push(dotGrid(pad, pad, 10, 5, Math.round(H * 0.06), 2.5, p.a1, 0.2));
    // Diagonal graphic slash right side
    objs.push(mkPath(`M${W * 0.56},0 L${W},0 L${W},${H} L${W * 0.48},${H} Z`, p.sf, "Panneau diagonal droit", "07_FORMES", { opacity: 0.75 }));
    objs.push(mkPath(`M${W * 0.55},0 L${W * 0.565},0 L${W * 0.485},${H} L${W * 0.47},${H} Z`, p.a1, "Ligne diagonale accent", "08_ELEMENTS_DECORATIFS"));

    // For packaging label or attestation landscape, give it an ornate centered frame!
    if (ar === "royal-celebration" || ar === "packaging-box") {
      objs.splice(0, objs.length);
      objs.push(mkRect(0, 0, W, H, { type: "linear", angle: 150, stops: [[0, p.bg], [1, p.sf]] }, "Fond principal", "01_BACKGROUND", { locked: true }));
      objs.push(radialGlow(W / 2, H / 2, Math.max(W, H) * 0.45, p.a1, isLight ? 0.1 : 0.25));
      objs.push(mkRect(pad * 0.65, pad * 0.65, W - pad * 1.3, H - pad * 1.3, "none", "Cadre extérieur or", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 4, rx: 14 }));
      objs.push(mkRect(pad * 0.9, pad * 0.9, W - pad * 1.8, H - pad * 1.8, "none", "Cadre intérieur fin", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 1.5, rx: 8, opacity: 0.7 }));
      objs.push(cornerBrackets(pad * 1.1, pad * 1.1, W - pad * 2.2, H - pad * 2.2, 44, p.a2, 3, 0.85));
      if (ar === "packaging-box") {
        // Decorative label side barcode + badge
        objs.push(...logoEmblem(W * 0.1, H * 0.14, 72, p.a1, p.a2));
        for (let b = 0; b < 18; b++) {
          objs.push(mkRect(W * 0.8 + b * 7, H * 0.66, (b % 3 === 0 ? 4 : 2), 86, p.ink, `Barre code ${b}`, "08_ELEMENTS_DECORATIFS", { opacity: 0.85 }));
        }
        objs.push(mkText("0 000000 000000", { x: W * 0.78, baseline: H * 0.66 + 110, width: 165, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 13, fill: p.mu, align: "center", name: "Code-barres fictif", group: "06_TEXTES" }));
      }
      objs.push(...drawBadge(W / 2 - 110, pad * 1.25, 220, 48, item.badge, p.a1, onA1, "pill"));
      objs.push(mkText(item.kicker, { x: pad * 2, baseline: H * 0.30, width: W - pad * 4, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.round(H * 0.03), fill: p.a1, align: "center", letterSpacing: 4, name: "En-tête", group: "06_TEXTES" }));
      objs.push(mkText(item.headline.replace(/\n/g, " "), { x: pad * 1.8, baseline: H * 0.48, width: W - pad * 3.6, maxW: W - pad * 3.8, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: Math.round(H * 0.125), fill: p.ink, align: "center", name: "Titre principal", group: "05_TITRES" }));
      objs.push(mkRect(W * 0.35, H * 0.54, W * 0.3, 3, p.a1, "Filet séparateur", "08_ELEMENTS_DECORATIFS"));
      objs.push(mkText(item.subtitle, { x: pad * 2, baseline: H * 0.64, width: W - pad * 4, maxW: W - pad * 4, fontFamily: "DM Sans", fontWeight: 700, fontSize: Math.round(H * 0.042), fill: p.a2 === p.ink ? p.a1 : p.a2, align: "center", name: "Bénéficiaire / Gamme", group: "06_TEXTES" }));
      if (item.meta) objs.push(mkText(item.meta, { x: pad * 2.2, baseline: H * 0.74, width: W - pad * 4.4, fontFamily: "DM Sans", fontWeight: 500, fontSize: Math.round(H * 0.028), fill: p.mu, align: "center", lineHeight: 1.45, name: "Détails", group: "06_TEXTES" }));
      objs.push(mkText(item.cta, { x: pad * 2, baseline: H * 0.87, width: W - pad * 4, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: Math.round(H * 0.024), fill: p.mu, align: "center", letterSpacing: 1, name: "Mention / Signature", group: "10_COORDONNEES" }));
      return objs;
    }

    // Standard high-impact wide layout (left typography + right photo slot)
    const leftW = Math.round(W * 0.48);
    if (item.badge) objs.push(...drawBadge(pad, Math.round(H * 0.11), Math.min(200, Math.round(W * 0.16)), Math.max(40, Math.round(H * 0.08)), item.badge, p.a1, onA1, "pill"));
    objs.push(mkText(item.kicker, { x: pad, baseline: Math.round(H * 0.31), width: leftW, maxW: leftW, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.max(16, Math.round(H * 0.032)), fill: p.a2 === p.ink ? p.a1 : p.a2, letterSpacing: 3, name: "Surtitre", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.50), width: leftW + 40, maxW: leftW, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: Math.round(H * 0.135), fill: p.ink, lineHeight: 0.96, name: "Titre principal", group: "05_TITRES" }));
    if (item.subtitle) objs.push(mkText(item.subtitle, { x: pad, baseline: Math.round(H * 0.74), width: leftW, maxW: leftW, fontFamily: "DM Sans", fontWeight: 600, fontSize: Math.max(18, Math.round(H * 0.038)), fill: p.mu, lineHeight: 1.25, name: "Sous-titre", group: "06_TEXTES" }));
    if (item.cta) {
      objs.push(mkRect(pad, Math.round(H * 0.81), Math.min(leftW, 440), Math.max(40, Math.round(H * 0.095)), p.a1, "Bandeau contact", "07_FORMES", { rx: 12 }));
      objs.push(mkText(item.cta, { x: pad + 18, baseline: Math.round(H * 0.87), width: Math.min(leftW, 440) - 36, maxW: Math.min(leftW, 440) - 36, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.max(15, Math.round(H * 0.029)), fill: onA1, name: "Contact", group: "10_COORDONNEES" }));
    }
    const sw = Math.round(W * 0.36);
    const sh = Math.round(H * 0.76);
    objs.push(...photoSlot(W - pad - sw, Math.round((H - sh) / 2), sw, sh, p, item.slot, { shape: ar === "food-gourmet" ? "circle" : "rect", rx: 24, compact: true }));
    if (item.meta) objs.push(mkText(item.meta.replace(/\n/g, " · "), { x: W - pad - sw, baseline: Math.round(H * 0.93), width: sw, maxW: sw, fontFamily: "DM Sans", fontWeight: 500, fontSize: Math.max(14, Math.round(H * 0.024)), fill: p.mu, align: "center", name: "Infos", group: "06_TEXTES" }));
    return objs;
  }

  // ----------- 1. TEXTILE / MERCH MOCKUP (T-shirt, Polo, Casquette, Tote Bag, Mug) -----------
  if (ar === "textile-merch") {
    objs.push(radialGlow(W / 2, H * 0.48, W * 0.46, p.a1, isLight ? 0.08 : 0.28));
    objs.push(dotGrid(pad, pad, 16, 16, 86, 2.5, p.a1, 0.14));
    // Title header bar
    objs.push(mkText(item.kicker, { x: pad, baseline: 108, width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: p.a1, align: "center", letterSpacing: 4, name: "Catégorie support", group: "06_TEXTES" }));
    objs.push(mkText(item.title, { x: pad, baseline: 158, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 40, fill: p.ink, align: "center", name: "Titre maquette", group: "05_TITRES" }));

    const slug = item.slug;
    const garCol = slug.includes("polo") ? "#122C6B" : slug.includes("casquette") ? "#1D1F24" : slug.includes("tote") ? "#EAE0CE" : slug.includes("gobelet") ? "#FFFFFF" : "#111318";
    const garStroke = slug.includes("tote") ? "#CBB99B" : slug.includes("gobelet") ? "#CBD5E1" : "#2D3340";
    const isDarkGar = garCol !== "#EAE0CE" && garCol !== "#FFFFFF";
    const isDarkA2 = /^#(0|1|2)/i.test(p.a2 || "#FFFFFF");
    const printCol = isDarkGar ? (isDarkA2 ? "#FFFFFF" : p.a2) : p.a1;
    const zoneStroke = isDarkGar ? (isDarkA2 ? "#93C5FD" : p.a2) : p.a1;

    if (slug.includes("casquette")) {
      // Realistic vector cap silhouette
      objs.push(mkEllipse(W / 2 - 280, 910, 560, 74, "#000000", "Ombre portée", "02_TEXTURES", { opacity: 0.14 }));
      objs.push(mkPath(`M360,720 Q370,320 700,310 Q1030,320 1040,720 Z`, garCol, "Calotte casquette", "03_IMAGES_PRINCIPALES", { stroke: garStroke, strokeWidth: 4, width: 680, height: 410 }));
      objs.push(mkPath(`M700,310 Q700,520 700,720`, "none", "Couture centrale", "08_ELEMENTS_DECORATIFS", { stroke: garStroke, strokeWidth: 3, opacity: 0.5 }));
      objs.push(mkPath(`M310,720 Q700,660 1090,720 Q1130,860 700,900 Q270,860 310,720 Z`, "#15171C", "Visière casquette", "03_IMAGES_PRINCIPALES", { stroke: garStroke, strokeWidth: 4, width: 820, height: 240 }));
      objs.push(mkRect(540, 440, 320, 210, "none", "Zone broderie frontale", "08_ELEMENTS_DECORATIFS", { rx: 14, stroke: p.a1, strokeWidth: 2.5, strokeDash: [10, 6] }));
      objs.push(mkText(item.headline, { x: 550, baseline: 530, width: 300, maxW: 280, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 66, fill: printCol, align: "center", lineHeight: 0.95, name: "Logo casquette", group: "09_LOGOS" }));
    } else if (slug.includes("tote")) {
      // Tote bag with handles
      objs.push(mkEllipse(W / 2 - 260, 1130, 520, 60, "#000000", "Ombre sac", "02_TEXTURES", { opacity: 0.12 }));
      objs.push(mkPath(`M540,460 C540,210 860,210 860,460`, "none", "Anse arrière", "03_IMAGES_PRINCIPALES", { stroke: "#CBB99B", strokeWidth: 28 }));
      objs.push(mkRect(410, 430, 580, 680, garCol, "Corps Tote Bag", "03_IMAGES_PRINCIPALES", { rx: 22, stroke: garStroke, strokeWidth: 4 }));
      objs.push(...waxBand(410, 960, 580, 96, p.a1, "#1C1917", p.a2));
      objs.push(mkRect(480, 515, 440, 385, "none", "Zone sérigraphie sac", "08_ELEMENTS_DECORATIFS", { rx: 16, stroke: p.a1, strokeWidth: 2.5, strokeDash: [10, 6] }));
      objs.push(mkText(item.headline, { x: 495, baseline: 685, width: 410, maxW: 380, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 78, fill: "#1C1917", align: "center", lineHeight: 0.98, name: "Impression sac", group: "09_LOGOS" }));
    } else if (slug.includes("gobelet")) {
      // Promo Mug
      objs.push(mkEllipse(W / 2 - 260, 1080, 520, 64, "#000000", "Ombre mug", "02_TEXTURES", { opacity: 0.14 }));
      objs.push(mkPath(`M910,490 C1085,490 1085,840 910,840`, "none", "Anse mug", "03_IMAGES_PRINCIPALES", { stroke: "#CBD5E1", strokeWidth: 44 }));
      objs.push(mkRect(420, 370, 510, 670, garCol, "Corps mug", "03_IMAGES_PRINCIPALES", { rx: 36, stroke: garStroke, strokeWidth: 4 }));
      objs.push(mkEllipse(420, 342, 510, 60, "#E2E8F0", "Bord supérieur mug", "03_IMAGES_PRINCIPALES", { stroke: garStroke, strokeWidth: 3 }));
      objs.push(mkRect(465, 500, 420, 380, "none", "Zone impression mug", "08_ELEMENTS_DECORATIFS", { rx: 16, stroke: p.a1, strokeWidth: 2.5, strokeDash: [10, 6] }));
      objs.push(mkText(item.headline, { x: 480, baseline: 675, width: 390, maxW: 360, fontFamily: "Syne", fontWeight: 800, fontSize: 64, fill: p.a1, align: "center", lineHeight: 1.0, name: "Logo mug", group: "09_LOGOS" }));
    } else {
      // T-shirt / Polo silhouette
      objs.push(mkEllipse(W / 2 - 300, 1140, 600, 62, "#000000", "Ombre t-shirt", "02_TEXTURES", { opacity: 0.16 }));
      objs.push(mkPath(`M465,300 L220,455 L305,645 L435,585 L435,1120 L965,1120 L965,585 L1095,645 L1180,455 L935,300 Q700,395 465,300 Z`, garCol, "Silhouette vêtement", "03_IMAGES_PRINCIPALES", { stroke: garStroke, strokeWidth: 4, width: 960, height: 820 }));
      // Neck collar
      objs.push(mkPath(`M535,305 Q700,435 865,305`, "none", "Col vêtement", "08_ELEMENTS_DECORATIFS", { stroke: slug.includes("polo") ? p.a2 : garStroke, strokeWidth: slug.includes("polo") ? 18 : 12 }));
      if (slug.includes("polo")) {
        objs.push(mkRect(684, 380, 32, 175, p.sf, "Patte boutonnage", "08_ELEMENTS_DECORATIFS", { rx: 6, stroke: p.a2, strokeWidth: 1.5 }));
        objs.push(mkEllipse(694, 420, 12, 12, "#FFFFFF", "Bouton 1", "08_ELEMENTS_DECORATIFS"));
        objs.push(mkEllipse(694, 495, 12, 12, "#FFFFFF", "Bouton 2", "08_ELEMENTS_DECORATIFS"));
      }
      // Printable zone guide
      objs.push(mkRect(500, 495, 400, 455, "none", "Zone imprimable", "08_ELEMENTS_DECORATIFS", { rx: 14, stroke: zoneStroke, strokeWidth: 2.5, strokeDash: [12, 8], opacity: 0.85 }));
      objs.push(...logoEmblem(650, 540, 100, p.a1, isDarkA2 ? "#F59E0B" : p.a2));
      objs.push(mkText(item.headline, { x: 520, baseline: 735, width: 360, maxW: 340, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 92, fill: printCol, align: "center", lineHeight: 0.94, name: "Visuel textile", group: "09_LOGOS" }));
      objs.push(mkText(item.subtitle, { x: 520, baseline: 895, width: 360, maxW: 340, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#CBD5E1", align: "center", letterSpacing: 1.5, name: "Slogan textile", group: "06_TEXTES" }));
    }

    // Bottom info card
    objs.push(mkRect(pad, 1215, W - pad * 2, 118, p.sf, "Bandeau infos maquette", "07_FORMES", { rx: 20, stroke: p.a1, strokeWidth: 1.5, opacity: 0.94 }));
    objs.push(mkText(item.meta, { x: pad + 36, baseline: 1268, width: W - pad * 2 - 72, maxW: W - pad * 2 - 72, fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: p.ink, align: "center", name: "Format impression", group: "06_TEXTES" }));
    objs.push(mkText(item.cta, { x: pad + 36, baseline: 1308, width: W - pad * 2 - 72, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 18, fill: p.mu, align: "center", letterSpacing: 1, name: "Mention", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 2. PACKAGING BOX (Square 1400x1400) -----------
  if (ar === "packaging-box") {
    objs.push(radialGlow(W / 2, H * 0.48, W * 0.45, p.a1, isLight ? 0.1 : 0.25));
    objs.push(mkEllipse(340, 1110, 720, 82, "#000000", "Ombre boîte", "02_TEXTURES", { opacity: 0.14 }));
    // 3D front face + right perspective flap
    objs.push(mkPath(`M860,310 L1080,375 L1080,1095 L860,1150 Z`, p.a1, "Tranche latérale boîte", "03_IMAGES_PRINCIPALES", { opacity: 0.92, width: 220, height: 840 }));
    objs.push(mkPath(`M340,310 L560,245 L1080,375 L860,310 Z`, p.a2, "Rabat supérieur boîte", "03_IMAGES_PRINCIPALES", { opacity: 0.55, width: 740, height: 130 }));
    objs.push(mkRect(320, 310, 540, 840, p.sf, "Face avant boîte", "03_IMAGES_PRINCIPALES", { rx: 8, stroke: p.a1, strokeWidth: 3 }));
    objs.push(mkRect(352, 342, 476, 776, "none", "Filet doré face avant", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 2, rx: 4, opacity: 0.7 }));
    objs.push(...logoEmblem(545, 392, 90, p.a1, p.a2));
    objs.push(mkText(item.kicker, { x: 370, baseline: 536, width: 440, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: p.a1, align: "center", letterSpacing: 3, name: "Catégorie produit", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: 370, baseline: 632, width: 440, maxW: 410, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 66, fill: p.ink, align: "center", lineHeight: 1.05, name: "Nom gamme", group: "05_TITRES" }));
    objs.push(mkRect(500, 740, 180, 3, p.a1, "Séparateur boîte", "08_ELEMENTS_DECORATIFS"));
    objs.push(mkText(item.subtitle, { x: 380, baseline: 794, width: 420, fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: p.mu, align: "center", name: "Type soin", group: "06_TEXTES" }));
    // Side vertical text + badge
    objs.push(...drawBadge(505, 860, 170, 52, item.badge, p.a1, onA1, "pill"));
    for (let b = 0; b < 14; b++) {
      objs.push(mkRect(895 + b * 11, 930, (b % 3 === 0 ? 6 : 3), 110, "#FFFFFF", `Code ${b}`, "08_ELEMENTS_DECORATIFS", { opacity: 0.85 }));
    }
    objs.push(mkText(item.meta, { x: pad, baseline: 1252, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: p.ink, align: "center", lineHeight: 1.4, name: "Dimensions", group: "06_TEXTES" }));
    objs.push(mkText(item.cta, { x: pad, baseline: 1335, width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 18, fill: p.mu, align: "center", name: "Mention", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 3. PRINT DOCUMENT (Facture, Devis, Reçu, En-tête, Carte visite, Programme, Menu) -----------
  if (ar === "print-document") {
    const isCard = H < 720;
    if (isCard) {
      objs.push(mkPath(`M${W * 0.62},0 L${W},0 L${W},${H} L${W * 0.48},${H} Z`, p.a1, "Bandeau géométrique droit", "07_FORMES", { opacity: isLight ? 0.14 : 0.9 }));
      objs.push(mkRect(0, 0, 16, H, p.a1, "Liseré gauche", "08_ELEMENTS_DECORATIFS"));
      objs.push(...logoEmblem(pad, pad, 76, p.a1, p.a2));
      objs.push(mkText(item.kicker, { x: pad + 98, baseline: pad + 46, width: W * 0.52, maxW: W * 0.5, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: p.a1, letterSpacing: 2.5, name: "Entreprise", group: "09_LOGOS" }));
      objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.46), width: W * 0.58, maxW: W * 0.56, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 66, fill: p.ink, lineHeight: 0.98, name: "Nom principal", group: "05_TITRES" }));
      objs.push(mkText(item.subtitle, { x: pad, baseline: Math.round(H * 0.67), width: W * 0.55, maxW: W * 0.55, fontFamily: "DM Sans", fontWeight: 600, fontSize: 25, fill: p.a1, name: "Fonction / Sous-titre", group: "06_TEXTES" }));
      objs.push(mkText(item.meta, { x: pad, baseline: Math.round(H * 0.78), width: W * 0.65, fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: p.mu, lineHeight: 1.45, name: "Coordonnées", group: "10_COORDONNEES" }));
      objs.push(...drawBadge(W - pad - 150, pad, 150, 48, item.badge, isLight ? p.a1 : p.a2, isLight ? onA1 : "#0B0D11", "pill"));
      objs.push(mkText(item.cta, { x: W - pad - 340, baseline: H - pad, width: 340, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: isLight ? p.ink : "#FFFFFF", align: "right", name: "Pied de carte", group: "10_COORDONNEES" }));
      return objs;
    }
    // A4 structured paper document (facture / devis / programme / en-tête / grille tarifs / carte boissons)
    objs.push(mkRect(0, 0, W, 235, isLight ? p.a1 : p.sf, "En-tête document", "07_FORMES"));
    objs.push(mkRect(0, 228, W, 10, p.a2 === p.ink ? p.a1 : p.a2, "Filet accent en-tête", "08_ELEMENTS_DECORATIFS"));
    objs.push(...logoEmblem(pad, 62, 92, isLight ? "#FFFFFF" : p.a1, isLight ? p.a2 : p.a2));
    objs.push(mkText(item.kicker, { x: pad + 118, baseline: 120, width: 620, maxW: 600, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FFFFFF", letterSpacing: 2, name: "En-tête organisation", group: "09_LOGOS" }));
    objs.push(...drawBadge(W - pad - 200, 82, 200, 56, item.badge, p.a2 === p.ink ? "#FFFFFF" : p.a2, "#0B0D11", "tag"));
    objs.push(mkText(item.headline, { x: pad, baseline: 360, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 78, fill: p.ink, lineHeight: 0.98, name: "Titre document", group: "05_TITRES" }));
    objs.push(mkText(item.subtitle, { x: pad, baseline: 510, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "DM Sans", fontWeight: 600, fontSize: 28, fill: p.a1, name: "Référence / Sous-titre", group: "06_TEXTES" }));
    objs.push(mkRect(pad, 545, W - pad * 2, 2, p.a1, "Séparateur principal", "08_ELEMENTS_DECORATIFS", { opacity: 0.35 }));

    // Real clean table rows!
    const isTableDoc = /facture|devis|tarif|boissons|menu|programme/i.test(item.slug);
    const metaLines = String(item.meta || "").split("\n").filter(Boolean);
    if (isTableDoc) {
      objs.push(mkRect(pad, 595, W - pad * 2, 68, isLight ? p.a1 : p.sf, "En-tête tableau", "07_FORMES", { rx: 10 }));
      objs.push(mkText("DÉSIGNATION / SECTION", { x: pad + 28, baseline: 638, width: 520, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", letterSpacing: 1.5, name: "Colonne 1", group: "06_TEXTES" }));
      objs.push(mkText("DÉTAIL / MONTANT (FCFA)", { x: W - pad - 420, baseline: 638, width: 392, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", align: "right", letterSpacing: 1.5, name: "Colonne 2", group: "06_TEXTES" }));
      for (let i = 0; i < 6; i++) {
        const ry = 682 + i * 108;
        objs.push(mkRect(pad, ry, W - pad * 2, 92, i % 2 === 0 ? p.sf : (isLight ? "#F1F5F9" : p.bg), `Ligne ${i + 1}`, "07_FORMES", { rx: 8, stroke: isLight ? "#E2E8F0" : "#2E3748", strokeWidth: 1.5 }));
        const lineText = metaLines[i] || (i < 4 ? `[Élément ${i + 1} à personnaliser]` : "");
        if (lineText) {
          objs.push(mkText(lineText, { x: pad + 28, baseline: ry + 56, width: W - pad * 2 - 56, maxW: W - pad * 2 - 56, fontFamily: "DM Sans", fontWeight: i === 3 && /TOTAL/i.test(lineText) ? 800 : 500, fontSize: 26, fill: p.ink, name: `Contenu ligne ${i + 1}`, group: "06_TEXTES" }));
        }
      }
      // Total + Signature/Stamp area
      objs.push(mkRect(pad, 1365, W * 0.44, 155, "none", "Zone cachet et signature", "08_ELEMENTS_DECORATIFS", { rx: 14, stroke: p.mu, strokeWidth: 2, strokeDash: [10, 6] }));
      objs.push(mkText("SIGNATURE & CACHET", { x: pad + 24, baseline: 1412, width: W * 0.4, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: p.mu, letterSpacing: 1.5, name: "Label signature", group: "06_TEXTES" }));
      objs.push(mkRect(W - pad - W * 0.38, 1365, W * 0.38, 155, p.a1, "Encadré total / récap", "07_FORMES", { rx: 14 }));
      objs.push(mkText("TOTAL / CONTACT", { x: W - pad - W * 0.38 + 26, baseline: 1412, width: W * 0.34, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: onA1, letterSpacing: 1.5, name: "Label total", group: "06_TEXTES", opacity: 0.85 }));
      objs.push(mkText("[XX XXX FCFA]", { x: W - pad - W * 0.38 + 26, baseline: 1478, width: W * 0.34, maxW: W * 0.33, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 42, fill: onA1, name: "Montant total", group: "05_TITRES" }));
    } else {
      // Letterhead / body canvas
      objs.push(mkRect(pad, 588, W - pad * 2, 920, p.sf, "Zone rédactionnelle", "07_FORMES", { rx: 18, stroke: isLight ? "#E2E8F0" : "#2E3748", strokeWidth: 2 }));
      objs.push(mkText(item.meta, { x: pad + 48, baseline: 688, width: W - pad * 2 - 96, maxW: W - pad * 2 - 96, fontFamily: "DM Sans", fontWeight: 500, fontSize: 30, fill: p.ink, lineHeight: 1.55, name: "Corps du document", group: "06_TEXTES" }));
    }
    objs.push(mkRect(0, H - 120, W, 120, isLight ? "#0B0D11" : p.a1, "Pied de page", "07_FORMES"));
    objs.push(mkText(item.cta, { x: pad, baseline: H - 52, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 600, fontSize: 22, fill: isLight ? "#FFFFFF" : onA1, align: "center", name: "Mentions / Contact", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 4. MEMORIAL & FUNERAL TRIBUTE (Solemn, dignified, timeless) -----------
  if (ar === "memorial-tribute") {
    objs.push(radialGlow(W / 2, H * 0.36, W * 0.44, p.a1, isLight ? 0.1 : 0.18));
    objs.push(mkRect(pad * 0.65, pad * 0.65, W - pad * 1.3, H - pad * 1.3, "none", "Cadre solennel double", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 3.5, rx: 10 }));
    objs.push(mkRect(pad * 0.85, pad * 0.85, W - pad * 1.7, H - pad * 1.7, "none", "Filet intérieur", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 1.2, opacity: 0.6, rx: 6 }));
    objs.push(cornerBrackets(pad * 1.05, pad * 1.05, W - pad * 2.1, H - pad * 2.1, 40, p.a1, 2.5, 0.75));
    // Subtle symbolic dove/star crest at top
    objs.push(mkPath(`M${W / 2},${pad * 1.3} L${W / 2 + 12},${pad * 1.3 + 22} L${W / 2 + 34},${pad * 1.3 + 28} L${W / 2 + 12},${pad * 1.3 + 34} L${W / 2},${pad * 1.3 + 56} L${W / 2 - 12},${pad * 1.3 + 34} L${W / 2 - 34},${pad * 1.3 + 28} L${W / 2 - 12},${pad * 1.3 + 22} Z`, p.a1, "Étoile mémoire", "08_ELEMENTS_DECORATIFS", { opacity: 0.9 }));
    objs.push(mkText(item.kicker, { x: pad * 1.5, baseline: Math.round(H * 0.16), width: W - pad * 3, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.round(H * 0.017), fill: p.a1, align: "center", letterSpacing: 5, name: "En-tête solennel", group: "06_TEXTES" }));
    // Circular medallion portrait frame
    const ps = Math.round(Math.min(W, H) * 0.34);
    const py = Math.round(H * 0.20);
    objs.push(mkEllipse((W - ps) / 2 - 14, py - 14, ps + 28, ps + 28, "none", "Halo médaillon", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 2, opacity: 0.55 }));
    objs.push(...photoSlot((W - ps) / 2, py, ps, ps, p, item.slot, { shape: "circle", stroke: p.a1, strokeWidth: 5 }));
    // Name & Dates
    const afterPhoto = py + ps + Math.round(H * 0.075);
    objs.push(...drawBadge(W / 2 - 115, py + ps - 26, 230, 48, item.badge, p.a1, onA1, "pill"));
    objs.push(mkText(item.headline, { x: pad * 1.5, baseline: afterPhoto, width: W - pad * 3, maxW: W - pad * 3.2, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: Math.round(H * 0.056), fill: p.ink, align: "center", lineHeight: 1.06, name: "Nom du défunt", group: "05_TITRES" }));
    const subY = afterPhoto + (item.headline.includes("\n") ? Math.round(H * 0.115) : Math.round(H * 0.068));
    objs.push(mkRect(W * 0.36, subY - 34, W * 0.28, 2, p.a1, "Filet de séparation", "08_ELEMENTS_DECORATIFS", { opacity: 0.8 }));
    objs.push(mkText(item.subtitle, { x: pad * 1.6, baseline: subY + 8, width: W - pad * 3.2, maxW: W - pad * 3.2, fontFamily: "DM Sans", fontWeight: 600, fontSize: Math.round(H * 0.022), fill: p.a1, align: "center", name: "Dates / Sous-titre", group: "06_TEXTES" }));
    // Programme box
    const boxY = subY + Math.round(H * 0.048);
    const boxH = Math.max(150, H - boxY - Math.round(H * 0.14));
    objs.push(mkRect(pad * 1.6, boxY, W - pad * 3.2, boxH, p.sf, "Encadré programme", "07_FORMES", { rx: 14, stroke: p.a1, strokeWidth: 1.5, opacity: 0.88 }));
    objs.push(mkText(item.meta, { x: pad * 2.1, baseline: boxY + Math.round(boxH * 0.3), width: W - pad * 4.2, maxW: W - pad * 4.2, fontFamily: "DM Sans", fontWeight: 400, fontSize: Math.max(20, Math.round(H * 0.021)), fill: p.ink, align: "center", lineHeight: 1.62, name: "Texte hommage / Programme", group: "06_TEXTES" }));
    objs.push(mkText(item.cta, { x: pad * 1.5, baseline: H - Math.round(H * 0.075), width: W - pad * 3, maxW: W - pad * 3, fontFamily: "Space Grotesk", fontWeight: 600, fontSize: Math.max(18, Math.round(H * 0.017)), fill: p.mu, align: "center", letterSpacing: 1.2, name: "Contacts famille", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 5. CHURCH RADIANCE (Sunburst + arch speaker + strong schedule strip) -----------
  if (ar === "church-radiance") {
    objs.push(sunburst(W / 2, H * 0.25, Math.max(W, H) * 0.9, 18, p.a1, 0.16));
    objs.push(radialGlow(W / 2, H * 0.25, W * 0.56, p.a2, 0.28));
    objs.push(mkRect(pad * 0.7, pad * 0.7, W - pad * 1.4, H - pad * 1.4, "none", "Cadre église", "08_ELEMENTS_DECORATIFS", { stroke: p.a2, strokeWidth: 2, opacity: 0.35, rx: 24 }));
    objs.push(...drawBadge(W / 2 - 140, pad * 1.05, 280, 50, item.badge, p.a2, "#0B0D11", "pill"));
    objs.push(mkText(item.kicker, { x: pad, baseline: pad + 120, width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: p.a2, align: "center", letterSpacing: 4, name: "Surtitre culte", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.22), width: W - pad * 2, maxW: W - pad * 2.1, fontFamily: "Syne", fontWeight: 800, fontSize: Math.round(H * 0.068), fill: p.ink, align: "center", lineHeight: 0.98, name: "Titre programme", group: "05_TITRES" }));
    // Arch speaker slot
    const aw = Math.round(W * 0.56);
    const ah = Math.round(H * 0.34);
    const ay = Math.round(H * 0.345);
    objs.push(...photoSlot((W - aw) / 2, ay, aw, ah, p, item.slot, { shape: "arch", stroke: p.a2, strokeWidth: 5 }));
    // Info strip below arch
    const iy = ay + ah + 36;
    objs.push(mkRect(pad * 1.1, iy, W - pad * 2.2, 235, p.sf, "Carte horaires et lieu", "07_FORMES", { rx: 22, stroke: p.a1, strokeWidth: 2 }));
    objs.push(mkText(item.subtitle, { x: pad * 1.5, baseline: iy + 66, width: W - pad * 3, maxW: W - pad * 3, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 32, fill: p.a2, align: "center", name: "Thème", group: "06_TEXTES" }));
    objs.push(mkRect(W * 0.3, iy + 88, W * 0.4, 2, p.a2, "Filet info", "08_ELEMENTS_DECORATIFS", { opacity: 0.5 }));
    objs.push(mkText(item.meta, { x: pad * 1.5, baseline: iy + 140, width: W - pad * 3, maxW: W - pad * 3, fontFamily: "DM Sans", fontWeight: 600, fontSize: 25, fill: p.ink, align: "center", lineHeight: 1.48, name: "Dates et lieu", group: "06_TEXTES" }));
    objs.push(mkRect(pad * 1.1, H - pad - 82, W - pad * 2.2, 74, p.a2, "Bandeau contact", "07_FORMES", { rx: 37 }));
    objs.push(mkText(item.cta, { x: pad * 1.5, baseline: H - pad - 36, width: W - pad * 3, maxW: W - pad * 3, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#0B0D11", align: "center", name: "Contact église", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 6. WAX HERITAGE (Bold Benin/West-African woven geometric frames) -----------
  if (ar === "wax-heritage") {
    objs.push(...waxBand(0, 0, W, 86, p.a1, p.a2, p.bg));
    objs.push(...waxBand(0, H - 86, W, 86, p.a1, p.a2, p.bg));
    objs.push(radialGlow(W * 0.5, H * 0.42, W * 0.55, p.a1, isLight ? 0.1 : 0.24));
    // Central contrast panel framing the content
    objs.push(mkRect(pad * 0.85, 118, W - pad * 1.7, H - 236, p.sf, "Panneau central", "07_FORMES", { rx: 28, stroke: p.a2, strokeWidth: 3, opacity: 0.94 }));
    objs.push(cornerBrackets(pad * 1.15, 148, W - pad * 2.3, H - 296, 36, p.a1, 3, 0.9));
    objs.push(...drawBadge(W - pad - 190, 148, 160, 74, item.badge, p.a2, "#0B0D11", "tag", 4));
    objs.push(mkText(item.kicker, { x: pad * 1.4, baseline: 205, width: W * 0.6, maxW: W * 0.58, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: p.a2 === p.ink ? p.a1 : p.a2, letterSpacing: 3, name: "Surtitre wax", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: pad * 1.4, baseline: 298, width: W - pad * 2.8, maxW: W - pad * 2.8, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: Math.round(H * 0.072), fill: p.ink, lineHeight: 0.96, name: "Titre wax", group: "05_TITRES" }));
    const py = Math.round(H * 0.36);
    const ph = Math.round(H * 0.34);
    objs.push(...photoSlot(pad * 1.4, py, W - pad * 2.8, ph, p, item.slot, { rx: 20, stroke: p.a1, strokeWidth: 4 }));
    objs.push(mkText(item.subtitle, { x: pad * 1.4, baseline: py + ph + 62, width: W - pad * 2.8, maxW: W - pad * 2.8, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 38, fill: p.a2 === p.ink ? p.a1 : p.a2, align: "center", name: "Sous-titre", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad * 1.6, baseline: py + ph + 122, width: W - pad * 3.2, maxW: W - pad * 3.2, fontFamily: "DM Sans", fontWeight: 500, fontSize: 25, fill: p.mu, align: "center", lineHeight: 1.42, name: "Détails", group: "06_TEXTES" }));
    objs.push(mkRect(pad * 1.8, H - 208, W - pad * 3.6, 62, p.a1, "Bouton contact", "07_FORMES", { rx: 31 }));
    objs.push(mkText(item.cta, { x: pad * 2.0, baseline: H - 168, width: W - pad * 4.0, maxW: W - pad * 4.0, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: onA1, align: "center", name: "Contact", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 7. ROYAL CELEBRATION (Anniversaires, Mariages, Gala, Baptême, Décor) -----------
  if (ar === "royal-celebration") {
    objs.push(radialGlow(W * 0.5, H * 0.34, W * 0.52, p.a1, isLight ? 0.14 : 0.28));
    objs.push(mkRect(pad * 0.6, pad * 0.6, W - pad * 1.2, H - pad * 1.2, "none", "Cadre prestige", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 3.5, rx: 18 }));
    objs.push(mkRect(pad * 0.82, pad * 0.82, W - pad * 1.64, H - pad * 1.64, "none", "Cadre fin interne", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 1.5, rx: 12, opacity: 0.58 }));
    objs.push(cornerBrackets(pad * 1.05, pad * 1.05, W - pad * 2.1, H - pad * 2.1, 44, p.a1, 3, 0.9));
    objs.push(mkText(item.kicker, { x: pad, baseline: Math.round(H * 0.12), width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: p.a1, align: "center", letterSpacing: 4.5, name: "En-tête fête", group: "06_TEXTES" }));
    // Arch hero photo
    const aw = Math.round(W * 0.56);
    const ah = Math.round(H * 0.34);
    const ay = Math.round(H * 0.15);
    objs.push(...photoSlot((W - aw) / 2, ay, aw, ah, p, item.slot, { shape: "arch", stroke: p.a1, strokeWidth: 5 }));
    objs.push(...drawBadge(W / 2 + aw / 2 - 90, ay + ah - 95, 130, 130, item.badge, p.a1, onA1, "circle"));
    const titleY = ay + ah + Math.round(H * 0.085);
    objs.push(mkText(item.headline, { x: pad * 1.2, baseline: titleY, width: W - pad * 2.4, maxW: W - pad * 2.4, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: Math.round(H * 0.068), fill: p.ink, align: "center", lineHeight: 1.0, name: "Titre célébration", group: "05_TITRES" }));
    const subY = titleY + (item.headline.includes("\n") ? Math.round(H * 0.12) : Math.round(H * 0.065));
    objs.push(mkText(item.subtitle, { x: pad * 1.4, baseline: subY, width: W - pad * 2.8, maxW: W - pad * 2.8, fontFamily: "DM Sans", fontWeight: 700, fontSize: Math.round(H * 0.03), fill: p.a1, align: "center", name: "Prénom / Nom", group: "06_TEXTES" }));
    objs.push(mkRect(W * 0.34, subY + 24, W * 0.32, 2.5, p.a1, "Filet or", "08_ELEMENTS_DECORATIFS", { opacity: 0.75 }));
    objs.push(mkText(item.meta, { x: pad * 1.5, baseline: subY + 72, width: W - pad * 3, maxW: W - pad * 3, fontFamily: "DM Sans", fontWeight: 500, fontSize: Math.max(20, Math.round(H * 0.022)), fill: p.mu, align: "center", lineHeight: 1.45, name: "Date et lieu", group: "06_TEXTES" }));
    objs.push(mkRect(pad * 1.8, H - pad * 2.1, W - pad * 3.6, 68, p.a1, "Bandeau RSVP", "07_FORMES", { rx: 34 }));
    objs.push(mkText(item.cta, { x: pad * 2, baseline: H - pad * 2.1 + 42, width: W - pad * 4, maxW: W - pad * 4, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.max(18, Math.round(H * 0.018)), fill: onA1, align: "center", name: "Contact RSVP", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 8. RETAIL PROMO (Bold diagonal, starburst discount badge, WhatsApp bar) -----------
  if (ar === "retail-promo") {
    objs.push(radialGlow(W * 0.72, H * 0.38, W * 0.52, p.a1, isLight ? 0.14 : 0.3));
    objs.push(mkPath(`M0,${H * 0.52} L${W},${H * 0.38} L${W},${H} L0,${H} Z`, p.sf, "Coupe diagonale promo", "07_FORMES", { opacity: isLight ? 0.92 : 0.78 }));
    objs.push(mkPath(`M0,${H * 0.51} L${W},${H * 0.37} L${W},${H * 0.385} L0,${H * 0.525} Z`, p.a1, "Bande diagonale accent", "08_ELEMENTS_DECORATIFS"));
    objs.push(dotGrid(pad, H - 240, 12, 3, 30, 3, p.a1, 0.25));
    // Kicker pill + headline
    objs.push(mkRect(pad, pad, 290, 44, p.a1, "Pilule offre", "07_FORMES", { rx: 22 }));
    objs.push(mkText(item.kicker, { x: pad + 12, baseline: pad + 30, width: 266, maxW: 256, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 17, fill: onA1, align: "center", letterSpacing: 1.5, name: "Label promo", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.21), width: W - pad * 2, maxW: W - pad * 2.4, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: Math.round(H * 0.125), fill: p.ink, lineHeight: 0.9, name: "Titre promo", group: "05_TITRES" }));
    // Product slot + explosive starburst badge
    const pSize = Math.round(Math.min(W * 0.62, H * 0.36));
    const px = W - pad - pSize;
    const py = Math.round(H * 0.35);
    objs.push(...photoSlot(px, py, pSize, pSize, p, item.slot, { rx: 28, stroke: p.a1, strokeWidth: 4 }));
    objs.push(...drawBadge(pad - 10, py + 24, 190, 190, item.badge, p.a1, onA1, "star"));
    // Price / offer description + WhatsApp button
    const infoY = py + pSize + 44;
    objs.push(mkText(item.subtitle, { x: pad, baseline: infoY, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 36, fill: p.ink, name: "Produit / Offre", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad, baseline: infoY + 48, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "DM Sans", fontWeight: 600, fontSize: 25, fill: p.mu, lineHeight: 1.4, name: "Prix FCFA et détails", group: "06_TEXTES" }));
    objs.push(mkRect(pad, H - pad - 80, W - pad * 2, 74, "#16A34A", "Bouton WhatsApp", "07_FORMES", { rx: 16 }));
    objs.push(mkText(item.cta, { x: pad + 24, baseline: H - pad - 34, width: W - pad * 2 - 48, maxW: W - pad * 2 - 48, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 23, fill: "#FFFFFF", align: "center", name: "Contact WhatsApp", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 9. URBAN MUSIC & EVENT SPOTLIGHT (Dramatic dark concert / DJ / club) -----------
  if (ar === "urban-music" || ar === "event-spotlight") {
    objs.push(radialGlow(W * 0.5, H * 0.38, W * 0.58, p.a1, 0.38));
    objs.push(radialGlow(W * 0.85, H * 0.14, W * 0.36, p.a2, 0.28));
    // Soundwave bars neatly above kicker
    for (let i = 0; i < 6; i++) {
      const bh = 28 + (i % 3) * 18;
      objs.push(mkRect(pad + i * 26, pad + (64 - bh) / 2, 9, bh, p.a2, `Onde sonore ${i + 1}`, "08_ELEMENTS_DECORATIFS", { rx: 4, opacity: 0.78 }));
    }
    // Giant ghosted headline echo behind
    objs.push(mkText(item.headline.replace(/\n/g, " "), { x: -40, baseline: Math.round(H * 0.34), width: W + 80, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: Math.round(W * 0.25), fill: p.a1, align: "center", opacity: 0.09, name: "Écho typographique", group: "02_TEXTURES" }));
    objs.push(...drawBadge(W - pad - 180, pad, 180, 74, item.badge, p.a2, "#0B0D11", "tag", -4));
    objs.push(mkText(item.kicker, { x: pad, baseline: Math.round(H * 0.155), width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: p.a2, letterSpacing: 4, name: "Label événement", group: "06_TEXTES" }));
    const headLines = String(item.headline).split("\n").length;
    const headSize = Math.round(H * (ar === "urban-music" ? (headLines > 1 ? 0.062 : 0.072) : (headLines > 1 ? 0.095 : 0.12)));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.255), width: W - pad * 2, maxW: W - pad * 2.1, fontFamily: ar === "urban-music" ? "Syne" : "Bebas Neue", fontWeight: ar === "urban-music" ? 800 : 400, fontSize: headSize, fill: p.ink, lineHeight: 0.92, name: "Titre événement", group: "05_TITRES" }));
    // Dramatic framed artist photo cleanly below headline
    const py = Math.round(H * 0.415);
    const ph = Math.round(H * 0.33);
    objs.push(...photoSlot(pad, py, W - pad * 2, ph, p, item.slot, { rx: 24, stroke: p.a1, strokeWidth: 4 }));
    // Bottom ticket strip
    const ty = py + ph + 30;
    objs.push(mkRect(pad, ty, W - pad * 2, H - ty - pad, p.sf, "Bandeau billetterie", "07_FORMES", { rx: 20, stroke: p.a1, strokeWidth: 2 }));
    objs.push(mkRect(pad + 26, ty + 24, 8, H - ty - pad - 48, p.a2, "Accent gauche infos", "08_ELEMENTS_DECORATIFS", { rx: 4 }));
    objs.push(mkText(item.subtitle, { x: pad + 56, baseline: ty + 62, width: W - pad * 2 - 84, maxW: W - pad * 2 - 84, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 34, fill: p.a2, name: "Artiste / Tête d'affiche", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad + 56, baseline: ty + 114, width: W - pad * 2 - 84, maxW: W - pad * 2 - 84, fontFamily: "DM Sans", fontWeight: 500, fontSize: 24, fill: p.ink, lineHeight: 1.4, name: "Date et lieu", group: "06_TEXTES" }));
    objs.push(mkText(item.cta, { x: pad + 56, baseline: H - pad - 24, width: W - pad * 2 - 84, maxW: W - pad * 2 - 84, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: p.a1, name: "Billetterie / Contact", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 10. FOOD & GOURMET (Circular dish spotlight, warm framing, delivery CTA) -----------
  if (ar === "food-gourmet") {
    objs.push(radialGlow(W * 0.5, H * 0.45, W * 0.5, p.a1, isLight ? 0.14 : 0.25));
    objs.push(mkRect(0, 0, W, 16, p.a1, "Filet supérieur", "08_ELEMENTS_DECORATIFS"));
    objs.push(...drawBadge(W - pad - 160, pad, 160, 160, item.badge, p.a1, onA1, "circle"));
    objs.push(mkText(item.kicker, { x: pad, baseline: pad + 44, width: W * 0.65, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: p.a1, letterSpacing: 3.5, name: "Enseigne / Type", group: "06_TEXTES" }));
    objs.push(mkText(item.headline, { x: pad, baseline: pad + 132, width: W * 0.72, maxW: W * 0.7, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: Math.round(H * 0.072), fill: p.ink, lineHeight: 0.96, name: "Titre plat / menu", group: "05_TITRES" }));
    // Big circular plate showcase
    const ds = Math.round(Math.min(W * 0.68, H * 0.37));
    const dy = Math.round(H * 0.31);
    objs.push(mkEllipse((W - ds) / 2 - 18, dy - 18, ds + 36, ds + 36, "none", "Anneau assiette", "08_ELEMENTS_DECORATIFS", { stroke: p.a1, strokeWidth: 3, strokeDash: [14, 10], opacity: 0.75 }));
    objs.push(...photoSlot((W - ds) / 2, dy, ds, ds, p, item.slot, { shape: "circle", stroke: p.a1, strokeWidth: 6 }));
    // Menu card
    const my = dy + ds + 44;
    objs.push(mkRect(pad, my, W - pad * 2, H - my - pad, p.sf, "Carte description", "07_FORMES", { rx: 24, stroke: p.a1, strokeWidth: 2 }));
    objs.push(mkText(item.subtitle, { x: pad + 36, baseline: my + 58, width: W - pad * 2 - 72, maxW: W - pad * 2 - 72, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 32, fill: p.a1, align: "center", name: "Sous-titre menu", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad + 36, baseline: my + 114, width: W - pad * 2 - 72, maxW: W - pad * 2 - 72, fontFamily: "DM Sans", fontWeight: 500, fontSize: 25, fill: p.ink, align: "center", lineHeight: 1.5, name: "Plats et prix", group: "06_TEXTES" }));
    objs.push(mkRect(pad + 60, H - pad - 76, W - pad * 2 - 120, 56, p.a1, "Pilule commande", "07_FORMES", { rx: 28 }));
    objs.push(mkText(item.cta, { x: pad + 80, baseline: H - pad - 40, width: W - pad * 2 - 160, maxW: W - pad * 2 - 160, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: onA1, align: "center", name: "Contact commande", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 11. BEAUTY & LUXE (Editorial asymmetric arch + refined serif + services block) -----------
  if (ar === "beauty-luxe") {
    objs.push(radialGlow(W * 0.25, H * 0.25, W * 0.5, p.a1, isLight ? 0.1 : 0.22));
    // Elegant side vertical accent bar
    objs.push(mkRect(0, 0, 24, H, p.a1, "Liseré éditorial", "08_ELEMENTS_DECORATIFS"));
    // Right asymmetric arch photo
    const aw = Math.round(W * 0.52);
    const ah = Math.round(H * 0.54);
    objs.push(...photoSlot(W - pad - aw, pad, aw, ah, p, item.slot, { shape: "arch", stroke: p.a1, strokeWidth: 4 }));
    // Left vertical editorial typography (cleanly separated from arch)
    objs.push(mkText(item.kicker, { x: pad, baseline: pad + 60, width: W * 0.34, maxW: W * 0.34, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: p.a1, letterSpacing: 3.5, name: "En-tête luxe", group: "06_TEXTES" }));
    objs.push(mkRect(pad, pad + 82, 90, 3, p.a1, "Filet luxe", "08_ELEMENTS_DECORATIFS"));
    objs.push(...drawBadge(pad, Math.round(H * 0.17), 160, 46, item.badge, p.a1, onA1, "pill"));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.32), width: W * 0.36, maxW: W * 0.33, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: Math.round(H * 0.056), fill: p.ink, lineHeight: 1.04, name: "Titre beauté", group: "05_TITRES" }));
    // Clean bottom services card overlapping arch base
    const cy = Math.round(H * 0.62);
    objs.push(mkRect(pad, cy, W - pad * 2, H - cy - pad, p.sf, "Carte prestations", "07_FORMES", { rx: 28, stroke: p.a1, strokeWidth: 2 }));
    objs.push(mkText(item.subtitle, { x: pad + 40, baseline: cy + 68, width: W - pad * 2 - 80, maxW: W - pad * 2 - 80, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 34, fill: p.a1, name: "Prestation phare", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad + 40, baseline: cy + 128, width: W - pad * 2 - 80, maxW: W - pad * 2 - 80, fontFamily: "DM Sans", fontWeight: 500, fontSize: 26, fill: p.ink, lineHeight: 1.5, name: "Tarifs et services", group: "06_TEXTES" }));
    objs.push(mkRect(pad + 40, H - pad - 88, W - pad * 2 - 80, 62, p.a1, "Barre réservation", "07_FORMES", { rx: 31 }));
    objs.push(mkText(item.cta, { x: pad + 60, baseline: H - pad - 48, width: W - pad * 2 - 120, maxW: W - pad * 2 - 120, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: onA1, align: "center", name: "Contact RDV", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 12. SOCIAL CREATOR & STORY (Ultra-bold thumb-stopping vertical/square) -----------
  if (ar === "social-creator") {
    objs.push(radialGlow(W * 0.5, H * 0.32, W * 0.55, p.a1, isLight ? 0.14 : 0.36));
    objs.push(mkRect(0, 0, W, Math.round(H * 0.1), p.a1, "Bandeau supérieur story", "07_FORMES"));
    objs.push(mkText(item.kicker, { x: pad, baseline: Math.round(H * 0.062), width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: onA1, align: "center", letterSpacing: 4, name: "Surtitre story", group: "06_TEXTES" }));
    objs.push(...drawBadge(W / 2 - 125, Math.round(H * 0.125), 250, 56, item.badge, p.a2 === p.ink ? p.a1 : p.a2, "#0B0D11", "pill"));
    objs.push(mkText(item.headline, { x: pad, baseline: Math.round(H * 0.24), width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: Math.round(H * (tall ? 0.068 : 0.088)), fill: p.ink, align: "center", lineHeight: 0.94, name: "Accroche story", group: "05_TITRES" }));
    const py = Math.round(H * 0.35);
    const ph = Math.round(H * (tall ? 0.38 : 0.32));
    objs.push(...photoSlot(pad, py, W - pad * 2, ph, p, item.slot, { rx: 32, stroke: p.a1, strokeWidth: 5 }));
    const by = py + ph + 36;
    objs.push(mkText(item.subtitle, { x: pad, baseline: by + 26, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: Math.round(H * 0.028), fill: p.a2 === p.ink ? p.a1 : p.a2, align: "center", name: "Sous-titre story", group: "06_TEXTES" }));
    if (item.meta) objs.push(mkText(item.meta, { x: pad, baseline: by + 84, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "DM Sans", fontWeight: 500, fontSize: Math.max(22, Math.round(H * 0.019)), fill: p.mu, align: "center", lineHeight: 1.4, name: "Détails story", group: "06_TEXTES" }));
    objs.push(mkRect(pad, H - Math.round(H * 0.115), W - pad * 2, Math.max(70, Math.round(H * 0.055)), p.a1, "CTA Story", "07_FORMES", { rx: 44 }));
    objs.push(mkText(item.cta, { x: pad + 24, baseline: H - Math.round(H * 0.079), width: W - pad * 2 - 48, maxW: W - pad * 2 - 48, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.max(20, Math.round(H * 0.018)), fill: onA1, align: "center", name: "Appel à l'action", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 13. EDITORIAL COLLAGE (Asymmetric multi-frame magazine style) -----------
  if (ar === "editorial-collage") {
    objs.push(radialGlow(W * 0.8, H * 0.22, W * 0.48, p.a1, isLight ? 0.1 : 0.24));
    objs.push(dotGrid(pad, Math.round(H * 0.72), 14, 4, 28, 2.5, p.a1, 0.22));
    // Secondary angled accent frame behind main photo
    objs.push(mkRect(pad + 54, Math.round(H * 0.31), W * 0.68, Math.round(H * 0.36), p.a1, "Cadre collage décalé", "08_ELEMENTS_DECORATIFS", { rx: 24, angle: -3, opacity: 0.9 }));
    objs.push(...photoSlot(pad + 20, Math.round(H * 0.30), W * 0.68, Math.round(H * 0.36), p, item.slot, { rx: 24, stroke: p.ink, strokeWidth: 3 }));
    // Floating mini secondary tag card right
    objs.push(...drawBadge(W - pad - 195, Math.round(H * 0.36), 195, 68, item.badge, p.a2 === p.ink ? p.a1 : p.a2, "#0B0D11", "tag", 5));
    // Editorial header
    objs.push(mkText(item.kicker, { x: pad, baseline: pad + 32, width: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: p.a1, letterSpacing: 3.5, name: "Numéro / En-tête", group: "06_TEXTES" }));
    objs.push(mkRect(pad, pad + 52, W - pad * 2, 2, p.ink, "Filet éditorial", "08_ELEMENTS_DECORATIFS", { opacity: 0.2 }));
    objs.push(mkText(item.headline, { x: pad, baseline: pad + 148, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Syne", fontWeight: 800, fontSize: Math.round(H * 0.068), fill: p.ink, lineHeight: 0.96, name: "Titre éditorial", group: "05_TITRES" }));
    // Bottom split meta + CTA
    const by = Math.round(H * 0.72);
    objs.push(mkRect(pad, by, W - pad * 2, H - by - pad, p.sf, "Cartouche bas", "07_FORMES", { rx: 22, stroke: p.a1, strokeWidth: 2 }));
    objs.push(mkText(item.subtitle, { x: pad + 34, baseline: by + 58, width: W - pad * 2 - 68, maxW: W - pad * 2 - 68, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 32, fill: p.a1, name: "Sous-titre", group: "06_TEXTES" }));
    objs.push(mkText(item.meta, { x: pad + 34, baseline: by + 112, width: W - pad * 2 - 68, maxW: W - pad * 2 - 68, fontFamily: "DM Sans", fontWeight: 500, fontSize: 24, fill: p.ink, lineHeight: 1.42, name: "Infos", group: "06_TEXTES" }));
    objs.push(mkText(item.cta, { x: pad + 34, baseline: H - pad - 24, width: W - pad * 2 - 68, maxW: W - pad * 2 - 68, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: p.a1, name: "Contact", group: "10_COORDONNEES" }));
    return objs;
  }

  // ----------- 14. CORPORATE SERVICE & EDU INSTITUTE (Clean architectural grid, roll-up ready) -----------
  objs.push(radialGlow(W * 0.85, H * 0.12, W * 0.5, p.a1, isLight ? 0.1 : 0.25));
  objs.push(mkRect(0, 0, W, Math.round(H * 0.34), isLight ? p.a1 : p.sf, "Bandeau hero corporate", "07_FORMES"));
  objs.push(mkRect(0, Math.round(H * 0.34) - 8, W, 8, p.a2 === p.ink ? p.a1 : p.a2, "Ligne séparation accent", "08_ELEMENTS_DECORATIFS"));
  objs.push(...logoEmblem(pad, pad, 68, isLight ? "#FFFFFF" : p.a1, p.a2));
  objs.push(...drawBadge(W - pad - 180, pad + 6, 180, 52, item.badge, p.a2 === p.ink ? "#FFFFFF" : p.a2, "#0B0D11", "pill"));
  objs.push(mkText(item.kicker, { x: pad, baseline: pad + 114, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: isLight ? "#E2E8F0" : p.a2, letterSpacing: 3, name: "Surtitre organisation", group: "06_TEXTES" }));
  objs.push(mkText(item.headline, { x: pad, baseline: pad + 196, width: W - pad * 2, maxW: W - pad * 2, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: Math.round(H * (tall ? 0.056 : 0.068)), fill: "#FFFFFF", lineHeight: 0.96, name: "Titre principal", group: "05_TITRES" }));

  const py = Math.round(H * 0.38);
  const ph = Math.round(H * (tall ? 0.31 : 0.28));
  objs.push(...photoSlot(pad, py, W - pad * 2, ph, p, item.slot, { rx: 22, stroke: p.a1, strokeWidth: 3 }));

  const cy = py + ph + 32;
  objs.push(mkRect(pad, cy, W - pad * 2, H - cy - pad, p.sf, "Carte services", "07_FORMES", { rx: 22, stroke: isLight ? "#D8DEE9" : p.a1, strokeWidth: 2 }));
  objs.push(mkText(item.subtitle, { x: pad + 34, baseline: cy + 56, width: W - pad * 2 - 68, maxW: W - pad * 2 - 68, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: Math.max(24, Math.round(W * 0.031)), fill: p.a1, name: "Sous-titre", group: "06_TEXTES" }));
  objs.push(mkText(item.meta, { x: pad + 34, baseline: cy + 110, width: W - pad * 2 - 68, maxW: W - pad * 2 - 68, fontFamily: "DM Sans", fontWeight: 500, fontSize: Math.max(20, Math.round(W * 0.023)), fill: p.ink, lineHeight: 1.5, name: "Points clés et tarifs", group: "06_TEXTES" }));
  objs.push(mkRect(pad + 34, H - pad - 82, W - pad * 2 - 68, 60, p.a1, "Bandeau contact", "07_FORMES", { rx: 14 }));
  objs.push(mkText(item.cta, { x: pad + 50, baseline: H - pad - 44, width: W - pad * 2 - 100, maxW: W - pad * 2 - 100, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: Math.max(18, Math.round(W * 0.02)), fill: onA1, align: "center", name: "Coordonnées", group: "10_COORDONNEES" }));
  return objs;
}

const COL_BY_CODE = Object.fromEntries(COLLECTIONS_12.map((c) => [c.code, c]));

async function buildOne(item, idx) {
  const fileKey = `c135-${item.slug}`;
  const col = COL_BY_CODE[item.col];
  const objects = buildDocObjects(item, idx);
  const doc = {
    format: "gratlab",
    version: 1,
    id: fileKey,
    name: item.title,
    category: item.category,
    collectionCode: item.col,
    collectionSlug: col.slug,
    archetype: item.archetype,
    width: item.width,
    height: item.height,
    unit: "px",
    dpi: 300,
    orientation: item.width > item.height ? "landscape" : item.width < item.height ? "portrait" : "square",
    fonts: ["DM Sans", "Bricolage Grotesque", "Space Grotesk", "Syne", "DM Serif Display", "Bebas Neue"],
    pages: [
      {
        id: "p1",
        name: "Page 1",
        background: item.palette.bg,
        objects
      }
    ]
  };

  // Single source of truth: save JSON, then render WebP directly from this exact doc!
  const jsonPath = path.join(TPL_DIR, `${fileKey}.json`);
  fs.writeFileSync(jsonPath, JSON.stringify(doc, null, 2));

  const svg = renderDocToSvg(doc);
  const fullW = Math.min(1000, item.width);
  const fullH = Math.round((item.height * fullW) / item.width);
  const fullBuf = await sharp(Buffer.from(svg))
    .resize(fullW, fullH, { fit: "fill" })
    .webp({ quality: 80 })
    .toBuffer();
  fs.writeFileSync(path.join(OUT_DIR, `${fileKey}.webp`), fullBuf);

  const thumbW = Math.min(480, item.width);
  const thumbH = Math.round((item.height * thumbW) / item.width);
  await sharp(fullBuf)
    .resize(thumbW, thumbH, { fit: "fill" })
    .webp({ quality: 76 })
    .toFile(path.join(OUT_DIR, `${fileKey}-t.webp`));

  return {
    key: fileKey,
    title: item.title,
    description: `${col.h} — ${item.title}. Composition PSD multicalques (dossiers 00_GUIDES à 10_COORDONNEES) entièrement modifiable dans GratLab Studio et exportable en vrai fichier Photoshop .psd. Textes et prix d’exemple à remplacer avant diffusion. ${item.width}×${item.height} px.`,
    category: item.category,
    collectionCode: item.col,
    collectionSlug: col.slug,
    archetype: item.archetype,
    tags: Array.from(new Set([
      "psd", "multicalques", "editable", "benin", "afrique",
      item.col.toLowerCase(),
      ...col.slug.split("-").filter((w) => w.length > 2),
      ...item.slug.split("-").filter((w) => w.length > 2)
    ])).slice(0, 12),
    format: "psd",
    file_path: `/demo/files/${fileKey}.psd`,
    thumb_path: `/demo/thumbs/${fileKey}.webp`,
    width: item.width,
    height: item.height,
    size: Math.round(fullBuf.length * 4.5), // estimation réaliste avant génération PSD à la demande
    color: item.palette.bg,
    layers: objects.length,
    textLayers: objects.filter((o) => o.type === "text").length
  };
}

(async () => {
  fs.mkdirSync(TPL_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const t0 = Date.now();
  const meta = [];
  for (let i = 0; i < ITEMS.length; i++) {
    const m = await buildOne(ITEMS[i], i);
    meta.push(m);
    if ((i + 1) % 25 === 0 || i + 1 === ITEMS.length) {
      console.log(`Generated ${i + 1}/${ITEMS.length} (${Date.now() - t0}ms)`);
    }
  }
  fs.writeFileSync(META_PATH, JSON.stringify(meta, null, 2));
  console.log(`DONE: ${meta.length} templates -> ${META_PATH}`);
})();
