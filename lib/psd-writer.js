"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const opentype = require("opentype.js");
const { writePsdBuffer } = require("ag-psd");

const ROOT = path.join(__dirname, "..");
const PUBLIC_DIR = path.join(ROOT, "public");

const PSD_GROUPS = [
  "00_GUIDES",
  "01_BACKGROUND",
  "02_TEXTURES",
  "03_IMAGES_PRINCIPALES",
  "04_IMAGES_SECONDAIRES",
  "05_TITRES",
  "06_TEXTES",
  "07_FORMES",
  "08_ELEMENTS_DECORATIFS",
  "09_LOGOS",
  "10_COORDONNEES"
];

const PSD_GROUP_SET = new Set(PSD_GROUPS);

const FONT_FILES = {
  "DM Sans|100": "@expo-google-fonts/dm-sans/100Thin/DMSans_100Thin.ttf",
  "DM Sans|200": "@expo-google-fonts/dm-sans/200ExtraLight/DMSans_200ExtraLight.ttf",
  "DM Sans|300": "@expo-google-fonts/dm-sans/300Light/DMSans_300Light.ttf",
  "DM Sans|400": "@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf",
  "DM Sans|500": "@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf",
  "DM Sans|600": "@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf",
  "DM Sans|700": "@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf",
  "DM Sans|800": "@expo-google-fonts/dm-sans/800ExtraBold/DMSans_800ExtraBold.ttf",
  "DM Sans|900": "@expo-google-fonts/dm-sans/900Black/DMSans_900Black.ttf",
  "DM Sans|400|i": "@expo-google-fonts/dm-sans/400Regular_Italic/DMSans_400Regular_Italic.ttf",
  "DM Sans|500|i": "@expo-google-fonts/dm-sans/500Medium_Italic/DMSans_500Medium_Italic.ttf",
  "DM Sans|600|i": "@expo-google-fonts/dm-sans/600SemiBold_Italic/DMSans_600SemiBold_Italic.ttf",
  "DM Sans|700|i": "@expo-google-fonts/dm-sans/700Bold_Italic/DMSans_700Bold_Italic.ttf",
  "Bricolage Grotesque|200": "@expo-google-fonts/bricolage-grotesque/200ExtraLight/BricolageGrotesque_200ExtraLight.ttf",
  "Bricolage Grotesque|300": "@expo-google-fonts/bricolage-grotesque/300Light/BricolageGrotesque_300Light.ttf",
  "Bricolage Grotesque|400": "@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf",
  "Bricolage Grotesque|500": "@expo-google-fonts/bricolage-grotesque/500Medium/BricolageGrotesque_500Medium.ttf",
  "Bricolage Grotesque|600": "@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf",
  "Bricolage Grotesque|700": "@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf",
  "Bricolage Grotesque|800": "@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf",
  "Space Grotesk|300": "@expo-google-fonts/space-grotesk/300Light/SpaceGrotesk_300Light.ttf",
  "Space Grotesk|400": "@expo-google-fonts/space-grotesk/400Regular/SpaceGrotesk_400Regular.ttf",
  "Space Grotesk|500": "@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf",
  "Space Grotesk|600": "@expo-google-fonts/space-grotesk/600SemiBold/SpaceGrotesk_600SemiBold.ttf",
  "Space Grotesk|700": "@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf",
  "Syne|400": "@expo-google-fonts/syne/400Regular/Syne_400Regular.ttf",
  "Syne|500": "@expo-google-fonts/syne/500Medium/Syne_500Medium.ttf",
  "Syne|600": "@expo-google-fonts/syne/600SemiBold/Syne_600SemiBold.ttf",
  "Syne|700": "@expo-google-fonts/syne/700Bold/Syne_700Bold.ttf",
  "Syne|800": "@expo-google-fonts/syne/800ExtraBold/Syne_800ExtraBold.ttf",
  "DM Serif Display|400": "@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf",
  "DM Serif Display|400|i": "@expo-google-fonts/dm-serif-display/400Regular_Italic/DMSerifDisplay_400Regular_Italic.ttf",
  "Bebas Neue|400": "@expo-google-fonts/bebas-neue/400Regular/BebasNeue_400Regular.ttf"
};

