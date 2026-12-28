"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { renderDocToSvgAsync, loadFont } = require("../lib/psd-writer");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const SHOW_DIR = path.join(ROOT, "public", "showcase");
const META_OUT = path.join(ROOT, "lib", "catalog-pro17-meta.json");

fs.mkdirSync(TPL_DIR, { recursive: true });
fs.mkdirSync(SHOW_DIR, { recursive: true });

let _seq = 1;
const uid = (p) => `${p}b${(_seq++).toString(36)}`;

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
    id: uid("t"),
    type: "text",
    name: o.name || "Texte",
    group: o.group || "06_TEXTES",
    x: o.x || 0,
    y,
    baseline,
    width: o.width || 600,
    text: String(o.text || ""),
    fontFamily: fam,
    fontWeight: wt,
    italic: it,
    fontSize: fsz,
    fill: o.fill || "#FFFFFF",
    align: o.align || "left",
    letterSpacing: o.letterSpacing || 0,
    lineHeight: o.lineHeight || 1.15,
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    editable: true,
    locked: false
  };
}

function rect(o) {
  return {
    id: uid("r"),
    type: "rect",
    name: o.name || "Forme",
    group: o.group || "07_FORMES",
    x: o.x || 0,
    y: o.y || 0,
    width: o.width || 100,
    height: o.height || 100,
    rx: o.rx || 0,
    fill: o.fill == null ? "#000000" : o.fill,
    stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0,
    strokeDash: o.strokeDash || undefined,
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    locked: Boolean(o.locked)
  };
}

function ell(o) {
  return {
    id: uid("e"),
    type: "ellipse",
    name: o.name || "Cercle",
    group: o.group || "07_FORMES",
    x: o.x || 0,
    y: o.y || 0,
    width: o.width || 100,
    height: o.height || 100,
    fill: o.fill == null ? "none" : o.fill,
    stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0,
    strokeDash: o.strokeDash || undefined,
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    locked: false
  };
}

function pth(o) {
  return {
    id: uid("p"),
    type: "path",
    name: o.name || "Tracé décoratif",
    group: o.group || "08_ELEMENTS_DECORATIFS",
    x: o.x || 0,
    y: o.y || 0,
    width: o.width || 100,
    height: o.height || 100,
    scaleX: o.scaleX == null ? 1 : o.scaleX,
    scaleY: o.scaleY == null ? 1 : o.scaleY,
    d: o.d,
    fill: o.fill == null ? "none" : o.fill,
    stroke: o.stroke || null,
    strokeWidth: o.strokeWidth || 0,
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    locked: false
  };
}

