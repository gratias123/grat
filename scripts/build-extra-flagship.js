"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const opentype = require("opentype.js");

const ROOT = path.join(__dirname, "..");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const OUT_DIR = path.join(ROOT, "public", "showcase");
const BG_DIR = path.join(ROOT, "public", "studio", "bg");

const FSM = 1.13;
const FR = 0.222;
const baseOff = (fsz) => fsz * FSM * (1 - FR);
const r2 = (n) => Math.round(n * 100) / 100;

const FONT_FILES = {
  "DM Sans|400": "@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf",
  "DM Sans|500": "@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf",
  "DM Sans|600": "@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf",
  "DM Sans|700": "@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf",
  "DM Sans|800": "@expo-google-fonts/dm-sans/800ExtraBold/DMSans_800ExtraBold.ttf",
  "Bricolage Grotesque|600": "@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf",
  "Bricolage Grotesque|700": "@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf",
  "Bricolage Grotesque|800": "@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf",
  "DM Serif Display|400": "@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf",
  "Space Grotesk|500": "@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf",
  "Space Grotesk|700": "@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf"
};

const fontCache = new Map();
function loadFont(family, weight) {
  const key = `${family}|${weight}`;
  if (!fontCache.has(key)) {
    const rel = FONT_FILES[key];
    if (!rel) throw new Error(`Missing font: ${key}`);
    fontCache.set(key, opentype.loadSync(path.join(ROOT, "node_modules", rel)));
  }
  return fontCache.get(key);
}

let seq = 100;
const uid = (p) => `${p}${++seq}`;
const rect = (x, y, w, h, fill, name = "Forme", opts = {}) => ({
  id: uid("r"), type: "rect", name, x, y, width: w, height: h,
  rx: opts.rx || 0, fill, stroke: opts.stroke || null, strokeWidth: opts.strokeWidth || 0,
  opacity: opts.opacity ?? 1, locked: Boolean(opts.locked)
});
const ellipse = (x, y, w, h, fill, name = "Cercle", opts = {}) => ({
  id: uid("e"), type: "ellipse", name, x, y, width: w, height: h,
  fill, stroke: opts.stroke || null, strokeWidth: opts.strokeWidth || 0,
  opacity: opts.opacity ?? 1, locked: Boolean(opts.locked)
});
const text = (str, { x, baseline, width, fontFamily = "DM Sans", fontWeight = 700, fontSize = 36, fill = "#0B0D11", align = "left", letterSpacing = 0, lineHeight = 1.15, name = "Texte (modifiable)", opacity = 1 }) => ({
  id: uid("t"), type: "text", name, x, y: r2(baseline - baseOff(fontSize)), baseline, width,
  text: str, fontFamily, fontWeight, italic: false, fontSize, fill, align, letterSpacing, lineHeight, opacity, editable: true
});
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function renderTextToSvg(o) {
  const font = loadFont(o.fontFamily, o.fontWeight);
  const scale = o.fontSize / font.unitsPerEm;
  const lines = String(o.text).split("\n");
  const lh = o.fontSize * (o.lineHeight || 1.15);
  let out = "";
  lines.forEach((line, idx) => {
    const ls = o.letterSpacing || 0;
    let totalW = 0;
    const glyphs = font.stringToGlyphs(line);
    glyphs.forEach((g, gi) => {
      totalW += g.advanceWidth * scale + (gi < glyphs.length - 1 ? ls : 0);
    });
    let x = o.x;
    if (o.align === "center") x = o.x + (o.width - totalW) / 2;
    else if (o.align === "right") x = o.x + (o.width - totalW);
    const y = o.baseline + idx * lh;
    let cursor = x;
    glyphs.forEach((g, gi) => {
      const p = g.getPath(cursor, y, o.fontSize);
      const d = p.toPathData(2);
      if (d) out += `<path d="${d}" fill="${esc(o.fill)}" opacity="${o.opacity ?? 1}"/>`;
      cursor += g.advanceWidth * scale + (gi < glyphs.length - 1 ? ls : 0);
    });
  });
  return out;
}

