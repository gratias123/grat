"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const opentype = require("opentype.js");

const ROOT = path.join(__dirname, "..");
const SRC_IMG_DIR = path.join(ROOT, "src", "assets", "images");
const BG_DIR = path.join(ROOT, "public", "studio", "bg");
const TPL_DIR = path.join(ROOT, "public", "studio", "templates");
const OUT_DIR = path.join(ROOT, "public", "showcase");

const FSM = 1.13;
const FR = 0.222;
const baseOff = (fsz) => fsz * FSM * (1 - FR);

const FONT_FILES = {
  "DM Sans|400": "@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf",
  "DM Sans|500": "@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf",
  "DM Sans|600": "@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf",
  "DM Sans|700": "@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf",
  "DM Sans|800": "@expo-google-fonts/dm-sans/800ExtraBold/DMSans_800ExtraBold.ttf",
  "Bricolage Grotesque|400": "@expo-google-fonts/bricolage-grotesque/400Regular/BricolageGrotesque_400Regular.ttf",
  "Bricolage Grotesque|500": "@expo-google-fonts/bricolage-grotesque/500Medium/BricolageGrotesque_500Medium.ttf",
  "Bricolage Grotesque|600": "@expo-google-fonts/bricolage-grotesque/600SemiBold/BricolageGrotesque_600SemiBold.ttf",
  "Bricolage Grotesque|700": "@expo-google-fonts/bricolage-grotesque/700Bold/BricolageGrotesque_700Bold.ttf",
  "Bricolage Grotesque|800": "@expo-google-fonts/bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf",
  "Syne|700": "@expo-google-fonts/syne/700Bold/Syne_700Bold.ttf",
  "Syne|800": "@expo-google-fonts/syne/800ExtraBold/Syne_800ExtraBold.ttf",
  "Space Grotesk|500": "@expo-google-fonts/space-grotesk/500Medium/SpaceGrotesk_500Medium.ttf",
  "Space Grotesk|700": "@expo-google-fonts/space-grotesk/700Bold/SpaceGrotesk_700Bold.ttf",
  "DM Serif Display|400": "@expo-google-fonts/dm-serif-display/400Regular/DMSerifDisplay_400Regular.ttf",
  "Bebas Neue|400": "@expo-google-fonts/bebas-neue/400Regular/BebasNeue_400Regular.ttf"
};

const fontCache = new Map();
function loadFont(family, weight) {
  const key = `${family}|${weight}`;
  if (!fontCache.has(key)) {
    const rel = FONT_FILES[key];
    if (!rel) throw new Error(`Missing font mapping: ${key}`);
    fontCache.set(key, opentype.loadSync(path.join(ROOT, "node_modules", rel)));
  }
  return fontCache.get(key);
}

const r2 = (n) => Math.round(n * 100) / 100;
let seq = 0;
const uid = (p) => `${p}${++seq}`;

const bgImg = (src, w, h, name = "Photo de fond (remplaçable)", opts = {}) => ({
  id: uid("i"),
  type: "image",
  name,
  x: opts.x ?? 0,
  y: opts.y ?? 0,
  width: w,
  height: h,
  src,
  crop: opts.crop || { zoom: 1, fx: 0.5, fy: 0.5 },
  opacity: opts.opacity ?? 1,
  replaceable: opts.replaceable !== false,
  locked: Boolean(opts.locked)
});

const rect = (x, y, w, h, fill, name = "Forme", opts = {}) => ({
  id: uid("r"),
  type: "rect",
  name,
  x,
  y,
  width: w,
  height: h,
  rx: opts.rx || 0,
  fill,
  stroke: opts.stroke || null,
  strokeWidth: opts.strokeWidth || 0,
  opacity: opts.opacity ?? 1,
  shadow: opts.shadow || undefined,
  locked: Boolean(opts.locked)
});

const ellipse = (x, y, w, h, fill, name = "Cercle", opts = {}) => ({
  id: uid("e"),
  type: "ellipse",
  name,
  x,
  y,
  width: w,
  height: h,
  fill,
  stroke: opts.stroke || null,
  strokeWidth: opts.strokeWidth || 0,
  opacity: opts.opacity ?? 1,
  locked: Boolean(opts.locked)
});

function text(str, { x, baseline, width, fontFamily = "DM Sans", fontWeight = 700, fontSize = 48, fill = "#FFFFFF", align = "left", letterSpacing = 0, lineHeight = 1.15, name = "Texte (modifiable)", opacity = 1, shadow }) {
  return {
    id: uid("t"),
    type: "text",
    name,
    x,
    y: r2(baseline - baseOff(fontSize)),
    baseline,
    width,
    text: str,
    fontFamily,
    fontWeight,
    italic: false,
    fontSize,
    fill,
    align,
    letterSpacing,
    lineHeight,
    opacity,
    editable: true,
    shadow: shadow || undefined
  };
}

const grad = (angle, stops) => ({ type: "linear", angle, stops });

// Convert raw generated text-free backgrounds into tracked /studio/bg/<slug>.webp
const BG_MAP = [
  ["bg_jazz_nuit", "affiche-festival-jazz-nuit"],
  ["bg_festival_soleil", "affiche-festival-culturel-soleil"],
  ["bg_restaurant_maquis", "affiche-restaurant-maquis"],
  ["bg_mode_wax", "post-mode-africaine-wax"],
  ["bg_cosmetique_sauge", "post-cosmetique-sauge"],
  ["bg_flash_info_rouge", "post-flash-info-rouge"],
  ["bg_tech_braise", "banniere-lancement-tech-braise"],
  ["bg_youtube_cobalt", "miniature-youtube-cobalt"],
  ["bg_cartes_papier", "cartes-de-visite-papier"],
  ["bg_flyer_sable", "flyer-entreprise-sable"],
  ["bg_certificat_nuit", "certificat-nuit-et-or"],
  ["bg_mockup_telephone", "mockup-telephone-face"],
  ["bg_story_cafe", "story-cafe-specialite"],
  ["bg_menu_boulangerie", "menu-boulangerie-artisanale"],
  ["bg_motif_wax_terracotta", "motif-wax-terracotta"],
  ["bg_motif_botanique", "texture-lin-botanique"],
  ["bg_fond_gradient_aurore", "fond-soie-aurore"],
  ["bg_illustration_atelier", "illustration-atelier-creatif"]
];