const PS_FONT_NAMES = {
  "DM Sans|400": "DMSans-Regular",
  "DM Sans|500": "DMSans-Medium",
  "DM Sans|600": "DMSans-SemiBold",
  "DM Sans|700": "DMSans-Bold",
  "DM Sans|800": "DMSans-ExtraBold",
  "DM Sans|900": "DMSans-Black",
  "Bricolage Grotesque|400": "BricolageGrotesque-Regular",
  "Bricolage Grotesque|500": "BricolageGrotesque-Medium",
  "Bricolage Grotesque|600": "BricolageGrotesque-SemiBold",
  "Bricolage Grotesque|700": "BricolageGrotesque-Bold",
  "Bricolage Grotesque|800": "BricolageGrotesque-ExtraBold",
  "Space Grotesk|400": "SpaceGrotesk-Regular",
  "Space Grotesk|500": "SpaceGrotesk-Medium",
  "Space Grotesk|600": "SpaceGrotesk-SemiBold",
  "Space Grotesk|700": "SpaceGrotesk-Bold",
  "Syne|400": "Syne-Regular",
  "Syne|500": "Syne-Medium",
  "Syne|600": "Syne-SemiBold",
  "Syne|700": "Syne-Bold",
  "Syne|800": "Syne-ExtraBold",
  "DM Serif Display|400": "DMSerifDisplay-Regular",
  "DM Serif Display|400|i": "DMSerifDisplay-Italic",
  "Bebas Neue|400": "BebasNeue-Regular"
};

const AVAILABLE_FONTS = [
  "DM Sans",
  "Bricolage Grotesque",
  "Space Grotesk",
  "Syne",
  "DM Serif Display",
  "Bebas Neue"
];

const fontCache = new Map();

function resolveFontKey(family, weight = 400, italic = false) {
  const fam = AVAILABLE_FONTS.includes(family) ? family : "DM Sans";
  const w = Number(weight) || 400;
  if (italic && FONT_FILES[`${fam}|${w}|i`]) return `${fam}|${w}|i`;
  if (italic && FONT_FILES[`${fam}|400|i`]) return `${fam}|400|i`;
  if (FONT_FILES[`${fam}|${w}`]) return `${fam}|${w}`;
  // Pick closest available weight for this family
  const weights = Object.keys(FONT_FILES)
    .filter((k) => k.startsWith(`${fam}|`) && !k.endsWith("|i"))
    .map((k) => Number(k.split("|")[1]));
  if (weights.length) {
    weights.sort((a, b) => Math.abs(a - w) - Math.abs(b - w));
    return `${fam}|${weights[0]}`;
  }
  return "DM Sans|400";
}

function loadFont(family, weight = 400, italic = false) {
  const key = resolveFontKey(family, weight, italic);
  if (!fontCache.has(key)) {
    const rel = FONT_FILES[key] || FONT_FILES["DM Sans|400"];
    fontCache.set(key, opentype.loadSync(path.join(ROOT, "node_modules", rel)));
  }
  return { font: fontCache.get(key), key };
}

const esc = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function parseHexColor(color, fallback = { r: 0, g: 0, b: 0 }) {
  if (typeof color !== "string") return fallback;
  const s = color.trim();
  const hex = s.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    let h = hex[1];
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16)
    };
  }
  const rgb = s.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
  if (rgb) {
    return {
      r: Math.max(0, Math.min(255, Math.round(Number(rgb[1])))),
      g: Math.max(0, Math.min(255, Math.round(Number(rgb[2])))),
      b: Math.max(0, Math.min(255, Math.round(Number(rgb[3]))))
    };
  }
  return fallback;
}

function buildFillSvg(fill, gidRef, defsArr) {
  if (!fill) return "none";
  if (typeof fill === "string") return esc(fill);
  if (typeof fill === "object" && Array.isArray(fill.stops) && fill.stops.length) {
    const id = `g${++gidRef.n}`;
    if (fill.type === "radial") {
      const cx = fill.cx ?? 50;
      const cy = fill.cy ?? 50;
      const r = fill.r ?? 50;
      const stops = fill.stops
        .map(([off, col, op]) => `<stop offset="${Math.round(off * 1000) / 10}%" stop-color="${esc(col)}"${op != null ? ` stop-opacity="${op}"` : ""}/>`)
        .join("");
      defsArr.push(`<radialGradient id="${id}" cx="${cx}%" cy="${cy}%" r="${r}%">${stops}</radialGradient>`);
    } else {
      const a = ((Number(fill.angle) || 0) * Math.PI) / 180;
      const dx = Math.sin(a);
      const dy = -Math.cos(a);
      const x1 = Math.round((50 - dx * 50) * 10) / 10;
      const y1 = Math.round((50 - dy * 50) * 10) / 10;
      const x2 = Math.round((50 + dx * 50) * 10) / 10;
      const y2 = Math.round((50 + dy * 50) * 10) / 10;
      const stops = fill.stops
        .map(([off, col, op]) => `<stop offset="${Math.round(off * 1000) / 10}%" stop-color="${esc(col)}"${op != null ? ` stop-opacity="${op}"` : ""}/>`)
        .join("");
      defsArr.push(`<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`);
    }
    return `url(#${id})`;
  }
  return "none";
}

