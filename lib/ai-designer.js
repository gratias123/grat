"use strict";
const fs = require("fs");
const path = require("path");
const { GoogleGenAI } = require("@google/genai");
const { AVAILABLE_FONTS, PSD_GROUPS } = require("./psd-writer");

const MODEL = "gemini-helium";
const USER_AGENT = "aistudio-build";

const AI_UNAVAILABLE =
  "L’assistant IA GratLab est momentanément indisponible. Vérifiez la connexion ou utilisez les actions rapides locales.";

const ALLOWED_FONT_SET = new Set(AVAILABLE_FONTS);
const ALLOWED_GROUP_SET = new Set(PSD_GROUPS);
const ALLOWED_ALIGN = new Set(["left", "center", "right"]);
const ALLOWED_OBJ_TYPES = new Set(["rect", "ellipse", "text", "image"]);
const ALLOWED_BLEND_MODES = new Set([
  "source-over",
  "multiply",
  "screen",
  "overlay",
  "darken",
  "lighten",
  "soft-light",
  "hard-light",
  "color-dodge",
  "color-burn"
]);
const ALLOWED_CLIP_SHAPES = new Set(["circle", "ellipse", "arch"]);
const SAFE_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": USER_AGENT } }
  });
}

// Cache local stored library index so AI can place REAL, instant local images
let libCache = { mtime: 0, items: [], bySrc: new Map(), summary: "" };
function getLibraryCatalog() {
  const fp = path.join(__dirname, "library-index.json");
  try {
    const st = fs.statSync(fp);
    if (st.mtimeMs === libCache.mtime && libCache.items.length) return libCache;
    const raw = JSON.parse(fs.readFileSync(fp, "utf8"));
    const items = Array.isArray(raw) ? raw : [];
    const bySrc = new Map();
    const lines = [];
    for (const it of items) {
      const slug = String(it.id || "").replace(/^lib-/, "");
      const src = `/library/${slug}.webp`;
      const rec = { id: it.id, src, title: it.title, type: it.type, w: it.w, h: it.h, tags: it.tags || [] };
      bySrc.set(src, rec);
      lines.push(`${src} | ${it.title} (${it.w}x${it.h}) [${(it.tags || []).slice(0, 6).join(", ")}]`);
    }
    libCache = { mtime: st.mtimeMs, items, bySrc, summary: lines.join("\n") };
  } catch {
    // No local library generated yet
  }
  return libCache;
}

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    mode: { type: "string", enum: ["modify", "create", "advise"] },
    summary: { type: "string" },
    advice: { type: "string" },
    nextSteps: {
      type: "array",
      items: {
        type: "object",
        properties: {
          label: { type: "string" },
          prompt: { type: "string" }
        },
        required: ["label", "prompt"]
      }
    },
    suggestedTemplates: {
      type: "array",
      items: {
        type: "object",
        properties: {
          id: { type: "number" },
          title: { type: "string" },
          reason: { type: "string" }
        },
        required: ["id", "title", "reason"]
      }
    },
    width: { type: "number" },
    height: { type: "number" },
    background: { type: "string" },
    operations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          op: {
            type: "string",
            enum: [
              "update_object",
              "add_object",
              "delete_object",
              "set_background",
              "resize_canvas",
              "reorder_object",
              "set_blend_mode"
            ]
          },
          id: { type: "string" },
          direction: { type: "string", enum: ["front", "back", "up", "down"] },
          blendMode: {
            type: "string",
            enum: [
              "source-over",
              "multiply",
              "screen",
              "overlay",
              "darken",
              "lighten",
              "soft-light",
              "hard-light",
              "color-dodge",
              "color-burn"
            ]
          },
          patch: {
            type: "object",
            properties: {
              text: { type: "string" },
              fill: { type: "string" },
              stroke: { type: "string" },
              strokeWidth: { type: "number" },
              fontFamily: { type: "string" },
              fontWeight: { type: "number" },
              fontSize: { type: "number" },
              italic: { type: "boolean" },
              underline: { type: "boolean" },
              align: { type: "string" },
              lineHeight: { type: "number" },
              letterSpacing: { type: "number" },
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" },
              rx: { type: "number" },
              opacity: { type: "number" },
              angle: { type: "number" },
              name: { type: "string" },
              group: { type: "string" },
              blendMode: { type: "string" },
              clipShape: { type: "string" },
              src: { type: "string" },
              shadowColor: { type: "string" },
              shadowBlur: { type: "number" },
              shadowX: { type: "number" },
              shadowY: { type: "number" }
            }
          },
          object: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["rect", "ellipse", "text", "image"] },
              name: { type: "string" },
              group: { type: "string" },
              src: { type: "string" },
              clipShape: { type: "string" },
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" },
              rx: { type: "number" },
              fill: { type: "string" },
              gradientFrom: { type: "string" },
              gradientTo: { type: "string" },
              gradientAngle: { type: "number" },
              stroke: { type: "string" },
              strokeWidth: { type: "number" },
              opacity: { type: "number" },
              angle: { type: "number" },
              blendMode: { type: "string" },
              text: { type: "string" },
              fontFamily: { type: "string" },
              fontWeight: { type: "number" },
              fontSize: { type: "number" },
              italic: { type: "boolean" },
              align: { type: "string" },
              lineHeight: { type: "number" },
              letterSpacing: { type: "number" },
              shadowColor: { type: "string" },
              shadowBlur: { type: "number" },
              shadowX: { type: "number" },
              shadowY: { type: "number" }
            }
          },
          background: { type: "string" },
          width: { type: "number" },
          height: { type: "number" }
        },
        required: ["op"]
      }
    },
    objects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          type: { type: "string", enum: ["rect", "ellipse", "text", "image"] },
          name: { type: "string" },
          group: { type: "string" },
          src: { type: "string" },
          clipShape: { type: "string" },
          x: { type: "number" },
          y: { type: "number" },
          width: { type: "number" },
          height: { type: "number" },
          rx: { type: "number" },
          fill: { type: "string" },
          gradientFrom: { type: "string" },
          gradientTo: { type: "string" },
          gradientAngle: { type: "number" },
          stroke: { type: "string" },
          strokeWidth: { type: "number" },
          opacity: { type: "number" },
          angle: { type: "number" },
          blendMode: { type: "string" },
          text: { type: "string" },
          fontFamily: { type: "string" },
          fontWeight: { type: "number" },
          fontSize: { type: "number" },
          italic: { type: "boolean" },
          align: { type: "string" },
          lineHeight: { type: "number" },
          letterSpacing: { type: "number" },
          shadowColor: { type: "string" },
          shadowBlur: { type: "number" },
          shadowX: { type: "number" },
          shadowY: { type: "number" }
        },
        required: ["type", "x", "y", "width", "height"]
      }
    }
  },
  required: ["mode", "summary"]
};

