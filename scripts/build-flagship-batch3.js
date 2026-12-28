"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { renderDocToSvgAsync, loadFont } = require("../lib/psd-writer");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const SHOW_DIR = path.join(ROOT, "public", "showcase");
const META_OUT = path.join(ROOT, "lib", "catalog-pro35-meta.json");

fs.mkdirSync(TPL_DIR, { recursive: true });
fs.mkdirSync(SHOW_DIR, { recursive: true });

let _seq = 1;
const uid = (p) => `${p}c${(_seq++).toString(36)}`;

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

function chatIcon(x, y, size, color, group = "10_COORDONNEES") {
  const s = size / 24;
  return pth({
    name: "Icône WhatsApp", group, x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M12 2C6.48 2 2 6.26 2 11.5c0 2.02.67 3.89 1.81 5.42L2.5 22l5.3-1.39C9.12 21.18 10.53 21.5 12 21.5c5.52 0 10-4.26 10-9.5S17.52 2 12 2zm0 2c4.42 0 8 3.36 8 7.5s-3.58 7.5-8 7.5c-1.32 0-2.57-.3-3.68-.83l-.43-.21-2.83.74.76-2.7-.28-.42A7.2 7.2 0 0 1 4 11.5C4 7.36 7.58 4 12 4z",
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

function buildTemplates() {
  const list = [];

  // =========================================================================
  // 18 — ÉTIQUETTE JUS NATURELS (BISSAP, MANGUE & GINGEMBRE)
  // =========================================================================
  list.push({
    key: "pro-18-etiquette-jus-bissap-mangue",
    title: "Étiquette Jus Naturels — Bissap & Mangue",
    description: "Étiquette enveloppante lumineuse pour jus artisanaux (bissap, mangue, gingembre-ananas) : trio de bouteilles en verre sur bois, bandeau hibiscus, ingrédients et commande WhatsApp. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "textile-packaging-publicite", collectionCode: "L",
    styleTag: "Tropical & Solaire", sector: "Restauration & Alimentation", designType: "Étiquette",
    dominantColor: "#881337", eventType: "Packaging produit", clientType: "Producteurs & Jus artisanaux",
    tags: ["etiquette", "jus", "bissap", "mangue", "gingembre", "boisson", "packaging", "naturel", "editable", "psd"],
    color: "#7F1D1D", width: 1600, height: 580,
    doc: {
      format: "gratlab", version: 1, name: "Étiquette Jus Naturels — Bissap & Mangue",
      pages: [{ name: "Page 1", width: 1600, height: 580, background: "#FFF9EE", objects: [
        rect({ name: "Fond crème solaire", group: "01_FOND", x: 0, y: 0, width: 1600, height: 580, fill: linGrad(90, [{ offset: 0, color: "#580C25" }, { offset: 0.34, color: "#881337" }, { offset: 0.345, color: "#FFF7E6" }, { offset: 1, color: "#FFF7E6" }]) }),
        img({ name: "Photo 3 bouteilles jus naturels", group: "03_IMAGES_PRINCIPALES", x: 540, y: 0, width: 780, height: 580, src: "/studio/img/pro-fresh-juice.webp" }),
        rect({ name: "Fondu gauche photo", group: "02_ARRIERE_PLAN", x: 520, y: 0, width: 120, height: 580, fill: linGrad(90, [{ offset: 0, color: "#FFF7E6" }, { offset: 1, color: "rgba(255,247,230,0)" }]) }),
        rect({ name: "Panneau droit info", group: "02_ARRIERE_PLAN", x: 1240, y: 0, width: 360, height: 580, fill: linGrad(90, [{ offset: 0, color: "rgba(255,247,230,0)" }, { offset: 0.22, color: "#FFF7E6" }, { offset: 1, color: "#FEF3C7" }]) }),
        rect({ name: "Filet or séparateur", group: "08_ELEMENTS_DECORATIFS", x: 548, y: 0, width: 8, height: 580, fill: "#F59E0B" }),
        txt({ name: "Badge 100% naturel", group: "06_TEXTES", x: 56, y: 64, width: 420, text: "100% PUR FRUIT  •  PRESSÉ À FROID", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#FCD34D", letterSpacing: 2 }),
        txt({ name: "Nom de la marque", group: "05_TITRES", x: 56, y: 108, width: 430, text: "[SAVEURS\nDU SOLEIL]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 74, fill: "#FFFFFF", lineHeight: 1.02 }),
        rect({ name: "Pastille saveurs", group: "07_FORMES", x: 56, y: 298, width: 410, height: 54, rx: 27, fill: "#F59E0B" }),
        txt({ name: "Liste saveurs", group: "06_TEXTES", x: 56, y: 311, width: 410, text: "BISSAP • MANGUE • GINGEMBRE", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 21, fill: "#450A1F", align: "center", letterSpacing: 0.8 }),
        txt({ name: "Mention fraîcheur", group: "06_TEXTES", x: 56, y: 382, width: 420, text: "Sans colorant ni conservateur.\nAgiter avant de déguster bien frais.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: "#FDE68A", lineHeight: 1.4 }),
        txt({ name: "Contenance", group: "06_TEXTES", x: 56, y: 492, width: 320, text: "VOLUME : [330 ML]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", letterSpacing: 1 }),
        txt({ name: "Titre ingrédients", group: "06_TEXTES", x: 1296, y: 82, width: 260, text: "INGRÉDIENTS", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#881337", letterSpacing: 1.2 }),
        txt({ name: "Liste ingrédients", group: "06_TEXTES", x: 1296, y: 120, width: 270, text: "Fleurs d’hibiscus, pulpe\nde mangue mûre, racine\nde gingembre, ananas,\nmenthe & citron vert.", fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#44403C", lineHeight: 1.42 }),
        rect({ name: "Ligne contact droite", group: "08_ELEMENTS_DECORATIFS", x: 1296, y: 316, width: 220, height: 2, fill: "#F59E0B" }),
        txt({ name: "Label commande", group: "10_COORDONNEES", x: 1296, y: 344, width: 260, text: "COMMANDES GROS", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#881337", letterSpacing: 1 }),
        phoneIcon(1296, 386, 22, "#881337", "10_COORDONNEES"),
        txt({ name: "Numéro contact", group: "10_COORDONNEES", x: 1326, y: 382, width: 250, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#1C1917" }),
        txt({ name: "Ville producteur", group: "10_COORDONNEES", x: 1296, y: 446, width: 260, text: "[Quartier, Ville]\nLivraison à domicile", fontFamily: "DM Sans", fontWeight: 600, fontSize: 17, fill: "#78716C", lineHeight: 1.38 }),
        ...cornerMarks(1600, 580, 14, 22, "#F59E0B", 2)
      ] }]
    }
  });

  // =========================================================================
  // 19 — STICKER ROND JUS NATUREL (ÉMERAUDE & MANGUE)
  // =========================================================================
  list.push({
    key: "pro-19-sticker-rond-jus-naturel",
    title: "Sticker Rond — Jus Artisanal & Frais",
    description: "Autocollant circulaire pour bouteille ou gobelet de jus naturel : anneau vert émeraude, photo studio de jus mangue/bissap/gingembre, typographie ensoleillée et contact rapide. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "textile-packaging-publicite", collectionCode: "L",
    styleTag: "Frais & Botanique", sector: "Restauration & Alimentation", designType: "Sticker rond",
    dominantColor: "#047857", eventType: "Packaging produit", clientType: "Artisans & Bars à jus",
    tags: ["sticker", "rond", "jus", "naturel", "bissap", "mangue", "packaging", "vert", "editable", "psd"],
    color: "#FFFFFF", width: 1080, height: 1080,
    doc: {
      format: "gratlab", version: 1, name: "Sticker Rond — Jus Artisanal & Frais",
      pages: [{ name: "Page 1", width: 1080, height: 1080, background: "#FFFFFF", objects: [
        ell({ name: "Anneau vert émeraude", group: "01_FOND", x: 52, y: 52, width: 976, height: 976, fill: "#047857" }),
        ell({ name: "Anneau doré fin", group: "08_ELEMENTS_DECORATIFS", x: 74, y: 74, width: 932, height: 932, fill: "#F59E0B" }),
        img({ name: "Photo jus frais", group: "03_IMAGES_PRINCIPALES", x: 86, y: 86, width: 908, height: 908, src: "/studio/img/pro-juice-square.webp", clipShape: "circle" }),
        ell({ name: "Voile crème haut", group: "02_ARRIERE_PLAN", x: 204, y: 120, width: 672, height: 228, fill: radGrad(50, 42, 65, [{ offset: 0, color: "rgba(255,251,235,0.96)" }, { offset: 0.72, color: "rgba(255,251,235,0.65)" }, { offset: 1, color: "rgba(255,251,235,0)" }]) }),
        txt({ name: "Nom de la marque", group: "05_TITRES", x: 200, y: 148, width: 680, text: "[VOTRE MARQUE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 34, fill: "#065F46", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 160, y: 196, width: 760, text: "Jus Naturel", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 108, fill: "#7C2D12", align: "center" }),
        txt({ name: "Saveur", group: "06_TEXTES", x: 220, y: 318, width: 640, text: "MANGUE  •  BISSAP  •  GINGEMBRE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#047857", align: "center", letterSpacing: 2.5 }),
        rect({ name: "Bandeau contact bas", group: "10_COORDONNEES", x: 170, y: 796, width: 740, height: 90, rx: 45, fill: "#047857", stroke: "#FDE68A", strokeWidth: 4 }),
        phoneIcon(226, 824, 34, "#FDE047", "10_COORDONNEES"),
        txt({ name: "Téléphone", group: "10_COORDONNEES", x: 274, y: 817, width: 576, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 42, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Pastille fraîcheur", group: "07_FORMES", x: 372, y: 902, width: 336, height: 38, rx: 19, fill: "#064E3B" }),
        txt({ name: "Mention conservation", group: "06_TEXTES", x: 372, y: 910, width: 336, text: "À SERVIR BIEN FRAIS", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#FDE68A", align: "center", letterSpacing: 2.5 }),
        ell({ name: "Repère découpe", group: "00_GUIDES", x: 34, y: 34, width: 1012, height: 1012, fill: "none", stroke: "#CBD5E1", strokeWidth: 1.5, strokeDash: [10, 8] })
      ] }]
    }
  });

  // =========================================================================
  // 20 — ÉTIQUETTE PIMENT NOIR LUXE (NOIR MAT & OR)
  // =========================================================================
  list.push({
    key: "pro-20-etiquette-piment-noir-luxe",
    title: "Étiquette Piment Gourmet — Noir Mat & Or",
    description: "Étiquette haut de gamme pour bocal de shito, piment noir fumé ou condiment artisanal : fond noir mat luxueux, cadres géométriques dorés, médaillon photo d’épices et typographie épurée. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "textile-packaging-publicite", collectionCode: "L",
    styleTag: "Luxe & Épicerie fine", sector: "Restauration & Alimentation", designType: "Étiquette",
    dominantColor: "#D4AF37", eventType: "Packaging produit", clientType: "Épiceries fines & Chefs",
    tags: ["etiquette", "luxe", "noir", "or", "shito", "piment", "gourmet", "packaging", "editable", "psd"],
    color: "#111114", width: 1600, height: 580,
    doc: {
      format: "gratlab", version: 1, name: "Étiquette Piment Gourmet — Noir Mat & Or",
      pages: [{ name: "Page 1", width: 1600, height: 580, background: "#0E0E11", objects: [
        rect({ name: "Fond noir velours", group: "01_FOND", x: 0, y: 0, width: 1600, height: 580, fill: radGrad(50, 50, 62, [{ offset: 0, color: "#1E1A16" }, { offset: 0.7, color: "#0D0D10" }, { offset: 1, color: "#060607" }]) }),
        rect({ name: "Double cadre or ext", group: "08_ELEMENTS_DECORATIFS", x: 26, y: 26, width: 1548, height: 528, fill: "none", stroke: "#D4AF37", strokeWidth: 3 }),
        rect({ name: "Double cadre or int", group: "08_ELEMENTS_DECORATIFS", x: 38, y: 38, width: 1524, height: 504, fill: "none", stroke: "#D4AF37", strokeWidth: 1, opacity: 0.55 }),
        img({ name: "Photo planche épices (droite)", group: "03_IMAGES_PRINCIPALES", x: 1090, y: 74, width: 432, height: 432, src: "/studio/img/pro-shito-board.webp", clipShape: "circle" }),
        ell({ name: "Cercle or autour épices", group: "08_ELEMENTS_DECORATIFS", x: 1082, y: 66, width: 448, height: 448, fill: "none", stroke: "#D4AF37", strokeWidth: 3 }),
        txt({ name: "Label épicerie fine", group: "06_TEXTES", x: 78, y: 78, width: 420, text: "COLLECTION ARTISANALE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 16, fill: "#D4AF37", letterSpacing: 4 }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 78, y: 120, width: 520, text: "PIMENT\nNOIR FUMÉ", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 78, fill: "#FFFFFF", lineHeight: 0.98 }),
        rect({ name: "Filet or titre", group: "08_ELEMENTS_DECORATIFS", x: 78, y: 304, width: 180, height: 3, fill: "#D4AF37" }),
        txt({ name: "Sous-titre", group: "06_TEXTES", x: 78, y: 332, width: 460, text: "Recette authentique à base de crevettes séchées,\ngingembre frais, ail & piment sélectionné.", fontFamily: "DM Sans", fontWeight: 400, fontSize: 20, fill: "#D6D3D1", lineHeight: 1.48 }),
        txt({ name: "Poids net", group: "06_TEXTES", x: 78, y: 458, width: 400, text: "POIDS NET : [200 G]  •  INTENSITÉ : FORTE", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#FDE68A", letterSpacing: 1.2 }),
        rect({ name: "Séparateur central", group: "08_ELEMENTS_DECORATIFS", x: 642, y: 84, width: 1.5, height: 410, fill: "#D4AF37", opacity: 0.45 }),
        txt({ name: "Titre marque", group: "05_TITRES", x: 686, y: 92, width: 360, text: "[VOTRE MAISON]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 38, fill: "#D4AF37" }),
        txt({ name: "Ingrédients", group: "06_TEXTES", x: 686, y: 170, width: 360, text: "INGRÉDIENTS\nPiment, oignons, ail, gingembre,\ncrevettes, poisson fumé, huile,\nlaurier & épices douces.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 19, fill: "#E7E5E4", lineHeight: 1.45 }),
        txt({ name: "Conservation", group: "06_TEXTES", x: 686, y: 336, width: 360, text: "CONSERVATION\nConserver au sec avec une\ncouche d’huile protectrice.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 18, fill: "#A8A29E", lineHeight: 1.4 }),
        phoneIcon(686, 460, 22, "#D4AF37", "10_COORDONNEES"),
        txt({ name: "Téléphone", group: "10_COORDONNEES", x: 716, y: 456, width: 340, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#FFFFFF" }),
        ...cornerMarks(1600, 580, 12, 18, "#D4AF37", 2)
      ] }]
    }
  });

  // =========================================================================
  // 21 — STORY 9:16 PROMO YAOURT & PARFAIT
  // =========================================================================
  list.push({
    key: "pro-21-story-promo-yaourt-frais",
    title: "Story 9:16 — Promo Yaourt & Parfait Fruits",
    description: "Modèle vertical Story Instagram / Statut WhatsApp pour boisson lactée ou parfait aux fruits : éclaboussure de fraises en plein écran, badge tarif modifiable en FCFA et bouton commande directe. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "reseaux-sociaux-createurs", collectionCode: "J",
    styleTag: "Frais & Social", sector: "Restauration & Alimentation", designType: "Story",
    dominantColor: "#BE123C", eventType: "Promotion", clientType: "Commerçants & Agroalimentaire",
    tags: ["story", "whatsapp", "instagram", "yaourt", "parfait", "promo", "fraise", "vertical", "editable", "psd"],
    color: "#FFF1F2", width: 1080, height: 1920,
    doc: {
      format: "gratlab", version: 1, name: "Story 9:16 — Promo Yaourt & Parfait Fruits",
      pages: [{ name: "Page 1", width: 1080, height: 1920, background: "#FFF1F2", objects: [
        rect({ name: "Fond dégradé frais", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1920, fill: linGrad(180, [{ offset: 0, color: "#0369A1" }, { offset: 0.45, color: "#E0F2FE" }, { offset: 1, color: "#FFF1F2" }]) }),
        img({ name: "Photo fraises & lait", group: "03_IMAGES_PRINCIPALES", x: 0, y: 540, width: 1080, height: 1080, src: "/studio/img/pro-strawberry-splash.webp" }),
        rect({ name: "Voile bas lisible", group: "02_ARRIERE_PLAN", x: 0, y: 1460, width: 1080, height: 460, fill: linGrad(180, [{ offset: 0, color: "rgba(136,19,55,0)" }, { offset: 0.35, color: "#881337" }, { offset: 1, color: "#4C0519" }]) }),
        rect({ name: "Badge nouveauté", group: "07_FORMES", x: 290, y: 118, width: 500, height: 64, rx: 32, fill: "#FFFFFF" }),
        txt({ name: "Texte badge", group: "06_TEXTES", x: 290, y: 134, width: 500, text: "DISPONIBLE CHAQUE JOUR", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#0369A1", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre story", group: "05_TITRES", x: 64, y: 224, width: 952, text: "Pause Fraîcheur\n& Plaisir !", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 102, fill: "#FFFFFF", align: "center", lineHeight: 1.04 }),
        txt({ name: "Sous-titre", group: "06_TEXTES", x: 96, y: 458, width: 888, text: "Yaourt à boire & Parfait aux fraises 100% naturel", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#0C4A6E", align: "center" }),
        ell({ name: "Macaron prix FCFA", group: "07_FORMES", x: 726, y: 1120, width: 270, height: 270, fill: "#E11D48", stroke: "#FFFFFF", strokeWidth: 8 }),
        txt({ name: "Mention dès", group: "06_TEXTES", x: 726, y: 1184, width: 270, text: "DÈS", fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#FDE68A", align: "center", letterSpacing: 3 }),
        txt({ name: "Montant FCFA", group: "05_TITRES", x: 726, y: 1218, width: 270, text: "[1 000]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 58, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Devise", group: "06_TEXTES", x: 726, y: 1292, width: 270, text: "FCFA", fontFamily: "DM Sans", fontWeight: 800, fontSize: 26, fill: "#FFFFFF", align: "center", letterSpacing: 2 }),
        rect({ name: "Bouton WhatsApp", group: "10_COORDONNEES", x: 110, y: 1624, width: 860, height: 112, rx: 56, fill: "#16A34A", stroke: "#FFFFFF", strokeWidth: 5 }),
        chatIcon(168, 1656, 48, "#FFFFFF", "10_COORDONNEES"),
        txt({ name: "CTA commande", group: "10_COORDONNEES", x: 220, y: 1652, width: 690, text: "COMMANDER : +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 38, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Mention livraison", group: "06_TEXTES", x: 120, y: 1780, width: 840, text: "LIVRAISON RAPIDE • [QUARTIER, VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#FDE68A", align: "center", letterSpacing: 2 }),
        ...cornerMarks(1080, 1920, 34, 42, "#FFFFFF", 3)
      ] }]
    }
  });

  // =========================================================================
  // 22 — AFFICHE MARIAGE PRESTIGE COUPLE (ÉMERAUDE & OR)
  // =========================================================================
  list.push({
    key: "pro-22-affiche-mariage-couple-or",
    title: "Affiche Mariage Prestige — Émeraude & Or",
    description: "Affiche verticale de mariage ou dot haut de gamme avec portrait de couple encadré en arche dorée sur fond vert émeraude royal, dates, programme et RSVP. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Royal & Or", sector: "Célébrations & Événements", designType: "Affiche",
    dominantColor: "#064E3B", eventType: "Mariage", clientType: "Particuliers",
    tags: ["mariage", "dot", "couple", "emeraude", "or", "affiche", "invitation", "editable", "psd"],
    color: "#064E3B", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Mariage Prestige — Émeraude & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#053B2D", objects: [
        rect({ name: "Fond émeraude profond", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: radGrad(50, 36, 70, [{ offset: 0, color: "#0B664E" }, { offset: 0.65, color: "#053B2D" }, { offset: 1, color: "#021F18" }]) }),
        rect({ name: "Cadre or extérieur", group: "08_ELEMENTS_DECORATIFS", x: 42, y: 42, width: 996, height: 1266, fill: "none", stroke: "#D4AF37", strokeWidth: 3 }),
        rect({ name: "Arche or autour photo", group: "08_ELEMENTS_DECORATIFS", x: 184, y: 170, width: 712, height: 676, rx: 356, fill: "none", stroke: "#E5C158", strokeWidth: 5 }),
        img({ name: "Photo couple mariés", group: "03_IMAGES_PRINCIPALES", x: 202, y: 188, width: 676, height: 640, src: "/studio/img/pro-wedding-couple.webp", rx: 320 }),
        rect({ name: "Fondu bas portrait", group: "02_ARRIERE_PLAN", x: 176, y: 700, width: 728, height: 162, fill: linGrad(180, [{ offset: 0, color: "rgba(5,59,45,0)" }, { offset: 0.72, color: "#053B2D" }, { offset: 1, color: "#053B2D" }]) }),
        txt({ name: "Surtitre union", group: "06_TEXTES", x: 120, y: 88, width: 840, text: "INVITATION DE MARIAGE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#E5C158", align: "center", letterSpacing: 6 }),
        txt({ name: "Prénoms du couple", group: "05_TITRES", x: 60, y: 874, width: 960, text: "[Prénom] & [Prénom]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 90, fill: "#F9E29C", align: "center" }),
        txt({ name: "Phrase invitation", group: "06_TEXTES", x: 120, y: 992, width: 840, text: "Ont l’honneur de vous convier à célébrer leur union sacrée", fontFamily: "DM Sans", fontWeight: 500, fontSize: 26, fill: "#ECFDF5", align: "center" }),
        rect({ name: "Filet or date", group: "08_ELEMENTS_DECORATIFS", x: 320, y: 1054, width: 440, height: 2, fill: "#D4AF37" }),
        txt({ name: "Date & Heure", group: "05_TITRES", x: 100, y: 1078, width: 880, text: "SAMEDI [XX MOIS 20XX]  •  À [14H00]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FFFFFF", align: "center", letterSpacing: 1.5 }),
        txt({ name: "Lieu réception", group: "06_TEXTES", x: 120, y: 1138, width: 840, text: "[SALLE / PAROISSE] — [QUARTIER, VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#E5C158", align: "center", letterSpacing: 1.5 }),
        txt({ name: "RSVP contact", group: "10_COORDONNEES", x: 120, y: 1218, width: 840, text: "RSVP : +229 XX XX XX XX  •  DRESS CODE : [ÉMERAUDE & OR]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#A7F3D0", align: "center", letterSpacing: 1 }),
        ...cornerMarks(1080, 1350, 26, 30, "#D4AF37", 2)
      ] }]
    }
  });

  // =========================================================================
  // 23 — SAVE THE DATE MINIMALISTE IVOIRE
  // =========================================================================
  list.push({
    key: "pro-23-save-the-date-minimal-ivoire",
    title: "Save The Date — Minimaliste Ivoire",
    description: "Modèle Save the Date épuré style magazine de mariage : photo plein bord en arche, papier lin ivoire, date monumentale et coordonnées sobres. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Minimaliste & Éditorial", sector: "Célébrations & Événements", designType: "Save the date",
    dominantColor: "#C2B29F", eventType: "Mariage", clientType: "Particuliers",
    tags: ["save the date", "mariage", "minimaliste", "ivoire", "couple", "arch", "editorial", "editable", "psd"],
    color: "#F7F2EA", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Save The Date — Minimaliste Ivoire",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#F7F2EA", objects: [
        rect({ name: "Fond lin ivoire", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: "#F7F2EA" }),
        txt({ name: "Surtitre Save the Date", group: "05_TITRES", x: 80, y: 84, width: 920, text: "SAVE THE DATE", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 54, fill: "#292524", align: "center", letterSpacing: 9 }),
        txt({ name: "Prénoms discrets", group: "06_TEXTES", x: 100, y: 162, width: 880, text: "[PRÉNOM]  &  [PRÉNOM]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 40, fill: "#78716C", align: "center" }),
        img({ name: "Photo couple éditoriale", group: "03_IMAGES_PRINCIPALES", x: 150, y: 248, width: 780, height: 790, src: "/studio/img/pro-wedding-couple.webp", rx: 24 }),
        rect({ name: "Cadre fin autour photo", group: "08_ELEMENTS_DECORATIFS", x: 132, y: 230, width: 816, height: 826, rx: 32, fill: "none", stroke: "#A8A29E", strokeWidth: 2 }),
        txt({ name: "Date monumentale", group: "05_TITRES", x: 100, y: 1086, width: 880, text: "[XX . XX . 20XX]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 80, fill: "#1C1917", align: "center", letterSpacing: 4 }),
        txt({ name: "Ville et note", group: "06_TEXTES", x: 120, y: 1206, width: 840, text: "[VILLE, PAYS]  •  INVITATION FORMELLE À SUIVRE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#78716C", align: "center", letterSpacing: 3 }),
        ...cornerMarks(1080, 1350, 28, 28, "#A8A29E", 2)
      ] }]
    }
  });

  // =========================================================================
  // 24 — INVITATION ANNIVERSAIRE HOMME — BLEU NUIT & ARGENT
  // =========================================================================
  list.push({
    key: "pro-24-invitation-anniversaire-homme-nuit",
    title: "Anniversaire Homme — Bleu Nuit & Or",
    description: "Affiche d’anniversaire chic pour homme en smoking : fond bleu nuit charbon, grand chiffre d’âge doré, portrait studio élégant et informations soirée VIP. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Chic & Masculin", sector: "Célébrations & Événements", designType: "Affiche",
    dominantColor: "#1E293B", eventType: "Anniversaire", clientType: "Particuliers",
    tags: ["anniversaire", "homme", "bleu nuit", "or", "gala", "smoking", "vip", "editable", "psd"],
    color: "#0F172A", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Homme — Bleu Nuit & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#0B111A", objects: [
        rect({ name: "Fond nuit charbon", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(160, [{ offset: 0, color: "#1E293B" }, { offset: 0.6, color: "#0B111A" }, { offset: 1, color: "#020617" }]) }),
        img({ name: "Portrait homme smoking", group: "03_IMAGES_PRINCIPALES", x: 240, y: 40, width: 820, height: 1094, src: "/studio/img/pro-mens-gala.webp" }),
        rect({ name: "Fondu gauche sombre", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 520, height: 1350, fill: linGrad(90, [{ offset: 0, color: "#0B111A" }, { offset: 0.62, color: "rgba(11,17,26,0.88)" }, { offset: 1, color: "rgba(11,17,26,0)" }]) }),
        rect({ name: "Fondu bas noir", group: "02_ARRIERE_PLAN", x: 0, y: 920, width: 1080, height: 430, fill: linGrad(180, [{ offset: 0, color: "rgba(2,6,23,0)" }, { offset: 0.55, color: "#020617" }, { offset: 1, color: "#020617" }]) }),
        rect({ name: "Barre or verticale", group: "08_ELEMENTS_DECORATIFS", x: 68, y: 120, width: 6, height: 180, fill: "#D4AF37" }),
        txt({ name: "Surtitre événement", group: "06_TEXTES", x: 96, y: 120, width: 380, text: "JOYEUX\nANNIVERSAIRE", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 32, fill: "#D4AF37", lineHeight: 1.2, letterSpacing: 3 }),
        txt({ name: "Âge monumental", group: "05_TITRES", x: 86, y: 230, width: 340, text: "[40]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 138, fill: "#FFFFFF" }),
        txt({ name: "Libellé ans", group: "06_TEXTES", x: 96, y: 408, width: 300, text: "ANS D’EXCELLENCE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 19, fill: "#94A3B8", letterSpacing: 2.5 }),
        txt({ name: "Nom du célébrant", group: "05_TITRES", x: 68, y: 966, width: 944, text: "[PRÉNOM & NOM]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 78, fill: "#F5DE9E", align: "left" }),
        txt({ name: "Programme soirée", group: "06_TEXTES", x: 68, y: 1076, width: 920, text: "DÎNER DE GALA & SOIRÉE PRIVÉE", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 26, fill: "#FFFFFF", letterSpacing: 2 }),
        rect({ name: "Filet or bas", group: "08_ELEMENTS_DECORATIFS", x: 68, y: 1134, width: 944, height: 2, fill: "#D4AF37", opacity: 0.7 }),
        txt({ name: "Date heure lieu", group: "10_COORDONNEES", x: 68, y: 1166, width: 640, text: "SAMEDI [XX MOIS 20XX] • [20H00]\n[HÔTEL / LOUNGE — VILLE]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: "#E2E8F0", lineHeight: 1.4 }),
        rect({ name: "Badge RSVP", group: "10_COORDONNEES", x: 706, y: 1166, width: 306, height: 84, rx: 10, fill: "#D4AF37" }),
        txt({ name: "Texte RSVP", group: "10_COORDONNEES", x: 706, y: 1180, width: 306, text: "RSVP WHATSAPP\n+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 21, fill: "#0F172A", align: "center", lineHeight: 1.3 }),
        ...cornerMarks(1080, 1350, 26, 30, "#D4AF37", 2)
      ] }]
    }
  });

  // =========================================================================
  // 25 — MENU BANQUET MARIAGE FLORAL (A4/A5 VERTICAL)
  // =========================================================================
  list.push({
    key: "pro-25-menu-banquet-mariage-floral",
    title: "Menu de Mariage — Floral & Or",
    description: "Carte menu de réception de mariage coordonnée au faire-part floral : papier ivoire, roses aquarelle, double filet doré et sections Entrée, Plat, Dessert & Boissons modifiables. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "anniversaires-mariages-celebrations", collectionCode: "A",
    styleTag: "Floral & Romantique", sector: "Célébrations & Événements", designType: "Menu",
    dominantColor: "#C89B3C", eventType: "Mariage", clientType: "Traiteurs & Particuliers",
    tags: ["menu", "mariage", "banquet", "floral", "roses", "ivoire", "or", "table", "editable", "psd"],
    color: "#FCF9F2", width: 1080, height: 1528,
    doc: {
      format: "gratlab", version: 1, name: "Menu de Mariage — Floral & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1528, background: "#FCF9F2", objects: [
        img({ name: "Fond floral aquarelle", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1528, src: "/studio/img/pro-wedding-floral.webp" }),
        rect({ name: "Carte centrale translucide", group: "02_ARRIERE_PLAN", x: 96, y: 96, width: 888, height: 1336, rx: 8, fill: "rgba(252,249,242,0.88)", stroke: "#C9A24D", strokeWidth: 3 }),
        rect({ name: "Cadre or fin int", group: "08_ELEMENTS_DECORATIFS", x: 112, y: 112, width: 856, height: 1304, rx: 4, fill: "none", stroke: "#DFC179", strokeWidth: 1.5 }),
        txt({ name: "Titre Menu", group: "05_TITRES", x: 140, y: 174, width: 800, text: "Menu", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 120, fill: "#1C1917", align: "center" }),
        txt({ name: "Noms des mariés", group: "06_TEXTES", x: 160, y: 318, width: 760, text: "[PRÉNOM] & [PRÉNOM]  •  [XX MOIS 20XX]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#991B1B", align: "center", letterSpacing: 3 }),
        rect({ name: "Filet sous titre", group: "08_ELEMENTS_DECORATIFS", x: 420, y: 372, width: 240, height: 2, fill: "#C9A24D" }),
        txt({ name: "Entrée titre", group: "06_TEXTES", x: 160, y: 428, width: 760, text: "ENTRÉE", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#B8862B", align: "center", letterSpacing: 5 }),
        txt({ name: "Entrée texte", group: "06_TEXTES", x: 180, y: 472, width: 720, text: "Velouté exotique ou Assiette de fraîcheur\ncrevettes marinées & avocat citronné", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 28, fill: "#292524", align: "center", lineHeight: 1.4 }),
        txt({ name: "Plat titre", group: "06_TEXTES", x: 160, y: 618, width: 760, text: "PLAT PRINCIPAL", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#B8862B", align: "center", letterSpacing: 5 }),
        txt({ name: "Plat texte", group: "06_TEXTES", x: 180, y: 662, width: 720, text: "Poulet braisé aux herbes ou Poisson capitaine\nRiz parfumé, alloco doré & sauce maison", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 28, fill: "#292524", align: "center", lineHeight: 1.4 }),
        txt({ name: "Dessert titre", group: "06_TEXTES", x: 160, y: 808, width: 760, text: "DESSERT", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#B8862B", align: "center", letterSpacing: 5 }),
        txt({ name: "Dessert texte", group: "06_TEXTES", x: 180, y: 852, width: 720, text: "Pièce montée des mariés aux fruits rouges\n& farandole de verrines glacées", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 28, fill: "#292524", align: "center", lineHeight: 1.4 }),
        txt({ name: "Boissons titre", group: "06_TEXTES", x: 160, y: 998, width: 760, text: "BOISSONS", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 22, fill: "#B8862B", align: "center", letterSpacing: 5 }),
        txt({ name: "Boissons texte", group: "06_TEXTES", x: 180, y: 1042, width: 720, text: "Bissap glacé • Jus de gingembre & ananas\nChampagne d’honneur • Eaux minérales", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 28, fill: "#292524", align: "center", lineHeight: 1.4 }),
        rect({ name: "Filet bas", group: "08_ELEMENTS_DECORATIFS", x: 420, y: 1200, width: 240, height: 2, fill: "#C9A24D" }),
        txt({ name: "Remerciement", group: "06_TEXTES", x: 160, y: 1244, width: 760, text: "Merci de partager ce moment de bonheur avec nous.", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 29, fill: "#991B1B", align: "center" }),
        txt({ name: "Table num", group: "06_TEXTES", x: 160, y: 1320, width: 760, text: "TABLE N° [XX]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#78716C", align: "center", letterSpacing: 4 }),
        ...cornerMarks(1080, 1528, 30, 30, "#C9A24D", 2)
      ] }]
    }
  });

  // =========================================================================
  // 26 — CARTE / POST PÂTISSERIE & GÂTEAUX SUR COMMANDE (ROSE GOLD)
  // =========================================================================
  list.push({
    key: "pro-26-sticker-gateau-traiteur-luxe",
    title: "Post Pâtisserie Luxe — Gâteaux & Wedding Cakes",
    description: "Visuel carré éditorial pour pâtissière ou cake designer : gâteau à étages orné de roses blush et feuille d’or sur marbre blanc, typographie fine rose gold et bouton commande WhatsApp. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "restauration-alimentation", collectionCode: "F",
    styleTag: "Raffiné & Rose Gold", sector: "Restauration & Alimentation", designType: "Post Instagram",
    dominantColor: "#B76E79", eventType: "Mariage & Anniversaire", clientType: "Pâtisseries & Traiteurs",
    tags: ["gateau", "wedding cake", "patisserie", "luxe", "marbre", "rose gold", "post", "editable", "psd"],
    color: "#F6EFE9", width: 1080, height: 1080,
    doc: {
      format: "gratlab", version: 1, name: "Post Pâtisserie Luxe — Gâteaux & Wedding Cakes",
      pages: [{ name: "Page 1", width: 1080, height: 1080, background: "#F6EFE9", objects: [
        img({ name: "Photo gâteau floral marbre", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1080, src: "/studio/img/pro-wedding-cake.webp" }),
        rect({ name: "Voile gauche lisible", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 520, height: 1080, fill: linGrad(90, [{ offset: 0, color: "rgba(248,242,237,0.92)" }, { offset: 0.72, color: "rgba(248,242,237,0.48)" }, { offset: 1, color: "rgba(248,242,237,0)" }]) }),
        rect({ name: "Cadre intérieur fin", group: "08_ELEMENTS_DECORATIFS", x: 34, y: 34, width: 1012, height: 1012, fill: "none", stroke: "#B76E79", strokeWidth: 2, opacity: 0.65 }),
        txt({ name: "Nom de l’atelier", group: "06_TEXTES", x: 76, y: 92, width: 420, text: "[ATELIER PÂTISSERIE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#9F1239", letterSpacing: 3.5 }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 76, y: 152, width: 460, text: "Gâteaux\nd’Exception", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 84, fill: "#292524", lineHeight: 1.02 }),
        rect({ name: "Filet rose gold", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 356, width: 120, height: 3, fill: "#B76E79" }),
        txt({ name: "Prestations", group: "06_TEXTES", x: 76, y: 390, width: 380, text: "• Wedding Cakes sur mesure\n• Gâteaux d’anniversaire\n• Sweet Tables & Cupcakes\n• Livraison soignée", fontFamily: "DM Sans", fontWeight: 600, fontSize: 23, fill: "#44403C", lineHeight: 1.62 }),
        rect({ name: "Bouton commande", group: "10_COORDONNEES", x: 76, y: 868, width: 428, height: 78, rx: 39, fill: "#881337" }),
        chatIcon(108, 891, 32, "#FDE68A", "10_COORDONNEES"),
        txt({ name: "Numéro WhatsApp", group: "10_COORDONNEES", x: 148, y: 888, width: 330, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 28, fill: "#FFFFFF" }),
        txt({ name: "Note délai", group: "06_TEXTES", x: 76, y: 970, width: 400, text: "Commande 72h à l’avance • [VILLE]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 17, fill: "#78716C" })
      ] }]
    }
  });

  // =========================================================================
  // 27 — AFFICHE VEILLÉE DE LOUANGE & PRIÈRE (VERTICALE)
  // =========================================================================
  list.push({
    key: "pro-27-affiche-veillee-louange-vertical",
    title: "Affiche Veillée de Louange — Pourpre & Or",
    description: "Affiche verticale spectaculaire pour veillée de prière, concert gospel ou rencontre chrétienne : photo de louange teintée pourpre, rayons ambrés, thème monumental et bandeau programme/infoline. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "eglises-communications-religieuses", collectionCode: "C",
    styleTag: "Spirituel & Cinéma", sector: "Églises & Associations", designType: "Affiche",
    dominantColor: "#991B1B", eventType: "Veillée de prière", clientType: "Églises & Chorales",
    tags: ["eglise", "veillee", "louange", "gospel", "priere", "affiche", "concert", "pourpre", "or", "editable", "psd"],
    color: "#3B0A0A", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Veillée de Louange — Pourpre & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#230406", objects: [
        img({ name: "Photo louange gospel", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1080, src: "/studio/img/pro-youth-worship.webp" }),
        rect({ name: "Dégradé cinéma pourpre", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(180, [{ offset: 0, color: "rgba(35,4,6,0.72)" }, { offset: 0.42, color: "rgba(127,29,29,0.28)" }, { offset: 0.72, color: "#36070A" }, { offset: 1, color: "#1A0304" }]) }),
        rect({ name: "Badge église haut", group: "09_LOGOS", x: 240, y: 74, width: 600, height: 54, rx: 27, fill: "rgba(250,204,21,0.18)", stroke: "#FACC15", strokeWidth: 2 }),
        txt({ name: "Nom de l’église", group: "09_LOGOS", x: 240, y: 88, width: 600, text: "[NOM DE L’ÉGLISE / MINISTÈRE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 19, fill: "#FDE047", align: "center", letterSpacing: 2 }),
        txt({ name: "Surtitre événement", group: "06_TEXTES", x: 100, y: 690, width: 880, text: "GRANDE VEILLÉE D’ADORATION", fontFamily: "DM Sans", fontWeight: 800, fontSize: 26, fill: "#FDE047", align: "center", letterSpacing: 4 }),
        txt({ name: "Titre monumental", group: "05_TITRES", x: 60, y: 734, width: 960, text: "NUIT DE GLOIRE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 152, fill: "#FFFFFF", align: "center", letterSpacing: 4 }),
        txt({ name: "Sous-titre thème", group: "05_TITRES", x: 100, y: 888, width: 880, text: "Thème : « [Votre verset ou thème] »", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 38, fill: "#FED7AA", align: "center" }),
        rect({ name: "Boîte date/heure/lieu", group: "10_COORDONNEES", x: 84, y: 992, width: 912, height: 152, rx: 16, fill: "#FFFFFF" }),
        rect({ name: "Séparateur 1", group: "10_COORDONNEES", x: 388, y: 1020, width: 2, height: 96, fill: "#E5E7EB" }),
        rect({ name: "Séparateur 2", group: "10_COORDONNEES", x: 692, y: 1020, width: 2, height: 96, fill: "#E5E7EB" }),
        txt({ name: "Date", group: "10_COORDONNEES", x: 100, y: 1024, width: 274, text: "DATE\n[VEN. XX MOIS]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#7F1D1D", align: "center", lineHeight: 1.4 }),
        txt({ name: "Heure", group: "10_COORDONNEES", x: 404, y: 1024, width: 274, text: "HEURE\n[21H00 – AUBE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#7F1D1D", align: "center", lineHeight: 1.4 }),
        txt({ name: "Lieu", group: "10_COORDONNEES", x: 708, y: 1024, width: 274, text: "LIEU\n[AUDITORIUM]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#7F1D1D", align: "center", lineHeight: 1.4 }),
        txt({ name: "Orateur et entrée", group: "06_TEXTES", x: 84, y: 1184, width: 912, text: "ORATEUR : [PASTEUR / INVITÉ]  •  ENTRÉE LIBRE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FDE68A", align: "center", letterSpacing: 1.5 }),
        txt({ name: "Infoline", group: "10_COORDONNEES", x: 84, y: 1244, width: 912, text: "INFOLINE : +229 XX XX XX XX  •  [VILLE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FFFFFF", align: "center" }),
        ...cornerMarks(1080, 1350, 24, 30, "#FACC15", 2)
      ] }]
    }
  });

  // =========================================================================
  // 28 — BANNIÈRE WEB / FACEBOOK CONFÉRENCE JEUNESSE (BLEU ROYAL & OR)
  // =========================================================================
  list.push({
    key: "pro-28-banniere-web-conference-jeunesse",
    title: "Bannière Conférence Jeunesse — Bleu Royal & Or",
    description: "Couverture Facebook ou bannière événementielle panoramique pour séminaire jeunesse, campus ou église : bleu cobalt dynamique, bande or et photo de louange intégrée. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "eglises-communications-religieuses", collectionCode: "C",
    styleTag: "Dynamique & Moderne", sector: "Églises & Associations", designType: "Bannière",
    dominantColor: "#1D4ED8", eventType: "Conférence", clientType: "Églises & Associations",
    tags: ["banniere", "facebook", "conference", "jeunesse", "bleu", "or", "eglise", "seminaire", "editable", "psd"],
    color: "#1E3A8A", width: 1600, height: 640,
    doc: {
      format: "gratlab", version: 1, name: "Bannière Conférence Jeunesse — Bleu Royal & Or",
      pages: [{ name: "Page 1", width: 1600, height: 640, background: "#0F296B", objects: [
        img({ name: "Photo assemblée droite", group: "03_IMAGES_PRINCIPALES", x: 760, y: 0, width: 840, height: 640, src: "/studio/img/pro-youth-worship.webp" }),
        rect({ name: "Filtre bleu cobalt", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1600, height: 640, fill: linGrad(90, [{ offset: 0, color: "#0B1F52" }, { offset: 0.48, color: "#1D4ED8" }, { offset: 0.65, color: "rgba(29,78,216,0.52)" }, { offset: 1, color: "rgba(11,31,82,0.45)" }]) }),
        rect({ name: "Liseré or haut", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 0, width: 1600, height: 10, fill: "#FACC15" }),
        rect({ name: "Badge édition", group: "07_FORMES", x: 76, y: 88, width: 320, height: 48, rx: 24, fill: "#FACC15" }),
        txt({ name: "Texte badge", group: "06_TEXTES", x: 76, y: 100, width: 320, text: "ÉDITION 2026 • IMPACT", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#0F296B", align: "center", letterSpacing: 1.5 }),
        txt({ name: "Titre bannière", group: "05_TITRES", x: 76, y: 166, width: 840, text: "FORUM DE LA JEUNESSE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 112, fill: "#FFFFFF", letterSpacing: 3 }),
        txt({ name: "Sous-titre", group: "06_TEXTES", x: 76, y: 294, width: 780, text: "Leadership • Inspiration • Communion fraternelle", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 36, fill: "#FDE68A" }),
        rect({ name: "Ligne séparatrice", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 374, width: 520, height: 3, fill: "#FACC15" }),
        txt({ name: "Infos pratiques", group: "10_COORDONNEES", x: 76, y: 406, width: 800, text: "[SAM. XX MOIS 20XX]  •  [09H00]\n[PALAIS DES CONGRÈS / AUDITORIUM — VILLE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 24, fill: "#FFFFFF", lineHeight: 1.48 }),
        txt({ name: "Contact inscription", group: "10_COORDONNEES", x: 76, y: 528, width: 680, text: "INSCRIPTION GRATUITE : +229 XX XX XX XX", fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#93C5FD", letterSpacing: 1.5 }),
        ...cornerMarks(1600, 640, 20, 26, "#FACC15", 2)
      ] }]
    }
  });

  // =========================================================================
  // 29 — AFFICHE REMISE DE PRIX & CONCOURS SCOLAIRE (VERT & ORANGE)
  // =========================================================================
  list.push({
    key: "pro-29-affiche-remise-prix-scolaire",
    title: "Affiche Concours & Prix Scolaires — Émeraude",
    description: "Affiche institutionnelle pour remise de prix, bourses ou olympiades scolaires : vert académique et orange dynamique, photo réelle des lots (vélo & fournitures) et calendrier en 3 blocs. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Institutionnel & Éducatif", sector: "Éducation & Formation", designType: "Affiche",
    dominantColor: "#047857", eventType: "Concours scolaire", clientType: "Écoles & ONG",
    tags: ["concours", "ecole", "bourse", "prix", "education", "olympiades", "vert", "orange", "editable", "psd"],
    color: "#064E3B", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Concours & Prix Scolaires — Émeraude",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#065F46", objects: [
        rect({ name: "Fond vert institutionnel", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(180, [{ offset: 0, color: "#047857" }, { offset: 1, color: "#022C22" }]) }),
        rect({ name: "Bandeau blanc logos haut", group: "09_LOGOS", x: 0, y: 0, width: 1080, height: 138, fill: "#FFFFFF" }),
        txt({ name: "Emplacement logos", group: "09_LOGOS", x: 80, y: 48, width: 920, text: "[LOGO ÉCOLE]     •     [LOGO PARTENAIRE]     •     [LOGO ONG]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#64748B", align: "center", letterSpacing: 2 }),
        rect({ name: "Pastille orange titre", group: "07_FORMES", x: 112, y: 196, width: 856, height: 84, rx: 14, fill: "#EA580C" }),
        txt({ name: "Surtitre concours", group: "05_TITRES", x: 112, y: 206, width: 856, text: "GRAND CONCOURS D’EXCELLENCE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 58, fill: "#FFFFFF", align: "center", letterSpacing: 3 }),
        txt({ name: "Matière / Année", group: "05_TITRES", x: 80, y: 300, width: 920, text: "EDITION 2026 • MATHÉMATIQUES & SCIENCES", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 32, fill: "#FDE68A", align: "center" }),
        img({ name: "Photo lots (vélo & fournitures)", group: "03_IMAGES_PRINCIPALES", x: 170, y: 374, width: 740, height: 500, src: "/studio/img/pro-edu-prizes.webp", rx: 28 }),
        rect({ name: "Cadre photo lots", group: "08_ELEMENTS_DECORATIFS", x: 170, y: 374, width: 740, height: 500, rx: 28, fill: "none", stroke: "#F97316", strokeWidth: 5 }),
        rect({ name: "Cartouche orange calendrier", group: "07_FORMES", x: 64, y: 924, width: 952, height: 220, rx: 24, fill: "#EA580C" }),
        txt({ name: "Étape 1", group: "06_TEXTES", x: 84, y: 958, width: 290, text: "INSCRIPTIONS\nDu [01] au [30] Mois\nGratuit / [XXXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", lineHeight: 1.55 }),
        txt({ name: "Étape 2", group: "06_TEXTES", x: 396, y: 958, width: 290, text: "PRÉSÉLECTION\nSamedi [XX Mois]\n[08H00] précises", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", lineHeight: 1.55 }),
        txt({ name: "Étape 3", group: "06_TEXTES", x: 708, y: 958, width: 290, text: "FINALE & PRIX\nSamedi [XX Mois]\n[09H00] • Remise", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", lineHeight: 1.55 }),
        rect({ name: "Trait cal 1", group: "08_ELEMENTS_DECORATIFS", x: 384, y: 966, width: 2, height: 136, fill: "rgba(255,255,255,0.45)" }),
        rect({ name: "Trait cal 2", group: "08_ELEMENTS_DECORATIFS", x: 696, y: 966, width: 2, height: 136, fill: "rgba(255,255,255,0.45)" }),
        rect({ name: "Barre contact bas", group: "10_COORDONNEES", x: 160, y: 1196, width: 760, height: 78, rx: 39, fill: "#FFFFFF" }),
        phoneIcon(214, 1221, 28, "#047857", "10_COORDONNEES"),
        txt({ name: "Numéros contacts", group: "10_COORDONNEES", x: 256, y: 1216, width: 616, text: "+229 XX XX XX XX  /  XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 28, fill: "#064E3B", align: "center" }),
        txt({ name: "Classes concernées", group: "06_TEXTES", x: 80, y: 1292, width: 920, text: "CLASSES : CM2 • 3ÈME • 1ÈRE  •  [VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#A7F3D0", align: "center", letterSpacing: 2 })
      ] }]
    }
  });

  // =========================================================================
  // 30 — BANNIÈRE PÂTISSERIE & BOULANGERIE (CHOCOLAT & CRÈME)
  // =========================================================================
  list.push({
    key: "pro-30-banniere-patisserie-commandes",
    title: "Bannière Pâtisserie — Croissants & Douceurs",
    description: "Couverture large pour boulangerie, salon de thé ou pâtisserie artisanale : photo ensoleillée de croissants, éclairs, cupcakes et tartelettes sur marbre blanc, encadré chocolat et commande rapide. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "restauration-alimentation", collectionCode: "F",
    styleTag: "Gourmand & Lumineux", sector: "Restauration & Alimentation", designType: "Bannière",
    dominantColor: "#5C2D16", eventType: "Vente quotidienne", clientType: "Boulangeries & Pâtisseries",
    tags: ["banniere", "patisserie", "boulangerie", "croissant", "eclair", "cupcake", "chocolat", "editable", "psd"],
    color: "#FDF7F0", width: 1600, height: 640,
    doc: {
      format: "gratlab", version: 1, name: "Bannière Pâtisserie — Croissants & Douceurs",
      pages: [{ name: "Page 1", width: 1600, height: 640, background: "#FDF7F0", objects: [
        img({ name: "Photo pâtisseries sur marbre", group: "03_IMAGES_PRINCIPALES", x: 400, y: 0, width: 1200, height: 640, src: "/studio/img/pro-bakery-box.webp" }),
        rect({ name: "Voile crème gauche", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 620, height: 640, fill: linGrad(90, [{ offset: 0, color: "#3E1F10" }, { offset: 0.72, color: "#4A2511" }, { offset: 1, color: "rgba(74,37,17,0)" }]) }),
        txt({ name: "Surtitre artisan", group: "06_TEXTES", x: 64, y: 88, width: 460, text: "PÂTISSERIE ARTISANALE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#F59E0B", letterSpacing: 4 }),
        txt({ name: "Nom de la maison", group: "05_TITRES", x: 64, y: 128, width: 480, text: "[Maison\nSucrée]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 82, fill: "#FFFFFF", lineHeight: 0.98 }),
        txt({ name: "Offre", group: "06_TEXTES", x: 64, y: 318, width: 460, text: "Viennoiseries dorées, éclairs au chocolat,\ncupcakes & tartelettes aux fruits frais.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 21, fill: "#FDE68A", lineHeight: 1.45 }),
        rect({ name: "Bouton commande", group: "10_COORDONNEES", x: 64, y: 444, width: 410, height: 70, rx: 35, fill: "#F59E0B" }),
        phoneIcon(94, 465, 26, "#3E1F10", "10_COORDONNEES"),
        txt({ name: "Téléphone", group: "10_COORDONNEES", x: 132, y: 461, width: 320, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#3E1F10" }),
        txt({ name: "Horaires", group: "06_TEXTES", x: 64, y: 540, width: 460, text: "Ouvert 7j/7 • [06H30 – 20H00] • [VILLE]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#FED7AA" })
      ] }]
    }
  });

  // =========================================================================
  // 31 — CARTE TRAITEUR GALA (NOIR & ROUGE CARMIN)
  // =========================================================================
  list.push({
    key: "pro-31-carte-traiteur-gala-noir-rouge",
    title: "Carte Traiteur & Événements — Noir & Rouge",
    description: "Carte horizontale professionnelle pour service traiteur, mariage, baptême et séminaire : portrait de chef sur fond sombre, plat circulaire de jollof et bandeau WhatsApp. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "restauration-alimentation", collectionCode: "F",
    styleTag: "Chic & Gastronomique", sector: "Restauration & Alimentation", designType: "Carte promotionnelle",
    dominantColor: "#DC2626", eventType: "Traiteur", clientType: "Traiteurs & Chefs",
    tags: ["traiteur", "chef", "carte", "gala", "mariage", "rouge", "noir", "restaurant", "editable", "psd"],
    color: "#0A0A0C", width: 1400, height: 900,
    doc: {
      format: "gratlab", version: 1, name: "Carte Traiteur & Événements — Noir & Rouge",
      pages: [{ name: "Page 1", width: 1400, height: 900, background: "#0A0A0C", objects: [
        rect({ name: "Fond noir profond", group: "01_FOND", x: 0, y: 0, width: 1400, height: 900, fill: radGrad(75, 45, 70, [{ offset: 0, color: "#3B0A0C" }, { offset: 0.65, color: "#0B0B0D" }, { offset: 1, color: "#050506" }]) }),
        img({ name: "Portrait chef droite", group: "03_IMAGES_PRINCIPALES", x: 760, y: 0, width: 640, height: 900, src: "/studio/img/pro-chef-tilapia.webp" }),
        rect({ name: "Fondu gauche chef", group: "02_ARRIERE_PLAN", x: 740, y: 0, width: 220, height: 900, fill: linGrad(90, [{ offset: 0, color: "#0B0B0D" }, { offset: 1, color: "rgba(11,11,13,0)" }]) }),
        rect({ name: "Bandeau rouge bas", group: "07_FORMES", x: 0, y: 816, width: 1400, height: 84, fill: "#B91C1C" }),
        txt({ name: "Surtitre traiteur", group: "06_TEXTES", x: 72, y: 74, width: 600, text: "SERVICE TRAITEUR D’EXCEPTION", fontFamily: "DM Sans", fontWeight: 800, fontSize: 19, fill: "#FACC15", letterSpacing: 3 }),
        txt({ name: "Nom du traiteur", group: "05_TITRES", x: 72, y: 120, width: 680, text: "Les Saveurs\ndu Chef", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 94, fill: "#FFFFFF", lineHeight: 0.98 }),
        txt({ name: "Prestations", group: "06_TEXTES", x: 72, y: 344, width: 580, text: "MARIAGES  •  BAPTÊMES  •  ANNIVERSAIRES\nBUFFETS D’ENTREPRISE  •  LIVRAISON MIDI", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 22, fill: "#FCA5A5", lineHeight: 1.5 }),
        img({ name: "Médaillon plat signature", group: "03_IMAGES_PRINCIPALES", x: 72, y: 468, width: 248, height: 248, src: "/studio/img/pro-dish-jollof.webp", clipShape: "circle" }),
        ell({ name: "Anneau or plat", group: "08_ELEMENTS_DECORATIFS", x: 72, y: 468, width: 248, height: 248, fill: "none", stroke: "#FACC15", strokeWidth: 4 }),
        rect({ name: "Cartouche prix", group: "07_FORMES", x: 356, y: 500, width: 350, height: 184, rx: 18, fill: "rgba(255,255,255,0.08)", stroke: "#DC2626", strokeWidth: 2 }),
        txt({ name: "Label menu", group: "06_TEXTES", x: 380, y: 526, width: 300, text: "MENUS À PARTIR DE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#FCA5A5", align: "center", letterSpacing: 2 }),
        txt({ name: "Prix FCFA", group: "05_TITRES", x: 380, y: 562, width: 300, text: "[1 500]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 64, fill: "#FACC15", align: "center" }),
        txt({ name: "Devise", group: "06_TEXTES", x: 380, y: 636, width: 300, text: "FCFA / PERSONNE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "center", letterSpacing: 1.5 }),
        chatIcon(72, 840, 34, "#FDE047", "10_COORDONNEES"),
        txt({ name: "Contact bas", group: "10_COORDONNEES", x: 118, y: 838, width: 1210, text: "COMMANDES & DEVIS : +229 XX XX XX XX   •   [QUARTIER, VILLE]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 28, fill: "#FFFFFF" }),
        ...cornerMarks(1400, 900, 22, 28, "#FACC15", 2)
      ] }]
    }
  });

  // =========================================================================
  // 32 — STORY 9:16 MENU DU MIDI EXPRESS (SAFRAN & CHARBON)
  // =========================================================================
  list.push({
    key: "pro-32-story-menu-midi-express",
    title: "Story 9:16 — Menu du Midi Express",
    description: "Statut WhatsApp et Story Instagram pour restaurant ou maquis : plat de jollof fumant plein écran, 4 plats modifiables avec prix en FCFA et bouton commande express. 100 % éditable dans GratLab Studio.",
    category: "Réseaux sociaux", collectionSlug: "restauration-alimentation", collectionCode: "F",
    styleTag: "Chaleureux & Express", sector: "Restauration & Alimentation", designType: "Story",
    dominantColor: "#D97706", eventType: "Menu quotidien", clientType: "Restaurants & Maquis",
    tags: ["story", "menu", "midi", "whatsapp", "jollof", "maquis", "livraison", "restaurant", "editable", "psd"],
    color: "#1C1917", width: 1080, height: 1920,
    doc: {
      format: "gratlab", version: 1, name: "Story 9:16 — Menu du Midi Express",
      pages: [{ name: "Page 1", width: 1080, height: 1920, background: "#14110F", objects: [
        img({ name: "Photo festin jollof", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 960, src: "/studio/img/pro-jollof-feast.webp" }),
        rect({ name: "Dégradé bas charbon", group: "02_ARRIERE_PLAN", x: 0, y: 600, width: 1080, height: 1320, fill: linGrad(180, [{ offset: 0, color: "rgba(20,17,15,0)" }, { offset: 0.25, color: "#14110F" }, { offset: 1, color: "#0C0A09" }]) }),
        rect({ name: "Badge ouverture", group: "07_FORMES", x: 260, y: 82, width: 560, height: 64, rx: 32, fill: "#D97706" }),
        txt({ name: "Label midi", group: "06_TEXTES", x: 260, y: 98, width: 560, text: "LIVRAISON DÈS 11H30", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#FFFFFF", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre menu", group: "05_TITRES", x: 76, y: 824, width: 928, text: "MENU DU JOUR", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 136, fill: "#FDE047", align: "center", letterSpacing: 4 }),
        txt({ name: "Date du jour", group: "06_TEXTES", x: 76, y: 968, width: 928, text: "[VENDREDI XX MOIS]  •  [NOM DU RESTAURANT]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#E7E5E4", align: "center", letterSpacing: 2 }),
        rect({ name: "Carte menu", group: "07_FORMES", x: 84, y: 1044, width: 912, height: 486, rx: 28, fill: "#211C18", stroke: "#D97706", strokeWidth: 3 }),
        txt({ name: "Plat 1", group: "06_TEXTES", x: 132, y: 1094, width: 610, text: "Riz Jollof & Poulet braisé", fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FFFFFF" }),
        txt({ name: "Prix 1", group: "06_TEXTES", x: 720, y: 1094, width: 228, text: "[2 000 F]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FACC15", align: "right" }),
        rect({ name: "Ligne 1", group: "08_ELEMENTS_DECORATIFS", x: 132, y: 1166, width: 816, height: 1.5, fill: "#44403C" }),
        txt({ name: "Plat 2", group: "06_TEXTES", x: 132, y: 1196, width: 610, text: "Attiéké & Tilapia grillé", fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FFFFFF" }),
        txt({ name: "Prix 2", group: "06_TEXTES", x: 720, y: 1196, width: 228, text: "[2 500 F]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FACC15", align: "right" }),
        rect({ name: "Ligne 2", group: "08_ELEMENTS_DECORATIFS", x: 132, y: 1268, width: 816, height: 1.5, fill: "#44403C" }),
        txt({ name: "Plat 3", group: "06_TEXTES", x: 132, y: 1298, width: 610, text: "Alloco doré & Brochettes", fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FFFFFF" }),
        txt({ name: "Prix 3", group: "06_TEXTES", x: 720, y: 1298, width: 228, text: "[1 500 F]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FACC15", align: "right" }),
        rect({ name: "Ligne 3", group: "08_ELEMENTS_DECORATIFS", x: 132, y: 1370, width: 816, height: 1.5, fill: "#44403C" }),
        txt({ name: "Plat 4", group: "06_TEXTES", x: 132, y: 1400, width: 610, text: "Jus de Bissap / Gingembre", fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FFFFFF" }),
        txt({ name: "Prix 4", group: "06_TEXTES", x: 720, y: 1400, width: 228, text: "[500 F]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FACC15", align: "right" }),
        rect({ name: "CTA WhatsApp", group: "10_COORDONNEES", x: 100, y: 1612, width: 880, height: 112, rx: 56, fill: "#16A34A" }),
        chatIcon(164, 1644, 48, "#FFFFFF", "10_COORDONNEES"),
        txt({ name: "Numéro WhatsApp", group: "10_COORDONNEES", x: 220, y: 1640, width: 690, text: "COMMANDER : +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 36, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Adresse bas", group: "06_TEXTES", x: 100, y: 1768, width: 880, text: "[QUARTIER, VILLE]  •  SUR PLACE & À EMPORTER", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#A8A29E", align: "center", letterSpacing: 1.5 })
      ] }]
    }
  });

  // =========================================================================
  // 33 — AFFICHE SALON DE COIFFURE & TRESSES (TERRACOTTA & OR)
  // =========================================================================
  list.push({
    key: "pro-33-affiche-salon-coiffure-tresses",
    title: "Affiche Coiffure & Tresses — Terracotta & Or",
    description: "Visuel éditorial chaleureux pour salon de coiffure africaine, nattes, tresses et soins capillaires : portrait lumineux aux tresses ornées d’or, liste des prestations et réservation WhatsApp. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "beaute-mode-prestations", collectionCode: "G",
    styleTag: "Beauté & Éditorial", sector: "Beauté & Mode", designType: "Affiche",
    dominantColor: "#B4653E", eventType: "Prestation beauté", clientType: "Salons de coiffure",
    tags: ["coiffure", "tresses", "salon", "beaute", "terracotta", "or", "nattes", "afro", "editable", "psd"],
    color: "#B4653E", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Affiche Coiffure & Tresses — Terracotta & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#A35834", objects: [
        img({ name: "Portrait coiffure tresses", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-salon-braids.webp" }),
        rect({ name: "Dégradé haut lisible", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 1080, height: 420, fill: linGrad(180, [{ offset: 0, color: "rgba(67,29,14,0.82)" }, { offset: 1, color: "rgba(67,29,14,0)" }]) }),
        rect({ name: "Dégradé bas chocolat", group: "02_ARRIERE_PLAN", x: 0, y: 840, width: 1080, height: 510, fill: linGrad(180, [{ offset: 0, color: "rgba(42,16,8,0)" }, { offset: 0.42, color: "rgba(42,16,8,0.88)" }, { offset: 1, color: "#210C06" }]) }),
        txt({ name: "Nom du salon", group: "05_TITRES", x: 76, y: 66, width: 928, text: "[STUDIO BEAUTÉ & TRESSES]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FDE68A", align: "center", letterSpacing: 5 }),
        txt({ name: "Titre principal", group: "05_TITRES", x: 64, y: 110, width: 952, text: "L’Art des Tresses", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 104, fill: "#FFFFFF", align: "center" }),
        txt({ name: "Prestations", group: "06_TEXTES", x: 84, y: 970, width: 912, text: "BOX BRAIDS  •  KNOTLESS  •  NATTES COLLÉES  •  SOINS NATURELS", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 25, fill: "#FDE68A", align: "center", letterSpacing: 1 }),
        rect({ name: "Filet or", group: "08_ELEMENTS_DECORATIFS", x: 240, y: 1034, width: 600, height: 2, fill: "#F59E0B" }),
        txt({ name: "Sous-titre tarif", group: "06_TEXTES", x: 100, y: 1062, width: 880, text: "Prestations sur rendez-vous à partir de [XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 26, fill: "#FFFFFF", align: "center" }),
        rect({ name: "Bouton RDV", group: "10_COORDONNEES", x: 180, y: 1142, width: 720, height: 84, rx: 42, fill: "#F59E0B" }),
        chatIcon(240, 1168, 34, "#2A1008", "10_COORDONNEES"),
        txt({ name: "Numéro RDV", group: "10_COORDONNEES", x: 290, y: 1164, width: 550, text: "RDV : +229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 32, fill: "#2A1008", align: "center" }),
        txt({ name: "Adresse", group: "06_TEXTES", x: 100, y: 1254, width: 880, text: "[QUARTIER, VILLE]  •  MARDI – DIMANCHE", fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#FCD34D", align: "center", letterSpacing: 2 })
      ] }]
    }
  });

  // =========================================================================
  // 34 — CATALOGUE DE TARIFS BEAUTÉ & SOINS (CRÈME & BORDEAUX)
  // =========================================================================
  list.push({
    key: "pro-34-catalogue-tarifs-beaute",
    title: "Grille de Tarifs Beauté — Crème & Bordeaux",
    description: "Modèle de liste de prix structurée pour institut de beauté, marque cosmétique ou esthéticienne : photo studio éclat de peau, lignes de tarifs éditables en FCFA et contact réservation. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "beaute-mode-prestations", collectionCode: "G",
    styleTag: "Éditorial & Propre", sector: "Beauté & Mode", designType: "Catalogue tarifs",
    dominantColor: "#7F1D1D", eventType: "Grille tarifaire", clientType: "Instituts & Cosmétiques",
    tags: ["tarifs", "prix", "beaute", "institut", "cosmetique", "soins", "bordeaux", "fcfa", "editable", "psd"],
    color: "#FAF5F0", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Grille de Tarifs Beauté — Crème & Bordeaux",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#FAF5F0", objects: [
        rect({ name: "Fond crème doux", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: "#FAF5F0" }),
        rect({ name: "Bandeau bordeaux haut", group: "07_FORMES", x: 0, y: 0, width: 1080, height: 390, fill: "#5A1220" }),
        img({ name: "Portrait soin éclat", group: "03_IMAGES_PRINCIPALES", x: 676, y: 40, width: 350, height: 350, src: "/studio/img/pro-glow-skincare.webp", clipShape: "circle" }),
        ell({ name: "Anneau or portrait", group: "08_ELEMENTS_DECORATIFS", x: 670, y: 34, width: 362, height: 362, fill: "none", stroke: "#E5C158", strokeWidth: 4 }),
        txt({ name: "Marque institut", group: "06_TEXTES", x: 68, y: 84, width: 560, text: "[VOTRE INSTITUT]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FDE68A", letterSpacing: 4 }),
        txt({ name: "Titre tarifs", group: "05_TITRES", x: 68, y: 128, width: 580, text: "Nos Tarifs\n& Soins", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 88, fill: "#FFFFFF", lineHeight: 0.98 }),
        // 5 Clean editable price rows
        txt({ name: "Soin 1", group: "06_TEXTES", x: 76, y: 468, width: 640, text: "Soin visage éclat profond", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#1C1917" }),
        txt({ name: "Prix 1", group: "06_TEXTES", x: 730, y: 468, width: 270, text: "[XX XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#7F1D1D", align: "right" }),
        rect({ name: "Séparateur 1", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 534, width: 928, height: 1.5, fill: "#D6CFC7" }),
        txt({ name: "Soin 2", group: "06_TEXTES", x: 76, y: 568, width: 640, text: "Gommage corps & hydratation", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#1C1917" }),
        txt({ name: "Prix 2", group: "06_TEXTES", x: 730, y: 568, width: 270, text: "[XX XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#7F1D1D", align: "right" }),
        rect({ name: "Séparateur 2", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 634, width: 928, height: 1.5, fill: "#D6CFC7" }),
        txt({ name: "Soin 3", group: "06_TEXTES", x: 76, y: 668, width: 640, text: "Maquillage soirée / mariée", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#1C1917" }),
        txt({ name: "Prix 3", group: "06_TEXTES", x: 730, y: 668, width: 270, text: "[XX XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#7F1D1D", align: "right" }),
        rect({ name: "Séparateur 3", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 734, width: 928, height: 1.5, fill: "#D6CFC7" }),
        txt({ name: "Soin 4", group: "06_TEXTES", x: 76, y: 768, width: 640, text: "Manucure & Pédicure semi-perm.", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#1C1917" }),
        txt({ name: "Prix 4", group: "06_TEXTES", x: 730, y: 768, width: 270, text: "[XX XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#7F1D1D", align: "right" }),
        rect({ name: "Séparateur 4", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 834, width: 928, height: 1.5, fill: "#D6CFC7" }),
        txt({ name: "Soin 5", group: "06_TEXTES", x: 76, y: 868, width: 640, text: "Coffret gamme éclat (3 produits)", fontFamily: "DM Sans", fontWeight: 700, fontSize: 30, fill: "#1C1917" }),
        txt({ name: "Prix 5", group: "06_TEXTES", x: 730, y: 868, width: 270, text: "[XX XXX FCFA]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#7F1D1D", align: "right" }),
        rect({ name: "Séparateur 5", group: "08_ELEMENTS_DECORATIFS", x: 76, y: 934, width: 928, height: 1.5, fill: "#D6CFC7" }),
        rect({ name: "Encadré promo coffret", group: "07_FORMES", x: 76, y: 984, width: 928, height: 120, rx: 16, fill: "#F5E9E2", stroke: "#7F1D1D", strokeWidth: 2 }),
        txt({ name: "Texte promo", group: "06_TEXTES", x: 100, y: 1018, width: 880, text: "OFFRE SPÉCIALE : −15% sur votre première séance de soin", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 32, fill: "#5A1220", align: "center" }),
        rect({ name: "Bandeau contact bas", group: "10_COORDONNEES", x: 0, y: 1170, width: 1080, height: 180, fill: "#5A1220" }),
        phoneIcon(110, 1234, 34, "#FDE68A", "10_COORDONNEES"),
        txt({ name: "Contact", group: "10_COORDONNEES", x: 158, y: 1228, width: 420, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 34, fill: "#FFFFFF" }),
        txt({ name: "Localisation", group: "10_COORDONNEES", x: 580, y: 1224, width: 420, text: "[QUARTIER, VILLE]\nSur rendez-vous", fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#FDE68A", align: "right", lineHeight: 1.38 })
      ] }]
    }
  });

  // =========================================================================
  // 35 — FLYER CONFÉRENCE BUSINESS & LEADERSHIP (BLEU ARDOISE & OR)
  // =========================================================================
  list.push({
    key: "pro-35-flyer-conference-business-luxe",
    title: "Flyer Conférence Business — Leadership & Or",
    description: "Affiche exécutive moderne pour conférence business, atelier d’entrepreneuriat ou séminaire corporate : portrait intervenant en costume, hiérarchie typographique suisse, date/lieu/tarif et contact inscription. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie", collectionSlug: "education-formation-associations", collectionCode: "I",
    styleTag: "Corporate & Exécutif", sector: "Éducation & Formation", designType: "Flyer",
    dominantColor: "#0F172A", eventType: "Conférence business", clientType: "Entrepreneurs & Agences",
    tags: ["business", "conference", "leadership", "seminaire", "entrepreneur", "flyer", "corporate", "editable", "psd"],
    color: "#0F172A", width: 1080, height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Flyer Conférence Business — Leadership & Or",
      pages: [{ name: "Page 1", width: 1080, height: 1350, background: "#0F172A", objects: [
        rect({ name: "Fond ardoise nuit", group: "01_FOND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(135, [{ offset: 0, color: "#0F172A" }, { offset: 0.6, color: "#1E293B" }, { offset: 1, color: "#020617" }]) }),
        rect({ name: "Carte blanche bas", group: "02_ARRIERE_PLAN", x: 0, y: 880, width: 1080, height: 470, fill: "#FFFFFF" }),
        rect({ name: "Barre accent or", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 874, width: 1080, height: 10, fill: "#F59E0B" }),
        img({ name: "Portrait intervenant", group: "03_IMAGES_PRINCIPALES", x: 540, y: 120, width: 520, height: 754, src: "/studio/img/pro-mens-gala.webp", rx: 24 }),
        rect({ name: "Badge Masterclass", group: "07_FORMES", x: 68, y: 112, width: 280, height: 50, rx: 6, fill: "#F59E0B" }),
        txt({ name: "Texte badge", group: "06_TEXTES", x: 68, y: 123, width: 280, text: "MASTERCLASS VIP", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 19, fill: "#0F172A", align: "center", letterSpacing: 2 }),
        txt({ name: "Titre conférence", group: "05_TITRES", x: 68, y: 196, width: 470, text: "SOMMET\nBUSINESS &\nLEADERSHIP", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 108, fill: "#FFFFFF", lineHeight: 0.94, letterSpacing: 2 }),
        txt({ name: "Sous-titre", group: "06_TEXTES", x: 68, y: 540, width: 430, text: "Stratégies concrètes pour accélérer\nvotre entreprise en 2026.", fontFamily: "DM Sans", fontWeight: 500, fontSize: 24, fill: "#CBD5E1", lineHeight: 1.44 }),
        rect({ name: "Encadré intervenant", group: "07_FORMES", x: 68, y: 694, width: 420, height: 120, rx: 12, fill: "rgba(255,255,255,0.08)", stroke: "#F59E0B", strokeWidth: 2 }),
        txt({ name: "Nom intervenant", group: "06_TEXTES", x: 96, y: 716, width: 364, text: "[PRÉNOM & NOM]\nExpert Stratégie & Finance", fontFamily: "DM Sans", fontWeight: 700, fontSize: 23, fill: "#FFFFFF", lineHeight: 1.4 }),
        txt({ name: "Colonne Date", group: "10_COORDONNEES", x: 68, y: 942, width: 300, text: "DATE & HEURE\n[SAM. XX MOIS 2026]\n[09H00 – 16H00]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#0F172A", lineHeight: 1.5 }),
        txt({ name: "Colonne Lieu", group: "10_COORDONNEES", x: 396, y: 942, width: 320, text: "LIEU\n[SALLE CONFÉRENCE]\n[QUARTIER, VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#0F172A", lineHeight: 1.5 }),
        txt({ name: "Colonne Tarif", group: "10_COORDONNEES", x: 740, y: 942, width: 272, text: "PARTICIPATION\n[XX XXX FCFA]\nPlaces limitées", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#B45309", lineHeight: 1.5 }),
        rect({ name: "Barre inscription", group: "10_COORDONNEES", x: 68, y: 1164, width: 944, height: 100, rx: 14, fill: "#0F172A" }),
        phoneIcon(118, 1197, 34, "#F59E0B", "10_COORDONNEES"),
        txt({ name: "Contact inscription", group: "10_COORDONNEES", x: 168, y: 1192, width: 800, text: "INSCRIPTIONS : +229 XX XX XX XX  •  [www.votre-site.com]", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#FFFFFF" }),
        ...cornerMarks(1080, 1350, 22, 26, "#F59E0B", 2)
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
  console.log("DONE_PRO35:", metaOut.length);
})();
