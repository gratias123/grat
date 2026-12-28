"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { renderDocToSvgAsync, loadFont } = require("../lib/psd-writer");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const SHOW_DIR = path.join(ROOT, "public", "showcase");
const META_OUT = path.join(ROOT, "lib", "catalog-pro53-meta.json");

fs.mkdirSync(TPL_DIR, { recursive: true });
fs.mkdirSync(SHOW_DIR, { recursive: true });

let _seq = 1;
const uid = (p) => `${p}d${(_seq++).toString(36)}`;

function txt(o) {
  const fam = o.fontFamily || "DM Sans";
  const wt = o.fontWeight || 700;
  const it = Boolean(o.italic);
  const fsz = o.fontSize || 32;
  const loaded = loadFont(fam, wt, it);
  const f = loaded.font || loaded;
  const ascRatio = f.unitsPerEm ? f.ascender / f.unitsPerEm : 0.85;
  const baseline = o.baseline != null ? o.baseline : (o.y != null ? Math.round((o.y + fsz * ascRatio) * 100) / 100 : 100);
  const y = o.y != null ? o.y : Math.round((baseline - fsz * ascRatio) * 100) / 100;
  return {
    id: uid("t"), type: "text", name: o.name || "Texte", group: o.group || "06_TEXTES",
    x: o.x || 0, y, baseline, width: o.width || 600, text: String(o.text || ""),
    fontFamily: fam, fontWeight: wt, italic: it, fontSize: fsz,
    fill: o.fill || "#FFFFFF", align: o.align || "left",
    letterSpacing: o.letterSpacing || 0, lineHeight: o.lineHeight || 1.15,
    opacity: o.opacity == null ? 1 : o.opacity, angle: o.angle || 0,
    editable: true, locked: false
  };
}

function rect(o) {
  return {
    id: uid("r"), type: "rect", name: o.name || "Forme", group: o.group || "07_FORMES",
    x: o.x || 0, y: o.y || 0, width: o.width || 100, height: o.height || 100, rx: o.rx || 0,
    fill: o.fill == null ? "#000000" : o.fill, stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0, strokeDash: o.strokeDash || undefined,
    opacity: o.opacity == null ? 1 : o.opacity, angle: o.angle || 0, locked: Boolean(o.locked)
  };
}

function ell(o) {
  return {
    id: uid("e"), type: "ellipse", name: o.name || "Cercle", group: o.group || "07_FORMES",
    x: o.x || 0, y: o.y || 0, width: o.width || 100, height: o.height || 100,
    fill: o.fill == null ? "none" : o.fill, stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0, strokeDash: o.strokeDash || undefined,
    opacity: o.opacity == null ? 1 : o.opacity, angle: o.angle || 0, locked: false
  };
}

function pth(o) {
  return {
    id: uid("p"), type: "path", name: o.name || "Tracé décoratif", group: o.group || "08_ELEMENTS_DECORATIFS",
    x: o.x || 0, y: o.y || 0, width: o.width || 100, height: o.height || 100,
    scaleX: o.scaleX == null ? 1 : o.scaleX, scaleY: o.scaleY == null ? 1 : o.scaleY,
    d: o.d, fill: o.fill == null ? "none" : o.fill, stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0, opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0, locked: false
  };
}

function img(o) {
  return {
    id: uid("i"), type: "image", name: o.name || "Image (remplaçable)", group: o.group || "03_IMAGES_PRINCIPALES",
    x: o.x || 0, y: o.y || 0, width: o.width || 400, height: o.height || 400,
    src: o.src, rx: o.rx || 0, clipShape: o.clipShape || undefined,
    crop: o.crop || { zoom: 1, fx: 0.5, fy: 0.5 },
    opacity: o.opacity == null ? 1 : o.opacity, angle: o.angle || 0,
    replaceable: true, locked: false
  };
}

function normStop(s) {
  if (Array.isArray(s)) return s;
  const off = Number(s.offset) || 0;
  const raw = String(s.color || "#000000").trim();
  const m = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (m) {
    const hex = "#" + [m[1], m[2], m[3]].map((n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, "0")).join("");
    return m[4] != null ? [off, hex, Number(m[4])] : [off, hex];
  }
  return s.opacity != null ? [off, raw, s.opacity] : [off, raw];
}
const linGrad = (angle, stops) => ({ type: "linear", angle, stops: stops.map(normStop) });
const radGrad = (cx, cy, r, stops) => ({ type: "radial", cx, cy, r, stops: stops.map(normStop) });

function phoneIcon(x, y, size, color, group = "10_COORDONNEES") {
  const s = size / 24;
  return pth({
    name: "Icône téléphone", group, x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z",
    fill: color
  });
}

function pinIcon(x, y, size, color, group = "10_COORDONNEES") {
  const s = size / 24;
  return pth({
    name: "Icône lieu", group, x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
    fill: color
  });
}

function calIcon(x, y, size, color, group = "08_ELEMENTS_DECORATIFS") {
  const s = size / 24;
  return pth({
    name: "Icône calendrier", group, x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M19 4h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z",
    fill: color
  });
}

function crossIcon(x, y, size, color, group = "08_ELEMENTS_DECORATIFS") {
  const s = size / 24;
  return pth({
    name: "Croix commémorative", group, x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M10 2h4v7h7v4h-7v9h-4v-9H3V9h7z",
    fill: color
  });
}