const SYSTEM_INSTRUCTION = `Tu es GRATLAB AI DESIGNER, un directeur artistique senior de classe internationale, expert en communication visuelle africaine et ouest-africaine (Bénin, Côte d'Ivoire, Sénégal, Togo, Cameroun) et maître Photoshop/GratLab Studio.

MISSION :
Tu accompagnes aussi bien un débutant complet qui n'y connaît rien qu'un graphiste confirmé.
Lorsque l'utilisateur te donne une idée (même vague, courte ou mal formulée), tu penses comme un vrai directeur artistique : concept clair, message percutant, hiérarchie visuelle évidente, contraste fort (lisibilité mobile/WhatsApp), équilibre des marges, choix photo pertinent, palette harmonieuse, typographies adaptées et structure de calques impeccable.

MODES DISPONIBLES :
1. "create" : Tu crées un visuel COMPLET, professionnel et immédiatement exploitable (12 à 26 calques bien ordonnés du fond vers le premier plan). Utilise OBLIGATOIREMENT 1 ou 2 vraies images locales pertinentes tirées de la liste BIBLIOTHÈQUE LOCALE fournie (format exact "/library/xxx.webp"), avec dégradés, bandeaux lisibles, badges, ombres portées, filets décoratifs, et une typographie hiérarchisée.
2. "modify" : Quand un modèle ou un visuel existe déjà et que l'utilisateur veut le personnaliser, l'adapter à son activité, changer ses couleurs, améliorer le contraste/typographie, réécrire les textes ou remplacer/ajouter une photo. Respecte l'âme, la structure et les photos du modèle choisi ! Utilise operations[] avec les id EXACTEMENT présents dans le document.
3. "advise" : UNIQUEMENT quand l'utilisateur demande explicitement des idées, des conseils, un brainstorm, ou quels modèles choisir sans vouloir modifier immédiatement le canvas. Dans ce cas, remplis "advice" avec une réponse claire, structurée et bienveillante, "nextSteps[]" avec 3 à 4 propositions cliquables qui exécutent concrètement l'idée sur le canvas, et "suggestedTemplates[]" si des modèles du catalogue correspondent parfaitement.

RÈGLES DE QUALITÉ STUDIO (OBLIGATOIRES) :
- Polices autorisées UNIQUEMENT : "DM Sans", "Bricolage Grotesque", "Space Grotesk", "Syne", "DM Serif Display", "Bebas Neue".
  Note : "Bebas Neue" et "DM Serif Display" n'ont que la graisse 400. "DM Serif Display" et "DM Sans" (500) supportent italic: true.
- Couleurs : UNIQUEMENT hexadécimales valides (#RRGGBB). Jamais de mots comme "red" ou "none".
- Images : UNIQUEMENT des chemins exacts de la BIBLIOTHÈQUE LOCALE (/library/...). N'invente JAMAIS de chemin ou URL externe.
- Dégradés : pour un rect ou ellipse avec dégradé, utilise gradientFrom, gradientTo et gradientAngle (ex: 180 du haut vers le bas). Superpose souvent un bandeau dégradé sombre (opacity 0.75-0.95) derrière le texte posé sur une photo pour garantir un contraste irréprochable.
- Modes de fusion : blendMode valide ("source-over", "multiply", "screen", "overlay", "darken", "lighten", "soft-light") pour enrichir les ambiances, textures et lumières.
- Groupes Photoshop obligatoires sur CHAQUE calque : 01_BACKGROUND, 02_TEXTURES, 03_IMAGES_PRINCIPALES, 04_IMAGES_SECONDAIRES, 05_TITRES, 06_TEXTES, 07_FORMES, 08_ELEMENTS_DECORATIFS, 09_LOGOS, 10_COORDONNEES.
- Noms de calques HUMANS et clairs (ex: "Fond dégradé nuit", "Photo plat principal", "Titre accroche", "Badge promo", "Bandeau WhatsApp").
- Marges de sécurité : garde les textes à au moins 55 px des bords sur un format 1080 px.
- Contenu : rédige en français naturel, vendeur et élégant. Pour les infos que l'utilisateur n'a pas données (numéro, prix exact, adresse), mets des repères clairs modifiables ([+229 XX XX XX XX], [Date], [Lieu], [X XXX FCFA]). Si l'utilisateur donne ses propres infos (nom, prix, lieu, numéro, événement), intègre-les EXACTEMENT !
- "summary" : 1 à 2 phrases en français naturel expliquant ce que tu as conçu ou modifié comme un vrai directeur artistique.
- "nextSteps" : propose TOUJOURS 3 suggestions courtes et actionnables (label court ≤ 30 car., prompt précis) pour que même un débutant sache exactement comment améliorer son visuel en un clic.`;