function img(o) {
  return {
    id: uid("i"),
    type: "image",
    name: o.name || "Image (remplaçable)",
    group: o.group || "03_IMAGES_PRINCIPALES",
    x: o.x || 0,
    y: o.y || 0,
    width: o.width || 400,
    height: o.height || 400,
    src: o.src,
    rx: o.rx || 0,
    clipShape: o.clipShape || undefined,
    crop: o.crop || { zoom: 1, fx: 0.5, fy: 0.5 },
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    replaceable: true,
    locked: false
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

function linGrad(angle, stops) {
  return { type: "linear", angle, stops: stops.map(normStop) };
}

function radGrad(cx, cy, r, stops) {
  return { type: "radial", cx, cy, r, stops: stops.map(normStop) };
}

// Reusable vector phone icon (path coordinates scaled from 24x24 viewBox)
function phoneIcon(x, y, size, color, group = "10_COORDONNEES") {
  const s = size / 24;
  return pth({
    name: "Icône téléphone",
    group,
    x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z",
    fill: color
  });
}

// Reusable vector chat/WhatsApp icon
function chatIcon(x, y, size, color, group = "10_COORDONNEES") {
  const s = size / 24;
  return pth({
    name: "Icône WhatsApp",
    group,
    x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M12 2C6.48 2 2 6.26 2 11.5c0 2.02.67 3.89 1.81 5.42L2.5 22l5.3-1.39C9.12 21.18 10.53 21.5 12 21.5c5.52 0 10-4.26 10-9.5S17.52 2 12 2zm0 2c4.42 0 8 3.36 8 7.5s-3.58 7.5-8 7.5c-1.32 0-2.57-.3-3.68-.83l-.43-.21-2.83.74.76-2.7-.28-.42A7.2 7.2 0 0 1 4 11.5C4 7.36 7.58 4 12 4zm-2.6 3.9c-.2 0-.52.08-.8.37-.27.3-1.05 1.02-1.05 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.07 3.28 5.1 4.47 2.52.99 3.03.8 3.58.75.55-.05 1.77-.72 2.02-1.42.25-.7.25-1.3.18-1.42-.08-.12-.28-.2-.58-.35-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.95 1.17-.18.2-.35.22-.65.07-.3-.15-1.27-.46-2.42-1.48-.9-.8-1.5-1.78-1.68-2.08-.18-.3-.02-.46.13-.6.14-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.63-.92-2.23-.24-.58-.48-.5-.68-.5z",
    fill: color
  });
}

// Reusable vector droplet icon
function dropIcon(x, y, size, color, group = "08_ELEMENTS_DECORATIFS") {
  const s = size / 24;
  return pth({
    name: "Icône goutte",
    group,
    x, y, width: size, height: size, scaleX: s, scaleY: s,
    d: "M12 2.5C12 2.5 5 10.6 5 15a7 7 0 0 0 14 0c0-4.4-7-12.5-7-12.5zm-2 15.2a3.2 3.2 0 0 1-2-3.1c0-.9.4-2 1.1-3.1.2.9.6 2 1.4 2.9.8.9 1.5 1.6 1.5 2.5a1.9 1.9 0 0 1-2 .8z",
    fill: color
  });
}

function cornerMarks(W, H, pad, len, color, sw = 2.5) {
  return [
    pth({ name: "Repère HG", group: "00_GUIDES", d: `M${pad},${pad + len} L${pad},${pad} L${pad + len},${pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.65 }),
    pth({ name: "Repère HD", group: "00_GUIDES", d: `M${W - pad - len},${pad} L${W - pad},${pad} L${W - pad},${pad + len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.65 }),
    pth({ name: "Repère BG", group: "00_GUIDES", d: `M${pad},${H - pad - len} L${pad},${H - pad} L${pad + len},${H - pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.65 }),
    pth({ name: "Repère BD", group: "00_GUIDES", d: `M${W - pad - len},${H - pad} L${W - pad},${H - pad} L${W - pad},${H - pad - len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.65 })
  ];
}

function buildTemplates() {
  const list = [];

  // =========================================================================
  // 11 — BANNIÈRE / ÉTIQUETTE YAOURT À BOIRE (BLEU CIEL & FRAISE)
  // =========================================================================
  list.push({
    key: "pro-11-banniere-yaourt-frais",
    title: "Étiquette Yaourt à Boire — Frais & Fruits",
    description: "Bannière ou étiquette panoramique pour boisson lactée, yaourt à boire et parfait aux fruits : bouteille sur éclaboussure de lait, 3 médaillons produits, liste d’ingrédients et encadré WhatsApp. 100 % modifiable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "textile-packaging-publicite",
    collectionCode: "L",
    styleTag: "Frais & Commercial",
    sector: "Restauration & Alimentation",
    designType: "Étiquette",
    dominantColor: "#1D75D8",
    eventType: "Lancement produit",
    clientType: "Agroalimentaire & Commerçants",
    tags: ["etiquette", "yaourt", "boisson", "banniere", "packaging", "lait", "fraise", "agroalimentaire", "editable", "psd"],
    color: "#1B66B8",
    width: 1600,
    height: 640,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Étiquette Yaourt à Boire — Frais & Fruits",
      pages: [{
        name: "Page 1",
        width: 1600,
        height: 640,
        background: "#EAF6FF",
        objects: [
          // 01 Background sky gradient
          rect({
            name: "Dégradé ciel bleu frais", group: "01_FOND",
            x: 0, y: 0, width: 1600, height: 640,
            fill: linGrad(90, [
              { offset: 0, color: "#5CC2FA" },
              { offset: 0.45, color: "#C8EAFF" },
              { offset: 0.72, color: "#F6FBFF" },
              { offset: 1, color: "#FFFFFF" }
            ])
          }),
          // 03 Hero real yogurt splash photo centered slightly right
          img({
            name: "Photo bouteille & éclaboussure lait", group: "03_IMAGES_PRINCIPALES",
            x: 340, y: -40, width: 1020, height: 700,
            src: "/studio/img/pro-yogurt-splash.webp"
          }),
          // Smooth left sky seam feather so bottle blends naturally into sky gradient
          rect({
            name: "Fondu ciel bord gauche photo", group: "02_ARRIERE_PLAN",
            x: 320, y: 0, width: 220, height: 640,
            fill: linGrad(90, [
              { offset: 0, color: "rgba(124,202,247,0)" },
              { offset: 0.25, color: "rgba(155,216,252,0.28)" },
              { offset: 1, color: "rgba(255,255,255,0)" }
            ])
          }),
          // Soft white radial wash left for crisp typography readability
          rect({
            name: "Voile lumineux gauche", group: "02_ARRIERE_PLAN",
            x: 0, y: 0, width: 520, height: 640,
            fill: linGrad(90, [
              { offset: 0, color: "rgba(18,125,212,0.48)" },
              { offset: 0.65, color: "rgba(18,125,212,0.12)" },
              { offset: 1, color: "rgba(255,255,255,0)" }
            ])
          }),
          // Soft white wave floor at bottom
          pth({
            name: "Vague lactée basse", group: "02_ARRIERE_PLAN",
            x: 0, y: 0, width: 1600, height: 640,
            d: "M0,455 C160,415 310,490 480,455 C660,420 840,515 1040,485 C1240,455 1420,400 1600,435 L1600,640 L0,640 Z",
            fill: "rgba(255,255,255,0.92)"
          }),
          // Soft white panel right for product medallions & contacts
          rect({
            name: "Voile blanc droite", group: "02_ARRIERE_PLAN",
            x: 1090, y: 0, width: 510, height: 640,
            fill: linGrad(90, [
              { offset: 0, color: "rgba(255,255,255,0)" },
              { offset: 0.25, color: "rgba(255,255,255,0.88)" },
              { offset: 1, color: "rgba(255,255,255,0.98)" }
            ])
          }),
          // Left hero brand sticker cloud backing
          rect({ name: "Cartouche marque (ombre)", group: "07_FORMES", x: 52, y: 92, width: 495, height: 222, rx: 46, fill: "rgba(10,54,122,0.16)" }),
          rect({ name: "Cartouche marque blanc", group: "07_FORMES", x: 46, y: 84, width: 495, height: 222, rx: 46, fill: "#FFFFFF" }),
          // Tiny festive splash droplets over sticker
          ell({ name: "Goutte rose déco", group: "08_ELEMENTS_DECORATIFS", x: 468, y: 66, width: 22, height: 22, fill: "#E11D74" }),
          ell({ name: "Goutte bleue déco", group: "08_ELEMENTS_DECORATIFS", x: 496, y: 54, width: 28, height: 28, fill: "#0284C7" }),
          ell({ name: "Goutte claire déco", group: "08_ELEMENTS_DECORATIFS", x: 446, y: 76, width: 13, height: 13, fill: "#38BDF8" }),
          // Left main headline
          txt({
            name: "Nom de la marque", group: "05_TITRES",
            x: 70, y: 112, width: 448, text: "Délice Lait",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 78, fill: "#0A3A94", align: "center", letterSpacing: -1
          }),
          txt({
            name: "Type de boisson", group: "05_TITRES",
            x: 70, y: 214, width: 448, text: "YAOURT À BOIRE",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 38, fill: "#E11D74", align: "center", letterSpacing: 1
          }),
          rect({ name: "Filet rose accent", group: "08_ELEMENTS_DECORATIFS", x: 162, y: 268, width: 265, height: 6, rx: 3, fill: "#0EA5E9" }),
          // Tilted royal blue tagline banner
          rect({ name: "Bandeau slogan", group: "07_FORMES", x: 56, y: 332, width: 468, height: 58, rx: 12, fill: "#0A4BA8", angle: -2 }),
          txt({
            name: "Slogan produit", group: "06_TEXTES",
            x: 68, y: 344, width: 444, text: "Frais  •  Onctueux  •  Irrésistible",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 28, fill: "#FFFFFF", align: "center", angle: -2
          }),
          // Ingredients block bottom-left
          ell({ name: "Cercle icône ingrédient", group: "08_ELEMENTS_DECORATIFS", x: 64, y: 454, width: 76, height: 76, fill: "#F0F9FF", stroke: "#0A4BA8", strokeWidth: 3 }),
          dropIcon(84, 474, 36, "#0A4BA8", "08_ELEMENTS_DECORATIFS"),
          rect({ name: "Séparateur ingrédients", group: "08_ELEMENTS_DECORATIFS", x: 162, y: 452, width: 3, height: 82, fill: "#E11D74" }),
          txt({
            name: "Titre ingrédients", group: "06_TEXTES",
            x: 184, y: 446, width: 300, text: "Ingrédients :",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 26, fill: "#0A3A94"
          }),
          txt({
            name: "Liste ingrédients", group: "06_TEXTES",
            x: 184, y: 482, width: 310, text: "Lait frais entier, eau pure,\nferments lactiques actifs.",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#1E3A5F", lineHeight: 1.3
          }),
          // Right side header ribbon
          rect({ name: "Bandeau autres produits", group: "07_FORMES", x: 1178, y: 92, width: 316, height: 50, rx: 10, fill: "#0A4BA8", angle: -2 }),
          txt({
            name: "Titre autres produits", group: "06_TEXTES",
            x: 1188, y: 102, width: 296, text: "Autres variétés :",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 27, fill: "#FFFFFF", align: "center", angle: -2
          }),
          // 3 Circular product medallions
          ell({ name: "Anneau produit 1", group: "07_FORMES", x: 1110, y: 176, width: 138, height: 138, fill: "#FFFFFF", stroke: "#E11D74", strokeWidth: 5 }),
          img({ name: "Photo variété 1", group: "03_IMAGES_PRINCIPALES", x: 1118, y: 184, width: 122, height: 122, src: "/studio/img/pro-yogurt-crop-berry.webp", clipShape: "circle" }),
          rect({ name: "Pastille variété 1", group: "07_FORMES", x: 1112, y: 300, width: 134, height: 34, rx: 17, fill: "#E11D74" }),
          txt({ name: "Libellé variété 1", group: "06_TEXTES", x: 1112, y: 307, width: 134, text: "Fraise Fraîche", fontFamily: "DM Sans", fontWeight: 700, fontSize: 15, fill: "#FFFFFF", align: "center" }),

          ell({ name: "Anneau produit 2", group: "07_FORMES", x: 1266, y: 176, width: 138, height: 138, fill: "#FFFFFF", stroke: "#16A34A", strokeWidth: 5 }),
          img({ name: "Photo variété 2", group: "03_IMAGES_PRINCIPALES", x: 1274, y: 184, width: 122, height: 122, src: "/studio/img/pro-yogurt-crop-peach.webp", clipShape: "circle" }),
          rect({ name: "Pastille variété 2", group: "07_FORMES", x: 1268, y: 300, width: 134, height: 34, rx: 17, fill: "#16A34A" }),
          txt({ name: "Libellé variété 2", group: "06_TEXTES", x: 1268, y: 307, width: 134, text: "Pêche Douce", fontFamily: "DM Sans", fontWeight: 700, fontSize: 15, fill: "#FFFFFF", align: "center" }),

          ell({ name: "Anneau produit 3", group: "07_FORMES", x: 1422, y: 176, width: 138, height: 138, fill: "#FFFFFF", stroke: "#0284C7", strokeWidth: 5 }),
          img({ name: "Photo variété 3", group: "03_IMAGES_PRINCIPALES", x: 1430, y: 184, width: 122, height: 122, src: "/studio/img/pro-yogurt-crop-blue.webp", clipShape: "circle" }),
          rect({ name: "Pastille variété 3", group: "07_FORMES", x: 1424, y: 300, width: 134, height: 34, rx: 17, fill: "#0284C7" }),
          txt({ name: "Libellé variété 3", group: "06_TEXTES", x: 1424, y: 307, width: 134, text: "Fruits Rouges", fontFamily: "DM Sans", fontWeight: 700, fontSize: 15, fill: "#FFFFFF", align: "center" }),

          // Clean white bordered contact box
          rect({ name: "Cadre coordonnées", group: "10_COORDONNEES", x: 1126, y: 386, width: 420, height: 162, rx: 22, fill: "#FFFFFF", stroke: "#94A3B8", strokeWidth: 2 }),
          ell({ name: "Pastille tél", group: "10_COORDONNEES", x: 1158, y: 408, width: 48, height: 48, fill: "#0284C7" }),
          phoneIcon(1170, 420, 24, "#FFFFFF", "10_COORDONNEES"),
          txt({ name: "Label tél", group: "10_COORDONNEES", x: 1224, y: 406, width: 290, text: "Téléphone :", fontFamily: "DM Sans", fontWeight: 600, fontSize: 16, fill: "#475569" }),
          txt({ name: "Numéro tél", group: "10_COORDONNEES", x: 1224, y: 428, width: 300, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 25, fill: "#0F172A" }),
          rect({ name: "Ligne séparatrice contact", group: "10_COORDONNEES", x: 1158, y: 468, width: 356, height: 1.5, fill: "#E2E8F0" }),
          ell({ name: "Pastille WhatsApp", group: "10_COORDONNEES", x: 1158, y: 482, width: 48, height: 48, fill: "#16A34A" }),
          chatIcon(1170, 494, 24, "#FFFFFF", "10_COORDONNEES"),
          txt({ name: "Label WhatsApp", group: "10_COORDONNEES", x: 1224, y: 480, width: 290, text: "WhatsApp :", fontFamily: "DM Sans", fontWeight: 600, fontSize: 16, fill: "#475569" }),
          txt({ name: "Numéro WhatsApp", group: "10_COORDONNEES", x: 1224, y: 502, width: 300, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 25, fill: "#0F172A" }),
          // Label placeholder badge on bottle
          txt({ name: "Mention volume", group: "06_TEXTES", x: 58, y: 576, width: 360, text: "[500 ML] • À CONSERVER AU FRAIS • [VILLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 14, fill: "#0A4BA8", letterSpacing: 1.2 }),
          ...cornerMarks(1600, 640, 18, 28, "#0284C7", 2)
        ]
      }]
    }
  });

  // =========================================================================
  // 12 — CARTE D'INVITATION ANNIVERSAIRE DOUBLE PORTRAIT (N&B + COULEUR)
  // =========================================================================
  list.push({
    key: "pro-12-invitation-anniversaire-double-portrait",
    title: "Invitation Anniversaire — Double Portrait Rouge",
    description: "Carte d’invitation apéritif d’anniversaire horizontale associant un portrait noir & blanc et un portrait couleur, guirlandes festives rouges, nom mis en valeur et encadré Joyeux Anniversaire. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "anniversaires-mariages-celebrations",
    collectionCode: "A",
    styleTag: "Festif & Éditorial",
    sector: "Célébrations & Événements",
    designType: "Invitation",
    dominantColor: "#E11D48",
    eventType: "Anniversaire",
    clientType: "Particuliers",
    tags: ["invitation", "anniversaire", "aperitif", "portrait", "rouge", "double", "carte", "editable", "psd"],
    color: "#F8F8FA",
    width: 1400,
    height: 900,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Invitation Anniversaire — Double Portrait Rouge",
      pages: [{
        name: "Page 1",
        width: 1400,
        height: 900,
        background: "#F9F9FB",
        objects: [
          // Soft airy studio pure white backdrop so portrait cutouts vanish seamlessly
          rect({
            name: "Fond studio clair", group: "01_FOND",
            x: 0, y: 0, width: 1400, height: 900,
            fill: "#FFFFFF"
          }),
          // Soft festive bokeh balloons behind portraits
          ell({ name: "Ballon flou rouge 1", group: "02_ARRIERE_PLAN", x: 1020, y: 40, width: 190, height: 220, fill: "#DC2626", opacity: 0.16 }),
          ell({ name: "Ballon flou rouge 2", group: "02_ARRIERE_PLAN", x: 1180, y: 120, width: 160, height: 185, fill: "#E11D48", opacity: 0.2 }),
          ell({ name: "Ballon flou rose gauche", group: "02_ARRIERE_PLAN", x: 25, y: 480, width: 150, height: 175, fill: "#E11D48", opacity: 0.14 }),
          ell({ name: "Ballon flou haut centre", group: "02_ARRIERE_PLAN", x: 350, y: -30, width: 110, height: 125, fill: "#BE123C", opacity: 0.12 }),
          // Left B&W portrait (softer atmospheric fade)
          img({
            name: "Portrait gauche (Noir & Blanc)", group: "03_IMAGES_PRINCIPALES",
            x: -55, y: 45, width: 520, height: 695,
            src: "/studio/img/pro-bday-host-bw.webp",
            opacity: 0.56
          }),
          // Gradient feather over left portrait into center
          rect({
            name: "Fondu portrait gauche", group: "02_ARRIERE_PLAN",
            x: 220, y: 0, width: 280, height: 900,
            fill: linGrad(90, [
              { offset: 0, color: "rgba(249,249,251,0)" },
              { offset: 0.72, color: "rgba(249,249,251,0.92)" },
              { offset: 1, color: "rgba(249,249,251,1)" }
            ])
          }),
          // Right vibrant color portrait
          img({
            name: "Portrait droite (Couleur)", group: "03_IMAGES_PRINCIPALES",
            x: 915, y: 45, width: 530, height: 708,
            src: "/studio/img/pro-bday-host-color.webp"
          }),
          // Gentle white edge feather over left border of right portrait
          rect({
            name: "Fondu portrait droite", group: "02_ARRIERE_PLAN",
            x: 908, y: 40, width: 120, height: 720,
            fill: linGrad(90, [
              { offset: 0, color: "rgba(255,255,255,1)" },
              { offset: 0.55, color: "rgba(255,255,255,0.45)" },
              { offset: 1, color: "rgba(255,255,255,0)" }
            ])
          }),
          // Soft bottom white feather to integrate portraits cleanly
          rect({
            name: "Fondu bas blanc", group: "02_ARRIERE_PLAN",
            x: 0, y: 690, width: 1400, height: 210,
            fill: linGrad(180, [
              { offset: 0, color: "rgba(255,255,255,0)" },
              { offset: 0.55, color: "rgba(255,255,255,0.88)" },
              { offset: 1, color: "rgba(255,255,255,1)" }
            ])
          }),
          // Crisp festive pennant garland at top
          pth({ name: "Fil guirlande", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 0, width: 1400, height: 200, d: "M270,0 Q700,155 1120,0", fill: "none", stroke: "#94A3B8", strokeWidth: 2, opacity: 0.65 }),
          pth({ name: "Fanion 1", group: "08_ELEMENTS_DECORATIFS", x: 350, y: 20, width: 52, height: 60, d: "M0,12 L48,0 L34,58 Z", fill: "#E11D48" }),
          pth({ name: "Fanion 2", group: "08_ELEMENTS_DECORATIFS", x: 432, y: 44, width: 50, height: 58, d: "M0,8 L48,0 L28,54 Z", fill: "#CBD5E1" }),
          pth({ name: "Fanion 3", group: "08_ELEMENTS_DECORATIFS", x: 522, y: 58, width: 50, height: 56, d: "M0,3 L48,0 L25,52 Z", fill: "#BE123C" }),
          pth({ name: "Fanion 4", group: "08_ELEMENTS_DECORATIFS", x: 825, y: 54, width: 50, height: 56, d: "M0,0 L48,4 L22,54 Z", fill: "#BE123C" }),
          pth({ name: "Fanion 5", group: "08_ELEMENTS_DECORATIFS", x: 912, y: 38, width: 50, height: 58, d: "M0,0 L48,10 L18,56 Z", fill: "#CBD5E1" }),
          pth({ name: "Fanion 6", group: "08_ELEMENTS_DECORATIFS", x: 998, y: 14, width: 52, height: 60, d: "M0,0 L48,14 L12,58 Z", fill: "#E11D48" }),
          // Crimson sweeping bottom-left celebration badge
          ell({ name: "Badge anniversaire rouge", group: "07_FORMES", x: -115, y: 635, width: 470, height: 470, fill: linGrad(45, [{ offset: 0, color: "#E11D48" }, { offset: 1, color: "#F43F5E" }]) }),
          txt({
            name: "Mention Joyeux Anniversaire", group: "05_TITRES",
            x: 18, y: 742, width: 295, text: "Joyeux\nAnniversaire",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 44, fill: "#FFFFFF", align: "center", lineHeight: 1.05, angle: -6
          }),
          // Center typography — crisp hierarchy
          txt({
            name: "Surtitre Invitation", group: "05_TITRES",
            x: 340, y: 118, width: 720, text: "Invitation",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 96, fill: "#111827", align: "center"
          }),
          txt({
            name: "Nom de l’invitante", group: "05_TITRES",
            x: 290, y: 226, width: 820, text: "[PRÉNOM & NOM]",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 54, fill: "#E11D48", align: "center", letterSpacing: 1
          }),
          rect({ name: "Filet sous nom", group: "08_ELEMENTS_DECORATIFS", x: 610, y: 298, width: 180, height: 3, rx: 2, fill: "#E11D48" }),
          txt({
            name: "Corps de l’invitation", group: "06_TEXTES",
            x: 330, y: 326, width: 740,
            text: "Vous invite à prendre part\nà l’apéritif à l’occasion de son anniversaire\nqui aura lieu le Samedi [XX Mois 20XX]\nà partir de [16H00]\nà [Lieu / Terrasse / Résidence]\n[Quartier, Ville]",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 30, fill: "#1F2937", align: "center", lineHeight: 1.38
          }),
          txt({
            name: "Formule de bienvenue", group: "05_TITRES",
            x: 360, y: 614, width: 680, text: "Soyez les bienvenus",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 48, fill: "#111827", align: "center"
          }),
          // Minimalist golden champagne glasses vector emblem below
          pth({ name: "Verre gauche", group: "08_ELEMENTS_DECORATIFS", x: 632, y: 702, width: 52, height: 96, d: "M12,6 L38,6 L34,46 C33,56 26,61 25,61 C24,61 17,56 16,46 Z M25,61 L25,90 M13,90 L37,90", fill: "none", stroke: "#B45309", strokeWidth: 3.5, angle: -12 }),
          pth({ name: "Verre droite", group: "08_ELEMENTS_DECORATIFS", x: 716, y: 702, width: 52, height: 96, d: "M12,6 L38,6 L34,46 C33,56 26,61 25,61 C24,61 17,56 16,46 Z M25,61 L25,90 M13,90 L37,90", fill: "none", stroke: "#B45309", strokeWidth: 3.5, angle: 12 }),
          ell({ name: "Bulle champagne 1", group: "08_ELEMENTS_DECORATIFS", x: 690, y: 690, width: 10, height: 10, fill: "#F59E0B" }),
          ell({ name: "Bulle champagne 2", group: "08_ELEMENTS_DECORATIFS", x: 706, y: 676, width: 7, height: 7, fill: "#E11D48" }),
          ell({ name: "Bulle champagne 3", group: "08_ELEMENTS_DECORATIFS", x: 679, y: 678, width: 6, height: 6, fill: "#FBBF24" }),
          // Bottom center RSVP placeholder
          txt({
            name: "Contact RSVP", group: "10_COORDONNEES",
            x: 430, y: 822, width: 540, text: "RSVP : +229 XX XX XX XX",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 19, fill: "#475569", align: "center", letterSpacing: 1
          }),
          // Bottom right small courtesy note
          txt({
            name: "Note de courtoisie", group: "06_TEXTES",
            x: 980, y: 822, width: 375, text: "Tenue festive recommandée",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 21, fill: "#1F2937", align: "right"
          }),
          ...cornerMarks(1400, 900, 22, 30, "#E11D48", 2)
        ]
      }]
    }
  });

  // =========================================================================
  // 13 — STICKER ROND / ÉTIQUETTE COUVERCLE PARFAIT YAOURT
  // =========================================================================
  list.push({
    key: "pro-13-sticker-rond-parfait-yaourt",
    title: "Sticker Rond — Parfait Yaourt & Fraises",
    description: "Étiquette circulaire prête pour découpe de pot, gobelet ou couvercle : anneau bordeaux profond, photo studio de fraises dans le lait, sceau 100 % Naturel et bandeau téléphone courbé. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "textile-packaging-publicite",
    collectionCode: "L",
    styleTag: "Packaging Gourmand",
    sector: "Restauration & Alimentation",
    designType: "Sticker rond",
    dominantColor: "#8B111E",
    eventType: "Packaging produit",
    clientType: "Artisans & Agroalimentaire",
    tags: ["sticker", "rond", "etiquette", "parfait", "yaourt", "fraise", "packaging", "pot", "editable", "psd"],
    color: "#FFFFFF",
    width: 1080,
    height: 1080,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Sticker Rond — Parfait Yaourt & Fraises",
      pages: [{
        name: "Page 1",
        width: 1080,
        height: 1080,
        background: "#FFFFFF",
        objects: [
          // Deep burgundy outer circular die-cut ring
          ell({ name: "Contour découpe bordeaux", group: "01_FOND", x: 54, y: 54, width: 972, height: 972, fill: "#8C0E18" }),
          // Creamy blush white inner disc
          ell({ name: "Fond crème intérieur", group: "01_FOND", x: 76, y: 76, width: 928, height: 928, fill: "#FFF7F6" }),
          // Real strawberry milk splash photo clipped smoothly inside inner circle
          img({
            name: "Photo fraises & éclaboussure lait", group: "03_IMAGES_PRINCIPALES",
            x: 84, y: 84, width: 912, height: 912,
            src: "/studio/img/pro-strawberry-splash.webp",
            clipShape: "circle"
          }),
          // Gentle top veil safely inside inner cream disc so burgundy ring stays spotless
          ell({
            name: "Voile lumineux haut", group: "02_ARRIERE_PLAN",
            x: 180, y: 120, width: 720, height: 320,
            fill: radGrad(50, 42, 62, [
              { offset: 0, color: "rgba(255,248,247,0.88)" },
              { offset: 0.72, color: "rgba(255,248,247,0.42)" },
              { offset: 1, color: "rgba(255,248,247,0)" }
            ])
          }),
          // Brand label top center
          txt({
            name: "Nom de la marque", group: "05_TITRES",
            x: 220, y: 146, width: 640, text: "[VOTRE MARQUE]",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 38, fill: "#7F0E18", align: "center", letterSpacing: 1
          }),
          // Decorative twin leaf above title
          pth({ name: "Feuille rouge", group: "08_ELEMENTS_DECORATIFS", x: 306, y: 204, width: 40, height: 48, d: "M6,44 C2,16 18,4 38,2 C40,24 26,42 6,44 Z", fill: "#991B1B" }),
          pth({ name: "Feuille verte", group: "08_ELEMENTS_DECORATIFS", x: 348, y: 214, width: 32, height: 40, d: "M2,36 C2,16 14,4 30,2 C30,22 20,34 2,36 Z", fill: "#4D7C0F" }),
          // Hero script-serif title raised cleanly above subtitle
          txt({
            name: "Nom du produit", group: "05_TITRES",
            x: 160, y: 198, width: 760, text: "Parfait",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 172, fill: "#0F0F12", align: "center", letterSpacing: -2.5
          }),
          // Subtitle tracking cleanly separated from descender and green seal
          txt({
            name: "Sous-titre saveur", group: "06_TEXTES",
            x: 160, y: 422, width: 680, text: "YAOURT SUCRÉ  •  AUX FRAISES",
            fontFamily: "DM Sans", fontWeight: 800, fontSize: 21, fill: "#7F0E18", align: "center", letterSpacing: 2.2
          }),
          // Right circular green seal "100% NATUREL" positioned cleanly right of subtitle
          ell({ name: "Sceau 100% naturel (cercle)", group: "08_ELEMENTS_DECORATIFS", x: 786, y: 468, width: 152, height: 152, fill: "rgba(255,255,255,0.94)", stroke: "#15803D", strokeWidth: 4 }),
          ell({ name: "Sceau filet pointillé", group: "08_ELEMENTS_DECORATIFS", x: 796, y: 478, width: 132, height: 132, fill: "none", stroke: "#16A34A", strokeWidth: 2, strokeDash: [6, 5] }),
          txt({ name: "Pourcentage naturel", group: "06_TEXTES", x: 796, y: 508, width: 132, text: "100%", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 36, fill: "#15803D", align: "center" }),
          txt({ name: "Texte naturel", group: "06_TEXTES", x: 796, y: 552, width: 132, text: "NATUREL", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#166534", align: "center", letterSpacing: 1.5 }),
          // Bottom burgundy call-to-order bar strictly tucked inside circle
          rect({ name: "Bandeau contact bas", group: "10_COORDONNEES", x: 162, y: 804, width: 756, height: 92, rx: 46, fill: "#8C0E18", stroke: "#FFFFFF", strokeWidth: 4 }),
          ell({ name: "Cercle icône téléphone", group: "10_COORDONNEES", x: 204, y: 820, width: 60, height: 60, fill: "#FFFFFF" }),
          phoneIcon(219, 835, 30, "#8C0E18", "10_COORDONNEES"),
          txt({
            name: "Numéro de commande", group: "10_COORDONNEES",
            x: 280, y: 826, width: 610, text: "+229 XX XX XX XX",
            fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 44, fill: "#FFFFFF", align: "center", letterSpacing: 1
          }),
          // Small freshness line below bar
          txt({
            name: "Mention conservation", group: "06_TEXTES",
            x: 240, y: 922, width: 600, text: "FRAIS • FAIT MAISON",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#7F0E18", align: "center", letterSpacing: 3
          }),
          // Thin crisp outer guide circle
          ell({ name: "Repère découpe", group: "00_GUIDES", x: 38, y: 38, width: 1004, height: 1004, fill: "none", stroke: "#CBD5E1", strokeWidth: 1.5, strokeDash: [10, 8] })
        ]
      }]
    }
  });

  // =========================================================================
  // 14 — FAIRE-PART / CARTE D'INVITATION MARIAGE FLORAL & ALLIANCES
  // =========================================================================
  list.push({
    key: "pro-14-faire-part-mariage-floral",
    title: "Faire-part Mariage — Roses Aquarelle & Alliances",
    description: "Carte d’invitation de mariage horizontale sur papier ivoire : roses aquarelle délicates aux angles opposés, double filet doré, alliances vectorielles entrelacées et typographie éditoriale raffinée. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "anniversaires-mariages-celebrations",
    collectionCode: "A",
    styleTag: "Floral & Romantique",
    sector: "Célébrations & Événements",
    designType: "Faire-part",
    dominantColor: "#C89B3C",
    eventType: "Mariage",
    clientType: "Particuliers",
    tags: ["mariage", "faire-part", "invitation", "floral", "roses", "alliances", "ivoire", "or", "editable", "psd"],
    color: "#F9F4EA",
    width: 1440,
    height: 900,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Faire-part Mariage — Roses Aquarelle & Alliances",
      pages: [{
        name: "Page 1",
        width: 1440,
        height: 900,
        background: "#FCF9F2",
        objects: [
          // Real watercolor blush floral background image
          img({
            name: "Illustration roses aquarelle ivoire", group: "01_FOND",
            x: 0, y: 0, width: 1440, height: 900,
            src: "/studio/img/pro-wedding-floral.webp"
          }),
          // Elegant golden double frame border
          rect({ name: "Cadre doré extérieur", group: "08_ELEMENTS_DECORATIFS", x: 54, y: 54, width: 1332, height: 792, fill: "none", stroke: "#C9A24D", strokeWidth: 4 }),
          rect({ name: "Cadre doré intérieur", group: "08_ELEMENTS_DECORATIFS", x: 68, y: 68, width: 1304, height: 764, fill: "none", stroke: "#DFC179", strokeWidth: 1.5 }),
          // Soft translucent ivory veil right over center text zone
          rect({
            name: "Zone lecture ivoire", group: "02_ARRIERE_PLAN",
            x: 210, y: 110, width: 1020, height: 670, rx: 12,
            fill: "rgba(252,249,242,0.52)"
          }),
          // Vector interlocking gold wedding rings top-left
          ell({ name: "Alliance gauche (ombre)", group: "08_ELEMENTS_DECORATIFS", x: 142, y: 152, width: 118, height: 118, fill: "none", stroke: "rgba(120,82,18,0.18)", strokeWidth: 14 }),
          ell({ name: "Alliance droite (ombre)", group: "08_ELEMENTS_DECORATIFS", x: 218, y: 158, width: 118, height: 118, fill: "none", stroke: "rgba(120,82,18,0.18)", strokeWidth: 14 }),
          ell({ name: "Alliance gauche (or)", group: "08_ELEMENTS_DECORATIFS", x: 138, y: 146, width: 118, height: 118, fill: "none", stroke: "#C89B3C", strokeWidth: 12 }),
          ell({ name: "Alliance gauche (reflet)", group: "08_ELEMENTS_DECORATIFS", x: 142, y: 150, width: 110, height: 110, fill: "none", stroke: "#F5DE9E", strokeWidth: 3 }),
          ell({ name: "Alliance droite (or)", group: "08_ELEMENTS_DECORATIFS", x: 214, y: 152, width: 118, height: 118, fill: "none", stroke: "#B8862B", strokeWidth: 12 }),
          ell({ name: "Alliance droite (reflet)", group: "08_ELEMENTS_DECORATIFS", x: 218, y: 156, width: 110, height: 110, fill: "none", stroke: "#FBEAB8", strokeWidth: 3 }),
          // Header title
          txt({
            name: "Titre carte d’invitation", group: "05_TITRES",
            x: 240, y: 140, width: 960, text: "CARTE D’INVITATION",
            fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 52, fill: "#1A1412", align: "center", letterSpacing: 4
          }),
          rect({ name: "Filet bordeaux titre", group: "08_ELEMENTS_DECORATIFS", x: 400, y: 214, width: 640, height: 2.5, fill: "#991B1B" }),
          // Couple names
          txt({
            name: "Noms des mariés", group: "05_TITRES",
            x: 220, y: 256, width: 1000,
            text: "[M. PRÉNOM NOM]  &\n[MLLE. PRÉNOM NOM]",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 54, fill: "#1A1412", align: "center", lineHeight: 1.24
          }),
          // Ornamental gold diamond separator
          pth({ name: "Losange or", group: "08_ELEMENTS_DECORATIFS", x: 706, y: 404, width: 28, height: 28, d: "M14,2 L26,14 L14,26 L2,14 Z", fill: "#C89B3C" }),
          rect({ name: "Trait gauche losange", group: "08_ELEMENTS_DECORATIFS", x: 540, y: 417, width: 152, height: 1.5, fill: "#C89B3C" }),
          rect({ name: "Trait droit losange", group: "08_ELEMENTS_DECORATIFS", x: 748, y: 417, width: 152, height: 1.5, fill: "#C89B3C" }),
          // Main invitation copy
          txt({
            name: "Texte du faire-part", group: "06_TEXTES",
            x: 240, y: 454, width: 960,
            text: "Ont la joie de vous faire part de leur mariage\nqui aura lieu le [Dimanche XX Mois 20XX] à [HHhMM]\ndans leurs familles respectives à\n[Quartier / Ville]  &  [Salle / Lieu de réception]",
            fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 29, fill: "#29211E", align: "center", lineHeight: 1.52
          }),
          // Warm crimson closing sentence
          txt({
            name: "Formule finale", group: "06_TEXTES",
            x: 340, y: 682, width: 760,
            text: "La présence de tous est vivement souhaitée !",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 32, fill: "#991B1B", align: "center"
          }),
          // Discreet bottom RSVP contacts
          txt({
            name: "Contacts RSVP", group: "10_COORDONNEES",
            x: 360, y: 748, width: 720,
            text: "RSVP : +229 XX XX XX XX  •  +229 XX XX XX XX",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#6B5E52", align: "center", letterSpacing: 1
          }),
          ...cornerMarks(1440, 900, 26, 26, "#C89B3C", 2)
        ]
      }]
    }
  });

  // =========================================================================
  // 15 — INVITATION JOURNÉE JEUNESSE / ÉGLISE (CRÈME, OR & ROUGE)
  // =========================================================================
  list.push({
    key: "pro-15-invitation-jeunesse-eglise",
    title: "Invitation Journée Jeunesse — Église & Louange",
    description: "Carte d’invitation horizontale pour programme d’église, conférence jeunesse ou culte spécial : volet crème structuré avec espace nom de l’invité, infos date/heure/lieu, et panneau droit courbe rouge avec photo de louange. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "eglises-communications-religieuses",
    collectionCode: "C",
    styleTag: "Spirituel & Moderne",
    sector: "Églises & Associations",
    designType: "Invitation",
    dominantColor: "#991B1B",
    eventType: "Journée jeunesse",
    clientType: "Églises & Communautés",
    tags: ["eglise", "jeunesse", "invitation", "culte", "louange", "conference", "rouge", "or", "editable", "psd"],
    color: "#7F1D1D",
    width: 1400,
    height: 800,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Invitation Journée Jeunesse — Église & Louange",
      pages: [{
        name: "Page 1",
        width: 1400,
        height: 800,
        background: "#FFFDF4",
        objects: [
          // Left warm ivory-cream gradient
          rect({
            name: "Fond crème gauche", group: "01_FOND",
            x: 0, y: 0, width: 1400, height: 800,
            fill: linGrad(135, [
              { offset: 0, color: "#FFFDF2" },
              { offset: 0.65, color: "#FFF8DC" },
              { offset: 1, color: "#FEF0B5" }
            ])
          }),
          // Golden diagonal ribbons on top-left & bottom-left
          rect({ name: "Ruban or haut gauche", group: "08_ELEMENTS_DECORATIFS", x: -90, y: 55, width: 320, height: 48, fill: "#FACC15", angle: -38, opacity: 0.88 }),
          rect({ name: "Ruban or bas gauche", group: "08_ELEMENTS_DECORATIFS", x: -70, y: 742, width: 260, height: 42, fill: "#FACC15", angle: 26, opacity: 0.82 }),
          // Right side atmospheric worship photo
          img({
            name: "Photo louange jeunesse", group: "03_IMAGES_PRINCIPALES",
            x: 690, y: 0, width: 730, height: 800,
            src: "/studio/img/pro-youth-worship.webp"
          }),
          // Rich crimson wash overlay over right photo
          rect({
            name: "Filtre rouge profond photo", group: "02_ARRIERE_PLAN",
            x: 690, y: 0, width: 730, height: 800,
            fill: linGrad(135, [
              { offset: 0, color: "rgba(127,13,13,0.72)" },
              { offset: 0.55, color: "rgba(92,8,8,0.68)" },
              { offset: 1, color: "rgba(60,4,4,0.88)" }
            ])
          }),
          // Crisp cream sweeping curved cut dividing left & right panels
          pth({
            name: "Courbe crème séparatrice", group: "02_ARRIERE_PLAN",
            x: 0, y: 0, width: 1020, height: 800,
            d: "M0,0 L1005,0 C820,180 735,345 735,455 C735,585 785,710 855,800 L0,800 Z",
            fill: "#FFFDF4"
          }),
          // Golden hairline curve accent on the edge
          pth({
            name: "Filet or séparateur", group: "08_ELEMENTS_DECORATIFS",
            x: 0, y: 0, width: 1020, height: 800,
            d: "M1005,0 C820,180 735,345 735,455 C735,585 785,710 855,800",
            fill: "none", stroke: "#EAB308", strokeWidth: 5
          }),
          // Church gold emblem circle (09_LOGOS)
          ell({ name: "Emblème cercle or", group: "09_LOGOS", x: 344, y: 42, width: 92, height: 92, fill: linGrad(135, [{ offset: 0, color: "#FACC15" }, { offset: 1, color: "#A16207" }]) }),
          pth({ name: "Icône livre/colombe", group: "09_LOGOS", x: 365, y: 65, width: 50, height: 46, d: "M4,34 C14,24 22,26 25,38 C28,26 36,24 46,34 L46,42 C36,34 28,34 25,44 C22,34 14,34 4,42 Z M25,6 C20,14 20,22 25,28 C30,22 30,14 25,6 Z", fill: "#FFFFFF" }),
          // Left church header
          txt({
            name: "Nom de l’église", group: "05_TITRES",
            x: 78, y: 150, width: 620, text: "[NOM DE L’ÉGLISE / MISSION]",
            fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 56, fill: "#111827", align: "center", letterSpacing: 1.5
          }),
          txt({
            name: "Adresse église", group: "06_TEXTES",
            x: 88, y: 214, width: 600, text: "[QUARTIER, COMMUNE • VILLE]\nVous invite cordialement",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#7F1D1D", align: "center", lineHeight: 1.4
          }),
          // Blank guest-name white ribbon slot
          rect({ name: "Ruban invité (ombre)", group: "07_FORMES", x: 96, y: 294, width: 508, height: 62, rx: 6, fill: "rgba(0,0,0,0.08)" }),
          rect({ name: "Ruban invité (nom à écrire)", group: "07_FORMES", x: 92, y: 288, width: 508, height: 62, rx: 6, fill: "#FFFFFF", stroke: "#E5E7EB", strokeWidth: 1.5 }),
          txt({ name: "Label Invité", group: "06_TEXTES", x: 112, y: 306, width: 120, text: "À :", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#9CA3AF" }),
          rect({ name: "Badge À", group: "07_FORMES", x: 608, y: 294, width: 92, height: 50, rx: 6, fill: "#DC2626" }),
          txt({ name: "Texte Badge", group: "06_TEXTES", x: 608, y: 306, width: 92, text: "INVITÉ", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#FFFFFF", align: "center", letterSpacing: 1 }),
          // Event main title left
          txt({
            name: "Année & événement", group: "05_TITRES",
            x: 78, y: 388, width: 620, text: "ÉDITION 2026 • ANNUELLE",
            fontFamily: "DM Sans", fontWeight: 800, fontSize: 24, fill: "#7F1D1D", align: "center", letterSpacing: 2.5
          }),
          txt({
            name: "Titre principal gauche", group: "05_TITRES",
            x: 56, y: 422, width: 660, text: "JOURNÉE JEUNESSE",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 58, fill: "#7F1D1D", align: "center", letterSpacing: -1
          }),
          txt({
            name: "Sous-titre script", group: "05_TITRES",
            x: 88, y: 486, width: 600, text: "Célébration",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 64, fill: "#DC2626", align: "center"
          }),
          // 3-column details bar
          rect({ name: "Séparateur info 1", group: "08_ELEMENTS_DECORATIFS", x: 266, y: 602, width: 2.5, height: 108, fill: "#991B1B" }),
          rect({ name: "Séparateur info 2", group: "08_ELEMENTS_DECORATIFS", x: 454, y: 602, width: 2.5, height: 108, fill: "#991B1B" }),
          txt({ name: "Label Date", group: "06_TEXTES", x: 76, y: 606, width: 176, text: "DATE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#DC2626", align: "center", letterSpacing: 1.5 }),
          txt({ name: "Valeur Date", group: "10_COORDONNEES", x: 72, y: 636, width: 184, text: "[DIM. XX]\n[MOIS 20XX]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#111827", align: "center", lineHeight: 1.25 }),
          txt({ name: "Label Heure", group: "06_TEXTES", x: 278, y: 606, width: 164, text: "HEURE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#DC2626", align: "center", letterSpacing: 1.5 }),
          txt({ name: "Valeur Heure", group: "10_COORDONNEES", x: 274, y: 636, width: 172, text: "[09H00]\nDÉBUT", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#111827", align: "center", lineHeight: 1.25 }),
          txt({ name: "Label Lieu", group: "06_TEXTES", x: 468, y: 606, width: 220, text: "LIEU", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#DC2626", align: "center", letterSpacing: 1.5 }),
          txt({ name: "Valeur Lieu", group: "10_COORDONNEES", x: 462, y: 636, width: 232, text: "[AUDITORIUM]\n[VILLE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#111827", align: "center", lineHeight: 1.25 }),
          // Right panel theme headline
          txt({
            name: "Label thème", group: "05_TITRES",
            x: 825, y: 204, width: 520, text: "T  H  È  M  E  :",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 26, fill: "#FDE68A", align: "center", letterSpacing: 4
          }),
          txt({
            name: "Thème mot 1", group: "05_TITRES",
            x: 805, y: 256, width: 555, text: "JEUNESSE",
            fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 138, fill: "#FFFFFF", align: "center", letterSpacing: 4
          }),
          rect({ name: "Pastille orange mot liaison", group: "07_FORMES", x: 970, y: 394, width: 228, height: 52, rx: 6, fill: linGrad(90, [{ offset: 0, color: "#DC2626" }, { offset: 1, color: "#F97316" }]) }),
          txt({
            name: "Mot de liaison", group: "05_TITRES",
            x: 970, y: 401, width: 228, text: "EN",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 32, fill: "#FFFFFF", align: "center", letterSpacing: 6
          }),
          txt({
            name: "Thème mot 2", group: "05_TITRES",
            x: 805, y: 454, width: 555, text: "VISION",
            fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 162, fill: "#FFFFFF", align: "center", letterSpacing: 6
          }),
          txt({
            name: "Message bénédiction", group: "06_TEXTES",
            x: 815, y: 656, width: 540, text: "SOYEZ RICHEMENT BÉNIS EN HONORANT CETTE INVITATION",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 16, fill: "#FDE68A", align: "center", letterSpacing: 1
          }),
          txt({
            name: "Infoline contact", group: "10_COORDONNEES",
            x: 830, y: 716, width: 510, text: "INFOLINE : +229 XX XX XX XX",
            fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", align: "center", letterSpacing: 1
          }),
          ...cornerMarks(1400, 800, 18, 26, "#EAB308", 2)
        ]
      }]
    }
  });

  // =========================================================================
  // 16 — ÉTIQUETTE POT SAUCE PIMENTÉE / SHITO (VERT ÉMERAUDE & OR)
  // =========================================================================
  list.push({
    key: "pro-16-etiquette-shito-vert-or",
    title: "Étiquette Sauce Pimentée — Vert Émeraude & Or",
    description: "Étiquette enveloppante pour bocal de shito, piment noir ou condiment africain : ailes blanches bordées d’or, centre vert émeraude, photo studio d’épices sur planche en bois ronde, ingrédients, mode d’emploi et contact gros. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "textile-packaging-publicite",
    collectionCode: "L",
    styleTag: "Packaging Épicerie",
    sector: "Restauration & Alimentation",
    designType: "Étiquette",
    dominantColor: "#0B6B2E",
    eventType: "Packaging produit",
    clientType: "Producteurs & Épiceries",
    tags: ["etiquette", "shito", "piment", "sauce", "bocal", "epices", "packaging", "vert", "or", "editable", "psd"],
    color: "#0A5A27",
    width: 1600,
    height: 580,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Étiquette Sauce Pimentée — Vert Émeraude & Or",
      pages: [{
        name: "Page 1",
        width: 1600,
        height: 580,
        background: "#0B6B2E",
        objects: [
          // Deep emerald green center gradient
          rect({
            name: "Fond vert émeraude", group: "01_FOND",
            x: 0, y: 0, width: 1600, height: 580,
            fill: radGrad(50, 50, 62, [
              { offset: 0, color: "#159947" },
              { offset: 0.6, color: "#0B6B2E" },
              { offset: 1, color: "#053B19" }
            ])
          }),
          // Left angled white info wing with crisp golden edge
          pth({ name: "Aile blanche gauche", group: "02_ARRIERE_PLAN", x: 0, y: 0, width: 470, height: 580, d: "M0,0 L355,0 L458,285 L350,580 L0,580 Z", fill: "#FFFFFF" }),
          pth({ name: "Bordure or aile gauche", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 0, width: 470, height: 580, d: "M355,0 L458,285 L350,580", fill: "none", stroke: "#FACC15", strokeWidth: 9 }),
          // Right angled white info wing with crisp golden edge
          pth({ name: "Aile blanche droite", group: "02_ARRIERE_PLAN", x: 1130, y: 0, width: 470, height: 580, d: "M120,0 L470,0 L470,580 L110,580 L12,285 Z", fill: "#FFFFFF" }),
          pth({ name: "Bordure or aile droite", group: "08_ELEMENTS_DECORATIFS", x: 1130, y: 0, width: 470, height: 580, d: "M120,0 L12,285 L110,580", fill: "none", stroke: "#FACC15", strokeWidth: 9 }),
          // Center white trapezoid brand plaque at top
          pth({ name: "Plaque marque centrale", group: "07_FORMES", x: 468, y: 0, width: 664, height: 222, d: "M0,0 L664,0 L566,216 L98,216 Z", fill: "#FFFFFF" }),
          pth({ name: "Bordure or plaque marque", group: "08_ELEMENTS_DECORATIFS", x: 468, y: 0, width: 664, height: 222, d: "M0,0 L98,216 L566,216 L664,0", fill: "none", stroke: "#FACC15", strokeWidth: 8 }),
          // Drop shadow disc behind spice board
          ell({ name: "Ombre planche épices", group: "02_ARRIERE_PLAN", x: 632, y: 244, width: 344, height: 326, fill: "rgba(0,0,0,0.42)" }),
          // Real studio round wooden board of chili, red onion, garlic, ginger, dried shrimp
          img({
            name: "Photo planche d’épices (ronde)", group: "03_IMAGES_PRINCIPALES",
            x: 636, y: 232, width: 328, height: 328,
            src: "/studio/img/pro-shito-board.webp",
            clipShape: "circle"
          }),
          // Thin gold halo ring framing the spice platter
          ell({ name: "Anneau or planche", group: "08_ELEMENTS_DECORATIFS", x: 636, y: 232, width: 328, height: 328, fill: "none", stroke: "#FACC15", strokeWidth: 4, opacity: 0.72 }),
          // Center brand headline
          txt({
            name: "Nom de la marque", group: "05_TITRES",
            x: 520, y: 26, width: 560, text: "[VOTRE MARQUE]",
            fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 64, fill: "#0B6B2E", align: "center"
          }),
          txt({
            name: "Mention spéciale", group: "06_TEXTES",
            x: 580, y: 102, width: 440, text: "SPÉCIALE",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 28, fill: "#D97706", align: "center", letterSpacing: 6
          }),
          rect({ name: "Cartouche rouge produit", group: "07_FORMES", x: 622, y: 148, width: 356, height: 74, rx: 10, fill: "#DC2626", stroke: "#FFFFFF", strokeWidth: 3 }),
          txt({
            name: "Nom du produit", group: "05_TITRES",
            x: 622, y: 158, width: 356, text: "SHITO",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 48, fill: "#FFFFFF", align: "center", letterSpacing: 5
          }),
          // Left wing text — Location & Bulk orders
          txt({ name: "Titre localisation", group: "06_TEXTES", x: 52, y: 156, width: 310, text: "LOCALISATION", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#B91C1C", letterSpacing: 1 }),
          txt({ name: "Adresse", group: "10_COORDONNEES", x: 52, y: 194, width: 310, text: "[Ville / Quartier]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#0B6B2E" }),
          rect({ name: "Séparateur gauche", group: "08_ELEMENTS_DECORATIFS", x: 52, y: 248, width: 220, height: 2, fill: "#FACC15" }),
          txt({ name: "Titre commande gros", group: "06_TEXTES", x: 52, y: 274, width: 325, text: "COMMANDE EN GROS\n& AU DÉTAIL", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#B91C1C", lineHeight: 1.25 }),
          phoneIcon(52, 362, 26, "#0B6B2E", "10_COORDONNEES"),
          txt({ name: "Numéro téléphone", group: "10_COORDONNEES", x: 88, y: 356, width: 290, text: "+229 XX XX XX XX", fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 26, fill: "#0B6B2E" }),
          txt({ name: "Poids net", group: "06_TEXTES", x: 52, y: 468, width: 290, text: "POIDS NET : [250 G]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#475569", letterSpacing: 1.5 }),
          // Right wing text — Usage & Ingredients
          txt({ name: "Titre mode d’emploi", group: "06_TEXTES", x: 1212, y: 126, width: 340, text: "MODE D’EMPLOI", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#B91C1C", letterSpacing: 1 }),
          txt({ name: "Consignes", group: "06_TEXTES", x: 1212, y: 164, width: 340, text: "Laisser une fine couche d’huile\nen surface après usage.\nUtiliser une cuillère sèche.", fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#0B6B2E", lineHeight: 1.38 }),
          rect({ name: "Séparateur droite", group: "08_ELEMENTS_DECORATIFS", x: 1212, y: 274, width: 220, height: 2, fill: "#FACC15" }),
          txt({ name: "Titre ingrédients", group: "06_TEXTES", x: 1212, y: 298, width: 340, text: "INGRÉDIENTS", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 24, fill: "#B91C1C", letterSpacing: 1 }),
          txt({ name: "Liste ingrédients", group: "06_TEXTES", x: 1212, y: 336, width: 340, text: "Piment rouge, oignon, ail,\ngingembre, crevettes séchées,\npoisson fumé, laurier, huile.", fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#0B6B2E", lineHeight: 1.38 }),
          txt({ name: "Mention légale", group: "06_TEXTES", x: 1244, y: 468, width: 300, text: "SANS CONSERVATEUR", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#D97706", letterSpacing: 1.5 }),
          ...cornerMarks(1600, 580, 14, 22, "#0B6B2E", 2)
        ]
      }]
    }
  });

  // =========================================================================
  // 17 — ÉTIQUETTE POT SAUCE PIMENTÉE / SHITO (AMBRE TERRACOTTA & JAUNE)
  // =========================================================================
  list.push({
    key: "pro-17-etiquette-shito-ambre-terracotta",
    title: "Étiquette Sauce Pimentée — Ambre & Épices",
    description: "Étiquette panoramique chaleureuse terracotta/bordeaux pour pot de sauce pimentée, shito ou épices maison : écusson central sombre bordé d’or, bandeaux jaunes à fort contraste, photo studio d’ingrédients frais et appel à commande WhatsApp. 100 % éditable dans GratLab Studio.",
    category: "Print & papeterie",
    collectionSlug: "textile-packaging-publicite",
    collectionCode: "L",
    styleTag: "Chaleureux & Artisanal",
    sector: "Restauration & Alimentation",
    designType: "Étiquette",
    dominantColor: "#B83509",
    eventType: "Packaging produit",
    clientType: "Producteurs & Traiteurs",
    tags: ["etiquette", "shito", "piment", "sauce", "ambre", "terracotta", "packaging", "artisanal", "editable", "psd"],
    color: "#9A2C07",
    width: 1600,
    height: 580,
    doc: {
      format: "gratlab",
      version: 1,
      name: "Étiquette Sauce Pimentée — Ambre & Épices",
      pages: [{
        name: "Page 1",
        width: 1600,
        height: 580,
        background: "#9E2A08",
        objects: [
          // Rich warm terracotta-amber radial background
          rect({
            name: "Dégradé terracotta ambre", group: "01_FOND",
            x: 0, y: 0, width: 1600, height: 580,
            fill: radGrad(50, 48, 65, [
              { offset: 0, color: "#EA580C" },
              { offset: 0.52, color: "#B83509" },
              { offset: 1, color: "#6E1805" }
            ])
          }),
          // Subtle warm vignette strips left & right
          rect({ name: "Liseré or haut", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 0, width: 1600, height: 10, fill: "#FACC15" }),
          rect({ name: "Liseré or bas", group: "08_ELEMENTS_DECORATIFS", x: 0, y: 570, width: 1600, height: 10, fill: "#FACC15" }),
          // Central dark maroon emblem plaque
          rect({ name: "Écusson sombre central", group: "07_FORMES", x: 562, y: 74, width: 476, height: 246, rx: 42, fill: "#4A0D06", stroke: "#FACC15", strokeWidth: 6 }),
          // Upper crest banner for chef/brand name
          rect({ name: "Crête marque", group: "09_LOGOS", x: 646, y: 24, width: 308, height: 88, rx: 20, fill: "#991B1B", stroke: "#FACC15", strokeWidth: 5 }),
          txt({
            name: "Nom du chef / marque", group: "05_TITRES",
            x: 656, y: 36, width: 288, text: "[VOTRE MARQUE]",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 30, fill: "#FFFFFF", align: "center"
          }),
          txt({
            name: "Label artisan", group: "06_TEXTES",
            x: 656, y: 76, width: 288, text: "CUISINE MAISON",
            fontFamily: "DM Sans", fontWeight: 800, fontSize: 13, fill: "#FDE047", align: "center", letterSpacing: 3
          }),
          // Giant central product title
          txt({
            name: "Titre SHITO", group: "05_TITRES",
            x: 574, y: 112, width: 452, text: "SHITO",
            fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 136, fill: "#FFFFFF", align: "center", letterSpacing: 6
          }),
          txt({
            name: "Sous-titre gourmand", group: "06_TEXTES",
            x: 584, y: 252, width: 432, text: "La sauce pimentée qui sublime vos plats",
            fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 20, fill: "#FDE68A", align: "center"
          }),
          // Real studio spice board framed cleanly above bottom border
          ell({ name: "Ombre planche centrale", group: "02_ARRIERE_PLAN", x: 658, y: 298, width: 286, height: 266, fill: "rgba(35,6,2,0.52)" }),
          img({
            name: "Photo épices fraîches (ronde)", group: "03_IMAGES_PRINCIPALES",
            x: 664, y: 288, width: 272, height: 272,
            src: "/studio/img/pro-shito-board.webp",
            clipShape: "circle"
          }),
          ell({ name: "Anneau or épices", group: "08_ELEMENTS_DECORATIFS", x: 664, y: 288, width: 272, height: 272, fill: "none", stroke: "#FACC15", strokeWidth: 4, opacity: 0.88 }),
          // Left column — yellow header bar + ingredients
          rect({ name: "Bandeau ingrédients", group: "07_FORMES", x: 84, y: 90, width: 348, height: 54, rx: 6, fill: "#FACC15" }),
          txt({
            name: "Titre ingrédients", group: "06_TEXTES",
            x: 92, y: 100, width: 332, text: "INGRÉDIENTS",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 28, fill: "#4A0D06", align: "center", letterSpacing: 1.5
          }),
          txt({
            name: "Liste ingrédients", group: "06_TEXTES",
            x: 84, y: 168, width: 380, text: "Oignon rouge, gingembre,\nail, piment, épices naturelles,\npoisson fumé, crevettes, huile.",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#FFFDF5", lineHeight: 1.38
          }),
          txt({
            name: "Accroche gauche bas", group: "05_TITRES",
            x: 84, y: 406, width: 380, text: "SAUCE\nPIMENTÉE",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 44, fill: "#FFFFFF", lineHeight: 1.05
          }),
          txt({
            name: "Poids net", group: "06_TEXTES",
            x: 84, y: 510, width: 340, text: "POIDS NET : [250 G] • FAIT MAISON",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 16, fill: "#FDE047", letterSpacing: 1.5
          }),
          // Right column — usage + bold WhatsApp bar
          rect({ name: "Bandeau mode d’emploi", group: "07_FORMES", x: 1126, y: 90, width: 392, height: 54, rx: 6, fill: "#FACC15" }),
          txt({
            name: "Titre mode d’emploi", group: "06_TEXTES",
            x: 1134, y: 100, width: 376, text: "MODE D’EMPLOI",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 28, fill: "#4A0D06", align: "center", letterSpacing: 1.5
          }),
          txt({
            name: "Texte mode d’emploi", group: "06_TEXTES",
            x: 1126, y: 168, width: 410, text: "• Toujours utiliser une cuillère sèche.\n• Garder le rebord du pot propre.\n• Laisser assez d’huile en surface.",
            fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFDF5", lineHeight: 1.48
          }),
          rect({ name: "Bandeau commande WhatsApp", group: "10_COORDONNEES", x: 1094, y: 394, width: 440, height: 48, rx: 6, fill: "#FACC15" }),
          txt({
            name: "Label commande", group: "10_COORDONNEES",
            x: 1102, y: 403, width: 424, text: "COMMANDE GROS & WHATSAPP",
            fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 22, fill: "#4A0D06", align: "center", letterSpacing: 1
          }),
          chatIcon(1106, 464, 34, "#FDE047", "10_COORDONNEES"),
          txt({
            name: "Numéro WhatsApp", group: "10_COORDONNEES",
            x: 1150, y: 454, width: 390, text: "+229 XX XX XX XX",
            fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 40, fill: "#FFFFFF", align: "left", letterSpacing: 0.5
          }),
          txt({
            name: "Ville localisation", group: "10_COORDONNEES",
            x: 1150, y: 508, width: 360, text: "[Quartier, Ville]",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#FDE68A"
          }),
          ...cornerMarks(1600, 580, 14, 22, "#FACC15", 2)
        ]
      }]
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
      .resize({ width: Math.min(1280, t.width), withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
    fs.writeFileSync(showPath, fullBuf);

    await sharp(fullBuf)
      .resize({ width: 520, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(thumbPath);

    metaOut.push({
      title: t.title,
      description: t.description,
      category: t.category,
      collectionSlug: t.collectionSlug,
      collectionCode: t.collectionCode,
      proSeries: true,
      styleTag: t.styleTag,
      sector: t.sector,
      designType: t.designType,
      dominantColor: t.dominantColor,
      eventType: t.eventType,
      clientType: t.clientType,
      tags: t.tags,
      format: "psd",
      file_path: `/demo/files/${t.key}.psd`,
      thumb_path: `/demo/thumbs/${t.key}.webp`,
      width: t.width,
      height: t.height,
      size: fullBuf.length + 1800000,
      color: t.color
    });
    console.log("BUILT", t.key, t.doc.pages[0].objects.length + " objs", Math.round(fullBuf.length / 1024) + "KB");
  }

  fs.writeFileSync(META_OUT, JSON.stringify(metaOut, null, 2));
  console.log("DONE_PRO17:", metaOut.length);
})();