function cornerMarks(W, H, pad, len, color, sw = 2) {
  return [
    pth({ name: "Repère HG", group: "00_GUIDES", d: `M${pad},${pad + len} L${pad},${pad} L${pad + len},${pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.6 }),
    pth({ name: "Repère HD", group: "00_GUIDES", d: `M${W - pad - len},${pad} L${W - pad},${pad} L${W - pad},${pad + len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.6 }),
    pth({ name: "Repère BG", group: "00_GUIDES", d: `M${pad},${H - pad - len} L${pad},${H - pad} L${pad + len},${H - pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.6 }),
    pth({ name: "Repère BD", group: "00_GUIDES", d: `M${W - pad - len},${H - pad} L${W - pad},${H - pad} L${W - pad},${H - pad - len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.6 })
  ];
}

function sunburstPaths(cx, cy, r, count, color, opacity = 0.25) {
  const arr = [];
  for (let i = 0; i < count; i++) {
    const a1 = (i * 2 * Math.PI) / count;
    const a2 = a1 + Math.PI / count;
    const x1 = (cx + Math.cos(a1) * r).toFixed(1);
    const y1 = (cy + Math.sin(a1) * r).toFixed(1);
    const x2 = (cx + Math.cos(a2) * r).toFixed(1);
    const y2 = (cy + Math.sin(a2) * r).toFixed(1);
    arr.push(pth({ name: `Rayon ${i + 1}`, group: "02_ARRIERE_PLAN", d: `M${cx},${cy} L${x1},${y1} L${x2},${y2} Z`, fill: color, opacity }));
  }
  return arr;
}

function buildTemplates() {
  const list = [];

  // =========================================================================
  // 36 — FAIRE-PART & CARTE DE REMERCIEMENTS DÉCÈS DOUBLE VOLET
  // =========================================================================
  list.push({
    key: "pro-36-faire-part-remerciements-deuil",
    title: "Faire-part Décès & Remerciements — Double volet",
    description: "Carte de remerciements et hommage funéraire double volet (pli central) : volet gauche céleste avec texte de remerciements et médaillon portrait N&B, volet droit avec grand portrait du défunt, croix dorée, nom et médaillon âge. 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "deces-hommages-funerailles", collectionCode: "B",
    styleTag: "Solennel & Respectueux", sector: "Décès & Hommages", designType: "Faire-part",
    dominantColor: "#0EA5E9", eventType: "Obsèques & Remerciements", clientType: "Familles & Imprimeurs",
    tags: ["deces", "obseques", "remerciements", "hommage", "faire-part", "funerailles", "double-volet", "editable", "psd"],
    color: "#E0F2FE", width: 1600, height: 1130,
    doc: {
      format: "gratlab", version: 1, name: "Faire-part Décès & Remerciements — Double volet",
      pages: [{ name: "Page 1", width: 1600, height: 1130, background: "#E0F2FE", objects: [
        // Left panel sky + sunburst
        rect({ name: "Fond volet gauche ciel", group: "01_FOND", x: 0, y: 0, width: 800, height: 1130, fill: linGrad(180, [{ offset: 0, color: "#BAE6FD" }, { offset: 0.55, color: "#E0F2FE" }, { offset: 1, color: "#F0F9FF" }]) }),
        ...sunburstPaths(400, 565, 900, 18, "#FFFFFF", 0.36),
        // Right panel photo + frame
        rect({ name: "Fond volet droit", group: "01_FOND", x: 800, y: 0, width: 800, height: 1130, fill: linGrad(180, [{ offset: 0, color: "#0369A1" }, { offset: 1, color: "#0C4A6E" }]) }),
        img({ name: "Portrait couleur principal (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 800, y: 0, width: 800, height: 920, src: "/studio/img/pro-elder-portrait.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.25 } }),
        rect({ name: "Voile bleu haut droit", group: "02_ARRIERE_PLAN", x: 800, y: 0, width: 800, height: 220, fill: linGrad(180, [{ offset: 0, color: "rgba(3,105,161,0.68)" }, { offset: 1, color: "rgba(3,105,161,0)" }]) }),
        // Pli central
        rect({ name: "Ligne pli central", group: "00_GUIDES", x: 799, y: 0, width: 2, height: 1130, fill: "#0284C7", opacity: 0.35 }),
        // Left border card
        rect({ name: "Cadre fin volet gauche", group: "08_ELEMENTS_DECORATIFS", x: 34, y: 34, width: 732, height: 1062, rx: 14, fill: "none", stroke: "#0284C7", strokeWidth: 2, opacity: 0.35 }),
        // Left copy
        txt({ name: "Titre Remerciements", group: "05_TITRES", x: 64, y: 86, width: 672, text: "Remerciements", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 78, fill: "#991B1B", align: "center" }),
        rect({ name: "Filet titre gauche", group: "08_ELEMENTS_DECORATIFS", x: 260, y: 186, width: 280, height: 3, fill: "#B45309" }),
        txt({ name: "Message famille", group: "06_TEXTES", x: 82, y: 224, width: 636, text: "Les familles éplorées, les enfants et proches,\ntrès sensibles aux nombreuses marques de sympathie\net d’affection que vous leur avez témoignées à travers\nvos visites, prières, soutiens et dons, vous expriment\nleur profonde gratitude et prient le Tout-Puissant\nde vous le rendre au centuple.", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 26, fill: "#0C4A6E", align: "center", lineHeight: 1.5 }),
        // B&W Oval medallion
        ell({ name: "Cadre ovale médaillon N&B", group: "07_FORMES", x: 406, y: 540, width: 316, height: 378, fill: "#FFFFFF", stroke: "#0369A1", strokeWidth: 6 }),
        img({ name: "Portrait N&B souvenir (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 416, y: 550, width: 296, height: 358, src: "/studio/img/pro-elder-bw.webp", rx: 150, crop: { zoom: 1.05, fx: 0.5, fy: 0.25 } }),
        // Left deceased details
        txt({ name: "Nom volet gauche", group: "05_TITRES", x: 74, y: 590, width: 310, text: "[PRÉNOM\n& NOM]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 40, fill: "#1E3A8A", align: "center", lineHeight: 1.1 }),
        txt({ name: "Profession / Titre", group: "06_TEXTES", x: 66, y: 702, width: 326, text: "([Profession / Qualité])", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#047857", align: "center" }),
        txt({ name: "Date rappel à Dieu", group: "06_TEXTES", x: 66, y: 760, width: 326, text: "Rappelé à Dieu le\n[XX Mois 20XX]\ndans sa [XXe] année", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 22, fill: "#0F172A", align: "center", lineHeight: 1.38 }),
        rect({ name: "Séparateur bas gauche", group: "08_ELEMENTS_DECORATIFS", x: 180, y: 954, width: 440, height: 2, fill: "#0284C7", opacity: 0.35 }),
        txt({ name: "Bénédiction finale", group: "06_TEXTES", x: 72, y: 976, width: 656, text: "Puisse l’Éternel vous bénir\net vous combler de paix.", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 32, fill: "#991B1B", align: "center", lineHeight: 1.28 }),
        // Right side top title & cross
        txt({ name: "En mémoire de", group: "05_TITRES", x: 822, y: 58, width: 616, text: "En Mémoire de :", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 56, fill: "#FFFFFF", align: "left" }),
        crossIcon(1490, 56, 68, "#FDE68A", "08_ELEMENTS_DECORATIFS"),
        // Right side bottom band
        rect({ name: "Bandeau nom bas droit", group: "07_FORMES", x: 800, y: 912, width: 800, height: 218, fill: "#FFFFFF" }),
        rect({ name: "Filet or bandeau", group: "08_ELEMENTS_DECORATIFS", x: 800, y: 912, width: 800, height: 6, fill: "#D97706" }),
        txt({ name: "Nom principal droit", group: "05_TITRES", x: 836, y: 940, width: 575, text: "[PRÉNOM & NOM DU DÉFUNT]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 38, fill: "#1E3A8A", lineHeight: 1.08 }),
        txt({ name: "Qualité bas droit", group: "06_TEXTES", x: 836, y: 998, width: 575, text: "([Profession / Patriarche / Ancien])", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#047857" }),
        txt({ name: "Date décès bas droit", group: "06_TEXTES", x: 836, y: 1034, width: 575, text: "Rappelé à Dieu le [XX Mois 20XX]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#334155" }),
        txt({ name: "Champ destinataire", group: "10_COORDONNEES", x: 836, y: 1076, width: 575, text: "M. & Mme ........................................................", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 21, fill: "#475569" }),
        // Age medallion
        ell({ name: "Médaillon âge extérieur", group: "07_FORMES", x: 1418, y: 938, width: 152, height: 152, fill: "#FFFBEB", stroke: "#B45309", strokeWidth: 8 }),
        ell({ name: "Médaillon âge anneau", group: "08_ELEMENTS_DECORATIFS", x: 1432, y: 952, width: 124, height: 124, fill: "none", stroke: "#0C4A6E", strokeWidth: 2 }),
        txt({ name: "Âge chiffre", group: "05_TITRES", x: 1418, y: 966, width: 152, text: "[88]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 52, fill: "#0F172A", align: "center" }),
        txt({ name: "Âge libellé", group: "06_TEXTES", x: 1418, y: 1028, width: 152, text: "ANS", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#B45309", align: "center", letterSpacing: 2 })
      ] }]
    }
  });

  // =========================================================================
  // 37 — CÉLÉBRATION DE VIE & PLAN D'ITINÉRAIRE VECTORIEL (DOUBLE VOLET)
  // =========================================================================
  list.push({
    key: "pro-37-faire-part-celebration-vie-itineraire",
    title: "Célébration de Vie & Plan d’Itinéraire — Or",
    description: "Faire-part funéraire double volet blanc & or : volet gauche avec plan d’itinéraire vectoriel 100 % modifiable (axes, flèches, repères, lieu du deuil) et volet droit avec portrait couronné d’or, ruban dates et verset biblique.",
    category: "Print & papeterie", collectionSlug: "deces-hommages-funerailles", collectionCode: "B",
    styleTag: "Prestige Ivoire & Or", sector: "Décès & Hommages", designType: "Faire-part",
    dominantColor: "#B45309", eventType: "Célébration de vie & Obsèques", clientType: "Familles & Agences funéraires",
    tags: ["deces", "celebration", "itineraire", "plan", "hommage", "patriarche", "or", "double-volet", "editable", "psd"],
    color: "#FFFFFF", width: 1600, height: 1130,
    doc: {
      format: "gratlab", version: 1, name: "Célébration de Vie & Plan d’Itinéraire — Or",
      pages: [{ name: "Page 1", width: 1600, height: 1130, background: "#FCFBF7", objects: [
        rect({ name: "Fond ivoire lumineux", group: "01_FOND", x: 0, y: 0, width: 1600, height: 1130, fill: linGrad(180, [{ offset: 0, color: "#FFFFFF" }, { offset: 1, color: "#F7F3E8" }]) }),
        rect({ name: "Pli central", group: "00_GUIDES", x: 799, y: 0, width: 2, height: 1130, fill: "#D4AF37", opacity: 0.4 }),
        // Ornate frames both panels
        rect({ name: "Cadre or gauche", group: "08_ELEMENTS_DECORATIFS", x: 40, y: 40, width: 720, height: 1050, rx: 4, fill: "none", stroke: "#C99A2E", strokeWidth: 3 }),
        rect({ name: "Cadre fin gauche", group: "08_ELEMENTS_DECORATIFS", x: 52, y: 52, width: 696, height: 1026, rx: 2, fill: "none", stroke: "#C99A2E", strokeWidth: 1, opacity: 0.55 }),
        rect({ name: "Cadre or droit", group: "08_ELEMENTS_DECORATIFS", x: 840, y: 40, width: 720, height: 1050, rx: 4, fill: "none", stroke: "#C99A2E", strokeWidth: 3 }),
        rect({ name: "Cadre fin droit", group: "08_ELEMENTS_DECORATIFS", x: 852, y: 52, width: 696, height: 1026, rx: 2, fill: "none", stroke: "#C99A2E", strokeWidth: 1, opacity: 0.55 }),
        // LEFT PANEL — 100% EDITABLE VECTOR ITINERARY MAP
        txt({ name: "Titre itinéraire", group: "05_TITRES", x: 80, y: 92, width: 640, text: "ITINÉRAIRE POUR\n[QUARTIER / VILLE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 38, fill: "#B45309", align: "center", letterSpacing: 1.5, lineHeight: 1.15 }),
        rect({ name: "Filet sous itinéraire", group: "08_ELEMENTS_DECORATIFS", x: 260, y: 196, width: 280, height: 2, fill: "#C99A2E" }),
        // Road corridors
        rect({ name: "Axe vertical droit", group: "07_FORMES", x: 560, y: 240, width: 92, height: 590, fill: "#FFFFFF", stroke: "#334155", strokeWidth: 3 }),
        rect({ name: "Axe horizontal principal", group: "07_FORMES", x: 96, y: 800, width: 556, height: 82, fill: "#FFFFFF", stroke: "#334155", strokeWidth: 3 }),
        rect({ name: "Axe vertical gauche", group: "07_FORMES", x: 162, y: 370, width: 84, height: 434, fill: "#FFFFFF", stroke: "#334155", strokeWidth: 3 }),
        rect({ name: "Voie secondaire accès", group: "07_FORMES", x: 320, y: 470, width: 70, height: 334, fill: "#FFFFFF", stroke: "#334155", strokeWidth: 3 }),
        rect({ name: "Bretelle liaison", group: "07_FORMES", x: 388, y: 650, width: 174, height: 54, fill: "#FFFFFF", stroke: "#334155", strokeWidth: 3 }),
        // Clean joint covers
        rect({ name: "Raccord axe bas gauche", group: "07_FORMES", x: 165, y: 786, width: 78, height: 24, fill: "#FFFFFF" }),
        rect({ name: "Raccord axe bas centre", group: "07_FORMES", x: 323, y: 786, width: 64, height: 24, fill: "#FFFFFF" }),
        rect({ name: "Raccord axe bas droit", group: "07_FORMES", x: 563, y: 786, width: 86, height: 24, fill: "#FFFFFF" }),
        rect({ name: "Raccord bretelle G", group: "07_FORMES", x: 380, y: 653, width: 22, height: 48, fill: "#FFFFFF" }),
        rect({ name: "Raccord bretelle D", group: "07_FORMES", x: 548, y: 653, width: 22, height: 48, fill: "#FFFFFF" }),
        // Dashed road direction lines
        pth({ name: "Flèches itinéraire", group: "08_ELEMENTS_DECORATIFS", d: "M606,270 L606,840 M606,840 L204,840 M204,840 L204,678 M355,800 L355,500", fill: "none", stroke: "#B45309", strokeWidth: 4, opacity: 0.75 }),
        // Bridge hatching
        rect({ name: "Pont repère", group: "07_FORMES", x: 554, y: 420, width: 104, height: 20, fill: "#FEF3C7", stroke: "#B45309", strokeWidth: 2 }),
        txt({ name: "Label pont", group: "06_TEXTES", x: 424, y: 418, width: 124, text: "[PONT / AXE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 13, fill: "#475569", align: "right" }),
        // Map landmarks
        txt({ name: "Venant du nord", group: "06_TEXTES", x: 556, y: 274, width: 100, text: "Venant du\n[Rond-point]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 14, fill: "#1E293B", align: "center", lineHeight: 1.25 }),
        txt({ name: "Grand axe", group: "06_TEXTES", x: 556, y: 510, width: 100, text: "[Avenue\nprincipale]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 14, fill: "#1E293B", align: "center", lineHeight: 1.25 }),
        txt({ name: "Venant Ouest", group: "06_TEXTES", x: 98, y: 822, width: 120, text: "[Venant Ouest]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 13, fill: "#1E293B", align: "center" }),
        txt({ name: "Repère marché", group: "06_TEXTES", x: 266, y: 822, width: 220, text: "[MARCHÉ / CARREFOUR]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 14, fill: "#0F172A", align: "center" }),
        txt({ name: "Repère station", group: "06_TEXTES", x: 230, y: 690, width: 120, text: "[Station\nservice]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 13, fill: "#475569", align: "center", lineHeight: 1.2 }),
        rect({ name: "Badge gare", group: "07_FORMES", x: 256, y: 904, width: 288, height: 48, rx: 10, fill: "#FEF3C7", stroke: "#C99A2E", strokeWidth: 2 }),
        txt({ name: "Texte repère final", group: "06_TEXTES", x: 256, y: 916, width: 288, text: "[GARE / ÉGLISE / REPÈRE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#78350F", align: "center" }),
        // Pin at venue
        ell({ name: "Halo lieu deuil", group: "08_ELEMENTS_DECORATIFS", x: 300, y: 312, width: 110, height: 110, fill: "rgba(180,83,9,0.12)" }),
        pinIcon(316, 326, 78, "#0F172A", "10_COORDONNEES"),
        txt({ name: "Label lieu deuil", group: "05_TITRES", x: 235, y: 260, width: 240, text: "LIEU DU DEUIL\n[DOMICILE FAMILIAL]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#991B1B", align: "center", lineHeight: 1.18 }),
        txt({ name: "Contact guidage", group: "10_COORDONNEES", x: 88, y: 988, width: 624, text: "INFO & GUIDAGE : +229 XX XX XX XX  •  +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#334155", align: "center" }),
        // RIGHT PANEL — CELEBRATION OF LIFE
        txt({ name: "Sur-titre", group: "06_TEXTES", x: 880, y: 98, width: 640, text: "Célébration de vie", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 42, fill: "#334155", align: "center" }),
        txt({ name: "Qualité patriarche", group: "06_TEXTES", x: 880, y: 158, width: 640, text: "— DU PATRIARCHE —", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 24, fill: "#B45309", align: "center", letterSpacing: 2.5 }),
        txt({ name: "Nom patriarche", group: "05_TITRES", x: 874, y: 200, width: 652, text: "[PRÉNOM & NOM]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 54, fill: "#0F172A", align: "center", letterSpacing: 0.5 }),
        txt({ name: "Surnom affectueux", group: "06_TEXTES", x: 880, y: 270, width: 640, text: "(Dit [Surnom / Papa / Grand-père])", fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#475569", align: "center" }),
        // Golden laurel circle around portrait
        ell({ name: "Couronne dorée ext", group: "08_ELEMENTS_DECORATIFS", x: 1004, y: 332, width: 392, height: 392, fill: "none", stroke: "#C99A2E", strokeWidth: 10, strokeDash: [18, 10] }),
        ell({ name: "Cadre or portrait", group: "07_FORMES", x: 1022, y: 350, width: 356, height: 356, fill: "#FFFFFF", stroke: "#B45309", strokeWidth: 5 }),
        img({ name: "Portrait patriarche (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 1030, y: 358, width: 340, height: 340, src: "/studio/img/pro-elder-portrait.webp", clipShape: "circle", crop: { zoom: 1.15, fx: 0.5, fy: 0.2 } }),
        // Gold ribbon years
        rect({ name: "Ruban or années", group: "07_FORMES", x: 1000, y: 696, width: 400, height: 82, rx: 10, fill: linGrad(90, [{ offset: 0, color: "#92400E" }, { offset: 0.3, color: "#F59E0B" }, { offset: 0.5, color: "#FEF08A" }, { offset: 0.7, color: "#D97706" }, { offset: 1, color: "#92400E" }]) }),
        txt({ name: "Dates naissance décès", group: "05_TITRES", x: 1000, y: 710, width: 400, text: "[19XX – 20XX]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 44, fill: "#1C1917", align: "center", letterSpacing: 2 }),
        // Verse
        txt({ name: "Verset biblique", group: "06_TEXTES", x: 890, y: 834, width: 620, text: "« J’ai combattu le bon combat,\nj’ai achevé la course,\nj’ai gardé la foi. »", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 34, fill: "#0F172A", align: "center", lineHeight: 1.32 }),
        rect({ name: "Filet référence", group: "08_ELEMENTS_DECORATIFS", x: 1040, y: 988, width: 320, height: 2, fill: "#C99A2E" }),
        txt({ name: "Référence verset", group: "06_TEXTES", x: 890, y: 1004, width: 620, text: "2 TIMOTHÉE 4 : 7", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#B45309", align: "center", letterSpacing: 3 })
      ] }]
    }
  });

  // =========================================================================
  // 38 — AFFICHE FORMATION DESIGN & RETOUCHE PHOTO MOBILE (BLEU ÉLECTRIQUE)
  // =========================================================================
  list.push({
    key: "pro-38-affiche-formation-design-mobile",
    title: "Formation Design & Retouche Mobile — Bleu",
    description: "Affiche de formation pratique (retouche photo, graphisme mobile, création de contenu) : fond bleu électrique, portrait formateur, deux cartes verre dépoli Contenus & Bonus, date/heure et bandeau prix barré / promo.",
    category: "Réseaux sociaux", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Tech & Formation", sector: "Éducation & Formation", designType: "Flyer",
    dominantColor: "#1D4ED8", eventType: "Formation en ligne", clientType: "Formateurs & Créateurs",
    tags: ["formation", "design", "retouche", "mobile", "atelier", "graphisme", "promo", "bleu", "editable", "psd"],
    color: "#0A2472", width: 1080, height: 1080,
    doc: {
      format: "gratlab", version: 1, name: "Formation Design & Retouche Mobile — Bleu",
      pages: [{ name: "Page 1", width: 1080, height: 1080, background: "#0A2472", objects: [
        rect({ name: "Fond bleu électrique", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1080, fill: linGrad(145, [{ offset: 0, color: "#0B1F65" }, { offset: 0.45, color: "#1D4ED8" }, { offset: 1, color: "#091338" }]) }),
        ell({ name: "Lueur cyan formateur", group: "02_ARRIERE_PLAN", x: 460, y: 120, width: 620, height: 620, fill: radGrad(0.5, 0.5, 0.5, [{ offset: 0, color: "rgba(56,189,248,0.45)" }, { offset: 1, color: "rgba(56,189,248,0)" }]) }),
        img({ name: "Portrait formateur (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 498, y: 80, width: 582, height: 830, src: "/studio/img/pro-tech-trainer.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.15 } }),
        rect({ name: "Fondu gauche photo", group: "02_ARRIERE_PLAN", x: 488, y: 80, width: 190, height: 830, fill: linGrad(90, [{ offset: 0, color: "#1336A3" }, { offset: 1, color: "rgba(19,54,163,0)" }]) }),
        rect({ name: "Vague sombre bas", group: "02_ARRIERE_PLAN", x: 0, y: 830, width: 1080, height: 250, fill: linGrad(180, [{ offset: 0, color: "rgba(9,19,56,0)" }, { offset: 0.35, color: "#091338" }, { offset: 1, color: "#050A1F" }]) }),
        // Top header
        txt({ name: "Nom académie", group: "09_LOGOS", x: 56, y: 44, width: 968, text: "[VOTRE STUDIO / ACADÉMIE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#BFDBFE", align: "center", letterSpacing: 6 }),
        txt({ name: "Sur-titre script", group: "05_TITRES", x: 56, y: 80, width: 470, text: "Maîtrise", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 52, fill: "#93C5FD", align: "center" }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 52, y: 146, width: 480, text: "DESIGN &\nRETOUCHE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 108, fill: "#FFFFFF", align: "center", lineHeight: 0.92, letterSpacing: 3 }),
        rect({ name: "Badge PRO", group: "07_FORMES", x: 422, y: 88, width: 72, height: 34, rx: 8, fill: "#EF4444" }),
        txt({ name: "Texte PRO", group: "06_TEXTES", x: 422, y: 94, width: 72, text: "PRO", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 17, fill: "#FFFFFF", align: "center", letterSpacing: 1 }),
        txt({ name: "Promesse formation", group: "06_TEXTES", x: 52, y: 356, width: 480, text: "Transforme tes visuels sur mobile", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#E0F2FE", align: "center" }),
        // Glass card 1: Contenus
        rect({ name: "Carte verre Contenus", group: "07_FORMES", x: 52, y: 424, width: 468, height: 224, rx: 22, fill: "rgba(30,58,138,0.62)", stroke: "#93C5FD", strokeWidth: 2 }),
        rect({ name: "Badge Contenus", group: "07_FORMES", x: 78, y: 404, width: 176, height: 42, rx: 8, fill: "#FFFFFF" }),
        txt({ name: "Label Contenus", group: "06_TEXTES", x: 78, y: 412, width: 176, text: "Contenus :", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#0B1F65", align: "center" }),
        txt({ name: "Liste contenus", group: "06_TEXTES", x: 82, y: 466, width: 408, text: "• Retouche photo & colorimétrie\n• Jeux de lumière sur affiches\n• Étalonnage pro & export HD", fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#F8FAFC", lineHeight: 1.7 }),
        // Glass card 2: Bonus
        rect({ name: "Carte verre Bonus", group: "07_FORMES", x: 52, y: 696, width: 468, height: 224, rx: 22, fill: "rgba(30,58,138,0.62)", stroke: "#93C5FD", strokeWidth: 2 }),
        rect({ name: "Badge Bonus", group: "07_FORMES", x: 78, y: 676, width: 148, height: 42, rx: 8, fill: "#FFFFFF" }),
        txt({ name: "Label Bonus", group: "06_TEXTES", x: 78, y: 684, width: 148, text: "Bonus :", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#0B1F65", align: "center" }),
        txt({ name: "Liste bonus", group: "06_TEXTES", x: 82, y: 738, width: 408, text: "• Pack de 10 polices de titre\n• Modèles PSD modifiables inclus\n• Tutoriel vidéo complet pas à pas", fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#F8FAFC", lineHeight: 1.7 }),
        // Date & time right bottom pill for crisp contrast
        rect({ name: "Pastille date heure", group: "07_FORMES", x: 556, y: 788, width: 492, height: 132, rx: 20, fill: "rgba(5,10,31,0.86)", stroke: "#60A5FA", strokeWidth: 2 }),
        calIcon(588, 822, 58, "#93C5FD", "08_ELEMENTS_DECORATIFS"),
        txt({ name: "Date atelier", group: "10_COORDONNEES", x: 668, y: 806, width: 120, text: "[XX]\n[Mois]\n2026", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#FFFFFF", lineHeight: 1.15 }),
        rect({ name: "Séparateur date heure", group: "08_ELEMENTS_DECORATIFS", x: 792, y: 812, width: 3, height: 84, fill: "#60A5FA" }),
        txt({ name: "Heure atelier", group: "10_COORDONNEES", x: 814, y: 806, width: 214, text: "[20H00]\n(Heure locale\nBénin / GMT+1)", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#DBEAFE", lineHeight: 1.25 }),
        // Bottom pricing bar
        rect({ name: "Barre tarif", group: "10_COORDONNEES", x: 0, y: 970, width: 1080, height: 110, fill: "#020617" }),
        txt({ name: "Label accès", group: "10_COORDONNEES", x: 46, y: 1004, width: 132, text: "Accès :", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 30, fill: "#FFFFFF" }),
        rect({ name: "Badge ancien prix", group: "07_FORMES", x: 184, y: 992, width: 204, height: 64, rx: 10, fill: "#DC2626" }),
        txt({ name: "Ancien prix", group: "10_COORDONNEES", x: 184, y: 1006, width: 204, text: "[X XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#FFFFFF", align: "center" }),
        pth({ name: "Barrure prix", group: "08_ELEMENTS_DECORATIFS", d: "M196,1046 L376,1002", fill: "none", stroke: "#0F172A", strokeWidth: 4 }),
        rect({ name: "Badge prix promo", group: "07_FORMES", x: 404, y: 992, width: 214, height: 64, rx: 10, fill: "#16A34A" }),
        txt({ name: "Prix promo", group: "10_COORDONNEES", x: 404, y: 1006, width: 214, text: "[XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 800, fontSize: 28, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Mention accès", group: "10_COORDONNEES", x: 636, y: 1006, width: 410, text: "Accès immédiat • +229 XX XX XX XX", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#E2E8F0", align: "right" })
      ] }]
    }
  });

  // =========================================================================
  // 39 — (GRILLE 1/9) VEILLÉE PROPHÉTIQUE MAGENTA
  // =========================================================================
  list.push({
    key: "pro-39-affiche-veillee-prophetique-magenta",
    title: "Affiche Veillée & Soirée de Prière — Magenta",
    description: "Affiche dynamique d’événement religieux / veillée de prière : lumières magenta et pourpre, portrait orateur, écusson thème rouge, date et bandeaux horaires multi-pays. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "eglises-communications-religieuses", collectionCode: "C",
    styleTag: "Éclat Magenta & Scène", sector: "Églises & Spiritualité", designType: "Affiche",
    dominantColor: "#86198F", eventType: "Veillée de prière", clientType: "Églises & Ministères",
    tags: ["eglise", "veillee", "priere", "magenta", "conference", "pasteur", "culte", "editable", "psd"],
    color: "#2E1065", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Veillée & Soirée de Prière — Magenta",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#1B0628", objects: [
        rect({ name: "Fond magenta profond", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(160, [{ offset: 0, color: "#4A044E" }, { offset: 0.45, color: "#9D174D" }, { offset: 1, color: "#1A0524" }]) }),
        ell({ name: "Projecteur rose haut", group: "02_ARRIERE_PLAN", x: 180, y: -120, width: 760, height: 680, fill: radGrad(0.5, 0.5, 0.5, [{ offset: 0, color: "rgba(232,121,249,0.42)" }, { offset: 1, color: "rgba(232,121,249,0)" }]) }),
        img({ name: "Portrait orateur (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 540, y: 468, width: 492, height: 690, src: "/studio/img/pro-pastor-speaker.webp", rx: 28, crop: { zoom: 1.0, fx: 0.5, fy: 0.14 } }),
        rect({ name: "Cadre orateur", group: "08_ELEMENTS_DECORATIFS", x: 540, y: 468, width: 492, height: 690, rx: 28, fill: "none", stroke: "#E879F9", strokeWidth: 3 }),
        txt({ name: "Nom ministère", group: "09_LOGOS", x: 64, y: 54, width: 952, text: "[NOM DE L’ÉGLISE / MINISTÈRE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#F5D0FE", align: "center", letterSpacing: 4 }),
        txt({ name: "Mention présente", group: "06_TEXTES", x: 64, y: 102, width: 952, text: "PRÉSENTE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FDE68A", align: "center", letterSpacing: 5 }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 54, y: 144, width: 972, text: "GRANDE VEILLÉE\nDE GRÂCE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 132, fill: "#FFFFFF", align: "center", lineHeight: 0.9, letterSpacing: 3 }),
        txt({ name: "Sous-titre événement", group: "06_TEXTES", x: 64, y: 392, width: 952, text: "UNE NUIT D’IMPACT, DE LOUANGE & DE RESTAURATION", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#FDE047", align: "center", letterSpacing: 2 }),
        // Theme shield card
        rect({ name: "Écusson thème ombre", group: "07_FORMES", x: 64, y: 492, width: 454, height: 280, rx: 30, fill: "#701A75", opacity: 0.8 }),
        rect({ name: "Écusson thème rouge", group: "07_FORMES", x: 54, y: 482, width: 454, height: 280, rx: 30, fill: linGrad(135, [{ offset: 0, color: "#DC2626" }, { offset: 1, color: "#991B1B" }]), stroke: "#FDE047", strokeWidth: 5 }),
        txt({ name: "Label thème", group: "06_TEXTES", x: 84, y: 514, width: 394, text: "THÈME", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#FDE68A", align: "center", letterSpacing: 5 }),
        txt({ name: "Titre du thème", group: "05_TITRES", x: 78, y: 556, width: 406, text: "NOUVEAU\nDÉPART", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 78, fill: "#FFFFFF", align: "center", lineHeight: 0.94, letterSpacing: 2 }),
        txt({ name: "Verset thème", group: "06_TEXTES", x: 84, y: 710, width: 394, text: "([Livre X : XX])", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FEF08A", align: "center" }),
        // Host info
        rect({ name: "Pill orateur", group: "07_FORMES", x: 58, y: 822, width: 390, height: 102, rx: 14, fill: "rgba(255,255,255,0.1)", stroke: "#E879F9", strokeWidth: 2 }),
        txt({ name: "Texte orateur", group: "06_TEXTES", x: 84, y: 840, width: 342, text: "ORATEUR PRINCIPAL\n[PASTEUR PRÉNOM & NOM]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF", lineHeight: 1.4 }),
        // Date & Venue
        txt({ name: "Date & Heure", group: "10_COORDONNEES", x: 58, y: 964, width: 450, text: "[VEN. XX MOIS 2026]\nÀ PARTIR DE [21H00]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 34, fill: "#FDE047", lineHeight: 1.16 }),
        pinIcon(58, 1072, 26, "#F5D0FE", "10_COORDONNEES"),
        txt({ name: "Lieu événement", group: "10_COORDONNEES", x: 92, y: 1070, width: 420, text: "[TEMPLE / AUDITORIUM, VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF" }),
        // Multi-timezone footer strip
        rect({ name: "Barre horaires", group: "10_COORDONNEES", x: 0, y: 1200, width: 1080, height: 150, fill: "#09020E" }),
        rect({ name: "Filet or footer", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 1200, width: 1080, height: 5, fill: "#FDE047" }),
        txt({ name: "Fuseaux horaires", group: "10_COORDONNEES", x: 40, y: 1228, width: 1000, text: "COTONOU 21H00   •   ABIDJAN 20H00   •   DOUALA 21H00   •   PARIS 22H00", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#FDE68A", align: "center", letterSpacing: 1 }),
        txt({ name: "Infoline bas", group: "10_COORDONNEES", x: 40, y: 1280, width: 1000, text: "INFOLINE & LIVE : +229 XX XX XX XX  •  ENTRÉE LIBRE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", letterSpacing: 1.5 })
      ] }]
    }
  });

  // =========================================================================
  // 40 — (GRILLE 2/9) CULTE & ENSEIGNEMENT — VERT ÉMERAUDE & JAUNE
  // =========================================================================
  list.push({
    key: "pro-40-affiche-culte-enseignement-vert",
    title: "Affiche Culte & Enseignement — Vert & Jaune",
    description: "Affiche moderne pour culte dominical ou étude biblique : diagonales vert émeraude et jaune citron, photo louange, blocs typographiques inclinés, horaire et adresse bien lisibles. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "eglises-communications-religieuses", collectionCode: "C",
    styleTag: "Moderne Émeraude & Jaune", sector: "Églises & Spiritualité", designType: "Affiche",
    dominantColor: "#14532D", eventType: "Culte & Enseignement", clientType: "Églises & Groupes jeunesse",
    tags: ["eglise", "culte", "enseignement", "vert", "jaune", "louange", "jeunesse", "editable", "psd"],
    color: "#052E16", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Culte & Enseignement — Vert & Jaune",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#052E16", objects: [
        rect({ name: "Fond vert profond", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(135, [{ offset: 0, color: "#052E16" }, { offset: 0.55, color: "#15803D" }, { offset: 1, color: "#064E3B" }]) }),
        pth({ name: "Diagonale citron", group: "02_ARRIERE_PLAN", d: "M0,250 L1080,60 L1080,430 L0,620 Z", fill: "#FACC15", opacity: 0.16 }),
        img({ name: "Photo culte louange (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 520, y: 690, width: 510, height: 530, src: "/studio/img/pro-youth-worship.webp", rx: 28, crop: { zoom: 1.0, fx: 0.5, fy: 0.3 } }),
        rect({ name: "Cadre or photo", group: "08_ELEMENTS_DECORATIFS", x: 520, y: 690, width: 510, height: 530, rx: 28, fill: "none", stroke: "#FACC15", strokeWidth: 6 }),
        txt({ name: "Nom église", group: "09_LOGOS", x: 64, y: 64, width: 952, text: "[NOM DE L’ÉGLISE / COMMUNAUTÉ]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FEF08A", align: "center", letterSpacing: 3 }),
        rect({ name: "Bandeau titre jaune", group: "07_FORMES", x: 60, y: 162, width: 760, height: 136, rx: 8, fill: "#FACC15", angle: -3 }),
        txt({ name: "Titre ligne 1", group: "05_TITRES", x: 84, y: 176, width: 720, text: "ENSEIGNEMENT", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 118, fill: "#052E16", letterSpacing: 3, angle: -3 }),
        txt({ name: "Titre ligne 2", group: "05_TITRES", x: 74, y: 318, width: 760, text: "MARCHER DANS\nLA LUMIÈRE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 132, fill: "#FFFFFF", lineHeight: 0.9, letterSpacing: 2 }),
        // Time & day cards
        rect({ name: "Carte horaire", group: "07_FORMES", x: 66, y: 688, width: 410, height: 112, rx: 14, fill: "#052E16", stroke: "#FACC15", strokeWidth: 4 }),
        txt({ name: "Texte horaire", group: "10_COORDONNEES", x: 66, y: 718, width: 410, text: "HEURE : [16H00]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 40, fill: "#FACC15", align: "center" }),
        rect({ name: "Carte jour", group: "07_FORMES", x: 66, y: 828, width: 410, height: 112, rx: 14, fill: "#FACC15" }),
        txt({ name: "Texte jour", group: "10_COORDONNEES", x: 66, y: 850, width: 410, text: "CHAQUE [DIMANCHE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 32, fill: "#052E16", align: "center" }),
        txt({ name: "Description programme", group: "06_TEXTES", x: 66, y: 974, width: 410, text: "Louange, exhortation, prière\net partage fraternel ouverts\nà toutes les générations.", fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: "#ECFDF5", lineHeight: 1.48 }),
        // Address bottom
        rect({ name: "Barre adresse", group: "10_COORDONNEES", x: 60, y: 1244, width: 960, height: 74, rx: 12, fill: "rgba(5,46,22,0.88)", stroke: "#4ADE80", strokeWidth: 2 }),
        pinIcon(88, 1265, 32, "#FACC15", "10_COORDONNEES"),
        txt({ name: "Adresse complète", group: "10_COORDONNEES", x: 134, y: 1264, width: 860, text: "[AVENUE / QUARTIER, VILLE]  •  INFOLINE : +229 XX XX XX XX", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#FFFFFF" })
      ] }]
    }
  });

  // =========================================================================
  // 41 — (GRILLE 3/9) SOMMET BUSINESS & FINANCES — BLEU NUIT & CYAN
  // =========================================================================
  list.push({
    key: "pro-41-affiche-sommet-business-bleu-cyan",
    title: "Sommet Business & Finances — Bleu & Cyan",
    description: "Affiche exécutive bleu nuit & cyan néon pour forum business, entrepreneuriat ou finance : portrait intervenant, liste numérotée des thématiques, badge date et pied de page contact. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Corporate Néon Cyan", sector: "Éducation & Formation", designType: "Flyer",
    dominantColor: "#0284C7", eventType: "Sommet business", clientType: "Entrepreneurs & Cabinets",
    tags: ["business", "sommet", "finance", "entrepreneuriat", "cyan", "bleu", "corporate", "editable", "psd"],
    color: "#020617", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Sommet Business & Finances — Bleu & Cyan",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#030A21", objects: [
        rect({ name: "Fond nuit cyan", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(135, [{ offset: 0, color: "#020617" }, { offset: 0.45, color: "#0C2D6B" }, { offset: 1, color: "#0284C7" }]) }),
        pth({ name: "Ruban cyan diagonal", group: "02_ARRIERE_PLAN", d: "M0,290 L1080,100 L1080,180 L0,370 Z", fill: "#38BDF8", opacity: 0.2 }),
        img({ name: "Portrait intervenant (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 580, y: 318, width: 452, height: 792, src: "/studio/img/pro-mens-gala.webp", rx: 26, crop: { zoom: 1.0, fx: 0.5, fy: 0.14 } }),
        rect({ name: "Cadre intervenant", group: "08_ELEMENTS_DECORATIFS", x: 580, y: 318, width: 452, height: 792, rx: 26, fill: "none", stroke: "#38BDF8", strokeWidth: 3 }),
        rect({ name: "Badge date haut droit", group: "07_FORMES", x: 760, y: 54, width: 266, height: 78, rx: 39, fill: "#38BDF8" }),
        txt({ name: "Texte date haut", group: "10_COORDONNEES", x: 760, y: 76, width: 266, text: "[XX MOIS 2026]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 26, fill: "#020617", align: "center" }),
        txt({ name: "Logo organisation", group: "09_LOGOS", x: 64, y: 66, width: 420, text: "[VOTRE RÉSEAU / CABINET]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#7DD3FC", letterSpacing: 2 }),
        txt({ name: "Titre sommet", group: "05_TITRES", x: 64, y: 150, width: 620, text: "RENCONTRE\nBUSINESS &\nFINANCE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 120, fill: "#FFFFFF", lineHeight: 0.9, letterSpacing: 2 }),
        txt({ name: "Édition sous-titre", group: "06_TEXTES", x: 64, y: 484, width: 460, text: "ÉDITION 2026 — SESSION VIP", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#38BDF8", letterSpacing: 2 }),
        // Numbered program box
        rect({ name: "Cadre programme", group: "07_FORMES", x: 64, y: 560, width: 484, height: 344, rx: 16, fill: "rgba(2,6,23,0.78)", stroke: "#38BDF8", strokeWidth: 2 }),
        txt({ name: "Label programme", group: "06_TEXTES", x: 94, y: 586, width: 420, text: "AU PROGRAMME :", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#7DD3FC", letterSpacing: 2 }),
        txt({ name: "Points programme", group: "06_TEXTES", x: 94, y: 632, width: 432, text: "1. Stratégies de croissance PME\n2. Éducation & gestion financière\n3. Investissements & réseautage\n4. Atelier digital & visibilité\n5. Table ronde entrepreneurs", fontFamily: "DM Sans", fontWeight: 600, fontSize: 23, fill: "#F8FAFC", lineHeight: 1.75 }),
        rect({ name: "Pill horaire", group: "07_FORMES", x: 64, y: 966, width: 484, height: 92, rx: 12, fill: "#0EA5E9" }),
        txt({ name: "Texte horaire", group: "10_COORDONNEES", x: 64, y: 992, width: 484, text: "[09H00 – 16H00]  •  SUR INSCRIPTION", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 26, fill: "#FFFFFF", align: "center" }),
        // Footer
        rect({ name: "Pied de page nuit", group: "10_COORDONNEES", x: 0, y: 1170, width: 1080, height: 180, fill: "#020617" }),
        rect({ name: "Filet cyan footer", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 1170, width: 1080, height: 6, fill: "#38BDF8" }),
        pinIcon(64, 1208, 30, "#38BDF8", "10_COORDONNEES"),
        txt({ name: "Adresse forum", group: "10_COORDONNEES", x: 108, y: 1206, width: 900, text: "[CENTRE DE CONFÉRENCES / SALLE, QUARTIER, VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#FFFFFF" }),
        phoneIcon(64, 1272, 28, "#38BDF8", "10_COORDONNEES"),
        txt({ name: "Contacts forum", group: "10_COORDONNEES", x: 108, y: 1270, width: 900, text: "+229 XX XX XX XX  •  +229 XX XX XX XX  •  [votre-site.com]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 23, fill: "#BAE6FD" })
      ] }]
    }
  });

  // =========================================================================
  // 42 — (GRILLE 4/9) MOIS DE GRÂCE & CLÉ SYMBOLIQUE — VIOLET ROYAL
  // =========================================================================
  list.push({
    key: "pro-42-affiche-mois-de-grace-violet",
    title: "Affiche Mois de Grâce — Violet & Clé Or",
    description: "Visuel spirituel mensuel de prestige : fond violet royal et magenta lumineux, clé symbolique dorée et argentée, typographie éditoriale monumentale et déclaration mensuelle. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "eglises-communications-religieuses", collectionCode: "C",
    styleTag: "Royal Violet & Lumière", sector: "Églises & Spiritualité", designType: "Affiche",
    dominantColor: "#6B21A8", eventType: "Déclaration du mois", clientType: "Églises & Ministères",
    tags: ["eglise", "mois", "declaration", "grace", "violet", "cle", "priere", "editable", "psd"],
    color: "#2E1065", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Mois de Grâce — Violet & Clé Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#1E0533", objects: [
        img({ name: "Visuel clé dorée & rayons violets", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-golden-key.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.55 } }),
        rect({ name: "Voile haut lisibilité", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 520, fill: linGrad(180, [{ offset: 0, color: "rgba(30,5,51,0.88)" }, { offset: 0.7, color: "rgba(59,7,100,0.45)" }, { offset: 1, color: "rgba(59,7,100,0)" }]) }),
        rect({ name: "Voile bas déclaration", group: "02_ARRIERE_PLAN", x: 0, y: 840, width: 1080, height: 510, fill: linGrad(180, [{ offset: 0, color: "rgba(30,5,51,0)" }, { offset: 0.45, color: "rgba(30,5,51,0.86)" }, { offset: 1, color: "#140324" }]) }),
        txt({ name: "Nom ministère", group: "09_LOGOS", x: 64, y: 66, width: 952, text: "[NOM DE L’ÉGLISE / MINISTÈRE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#F5D0FE", align: "center", letterSpacing: 4 }),
        rect({ name: "Badge bienvenue", group: "07_FORMES", x: 310, y: 126, width: 460, height: 48, rx: 24, fill: "rgba(255,255,255,0.12)", stroke: "#E879F9", strokeWidth: 2 }),
        txt({ name: "Texte bienvenue", group: "06_TEXTES", x: 310, y: 138, width: 460, text: "BIENVENUE DANS LE MOIS DE [MOIS]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#FFFFFF", align: "center", letterSpacing: 2 }),
        txt({ name: "Sur-titre", group: "06_TEXTES", x: 64, y: 204, width: 952, text: "Notre Mois de", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 48, fill: "#FDE68A", align: "center" }),
        txt({ name: "Titre monumental", group: "05_TITRES", x: 54, y: 264, width: 972, text: "Grâce &\nPortes Ouvertes", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 112, fill: "#FFFFFF", align: "center", lineHeight: 0.96 }),
        rect({ name: "Filet verset", group: "08_ELEMENTS_DECORATIFS", x: 400, y: 904, width: 280, height: 3, fill: "#FDE047" }),
        txt({ name: "Verset clé", group: "06_TEXTES", x: 90, y: 928, width: 900, text: "« Voici, j’ai mis devant toi une porte ouverte que personne ne peut fermer. »", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 32, fill: "#F5D0FE", align: "center", lineHeight: 1.32 }),
        txt({ name: "Référence verset", group: "06_TEXTES", x: 90, y: 1034, width: 900, text: "APOCALYPSE 3 : 8", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#FDE047", align: "center", letterSpacing: 4 }),
        txt({ name: "Déclaration", group: "06_TEXTES", x: 100, y: 1094, width: 880, text: "Ce mois est placé sous le signe des nouvelles opportunités, de la paix et des témoignages.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 23, fill: "#E9D5FF", align: "center", lineHeight: 1.45 }),
        txt({ name: "Contact pied", group: "10_COORDONNEES", x: 80, y: 1244, width: 920, text: "[@votre-eglise]  •  +229 XX XX XX XX  •  [VILLE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: "#FFFFFF", align: "center", letterSpacing: 1 }),
        ...cornerMarks(1080, 1350, 28, 28, "#FDE047", 2)
      ] }]
    }
  });

  // =========================================================================
  // 43 — (GRILLE 5/9) POOL PARTY & SOIRÉE PISCINE ÉTÉ — TURQUOISE
  // =========================================================================
  list.push({
    key: "pro-43-affiche-pool-party-ete",
    title: "Affiche Pool Party — Turquoise & Été",
    description: "Flyer estival ultra-frais pour pool party, after-school ou soirée piscine : vue aérienne piscine turquoise, bouées colorées, grand titre pop, liste des activités et infos billetterie. Modèle individuel 100 % éditable.",
    category: "Réseaux sociaux", collectionSlug: "musique-concerts-soirees", collectionCode: "D",
    styleTag: "Estival & Turquoise", sector: "Musique & Soirées", designType: "Flyer",
    dominantColor: "#06B6D4", eventType: "Pool party", clientType: "Organisateurs & Hôtels",
    tags: ["pool-party", "piscine", "ete", "soiree", "turquoise", "plage", "dj", "flyer", "editable", "psd"],
    color: "#0891B2", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Pool Party — Turquoise & Été",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#06B6D4", objects: [
        img({ name: "Photo aérienne piscine", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-pool-party.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.5 } }),
        rect({ name: "Voile turquoise haut", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 470, fill: linGrad(180, [{ offset: 0, color: "rgba(8,145,178,0.88)" }, { offset: 0.65, color: "rgba(6,182,212,0.45)" }, { offset: 1, color: "rgba(6,182,212,0)" }]) }),
        rect({ name: "Voile bas infos", group: "02_ARRIERE_PLAN", x: 0, y: 980, width: 1080, height: 370, fill: linGrad(180, [{ offset: 0, color: "rgba(8,47,73,0)" }, { offset: 0.45, color: "rgba(8,47,73,0.85)" }, { offset: 1, color: "#082F49" }]) }),
        // Top organizer badge
        rect({ name: "Badge organisateur", group: "07_FORMES", x: 250, y: 54, width: 580, height: 48, rx: 24, fill: "#FFFFFF" }),
        txt({ name: "Texte organisateur", group: "09_LOGOS", x: 250, y: 66, width: 580, text: "[VOTRE HÔTEL / COMITÉ] PRÉSENTE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#0369A1", align: "center", letterSpacing: 1.5 }),
        txt({ name: "Titre POOL PARTY", group: "05_TITRES", x: 50, y: 120, width: 980, text: "POOL\nPARTY", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 174, fill: "#FFFFFF", align: "center", lineHeight: 0.85, letterSpacing: 6 }),
        // Left date pill
        rect({ name: "Carte date gauche", group: "07_FORMES", x: 54, y: 500, width: 250, height: 190, rx: 20, fill: "rgba(8,47,73,0.82)", stroke: "#FDE047", strokeWidth: 3 }),
        txt({ name: "Texte date gauche", group: "10_COORDONNEES", x: 64, y: 526, width: 230, text: "[SAM. XX]\n[MOIS 2026]\n[13H00]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 34, fill: "#FDE047", align: "center", lineHeight: 1.24 }),
        // Right activities pills
        rect({ name: "Badge activités 1", group: "07_FORMES", x: 758, y: 500, width: 268, height: 52, rx: 26, fill: "#F97316" }),
        txt({ name: "Txt activités 1", group: "06_TEXTES", x: 758, y: 514, width: 268, text: "DJ SET & DANSE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Badge activités 2", group: "07_FORMES", x: 758, y: 568, width: 268, height: 52, rx: 26, fill: "#EC4899" }),
        txt({ name: "Txt activités 2", group: "06_TEXTES", x: 758, y: 582, width: 268, text: "JEUX & CONCOURS", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Badge activités 3", group: "07_FORMES", x: 758, y: 636, width: 268, height: 52, rx: 26, fill: "#FACC15" }),
        txt({ name: "Txt activités 3", group: "06_TEXTES", x: 758, y: 650, width: 268, text: "COCKTAILS & BBQ", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#0F172A", align: "center" }),
        // Bottom venue & ticket bar
        pinIcon(64, 1118, 34, "#FDE047", "10_COORDONNEES"),
        txt({ name: "Lieu pool party", group: "10_COORDONNEES", x: 112, y: 1114, width: 660, text: "[HÔTEL / RÉSIDENCE, QUARTIER, VILLE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 30, fill: "#FFFFFF" }),
        rect({ name: "Pastille pass", group: "07_FORMES", x: 786, y: 1098, width: 240, height: 74, rx: 14, fill: "#F97316" }),
        txt({ name: "Prix pass", group: "10_COORDONNEES", x: 786, y: 1114, width: 240, text: "PASS : [X XXX F]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Barre contact bas", group: "10_COORDONNEES", x: 0, y: 1236, width: 1080, height: 114, fill: "#082F49" }),
        txt({ name: "Infoline pool party", group: "10_COORDONNEES", x: 54, y: 1272, width: 972, text: "DRESS CODE : MAILLOT & ÉTÉ   •   RSVP : +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#BAE6FD", align: "center" })
      ] }]
    }
  });

  // =========================================================================
  // 44 — (GRILLE 6/9) FORMATION TECH, DIGITAL & LANGUES — VIOLET & JAUNE
  // =========================================================================
  list.push({
    key: "pro-44-affiche-formation-tech-langues",
    title: "Programme Formation Tech & Langues — Violet",
    description: "Affiche de promotion pour école, centre EdTech ou académie de langues : violet électrique et jaune dynamique, photo formateur avec ordinateur portable, grille de modules & tarifs FCFA éditables. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "EdTech Dynamique", sector: "Éducation & Formation", designType: "Flyer",
    dominantColor: "#5B21B6", eventType: "Inscription formation", clientType: "Écoles & Centres EdTech",
    tags: ["formation", "tech", "langues", "ecole", "tarifs", "violet", "jaune", "ordinateur", "editable", "psd"],
    color: "#3B0764", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Programme Formation Tech & Langues — Violet",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#3B0764", objects: [
        rect({ name: "Fond violet électrique", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(160, [{ offset: 0, color: "#4C1D95" }, { offset: 0.55, color: "#7C3AED" }, { offset: 1, color: "#2E1065" }]) }),
        img({ name: "Photo mentor ordinateur", group: "03_IMAGES_PRINCIPALES", x: 594, y: 520, width: 428, height: 610, src: "/studio/img/pro-laptop-student.webp", rx: 24, crop: { zoom: 1.0, fx: 0.5, fy: 0.2 } }),
        rect({ name: "Cadre photo mentor", group: "08_ELEMENTS_DECORATIFS", x: 594, y: 520, width: 428, height: 610, rx: 24, fill: "none", stroke: "#FDE047", strokeWidth: 4 }),
        txt({ name: "Nom académie", group: "09_LOGOS", x: 64, y: 58, width: 600, text: "[NOM DE L’ACADÉMIE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 28, fill: "#FDE047", letterSpacing: 1.5 }),
        txt({ name: "Titre programme", group: "05_TITRES", x: 64, y: 120, width: 952, text: "APPRENDS À\nTON RYTHME", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 134, fill: "#FFFFFF", lineHeight: 0.9, letterSpacing: 3 }),
        rect({ name: "Ruban rentrée", group: "07_FORMES", x: 64, y: 392, width: 520, height: 58, rx: 10, fill: "#FDE047" }),
        txt({ name: "Texte rentrée", group: "06_TEXTES", x: 64, y: 406, width: 520, text: "NOUVELLE COHORTE • [XX MOIS 2026]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#2E1065", align: "center" }),
        // 3 Modules yellow cards
        rect({ name: "Module 1", group: "07_FORMES", x: 64, y: 520, width: 506, height: 176, rx: 16, fill: "#FACC15" }),
        txt({ name: "Module 1 titre", group: "06_TEXTES", x: 90, y: 540, width: 454, text: "DIGITAL & CRÉATION (3 MOIS)", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#3B0764" }),
        txt({ name: "Module 1 liste", group: "06_TEXTES", x: 90, y: 576, width: 454, text: "• Dev Web : [XX XXX FCFA / mois]\n• Design Graphique : [XX XXX FCFA]\n• Montage Vidéo : [XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#1E1B4B", lineHeight: 1.52 }),
        rect({ name: "Module 2", group: "07_FORMES", x: 64, y: 720, width: 506, height: 176, rx: 16, fill: "#FFFFFF" }),
        txt({ name: "Module 2 titre", group: "06_TEXTES", x: 90, y: 740, width: 454, text: "LANGUES VIVANTES (6 MOIS)", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#5B21B6" }),
        txt({ name: "Module 2 liste", group: "06_TEXTES", x: 90, y: 776, width: 454, text: "• Anglais Pro : [XX XXX FCFA / mois]\n• Espagnol / Chinois : [XX XXX FCFA]\n• Allemand : [XX XXX FCFA / mois]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#1E1B4B", lineHeight: 1.52 }),
        rect({ name: "Module 3", group: "07_FORMES", x: 64, y: 920, width: 506, height: 152, rx: 16, fill: "#FACC15" }),
        txt({ name: "Module 3 titre", group: "06_TEXTES", x: 90, y: 940, width: 454, text: "SOFT SKILLS & BUREAUTIQUE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#3B0764" }),
        txt({ name: "Module 3 liste", group: "06_TEXTES", x: 90, y: 976, width: 454, text: "• Excel & IA Pratique : [XX XXX F]\n• Art Oratoire : [XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#1E1B4B", lineHeight: 1.58 }),
        // Footer
        rect({ name: "Bandeau contact", group: "10_COORDONNEES", x: 0, y: 1210, width: 1080, height: 140, fill: "#1E0533" }),
        phoneIcon(80, 1258, 34, "#FDE047", "10_COORDONNEES"),
        txt({ name: "Contact inscription", group: "10_COORDONNEES", x: 128, y: 1254, width: 890, text: "INSCRIPTIONS : +229 XX XX XX XX  •  [www.votre-ecole.com]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#FFFFFF" })
      ] }]
    }
  });

  // =========================================================================
  // 45 — (GRILLE 7/9) ANNIVERSAIRE FEMME LUXE SOMBRE — NOIR & ROSE POUDRÉ
  // =========================================================================
  list.push({
    key: "pro-45-affiche-anniversaire-femme-noir-luxe",
    title: "Anniversaire Femme — Noir & Rose Poudré",
    description: "Affiche d’anniversaire glamour sombre façon magazine : portrait robe de soirée scintillante avec roses poudrées, mots-clés valeurs et prénom en signature calligraphique. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Glamour Noir & Rose", sector: "Célébrations & Anniversaires", designType: "Affiche",
    dominantColor: "#18181B", eventType: "Anniversaire femme", clientType: "Particuliers & Photographes",
    tags: ["anniversaire", "femme", "glamour", "noir", "rose", "luxe", "portrait", "editable", "psd"],
    color: "#09090B", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Femme — Noir & Rose Poudré",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#09090B", objects: [
        img({ name: "Portrait soirée noire & roses", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-bday-woman-dark.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.25 } }),
        rect({ name: "Voile haut élégance", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 220, fill: linGrad(180, [{ offset: 0, color: "rgba(9,9,11,0.8)" }, { offset: 1, color: "rgba(9,9,11,0)" }]) }),
        rect({ name: "Voile bas signature", group: "02_ARRIERE_PLAN", x: 0, y: 840, width: 1080, height: 510, fill: linGrad(180, [{ offset: 0, color: "rgba(9,9,11,0)" }, { offset: 0.55, color: "rgba(9,9,11,0.86)" }, { offset: 1, color: "#09090B" }]) }),
        rect({ name: "Cadre or rose fin", group: "08_ELEMENTS_DECORATIFS", x: 34, y: 34, width: 1012, height: 1282, fill: "none", stroke: "#FBCFE8", strokeWidth: 2, opacity: 0.45 }),
        txt({ name: "Mention célébration", group: "06_TEXTES", x: 64, y: 66, width: 952, text: "J O Y E U X   A N N I V E R S A I R E", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 22, fill: "#FBCFE8", align: "center", letterSpacing: 4 }),
        // Left vertical adjectives
        txt({ name: "Valeurs", group: "06_TEXTES", x: 76, y: 980, width: 280, text: "• ÉLÉGANTE\n• INSPIRANTE\n• LUMINEUSE\n• INOUBLIABLE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FDE68A", lineHeight: 1.75, letterSpacing: 1.8 }),
        // Big editorial name signature
        txt({ name: "Prénom signature", group: "05_TITRES", x: 250, y: 1004, width: 760, text: "[Prénom]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 148, fill: "#FFFFFF", align: "right" }),
        rect({ name: "Filet bas", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 1204, width: 928, height: 1, fill: "#FBCFE8", opacity: 0.4 }),
        txt({ name: "Date naissance célébration", group: "10_COORDONNEES", x: 76, y: 1228, width: 928, text: "[XX MOIS 20XX]   •   Que cette nouvelle année soit remplie de grâce & de succès", fontFamily: "DM Sans", fontWeight: 600, fontSize: 21, fill: "#FBCFE8", align: "center" })
      ] }]
    }
  });

  // =========================================================================
  // 46 — (GRILLE 8/9) ANNIVERSAIRE LIVE & SOIRÉE — AMBRE, OR & VIOLET
  // =========================================================================
  list.push({
    key: "pro-46-affiche-anniversaire-live-soiree",
    title: "Anniversaire Live & Soirée — Ambre & Or",
    description: "Flyer festif urbain pour anniversaire en live, soirée TikTok/Instagram ou showcase privé : lumières scéniques ambre et violet, portrait fêté, badges invités et programme. Modèle individuel 100 % éditable.",
    category: "Réseaux sociaux", collectionSlug: "musique-concerts-soirees", collectionCode: "D",
    styleTag: "Scène Ambre & Néon", sector: "Musique & Soirées", designType: "Flyer",
    dominantColor: "#D97706", eventType: "Anniversaire live", clientType: "Créateurs & DJs",
    tags: ["anniversaire", "live", "soiree", "ambre", "or", "dj", "showcase", "editable", "psd"],
    color: "#180B29", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Live & Soirée — Ambre & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#14091E", objects: [
        img({ name: "Portrait soirée ambre", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1180, src: "/studio/img/pro-party-man-amber.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.08 } }),
        rect({ name: "Voile fondu bas", group: "02_ARRIERE_PLAN", x: 0, y: 580, width: 1080, height: 770, fill: linGrad(180, [{ offset: 0, color: "rgba(20,9,30,0)" }, { offset: 0.36, color: "rgba(20,9,30,0.88)" }, { offset: 1, color: "#0D0515" }]) }),
        rect({ name: "Badge date haut gauche", group: "07_FORMES", x: 54, y: 54, width: 224, height: 74, rx: 12, fill: "rgba(20,9,30,0.78)", stroke: "#F59E0B", strokeWidth: 3 }),
        txt({ name: "Texte date", group: "10_COORDONNEES", x: 54, y: 74, width: 224, text: "[SAM. XX • 20H]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#FDE047", align: "center" }),
        rect({ name: "Badge live haut droit", group: "07_FORMES", x: 830, y: 54, width: 196, height: 54, rx: 27, fill: "#EF4444" }),
        txt({ name: "Texte live", group: "06_TEXTES", x: 830, y: 69, width: 196, text: "EN DIRECT", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 20, fill: "#FFFFFF", align: "center", letterSpacing: 1.5 }),
        txt({ name: "Nom du fêté", group: "05_TITRES", x: 54, y: 690, width: 972, text: "[PRÉNOM & NOM]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 42, fill: "#FDE047", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre LIVE", group: "05_TITRES", x: 54, y: 746, width: 972, text: "BIRTHDAY LIVE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 162, fill: "#FFFFFF", align: "center", lineHeight: 0.9, letterSpacing: 5 }),
        rect({ name: "Pill invités spéciaux", group: "07_FORMES", x: 170, y: 928, width: 740, height: 54, rx: 27, fill: "rgba(245,158,11,0.16)", stroke: "#F59E0B", strokeWidth: 2 }),
        txt({ name: "Texte invités", group: "06_TEXTES", x: 170, y: 942, width: 740, text: "+ INVITÉS SPÉCIAUX  •  [TIKTOK / INSTAGRAM LIVE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 21, fill: "#FDE68A", align: "center", letterSpacing: 1 }),
        rect({ name: "Encadré programme", group: "07_FORMES", x: 84, y: 1024, width: 912, height: 150, rx: 16, fill: "rgba(255,255,255,0.06)", stroke: "rgba(255,255,255,0.18)", strokeWidth: 1 }),
        txt({ name: "Titre temps forts", group: "06_TEXTES", x: 114, y: 1046, width: 852, text: "AU PROGRAMME DE LA SOIRÉE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#F59E0B", align: "center", letterSpacing: 2 }),
        txt({ name: "Liste temps forts", group: "06_TEXTES", x: 114, y: 1086, width: 852, text: "1. Talk & Témoignages   •   2. Jeux & Défis   •   3. DJ Set\n4. Champagne & Photos   •   5. Networking & Cadeaux", fontFamily: "DM Sans", fontWeight: 600, fontSize: 23, fill: "#F8FAFC", align: "center", lineHeight: 1.55 }),
        txt({ name: "Contact RSVP", group: "10_COORDONNEES", x: 84, y: 1230, width: 912, text: "[LIEU / PLATEFORME]   •   INFOLINE : +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FDE047", align: "center" })
      ] }]
    }
  });

  // =========================================================================
  // 47 — (GRILLE 9/9) ANNIVERSAIRE FEMME ÉDITORIAL — BLANC & MAGENTA
  // =========================================================================
  list.push({
    key: "pro-47-affiche-anniversaire-femme-blanc-magenta",
    title: "Anniversaire Éditorial — Blanc & Magenta",
    description: "Composition anniversaire haute couture sur fond blanc pur : portrait tailleur ivoire lumineux, médaillons géométriques latéraux et prénom calligraphique magenta. Modèle individuel 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Éditorial Blanc Pur", sector: "Célébrations & Anniversaires", designType: "Affiche",
    dominantColor: "#BE185D", eventType: "Anniversaire femme", clientType: "Particuliers & Studios photo",
    tags: ["anniversaire", "editorial", "blanc", "magenta", "minimal", "tailleur", "mode", "editable", "psd"],
    color: "#FFFFFF", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Éditorial — Blanc & Magenta",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#FFFFFF", objects: [
        rect({ name: "Fond blanc studio", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: "#FFFFFF" }),
        img({ name: "Portrait tailleur blanc principal", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1200, src: "/studio/img/pro-bday-woman-white.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.14 } }),
        rect({ name: "Fondu doux bas", group: "02_ARRIERE_PLAN", x: 0, y: 900, width: 1080, height: 450, fill: linGrad(180, [{ offset: 0, color: "rgba(255,255,255,0)" }, { offset: 0.45, color: "rgba(255,255,255,0.94)" }, { offset: 1, color: "#FDF2F8" }]) }),
        // Side geometric portrait close-up medallions
        ell({ name: "Cadre médaillon gauche", group: "07_FORMES", x: 54, y: 580, width: 176, height: 176, fill: "#FFFFFF", stroke: "#BE185D", strokeWidth: 4 }),
        img({ name: "Détail portrait gauche N&B", group: "03_IMAGES_PRINCIPALES", x: 64, y: 590, width: 156, height: 156, src: "/studio/img/pro-bday-woman-white-bw.webp", clipShape: "circle" }),
        ell({ name: "Cadre médaillon droit", group: "07_FORMES", x: 850, y: 430, width: 176, height: 176, fill: "#FFFFFF", stroke: "#BE185D", strokeWidth: 4 }),
        img({ name: "Détail portrait droit couleur", group: "03_IMAGES_PRINCIPALES", x: 860, y: 440, width: 156, height: 156, src: "/studio/img/pro-bday-woman-white-close.webp", clipShape: "circle" }),
        // Typography
        txt({ name: "Sous-titre fête", group: "06_TEXTES", x: 64, y: 970, width: 952, text: "J O Y E U X   A N N I V E R S A I R E", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 22, fill: "#831843", align: "center", letterSpacing: 5 }),
        txt({ name: "Prénom signature magenta", group: "05_TITRES", x: 54, y: 1002, width: 972, text: "[Prénom]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 162, fill: "#BE185D", align: "center" }),
        rect({ name: "Ligne fine magenta", group: "08_ELEMENTS_DECORATIFS", x: 360, y: 1214, width: 360, height: 2, fill: "#BE185D", opacity: 0.45 }),
        txt({ name: "Date & vœux", group: "10_COORDONNEES", x: 80, y: 1236, width: 920, text: "[XX MOIS 20XX]   •   Santé, réussite et bonheur infini", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#334155", align: "center" }),
        ...cornerMarks(1080, 1350, 26, 26, "#BE185D", 2)
      ] }]
    }
  });

  // =========================================================================
  // 48 — (BONUS) FAIRE-PART DÉCÈS VERTICAL — NOIR, BOUGIE & OR
  // =========================================================================
  list.push({
    key: "pro-48-faire-part-deuil-vertical-or",
    title: "Hommage In Memoriam — Bougie & Or",
    description: "Affiche verticale sobre et émouvante pour décès ou anniversaire de rappel à Dieu : bougie allumée et lys blanc sur ardoise sombre, médaillon portrait ovale doré, dates et message de réconfort. 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "deces-hommages-funerailles", collectionCode: "B",
    styleTag: "Sobre Noir & Or", sector: "Décès & Hommages", designType: "Affiche",
    dominantColor: "#18181B", eventType: "Hommage & In Memoriam", clientType: "Familles & Paroisses",
    tags: ["deces", "in-memoriam", "hommage", "bougie", "noir", "or", "vertical", "editable", "psd"],
    color: "#0A0A0A", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Hommage In Memoriam — Bougie & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#0A0A0A", objects: [
        img({ name: "Photo bougie & lys blanc", group: "01_FOND", x: 0, y: 200, width: 1080, height: 1150, src: "/studio/img/pro-memorial-candle.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.65 } }),
        rect({ name: "Voile sombre haut", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 640, fill: linGrad(180, [{ offset: 0, color: "#09090B" }, { offset: 0.65, color: "rgba(9,9,11,0.84)" }, { offset: 1, color: "rgba(9,9,11,0)" }]) }),
        rect({ name: "Cadre double or", group: "08_ELEMENTS_DECORATIFS", x: 36, y: 36, width: 1008, height: 1278, fill: "none", stroke: "#D4AF37", strokeWidth: 2, opacity: 0.7 }),
        txt({ name: "Mention In Memoriam", group: "06_TEXTES", x: 80, y: 88, width: 920, text: "I N   M E M O R I A M", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 22, fill: "#D4AF37", align: "center", letterSpacing: 6 }),
        ell({ name: "Cadre or portrait", group: "07_FORMES", x: 390, y: 158, width: 300, height: 348, fill: "#18181B", stroke: "#D4AF37", strokeWidth: 5 }),
        img({ name: "Portrait N&B souvenir", group: "03_IMAGES_PRINCIPALES", x: 400, y: 168, width: 280, height: 328, src: "/studio/img/pro-elder-bw.webp", rx: 140, crop: { zoom: 1.05, fx: 0.5, fy: 0.2 } }),
        txt({ name: "Nom du défunt", group: "05_TITRES", x: 80, y: 540, width: 920, text: "[Prénom & Nom]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 82, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Dates vie", group: "06_TEXTES", x: 80, y: 644, width: 920, text: "[19XX  —  20XX]", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 30, fill: "#FDE68A", align: "center", letterSpacing: 4 }),
        rect({ name: "Filet or centre", group: "08_ELEMENTS_DECORATIFS", x: 400, y: 700, width: 280, height: 2, fill: "#D4AF37" }),
        rect({ name: "Voile citation sombre", group: "02_ARRIERE_PLAN", x: 448, y: 734, width: 556, height: 204, rx: 16, fill: "rgba(9,9,11,0.72)", stroke: "rgba(212,175,55,0.45)", strokeWidth: 1 }),
        txt({ name: "Message famille", group: "06_TEXTES", x: 476, y: 760, width: 500, text: "« Tu resteras à jamais gravé\ndans nos cœurs.\nRepose en paix dans la\nlumière éternelle. »", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 30, fill: "#F5F5F4", align: "center", lineHeight: 1.32 }),
        rect({ name: "Bandeau contact bas", group: "10_COORDONNEES", x: 84, y: 1188, width: 912, height: 102, rx: 14, fill: "rgba(9,9,11,0.88)", stroke: "rgba(212,175,55,0.5)", strokeWidth: 1 }),
        txt({ name: "Signature famille", group: "10_COORDONNEES", x: 104, y: 1206, width: 872, text: "[Messe anniversaire : XX Mois 20XX • Paroisse / Ville]\nContact famille : +229 XX XX XX XX", fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#FDE68A", align: "center", lineHeight: 1.5 })
      ] }]
    }
  });

  // =========================================================================
  // 49 — (BONUS) PROGRAMME D'OBSÈQUES 3 COLONNES — IVOIRE & BORDEAUX
  // =========================================================================
  list.push({
    key: "pro-49-annonce-messe-deuil-ivoire",
    title: "Programme d’Obsèques — Ivoire & Bordeaux",
    description: "Avis d’obsèques structuré façon papeterie classique : fond ivoire, bandeau bordeaux, médaillon portrait, grille claire en 3 colonnes (Veillée, Levée & Messe, Inhumation) et contacts familiaux. 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "deces-hommages-funerailles", collectionCode: "B",
    styleTag: "Classique Ivoire & Bordeaux", sector: "Décès & Hommages", designType: "Avis d’obsèques",
    dominantColor: "#7F1D1D", eventType: "Obsèques & Programme", clientType: "Familles & Imprimeries",
    tags: ["obseques", "deces", "programme", "messe", "veillee", "inhumation", "bordeaux", "ivoire", "editable", "psd"],
    color: "#FAF6EE", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Programme d’Obsèques — Ivoire & Bordeaux",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#FAF6EE", objects: [
        rect({ name: "Fond ivoire", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: "#FAF6EE" }),
        rect({ name: "En-tête bordeaux", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 220, fill: "#581C1C" }),
        rect({ name: "Filet or haut", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 220, width: 1080, height: 8, fill: "#C99A2E" }),
        crossIcon(516, 42, 48, "#FDE68A", "08_ELEMENTS_DECORATIFS"),
        txt({ name: "Sur-titre faire-part", group: "05_TITRES", x: 80, y: 106, width: 920, text: "FAIRE-PART & PROGRAMME D’OBSÈQUES", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 32, fill: "#FFFFFF", align: "center", letterSpacing: 2.5 }),
        txt({ name: "Sous-titre famille", group: "06_TEXTES", x: 80, y: 158, width: 920, text: "Les grandes familles [NOM] & [NOM] ont la douleur d’annoncer le rappel à Dieu de :", fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: "#FDE68A", align: "center" }),
        // Portrait
        ell({ name: "Cadre or portrait", group: "07_FORMES", x: 390, y: 274, width: 300, height: 300, fill: "#FFFFFF", stroke: "#C99A2E", strokeWidth: 6 }),
        img({ name: "Portrait défunt", group: "03_IMAGES_PRINCIPALES", x: 400, y: 284, width: 280, height: 280, src: "/studio/img/pro-elder-portrait.webp", clipShape: "circle", crop: { zoom: 1.2, fx: 0.5, fy: 0.2 } }),
        txt({ name: "Nom défunt", group: "05_TITRES", x: 64, y: 604, width: 952, text: "[PRÉNOM & NOM DU DÉFUNT]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 56, fill: "#581C1C", align: "center" }),
        txt({ name: "Dates & âge", group: "06_TEXTES", x: 64, y: 682, width: 952, text: "Survenu le [XX Mois 20XX] à [Ville]  •  Dans sa [XXe] année", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#334155", align: "center" }),
        rect({ name: "Filet séparation", group: "08_ELEMENTS_DECORATIFS", x: 140, y: 742, width: 800, height: 2, fill: "#C99A2E" }),
        // 3 Columns program
        rect({ name: "Colonne 1 Veillée", group: "07_FORMES", x: 64, y: 786, width: 302, height: 340, rx: 14, fill: "#FFFFFF", stroke: "#D6C5A5", strokeWidth: 2 }),
        txt({ name: "Titre col 1", group: "06_TEXTES", x: 84, y: 816, width: 262, text: "01. VEILLÉE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#581C1C", align: "center" }),
        txt({ name: "Détails col 1", group: "06_TEXTES", x: 84, y: 868, width: 262, text: "[Jeudi XX Mois]\n\nÀ partir de [20h00]\n\n[Domicile familial /\nQuartier, Ville]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 21, fill: "#334155", align: "center", lineHeight: 1.4 }),
        rect({ name: "Colonne 2 Messe", group: "07_FORMES", x: 389, y: 786, width: 302, height: 340, rx: 14, fill: "#581C1C" }),
        txt({ name: "Titre col 2", group: "06_TEXTES", x: 409, y: 816, width: 262, text: "02. LEVÉE & MESSE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#FDE68A", align: "center" }),
        txt({ name: "Détails col 2", group: "06_TEXTES", x: 409, y: 868, width: 262, text: "[Vendredi XX Mois]\n\nLevée : [08h00]\nMesse : [10h00]\n\n[Paroisse / Église,\nVille]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 21, fill: "#FFFFFF", align: "center", lineHeight: 1.38 }),
        rect({ name: "Colonne 3 Inhumation", group: "07_FORMES", x: 714, y: 786, width: 302, height: 340, rx: 14, fill: "#FFFFFF", stroke: "#D6C5A5", strokeWidth: 2 }),
        txt({ name: "Titre col 3", group: "06_TEXTES", x: 734, y: 816, width: 262, text: "03. INHUMATION", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#581C1C", align: "center" }),
        txt({ name: "Détails col 3", group: "06_TEXTES", x: 734, y: 868, width: 262, text: "[Vendredi XX Mois]\n\nSuite à la cérémonie\n\n[Cimetière municipal /\nCaveau familial]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 21, fill: "#334155", align: "center", lineHeight: 1.4 }),
        // Footer contacts
        rect({ name: "Bandeau contact bas", group: "10_COORDONNEES", x: 0, y: 1188, width: 1080, height: 162, fill: "#1C1917" }),
        txt({ name: "Contacts familiaux", group: "10_COORDONNEES", x: 80, y: 1228, width: 920, text: "CONTACTS FAMILLES : +229 XX XX XX XX  •  +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FDE68A", align: "center" }),
        txt({ name: "Phrase finale", group: "06_TEXTES", x: 80, y: 1280, width: 920, text: "Que son âme repose en paix dans la miséricorde de Dieu.", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 24, fill: "#FFFFFF", align: "center" })
      ] }]
    }
  });

  // =========================================================================
  // 50 — (BONUS) ATELIER MARKETING DIGITAL & RÉSEAUX — ANTHRACITE & ORANGE
  // =========================================================================
  list.push({
    key: "pro-50-affiche-atelier-digital-orange",
    title: "Atelier Marketing Digital — Anthracite & Orange",
    description: "Flyer percutant pour bootcamp marketing, réseaux sociaux ou vente en ligne : contraste anthracite et orange vif, portrait coach, 3 bénéfices concrets et pastille tarif early-bird. 100 % éditable.",
    category: "Réseaux sociaux", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Moderne Orange & Slate", sector: "Éducation & Formation", designType: "Flyer",
    dominantColor: "#EA580C", eventType: "Atelier marketing", clientType: "Coachs & Agences digitales",
    tags: ["marketing", "digital", "atelier", "orange", "reseaux-sociaux", "vente", "bootcamp", "editable", "psd"],
    color: "#111827", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Atelier Marketing Digital — Anthracite & Orange",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#0F172A", objects: [
        rect({ name: "Fond anthracite", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(160, [{ offset: 0, color: "#09090B" }, { offset: 0.65, color: "#18181B" }, { offset: 1, color: "#431407" }]) }),
        ell({ name: "Halo orange vif", group: "02_ARRIERE_PLAN", x: 480, y: 200, width: 620, height: 620, fill: radGrad(0.5, 0.5, 0.5, [{ offset: 0, color: "rgba(249,115,22,0.42)" }, { offset: 1, color: "rgba(249,115,22,0)" }]) }),
        img({ name: "Portrait coach digital", group: "03_IMAGES_PRINCIPALES", x: 540, y: 120, width: 500, height: 760, src: "/studio/img/pro-tech-trainer.webp", rx: 28, crop: { zoom: 1.0, fx: 0.5, fy: 0.16 } }),
        rect({ name: "Bordure orange photo", group: "08_ELEMENTS_DECORATIFS", x: 540, y: 120, width: 500, height: 760, rx: 28, fill: "none", stroke: "#F97316", strokeWidth: 4 }),
        rect({ name: "Badge live workshop", group: "07_FORMES", x: 64, y: 120, width: 290, height: 48, rx: 8, fill: "#F97316" }),
        txt({ name: "Texte badge", group: "06_TEXTES", x: 64, y: 132, width: 290, text: "ATELIER PRATIQUE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#FFFFFF", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre bootcamp", group: "05_TITRES", x: 64, y: 198, width: 450, text: "VENDRE\nMIEUX SUR\nLES RÉSEAUX", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 112, fill: "#FFFFFF", lineHeight: 0.92, letterSpacing: 2 }),
        txt({ name: "Sous-titre coach", group: "06_TEXTES", x: 64, y: 546, width: 440, text: "Transformez vos abonnés en\nclients fidèles avec une méthode\nsimple et mesurable.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 23, fill: "#E4E4E7", lineHeight: 1.48 }),
        rect({ name: "Badge early-bird", group: "07_FORMES", x: 64, y: 716, width: 420, height: 112, rx: 16, fill: "#F97316" }),
        txt({ name: "Tarif promo", group: "10_COORDONNEES", x: 64, y: 734, width: 420, text: "TARIF EARLY-BIRD\n[XX XXX FCFA]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 30, fill: "#FFFFFF", align: "center", lineHeight: 1.24 }),
        // 3 outcome cards
        rect({ name: "Card 1", group: "07_FORMES", x: 64, y: 940, width: 300, height: 190, rx: 16, fill: "rgba(255,255,255,0.06)", stroke: "#F97316", strokeWidth: 2 }),
        txt({ name: "Txt card 1", group: "06_TEXTES", x: 86, y: 970, width: 256, text: "01\nSTRATÉGIE\nContenu qui convertit\nchaque semaine", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", lineHeight: 1.45 }),
        rect({ name: "Card 2", group: "07_FORMES", x: 390, y: 940, width: 300, height: 190, rx: 16, fill: "rgba(255,255,255,0.06)", stroke: "#F97316", strokeWidth: 2 }),
        txt({ name: "Txt card 2", group: "06_TEXTES", x: 412, y: 970, width: 256, text: "02\nPUBLICITÉ\nCiblage rentable\nMeta & TikTok", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", lineHeight: 1.45 }),
        rect({ name: "Card 3", group: "07_FORMES", x: 716, y: 940, width: 300, height: 190, rx: 16, fill: "rgba(255,255,255,0.06)", stroke: "#F97316", strokeWidth: 2 }),
        txt({ name: "Txt card 3", group: "06_TEXTES", x: 738, y: 970, width: 256, text: "03\nCLOSING\nVendre vite via\nWhatsApp Business", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", lineHeight: 1.45 }),
        rect({ name: "Footer contact", group: "10_COORDONNEES", x: 64, y: 1184, width: 952, height: 96, rx: 14, fill: "#FFFFFF" }),
        phoneIcon(106, 1216, 32, "#EA580C", "10_COORDONNEES"),
        txt({ name: "Info date contact", group: "10_COORDONNEES", x: 152, y: 1212, width: 830, text: "[SAM. XX MOIS]  •  +229 XX XX XX XX  •  [PLACES LIMITÉES]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 25, fill: "#0F172A" })
      ] }]
    }
  });

  // =========================================================================
  // 51 — (BONUS) BANNIÈRE WEB FORMATION EN LIGNE — 1600×640
  // =========================================================================
  list.push({
    key: "pro-51-banniere-web-formation-en-ligne",
    title: "Bannière Web Académie & Cours — Nuit & Or",
    description: "Bannière paysage 1600×640 haute conversion pour plateforme e-learning, école ou programme de formation : photo formateur avec ordinateur, titre impactant, points forts et bouton d’inscription. 100 % éditable.",
    category: "Digital & web", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Bannière Web Premium", sector: "Éducation & Formation", designType: "Bannière web",
    dominantColor: "#1E1B4B", eventType: "Promotion formation", clientType: "Écoles & Plateformes",
    tags: ["banniere", "web", "formation", "elearning", "academie", "nuit", "or", "editable", "psd"],
    color: "#0F172A", width: 1600, height: 640,
    doc: {
      format: "gratlab", version: 1, name: "Bannière Web Académie & Cours — Nuit & Or",
      pages: [{ name: "Page 1", width: 1600, height: 640, background: "#0F172A", objects: [
        rect({ name: "Fond nuit royal", group: "01_FOND", x: 0, y: 0, width: 1600, height: 640, fill: linGrad(120, [{ offset: 0, color: "#090D1F" }, { offset: 0.55, color: "#1E1B4B" }, { offset: 1, color: "#4C1D95" }]) }),
        img({ name: "Photo étudiant ordinateur", group: "03_IMAGES_PRINCIPALES", x: 990, y: 36, width: 570, height: 568, src: "/studio/img/pro-laptop-student.webp", rx: 24, crop: { zoom: 1.0, fx: 0.5, fy: 0.2 } }),
        rect({ name: "Cadre étudiant", group: "08_ELEMENTS_DECORATIFS", x: 990, y: 36, width: 570, height: 568, rx: 24, fill: "none", stroke: "#FACC15", strokeWidth: 3 }),
        rect({ name: "Badge certificat", group: "07_FORMES", x: 74, y: 74, width: 320, height: 42, rx: 21, fill: "rgba(250,204,21,0.18)", stroke: "#FACC15", strokeWidth: 2 }),
        txt({ name: "Txt badge", group: "06_TEXTES", x: 74, y: 84, width: 320, text: "FORMATIONS CERTIFIANTES", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 16, fill: "#FDE047", align: "center", letterSpacing: 1.8 }),
        txt({ name: "Titre bannière", group: "05_TITRES", x: 74, y: 148, width: 820, text: "BOOSTEZ VOS COMPÉTENCES\nDIGITALES DÈS AUJOURD’HUI", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 88, fill: "#FFFFFF", lineHeight: 0.94, letterSpacing: 2 }),
        txt({ name: "Sous-titre bannière", group: "06_TEXTES", x: 74, y: 344, width: 760, text: "Cours en direct, projets concrets, mentorat personnalisé et certificat de fin de parcours.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 25, fill: "#CBD5E1", lineHeight: 1.4 }),
        rect({ name: "Bouton inscription", group: "07_FORMES", x: 74, y: 458, width: 310, height: 76, rx: 14, fill: "#FACC15" }),
        txt({ name: "Txt bouton", group: "10_COORDONNEES", x: 74, y: 480, width: 310, text: "S’INSCRIRE MAINTENANT", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 21, fill: "#0F172A", align: "center" }),
        txt({ name: "Contact droit", group: "10_COORDONNEES", x: 420, y: 480, width: 480, text: "+229 XX XX XX XX  •  [votre-academie.com]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#FDE68A" }),
        ...cornerMarks(1600, 640, 20, 24, "#FACC15", 2)
      ] }]
    }
  });

  // =========================================================================
  // 52 — (BONUS) GRAND CONCERT GOSPEL & LOUANGE — NUIT & OR
  // =========================================================================
  list.push({
    key: "pro-52-affiche-concert-gospel-or",
    title: "Concert Gospel & Louange Live — Or",
    description: "Affiche scénique majestueuse pour grand concert gospel, nuit de louange ou festival chrétien : projecteurs dorés, foule en adoration, date monumentale et billetterie Standard / VIP. 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "musique-concerts-soirees", collectionCode: "D",
    styleTag: "Scène Dorée & Majestic", sector: "Musique & Soirées", designType: "Affiche",
    dominantColor: "#B45309", eventType: "Concert gospel", clientType: "Églises & Producteurs",
    tags: ["concert", "gospel", "louange", "or", "live", "soiree", "billetterie", "editable", "psd"],
    color: "#0A0703", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Concert Gospel & Louange Live — Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#0A0703", objects: [
        img({ name: "Photo scène concert gospel or", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-gospel-gold.webp", crop: { zoom: 1.0, fx: 0.5, fy: 0.5 } }),
        rect({ name: "Voile haut scène", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 540, fill: linGrad(180, [{ offset: 0, color: "rgba(10,7,3,0.92)" }, { offset: 0.7, color: "rgba(10,7,3,0.52)" }, { offset: 1, color: "rgba(10,7,3,0)" }]) }),
        rect({ name: "Voile bas billets", group: "02_ARRIERE_PLAN", x: 0, y: 920, width: 1080, height: 430, fill: linGrad(180, [{ offset: 0, color: "rgba(10,7,3,0)" }, { offset: 0.4, color: "rgba(10,7,3,0.9)" }, { offset: 1, color: "#090603" }]) }),
        txt({ name: "Organisateur", group: "09_LOGOS", x: 64, y: 66, width: 952, text: "[VOTRE COLLECTIF / ÉGLISE] PRÉSENTE", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: "#FDE68A", align: "center", letterSpacing: 4 }),
        txt({ name: "Titre concert", group: "05_TITRES", x: 54, y: 120, width: 972, text: "CONCERT\nGOSPEL LIVE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 158, fill: "#FFFFFF", align: "center", lineHeight: 0.88, letterSpacing: 4 }),
        txt({ name: "Sous-titre édition", group: "06_TEXTES", x: 64, y: 404, width: 952, text: "UNE SOIRÉE DE LOUANGE, D’ESPOIR & D’ADORATION", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 23, fill: "#F59E0B", align: "center", letterSpacing: 2 }),
        // Ticket pills
        rect({ name: "Pill invités", group: "07_FORMES", x: 130, y: 952, width: 820, height: 54, rx: 27, fill: "rgba(245,158,11,0.22)", stroke: "#FDE047", strokeWidth: 2 }),
        txt({ name: "Txt invités", group: "06_TEXTES", x: 130, y: 966, width: 820, text: "AVEC : [ARTISTE 1]  •  [CHORALE INVITÉE]  •  [ARTISTE 2]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#FEF08A", align: "center" }),
        txt({ name: "Date lieu grand", group: "10_COORDONNEES", x: 64, y: 1034, width: 952, text: "[SAM. XX MOIS 2026]  •  [18H00]  •  [PALAIS / SALLE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 30, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Pass standard", group: "07_FORMES", x: 164, y: 1106, width: 356, height: 78, rx: 14, fill: "rgba(255,255,255,0.12)", stroke: "#FDE047", strokeWidth: 2 }),
        txt({ name: "Txt standard", group: "10_COORDONNEES", x: 164, y: 1126, width: 356, text: "STANDARD : [X XXX F]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Pass VIP", group: "07_FORMES", x: 560, y: 1106, width: 356, height: 78, rx: 14, fill: "#F59E0B" }),
        txt({ name: "Txt VIP", group: "10_COORDONNEES", x: 560, y: 1126, width: 356, text: "TICKET VIP : [XX XXX F]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#0F172A", align: "center" }),
        txt({ name: "Infoline concert", group: "10_COORDONNEES", x: 64, y: 1236, width: 952, text: "RÉSERVATIONS & INFOLINE : +229 XX XX XX XX  •  +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FDE68A", align: "center" })
      ] }]
    }
  });

  // =========================================================================
  // 53 — (BONUS) INVITATION SOIRÉE BLANCHE VIP — IVOIRE & CHAMPAGNE
  // =========================================================================
  list.push({
    key: "pro-53-flyer-soiree-blanche-vip",
    title: "Soirée Blanche Rooftop VIP — Champagne",
    description: "Invitation chic et lumineuse pour soirée blanche, afterwork VIP ou gala estival : palette nacrée et or champagne, portrait tailleur ivoire, dress code, date et réservation RSVP. 100 % éditable.",
    category: "Print & papeterie", collectionSlug: "musique-concerts-soirees", collectionCode: "D",
    styleTag: "Chic Blanc & Champagne", sector: "Musique & Soirées", designType: "Invitation",
    dominantColor: "#A16207", eventType: "Soirée blanche VIP", clientType: "Lounges & Événementiel",
    tags: ["soiree-blanche", "vip", "rooftop", "champagne", "gala", "chic", "white-party", "editable", "psd"],
    color: "#FAF8F4", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Soirée Blanche Rooftop VIP — Champagne",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#FAF8F4", objects: [
        rect({ name: "Fond nacré champagne", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(180, [{ offset: 0, color: "#FFFFFF" }, { offset: 1, color: "#F5EFE3" }]) }),
        rect({ name: "Cadre double or", group: "08_ELEMENTS_DECORATIFS", x: 38, y: 38, width: 1004, height: 1274, fill: "none", stroke: "#C99A2E", strokeWidth: 2 }),
        ell({ name: "Arche photo", group: "07_FORMES", x: 204, y: 120, width: 672, height: 672, fill: "#FFFFFF", stroke: "#C99A2E", strokeWidth: 5 }),
        img({ name: "Portrait chic blanc", group: "03_IMAGES_PRINCIPALES", x: 214, y: 130, width: 652, height: 652, src: "/studio/img/pro-bday-woman-white.webp", clipShape: "circle" }),
        txt({ name: "Badge exclusive", group: "06_TEXTES", x: 80, y: 74, width: 920, text: "I N V I T A T I O N   E X C L U S I V E", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 19, fill: "#A16207", align: "center", letterSpacing: 5 }),
        txt({ name: "Titre soirée blanche", group: "05_TITRES", x: 64, y: 842, width: 952, text: "Soirée Blanche", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 104, fill: "#1C1917", align: "center" }),
        txt({ name: "Sous-titre rooftop", group: "06_TEXTES", x: 64, y: 970, width: 952, text: "ROOFTOP LOUNGE  •  DJ SET  •  COCKTAIL VIP", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#B45309", align: "center", letterSpacing: 3 }),
        rect({ name: "Filet central or", group: "08_ELEMENTS_DECORATIFS", x: 380, y: 1024, width: 320, height: 2, fill: "#C99A2E" }),
        txt({ name: "Date & Heure", group: "10_COORDONNEES", x: 64, y: 1052, width: 952, text: "SAMEDI [XX MOIS 2026]   •   À PARTIR DE [20H00]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 28, fill: "#1C1917", align: "center" }),
        txt({ name: "Lieu rooftop", group: "10_COORDONNEES", x: 64, y: 1106, width: 952, text: "[TERRASSE / HÔTEL, QUARTIER, VILLE]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: "#57534E", align: "center" }),
        rect({ name: "Barre dress code", group: "10_COORDONNEES", x: 164, y: 1180, width: 752, height: 78, rx: 39, fill: "#1C1917" }),
        txt({ name: "Txt dress code & rsvp", group: "10_COORDONNEES", x: 164, y: 1204, width: 752, text: "DRESS CODE : TOUT BLANC  •  RSVP : +229 XX XX XX XX", fontFamily: "DM Sans", fontWeight: 700, fontSize: 23, fill: "#FDE68A", align: "center", letterSpacing: 1 })
      ] }]
    }
  });

  return list;
}

(async () => {
  const templates = buildTemplates();
  const metaOut = [];

  for (const t of templates) {
    t.doc.width = t.width;
    t.doc.height = t.height;
    const jsonPath = path.join(TPL_DIR, `${t.key}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(t.doc, null, 2));

    const svg = await renderDocToSvgAsync(t.doc);
    const showPath = path.join(SHOW_DIR, `${t.key}.webp`);
    const thumbPath = path.join(SHOW_DIR, `${t.key}-t.webp`);

    const fullBuf = await sharp(Buffer.from(svg))
      .resize({ width: Math.min(1080, t.width), withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();
    fs.writeFileSync(showPath, fullBuf);

    await sharp(fullBuf)
      .resize({ width: 500, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(thumbPath);

    metaOut.push({
      title: t.title, description: t.description, category: t.category,
      collectionSlug: t.collectionSlug, collectionCode: t.collectionCode,
      proSeries: true, styleTag: t.styleTag, sector: t.sector,
      designType: t.designType, dominantColor: t.dominantColor,
      eventType: t.eventType, clientType: t.clientType, tags: t.tags,
      format: "psd", file_path: `/demo/files/${t.key}.psd`,
      thumb_path: `/demo/thumbs/${t.key}.webp`,
      width: t.width, height: t.height,
      size: fullBuf.length + 1800000, color: t.color
    });
    console.log("BUILT", t.key, t.doc.pages[0].objects.length + " objs", Math.round(fullBuf.length / 1024) + "KB");
  }

  fs.writeFileSync(META_OUT, JSON.stringify(metaOut, null, 2));
  console.log("DONE_PRO53:", metaOut.length);
})();