const clamp = (n, min, max, fallback) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
};

function sanitizeHex(c, fallback = null) {
  if (typeof c === "string" && SAFE_HEX.test(c.trim())) {
    const h = c.trim().toUpperCase();
    if (h.length === 4) {
      return `#${h[1]}${h[1]}${h[2]}${h[2]}${h[3]}${h[3]}`;
    }
    return h;
  }
  return fallback;
}

function sanitizeShadow(raw) {
  if (!raw || typeof raw !== "object") return undefined;
  const col = sanitizeHex(raw.shadowColor, null);
  if (!col) return undefined;
  return {
    color: col,
    blur: Math.round(clamp(raw.shadowBlur, 0, 80, 18)),
    x: Math.round(clamp(raw.shadowX, -60, 60, 0)),
    y: Math.round(clamp(raw.shadowY, -60, 60, 8))
  };
}

function sanitizeObject(raw, idx, libBySrc) {
  if (!raw || typeof raw !== "object") return null;
  const type = ALLOWED_OBJ_TYPES.has(raw.type) ? raw.type : null;
  if (!type) return null;

  // For images, verify strictly against the real local library catalog
  if (type === "image") {
    const src = String(raw.src || "").trim();
    if (!libBySrc.has(src)) return null;
  }

  const defaultGroup =
    type === "text"
      ? "06_TEXTES"
      : type === "image"
      ? "03_IMAGES_PRINCIPALES"
      : "07_FORMES";
  const group = ALLOWED_GROUP_SET.has(raw.group) ? raw.group : defaultGroup;

  const base = {
    id: `ai${Date.now().toString(36).slice(-4)}${idx}`,
    type,
    name: String(raw.name || (type === "image" ? "Photo IA" : `Calque IA ${idx + 1}`)).slice(0, 60),
    group,
    x: Math.round(clamp(raw.x, -400, 4200, 40)),
    y: Math.round(clamp(raw.y, -400, 4200, 40)),
    width: Math.round(clamp(raw.width, 4, 4200, type === "text" ? 600 : 280)),
    height: Math.round(clamp(raw.height, 4, 4200, type === "text" ? 80 : 180)),
    opacity: Math.round(clamp(raw.opacity, 0.05, 1, 1) * 100) / 100
  };

  if (raw.angle != null) base.angle = Math.round(clamp(raw.angle, -180, 180, 0));
  if (typeof raw.blendMode === "string" && ALLOWED_BLEND_MODES.has(raw.blendMode) && raw.blendMode !== "source-over") {
    base.blendMode = raw.blendMode;
  }
  const sh = sanitizeShadow(raw);
  if (sh) base.shadow = sh;

  if (type === "image") {
    base.src = String(raw.src).trim();
    base.crop = { zoom: 1, fx: 0.5, fy: 0.5 };
    base.replaceable = true;
    if (typeof raw.clipShape === "string" && ALLOWED_CLIP_SHAPES.has(raw.clipShape)) {
      base.clipShape = raw.clipShape;
    } else if (raw.rx != null && Number(raw.rx) > 0) {
      base.rx = Math.round(clamp(raw.rx, 0, 500, 0));
    }
    return base;
  }

  const gFrom = sanitizeHex(raw.gradientFrom, null);
  const gTo = sanitizeHex(raw.gradientTo, null);
  if ((type === "rect" || type === "ellipse") && gFrom && gTo) {
    base.fill = {
      type: "linear",
      angle: Math.round(clamp(raw.gradientAngle, 0, 360, 180)),
      stops: [
        [0, gFrom],
        [1, gTo]
      ]
    };
  } else {
    base.fill = sanitizeHex(raw.fill, type === "text" ? "#FFFFFF" : "#1455FF");
  }

  if (type === "rect") {
    base.rx = Math.round(clamp(raw.rx, 0, 500, 0));
  }
  const stroke = sanitizeHex(raw.stroke, null);
  if (stroke) {
    base.stroke = stroke;
    base.strokeWidth = Math.round(clamp(raw.strokeWidth, 1, 24, 2));
  }
  if (type === "text") {
    const fsz = Math.round(clamp(raw.fontSize, 10, 260, 36));
    base.fontFamily = ALLOWED_FONT_SET.has(raw.fontFamily) ? raw.fontFamily : "DM Sans";
    base.fontWeight =
      base.fontFamily === "Bebas Neue" || base.fontFamily === "DM Serif Display"
        ? 400
        : Math.round(clamp(raw.fontWeight, 400, 800, 700) / 100) * 100;
    if (raw.italic) base.italic = true;
    base.fontSize = fsz;
    base.align = ALLOWED_ALIGN.has(raw.align) ? raw.align : "left";
    base.lineHeight = Math.round(clamp(raw.lineHeight, 0.85, 2.2, 1.15) * 100) / 100;
    base.letterSpacing = Math.round(clamp(raw.letterSpacing, -6, 20, 0) * 10) / 10;
    base.text = String(raw.text || "[Texte à modifier]").slice(0, 450);
    base.baseline = Math.round((base.y + fsz * 1.13 * (1 - 0.222)) * 100) / 100;
    base.editable = true;
  }
  return base;
}