function docToSvg(doc, bgDataUri) {
  const pg = doc.pages[0];
  let defs = "";
  let body = `<rect width="${doc.width}" height="${doc.height}" fill="${esc(pg.background)}"/>`;
  let gid = 0;
  for (const o of pg.objects) {
    if (o.type === "image" && bgDataUri) {
      body += `<image href="${bgDataUri}" x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" preserveAspectRatio="xMidYMid slice" opacity="${o.opacity ?? 1}"/>`;
    } else if (o.type === "rect") {
      let fill = o.fill || "none";
      if (typeof fill === "object" && fill && fill.stops) {
        const id = `g${++gid}`;
        const a = ((fill.angle || 0) * Math.PI) / 180;
        const dx = Math.sin(a), dy = -Math.cos(a);
        const x1 = 50 - dx * 50, y1 = 50 - dy * 50, x2 = 50 + dx * 50, y2 = 50 + dy * 50;
        defs += `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${fill.stops.map(([off, col]) => `<stop offset="${off * 100}%" stop-color="${esc(col)}"/>`).join("")}</linearGradient>`;
        fill = `url(#${id})`;
      }
      const st = o.stroke && o.strokeWidth ? ` stroke="${esc(o.stroke)}" stroke-width="${o.strokeWidth}"` : "";
      body += `<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}" rx="${o.rx || 0}" ry="${o.rx || 0}" fill="${fill}"${st} opacity="${o.opacity ?? 1}"/>`;
    } else if (o.type === "ellipse") {
      const st = o.stroke && o.strokeWidth ? ` stroke="${esc(o.stroke)}" stroke-width="${o.strokeWidth}"` : "";
      body += `<ellipse cx="${o.x + o.width / 2}" cy="${o.y + o.height / 2}" rx="${o.width / 2}" ry="${o.height / 2}" fill="${esc(o.fill || "none")}"${st} opacity="${o.opacity ?? 1}"/>`;
    } else if (o.type === "text") {
      body += renderTextToSvg(o);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}"><defs>${defs}</defs>${body}</svg>`;
}

async function saveTemplate(slug, doc, bgSvg) {
  let bgUri = null;
  if (bgSvg) {
    const bgPath = path.join(BG_DIR, `${slug}.webp`);
    const bgBuf = await sharp(Buffer.from(bgSvg)).webp({ quality: 88 }).toBuffer();
    fs.writeFileSync(bgPath, bgBuf);
    bgUri = `data:image/webp;base64,${bgBuf.toString("base64")}`;
  }
  fs.writeFileSync(path.join(TPL_DIR, `${slug}.json`), JSON.stringify(doc, null, 2));
  const svg = docToSvg(doc, bgUri);
  const fullBuf = await sharp(Buffer.from(svg)).webp({ quality: 88 }).toBuffer();
  fs.writeFileSync(path.join(OUT_DIR, `${slug}.webp`), fullBuf);
  const thumbW = Math.min(640, doc.width);
  const thumbH = Math.round((doc.height * thumbW) / doc.width);
  await sharp(fullBuf).resize(thumbW, thumbH).webp({ quality: 82 }).toFile(path.join(OUT_DIR, `${slug}-t.webp`));
  console.log(`Built ${slug} (${doc.width}x${doc.height}, objects=${doc.pages[0].objects.length})`);
}

async function buildBranding() {
  const W = 1400, H = 1400;
  const doc = {
    format: "gratlab", version: 1, name: "Identité de marque — Kora Studio", width: W, height: H,
    pages: [{
      id: "p1", name: "Planche de marque", background: "#F5F6F8",
      objects: [
        // Top left primary logo tile (deep obsidian)
        rect(64, 64, 790, 620, "#0B0D11", "Bloc logo principal", { rx: 28 }),
        // Geometric Kora emblem (electric blue + amber)
        rect(128, 136, 92, 92, "#1455FF", "Emblème carré", { rx: 22 }),
        ellipse(174, 146, 36, 36, "#F59E0B", "Accent solaire"),
        rect(152, 186, 44, 18, "#FFFFFF", "Barre logo", { rx: 6 }),
        text("KORA", { x: 128, baseline: 416, width: 660, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 164, fill: "#FFFFFF", letterSpacing: -4, name: "Nom de marque" }),
        text("Architecture & Design Produit", { x: 132, baseline: 486, width: 640, fontFamily: "DM Sans", fontWeight: 500, fontSize: 34, fill: "#9AA3B2", name: "Signature de marque" }),
        text("PLANCHE D’IDENTITÉ  ·  ÉDITION 2026", { x: 132, baseline: 626, width: 640, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#F59E0B", letterSpacing: 3, name: "Mention planche" }),

        // Top right monochrome electric blue tile
        rect(886, 64, 450, 340, "#1455FF", "Bloc déclinaison bleue", { rx: 28 }),
        ellipse(1041, 146, 140, 140, "#FFFFFF", "Anneau monogramme", { stroke: "#FFFFFF", strokeWidth: 0 }),
        ellipse(1067, 172, 88, 88, "#1455FF", "Découpe monogramme"),
        ellipse(1124, 154, 42, 42, "#F59E0B", "Point accent"),
        text("SYMBOLE VECTORIEL", { x: 926, baseline: 356, width: 370, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#E5EEFF", align: "center", letterSpacing: 2.5, name: "Légende symbole" }),

        // Middle right amber accent tile
        rect(886, 436, 450, 248, "#F59E0B", "Bloc accent ambre", { rx: 28 }),
        text("Aa", { x: 926, baseline: 590, width: 220, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 118, fill: "#0B0D11", name: "Spécimen Aa" }),
        text("Bricolage\nGrotesque", { x: 1110, baseline: 540, width: 200, fontFamily: "DM Sans", fontWeight: 700, fontSize: 28, fill: "#0B0D11", lineHeight: 1.2, name: "Nom police titre" }),
        text("TITRES & DISPLAY", { x: 1110, baseline: 632, width: 200, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 16, fill: "#402800", letterSpacing: 1.5, name: "Usage police" }),

        // Bottom left: color palette row (4 crisp swatches)
        rect(64, 716, 790, 320, "#FFFFFF", "Carte palette", { rx: 28, stroke: "#E2E5EB", strokeWidth: 2 }),
        text("Palette chromatique", { x: 108, baseline: 786, width: 640, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 34, fill: "#0B0D11", name: "Titre palette" }),
        rect(108, 822, 160, 128, "#0B0D11", "Couleur 1", { rx: 16 }),
        rect(288, 822, 160, 128, "#1455FF", "Couleur 2", { rx: 16 }),
        rect(468, 822, 160, 128, "#F59E0B", "Couleur 3", { rx: 16 }),
        rect(648, 822, 160, 128, "#ECEEF2", "Couleur 4", { rx: 16, stroke: "#D8DCE4", strokeWidth: 2 }),
        text("#0B0D11", { x: 108, baseline: 988, width: 160, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#0B0D11", align: "center", name: "Code hex 1" }),
        text("#1455FF", { x: 288, baseline: 988, width: 160, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#0B0D11", align: "center", name: "Code hex 2" }),
        text("#F59E0B", { x: 468, baseline: 988, width: 160, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#0B0D11", align: "center", name: "Code hex 3" }),
        text("#ECEEF2", { x: 648, baseline: 988, width: 160, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#0B0D11", align: "center", name: "Code hex 4" }),

        // Bottom right: body typography card
        rect(886, 716, 450, 320, "#FFFFFF", "Carte typographie", { rx: 28, stroke: "#E2E5EB", strokeWidth: 2 }),
        text("Typographie corps", { x: 930, baseline: 786, width: 360, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 30, fill: "#0B0D11", name: "Titre typo" }),
        text("DM Sans", { x: 930, baseline: 866, width: 360, fontFamily: "DM Sans", fontWeight: 700, fontSize: 52, fill: "#1455FF", name: "Police corps" }),
        text("ABCDEFGHIJKLM\nabcdefghijklm 0123456789", { x: 930, baseline: 924, width: 370, fontFamily: "DM Sans", fontWeight: 500, fontSize: 22, fill: "#4B5563", lineHeight: 1.45, name: "Alphabet" }),

        // Footer stationery strip
        rect(64, 1068, 1272, 268, "#FFFFFF", "Bandeau papeterie", { rx: 28, stroke: "#E2E5EB", strokeWidth: 2 }),
        rect(112, 1116, 360, 172, "#0B0D11", "Carte visite miniature", { rx: 14 }),
        text("KORA", { x: 144, baseline: 1188, width: 280, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 40, fill: "#FFFFFF", name: "Nom carte" }),
        text("contact@kora-exemple.com\nPorto-Novo  ·  Cotonou", { x: 144, baseline: 1236, width: 290, fontFamily: "DM Sans", fontWeight: 400, fontSize: 18, fill: "#9AA3B2", lineHeight: 1.35, name: "Contact carte" }),
        rect(516, 1116, 772, 172, "#F5F6F8", "Aperçu en-tête", { rx: 14 }),
        text("Prêt à présenter à vos clients.", { x: 560, baseline: 1188, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 40, fill: "#0B0D11", name: "Accroche finale" }),
        text("Remplacez le nom, la palette et les coordonnées\ndans GratLab Studio — 100 % vectoriel et haute définition.", { x: 560, baseline: 1236, width: 690, fontFamily: "DM Sans", fontWeight: 500, fontSize: 19, fill: "#525B69", lineHeight: 1.42, name: "Texte final" })
      ]
    }]
  };
  await saveTemplate("identite-marque-kora", doc);
}

async function buildUiDashboard() {
  const W = 1600, H = 1000;
  const doc = {
    format: "gratlab", version: 1, name: "UI Dashboard — Analytique SaaS", width: W, height: H,
    pages: [{
      id: "p1", name: "Écran principal", background: "#0B0D11",
      objects: [
        // Subtle header frame
        rect(48, 48, 1504, 904, "#11151C", "Fenêtre application", { rx: 28, stroke: "#232A36", strokeWidth: 2 }),
        // Left sidebar
        rect(48, 48, 280, 904, "#0E1117", "Barre latérale", { rx: 28 }),
        rect(290, 48, 38, 904, "#0E1117", "Jonction sidebar"),
        rect(327, 48, 1, 904, "#232A36", "Séparateur sidebar"),
        rect(84, 88, 36, 36, "#1455FF", "Logo carré UI", { rx: 10 }),
        text("Pulseboard", { x: 134, baseline: 116, width: 170, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 26, fill: "#FFFFFF", name: "Nom produit" }),
        rect(72, 168, 232, 48, "#18223A", "Item actif", { rx: 10, stroke: "#1455FF", strokeWidth: 1.5 }),
        text("Vue d’ensemble", { x: 96, baseline: 199, width: 184, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#FFFFFF", name: "Menu 1" }),
        text("Campagnes", { x: 96, baseline: 264, width: 184, fontFamily: "DM Sans", fontWeight: 500, fontSize: 18, fill: "#8C96A8", name: "Menu 2" }),
        text("Clients", { x: 96, baseline: 320, width: 184, fontFamily: "DM Sans", fontWeight: 500, fontSize: 18, fill: "#8C96A8", name: "Menu 3" }),
        text("Revenus", { x: 96, baseline: 376, width: 184, fontFamily: "DM Sans", fontWeight: 500, fontSize: 18, fill: "#8C96A8", name: "Menu 4" }),
        text("Rapports", { x: 96, baseline: 432, width: 184, fontFamily: "DM Sans", fontWeight: 500, fontSize: 18, fill: "#8C96A8", name: "Menu 5" }),
        rect(72, 830, 232, 86, "#161B24", "Carte profil bas", { rx: 14, stroke: "#232A36", strokeWidth: 1.5 }),
        text("Équipe Produit", { x: 96, baseline: 868, width: 184, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", name: "Nom équipe" }),
        text("Forfait Pro  ·  Actif", { x: 96, baseline: 896, width: 184, fontFamily: "DM Sans", fontWeight: 400, fontSize: 15, fill: "#8C96A8", name: "Plan actif" }),

        // Main top bar
        text("Tableau de bord", { x: 376, baseline: 118, width: 520, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 40, fill: "#FFFFFF", name: "Titre écran" }),
        text("Performance commerciale · 30 derniers jours", { x: 376, baseline: 152, width: 580, fontFamily: "DM Sans", fontWeight: 400, fontSize: 19, fill: "#8C96A8", name: "Sous-titre écran" }),
        rect(1310, 84, 198, 52, "#1455FF", "Bouton principal", { rx: 12 }),
        text("Exporter PDF", { x: 1310, baseline: 117, width: 198, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "center", name: "Libellé bouton" }),

        // 3 KPI cards
        rect(376, 192, 358, 174, "#161B24", "Carte KPI 1", { rx: 18, stroke: "#252C38", strokeWidth: 1.5 }),
        text("Chiffre d’affaires", { x: 408, baseline: 238, width: 294, fontFamily: "DM Sans", fontWeight: 500, fontSize: 19, fill: "#9AA3B2", name: "Label KPI 1" }),
        text("48 920 €", { x: 408, baseline: 308, width: 294, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 50, fill: "#FFFFFF", name: "Valeur KPI 1" }),
        text("+18,4 % ce mois", { x: 408, baseline: 344, width: 294, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 17, fill: "#38BDF8", name: "Delta KPI 1" }),

        rect(762, 192, 358, 174, "#161B24", "Carte KPI 2", { rx: 18, stroke: "#252C38", strokeWidth: 1.5 }),
        text("Nouveaux clients", { x: 794, baseline: 238, width: 294, fontFamily: "DM Sans", fontWeight: 500, fontSize: 19, fill: "#9AA3B2", name: "Label KPI 2" }),
        text("1 284", { x: 794, baseline: 308, width: 294, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 50, fill: "#FFFFFF", name: "Valeur KPI 2" }),
        text("+9,2 % vs mois dernier", { x: 794, baseline: 344, width: 294, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 17, fill: "#F59E0B", name: "Delta KPI 2" }),

        rect(1148, 192, 360, 174, "#1455FF", "Carte KPI 3", { rx: 18 }),
        text("Taux de conversion", { x: 1180, baseline: 238, width: 296, fontFamily: "DM Sans", fontWeight: 500, fontSize: 19, fill: "#DCE6FF", name: "Label KPI 3" }),
        text("4,82 %", { x: 1180, baseline: 308, width: 296, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 50, fill: "#FFFFFF", name: "Valeur KPI 3" }),
        text("Objectif dépassé", { x: 1180, baseline: 344, width: 296, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 17, fill: "#FFFFFF", name: "Delta KPI 3" }),

        // Main bar chart card
        rect(376, 398, 744, 514, "#161B24", "Carte graphique", { rx: 20, stroke: "#252C38", strokeWidth: 1.5 }),
        text("Croissance mensuelle", { x: 410, baseline: 450, width: 420, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 28, fill: "#FFFFFF", name: "Titre graphique" }),
        text("Données en milliers d’euros", { x: 410, baseline: 482, width: 420, fontFamily: "DM Sans", fontWeight: 400, fontSize: 17, fill: "#8C96A8", name: "Sous-titre graphique" }),
        // Grid lines
        rect(410, 560, 676, 1, "#232A36", "Ligne grille 1"),
        rect(410, 650, 676, 1, "#232A36", "Ligne grille 2"),
        rect(410, 740, 676, 1, "#232A36", "Ligne grille 3"),
        rect(410, 830, 676, 1, "#2C3545", "Axe X"),
        // 8 editable bars
        rect(430, 720, 54, 110, "#2B3A67", "Barre Jan", { rx: 8 }),
        rect(514, 680, 54, 150, "#2B3A67", "Barre Fév", { rx: 8 }),
        rect(598, 636, 54, 194, "#1455FF", "Barre Mar", { rx: 8 }),
        rect(682, 668, 54, 162, "#2B3A67", "Barre Avr", { rx: 8 }),
        rect(766, 594, 54, 236, "#1455FF", "Barre Mai", { rx: 8 }),
        rect(850, 622, 54, 208, "#2B3A67", "Barre Jun", { rx: 8 }),
        rect(934, 544, 54, 286, "#F59E0B", "Barre Jul", { rx: 8 }),
        rect(1018, 578, 54, 252, "#1455FF", "Barre Aoû", { rx: 8 }),
        ...["JAN", "FÉV", "MAR", "AVR", "MAI", "JUN", "JUL", "AOÛ"].map((m, i) =>
          text(m, { x: 420 + i * 84, baseline: 866, width: 74, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 15, fill: "#8C96A8", align: "center", letterSpacing: 1, name: `Mois ${m}` })
        ),

        // Right panel: top channels
        rect(1148, 398, 360, 514, "#161B24", "Carte canaux", { rx: 20, stroke: "#252C38", strokeWidth: 1.5 }),
        text("Canaux actifs", { x: 1180, baseline: 450, width: 296, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 28, fill: "#FFFFFF", name: "Titre canaux" }),
        text("Recherche organique", { x: 1180, baseline: 530, width: 210, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#E5E7EB", name: "Canal 1" }),
        text("44 %", { x: 1390, baseline: 530, width: 86, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "right", name: "Pct 1" }),
        rect(1180, 548, 296, 12, "#232A36", "Piste 1", { rx: 6 }),
        rect(1180, 548, 178, 12, "#1455FF", "Barre 1", { rx: 6 }),

        text("Réseaux sociaux", { x: 1180, baseline: 626, width: 210, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#E5E7EB", name: "Canal 2" }),
        text("28 %", { x: 1390, baseline: 626, width: 86, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "right", name: "Pct 2" }),
        rect(1180, 644, 296, 12, "#232A36", "Piste 2", { rx: 6 }),
        rect(1180, 644, 122, 12, "#F59E0B", "Barre 2", { rx: 6 }),

        text("Newsletter", { x: 1180, baseline: 722, width: 210, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#E5E7EB", name: "Canal 3" }),
        text("18 %", { x: 1390, baseline: 722, width: 86, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "right", name: "Pct 3" }),
        rect(1180, 740, 296, 12, "#232A36", "Piste 3", { rx: 6 }),
        rect(1180, 740, 82, 12, "#38BDF8", "Barre 3", { rx: 6 }),

        text("Partenaires", { x: 1180, baseline: 818, width: 210, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "#E5E7EB", name: "Canal 4" }),
        text("10 %", { x: 1390, baseline: 818, width: 86, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#FFFFFF", align: "right", name: "Pct 4" }),
        rect(1180, 836, 296, 12, "#232A36", "Piste 4", { rx: 6 }),
        rect(1180, 836, 48, 12, "#9AA3B2", "Barre 4", { rx: 6 })
      ]
    }]
  };
  await saveTemplate("ui-dashboard-analytics", doc);
}

async function buildCvMinimal() {
  const W = 1240, H = 1754;
  const doc = {
    format: "gratlab", version: 1, name: "CV Minimal — Designer & Produit", width: W, height: H,
    pages: [{
      id: "p1", name: "Page 1", background: "#FFFFFF",
      objects: [
        // Top obsidian header band
        rect(0, 0, W, 336, "#0B0D11", "Bandeau en-tête"),
        rect(0, 326, W, 10, "#1455FF", "Ligne accent bleu"),
        text("Nadia Mensah", { x: 88, baseline: 178, width: 780, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 88, fill: "#FFFFFF", letterSpacing: -2, name: "Nom complet" }),
        text("Designer Produit & Direction Artistique", { x: 92, baseline: 238, width: 760, fontFamily: "DM Sans", fontWeight: 500, fontSize: 30, fill: "#F59E0B", name: "Titre professionnel" }),
        text("nadia@exemple-cv.com\n+229 01 00 00 00\nPorto-Novo / Remote", { x: 860, baseline: 148, width: 292, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "#C7CDD8", align: "right", lineHeight: 1.5, name: "Coordonnées" }),

        // Left column: Profile & Experiences
        text("PROFIL", { x: 88, baseline: 428, width: 690, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#1455FF", letterSpacing: 3, name: "Section Profil" }),
        rect(88, 444, 680, 2, "#E5E7EB", "Filet profil"),
        text("Designer produit avec 6 ans d’expérience en identités\nvisuelles, design systems et interfaces SaaS. J’allie\nexigence typographique et approche centrée usage.", { x: 88, baseline: 498, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 24, fill: "#374151", lineHeight: 1.48, name: "Texte profil" }),

        text("EXPÉRIENCES", { x: 88, baseline: 680, width: 690, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#1455FF", letterSpacing: 3, name: "Section Expériences" }),
        rect(88, 696, 680, 2, "#E5E7EB", "Filet expériences"),

        text("Lead Product Designer — Studio Kora", { x: 88, baseline: 758, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 28, fill: "#0B0D11", name: "Poste 1" }),
        text("2023 — Présent  ·  Cotonou & Remote", { x: 88, baseline: 794, width: 680, fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#6B7280", name: "Dates 1" }),
        text("Conception du design system multi-produits et direction de\nl’équipe créative sur 12 lancements de marques digitales.", { x: 88, baseline: 842, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "#374151", lineHeight: 1.45, name: "Détails 1" }),

        text("Designer Graphique Senior — Atelier Nord", { x: 88, baseline: 970, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 28, fill: "#0B0D11", name: "Poste 2" }),
        text("2020 — 2023  ·  Dakar", { x: 88, baseline: 1006, width: 680, fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#6B7280", name: "Dates 2" }),
        text("Création de campagnes social media, packagings produits,\nsupports imprimés et maquettes interactives pour PME.", { x: 88, baseline: 1054, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "#374151", lineHeight: 1.45, name: "Détails 2" }),

        text("UI Designer — Agence Horizon", { x: 88, baseline: 1182, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 28, fill: "#0B0D11", name: "Poste 3" }),
        text("2018 — 2020  ·  Porto-Novo", { x: 88, baseline: 1218, width: 680, fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#6B7280", name: "Dates 3" }),
        text("Maquettes de sites vitrines, e-commerce et tableaux de bord\nresponsive avec prototypage et tests utilisateurs.", { x: 88, baseline: 1266, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "#374151", lineHeight: 1.45, name: "Détails 3" }),

        text("FORMATION", { x: 88, baseline: 1416, width: 690, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 20, fill: "#1455FF", letterSpacing: 3, name: "Section Formation" }),
        rect(88, 1432, 680, 2, "#E5E7EB", "Filet formation"),
        text("Master Design Numérique & Stratégie", { x: 88, baseline: 1492, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 26, fill: "#0B0D11", name: "Diplôme 1" }),
        text("École Supérieure de Design  ·  2016 — 2018", { x: 88, baseline: 1528, width: 680, fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: "#6B7280", name: "École 1" }),
        text("Licence Arts Graphiques & Communication", { x: 88, baseline: 1598, width: 680, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 26, fill: "#0B0D11", name: "Diplôme 2" }),
        text("Université Exemple  ·  2013 — 2016", { x: 88, baseline: 1634, width: 680, fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: "#6B7280", name: "École 2" }),

        // Right column sidebar background
        rect(836, 390, 316, 1280, "#F4F6FA", "Colonne compétences", { rx: 20 }),
        text("COMPÉTENCES", { x: 874, baseline: 454, width: 240, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#1455FF", letterSpacing: 2.5, name: "Titre compétences" }),
        text("Direction artistique\nDesign systems\nUI / UX Web & Mobile\nTypographie & Print\nIdentité de marque\nPrototypage rapide", { x: 874, baseline: 512, width: 244, fontFamily: "DM Sans", fontWeight: 600, fontSize: 21, fill: "#1F2937", lineHeight: 1.85, name: "Liste compétences" }),

        text("OUTILS", { x: 874, baseline: 816, width: 240, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#1455FF", letterSpacing: 2.5, name: "Titre outils" }),
        text("GratLab Studio\nFigma\nPhotoshop\nIllustrator\nInDesign", { x: 874, baseline: 874, width: 244, fontFamily: "DM Sans", fontWeight: 500, fontSize: 21, fill: "#374151", lineHeight: 1.8, name: "Liste outils" }),

        text("LANGUES", { x: 874, baseline: 1140, width: 240, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#1455FF", letterSpacing: 2.5, name: "Titre langues" }),
        text("Français — Natif\nAnglais — Courant", { x: 874, baseline: 1198, width: 244, fontFamily: "DM Sans", fontWeight: 500, fontSize: 21, fill: "#374151", lineHeight: 1.8, name: "Liste langues" }),

        rect(874, 1370, 240, 2, "#D8DEE9", "Filet portfolio"),
        text("PORTFOLIO", { x: 874, baseline: 1424, width: 240, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 18, fill: "#1455FF", letterSpacing: 2.5, name: "Titre portfolio" }),
        text("portfolio-exemple.com\nlinkedin.com/in/nadia", { x: 874, baseline: 1478, width: 244, fontFamily: "DM Sans", fontWeight: 600, fontSize: 19, fill: "#0B0D11", lineHeight: 1.7, name: "Liens portfolio" }),
        text("Textes fictifs à remplacer\navant diffusion.", { x: 874, baseline: 1606, width: 244, fontFamily: "DM Sans", fontWeight: 400, fontSize: 17, fill: "#6B7280", lineHeight: 1.4, name: "Note CV" })
      ]
    }]
  };
  await saveTemplate("cv-designer-minimal", doc);
}

(async () => {
  fs.mkdirSync(TPL_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(BG_DIR, { recursive: true });
  await buildBranding();
  await buildUiDashboard();
  await buildCvMinimal();
})();
