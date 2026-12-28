"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const { renderDocToSvgAsync, loadFont } = require("../lib/psd-writer");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const SHOW_DIR = path.join(ROOT, "public", "showcase");
const META_OUT = path.join(ROOT, "lib", "catalog-pro10-meta.json");

fs.mkdirSync(TPL_DIR, { recursive: true });
fs.mkdirSync(SHOW_DIR, { recursive: true });

let _seq = 1;
const uid = (p) => `${p}${(_seq++).toString(36)}`;

function txt(o) {
  const fam = o.fontFamily || "DM Sans";
  const wt = o.fontWeight || 700;
  const it = Boolean(o.italic);
  const fs = o.fontSize || 32;
  const font = loadFont(fam, wt, it);
  const ascRatio = font.unitsPerEm ? font.ascender / font.unitsPerEm : 0.85;
  const baseline = o.baseline != null ? o.baseline : (o.y != null ? Math.round((o.y + fs * ascRatio) * 100) / 100 : 100);
  const y = o.y != null ? o.y : Math.round((baseline - fs * ascRatio) * 100) / 100;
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
    fontSize: fs,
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
    crop: { zoom: 1, fx: 0.5, fy: 0.5 },
    opacity: o.opacity == null ? 1 : o.opacity,
    angle: o.angle || 0,
    replaceable: true,
    locked: false
  };
}

function linGrad(angle, stops) {
  return { type: "linear", angle, stops };
}