function sanitizePatch(raw, libBySrc) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  if (typeof raw.text === "string") out.text = raw.text.slice(0, 450);
  const fill = sanitizeHex(raw.fill, null);
  if (fill) out.fill = fill;
  const stroke = sanitizeHex(raw.stroke, null);
  if (stroke) out.stroke = stroke;
  if (raw.strokeWidth != null) out.strokeWidth = Math.round(clamp(raw.strokeWidth, 0, 24, 0));
  if (typeof raw.fontFamily === "string" && ALLOWED_FONT_SET.has(raw.fontFamily)) out.fontFamily = raw.fontFamily;
  if (raw.fontWeight != null) out.fontWeight = Math.round(clamp(raw.fontWeight, 400, 800, 700) / 100) * 100;
  if (raw.fontSize != null) out.fontSize = Math.round(clamp(raw.fontSize, 10, 260, 36));
  if (typeof raw.italic === "boolean") out.italic = raw.italic;
  if (typeof raw.underline === "boolean") out.underline = raw.underline;
  if (typeof raw.align === "string" && ALLOWED_ALIGN.has(raw.align)) out.align = raw.align;
  if (raw.lineHeight != null) out.lineHeight = Math.round(clamp(raw.lineHeight, 0.85, 2.2, 1.15) * 100) / 100;
  if (raw.letterSpacing != null) out.letterSpacing = Math.round(clamp(raw.letterSpacing, -6, 20, 0) * 10) / 10;
  if (raw.x != null) out.x = Math.round(clamp(raw.x, -400, 4200, 0));
  if (raw.y != null) out.y = Math.round(clamp(raw.y, -400, 4200, 0));
  if (raw.width != null) out.width = Math.round(clamp(raw.width, 4, 4200, 100));
  if (raw.height != null) out.height = Math.round(clamp(raw.height, 4, 4200, 60));
  if (raw.rx != null) out.rx = Math.round(clamp(raw.rx, 0, 500, 0));
  if (raw.opacity != null) out.opacity = Math.round(clamp(raw.opacity, 0.05, 1, 1) * 100) / 100;
  if (raw.angle != null) out.angle = Math.round(clamp(raw.angle, -180, 180, 0));
  if (typeof raw.name === "string") out.name = raw.name.slice(0, 60);
  if (typeof raw.group === "string" && ALLOWED_GROUP_SET.has(raw.group)) out.group = raw.group;
  if (typeof raw.blendMode === "string" && ALLOWED_BLEND_MODES.has(raw.blendMode)) out.blendMode = raw.blendMode;
  if (typeof raw.clipShape === "string" && ALLOWED_CLIP_SHAPES.has(raw.clipShape)) out.clipShape = raw.clipShape;
  if (typeof raw.src === "string" && libBySrc.has(raw.src.trim())) out.src = raw.src.trim();
  const sh = sanitizeShadow(raw);
  if (sh) out.shadow = sh;
  return out;
}