function measureTextLines(o) {
  const { font } = loadFont(o.fontFamily, o.fontWeight, o.italic);
  const fontSize = Math.max(6, Number(o.fontSize) || 24);
  const scale = fontSize / font.unitsPerEm;
  const ls = Number(o.letterSpacing) || 0;
  const rawLines = String(o.text || "").replace(/\r\n?/g, "\n").split("\n");
  const lh = fontSize * (Number(o.lineHeight) || 1.15);
  const baseline = Number.isFinite(o.baseline)
    ? o.baseline
    : (Number(o.y) || 0) + fontSize * 1.13 * (1 - 0.222);

  let paths = "";
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const baseX = Number(o.x) || 0;
  const boxW = Math.max(1, Number(o.width) || 400);

  rawLines.forEach((line, idx) => {
    const glyphs = font.stringToGlyphs(line);
    let totalW = 0;
    for (let i = 0; i < glyphs.length; i++) {
      totalW += glyphs[i].advanceWidth * scale + (i < glyphs.length - 1 ? ls : 0);
    }
    let startX = baseX;
    if (o.align === "center") startX = baseX + (boxW - totalW) / 2;
    else if (o.align === "right") startX = baseX + (boxW - totalW);
    const y = baseline + idx * lh;
    let cursor = startX;
    for (let i = 0; i < glyphs.length; i++) {
      const g = glyphs[i];
      const p = g.getPath(cursor, y, fontSize);
      const d = p.toPathData(2);
      if (d) {
        paths += `<path d="${d}" fill="${esc(typeof o.fill === "string" ? o.fill : "#0B0D11")}"/>`;
      }
      const bb = p.getBoundingBox();
      if (Number.isFinite(bb.x1)) {
        minX = Math.min(minX, bb.x1);
        minY = Math.min(minY, bb.y1);
        maxX = Math.max(maxX, bb.x2);
        maxY = Math.max(maxY, bb.y2);
      }
      cursor += g.advanceWidth * scale + (i < glyphs.length - 1 ? ls : 0);
    }
  });

  if (!Number.isFinite(minX)) {
    minX = baseX;
    minY = baseline - fontSize;
    maxX = baseX + boxW;
    maxY = baseline + lh * Math.max(1, rawLines.length);
  }
  return { paths, bbox: { minX, minY, maxX, maxY }, baseline, lh, fontSize, rawLines };
}

