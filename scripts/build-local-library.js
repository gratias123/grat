"use strict";
const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.join(__dirname, "..");
const IMG_DIR = path.join(ROOT, "public", "studio", "img");
const BG_DIR = path.join(ROOT, "public", "studio", "bg");
const OUT_DIR = path.join(ROOT, "public", "library");
const INDEX_PATH = path.join(ROOT, "lib", "library-index.json");

const META = {
  // Studio photos (pro-*.webp)
  "pro-bday-gold.webp": { title: "Portrait célébration robe champagne or", type: "photo", tags: ["afrique", "portrait", "femme", "anniversaire", "luxe", "or", "gala", "fete", "celebration", "soiree"] },
  "pro-bday-host-color.webp": { title: "Portrait hôte fête couleur", type: "photo", tags: ["afrique", "portrait", "femme", "anniversaire", "fete", "celebration", "rouge", "souvenir"] },
  "pro-bday-host-bw.webp": { title: "Portrait hôte fête noir & blanc", type: "photo", tags: ["afrique", "portrait", "femme", "anniversaire", "noir et blanc", "souvenir", "monochrome"] },
  "pro-bday-noir-red.webp": { title: "Portrait soirée anniversaire noir & rouge", type: "photo", tags: ["afrique", "portrait", "homme", "anniversaire", "soiree", "luxe", "fete", "vip", "gala"] },
  "pro-bday-woman-dark.webp": { title: "Portrait femme soirée noire & roses", type: "photo", tags: ["afrique", "portrait", "femme", "anniversaire", "fleurs", "roses", "luxe", "soiree", "mode"] },
  "pro-bday-woman-white.webp": { title: "Portrait femme tailleur blanc studio", type: "photo", tags: ["afrique", "portrait", "femme", "anniversaire", "mode", "blanc", "studio", "business", "elegance"] },
  "pro-mens-gala.webp": { title: "Portrait homme smoking gala", type: "photo", tags: ["afrique", "portrait", "homme", "gala", "mode", "luxe", "soiree", "mariage", "business"] },
  "pro-party-man-amber.webp": { title: "Portrait soirée club lumière ambre", type: "photo", tags: ["afrique", "portrait", "homme", "soiree", "concert", "fete", "anniversaire", "live", "musique"] },
  "pro-wedding-couple.webp": { title: "Couple mariés élégants", type: "photo", tags: ["afrique", "mariage", "couple", "portrait", "ceremonie", "amour", "celebration", "fete", "mode"] },
  "pro-wedding-cake.webp": { title: "Pièce montée mariage florale", type: "photo", tags: ["mariage", "gateau", "patisserie", "fleurs", "celebration", "traiteur", "cuisine", "dessert", "luxe"] },
  "pro-wedding-floral.webp": { title: "Décor floral blanc mariage", type: "photo", tags: ["mariage", "fleurs", "fond", "texture", "blanc", "celebration", "luxe", "evenement"] },
  "pro-elder-portrait.webp": { title: "Portrait patriarche en fauteuil", type: "photo", tags: ["afrique", "portrait", "homme", "hommage", "deuil", "patriarche", "souvenir", "tradition", "famille"] },
  "pro-elder-bw.webp": { title: "Portrait souvenir homme noir & blanc", type: "photo", tags: ["afrique", "portrait", "homme", "hommage", "deuil", "noir et blanc", "souvenir", "monochrome"] },
  "pro-memorial-candle.webp": { title: "Bougie commémorative & lys blanc", type: "photo", tags: ["hommage", "deuil", "bougie", "fleurs", "eglise", "priere", "or", "lumiere", "fond"] },
  "pro-pastor-speaker.webp": { title: "Portrait orateur conférence & église", type: "photo", tags: ["afrique", "portrait", "homme", "eglise", "conference", "formation", "business", "orateur", "pasteur"] },
  "pro-gospel-gold.webp": { title: "Louange gospel lumière dorée", type: "photo", tags: ["afrique", "eglise", "louange", "concert", "gospel", "or", "musique", "priere", "scene", "fond"] },
  "pro-youth-worship.webp": { title: "Concert louange jeunesse", type: "photo", tags: ["afrique", "eglise", "louange", "concert", "jeunesse", "musique", "scene", "fete", "evenement"] },
  "pro-golden-key.webp": { title: "Clé dorée lumière violette", type: "illustration", tags: ["eglise", "cle", "or", "violet", "fond", "luxe", "priere", "grace", "symbole"] },
  "pro-tech-trainer.webp": { title: "Portrait formateur digital & tech", type: "photo", tags: ["afrique", "portrait", "homme", "formation", "business", "tech", "entrepreneur", "travail", "atelier"] },
  "pro-laptop-student.webp": { title: "Étudiant ordinateur portable formation", type: "photo", tags: ["afrique", "formation", "etudiant", "tech", "ordinateur", "ecole", "travail", "business", "education"] },
  "pro-edu-prizes.webp": { title: "Trophées & récompenses éducation", type: "photo", tags: ["formation", "ecole", "education", "recompense", "trophee", "concours", "business", "evenement"] },
  "pro-pool-party.webp": { title: "Piscine & fête d’été pool party", type: "photo", tags: ["fete", "piscine", "ete", "soiree", "loisir", "evenement", "vacances", "bleu", "pool party"] },
  "pro-jollof-feast.webp": { title: "Plat riz gras poulet braisé & alloco", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "nourriture", "repas", "riz", "alloco", "poulet"] },
  "pro-dish-jollof.webp": { title: "Assiette riz jollof poulet braisé", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "nourriture", "repas", "riz", "plat"] },
  "pro-dish-alloco.webp": { title: "Alloco bananes plantains grillées", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "nourriture", "alloco", "plat", "snack"] },
  "pro-dish-skewers.webp": { title: "Brochettes grillées épicées", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "nourriture", "brochettes", "grillades", "plat"] },
  "pro-chef-tilapia.webp": { title: "Chef traiteur & poisson tilapia braisé", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "chef", "poisson", "tilapia", "nourriture", "portrait"] },
  "pro-grid-tilapia.webp": { title: "Poisson braisé tilapia & alloco", type: "photo", tags: ["afrique", "cuisine", "restaurant", "traiteur", "poisson", "tilapia", "nourriture", "plat"] },
  "pro-bakery-box.webp": { title: "Coffret viennoiseries & pâtisseries", type: "photo", tags: ["cuisine", "patisserie", "boulangerie", "croissant", "dessert", "nourriture", "traiteur", "commerce"] },
  "pro-grid-pastry.webp": { title: "Croissants dorés boulangerie", type: "photo", tags: ["cuisine", "patisserie", "boulangerie", "croissant", "dessert", "petit dejeuner"] },
  "pro-shito-board.webp": { title: "Épices africaines piment & oignons", type: "photo", tags: ["afrique", "cuisine", "epices", "piment", "restaurant", "nourriture", "ingredients", "commerce"] },
  "pro-fresh-juice.webp": { title: "Jus naturels bissap & gingembre", type: "photo", tags: ["afrique", "boisson", "jus", "bissap", "cuisine", "restaurant", "frais", "nourriture", "commerce"] },
  "pro-juice-square.webp": { title: "Bouteilles jus frais artisanaux", type: "photo", tags: ["afrique", "boisson", "jus", "bissap", "commerce", "produit", "frais", "cuisine"] },
  "pro-yogurt-splash.webp": { title: "Bouteille yaourt splash lait frais", type: "photo", tags: ["boisson", "yaourt", "lait", "produit", "commerce", "nourriture", "frais", "fraise"] },
  "pro-strawberry-splash.webp": { title: "Fraises fraîches & splash yaourt", type: "photo", tags: ["boisson", "fruit", "fraise", "yaourt", "dessert", "frais", "produit", "nourriture"] },
  "pro-glow-skincare.webp": { title: "Portrait beauté naturelle & soin peau", type: "photo", tags: ["afrique", "beaute", "cosmetique", "portrait", "femme", "soin", "karite", "mode", "commerce"] },
  "pro-skincare-bottle.webp": { title: "Flacon sérum soin naturel karité", type: "photo", tags: ["beaute", "cosmetique", "soin", "flacon", "produit", "karite", "commerce", "luxe"] },
  "pro-wax-strip.webp": { title: "Bande texture wax bordeaux", type: "illustration", tags: ["afrique", "wax", "mode", "tissu", "texture", "fond", "bordeaux", "motif"] },
  "pro-salon-braids.webp": { title: "Coiffure tresses africaines salon", type: "photo", tags: ["afrique", "beaute", "coiffure", "tresses", "femme", "portrait", "mode", "salon", "commerce"] },

  // Backgrounds & textures (public/studio/bg/*.webp)
  "affiche-festival-culturel-soleil.webp": { title: "Fond festival culturel soleil", type: "illustration", tags: ["afrique", "fond", "texture", "festival", "culture", "concert", "soleil", "jaune", "orange"] },
  "affiche-festival-jazz-nuit.webp": { title: "Fond concert jazz nuit néon", type: "illustration", tags: ["fond", "concert", "musique", "nuit", "jazz", "soiree", "texture", "scene"] },
  "affiche-restaurant-maquis.webp": { title: "Fond ambiance restaurant & maquis", type: "photo", tags: ["afrique", "restaurant", "cuisine", "fond", "maquis", "repas", "nourriture", "commerce"] },
  "banniere-lancement-tech-braise.webp": { title: "Fond lancement tech sombre & braise", type: "illustration", tags: ["fond", "tech", "business", "texture", "banniere", "sombre", "lancement", "orange"] },
  "cartes-de-visite-papier.webp": { title: "Texture papier épais & cartes", type: "photo", tags: ["fond", "texture", "papier", "mockup", "business", "print", "minimal"] },
  "certificat-nuit-et-or.webp": { title: "Fond certificat nuit & or", type: "illustration", tags: ["fond", "luxe", "or", "certificat", "diplome", "formation", "nuit", "texture"] },
  "flyer-entreprise-sable.webp": { title: "Fond flyer entreprise sable", type: "illustration", tags: ["fond", "texture", "business", "entreprise", "sable", "minimal", "beige"] },
  "fond-soie-aurore.webp": { title: "Texture soie aurore fluide", type: "illustration", tags: ["fond", "texture", "soie", "abstrait", "luxe", "mode", "beaute", "degrade"] },
  "illustration-atelier-creatif.webp": { title: "Illustration atelier créatif", type: "illustration", tags: ["illustration", "atelier", "creatif", "formation", "design", "fond", "bureau"] },
  "menu-boulangerie-artisanale.webp": { title: "Fond boulangerie artisanale pain", type: "photo", tags: ["cuisine", "boulangerie", "patisserie", "fond", "pain", "restaurant", "commerce"] },
  "miniature-youtube-cobalt.webp": { title: "Fond miniature bleu cobalt", type: "illustration", tags: ["fond", "texture", "bleu", "cobalt", "tech", "youtube", "banniere", "abstrait"] },
  "mockup-telephone-face.webp": { title: "Mockup smartphone de face", type: "photo", tags: ["mockup", "telephone", "tech", "commerce", "application", "produit", "digital"] },
  "motif-wax-terracotta.webp": { title: "Motif pagne wax terracotta", type: "illustration", tags: ["afrique", "wax", "mode", "tissu", "motif", "texture", "fond", "terracotta", "culture"] },
  "post-cosmetique-sauge.webp": { title: "Fond cosmétique vert sauge", type: "photo", tags: ["beaute", "cosmetique", "fond", "sauge", "vert", "nature", "soin", "produit"] },
  "post-flash-info-rouge.webp": { title: "Fond flash info rouge dynamique", type: "illustration", tags: ["fond", "rouge", "info", "commerce", "promo", "banniere", "texture", "actualite"] },
  "post-mode-africaine-wax.webp": { title: "Motif mode africaine wax vibrant", type: "illustration", tags: ["afrique", "wax", "mode", "tissu", "motif", "texture", "fond", "culture", "colore"] },
  "story-cafe-specialite.webp": { title: "Photo café de spécialité chaud", type: "photo", tags: ["cafe", "boisson", "restaurant", "cuisine", "matin", "fond", "story", "commerce"] },
  "texture-lin-botanique.webp": { title: "Texture lin naturel & botanique", type: "photo", tags: ["texture", "fond", "lin", "botanique", "nature", "beaute", "mariage", "beige", "papier"] }
};