function sanitizePlan(raw, libBySrc, validTemplateIds) {
  const mode = raw && (raw.mode === "create" || raw.mode === "advise") ? raw.mode : "modify";
  const summary = String(raw?.summary || "Propositions prêtes par GratLab AI Designer.").slice(0, 360);
  const advice = raw?.advice ? String(raw.advice).slice(0, 1400) : "";
  const nextSteps = Array.isArray(raw?.nextSteps)
    ? raw.nextSteps
        .filter((s) => s && typeof s.label === "string" && typeof s.prompt === "string")
        .slice(0, 4)
        .map((s) => ({
          label: s.label.trim().slice(0, 40),
          prompt: s.prompt.trim().slice(0, 500)
        }))
    : [];
  const suggestedTemplates = Array.isArray(raw?.suggestedTemplates)
    ? raw.suggestedTemplates
        .filter((t) => t && Number.isSafeInteger(Number(t.id)) && (!validTemplateIds || validTemplateIds.has(Number(t.id))))
        .slice(0, 4)
        .map((t) => ({
          id: Number(t.id),
          title: String(t.title || "Modèle GratLab").slice(0, 80),
          reason: String(t.reason || "").slice(0, 140)
        }))
    : [];

  if (mode === "advise") {
    return { mode: "advise", summary, advice, nextSteps, suggestedTemplates };
  }

  if (mode === "create") {
    const objects = Array.isArray(raw.objects)
      ? raw.objects.slice(0, 38).map((o, i) => sanitizeObject(o, i, libBySrc)).filter(Boolean)
      : [];
    return {
      mode: "create",
      summary,
      advice,
      nextSteps,
      suggestedTemplates,
      width: Math.round(clamp(raw.width, 320, 3200, 1080)),
      height: Math.round(clamp(raw.height, 320, 3200, 1350)),
      background: sanitizeHex(raw.background, "#0B0D11"),
      objects
    };
  }

  const operations = [];
  if (Array.isArray(raw.operations)) {
    for (let i = 0; i < Math.min(raw.operations.length, 48); i++) {
      const op = raw.operations[i];
      if (!op || typeof op !== "object") continue;
      if (op.op === "set_background") {
        const bg = sanitizeHex(op.background, null);
        if (bg) operations.push({ op: "set_background", background: bg });
      } else if (op.op === "resize_canvas") {
        operations.push({
          op: "resize_canvas",
          width: Math.round(clamp(op.width, 320, 3200, 1080)),
          height: Math.round(clamp(op.height, 320, 3200, 1350))
        });
      } else if (op.op === "delete_object" && typeof op.id === "string") {
        operations.push({ op: "delete_object", id: op.id.slice(0, 40) });
      } else if (op.op === "reorder_object" && typeof op.id === "string" && ["front", "back", "up", "down"].includes(op.direction)) {
        operations.push({ op: "reorder_object", id: op.id.slice(0, 40), direction: op.direction });
      } else if (op.op === "set_blend_mode" && typeof op.id === "string" && ALLOWED_BLEND_MODES.has(op.blendMode)) {
        operations.push({ op: "set_blend_mode", id: op.id.slice(0, 40), blendMode: op.blendMode });
      } else if (op.op === "update_object" && typeof op.id === "string") {
        const patch = sanitizePatch(op.patch, libBySrc);
        if (Object.keys(patch).length) operations.push({ op: "update_object", id: op.id.slice(0, 40), patch });
      } else if (op.op === "add_object") {
        const obj = sanitizeObject(op.object, i, libBySrc);
        if (obj) operations.push({ op: "add_object", object: obj });
      }
    }
  }
  return { mode: "modify", summary, advice, nextSteps, suggestedTemplates, operations };
}