async function toPngDataUriFromSource(src) {
  if (!src || typeof src !== "string") return null;
  const trimmed = src.trim();
  const dataMatch = trimmed.match(/^data:image\/(png|jpe?g|webp|svg\+xml);base64,([a-z0-9+/=]+)$/i);
  if (dataMatch) {
    const fmt = dataMatch[1].toLowerCase();
    if (fmt === "webp") {
      try {
        const png = await sharp(Buffer.from(dataMatch[2], "base64")).png().toBuffer();
        return `data:image/png;base64,${png.toString("base64")}`;
      } catch {
        return trimmed;
      }
    }
    return trimmed;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    const allowedPrefixes = ["/studio/", "/showcase/", "/imported/", "/demo/"];
    if (!allowedPrefixes.some((p) => trimmed.startsWith(p))) return null;
    const resolved = path.resolve(PUBLIC_DIR, "." + trimmed);
    if (!resolved.startsWith(PUBLIC_DIR + path.sep)) return null;
    if (!fs.existsSync(resolved)) return null;
    try {
      const ext = path.extname(resolved).toLowerCase();
      if (ext === ".webp") {
        const png = await sharp(resolved).png().toBuffer();
        return `data:image/png;base64,${png.toString("base64")}`;
      }
      const mime = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".svg" ? "image/svg+xml" : "image/png";
      const buf = fs.readFileSync(resolved);
      return `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }
  return null;
}

function cropCacheKey(o) {
  const c = o.crop || null;
  if (!c || (Number(c.zoom || 1) === 1 && Number(c.fx ?? 0.5) === 0.5 && Number(c.fy ?? 0.5) === 0.5)) {
    return o.src || "";
  }
  const fw = Math.max(1, Math.round(Number(o.width) || 1));
  const fh = Math.max(1, Math.round(Number(o.height) || 1));
  const z = Number(c.zoom || 1);
  const fx = Number(c.fx ?? 0.5);
  const fy = Number(c.fy ?? 0.5);
  return `${o.src}|crop:${fw}x${fh}:${z}:${fx}:${fy}`;
}

async function toCroppedPngDataUri(o) {
  const src = o && o.src;
  if (!src || typeof src !== "string") return null;
  const c = o.crop || null;
  if (!c || (Number(c.zoom || 1) === 1 && Number(c.fx ?? 0.5) === 0.5 && Number(c.fy ?? 0.5) === 0.5)) {
    return toPngDataUriFromSource(src);
  }
  const trimmed = src.trim();
  let input = null;
  const dataMatch = trimmed.match(/^data:image\/(png|jpe?g|webp);base64,([a-z0-9+/=]+)$/i);
  if (dataMatch) {
    input = Buffer.from(dataMatch[2], "base64");
  } else if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("..")) {
    const allowedPrefixes = ["/studio/", "/showcase/", "/imported/", "/demo/"];
    if (allowedPrefixes.some((p) => trimmed.startsWith(p))) {
      const resolved = path.resolve(PUBLIC_DIR, "." + trimmed);
      if (resolved.startsWith(PUBLIC_DIR + path.sep) && fs.existsSync(resolved)) {
        input = resolved;
      }
    }
  }
  if (!input) return toPngDataUriFromSource(src);
  try {
    const meta = await sharp(input).metadata();
    const nw = meta.width || 1, nh = meta.height || 1;
    const fw = Math.max(1, Number(o.width) || 1);
    const fh = Math.max(1, Number(o.height) || 1);
    const zoom = Math.max(1, Number(c.zoom) || 1);
    const fx = Math.max(0, Math.min(1, Number(c.fx ?? 0.5)));
    const fy = Math.max(0, Math.min(1, Number(c.fy ?? 0.5)));
    const s = Math.max(fw / nw, fh / nh) * zoom;
    const cw = Math.max(1, Math.min(nw, Math.round(fw / s)));
    const ch = Math.max(1, Math.min(nh, Math.round(fh / s)));
    const left = Math.max(0, Math.min(nw - cw, Math.round((nw - cw) * fx)));
    const top = Math.max(0, Math.min(nh - ch, Math.round((nh - ch) * fy)));
    const png = await sharp(input).extract({ left, top, width: cw, height: ch }).png().toBuffer();
    return `data:image/png;base64,${png.toString("base64")}`;
  } catch {
    return toPngDataUriFromSource(src);
  }
}

async function prepareImageCache(doc, pageIdx = 0) {
  const imageCache = new Map();
  const page = (doc && doc.pages && doc.pages[pageIdx]) || { objects: [] };
  const jobs = new Map();
  for (const o of page.objects || []) {
    if (o && o.type === "image" && o.src) {
      const k = cropCacheKey(o);
      if (!jobs.has(k)) jobs.set(k, o);
    }
  }
  await Promise.all([...jobs.entries()].map(async ([k, o]) => {
    imageCache.set(k, await toCroppedPngDataUri(o));
  }));
  return imageCache;
}

function safeResolveImageUri(src) {
  if (!src || typeof src !== "string") return null;
  if (/^data:image\/(png|jpe?g|webp|svg\+xml);base64,[a-z0-9+/=]+$/i.test(src.trim())) {
    return src.trim();
  }
  // Safe local path only (prevents traversal outside public/)
  if (src.startsWith("/") && !src.startsWith("//") && !src.includes("..")) {
    const allowedPrefixes = ["/studio/", "/showcase/", "/imported/", "/demo/"];
    if (!allowedPrefixes.some((p) => src.startsWith(p))) return null;
    const resolved = path.resolve(PUBLIC_DIR, "." + src);
    if (!resolved.startsWith(PUBLIC_DIR + path.sep)) return null;
    if (!fs.existsSync(resolved)) return null;
    try {
      const ext = path.extname(resolved).toLowerCase();
      const mime = ext === ".png" ? "image/png" : ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : ext === ".svg" ? "image/svg+xml" : "image/webp";
      const buf = fs.readFileSync(resolved);
      return `data:${mime};base64,${buf.toString("base64")}`;
    } catch {
      return null;
    }
  }
  return null;
}

function renderObjectSvg(o, gidRef, defsArr, imageCache) {
  const op = o.opacity == null ? 1 : Math.max(0, Math.min(1, Number(o.opacity)));
  if (o.hidden || o.visible === false || op <= 0) return "";
  const angle = Number(o.angle) || 0;
  const cx = (Number(o.x) || 0) + (Number(o.width) || 0) / 2;
  const cy = (Number(o.y) || 0) + (Number(o.height) || 0) / 2;
  const tf = angle ? ` transform="rotate(${angle} ${cx} ${cy})"` : "";
  const opAttr = op < 1 ? ` opacity="${Math.round(op * 1000) / 1000}"` : "";

  if (o.type === "rect") {
    const fill = buildFillSvg(o.fill, gidRef, defsArr);
    const st = o.stroke && o.strokeWidth ? ` stroke="${esc(o.stroke)}" stroke-width="${Number(o.strokeWidth)}"` : "";
    const dash = Array.isArray(o.strokeDash) && o.strokeDash.length ? ` stroke-dasharray="${o.strokeDash.join(" ")}"` : "";
    const rx = Number(o.rx) || 0;
    return `<g${tf}${opAttr}><rect x="${Number(o.x) || 0}" y="${Number(o.y) || 0}" width="${Math.max(1, Number(o.width) || 1)}" height="${Math.max(1, Number(o.height) || 1)}" rx="${rx}" ry="${rx}" fill="${fill}"${st}${dash}/></g>`;
  }

  if (o.type === "ellipse") {
    const fill = buildFillSvg(o.fill, gidRef, defsArr);
    const st = o.stroke && o.strokeWidth ? ` stroke="${esc(o.stroke)}" stroke-width="${Number(o.strokeWidth)}"` : "";
    const dash = Array.isArray(o.strokeDash) && o.strokeDash.length ? ` stroke-dasharray="${o.strokeDash.join(" ")}"` : "";
    const w = Math.max(1, Number(o.width) || 1);
    const h = Math.max(1, Number(o.height) || 1);
    return `<g${tf}${opAttr}><ellipse cx="${(Number(o.x) || 0) + w / 2}" cy="${(Number(o.y) || 0) + h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fill}"${st}${dash}/></g>`;
  }

  if (o.type === "path" && o.d) {
    const fill = buildFillSvg(o.fill, gidRef, defsArr);
    const st = o.stroke && o.strokeWidth ? ` stroke="${esc(o.stroke)}" stroke-width="${Number(o.strokeWidth)}" stroke-linecap="round" stroke-linejoin="round"` : "";
    const px = Number(o.x) || 0;
    const py = Number(o.y) || 0;
    const sx = o.scaleX == null ? 1 : Number(o.scaleX);
    const sy = o.scaleY == null ? 1 : Number(o.scaleY);
    const innerTf = (px || py || sx !== 1 || sy !== 1) ? ` transform="translate(${px} ${py}) scale(${sx} ${sy})"` : "";
    return `<g${tf}${opAttr}><path d="${esc(o.d)}" fill="${fill}"${st}${innerTf}/></g>`;
  }

  if (o.type === "image") {
    const src = o.src || "";
    const ck = cropCacheKey(o);
    let uri = imageCache ? imageCache.get(ck) : undefined;
    if (uri === undefined && imageCache) {
      uri = imageCache.get(src);
    }
    if (uri === undefined) {
      uri = safeResolveImageUri(src);
      if (imageCache) imageCache.set(ck, uri);
    }
    if (!uri) return "";
    const x = Number(o.x) || 0;
    const y = Number(o.y) || 0;
    const w = Math.max(1, Number(o.width) || 1);
    const h = Math.max(1, Number(o.height) || 1);
    const rx = Number(o.rx) || 0;
    let clip = "";
    if (o.clipShape === "circle" || o.clipShape === "ellipse") {
      const cid = `c${++gidRef.n}`;
      defsArr.push(`<clipPath id="${cid}"><ellipse cx="${x + w / 2}" cy="${y + h / 2}" rx="${w / 2}" ry="${h / 2}"/></clipPath>`);
      clip = ` clip-path="url(#${cid})"`;
    } else if (o.clipShape === "arch") {
      const cid = `c${++gidRef.n}`;
      const r = w / 2;
      defsArr.push(`<clipPath id="${cid}"><path d="M${x},${y + h} L${x},${y + r} A${r},${r} 0 0 1 ${x + w},${y + r} L${x + w},${y + h} Z"/></clipPath>`);
      clip = ` clip-path="url(#${cid})"`;
    } else if (rx > 0) {
      const cid = `c${++gidRef.n}`;
      defsArr.push(`<clipPath id="${cid}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" ry="${rx}"/></clipPath>`);
      clip = ` clip-path="url(#${cid})"`;
    }
    return `<g${tf}${opAttr}${clip}><image href="${uri}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/></g>`;
  }

  if (o.type === "text") {
    const measured = measureTextLines(o);
    if (!measured.paths) return "";
    const tcx = (Number(o.x) || 0) + (Number(o.width) || 400) / 2;
    const tcy = (measured.bbox.minY + measured.bbox.maxY) / 2;
    const textTf = angle ? ` transform="rotate(${angle} ${tcx} ${tcy})"` : "";
    return `<g${textTf}${opAttr}>${measured.paths}</g>`;
  }

  return "";
}

function renderDocToSvg(doc, options = {}) {
  const pageIdx = Math.max(0, Math.min((doc.pages?.length || 1) - 1, Number(options.page) || 0));
  const page = (doc.pages && doc.pages[pageIdx]) || { background: "#FFFFFF", objects: [] };
  const W = Math.max(16, Math.round(Number(doc.width) || Number(page.width) || 1080));
  const H = Math.max(16, Math.round(Number(doc.height) || Number(page.height) || 1080));
  const gidRef = { n: 0 };
  const defsArr = [];
  const imageCache = options.imageCache || new Map();
  let body = `<rect width="${W}" height="${H}" fill="${esc(page.background || "#FFFFFF")}"/>`;
  for (const o of page.objects || []) {
    body += renderObjectSvg(o, gidRef, defsArr, imageCache);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defsArr.join("")}</defs>${body}</svg>`;
}

async function renderDocToSvgAsync(doc, options = {}) {
  const pageIdx = Math.max(0, Math.min((doc.pages?.length || 1) - 1, Number(options.page) || 0));
  const imageCache = options.imageCache || await prepareImageCache(doc, pageIdx);
  return renderDocToSvg(doc, { ...options, page: pageIdx, imageCache });
}

function inferPsdGroup(o, W, H) {
  if (o.group && PSD_GROUP_SET.has(o.group)) return o.group;
  const n = String(o.name || "").toLowerCase();
  if (n.includes("guide") || n.includes("repère") || n.includes("marge")) return "00_GUIDES";
  if (n.includes("logo") || n.includes("emblème") || n.includes("monogramme") || n.includes("marque")) return "09_LOGOS";
  if (n.includes("texture") || n.includes("grain") || n.includes("motif") || n.includes("trame") || n.includes("wax")) return "02_TEXTURES";
  if (o.type === "image") {
    const area = (Number(o.width) || 0) * (Number(o.height) || 0);
    return area >= W * H * 0.25 ? "03_IMAGES_PRINCIPALES" : "04_IMAGES_SECONDAIRES";
  }
  if (o.type === "text") {
    const t = String(o.text || "").toLowerCase();
    if (/(whatsapp|tél|tel|\+229|contact|@|adresse|lieu|cotonou|porto-novo|rsvp|infoline)/.test(n) || /(\+229|@|whatsapp|infoline)/.test(t)) {
      return "10_COORDONNEES";
    }
    if ((Number(o.fontSize) || 0) >= 38 || n.includes("titre") || n.includes("headline") || n.includes("nom")) {
      return "05_TITRES";
    }
    return "06_TEXTES";
  }
  if (n.includes("fond") || n.includes("bg") || n.includes("background") || ((Number(o.width) || 0) >= W * 0.92 && (Number(o.height) || 0) >= H * 0.92)) {
    return "01_BACKGROUND";
  }
  if (n.includes("décor") || n.includes("accent") || n.includes("halo") || n.includes("glow") || n.includes("lueur") || n.includes("ornement") || n.includes("filet") || n.includes("cadre") || n.includes("ligne") || n.includes("étoile")) {
    return "08_ELEMENTS_DECORATIFS";
  }
  return "07_FORMES";
}

function estimateObjectBounds(o, W, H) {
  if (o.type === "text") {
    const m = measureTextLines(o);
    const pad = 12;
    return {
      left: Math.max(0, Math.floor(m.bbox.minX - pad)),
      top: Math.max(0, Math.floor(m.bbox.minY - pad)),
      right: Math.min(W, Math.ceil(m.bbox.maxX + pad)),
      bottom: Math.min(H, Math.ceil(m.bbox.maxY + pad))
    };
  }
  const strokePad = Math.ceil((Number(o.strokeWidth) || 0) + 4);
  const w = Math.max(1, Number(o.width) || W);
  const h = Math.max(1, Number(o.height) || H);
  const x = Number(o.x) || 0;
  const y = Number(o.y) || 0;
  const angle = Math.abs(Number(o.angle) || 0);
  if (angle > 0.1) {
    const diag = Math.ceil(Math.hypot(w, h) / 2) + strokePad;
    const cx = x + w / 2;
    const cy = y + h / 2;
    return {
      left: Math.max(0, Math.floor(cx - diag)),
      top: Math.max(0, Math.floor(cy - diag)),
      right: Math.min(W, Math.ceil(cx + diag)),
      bottom: Math.min(H, Math.ceil(cy + diag))
    };
  }
  return {
    left: Math.max(0, Math.floor(x - strokePad)),
    top: Math.max(0, Math.floor(y - strokePad)),
    right: Math.min(W, Math.ceil(x + w + strokePad)),
    bottom: Math.min(H, Math.ceil(y + h + strokePad))
  };
}

async function svgToImageData(svgStr, width, height) {
  const { data, info } = await sharp(Buffer.from(svgStr))
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return {
    width: info.width,
    height: info.height,
    data: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength)
  };
}

async function rasterizeLayer(o, W, H, imageCache) {
  const bounds = estimateObjectBounds(o, W, H);
  const bw = bounds.right - bounds.left;
  const bh = bounds.bottom - bounds.top;
  if (bw < 1 || bh < 1) return null;

  const gidRef = { n: 0 };
  const defsArr = [];
  const inner = renderObjectSvg({ ...o, opacity: 1 }, gidRef, defsArr, imageCache);
  if (!inner) return null;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${bw}" height="${bh}" viewBox="${bounds.left} ${bounds.top} ${bw} ${bh}"><defs>${defsArr.join("")}</defs>${inner}</svg>`;
  const imageData = await svgToImageData(svg, bw, bh);
  return {
    left: bounds.left,
    top: bounds.top,
    right: bounds.right,
    bottom: bounds.bottom,
    imageData
  };
}

function buildPsdTextMetadata(o) {
  const { key } = loadFont(o.fontFamily, o.fontWeight, o.italic);
  const psName = PS_FONT_NAMES[key] || "DMSans-Regular";
  const fontSize = Math.max(6, Number(o.fontSize) || 24);
  const color = parseHexColor(typeof o.fill === "string" ? o.fill : "#0B0D11");
  const baseline = Number.isFinite(o.baseline)
    ? o.baseline
    : (Number(o.y) || 0) + fontSize * 1.13 * (1 - 0.222);
  const boxW = Math.max(1, Number(o.width) || 400);
  const align = o.align === "center" ? "center" : o.align === "right" ? "right" : "left";
  const tx = align === "center" ? (Number(o.x) || 0) + boxW / 2 : align === "right" ? (Number(o.x) || 0) + boxW : (Number(o.x) || 0);
  const leading = Math.round(fontSize * (Number(o.lineHeight) || 1.15) * 100) / 100;
  const tracking = Math.round(((Number(o.letterSpacing) || 0) / fontSize) * 1000);
  // Photoshop uses \r for paragraph breaks
  const psdStr = String(o.text || "").replace(/\r\n?/g, "\n").replace(/\n/g, "\r");
  return {
    text: psdStr,
    transform: [1, 0, 0, 1, tx, baseline],
    antiAlias: "smooth",
    orientation: "horizontal",
    style: {
      font: { name: psName },
      fontSize,
      leading,
      autoLeading: false,
      tracking,
      fillColor: color,
      fauxBold: Number(o.fontWeight) >= 700 && psName.includes("Regular"),
      fauxItalic: Boolean(o.italic) && !psName.includes("Italic")
    },
    paragraphStyle: {
      justification: align
    }
  };
}

async function buildGuidesLayer(W, H) {
  const m = Math.round(Math.min(W, H) * 0.05);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect x="${m}" y="${m}" width="${W - m * 2}" height="${H - m * 2}" fill="none" stroke="#00B4FF" stroke-width="2" stroke-dasharray="10 8"/>
    <line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="#00B4FF" stroke-width="1.5" stroke-dasharray="8 8"/>
    <line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" stroke="#00B4FF" stroke-width="1.5" stroke-dasharray="8 8"/>
  </svg>`;
  const imageData = await svgToImageData(svg, W, H);
  return {
    name: `Marges de sécurité 5% (${W}x${H}px)`,
    left: 0,
    top: 0,
    right: W,
    bottom: H,
    opacity: 0.55,
    hidden: true,
    protected: { position: true, content: true, transparency: true },
    imageData
  };
}

async function buildPsdBuffer(doc) {
  if (!doc || typeof doc !== "object") throw new Error("Document invalide.");
  const W = Math.max(16, Math.min(4096, Math.round(Number(doc.width) || 1080)));
  const H = Math.max(16, Math.min(4096, Math.round(Number(doc.height) || 1080)));
  const page = (doc.pages && doc.pages[0]) || { background: "#FFFFFF", objects: [] };
  const objects = Array.isArray(page.objects) ? page.objects : [];

  // Bucket layers into Photoshop folder hierarchy
  const buckets = new Map();
  for (const g of PSD_GROUPS) buckets.set(g, []);

  // Always include base canvas background color inside 01_BACKGROUND
  const bgColor = parseHexColor(page.background || "#FFFFFF", { r: 255, g: 255, b: 255 });
  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${esc(page.background || "#FFFFFF")}"/></svg>`;
  buckets.get("01_BACKGROUND").push({
    name: `Fond document (${page.background || "#FFFFFF"})`,
    left: 0,
    top: 0,
    right: W,
    bottom: H,
    opacity: 1,
    imageData: await svgToImageData(bgSvg, W, H)
  });

  const imageCache = await prepareImageCache(doc, 0);
  let textLayerCount = 0;
  let totalLayers = 1;

  for (let i = 0; i < objects.length; i++) {
    const o = objects[i];
    if (!o || typeof o !== "object") continue;
    if (o.hidden || o.visible === false) continue;
    const grp = inferPsdGroup(o, W, H);
    const raster = await rasterizeLayer(o, W, H, imageCache);
    if (!raster) continue;

    const layer = {
      name: String(o.name || `${o.type || "calque"} ${i + 1}`).slice(0, 80),
      left: raster.left,
      top: raster.top,
      right: raster.right,
      bottom: raster.bottom,
      opacity: o.opacity == null ? 1 : Math.max(0, Math.min(1, Number(o.opacity))),
      imageData: raster.imageData
    };
    if (o.locked) {
      layer.protected = { position: true, content: true, transparency: false };
    }
    if (o.type === "text" && o.text) {
      layer.text = buildPsdTextMetadata(o);
      textLayerCount++;
    }
    buckets.get(grp).push(layer);
    totalLayers++;
  }

  // Safe margins guide inside 00_GUIDES (locked + hidden by default so canvas stays clean)
  buckets.get("00_GUIDES").push(await buildGuidesLayer(W, H));

  // Photoshop renders children bottom-to-top: 01_BACKGROUND first, ..., 10_COORDONNEES, 00_GUIDES on top
  const folderOrder = [
    "01_BACKGROUND",
    "02_TEXTURES",
    "03_IMAGES_PRINCIPALES",
    "04_IMAGES_SECONDAIRES",
    "07_FORMES",
    "08_ELEMENTS_DECORATIFS",
    "05_TITRES",
    "06_TEXTES",
    "09_LOGOS",
    "10_COORDONNEES",
    "00_GUIDES"
  ];

  const children = [];
  for (const name of folderOrder) {
    const items = buckets.get(name) || [];
    if (items.length === 0) continue;
    children.push({
      name,
      opened: name !== "00_GUIDES",
      children: items
    });
  }

  // Build crisp full composite imageData for instant preview in Photoshop/Photopea/OS viewers
  const fullSvg = renderDocToSvg({ ...doc, width: W, height: H }, { imageCache });
  const composite = await svgToImageData(fullSvg, W, H);

  const psd = {
    width: W,
    height: H,
    channels: 4,
    bitsPerChannel: 8,
    colorMode: 3, // RGB
    imageData: composite,
    children
  };

  // Use generateThumbnail: false to keep export lean and avoid needing node-canvas
  const buffer = writePsdBuffer(psd, { generateThumbnail: false, invalidateTextLayers: false });
  return {
    buffer,
    meta: {
      width: W,
      height: H,
      bytes: buffer.length,
      folders: children.map((c) => c.name),
      layers: totalLayers,
      textLayers: textLayerCount,
      background: bgColor
    }
  };
}

module.exports = {
  PSD_GROUPS,
  AVAILABLE_FONTS,
  loadFont,
  prepareImageCache,
  renderDocToSvg,
  renderDocToSvgAsync,
  buildPsdBuffer
};