function slugify(s) {
  return String(s).replace(/\.[^.]+$/, "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 70);
}

async function buildLocalLibrary() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const sources = [];
  if (fs.existsSync(IMG_DIR)) {
    for (const f of fs.readdirSync(IMG_DIR).sort()) {
      if (META[f]) sources.push({ file: f, dir: IMG_DIR });
    }
  }
  if (fs.existsSync(BG_DIR)) {
    for (const f of fs.readdirSync(BG_DIR).sort()) {
      if (META[f]) sources.push({ file: f, dir: BG_DIR });
    }
  }

  const items = [];
  for (const { file, dir } of sources) {
    const info = META[file];
    const id = slugify(file);
    const srcPath = path.join(dir, file);
    const fullPath = path.join(OUT_DIR, `${id}.webp`);
    const thumbPath = path.join(OUT_DIR, `${id}-t.webp`);
    try {
      const m = await sharp(srcPath).metadata();
      if (!fs.existsSync(fullPath)) {
        await sharp(srcPath)
          .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
          .webp({ quality: 84 })
          .toFile(fullPath);
      }
      if (!fs.existsSync(thumbPath)) {
        await sharp(srcPath)
          .resize({ width: 520, withoutEnlargement: true })
          .webp({ quality: 76 })
          .toFile(thumbPath);
      }
      const o = await sharp(fullPath).metadata();
      items.push({
        id: `lib-${id}`,
        title: info.title,
        type: info.type || "photo",
        creator: "GratLab",
        creatorUrl: null,
        source: "GratLab Stocké",
        license: "CC0",
        licenseVersion: "1.0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        attribution: "GratLab Assets (Libre d’usage commercial)",
        commercialOk: true,
        modificationRights: true,
        redistributionNotes: "Visuel stocké localement : usage personnel et commercial autorisé, affichage instantané.",
        landing: null,
        w: o.width || m.width || 1080,
        h: o.height || m.height || 1080,
        tags: info.tags || [],
        local: true
      });
    } catch (e) {
      console.error("skip library asset:", file, e.message);
    }
  }

  fs.writeFileSync(INDEX_PATH, JSON.stringify(items));
  return items;
}

if (require.main === module) {
  buildLocalLibrary().then((items) => {
    console.log(`local-library: ${items.length} visuel(s) prêt(s) dans public/library/`);
  });
}

module.exports = { buildLocalLibrary };