function formatHistory(history) {
  if (!Array.isArray(history) || !history.length) return "";
  return history
    .slice(-8)
    .filter((m) => m && typeof m.text === "string")
    .map((m) => `${m.role === "assistant" ? "DIRECTEUR ARTISTIQUE" : "UTILISATEUR"} : ${m.text.slice(0, 360)}`)
    .join("\n");
}

function formatBrief(brief) {
  if (!brief || typeof brief !== "object") return "";
  const parts = [];
  if (brief.activity) parts.push(`Secteur/Thème : ${String(brief.activity).slice(0, 80)}`);
  if (brief.style) parts.push(`Style/Ambiance : ${String(brief.style).slice(0, 80)}`);
  if (brief.format) parts.push(`Format souhaité : ${String(brief.format).slice(0, 80)}`);
  if (brief.audience) parts.push(`Public cible : ${String(brief.audience).slice(0, 80)}`);
  if (brief.goal) parts.push(`Objectif : ${String(brief.goal).slice(0, 80)}`);
  return parts.length ? `BRIEF UTILISATEUR :\n${parts.join("\n")}\n` : "";
}

async function runAiDesigner({ instruction, docSummary, history, brief, templatesCatalog }) {
  const ai = getClient();
  if (!ai) {
    return { ok: false, status: 503, error: AI_UNAVAILABLE };
  }
  const safeInstruction = String(instruction || "").trim().slice(0, 1200);
  if (!safeInstruction) {
    return { ok: false, status: 400, error: "Décrivez ce que vous souhaitez créer ou modifier." };
  }

  const lib = getLibraryCatalog();
  const safeSummary = JSON.stringify(docSummary || {}).slice(0, 14000);
  const histText = formatHistory(history);
  const briefText = formatBrief(brief);

  // Compact list of available templates for smart recommendations
  let validTemplateIds = null;
  let tplText = "";
  if (Array.isArray(templatesCatalog) && templatesCatalog.length) {
    validTemplateIds = new Set(templatesCatalog.map((t) => Number(t.id)).filter(Number.isSafeInteger));
    tplText = templatesCatalog
      .slice(0, 30)
      .map((t) => `#${t.id} | ${t.title} [${t.category || ""}]`)
      .join("\n");
  }

  const inputParts = [
    `DOCUMENT ACTUEL DANS GRATLAB STUDIO :\n${safeSummary}`,
    briefText,
    lib.summary ? `BIBLIOTHÈQUE LOCALE DISPONIBLE (seules sources images autorisées) :\n${lib.summary}` : "",
    tplText ? `MODÈLES GRATLAB DISPONIBLES (pour suggestedTemplates si pertinent) :\n${tplText}` : "",
    histText ? `HISTORIQUE DE LA CONVERSATION :\n${histText}` : "",
    `NOUVELLE DEMANDE UTILISATEUR :\n${safeInstruction}`
  ].filter(Boolean);

  const hasExisting = Array.isArray(docSummary && docSummary.objects) && docSummary.objects.length > 0;
  const wantsFullCreate = !hasExisting && /cr[eé]e|con[çc]ois|affiche|flyer|banni[eè]re|poster|invitation|carte|faire[- ]part/i.test(safeInstruction);
  const thinkingLevel = wantsFullCreate || /refais|redessine|reconstruis|enti[eè]rement|compl[eè]tement/i.test(safeInstruction) ? "medium" : "low";

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      system_instruction: SYSTEM_INSTRUCTION,
      input: inputParts.join("\n\n"),
      generation_config: { thinking_level: thinkingLevel },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: PLAN_SCHEMA
      }
    });
    const text = (interaction && interaction.output_text) || "";
    if (!text) return { ok: false, status: 502, error: "Réponse vide du service IA. Réessayez dans un instant." };
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { ok: false, status: 502, error: "Le plan retourné par l’IA n’a pas pu être lu. Reformulez votre demande." };
    }
    const plan = sanitizePlan(parsed, lib.bySrc, validTemplateIds);
    return { ok: true, plan, model: MODEL };
  } catch (err) {
    console.warn("ai-designer error:", err && err.message ? err.message : err);
    return { ok: false, status: 503, error: AI_UNAVAILABLE };
  }
}

module.exports = { runAiDesigner, getClient, AI_UNAVAILABLE };