async function prepareBackgrounds() {
  fs.mkdirSync(BG_DIR, { recursive: true });
  if (!fs.existsSync(SRC_IMG_DIR)) return;
  const files = fs.readdirSync(SRC_IMG_DIR);
  for (const [prefix, slug] of BG_MAP) {
    const f = files.find((x) => x.startsWith(prefix + "_"));
    if (!f) continue;
    await sharp(path.join(SRC_IMG_DIR, f))
      .resize({ width: 1440, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(path.join(BG_DIR, `${slug}.webp`));
    console.log("bg OK:", slug);
  }
  fs.rmSync(path.join(ROOT, "src"), { recursive: true, force: true });
}

// 12 TRUE, agency-grade, 100% EDITABLE WYSIWYG GratLab Studio templates
function buildTemplates() {
  seq = 0;
  return [
    {
      slug: "affiche-festival-jazz-nuit",
      name: "Affiche Festival Jazz — Nuit",
      width: 1240,
      height: 1754,
      background: "#0B0A1F",
      objects: [
        bgImg("/studio/bg/affiche-festival-jazz-nuit.webp", 1240, 1754, "Photo concert (remplaçable)", { crop: { zoom: 1, fx: 0.5, fy: 0.5 } }),
        rect(0, 0, 1240, 920, grad(180, [[0, "rgba(11,10,31,0.72)"], [0.65, "rgba(11,10,31,0.34)"], [1, "rgba(11,10,31,0)"]]), "Dégradé haut", { opacity: 1 }),
        rect(0, 1340, 1240, 414, grad(180, [[0, "rgba(11,10,31,0)"], [0.55, "rgba(11,10,31,0.76)"], [1, "rgba(11,10,31,0.94)"]]), "Dégradé bas"),
        rect(88, 92, 330, 52, "#F5B841", "Badge édition", { rx: 26 }),
        text("ÉDITION 2026  ·  PORTO-NOVO", { x: 88, baseline: 126, width: 330, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#121024", align: "center", letterSpacing: 1.8, name: "Étiquette édition" }),
        text("03–05 JUILLET", { x: 830, baseline: 128, width: 322, fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#F5B841", align: "right", letterSpacing: 2, name: "Dates (haut)" }),
        rect(88, 176, 1064, 2, "rgba(255,243,214,0.28)", "Filet supérieur"),
        text("NUITS DE", { x: 84, baseline: 382, width: 1060, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 188, fill: "#FFF4DC", letterSpacing: 4, name: "Titre ligne 1" }),
        text("JAZZ & SOUL", { x: 84, baseline: 572, width: 1070, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 214, fill: "#F5B841", letterSpacing: 3, name: "Titre principal" }),
        rect(90, 616, 140, 6, "#F5B841", "Barre accent"),
        text("Trois soirées de concerts live, cuivres et\nimprovisations sous les étoiles du Jardin des Plantes.", { x: 90, baseline: 682, width: 760, fontFamily: "DM Sans", fontWeight: 500, fontSize: 32, fill: "#EFE7D6", lineHeight: 1.38, name: "Accroche" }),
        rect(88, 1498, 1064, 2, "rgba(245,184,65,0.45)", "Filet inférieur"),
        text("PROGRAMMATION LIVE", { x: 88, baseline: 1554, width: 480, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#F5B841", letterSpacing: 2.5, name: "Libellé programme" }),
        text("Scène Jazz  ·  Quartet Lagune  ·  Soirée Acoustique", { x: 88, baseline: 1604, width: 760, fontFamily: "DM Sans", fontWeight: 500, fontSize: 26, fill: "#FFF4DC", name: "Artistes" }),
        text("Jardin des Plantes, Porto-Novo  ·  Entrée 20h00", { x: 88, baseline: 1662, width: 760, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "rgba(255,244,220,0.72)", name: "Lieu & horaire" }),
        rect(874, 1546, 278, 86, "#FFF4DC", "Bouton billetterie", { rx: 43 }),
        text("ENTRÉE LIBRE", { x: 874, baseline: 1599, width: 278, fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#121024", align: "center", letterSpacing: 1.4, name: "Texte bouton" })
      ]
    },
    {
      slug: "affiche-festival-culturel-soleil",
      name: "Affiche Festival Culturel — Soleil",
      width: 1240,
      height: 1754,
      background: "#FBF1DF",
      objects: [
        bgImg("/studio/bg/affiche-festival-culturel-soleil.webp", 1240, 1754, "Toile peinte (remplaçable)"),
        rect(72, 72, 1096, 460, "rgba(251,241,223,0.88)", "Cartouche titre", { rx: 28 }),
        rect(112, 114, 240, 44, "#0F5A53", "Badge saison", { rx: 22 }),
        text("ARTS & CULTURE", { x: 112, baseline: 143, width: 240, fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#FFF8EB", align: "center", letterSpacing: 2, name: "Catégorie" }),
        text("14–17 AOÛT 2026", { x: 760, baseline: 145, width: 368, fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#B84723", align: "right", letterSpacing: 2, name: "Dates" }),
        text("FESTIVAL", { x: 112, baseline: 294, width: 1016, fontFamily: "Syne", fontWeight: 800, fontSize: 100, fill: "#1A1410", letterSpacing: -2, name: "Titre ligne 1" }),
        text("DU SOLEIL", { x: 112, baseline: 410, width: 1016, fontFamily: "Syne", fontWeight: 800, fontSize: 96, fill: "#B84723", letterSpacing: -2, name: "Titre principal" }),
        text("Danses · Expositions · Musique · Artisanat contemporain", { x: 114, baseline: 486, width: 1010, fontFamily: "DM Sans", fontWeight: 600, fontSize: 26, fill: "#3B2D24", name: "Sous-titre" }),
        rect(72, 1412, 1096, 268, "#1A1410", "Bandeau pied de page", { rx: 28 }),
        text("PLACE BAYOL · PORTO-NOVO", { x: 118, baseline: 1486, width: 650, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 30, fill: "#F5B841", letterSpacing: 1.5, name: "Lieu" }),
        text("4 jours de rencontres créatives et de spectacles en plein air.", { x: 118, baseline: 1546, width: 660, fontFamily: "DM Sans", fontWeight: 400, fontSize: 26, fill: "#FBF1DF", name: "Description" }),
        text("programme@festivalsoleil.example", { x: 118, baseline: 1618, width: 660, fontFamily: "DM Sans", fontWeight: 500, fontSize: 22, fill: "rgba(251,241,223,0.68)", name: "Contact" }),
        ellipse(898, 1456, 190, 190, "#E07A22", "Pastille info"),
        text("ENTRÉE", { x: 898, baseline: 1538, width: 190, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFF8EB", align: "center", letterSpacing: 2, name: "Pastille haut" }),
        text("GRATUITE", { x: 898, baseline: 1574, width: 190, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 42, fill: "#FFF8EB", align: "center", letterSpacing: 2, name: "Pastille bas" })
      ]
    },
    {
      slug: "affiche-restaurant-maquis",
      name: "Affiche Restaurant — Maquis",
      width: 1080,
      height: 1350,
      background: "#141617",
      objects: [
        bgImg("/studio/bg/affiche-restaurant-maquis.webp", 1080, 1350, "Photo plat (remplaçable)"),
        rect(0, 0, 1080, 620, grad(180, [[0, "rgba(18,20,22,0.88)"], [0.7, "rgba(18,20,22,0.52)"], [1, "rgba(18,20,22,0)"]]), "Voile lisible haut"),
        rect(0, 1130, 1080, 220, grad(180, [[0, "rgba(18,20,22,0)"], [0.5, "rgba(18,20,22,0.82)"], [1, "rgba(18,20,22,0.96)"]]), "Voile lisible bas"),
        rect(72, 72, 260, 48, "#E38B29", "Badge menu", { rx: 24 }),
        text("CUISINE AU FEU", { x: 72, baseline: 103, width: 260, fontFamily: "DM Sans", fontWeight: 800, fontSize: 17, fill: "#141617", align: "center", letterSpacing: 2, name: "Badge texte" }),
        text("LA BRAISE", { x: 72, baseline: 254, width: 720, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 152, fill: "#FFF7EA", letterSpacing: 3, name: "Nom du restaurant" }),
        text("D’ICI & D’AILLEURS", { x: 74, baseline: 344, width: 720, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 66, fill: "#E38B29", name: "Sous-titre" }),
        rect(74, 382, 120, 4, "#E38B29", "Trait accent"),
        text("Alloco grillé, brochettes épicées et\nboissons maison servies chaque soir.", { x: 74, baseline: 438, width: 620, fontFamily: "DM Sans", fontWeight: 500, fontSize: 28, fill: "#F1E8DA", lineHeight: 1.35, name: "Accroche" }),
        ellipse(824, 92, 184, 184, "#1A1C1E", "Cercle prix", { stroke: "#E38B29", strokeWidth: 4 }),
        text("FORMULE", { x: 824, baseline: 162, width: 184, fontFamily: "DM Sans", fontWeight: 700, fontSize: 16, fill: "#E38B29", align: "center", letterSpacing: 2, name: "Prix libellé" }),
        text("3 500", { x: 824, baseline: 214, width: 184, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 60, fill: "#FFF7EA", align: "center", name: "Prix montant" }),
        text("FCFA", { x: 824, baseline: 244, width: 184, fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#F1E8DA", align: "center", letterSpacing: 2, name: "Devise" }),
        text("OUVERT DU MARDI AU DIMANCHE  ·  12H – 23H", { x: 72, baseline: 1244, width: 936, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#E38B29", align: "center", letterSpacing: 2.2, name: "Horaires" }),
        text("Quartier Ouando, Porto-Novo  ·  +229 01 00 00 00", { x: 72, baseline: 1290, width: 936, fontFamily: "DM Sans", fontWeight: 500, fontSize: 22, fill: "#FFF7EA", align: "center", name: "Adresse & téléphone" })
      ]
    },
    {
      slug: "post-mode-africaine-wax",
      name: "Post Mode africaine — Wax",
      width: 1080,
      height: 1350,
      background: "#10161C",
      objects: [
        bgImg("/studio/bg/post-mode-africaine-wax.webp", 1080, 1350, "Photo textile wax (remplaçable)"),
        rect(0, 0, 1080, 620, grad(180, [[0, "rgba(14,19,26,0.9)"], [0.75, "rgba(14,19,26,0.45)"], [1, "rgba(14,19,26,0)"]]), "Voile haut"),
        rect(0, 1020, 1080, 330, grad(180, [[0, "rgba(14,19,26,0)"], [0.65, "rgba(14,19,26,0.58)"], [1, "rgba(14,19,26,0.82)"]]), "Voile bas"),
        rect(68, 68, 944, 1214, "transparent", "Cadre fin", { stroke: "rgba(255,244,226,0.35)", strokeWidth: 2 }),
        text("NOUVELLE COLLECTION  ·  2026", { x: 104, baseline: 138, width: 650, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#E8A855", letterSpacing: 3, name: "Kicker" }),
        text("ATELIER", { x: 100, baseline: 266, width: 880, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 112, fill: "#FFF6E9", name: "Titre ligne 1" }),
        text("WAX & SOIE", { x: 100, baseline: 382, width: 880, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 112, fill: "#E8A855", name: "Titre principal" }),
        text("Coupes contemporaines taillées à la main\ndans des cotons imprimés en série limitée.", { x: 104, baseline: 448, width: 700, fontFamily: "DM Sans", fontWeight: 500, fontSize: 28, fill: "#F5ECE0", lineHeight: 1.38, name: "Description" }),
        rect(104, 1140, 340, 76, "#FFF6E9", "Bouton action", { rx: 38 }),
        text("DÉCOUVRIR", { x: 104, baseline: 1186, width: 340, fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#10161C", align: "center", letterSpacing: 2.4, name: "Bouton texte" }),
        rect(690, 1146, 286, 64, "rgba(16,22,28,0.68)", "Pastille compte", { rx: 32, stroke: "rgba(255,246,233,0.28)", strokeWidth: 1.5 }),
        text("@ATELIER.WAX", { x: 690, baseline: 1186, width: 286, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFF6E9", align: "center", letterSpacing: 2, name: "Compte social" })
      ]
    },
    {
      slug: "post-cosmetique-sauge",
      name: "Post Cosmétique — Sauge",
      width: 1080,
      height: 1350,
      background: "#F4EFE6",
      objects: [
        bgImg("/studio/bg/post-cosmetique-sauge.webp", 1080, 1350, "Photo flacon (remplaçable)"),
        rect(0, 0, 1080, 620, grad(180, [[0, "rgba(244,239,230,0.82)"], [0.7, "rgba(244,239,230,0.28)"], [1, "rgba(244,239,230,0)"]]), "Voile doux haut"),
        text("SOIN BOTANIQUE NATUREL", { x: 84, baseline: 126, width: 912, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#3F5947", align: "center", letterSpacing: 3.6, name: "Étiquette" }),
        rect(480, 152, 120, 2, "#3F5947", "Filet central"),
        text("Sérum Éclat", { x: 84, baseline: 288, width: 912, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 126, fill: "#1F2A22", align: "center", name: "Titre principal" }),
        text("aux extraits d’eucalyptus & karité", { x: 84, baseline: 364, width: 912, fontFamily: "DM Sans", fontWeight: 500, fontSize: 34, fill: "#3F5947", align: "center", name: "Sous-titre" }),
        rect(340, 422, 400, 66, "#2D4234", "Badge formule", { rx: 33 }),
        text("98 % D’ORIGINE NATURELLE", { x: 340, baseline: 463, width: 400, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#F4EFE6", align: "center", letterSpacing: 1.8, name: "Texte badge" }),
        rect(84, 1212, 912, 68, "rgba(255,252,247,0.86)", "Bandeau prix", { rx: 34 }),
        text("Disponible en boutique  ·  12 500 FCFA  ·  30 ml", { x: 84, baseline: 1255, width: 912, fontFamily: "DM Sans", fontWeight: 700, fontSize: 23, fill: "#1F2A22", align: "center", letterSpacing: 0.5, name: "Infos boutique" })
      ]
    },
    {
      slug: "post-flash-info-rouge",
      name: "Post Flash info — Rouge",
      width: 1080,
      height: 1080,
      background: "#0B0D11",
      objects: [
        bgImg("/studio/bg/post-flash-info-rouge.webp", 1080, 1080, "Photo actualité (remplaçable)"),
        rect(0, 410, 1080, 670, grad(180, [[0, "rgba(11,13,17,0)"], [0.42, "rgba(11,13,17,0.78)"], [1, "rgba(11,13,17,0.96)"]]), "Voile bas"),
        rect(0, 0, 1080, 14, "#E01E2D", "Bandeau rouge haut"),
        rect(68, 68, 250, 56, "#E01E2D", "Badge Flash Info", { rx: 6 }),
        text("FLASH INFO", { x: 68, baseline: 106, width: 250, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 36, fill: "#FFFFFF", align: "center", letterSpacing: 2.5, name: "Étiquette" }),
        text("DIRECT  ·  18H30", { x: 740, baseline: 106, width: 272, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", align: "right", letterSpacing: 1.8, name: "Heure" }),
        rect(68, 646, 86, 6, "#E01E2D", "Barre titre"),
        text("NOUVEAU PLAN URBAIN", { x: 68, baseline: 752, width: 944, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 96, fill: "#FFFFFF", letterSpacing: 1.5, name: "Titre ligne 1" }),
        text("POUR LA MOBILITÉ EN 2026", { x: 68, baseline: 842, width: 944, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 90, fill: "#FFFFFF", letterSpacing: 1.5, name: "Titre ligne 2" }),
        text("Les axes principaux seront réaménagés dès le premier\ntrimestre avec de nouvelles voies dédiées.", { x: 68, baseline: 908, width: 880, fontFamily: "DM Sans", fontWeight: 500, fontSize: 28, fill: "#D9DDE3", lineHeight: 1.35, name: "Chapeau" }),
        rect(68, 990, 944, 2, "rgba(255,255,255,0.22)", "Filet source"),
        text("SOURCE : RÉDACTION GRATLAB  ·  DÉVELOPPEMENT & VILLES", { x: 68, baseline: 1032, width: 944, fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#E01E2D", letterSpacing: 2, name: "Pied de source" })
      ]
    },
    {
      slug: "banniere-lancement-tech-braise",
      name: "Bannière Lancement tech — Braise",
      width: 1920,
      height: 1080,
      background: "#121011",
      objects: [
        bgImg("/studio/bg/banniere-lancement-tech-braise.webp", 1920, 1080, "Fond 3D braise (remplaçable)"),
        rect(0, 0, 1180, 1080, grad(90, [[0, "rgba(18,16,17,0.88)"], [0.68, "rgba(18,16,17,0.45)"], [1, "rgba(18,16,17,0)"]]), "Voile gauche"),
        rect(112, 178, 340, 56, "rgba(255,122,61,0.18)", "Badge lancement", { rx: 28, stroke: "#FF7A3D", strokeWidth: 2 }),
        text("VERSION 2.0  ·  DISPONIBLE", { x: 112, baseline: 214, width: 340, fontFamily: "DM Sans", fontWeight: 700, fontSize: 19, fill: "#FFB089", align: "center", letterSpacing: 1.8, name: "Badge texte" }),
        text("Pilotez vos", { x: 112, baseline: 392, width: 960, fontFamily: "Syne", fontWeight: 800, fontSize: 106, fill: "#FFFFFF", letterSpacing: -2, name: "Titre ligne 1" }),
        text("paiements.", { x: 112, baseline: 516, width: 960, fontFamily: "Syne", fontWeight: 800, fontSize: 106, fill: "#FF7A3D", letterSpacing: -2, name: "Titre principal" }),
        text("Encaissements instantanés, suivi clair et sécurité\nbancaire dans une interface pensée pour aller vite.", { x: 116, baseline: 626, width: 920, fontFamily: "DM Sans", fontWeight: 500, fontSize: 38, fill: "#EDE6E2", lineHeight: 1.4, name: "Sous-titre" }),
        rect(116, 760, 420, 96, "#FF7A3D", "Bouton principal", { rx: 48 }),
        text("COMMENCER GRATUITEMENT", { x: 116, baseline: 817, width: 420, fontFamily: "DM Sans", fontWeight: 800, fontSize: 22, fill: "#140E0C", align: "center", letterSpacing: 1.2, name: "Texte bouton" }),
        rect(564, 760, 290, 96, "rgba(255,255,255,0.08)", "Bouton secondaire", { rx: 48, stroke: "rgba(255,255,255,0.34)", strokeWidth: 2 }),
        text("VOIR LA DÉMO", { x: 564, baseline: 817, width: 290, fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#FFFFFF", align: "center", letterSpacing: 1.5, name: "Texte démo" }),
        text("12 000+ équipes actives  ·  99,98 % disponibilité", { x: 118, baseline: 938, width: 880, fontFamily: "Space Grotesk", fontWeight: 500, fontSize: 24, fill: "rgba(255,244,236,0.7)", name: "Preuve sociale" })
      ]
    },
    {
      slug: "miniature-youtube-cobalt",
      name: "Miniature YouTube — Cobalt",
      width: 1280,
      height: 720,
      background: "#070D24",
      objects: [
        bgImg("/studio/bg/miniature-youtube-cobalt.webp", 1280, 720, "Fond néon 3D (remplaçable)"),
        rect(0, 0, 820, 720, grad(90, [[0, "rgba(7,13,36,0.85)"], [0.7, "rgba(7,13,36,0.35)"], [1, "rgba(7,13,36,0)"]]), "Voile lisible"),
        rect(68, 96, 260, 56, "#FF2E93", "Badge épisode", { rx: 12 }),
        text("NOUVEAU TUTO", { x: 68, baseline: 134, width: 260, fontFamily: "DM Sans", fontWeight: 800, fontSize: 24, fill: "#FFFFFF", align: "center", letterSpacing: 1.6, name: "Étiquette" }),
        text("MAÎTRISER LE", { x: 64, baseline: 320, width: 860, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 138, fill: "#FFFFFF", letterSpacing: 2, name: "Titre ligne 1" }),
        text("DESIGN PRO", { x: 64, baseline: 468, width: 860, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 162, fill: "#46C2FF", letterSpacing: 2, name: "Titre principal" }),
        rect(68, 520, 480, 92, "#FFFFFF", "Pastille durée", { rx: 18 }),
        text("EN 15 MINUTES CHRONO", { x: 68, baseline: 579, width: 480, fontFamily: "DM Sans", fontWeight: 800, fontSize: 32, fill: "#070D24", align: "center", letterSpacing: 0.6, name: "Sous-titre" })
      ]
    },
    {
      slug: "cartes-de-visite-papier",
      name: "Cartes de visite — Papier",
      width: 1620,
      height: 1260,
      background: "#EFE9DD",
      objects: [
        bgImg("/studio/bg/cartes-de-visite-papier.webp", 1620, 1260, "Texture papier coton (remplaçable)"),
        rect(140, 130, 1340, 1000, "transparent", "Cadre intérieur", { stroke: "rgba(24,35,51,0.18)", strokeWidth: 2 }),
        rect(200, 190, 98, 98, "#182333", "Monogramme carré", { rx: 14 }),
        text("GL", { x: 200, baseline: 256, width: 98, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 50, fill: "#DFC086", align: "center", name: "Initiales logo" }),
        text("STUDIO DE DESIGN", { x: 326, baseline: 248, width: 700, fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#182333", letterSpacing: 4, name: "Nom du studio" }),
        text("DIRECTION ARTISTIQUE", { x: 1020, baseline: 248, width: 400, fontFamily: "DM Sans", fontWeight: 600, fontSize: 20, fill: "#8C6F3D", align: "right", letterSpacing: 2.5, name: "Spécialité" }),
        text("Amina K.", { x: 200, baseline: 600, width: 1220, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 138, fill: "#182333", name: "Nom & prénom" }),
        text("Directrice Artistique & Identité Visuelle", { x: 204, baseline: 676, width: 1080, fontFamily: "DM Sans", fontWeight: 500, fontSize: 38, fill: "#5A6068", name: "Poste" }),
        rect(204, 740, 180, 5, "#B79253", "Filet doré"),
        text("+229 01 00 00 00  ·  bonjour@atelier-exemple.com", { x: 204, baseline: 916, width: 1200, fontFamily: "DM Sans", fontWeight: 600, fontSize: 30, fill: "#182333", name: "Téléphone & email" }),
        text("www.atelier-exemple.com  ·  Porto-Novo, Bénin", { x: 204, baseline: 974, width: 1200, fontFamily: "DM Sans", fontWeight: 400, fontSize: 28, fill: "#5A6068", name: "Site & adresse" }),
        rect(204, 1022, 1212, 2, "rgba(24,35,51,0.16)", "Filet bas")
      ]
    },
    {
      slug: "flyer-entreprise-sable",
      name: "Flyer Entreprise — Sable",
      width: 1240,
      height: 1754,
      background: "#E8DDD0",
      objects: [
        bgImg("/studio/bg/flyer-entreprise-sable.webp", 1240, 1754, "Photo architecture (remplaçable)"),
        rect(0, 0, 1240, 820, grad(180, [[0, "rgba(232,221,208,0.88)"], [0.75, "rgba(232,221,208,0.42)"], [1, "rgba(232,221,208,0)"]]), "Voile sable haut"),
        rect(88, 92, 280, 48, "#221E1A", "Badge cabinet", { rx: 24 }),
        text("CONSEIL & STRATÉGIE", { x: 88, baseline: 123, width: 280, fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#F7F1E8", align: "center", letterSpacing: 1.8, name: "Badge texte" }),
        text("Bâtissez votre", { x: 88, baseline: 286, width: 1064, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 108, fill: "#1F1B17", letterSpacing: -2, name: "Titre ligne 1" }),
        text("croissance durable.", { x: 88, baseline: 404, width: 1064, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 108, fill: "#8C5E35", letterSpacing: -2, name: "Titre principal" }),
        text("Accompagnement opérationnel, organisation et\ntransformation digitale pour dirigeants exigeants.", { x: 90, baseline: 492, width: 920, fontFamily: "DM Sans", fontWeight: 500, fontSize: 34, fill: "#3B332C", lineHeight: 1.4, name: "Sous-titre" }),
        rect(88, 1344, 1064, 322, "rgba(31,27,23,0.92)", "Carte contact", { rx: 24 }),
        text("01  Audit & diagnostic", { x: 140, baseline: 1424, width: 320, fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#E5C39C", name: "Service 1" }),
        text("02  Pilotage projet", { x: 480, baseline: 1424, width: 300, fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#E5C39C", name: "Service 2" }),
        text("03  Formation équipes", { x: 800, baseline: 1424, width: 320, fontFamily: "DM Sans", fontWeight: 700, fontSize: 25, fill: "#E5C39C", name: "Service 3" }),
        rect(140, 1468, 960, 2, "rgba(229,195,156,0.28)", "Filet carte"),
        text("Prenez rendez-vous dès maintenant", { x: 140, baseline: 1544, width: 640, fontFamily: "Bricolage Grotesque", fontWeight: 700, fontSize: 38, fill: "#FFFFFF", name: "Appel action" }),
        text("contact@conseil-exemple.com  ·  +229 01 00 00 00", { x: 140, baseline: 1602, width: 700, fontFamily: "DM Sans", fontWeight: 400, fontSize: 24, fill: "rgba(255,255,255,0.74)", name: "Coordonnées" }),
        rect(828, 1518, 272, 78, "#E5C39C", "Bouton contact", { rx: 39 }),
        text("NOUS ÉCRIRE", { x: 828, baseline: 1565, width: 272, fontFamily: "DM Sans", fontWeight: 800, fontSize: 20, fill: "#1F1B17", align: "center", letterSpacing: 1.5, name: "Texte bouton" })
      ]
    },
    {
      slug: "certificat-nuit-et-or",
      name: "Certificat — Nuit et or",
      width: 1754,
      height: 1240,
      background: "#0B1629",
      objects: [
        bgImg("/studio/bg/certificat-nuit-et-or.webp", 1754, 1240, "Texture lin nuit (remplaçable)"),
        rect(66, 66, 1622, 1108, "transparent", "Cadre or extérieur", { stroke: "#D4AF63", strokeWidth: 4 }),
        rect(88, 88, 1578, 1064, "transparent", "Cadre or intérieur", { stroke: "rgba(212,175,99,0.45)", strokeWidth: 2 }),
        text("DIPLÔME OFFICIEL  ·  SESSION 2026", { x: 177, baseline: 214, width: 1400, fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#D4AF63", align: "center", letterSpacing: 5, name: "En-tête" }),
        text("CERTIFICAT", { x: 177, baseline: 368, width: 1400, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 124, fill: "#FFF8EB", align: "center", letterSpacing: 4, name: "Titre principal" }),
        text("D’EXCELLENCE & DE RÉUSSITE", { x: 177, baseline: 432, width: 1400, fontFamily: "DM Sans", fontWeight: 600, fontSize: 28, fill: "#D4AF63", align: "center", letterSpacing: 4.5, name: "Sous-titre" }),
        rect(737, 474, 280, 3, "#D4AF63", "Filet central"),
        text("Décerné fièrement à", { x: 177, baseline: 562, width: 1400, fontFamily: "DM Sans", fontWeight: 400, fontSize: 30, fill: "rgba(255,248,235,0.75)", align: "center", name: "Mention" }),
        text("Prénom Nom du Lauréat", { x: 177, baseline: 678, width: 1400, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 96, fill: "#FFFFFF", align: "center", name: "Nom du lauréat" }),
        rect(477, 712, 800, 2, "rgba(212,175,99,0.5)", "Ligne nom"),
        text("pour avoir validé avec succès la formation complète en\nDirection Artistique & Conception Graphique (120 heures).", { x: 277, baseline: 792, width: 1200, fontFamily: "DM Sans", fontWeight: 400, fontSize: 30, fill: "#E7DFCE", align: "center", lineHeight: 1.45, name: "Motif" }),
        ellipse(807, 892, 140, 140, "rgba(212,175,99,0.14)", "Sceau circulaire", { stroke: "#D4AF63", strokeWidth: 3 }),
        text("2026", { x: 807, baseline: 974, width: 140, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 38, fill: "#D4AF63", align: "center", name: "Année sceau" }),
        rect(220, 996, 360, 2, "rgba(255,248,235,0.4)", "Ligne date"),
        text("DATE DE DÉLIVRANCE", { x: 220, baseline: 1038, width: 360, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "rgba(255,248,235,0.68)", align: "center", letterSpacing: 2, name: "Libellé date" }),
        rect(1174, 996, 360, 2, "rgba(255,248,235,0.4)", "Ligne signature"),
        text("SIGNATURE DIRECTION", { x: 1174, baseline: 1038, width: 360, fontFamily: "DM Sans", fontWeight: 600, fontSize: 18, fill: "rgba(255,248,235,0.68)", align: "center", letterSpacing: 2, name: "Libellé signature" })
      ]
    },
    {
      slug: "mockup-telephone-face",
      name: "Mockup Téléphone — Face",
      width: 1500,
      height: 1800,
      background: "#E8E0D4",
      objects: [
        bgImg("/studio/bg/mockup-telephone-face.webp", 1500, 1800, "Fond travertin (remplaçable)"),
        rect(110, 110, 1280, 120, "transparent", "Cadre haut", { opacity: 0.01 }),
        text("NOUVELLE APPLICATION", { x: 110, baseline: 164, width: 1280, fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#6D5D4E", align: "center", letterSpacing: 4, name: "Kicker" }),
        text("Votre studio dans la poche", { x: 110, baseline: 256, width: 1280, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 78, fill: "#1F1A16", align: "center", letterSpacing: -1.5, name: "Titre présentation" }),
        // Editable smartphone mockup built from real shapes & text layers
        rect(456, 356, 588, 1228, "#1A1817", "Boîtier téléphone", { rx: 84 }),
        rect(476, 376, 548, 1188, "#FAF7F2", "Écran téléphone", { rx: 68 }),
        rect(672, 404, 156, 36, "#1A1817", "Encoche caméra", { rx: 18 }),
        text("09:41", { x: 520, baseline: 432, width: 120, fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#1A1817", name: "Heure écran" }),
        text("Tableau de bord", { x: 524, baseline: 540, width: 452, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 44, fill: "#1F1A16", name: "Titre app" }),
        text("Bonjour, voici vos résultats", { x: 524, baseline: 586, width: 452, fontFamily: "DM Sans", fontWeight: 500, fontSize: 24, fill: "#70665B", name: "Sous-titre app" }),
        rect(524, 636, 452, 236, "#1F1A16", "Carte solde", { rx: 32 }),
        text("REVENUS DU MOIS", { x: 564, baseline: 702, width: 372, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#D4A373", letterSpacing: 2, name: "Libellé carte" }),
        text("485 000 F", { x: 564, baseline: 786, width: 372, fontFamily: "Space Grotesk", fontWeight: 700, fontSize: 64, fill: "#FFFFFF", name: "Montant" }),
        text("+24 % par rapport au mois dernier", { x: 564, baseline: 836, width: 372, fontFamily: "DM Sans", fontWeight: 500, fontSize: 20, fill: "#B8AEA3", name: "Variation" }),
        rect(524, 912, 214, 184, "#EFE7DC", "Tuile stats 1", { rx: 28 }),
        text("128", { x: 556, baseline: 1002, width: 150, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 58, fill: "#1F1A16", name: "Chiffre 1" }),
        text("Commandes", { x: 556, baseline: 1052, width: 150, fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#6D5D4E", name: "Libellé 1" }),
        rect(762, 912, 214, 184, "#E4007C", "Tuile stats 2", { rx: 28 }),
        text("4,9/5", { x: 794, baseline: 1002, width: 150, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 52, fill: "#FFFFFF", name: "Chiffre 2" }),
        text("Satisfaction", { x: 794, baseline: 1052, width: 150, fontFamily: "DM Sans", fontWeight: 600, fontSize: 22, fill: "#FFE4F2", name: "Libellé 2" }),
        rect(524, 1136, 452, 112, "#FFFFFF", "Ligne activité 1", { rx: 22, stroke: "#EAE2D7", strokeWidth: 2 }),
        text("Nouveau client validé", { x: 560, baseline: 1188, width: 320, fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#1F1A16", name: "Activité 1" }),
        text("Il y a 5 min", { x: 560, baseline: 1222, width: 320, fontFamily: "DM Sans", fontWeight: 400, fontSize: 19, fill: "#70665B", name: "Date 1" }),
        rect(524, 1272, 452, 112, "#FFFFFF", "Ligne activité 2", { rx: 22, stroke: "#EAE2D7", strokeWidth: 2 }),
        text("Facture #204 réglée", { x: 560, baseline: 1324, width: 320, fontFamily: "DM Sans", fontWeight: 700, fontSize: 24, fill: "#1F1A16", name: "Activité 2" }),
        text("Il y a 22 min", { x: 560, baseline: 1358, width: 320, fontFamily: "DM Sans", fontWeight: 400, fontSize: 19, fill: "#70665B", name: "Date 2" }),
        rect(524, 1424, 452, 86, "#1F1A16", "Bouton écran", { rx: 43 }),
        text("OUVRIR LE RAPPORT", { x: 524, baseline: 1476, width: 452, fontFamily: "DM Sans", fontWeight: 700, fontSize: 21, fill: "#FFFFFF", align: "center", letterSpacing: 1.6, name: "Texte bouton app" }),
        text("Écran 100 % modifiable dans GratLab Studio", { x: 110, baseline: 1688, width: 1280, fontFamily: "DM Sans", fontWeight: 600, fontSize: 26, fill: "#5C4E41", align: "center", name: "Note bas" })
      ]
    },
    {
      slug: "story-cafe-specialite",
      name: "Story Café de spécialité",
      width: 1080,
      height: 1920,
      background: "#1B130E",
      objects: [
        bgImg("/studio/bg/story-cafe-specialite.webp", 1080, 1920, "Photo café (remplaçable)"),
        rect(0, 0, 1080, 760, grad(180, [[0, "rgba(18,12,8,0.88)"], [0.65, "rgba(18,12,8,0.42)"], [1, "rgba(18,12,8,0)"]]), "Voile haut"),
        rect(0, 1280, 1080, 640, grad(180, [[0, "rgba(18,12,8,0)"], [0.5, "rgba(18,12,8,0.68)"], [1, "rgba(18,12,8,0.92)"]]), "Voile bas"),
        rect(84, 128, 286, 52, "#D49B63", "Badge horaire", { rx: 26 }),
        text("TORRÉFACTION DU JOUR", { x: 84, baseline: 161, width: 286, fontFamily: "DM Sans", fontWeight: 800, fontSize: 16, fill: "#1B130E", align: "center", letterSpacing: 1.6, name: "Badge texte" }),
        text("L’HEURE DU", { x: 84, baseline: 320, width: 912, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 132, fill: "#F7EFE4", letterSpacing: 3, name: "Titre ligne 1" }),
        text("BON CAFÉ", { x: 84, baseline: 472, width: 912, fontFamily: "Bebas Neue", fontWeight: 400, fontSize: 164, fill: "#D49B63", letterSpacing: 3, name: "Titre principal" }),
        text("Origine Éthiopie · Notes de cacao & agrumes", { x: 88, baseline: 544, width: 880, fontFamily: "DM Sans", fontWeight: 500, fontSize: 30, fill: "#EDE2D5", name: "Sous-titre" }),
        rect(84, 1492, 912, 2, "rgba(212,155,99,0.42)", "Filet bas"),
        text("Cappuccino · Latte · Filtre V60", { x: 84, baseline: 1564, width: 912, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 48, fill: "#F7EFE4", align: "center", name: "Boissons" }),
        text("OUVERT DÈS 07H30  ·  RUE DU CENTRE", { x: 84, baseline: 1632, width: 912, fontFamily: "DM Sans", fontWeight: 700, fontSize: 22, fill: "#D49B63", align: "center", letterSpacing: 2.2, name: "Horaires" }),
        rect(290, 1690, 500, 92, "#F7EFE4", "Bouton action", { rx: 46 }),
        text("PASSER COMMANDE", { x: 290, baseline: 1746, width: 500, fontFamily: "DM Sans", fontWeight: 800, fontSize: 24, fill: "#1B130E", align: "center", letterSpacing: 1.8, name: "Texte bouton" })
      ]
    },
    {
      slug: "menu-boulangerie-artisanale",
      name: "Menu Boulangerie — Ardoise",
      width: 1240,
      height: 1754,
      background: "#1B1D1F",
      objects: [
        bgImg("/studio/bg/menu-boulangerie-artisanale.webp", 1240, 1754, "Photo viennoiseries (remplaçable)"),
        rect(0, 0, 1240, 960, grad(180, [[0, "rgba(18,20,22,0.88)"], [0.75, "rgba(18,20,22,0.62)"], [1, "rgba(18,20,22,0)"]]), "Voile ardoise"),
        rect(78, 78, 1084, 1598, "transparent", "Cadre fin", { stroke: "rgba(232,193,128,0.28)", strokeWidth: 2 }),
        text("FOURNIL ARTISANAL  ·  DEPUIS 2018", { x: 120, baseline: 162, width: 1000, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#E5B974", align: "center", letterSpacing: 3.4, name: "En-tête" }),
        text("CARTE DU MATIN", { x: 120, baseline: 282, width: 1000, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 106, fill: "#FAF4EA", align: "center", name: "Titre principal" }),
        rect(520, 326, 200, 3, "#E5B974", "Filet doré"),
        text("Croissant pur beurre", { x: 156, baseline: 432, width: 640, fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FAF4EA", name: "Produit 1" }),
        text("1 200 F", { x: 860, baseline: 432, width: 224, fontFamily: "DM Sans", fontWeight: 700, fontSize: 32, fill: "#E5B974", align: "right", name: "Prix 1" }),
        text("Feuilletage lent, farine de blé biologique", { x: 156, baseline: 474, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "rgba(250,244,234,0.68)", name: "Détail 1" }),
        rect(156, 512, 928, 1.5, "rgba(255,255,255,0.14)", "Séparateur 1"),
        text("Pain au levain naturel", { x: 156, baseline: 586, width: 640, fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FAF4EA", name: "Produit 2" }),
        text("2 500 F", { x: 860, baseline: 586, width: 224, fontFamily: "DM Sans", fontWeight: 700, fontSize: 32, fill: "#E5B974", align: "right", name: "Prix 2" }),
        text("Cuisson sur pierre, croûte dorée et mie alvéolée", { x: 156, baseline: 628, width: 700, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "rgba(250,244,234,0.68)", name: "Détail 2" }),
        rect(156, 666, 928, 1.5, "rgba(255,255,255,0.14)", "Séparateur 2"),
        text("Formule petit-déjeuner", { x: 156, baseline: 740, width: 640, fontFamily: "DM Sans", fontWeight: 700, fontSize: 34, fill: "#FAF4EA", name: "Produit 3" }),
        text("3 800 F", { x: 860, baseline: 740, width: 224, fontFamily: "DM Sans", fontWeight: 700, fontSize: 32, fill: "#E5B974", align: "right", name: "Prix 3" }),
        text("Viennoiserie, pain grillé, confiture & café", { x: 156, baseline: 782, width: 680, fontFamily: "DM Sans", fontWeight: 400, fontSize: 22, fill: "rgba(250,244,234,0.68)", name: "Détail 3" }),
        rect(156, 822, 928, 1.5, "rgba(255,255,255,0.14)", "Séparateur 3")
      ]
    },
    {
      slug: "motif-wax-terracotta",
      name: "Motif géométrique — Wax & Or",
      width: 1400,
      height: 1400,
      background: "#1B2234",
      objects: [
        bgImg("/studio/bg/motif-wax-terracotta.webp", 1400, 1400, "Motif textile (remplaçable)"),
        rect(330, 560, 740, 280, "rgba(18,22,36,0.92)", "Cartouche central", { rx: 18, stroke: "rgba(232,184,104,0.65)", strokeWidth: 2 }),
        text("ARCHIVE TEXTILE  ·  MOTIF SANS RACCORD", { x: 370, baseline: 638, width: 660, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#E8B868", align: "center", letterSpacing: 2.6, name: "Étiquette" }),
        text("Wax & Terracotta", { x: 370, baseline: 730, width: 660, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 72, fill: "#FAF3E8", align: "center", name: "Titre" }),
        text("Indigo, ocre doré et terre cuite", { x: 370, baseline: 786, width: 660, fontFamily: "DM Sans", fontWeight: 500, fontSize: 24, fill: "rgba(250,243,232,0.78)", align: "center", name: "Sous-titre" })
      ]
    },
    {
      slug: "texture-lin-botanique",
      name: "Texture papier — Lin botanique",
      width: 1400,
      height: 1400,
      background: "#F1ECE2",
      objects: [
        bgImg("/studio/bg/texture-lin-botanique.webp", 1400, 1400, "Texture papier coton (remplaçable)"),
        rect(120, 1000, 1160, 270, "rgba(250,247,241,0.88)", "Bandeau texte", { rx: 18, stroke: "rgba(44,54,44,0.12)", strokeWidth: 1.5 }),
        text("PAPIER COTON  ·  TEXTURE ORGANIQUE", { x: 170, baseline: 1082, width: 1060, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#51614E", letterSpacing: 3, name: "Kicker" }),
        text("Ombres d’olivier sur lin", { x: 170, baseline: 1170, width: 1060, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 70, fill: "#1F261E", name: "Titre" }),
        text("Idéal pour faire-part, papeterie, cosmétique et couvertures éditoriales.", { x: 170, baseline: 1226, width: 1060, fontFamily: "DM Sans", fontWeight: 400, fontSize: 26, fill: "#4F574E", name: "Description" })
      ]
    },
    {
      slug: "fond-soie-aurore",
      name: "Arrière-plan — Soie aurore",
      width: 1920,
      height: 1080,
      background: "#0B0D14",
      objects: [
        bgImg("/studio/bg/fond-soie-aurore.webp", 1920, 1080, "Fond soie sombre (remplaçable)"),
        rect(124, 240, 280, 48, "rgba(228,0,124,0.18)", "Badge format", { rx: 24, stroke: "rgba(255,61,154,0.55)", strokeWidth: 1.5 }),
        text("FOND HD  ·  1920 × 1080", { x: 124, baseline: 271, width: 280, fontFamily: "DM Sans", fontWeight: 700, fontSize: 17, fill: "#FF94C8", align: "center", letterSpacing: 1.8, name: "Badge texte" }),
        text("Élégance\nsoie sombre.", { x: 124, baseline: 430, width: 920, fontFamily: "Bricolage Grotesque", fontWeight: 800, fontSize: 116, fill: "#FFFFFF", lineHeight: 1.06, letterSpacing: -2.5, name: "Titre principal" }),
        text("Un arrière-plan minimaliste avec reflet magenta\npour vos présentations, bannières et écrans d’accueil.", { x: 128, baseline: 676, width: 840, fontFamily: "DM Sans", fontWeight: 400, fontSize: 34, fill: "rgba(241,241,238,0.78)", lineHeight: 1.42, name: "Description" }),
        rect(128, 790, 340, 76, "#E4007C", "Bouton action", { rx: 38 }),
        text("OUVRIR DANS STUDIO", { x: 128, baseline: 836, width: 340, fontFamily: "DM Sans", fontWeight: 700, fontSize: 20, fill: "#FFFFFF", align: "center", letterSpacing: 1.4, name: "Texte bouton" })
      ]
    },
    {
      slug: "illustration-atelier-creatif",
      name: "Illustration — Atelier créatif",
      width: 1600,
      height: 1200,
      background: "#F7F3EC",
      objects: [
        bgImg("/studio/bg/illustration-atelier-creatif.webp", 1600, 1200, "Illustration gouache (remplaçable)"),
        rect(64, 64, 700, 210, "rgba(250,247,241,0.92)", "Cartouche éditorial", { rx: 16, stroke: "rgba(15,74,69,0.16)", strokeWidth: 1.5 }),
        text("ILLUSTRATION ÉDITORIALE", { x: 104, baseline: 124, width: 620, fontFamily: "DM Sans", fontWeight: 700, fontSize: 18, fill: "#0F4A45", letterSpacing: 2.6, name: "Kicker" }),
        text("L’atelier de création", { x: 104, baseline: 196, width: 620, fontFamily: "DM Serif Display", fontWeight: 400, fontSize: 60, fill: "#1C1A17", name: "Titre" }),
        text("Gouache numérique, tons terre cuite & vert forêt.", { x: 104, baseline: 242, width: 620, fontFamily: "DM Sans", fontWeight: 500, fontSize: 23, fill: "#5A534A", name: "Sous-titre" })
      ]
    }
  ];
}

// Render exact WYSIWYG SVG overlay from a template JSON (matching Fabric.js coordinates!)
function renderSvgForTemplate(doc) {
  const defs = [];
  const parts = [];
  let gid = 0;

  for (const o of doc.objects) {
    if (o.type === "image") continue; // composited underneath via sharp!
    const op = o.opacity ?? 1;
    const opAttr = op < 1 ? ` opacity="${op}"` : "";

    let fillAttr = "none";
    if (o.fill && typeof o.fill === "object" && o.fill.type === "linear") {
      const id = `g${++gid}`;
      const a = ((o.fill.angle || 0) * Math.PI) / 180;
      const dx = Math.sin(a), dy = -Math.cos(a);
      const x1 = r2(50 - dx * 50), y1 = r2(50 - dy * 50);
      const x2 = r2(50 + dx * 50), y2 = r2(50 + dy * 50);
      const stops = o.fill.stops.map(([off, col]) => {
        const m = /^rgba?\(([^)]+)\)$/i.exec(col);
        if (m) {
          const v = m[1].split(",").map((s) => s.trim());
          const alpha = v[3] !== undefined ? ` stop-opacity="${v[3]}"` : "";
          return `<stop offset="${off * 100}%" stop-color="rgb(${v[0]},${v[1]},${v[2]})"${alpha}/>`;
        }
        return `<stop offset="${off * 100}%" stop-color="${col}"/>`;
      }).join("");
      defs.push(`<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`);
      fillAttr = `url(#${id})`;
    } else if (typeof o.fill === "string" && o.fill !== "transparent") {
      const m = /^rgba?\(([^)]+)\)$/i.exec(o.fill);
      if (m) {
        const v = m[1].split(",").map((s) => s.trim());
        fillAttr = `rgb(${v[0]},${v[1]},${v[2]})" fill-opacity="${v[3] ?? 1}`;
      } else {
        fillAttr = o.fill;
      }
    }

    let strokeAttr = "";
    if (o.stroke && o.strokeWidth) {
      const m = /^rgba?\(([^)]+)\)$/i.exec(o.stroke);
      if (m) {
        const v = m[1].split(",").map((s) => s.trim());
        strokeAttr = ` stroke="rgb(${v[0]},${v[1]},${v[2]})" stroke-opacity="${v[3] ?? 1}" stroke-width="${o.strokeWidth}"`;
      } else {
        strokeAttr = ` stroke="${o.stroke}" stroke-width="${o.strokeWidth}"`;
      }
    }

    if (o.type === "rect") {
      const rx = o.rx ? ` rx="${o.rx}" ry="${o.rx}"` : "";
      parts.push(`<rect x="${o.x}" y="${o.y}" width="${o.width}" height="${o.height}"${rx} fill="${fillAttr}"${strokeAttr}${opAttr}/>`);
    } else if (o.type === "ellipse") {
      const cx = o.x + o.width / 2, cy = o.y + o.height / 2;
      parts.push(`<ellipse cx="${cx}" cy="${cy}" rx="${o.width / 2}" ry="${o.height / 2}" fill="${fillAttr}"${strokeAttr}${opAttr}/>`);
    } else if (o.type === "text") {
      const f = loadFont(o.fontFamily, o.fontWeight);
      const lines = String(o.text).split("\n");
      const ls = o.letterSpacing || 0;
      const lhPx = o.fontSize * (o.lineHeight || 1.15);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const y = o.baseline + i * lhPx;
        const glyphs = f.stringToGlyphs(line);
        const scale = o.fontSize / f.unitsPerEm;
        let advance = 0;
        for (let g = 0; g < glyphs.length; g++) {
          advance += glyphs[g].advanceWidth * scale;
          if (g < glyphs.length - 1) advance += ls;
        }
        let startX = o.x;
        if (o.align === "center") startX = o.x + (o.width - advance) / 2;
        else if (o.align === "right") startX = o.x + o.width - advance;

        let cx = startX;
        const dParts = [];
        for (let g = 0; g < glyphs.length; g++) {
          const gl = glyphs[g];
          const p = gl.getPath(cx, y, o.fontSize);
          dParts.push(p.toPathData(2));
          cx += gl.advanceWidth * scale + ls;
        }
        parts.push(`<path d="${dParts.join(" ")}" fill="${fillAttr}"${opAttr}/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}"><defs>${defs.join("")}</defs>${parts.join("")}</svg>`;
}

async function renderTemplate(doc) {
  const { width, height } = doc;
  const imgObj = doc.objects.find((o) => o.type === "image");
  let base;
  if (imgObj) {
    const bgPath = path.join(ROOT, "public", imgObj.src.replace(/^\/+/, ""));
    const buf = await sharp(bgPath)
      .resize({ width, height, fit: "cover", position: "centre" })
      .toBuffer();
    base = sharp(buf);
  } else {
    base = sharp({ create: { width, height, channels: 4, background: doc.background || "#ffffff" } });
  }
  const svgOverlay = Buffer.from(renderSvgForTemplate(doc));
  const fullBuf = await base.composite([{ input: svgOverlay, top: 0, left: 0 }]).webp({ quality: 88 }).toBuffer();
  await sharp(fullBuf).toFile(path.join(OUT_DIR, `${doc.slug}.webp`));
  await sharp(fullBuf).resize({ width: 720, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(OUT_DIR, `${doc.slug}-t.webp`));
}

async function main() {
  await prepareBackgrounds();
  fs.mkdirSync(TPL_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const templates = buildTemplates();
  for (const t of templates) {
    const doc = {
      format: "gratlab",
      version: 1,
      name: t.name,
      width: t.width,
      height: t.height,
      pages: [{ id: "p1", name: "Page 1", background: t.background, objects: t.objects }]
    };
    fs.writeFileSync(path.join(TPL_DIR, `${t.slug}.json`), JSON.stringify(doc, null, 2));
    await renderTemplate({ ...t });
    console.log("rendered WYSIWYG template:", t.slug, `(${t.objects.length} layers)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