function cornerMarks(W, H, pad, len, color, sw = 3) {
  return [
    pth({ name: "Repère HG", group: "00_GUIDES", d: `M${pad},${pad + len} L${pad},${pad} L${pad + len},${pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.72 }),
    pth({ name: "Repère HD", group: "00_GUIDES", d: `M${W - pad - len},${pad} L${W - pad},${pad} L${W - pad},${pad + len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.72 }),
    pth({ name: "Repère BG", group: "00_GUIDES", d: `M${pad},${H - pad - len} L${pad},${H - pad} L${pad + len},${H - pad}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.72 }),
    pth({ name: "Repère BD", group: "00_GUIDES", d: `M${W - pad - len},${H - pad} L${W - pad},${H - pad} L${W - pad},${H - pad - len}`, fill: "none", stroke: color, strokeWidth: sw, opacity: 0.72 })
  ];
}

// ---------------------------------------------------------------------------
// 10 FLAGSHIP AGENCY-GRADE PROTOTYPE POSTERS (REAL PHOTOGRAPHY + EDITABLE)
// ---------------------------------------------------------------------------
function buildTemplates() {
  const list = [];

  // =========================================================================
  // 01 — ANNIVERSAIRES PRESTIGE OR & CHAMPAGNE
  // =========================================================================
  list.push({
    key: "pro-01-anniversaire-prestige-or",
    title: "Anniversaire Prestige — Or & Champagne",
    description: "Affiche d’anniversaire luxe avec portrait studio en robe champagne, double cadre doré, médaillon d’âge modifiable et bandeau RSVP WhatsApp. 100 % éditable dans GratLab Studio et exportable en vrai PSD multicalques.",
    category: "Print & papeterie",
    collectionSlug: "anniversaires-mariages-celebrations",
    collectionCode: "01",
    styleTag: "Luxe & Or",
    sector: "Célébrations & Événements",
    designType: "Affiche",
    dominantColor: "#D4AF37",
    eventType: "Anniversaire",
    clientType: "Particuliers",
    tags: ["anniversaire", "luxe", "or", "champagne", "gala", "portrait", "celebration", "editable", "psd"],
    color: "#1B140C",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Prestige — Or & Champagne", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#140F0A",
        objects: [
          img({ name: "Portrait célébration (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 0, y: 24, width: 1080, height: 1326, src: "/studio/img/pro-bday-gold.webp" }),
          rect({ name: "Voile haut prestige", group: "02_TEXTURES", x: 0, y: 0, width: 1080, height: 260, fill: linGrad(180, [[0, "rgba(18,12,7,0.94)"], [0.55, "rgba(18,12,7,0.38)"], [1, "rgba(18,12,7,0)"]]) }),
          rect({ name: "Voile bas typographie", group: "02_TEXTURES", x: 0, y: 690, width: 1080, height: 660, fill: linGrad(180, [[0, "rgba(14,10,6,0)"], [0.35, "rgba(14,10,6,0.72)"], [0.7, "rgba(14,10,6,0.95)"], [1, "rgba(12,8,5,0.99)"]]) }),
          rect({ name: "Cadre extérieur or", group: "08_ELEMENTS_DECORATIFS", x: 34, y: 34, width: 1012, height: 1282, rx: 14, fill: "none", stroke: "#E2C068", strokeWidth: 2.5, opacity: 0.78 }),
          rect({ name: "Cadre intérieur or", group: "08_ELEMENTS_DECORATIFS", x: 48, y: 48, width: 984, height: 1254, rx: 10, fill: "none", stroke: "#C99F3B", strokeWidth: 1, opacity: 0.45 }),
          ...cornerMarks(1080, 1350, 62, 34, "#E9CC7A", 2.5),
          txt({ name: "Surtitre événement", group: "06_TEXTES", x: 120, y: 74, width: 840, text: "ÉDITION SPÉCIALE  ·  CÉLÉBRATION PRIVÉE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#EED387", align: "center", letterSpacing: 4.5 }),
          rect({ name: "Filet haut", group: "08_ELEMENTS_DECORATIFS", x: 465, y: 112, width: 150, height: 2, fill: "#D4AF37", opacity: 0.85 }),
          // Age medallion
          ell({ name: "Médaillon âge fond", group: "07_FORMES", x: 806, y: 740, width: 174, height: 174, fill: linGrad(135, [[0, "#F3D98C"], [0.55, "#C99F3B"], [1, "#8D681B"]]), stroke: "#FFF4CE", strokeWidth: 3 }),
          txt({ name: "Âge chiffre", group: "05_TITRES", x: 806, y: 780, width: 174, text: "[XX]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 60, fill: "#181006", align: "center" }),
          txt({ name: "Âge label", group: "06_TEXTES", x: 806, y: 856, width: 174, text: "ANS", fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#181006", align: "center", letterSpacing: 3.5 }),
          // Main display typography
          txt({ name: "Titre Joyeux", group: "05_TITRES", x: 80, y: 868, width: 920, text: "Joyeux", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 82, fill: "#F3D98C", align: "center" }),
          txt({ name: "Titre Anniversaire", group: "05_TITRES", x: 60, y: 946, width: 960, text: "ANNIVERSAIRE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 132, fill: "#FFFFFF", align: "center", letterSpacing: 6 }),
          txt({ name: "Nom du célébré", group: "05_TITRES", x: 80, y: 1094, width: 920, text: "[PRÉNOM & NOM]", fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 40, fill: "#EED387", align: "center", letterSpacing: 3 }),
          rect({ name: "Filet séparateur", group: "08_ELEMENTS_DECORATIFS", x: 300, y: 1152, width: 480, height: 1.5, fill: "#C99F3B", opacity: 0.7 }),
          txt({ name: "Date et lieu", group: "06_TEXTES", x: 80, y: 1170, width: 920, text: "[DATE & HEURE]   ·   [LIEU / VILLE]", fontFamily: "DM Sans", fontWeight: 600, fontSize: 24, fill: "#F5ECE0", align: "center", letterSpacing: 1.6 }),
          // Bottom RSVP bar
          rect({ name: "Bandeau RSVP", group: "07_FORMES", x: 180, y: 1222, width: 720, height: 58, rx: 29, fill: linGrad(90, [[0, "#B88A29"], [0.5, "#E9CC7A"], [1, "#B88A29"]]) }),
          txt({ name: "Contact RSVP", group: "10_COORDONNEES", x: 180, y: 1239, width: 720, text: "RSVP & INFO : [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 21, fill: "#181006", align: "center", letterSpacing: 1.8 })
        ]
      }]
    }
  });

  // =========================================================================
  // 02 — RESTAURATION & MENUS AFRICAINS (Orange / Violet / Blanc)
  // =========================================================================
  list.push({
    key: "pro-02-menu-restaurant-africain",
    title: "Menu Restaurant Africain — Jollof & Grillades",
    description: "Visuel commercial lumineux pour restaurant africain, maquis ou service livraison : 3 assiettes photo découpées, tableau menu modifiable en FCFA et bandeau commande porte-à-porte.",
    category: "Print & papeterie",
    collectionSlug: "restauration-alimentation",
    collectionCode: "02",
    styleTag: "Commercial Vibrant",
    sector: "Restauration & Gastronomie",
    designType: "Menu / Post",
    dominantColor: "#F97316",
    eventType: "Promotion",
    clientType: "Restaurateurs & Traiteurs",
    tags: ["restaurant", "menu", "jollof", "alloco", "grillades", "afrique", "livraison", "fcfa", "editable", "psd"],
    color: "#F97316",
    width: 1080,
    height: 1080,
    doc: {
      format: "gratlab", version: 1, name: "Menu Restaurant Africain — Jollof & Grillades", width: 1080, height: 1080, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#FAF8F5",
        objects: [
          // Vibrant orange curved lower canvas
          rect({ name: "Fond orange bas", group: "01_BACKGROUND", x: 0, y: 420, width: 1080, height: 660, fill: linGrad(135, [[0, "#FF8A00"], [0.6, "#F97316"], [1, "#EA580C"]]) }),
          ell({ name: "Courbe décorative orange", group: "01_BACKGROUND", x: -120, y: 310, width: 1320, height: 320, fill: "#FF8A00" }),
          // Subtle white top angle lines
          rect({ name: "Fond blanc haut", group: "01_BACKGROUND", x: 0, y: 0, width: 1080, height: 375, fill: "#FAF8F5" }),
          // Subtle geometric dots
          rect({ name: "Ruban violet logo", group: "09_LOGOS", x: 540, y: 58, width: 470, height: 78, rx: 10, fill: "#5B145A" }),
          txt({ name: "Nom restaurant", group: "09_LOGOS", x: 64, y: 56, width: 465, text: "[VOTRE]", fontFamily: "Syne", fontWeight: 800, fontSize: 64, fill: "#5B145A", align: "left", letterSpacing: 1 }),
          txt({ name: "Nom cuisine", group: "09_LOGOS", x: 540, y: 66, width: 470, text: "CUISINE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 66, fill: "#FFE4A3", align: "center", letterSpacing: 7 }),
          // Chef badge mark
          ell({ name: "Badge toque fond", group: "09_LOGOS", x: 256, y: 158, width: 106, height: 106, fill: "#FFFFFF", stroke: "#5B145A", strokeWidth: 3.5 }),
          txt({ name: "Badge marque", group: "09_LOGOS", x: 256, y: 185, width: 106, text: "FAIT", fontFamily: "DM Sans", fontWeight: 900, fontSize: 22, fill: "#5B145A", align: "center", letterSpacing: 1 }),
          txt({ name: "Badge sous-texte", group: "09_LOGOS", x: 256, y: 214, width: 106, text: "MAISON", fontFamily: "DM Sans", fontWeight: 700, fontSize: 15, fill: "#EA580C", align: "center", letterSpacing: 1 }),
          // Plum Menu Box
          rect({ name: "Bloc menu violet", group: "07_FORMES", x: 392, y: 152, width: 618, height: 212, rx: 22, fill: "#5B145A" }),
          txt({ name: "Menu colonne 1", group: "06_TEXTES", x: 422, y: 174, width: 295, text: "• Riz gras & poulet\n• Alloco & poisson\n• Igname pilée\n• Attiéké grillé\n• Brochettes bœuf", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", lineHeight: 1.75 }),
          txt({ name: "Menu colonne 2", group: "06_TEXTES", x: 720, y: 174, width: 268, text: "• Jus de bissap\n• Gingembre frais\n• Salade exotique\n• Piment maison\n• Dès [X XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFE4A3", lineHeight: 1.75 }),
          // Three circular food plates with crisp white rims
          ell({ name: "Bordure plat gauche", group: "08_ELEMENTS_DECORATIFS", x: 42, y: 296, width: 312, height: 312, fill: "#FFFFFF" }),
          img({ name: "Plat gauche alloco (remplaçable)", group: "04_IMAGES_SECONDAIRES", x: 54, y: 308, width: 288, height: 288, src: "/studio/img/pro-dish-alloco.webp", clipShape: "circle" }),
          ell({ name: "Bordure plat droite", group: "08_ELEMENTS_DECORATIFS", x: 726, y: 374, width: 304, height: 304, fill: "#FFFFFF" }),
          img({ name: "Plat droite brochettes (remplaçable)", group: "04_IMAGES_SECONDAIRES", x: 738, y: 386, width: 280, height: 280, src: "/studio/img/pro-dish-skewers.webp", clipShape: "circle" }),
          // Dominant center-front Jollof plate
          ell({ name: "Ombre plat principal", group: "08_ELEMENTS_DECORATIFS", x: 262, y: 446, width: 556, height: 556, fill: "rgba(91,20,90,0.22)" }),
          ell({ name: "Bordure plat principal", group: "08_ELEMENTS_DECORATIFS", x: 260, y: 432, width: 556, height: 556, fill: "#FFFFFF" }),
          img({ name: "Plat principal Jollof (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 274, y: 446, width: 528, height: 528, src: "/studio/img/pro-dish-jollof.webp", clipShape: "circle" }),
          // Side callouts
          txt({ name: "Label événements", group: "06_TEXTES", x: 48, y: 650, width: 220, text: "Disponible pour\nMariages\nAnniversaires\nRéceptions\n& Bureaux", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF", lineHeight: 1.48 }),
          txt({ name: "Accroche droite", group: "05_TITRES", x: 830, y: 716, width: 210, text: "Bon\nAppétit\nà tous !", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 40, fill: "#5B145A", align: "center", lineHeight: 1.15 }),
          // Bottom delivery bar
          rect({ name: "Bandeau commande", group: "07_FORMES", x: 84, y: 970, width: 912, height: 74, rx: 14, fill: "#5B145A" }),
          txt({ name: "Téléphone commande", group: "10_COORDONNEES", x: 112, y: 988, width: 610, text: "COMMANDE : [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 29, fill: "#FFFFFF", letterSpacing: 1 }),
          rect({ name: "Badge livraison", group: "07_FORMES", x: 742, y: 982, width: 236, height: 50, rx: 8, fill: "#FFE4A3" }),
          txt({ name: "Texte livraison", group: "10_COORDONNEES", x: 742, y: 996, width: 236, text: "LIVRAISON EXPRESS", fontFamily: "DM Sans", fontWeight: 900, fontSize: 17, fill: "#5B145A", align: "center", letterSpacing: 1.1 })
        ]
      }]
    }
  });

  // =========================================================================
  // 03 — ANNIVERSAIRES ÉDITORIAUX NOIR & ROUGE
  // =========================================================================
  list.push({
    key: "pro-03-anniversaire-editorial-rouge",
    title: "Anniversaire Éditorial — Noir, Blanc & Ruban Rouge",
    description: "Composition éditoriale dramatique inspirée des magazines de mode : portrait noir et blanc sur fond pur, rubans de soie rouge carmin, typographie monumentale blanche et ligne d’accent rouge.",
    category: "Réseaux sociaux",
    collectionSlug: "anniversaires-mariages-celebrations",
    collectionCode: "03",
    styleTag: "Éditorial Mode",
    sector: "Célébrations & Événements",
    designType: "Affiche / Post",
    dominantColor: "#DC2626",
    eventType: "Anniversaire",
    clientType: "Particuliers & Créateurs",
    tags: ["anniversaire", "noir", "blanc", "rouge", "editorial", "mode", "portrait", "editable", "psd"],
    color: "#09090B",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Anniversaire Éditorial — Noir, Blanc & Ruban Rouge", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#050507",
        objects: [
          // Deep crimson atmospheric back ribbon
          pth({ name: "Ruban soie fond", group: "08_ELEMENTS_DECORATIFS", d: "M-80,1010 C220,860 480,1180 1160,820 L1160,960 C540,1290 220,980 -80,1150 Z", fill: linGrad(90, [[0, "#7F1D1D"], [0.45, "#DC2626"], [1, "#991B1B"]]), opacity: 0.9 }),
          // Main B&W dramatic studio portrait
          img({ name: "Portrait N&B (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 56, y: 120, width: 968, height: 1180, src: "/studio/img/pro-bday-noir-red.webp" }),
          // Top dark fade for monumental display title
          rect({ name: "Voile haut titre", group: "02_TEXTURES", x: 0, y: 0, width: 1080, height: 420, fill: linGrad(180, [[0, "rgba(5,5,7,0.96)"], [0.65, "rgba(5,5,7,0.52)"], [1, "rgba(5,5,7,0)"]]) }),
          // Sweeping front crimson ribbon crossing bottom
          pth({ name: "Ruban soie premier plan", group: "08_ELEMENTS_DECORATIFS", d: "M-60,1160 C260,980 680,1270 1140,1040 L1140,1138 C700,1360 280,1095 -60,1248 Z", fill: linGrad(90, [[0, "#991B1B"], [0.35, "#EF4444"], [0.7, "#B91C1C"], [1, "#7F1D1D"]]), opacity: 0.96 }),
          pth({ name: "Ruban fin reflet", group: "08_ELEMENTS_DECORATIFS", d: "M-40,1085 C290,940 720,1200 1120,990", fill: "none", stroke: "#FCA5A5", strokeWidth: 3, opacity: 0.55 }),
          // Editorial bottom scrim
          rect({ name: "Voile bas texte", group: "02_TEXTURES", x: 0, y: 980, width: 1080, height: 370, fill: linGrad(180, [[0, "rgba(5,5,7,0)"], [0.5, "rgba(5,5,7,0.55)"], [1, "rgba(5,5,7,0.94)"]]) }),
          // Vertical red editorial accent bar
          rect({ name: "Barre rouge verticale", group: "08_ELEMENTS_DECORATIFS", x: 64, y: 84, width: 8, height: 224, fill: "#EF4444" }),
          // Monumental typography
          txt({ name: "Étiquette édition", group: "06_TEXTES", x: 96, y: 86, width: 860, text: "[DATE : XX MOIS 20XX]   ·   CÉLÉBRATION", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FCA5A5", letterSpacing: 4 }),
          txt({ name: "Titre principal", group: "05_TITRES", x: 96, y: 120, width: 900, text: "JOYEUX\nANNIVERSAIRE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 108, fill: "#FFFFFF", lineHeight: 0.96, letterSpacing: 4 }),
          txt({ name: "Nom en rouge", group: "05_TITRES", x: 96, y: 334, width: 420, text: "[PRÉNOM & NOM]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 42, fill: "#EF4444" }),
          // Bottom wish & subtle monogram
          rect({ name: "Cartouche vœu", group: "07_FORMES", x: 64, y: 1212, width: 952, height: 74, rx: 4, fill: "rgba(5,5,7,0.72)", stroke: "#EF4444", strokeWidth: 1.5 }),
          txt({ name: "Texte vœu", group: "06_TEXTES", x: 92, y: 1232, width: 620, text: "« Que cette nouvelle année brille de santé, de grâce et de succès. »", fontFamily: "DM Sans", fontWeight: 500, italic: true, fontSize: 19, fill: "#F4F4F5" }),
          txt({ name: "Monogramme contact", group: "10_COORDONNEES", x: 740, y: 1232, width: 248, text: "RSVP · [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#FCA5A5", align: "right", letterSpacing: 0.6 })
        ]
      }]
    }
  });

  // =========================================================================
  // 04 — COSMÉTIQUE & BEAUTÉ (Crème / Bordeaux / Karité)
  // =========================================================================
  list.push({
    key: "pro-04-cosmetique-eclat-bordeaux",
    title: "Cosmétique & Beauté — Éclat Karité & Bordeaux",
    description: "Visuel publicitaire lumineux pour marque de soins, cosmétiques naturels ou institut : portrait peau lumineuse, flacon produit encadré, bande texture wax bordeaux et contact WhatsApp/Instagram.",
    category: "Réseaux sociaux",
    collectionSlug: "beaute-mode-prestations",
    collectionCode: "04",
    styleTag: "Beauté Éditoriale",
    sector: "Beauté & Cosmétiques",
    designType: "Post / Publicité",
    dominantColor: "#7F1D32",
    eventType: "Lancement produit",
    clientType: "Marques & Instituts",
    tags: ["cosmetique", "beaute", "soin", "karite", "skincare", "serum", "bordeaux", "editable", "psd"],
    color: "#F6F0E8",
    width: 1080,
    height: 1080,
    doc: {
      format: "gratlab", version: 1, name: "Cosmétique & Beauté — Éclat Karité & Bordeaux", width: 1080, height: 1080, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#F6EFE5",
        objects: [
          img({ name: "Portrait beauté éclat (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 970, src: "/studio/img/pro-glow-skincare.webp" }),
          // Left soft warm gradient for clean editorial text contrast
          rect({ name: "Voile gauche éditorial", group: "02_TEXTURES", x: 0, y: 0, width: 610, height: 970, fill: linGrad(90, [[0, "rgba(246,239,229,0.96)"], [0.7, "rgba(246,239,229,0.7)"], [1, "rgba(246,239,229,0)"]]) }),
          // Brand mark top left
          rect({ name: "Pastille logo", group: "09_LOGOS", x: 64, y: 58, width: 52, height: 52, rx: 12, fill: "#6D1A2B" }),
          txt({ name: "Initiale logo", group: "09_LOGOS", x: 64, y: 66, width: 52, text: "M", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 34, fill: "#F6EFE5", align: "center" }),
          txt({ name: "Nom marque", group: "09_LOGOS", x: 132, y: 68, width: 320, text: "[VOTRE MARQUE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#6D1A2B", letterSpacing: 2 }),
          // Display headline
          txt({ name: "Surtitre", group: "06_TEXTES", x: 66, y: 186, width: 460, text: "RÉVÉLEZ VOTRE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#2B1B17", letterSpacing: 4.2 }),
          txt({ name: "Titre Éclat", group: "05_TITRES", x: 62, y: 214, width: 490, text: "Beauté\nNaturelle", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 96, fill: "#6D1A2B", lineHeight: 0.96 }),
          rect({ name: "Encadré promesse", group: "07_FORMES", x: 66, y: 422, width: 416, height: 54, rx: 27, fill: "none", stroke: "#2B1B17", strokeWidth: 2 }),
          txt({ name: "Texte promesse", group: "06_TEXTES", x: 66, y: 438, width: 416, text: "AVEC NOS SOINS AU KARITÉ", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#2B1B17", align: "center", letterSpacing: 2 }),
          txt({ name: "Prix indicatif", group: "06_TEXTES", x: 66, y: 500, width: 416, text: "À partir de  [XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#6D1A2B", align: "left" }),
          // Framed product showcase photo
          rect({ name: "Socle bois produit", group: "07_FORMES", x: 54, y: 834, width: 446, height: 112, rx: 8, fill: "#5C2C16" }),
          rect({ name: "Cadre produit blanc", group: "07_FORMES", x: 62, y: 570, width: 430, height: 294, rx: 14, fill: "#FFFFFF", stroke: "#E6D6C3", strokeWidth: 3 }),
          img({ name: "Photo flacon soin (remplaçable)", group: "04_IMAGES_SECONDAIRES", x: 74, y: 582, width: 406, height: 270, rx: 10, src: "/studio/img/pro-skincare-bottle.webp" }),
          rect({ name: "Badge bio", group: "07_FORMES", x: 90, y: 882, width: 374, height: 40, rx: 20, fill: "#F6EFE5" }),
          txt({ name: "Texte badge bio", group: "06_TEXTES", x: 90, y: 892, width: 374, text: "FORMULE DOUCE · LIVRAISON DISPONIBLE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 14, fill: "#5C2C16", align: "center", letterSpacing: 1 }),
          // Wax-tinted burgundy footer strip
          img({ name: "Texture wax pied", group: "02_TEXTURES", x: 0, y: 966, width: 1080, height: 114, src: "/studio/img/pro-wax-strip.webp" }),
          rect({ name: "Voile bordeaux pied", group: "07_FORMES", x: 0, y: 966, width: 1080, height: 114, fill: "rgba(109,26,43,0.88)" }),
          txt({ name: "Réseaux sociaux", group: "10_COORDONNEES", x: 64, y: 1006, width: 440, text: "IG : @votremarque", fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#FAF4EE" }),
          txt({ name: "Contact WhatsApp", group: "10_COORDONNEES", x: 520, y: 1006, width: 496, text: "WhatsApp : [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#FDE68A", align: "right" })
        ]
      }]
    }
  });

  // =========================================================================
  // 05 — BUFFETS, TRAITEURS & MENU DE LA SEMAINE (Orange / Blanc / Vert)
  // =========================================================================
  list.push({
    key: "pro-05-menu-semaine-traiteur",
    title: "Menu de la Semaine — Traiteur & Buffets",
    description: "Affiche hebdomadaire pour restaurant, cantine d’entreprise ou traiteur : bandeau 5 photos de plats réels, planning Lundi à Samedi entièrement modifiable, tarif FCFA et appel WhatsApp.",
    category: "Print & papeterie",
    collectionSlug: "restauration-alimentation",
    collectionCode: "05",
    styleTag: "Menu Hebdomadaire",
    sector: "Restauration & Traiteurs",
    designType: "Affiche / Planning",
    dominantColor: "#EA580C",
    eventType: "Menu semaine",
    clientType: "Traiteurs & Restaurants",
    tags: ["menu", "semaine", "traiteur", "buffet", "lundi", "samedi", "dejeuner", "livraison", "editable", "psd"],
    color: "#EA580C",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Menu de la Semaine — Traiteur & Buffets", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#EA580C",
        objects: [
          rect({ name: "Fond orange dégradé", group: "01_BACKGROUND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(180, [[0, "#F97316"], [0.4, "#EA580C"], [1, "#C2410C"]]) }),
          // Header banner
          rect({ name: "Badge traiteur", group: "09_LOGOS", x: 320, y: 36, width: 440, height: 48, rx: 24, fill: "#FFFFFF" }),
          txt({ name: "Nom du traiteur", group: "09_LOGOS", x: 320, y: 47, width: 440, text: "[NOM DU TRAITEUR / CUISINE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 19, fill: "#C2410C", align: "center", letterSpacing: 1.5 }),
          txt({ name: "Titre Menu", group: "05_TITRES", x: 60, y: 98, width: 960, text: "MENU DE LA", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 72, fill: "#FFFFFF", align: "center", letterSpacing: 8 }),
          txt({ name: "Titre Semaine", group: "05_TITRES", x: 60, y: 158, width: 960, text: "SEMAINE", fontFamily: "Syne", fontWeight: 800, fontSize: 104, fill: "#FEF08A", align: "center", letterSpacing: 4 }),
          txt({ name: "Sous-titre prix", group: "06_TEXTES", x: 100, y: 278, width: 880, text: "Plats cuisinés frais chaque midi  ·  Dès [X XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#FFFFFF", align: "center" }),
          // 5-photo collage strip
          rect({ name: "Bande blanche collage", group: "07_FORMES", x: 0, y: 332, width: 1080, height: 224, fill: "#FFFFFF" }),
          img({ name: "Plat 1 Alloco", group: "04_IMAGES_SECONDAIRES", x: 14, y: 344, width: 200, height: 200, rx: 10, src: "/studio/img/pro-grid-alloco.webp" }),
          img({ name: "Plat 2 Jollof", group: "03_IMAGES_PRINCIPALES", x: 227, y: 344, width: 200, height: 200, rx: 10, src: "/studio/img/pro-grid-jollof.webp" }),
          img({ name: "Plat 3 Grillades", group: "04_IMAGES_SECONDAIRES", x: 440, y: 344, width: 200, height: 200, rx: 10, src: "/studio/img/pro-grid-skewers.webp" }),
          img({ name: "Plat 4 Tilapia", group: "04_IMAGES_SECONDAIRES", x: 653, y: 344, width: 200, height: 200, rx: 10, src: "/studio/img/pro-grid-tilapia.webp" }),
          img({ name: "Plat 5 Pâtisserie", group: "04_IMAGES_SECONDAIRES", x: 866, y: 344, width: 200, height: 200, rx: 10, src: "/studio/img/pro-grid-pastry.webp" }),
          // White structured day card
          rect({ name: "Carte planning blanc", group: "07_FORMES", x: 44, y: 586, width: 992, height: 590, rx: 28, fill: "#FFFFFF" }),
          // Day rows — 2 columns x 3 rows
          ...([
            ["LUNDI", "[Plat du jour + Accompagnement]\n[Option 2 du lundi]", 84, 628],
            ["MARDI", "[Riz gras & poulet braisé]\n[Sauce légume & accompagnement]", 560, 628],
            ["MERCREDI", "[Poisson braisé & alloco]\n[Igname pilée ou attiéké]", 84, 804],
            ["JEUDI", "[Pâte rouge & viande grillée]\n[Option végétarienne]", 560, 804],
            ["VENDREDI", "[Couscous / Riz parfumé]\n[Sauce arachide ou tomate]", 84, 980],
            ["SAMEDI", "[Buffet grillades & brochettes]\n[Boissons maison offertes]", 560, 980]
          ].flatMap(([day, desc, x, y]) => [
            rect({ name: `Pastille ${day}`, group: "07_FORMES", x, y, width: 210, height: 44, rx: 22, fill: "#EA580C" }),
            txt({ name: `Jour ${day}`, group: "05_TITRES", x, y: y + 9, width: 210, text: day, fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#FFFFFF", align: "center", letterSpacing: 2 }),
            txt({ name: `Plats ${day}`, group: "06_TEXTES", x: x + 6, y: y + 58, width: 425, text: desc, fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#27272A", lineHeight: 1.48 }),
            rect({ name: `Séparateur ${day}`, group: "08_ELEMENTS_DECORATIFS", x, y: y + 136, width: 425, height: 2, fill: "#FED7AA" })
          ])),
          // Bottom WhatsApp bar
          rect({ name: "Bandeau WhatsApp", group: "07_FORMES", x: 44, y: 1202, width: 992, height: 102, rx: 22, fill: "#14532D" }),
          txt({ name: "Label commande", group: "06_TEXTES", x: 84, y: 1220, width: 520, text: "COMMANDEZ AVANT [10H] POUR LE MIDI", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#BBF7D0", letterSpacing: 1.6 }),
          txt({ name: "Numéro WhatsApp", group: "10_COORDONNEES", x: 84, y: 1248, width: 560, text: "WHATSAPP : [+229 XX XX XX XX]", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 42, fill: "#FFFFFF", letterSpacing: 2 }),
          rect({ name: "Pastille livraison", group: "07_FORMES", x: 702, y: 1226, width: 300, height: 54, rx: 27, fill: "#22C55E" }),
          txt({ name: "Texte livraison", group: "10_COORDONNEES", x: 702, y: 1241, width: 300, text: "LIVRAISON : [X XXX FCFA]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 18, fill: "#052E16", align: "center", letterSpacing: 1 })
        ]
      }]
    }
  });

  // =========================================================================
  // 06 — FORMATIONS PROFESSIONNELLES (Boulangerie & Pâtisserie)
  // =========================================================================
  list.push({
    key: "pro-06-formation-patisserie-pro",
    title: "Formation Professionnelle — Boulangerie & Pâtisserie",
    description: "Affiche moderne pour centre de formation, école ou atelier pratique : vraie photo d’artisanat boulangère sur ardoise, programme clair en 3 points, durée, tarif FCFA et inscriptions.",
    category: "Print & papeterie",
    collectionSlug: "education-formation-associations",
    collectionCode: "06",
    styleTag: "Atelier & Formation",
    sector: "Éducation & Formation",
    designType: "Affiche",
    dominantColor: "#D97706",
    eventType: "Formation",
    clientType: "Centres & Formateurs",
    tags: ["formation", "patisserie", "boulangerie", "atelier", "ecole", "metier", "inscription", "editable", "psd"],
    color: "#1C1917",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Formation Professionnelle — Boulangerie & Pâtisserie", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#141210",
        objects: [
          img({ name: "Photo atelier pains & viennoiseries (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/bg/menu-boulangerie-artisanale.webp" }),
          rect({ name: "Voile haut ardoise", group: "02_TEXTURES", x: 0, y: 0, width: 1080, height: 820, fill: linGrad(180, [[0, "rgba(20,18,16,0.94)"], [0.7, "rgba(20,18,16,0.72)"], [1, "rgba(20,18,16,0)"]]) }),
          rect({ name: "Voile bas inscription", group: "02_TEXTURES", x: 0, y: 1080, width: 1080, height: 270, fill: linGrad(180, [[0, "rgba(20,18,16,0)"], [0.45, "rgba(20,18,16,0.88)"], [1, "rgba(20,18,16,0.98)"]]) }),
          // Header strip
          rect({ name: "Pastille centre", group: "09_LOGOS", x: 64, y: 58, width: 390, height: 48, rx: 24, fill: "#D97706" }),
          txt({ name: "Nom du centre", group: "09_LOGOS", x: 64, y: 70, width: 390, text: "[NOM DU CENTRE DE FORMATION]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#141210", align: "center", letterSpacing: 1.4 }),
          txt({ name: "Mention session", group: "06_TEXTES", x: 740, y: 70, width: 276, text: "SESSION [MOIS 20XX]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 19, fill: "#FCD34D", align: "right", letterSpacing: 1.8 }),
          // Display headline
          txt({ name: "Surtitre", group: "06_TEXTES", x: 64, y: 150, width: 920, text: "FORMATION 100 % PRATIQUE", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FDE68A", letterSpacing: 4 }),
          txt({ name: "Titre Formation", group: "05_TITRES", x: 60, y: 184, width: 960, text: "Boulangerie &\nPâtisserie Pro", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 96, fill: "#FFFFFF", lineHeight: 0.98 }),
          rect({ name: "Accent or", group: "08_ELEMENTS_DECORATIFS", x: 64, y: 400, width: 160, height: 6, fill: "#F59E0B" }),
          // Structured program card
          rect({ name: "Bloc programme", group: "07_FORMES", x: 64, y: 438, width: 640, height: 248, rx: 18, fill: "rgba(28,25,23,0.84)", stroke: "rgba(245,158,11,0.5)", strokeWidth: 2 }),
          txt({ name: "Titre programme", group: "06_TEXTES", x: 96, y: 462, width: 570, text: "CE QUE VOUS ALLEZ APPRENDRE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#FCD34D", letterSpacing: 2 }),
          txt({ name: "Liste modules", group: "06_TEXTES", x: 96, y: 500, width: 570, text: "• Pains spéciaux, baguettes et levain maison\n• Viennoiseries feuilletées & croissants dorés\n• Gâteaux, crèmes & bases pour votre clientèle", fontFamily: "DM Sans", fontWeight: 600, fontSize: 23, fill: "#F5F5F4", lineHeight: 1.75 }),
          // Price & duration card
          rect({ name: "Badge tarif", group: "07_FORMES", x: 734, y: 438, width: 282, height: 248, rx: 18, fill: "#F59E0B" }),
          txt({ name: "Label durée", group: "06_TEXTES", x: 734, y: 472, width: 282, text: "DURÉE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#451A03", align: "center", letterSpacing: 3 }),
          txt({ name: "Valeur durée", group: "05_TITRES", x: 734, y: 498, width: 282, text: "[X SEM.]", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 54, fill: "#141210", align: "center" }),
          rect({ name: "Filet badge", group: "08_ELEMENTS_DECORATIFS", x: 794, y: 562, width: 162, height: 2, fill: "#451A03", opacity: 0.3 }),
          txt({ name: "Label tarif", group: "06_TEXTES", x: 734, y: 580, width: 282, text: "FRAIS DE FORMATION", fontFamily: "DM Sans", fontWeight: 800, fontSize: 15, fill: "#451A03", align: "center", letterSpacing: 1.6 }),
          txt({ name: "Montant tarif", group: "05_TITRES", x: 734, y: 608, width: 282, text: "[XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 900, fontSize: 28, fill: "#141210", align: "center" }),
          // Footer inscription bar
          rect({ name: "Bandeau inscriptions", group: "07_FORMES", x: 64, y: 1200, width: 952, height: 92, rx: 16, fill: "#FFFFFF" }),
          txt({ name: "Lieu et horaires", group: "06_TEXTES", x: 94, y: 1222, width: 510, text: "[QUARTIER, VILLE]  ·  Places limitées", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#1C1917" }),
          txt({ name: "Texte attestation", group: "06_TEXTES", x: 94, y: 1252, width: 510, text: "Matériel inclus · Attestation remise en fin de parcours", fontFamily: "DM Sans", fontWeight: 500, fontSize: 16, fill: "#57534E" }),
          rect({ name: "Bouton contact", group: "07_FORMES", x: 642, y: 1218, width: 348, height: 56, rx: 28, fill: "#141210" }),
          txt({ name: "Contact inscription", group: "10_COORDONNEES", x: 642, y: 1235, width: 348, text: "INFOS : [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 18, fill: "#FCD34D", align: "center", letterSpacing: 0.8 })
        ]
      }]
    }
  });

  // =========================================================================
  // 07 — RESTAURANTS, CHEFS & SERVICES TRAITEURS (Noir / Rouge / Or)
  // =========================================================================
  list.push({
    key: "pro-07-chef-traiteur-restaurant",
    title: "Restaurant & Chef Traiteur — Poisson Braisé",
    description: "Affiche impactante pour chef traiteur ou restaurant : portrait studio de cheffe tenant un plateau de tilapia braisé et alloco, liste de prestations événementielles, assiette circulaire, bouton WhatsApp et pied de page rouge.",
    category: "Print & papeterie",
    collectionSlug: "restauration-alimentation",
    collectionCode: "07",
    styleTag: "Sombre & Gourmand",
    sector: "Restauration & Traiteurs",
    designType: "Flyer / Affiche",
    dominantColor: "#DC2626",
    eventType: "Promotion",
    clientType: "Chefs & Traiteurs",
    tags: ["chef", "traiteur", "restaurant", "poisson", "tilapia", "alloco", "mariage", "livraison", "editable", "psd"],
    color: "#11090A",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Restaurant & Chef Traiteur — Poisson Braisé", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#0F0708",
        objects: [
          img({ name: "Portrait chef et tilapia (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/img/pro-chef-tilapia.webp" }),
          rect({ name: "Voile gauche rouge-noir", group: "02_TEXTURES", x: 0, y: 0, width: 650, height: 1175, fill: linGrad(90, [[0, "rgba(15,7,8,0.96)"], [0.65, "rgba(15,7,8,0.72)"], [1, "rgba(15,7,8,0)"]]) }),
          rect({ name: "Voile bas bande", group: "02_TEXTURES", x: 0, y: 1080, width: 1080, height: 195, fill: linGrad(180, [[0, "rgba(15,7,8,0)"], [0.35, "rgba(15,7,8,0.9)"], [1, "rgba(15,7,8,0.99)"]]) }),
          // Top-right circular featured dish with gold ring (kept clear of chef face)
          ell({ name: "Anneau or plat vedette", group: "08_ELEMENTS_DECORATIFS", x: 800, y: 32, width: 244, height: 244, fill: "#D4AF37" }),
          img({ name: "Plat circulaire vedette (remplaçable)", group: "04_IMAGES_SECONDAIRES", x: 809, y: 41, width: 226, height: 226, src: "/studio/img/pro-dish-jollof.webp", clipShape: "circle" }),
          // Logo slot top-left
          ell({ name: "Emblème logo", group: "09_LOGOS", x: 56, y: 48, width: 92, height: 92, fill: "#7F1D1D", stroke: "#F59E0B", strokeWidth: 3 }),
          txt({ name: "Initiales logo", group: "09_LOGOS", x: 56, y: 74, width: 92, text: "LOGO", fontFamily: "DM Sans", fontWeight: 900, fontSize: 18, fill: "#FFFFFF", align: "center", letterSpacing: 1 }),
          // Brand display title
          txt({ name: "Nom restaurant ligne 1", group: "05_TITRES", x: 56, y: 172, width: 590, text: "[Les Saveurs]", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 78, fill: "#EF4444" }),
          txt({ name: "Nom restaurant ligne 2", group: "05_TITRES", x: 56, y: 248, width: 590, text: "[du Chef]", fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 88, fill: "#FDE68A" }),
          txt({ name: "Slogan", group: "06_TEXTES", x: 58, y: 356, width: 520, text: "Le goût authentique qui sublime vos tables.", fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF" }),
          // Services list with crisp vector checkmarks
          txt({ name: "Titre prestations", group: "06_TEXTES", x: 58, y: 438, width: 420, text: "DISPONIBLE POUR :", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 42, fill: "#FFFFFF", letterSpacing: 2.5 }),
          ...([
            ["MARIAGES & BAPTÊMES", 502],
            ["ANNIVERSAIRES", 564],
            ["BUFFETS D’ENTREPRISE", 626],
            ["LIVRAISON QUOTIDIENNE", 688]
          ].flatMap(([lbl, yy]) => [
            ell({ name: `Puce ${lbl}`, group: "08_ELEMENTS_DECORATIFS", x: 58, y: yy, width: 44, height: 44, fill: "#DC2626" }),
            pth({ name: `Icône ${lbl}`, group: "08_ELEMENTS_DECORATIFS", d: `M${71},${yy + 22} L${77},${yy + 28} L${89},${yy + 15}`, fill: "none", stroke: "#FFFFFF", strokeWidth: 3.5 }),
            txt({ name: `Service ${lbl}`, group: "06_TEXTES", x: 118, y: yy + 10, width: 390, text: lbl, fontFamily: "DM Sans", fontWeight: 800, fontSize: 21, fill: "#F4F4F5", letterSpacing: 0.8 })
          ])),
          // Prominent WhatsApp CTA card with crisp vector phone icon
          rect({ name: "Bloc commande", group: "07_FORMES", x: 48, y: 802, width: 448, height: 156, rx: 16, fill: linGrad(135, [[0, "#991B1B"], [1, "#7F1D1D"]]), stroke: "#F59E0B", strokeWidth: 2 }),
          txt({ name: "Titre commande", group: "06_TEXTES", x: 64, y: 818, width: 416, text: "COMMANDEZ MAINTENANT", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 36, fill: "#FDE68A", align: "center", letterSpacing: 2 }),
          rect({ name: "Pilule numéro", group: "07_FORMES", x: 74, y: 868, width: 396, height: 68, rx: 34, fill: "#FFFFFF" }),
          ell({ name: "Pastille WhatsApp", group: "08_ELEMENTS_DECORATIFS", x: 86, y: 878, width: 48, height: 48, fill: "#16A34A" }),
          pth({ name: "Icône téléphone", group: "08_ELEMENTS_DECORATIFS", d: "M102,891 L107,891 L109,897 L106,900 C108,904 110,906 114,908 L117,905 L123,907 L123,912 C123,914 121,915 119,915 C109,914 100,905 99,895 C99,893 100,891 102,891 Z", fill: "#FFFFFF" }),
          txt({ name: "Numéro WhatsApp", group: "10_COORDONNEES", x: 142, y: 884, width: 314, text: "[+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 900, fontSize: 25, fill: "#111827", align: "center" }),
          // 3 bottom highlights
          ...([
            ["LIVRAISON RAPIDE", "À domicile · [X XXX FCFA]", 48],
            ["HYGIÈNE & QUALITÉ", "Ingrédients frais du jour", 384],
            ["MENU DU JOUR", "À partir de [X XXX FCFA]", 720]
          ].flatMap(([t1, t2, xx]) => [
            rect({ name: `Encart ${t1}`, group: "07_FORMES", x: xx, y: 1124, width: 312, height: 96, rx: 14, fill: "rgba(255,255,255,0.08)", stroke: "#F59E0B", strokeWidth: 1.8 }),
            txt({ name: `T1 ${t1}`, group: "06_TEXTES", x: xx + 12, y: 1146, width: 288, text: t1, fontFamily: "DM Sans", fontWeight: 800, fontSize: 19, fill: "#FDE68A", align: "center", letterSpacing: 1 }),
            txt({ name: `T2 ${t1}`, group: "06_TEXTES", x: xx + 12, y: 1178, width: 288, text: t2, fontFamily: "DM Sans", fontWeight: 500, fontSize: 16, fill: "#E5E7EB", align: "center" })
          ])),
          // Red footer bar
          rect({ name: "Pied rouge", group: "07_FORMES", x: 0, y: 1252, width: 1080, height: 98, fill: "#B91C1C" }),
          txt({ name: "Adresse & réseaux", group: "10_COORDONNEES", x: 48, y: 1284, width: 984, text: "FB / IG : @votrerestaurant    ·    [QUARTIER, VILLE]    ·    Service traiteur sur mesure", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF", align: "center" })
        ]
      }]
    }
  });

  // =========================================================================
  // 08 — COMMUNICATION INSTITUTIONNELLE & ÉDUCATIVE (Bleu roi / Orange)
  // =========================================================================
  list.push({
    key: "pro-08-concours-educatif-institution",
    title: "Concours Éducatif — Bleu Institutionnel & Orange",
    description: "Affiche officielle pour concours scolaire, bourse, conférence ou événement associatif : bandeau blanc supérieur à 3 emplacements logo, visuel lots studio, calendrier en 3 phases et contacts institutionnels.",
    category: "Print & papeterie",
    collectionSlug: "education-formation-associations",
    collectionCode: "08",
    styleTag: "Institutionnel",
    sector: "Institutions & Éducation",
    designType: "Affiche officielle",
    dominantColor: "#0056B3",
    eventType: "Concours",
    clientType: "Écoles, ONG & Institutions",
    tags: ["concours", "ecole", "education", "institution", "bourse", "calendrier", "bleu", "orange", "editable", "psd"],
    color: "#0047A0",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Concours Éducatif — Bleu Institutionnel & Orange", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#0054B4",
        objects: [
          rect({ name: "Fond bleu roi", group: "01_BACKGROUND", x: 0, y: 0, width: 1080, height: 1350, fill: linGrad(180, [[0, "#0058BC"], [0.6, "#0049A2"], [1, "#003B85"]]) }),
          // White curved top header for partner logos
          rect({ name: "Bandeau blanc logos", group: "07_FORMES", x: 0, y: 0, width: 1080, height: 170, fill: "#FFFFFF" }),
          ell({ name: "Courbe blanche logos", group: "07_FORMES", x: -80, y: 74, width: 1240, height: 176, fill: "#FFFFFF" }),
          ...([
            ["[LOGO 1]", 130],
            ["[LOGO 2]", 430],
            ["[LOGO 3]", 730]
          ].flatMap(([lbl, xx]) => [
            rect({ name: `Emplacement ${lbl}`, group: "09_LOGOS", x: xx, y: 54, width: 220, height: 108, rx: 14, fill: "#F1F5F9", stroke: "#CBD5E1", strokeWidth: 2, strokeDash: [6, 5] }),
            txt({ name: `Texte ${lbl}`, group: "09_LOGOS", x: xx, y: 94, width: 220, text: lbl, fontFamily: "DM Sans", fontWeight: 800, fontSize: 18, fill: "#64748B", align: "center", letterSpacing: 1.5 })
          ])),
          // Studio prize bundle left
          img({ name: "Visuel lots à gagner (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 24, y: 292, width: 520, height: 520, rx: 24, src: "/studio/img/pro-edu-prizes.webp" }),
          rect({ name: "Pastille lots", group: "07_FORMES", x: 60, y: 800, width: 448, height: 48, rx: 24, fill: "rgba(255,255,255,0.16)", stroke: "rgba(255,255,255,0.45)", strokeWidth: 1.5 }),
          pth({ name: "Étoile lots", group: "08_ELEMENTS_DECORATIFS", d: "M108,811 L111.5,819 L120,819.5 L113.5,825 L115.5,833 L108,828.5 L100.5,833 L102.5,825 L96,819.5 L104.5,819 Z", fill: "#FDE047" }),
          txt({ name: "Label lots", group: "06_TEXTES", x: 120, y: 812, width: 368, text: "Nombreux lots & prix à gagner", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", align: "center" }),
          // Right headline column
          rect({ name: "Bandeau orange titre", group: "07_FORMES", x: 580, y: 318, width: 436, height: 92, rx: 14, fill: "#F97316" }),
          txt({ name: "Titre Concours", group: "05_TITRES", x: 580, y: 326, width: 436, text: "CONCOURS", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 80, fill: "#FFFFFF", align: "center", letterSpacing: 6 }),
          txt({ name: "Sujet du concours", group: "05_TITRES", x: 576, y: 430, width: 444, text: "DE [MATIÈRE /\nDISCIPLINE]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 48, fill: "#FFFFFF", align: "center", lineHeight: 1.08 }),
          txt({ name: "Édition", group: "06_TEXTES", x: 576, y: 556, width: 444, text: "ÉDITION [20XX]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 30, fill: "#FDBA74", align: "center", letterSpacing: 3 }),
          rect({ name: "Encadré public", group: "07_FORMES", x: 590, y: 626, width: 416, height: 56, rx: 12, fill: "#FFFFFF" }),
          txt({ name: "Label public", group: "06_TEXTES", x: 590, y: 641, width: 416, text: "CLASSES CONCERNÉES", fontFamily: "DM Sans", fontWeight: 900, fontSize: 20, fill: "#EA580C", align: "center", letterSpacing: 1.5 }),
          txt({ name: "Classes liste", group: "05_TITRES", x: 576, y: 702, width: 444, text: "[CM2 · 3e · 1re]", fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 40, fill: "#FFFFFF", align: "center" }),
          // Rounded Orange 3-column calendar strip
          rect({ name: "Bloc calendrier orange", group: "07_FORMES", x: 52, y: 892, width: 976, height: 248, rx: 28, fill: "#F97316", stroke: "#FFFFFF", strokeWidth: 4 }),
          rect({ name: "Séparateur col 1", group: "08_ELEMENTS_DECORATIFS", x: 377, y: 928, width: 2, height: 176, fill: "rgba(255,255,255,0.4)" }),
          rect({ name: "Séparateur col 2", group: "08_ELEMENTS_DECORATIFS", x: 703, y: 928, width: 2, height: 176, fill: "rgba(255,255,255,0.4)" }),
          ...([
            ["PHASE\nD’INSCRIPTION", "Du [Date début]\nau [Date limite]", 72],
            ["PHASE\nDE SÉLECTION", "[Jour & Date]\n[Heure] · [Lieu]", 398],
            ["PHASE\nFINALE", "[Jour & Date]\n[Heure] · Remise", 724]
          ].flatMap(([hd, bd, xx]) => [
            txt({ name: `Entête ${hd}`, group: "06_TEXTES", x: xx, y: 920, width: 284, text: hd, fontFamily: "DM Sans", fontWeight: 900, fontSize: 23, fill: "#FEF08A", align: "center", lineHeight: 1.15 }),
            txt({ name: `Détail ${hd}`, group: "06_TEXTES", x: xx, y: 1004, width: 284, text: bd, fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", lineHeight: 1.45 })
          ])),
          // Contacts row
          rect({ name: "Badge contacts", group: "07_FORMES", x: 56, y: 1178, width: 220, height: 54, rx: 27, fill: "#FFFFFF" }),
          txt({ name: "Label contacts", group: "06_TEXTES", x: 56, y: 1193, width: 220, text: "CONTACTS", fontFamily: "DM Sans", fontWeight: 900, fontSize: 20, fill: "#EA580C", align: "center", letterSpacing: 1.8 }),
          txt({ name: "Téléphones contacts", group: "10_COORDONNEES", x: 298, y: 1188, width: 726, text: "[+229 XX XX XX XX]  /  [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 26, fill: "#FFFFFF" }),
          // Clean white bottom footer
          rect({ name: "Pied blanc institutionnel", group: "07_FORMES", x: 0, y: 1266, width: 1080, height: 84, fill: "#FFFFFF" }),
          txt({ name: "Organisation & site", group: "10_COORDONNEES", x: 64, y: 1295, width: 952, text: "[Nom de l’institution / association]    ·    www.votre-site.org", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#0047A0", align: "center" })
        ]
      }]
    }
  });

  // =========================================================================
  // 09 — MUSIQUE, CLUBS & ATELIERS (Bleu nuit / Or)
  // =========================================================================
  list.push({
    key: "pro-09-ecole-musique-jazz",
    title: "Musique, Club & Ateliers — Scène Live Nuit",
    description: "Affiche élégante pour école de musique, club de jazz, concert intimiste ou atelier vocal : photo de scène dramatique bleu nuit avec trompettiste, typographie monumentale or & blanc et créneaux modifiables.",
    category: "Réseaux sociaux",
    collectionSlug: "musique-concerts-soirees",
    collectionCode: "09",
    styleTag: "Nocturne & Scène",
    sector: "Musique & Culture",
    designType: "Affiche / Flyer",
    dominantColor: "#1E1B4B",
    eventType: "Concert / Atelier",
    clientType: "Artistes, Écoles & Clubs",
    tags: ["musique", "concert", "jazz", "atelier", "cours", "scene", "nuit", "soiree", "editable", "psd"],
    color: "#0C1028",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Musique, Club & Ateliers — Scène Live Nuit", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#0A0E24",
        objects: [
          img({ name: "Photo scène musicale nuit (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 0, y: 0, width: 1080, height: 1350, src: "/studio/bg/affiche-festival-jazz-nuit.webp" }),
          rect({ name: "Voile haut nuit", group: "02_TEXTURES", x: 0, y: 0, width: 1080, height: 700, fill: linGrad(180, [[0, "rgba(10,14,36,0.92)"], [0.65, "rgba(10,14,36,0.52)"], [1, "rgba(10,14,36,0)"]]) }),
          rect({ name: "Voile bas contact", group: "02_TEXTURES", x: 0, y: 1120, width: 1080, height: 230, fill: linGrad(180, [[0, "rgba(10,14,36,0)"], [0.45, "rgba(10,14,36,0.88)"], [1, "rgba(10,14,36,0.98)"]]) }),
          // Top thin frame
          rect({ name: "Cadre fin or", group: "08_ELEMENTS_DECORATIFS", x: 40, y: 40, width: 1000, height: 1270, rx: 12, fill: "none", stroke: "#EAB308", strokeWidth: 1.5, opacity: 0.45 }),
          // Soundbar accent mark
          ...([22, 46, 34, 62, 40, 26].map((hh, i) =>
            rect({ name: `Barre son ${i + 1}`, group: "08_ELEMENTS_DECORATIFS", x: 84 + i * 16, y: 112 - hh / 2, width: 8, height: hh, rx: 4, fill: i === 3 ? "#FACC15" : "#E2E8F0", opacity: 0.9 })
          )),
          txt({ name: "Label saison", group: "06_TEXTES", x: 204, y: 98, width: 792, text: "[SAISON 20XX]  ·  [NOM DU CLUB / ÉCOLE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FDE047", align: "right", letterSpacing: 2.8 }),
          // Monumental headline
          txt({ name: "Titre principal", group: "05_TITRES", x: 80, y: 178, width: 920, text: "ATELIERS &\nSCÈNE LIVE", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 132, fill: "#FFFFFF", align: "center", lineHeight: 0.94, letterSpacing: 5 }),
          txt({ name: "Sous-titre éditorial", group: "06_TEXTES", x: 100, y: 444, width: 880, text: "Cours pratiques, jam sessions et concerts chaque semaine", fontFamily: "DM Serif Display", fontWeight: 400, italic: true, fontSize: 34, fill: "#FDE047", align: "center" }),
          // 3 Instrument pills
          ...([
            ["Guitare & Basse", 118],
            ["Piano & Clavier", 408],
            ["Percussions & Chant", 698]
          ].flatMap(([lbl, xx]) => [
            rect({ name: `Discipline ${lbl}`, group: "07_FORMES", x: xx, y: 528, width: 264, height: 52, rx: 26, fill: "rgba(255,255,255,0.1)", stroke: "rgba(253,224,71,0.65)", strokeWidth: 1.5 }),
            txt({ name: `Texte ${lbl}`, group: "06_TEXTES", x: xx, y: 542, width: 264, text: lbl, fontFamily: "DM Sans", fontWeight: 700, fontSize: 19, fill: "#FFFFFF", align: "center" })
          ])),
          // Bottom schedule & contact bar
          rect({ name: "Bandeau infoline", group: "07_FORMES", x: 80, y: 1182, width: 920, height: 92, rx: 16, fill: "rgba(15,23,42,0.88)", stroke: "#FACC15", strokeWidth: 2 }),
          txt({ name: "Jours et horaires", group: "06_TEXTES", x: 112, y: 1204, width: 520, text: "[VENDREDI & SAMEDI]  ·  À partir de [20H00]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF" }),
          txt({ name: "Lieu", group: "06_TEXTES", x: 112, y: 1236, width: 520, text: "[LIEU / QUARTIER, VILLE]  ·  Entrée : [X XXX FCFA]", fontFamily: "DM Sans", fontWeight: 500, fontSize: 17, fill: "#CBD5E1" }),
          rect({ name: "Pilule contact", group: "07_FORMES", x: 668, y: 1202, width: 300, height: 52, rx: 26, fill: "#FACC15" }),
          txt({ name: "Téléphone club", group: "10_COORDONNEES", x: 668, y: 1216, width: 300, text: "[+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 900, fontSize: 20, fill: "#0F172A", align: "center" })
        ]
      }]
    }
  });

  // =========================================================================
  // 10 — FESTIVALS, OLD SCHOOL & ÉVÉNEMENTS (Soleil / Terracotta / Émeraude)
  // =========================================================================
  list.push({
    key: "pro-10-festival-culturel-sunset",
    title: "Festival Culturel — Soleil, Terracotta & Émeraude",
    description: "Affiche chaleureuse pour festival afro, soirée rétro, kermesse culturelle ou grand rassemblement : œuvre picturale soleil couchant encadrée, typographie expressive Syne & Bebas Neue, programmation et billetterie.",
    category: "Réseaux sociaux",
    collectionSlug: "musique-concerts-soirees",
    collectionCode: "10",
    styleTag: "Rétro-Moderne",
    sector: "Culture & Festivals",
    designType: "Affiche Festival",
    dominantColor: "#C2410C",
    eventType: "Festival",
    clientType: "Organisateurs & Agences",
    tags: ["festival", "culture", "afro", "soleil", "concert", "danse", "terracotta", "evenement", "editable", "psd"],
    color: "#3B1D0E",
    width: 1080,
    height: 1350,
    doc: {
      format: "gratlab", version: 1, name: "Festival Culturel — Soleil, Terracotta & Émeraude", width: 1080, height: 1350, dpi: 150,
      pages: [{
        id: "p1", name: "Page 1", background: "#FBF4E8",
        objects: [
          // Warm parchment outer frame + subtle inner accent border
          rect({ name: "Fond parchemin", group: "01_BACKGROUND", x: 0, y: 0, width: 1080, height: 1350, fill: "#FAF1E2" }),
          rect({ name: "Bordure émeraude", group: "08_ELEMENTS_DECORATIFS", x: 30, y: 30, width: 1020, height: 1290, rx: 22, fill: "none", stroke: "#0F5E55", strokeWidth: 3 }),
          // Header strip
          rect({ name: "Ruban édition", group: "07_FORMES", x: 350, y: 64, width: 380, height: 46, rx: 23, fill: "#0F5E55" }),
          txt({ name: "Texte édition", group: "06_TEXTES", x: 350, y: 76, width: 380, text: "[ÉDITION 20XX  ·  3 JOURS LIVE]", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#FEF3C7", align: "center", letterSpacing: 2 }),
          // Hero monumental title
          txt({ name: "Titre Festival", group: "05_TITRES", x: 64, y: 132, width: 952, text: "SOLEIL FEST", fontFamily: "Syne", fontWeight: 800, fontSize: 80, fill: "#2E150A", align: "center", letterSpacing: 1 }),
          txt({ name: "Discipline tagline", group: "06_TEXTES", x: 80, y: 244, width: 920, text: "MUSIQUE   ·   DANSE   ·   ART   ·   GASTRONOMIE", fontFamily: "DM Sans", fontWeight: 800, fontSize: 21, fill: "#C2410C", align: "center", letterSpacing: 3.5 }),
          // Framed festival sun artwork (real asset)
          rect({ name: "Cadre illustration terracotta", group: "07_FORMES", x: 68, y: 298, width: 944, height: 676, rx: 28, fill: "#C2410C" }),
          img({ name: "Œuvre soleil festival (remplaçable)", group: "03_IMAGES_PRINCIPALES", x: 80, y: 310, width: 920, height: 652, rx: 22, src: "/studio/bg/affiche-festival-culturel-soleil.webp" }),
          // Overlaid artist badge
          rect({ name: "Pastille artistes", group: "07_FORMES", x: 112, y: 896, width: 856, height: 48, rx: 24, fill: "rgba(46,21,10,0.88)" }),
          txt({ name: "Line-up exemple", group: "06_TEXTES", x: 112, y: 909, width: 856, text: "AVEC : [ARTISTE 1]  ·  [ARTISTE 2]  ·  [DJ INVITÉ]  ·  [TROUPE]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FEF3C7", align: "center", letterSpacing: 1.5 }),
          // Bottom date/location block
          txt({ name: "Dates", group: "05_TITRES", x: 64, y: 1006, width: 952, text: "[VENDREDI XX — DIMANCHE XX MOIS]", fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 60, fill: "#0F5E55", align: "center", letterSpacing: 3 }),
          txt({ name: "Lieu exact", group: "06_TEXTES", x: 64, y: 1076, width: 952, text: "[PLACE / ESPLANADE · VILLE, PAYS]  ·  Dès [16H00]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 23, fill: "#2E150A", align: "center" }),
          // Bottom ticket bar
          rect({ name: "Bandeau pass", group: "07_FORMES", x: 68, y: 1146, width: 944, height: 120, rx: 20, fill: "#2E150A" }),
          txt({ name: "Label pass", group: "06_TEXTES", x: 102, y: 1170, width: 420, text: "PASS & RÉSERVATIONS", fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#FDBA74", letterSpacing: 2 }),
          txt({ name: "Tarifs pass", group: "05_TITRES", x: 102, y: 1200, width: 460, text: "Standard [X XXX FCFA] · VIP [XX XXX FCFA]", fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF" }),
          rect({ name: "Bouton infoline", group: "07_FORMES", x: 616, y: 1176, width: 360, height: 60, rx: 30, fill: "#F59E0B" }),
          txt({ name: "Contact festival", group: "10_COORDONNEES", x: 616, y: 1193, width: 360, text: "INFOLINE : [+229 XX XX XX XX]", fontFamily: "DM Sans", fontWeight: 900, fontSize: 19, fill: "#2E150A", align: "center", letterSpacing: 0.8 })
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
    const jsonPath = path.join(TPL_DIR, `${t.key}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(t.doc, null, 2));

    const svg = await renderDocToSvgAsync(t.doc);
    const showPath = path.join(SHOW_DIR, `${t.key}.webp`);
    const thumbPath = path.join(SHOW_DIR, `${t.key}-t.webp`);

    const fullBuf = await sharp(Buffer.from(svg))
      .resize({ width: 960, withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();
    fs.writeFileSync(showPath, fullBuf);

    await sharp(fullBuf)
      .resize({ width: 480, withoutEnlargement: true })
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
  console.log("DONE_PRO10:", metaOut.length);
})();
