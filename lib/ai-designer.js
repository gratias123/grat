"use strict";
const { GoogleGenAI } = require("@google/genai");
const { AVAILABLE_FONTS, PSD_GROUPS } = require("./psd-writer");

const MODEL = "gemini-helium";
const USER_AGENT = "aistudio-build";

const AI_UNAVAILABLE =
  "L’agent IA GratLab n’est pas disponible pour le moment (clé GEMINI_API_KEY absente ou service temporairement indisponible). Les actions rapides locales restent utilisables immédiatement.";

const ALLOWED_FONT_SET = new Set(AVAILABLE_FONTS);
const ALLOWED_GROUP_SET = new Set(PSD_GROUPS);
const ALLOWED_ALIGN = new Set(["left", "center", "right"]);
const ALLOWED_OBJ_TYPES = new Set(["rect", "ellipse", "text"]);
const SAFE_HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": USER_AGENT } }
  });
}

const PLAN_SCHEMA = {
  type: "object",
  properties: {
    mode: { type: "string", enum: ["modify", "create"] },
    summary: { type: "string" },
    width: { type: "number" },
    height: { type: "number" },
    background: { type: "string" },
    operations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          op: { type: "string", enum: ["update_object", "add_object", "delete_object", "set_background", "resize_canvas"] },
          id: { type: "string" },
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
              align: { type: "string" },
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" },
              rx: { type: "number" },
              opacity: { type: "number" },
              angle: { type: "number" },
              name: { type: "string" },
              group: { type: "string" }
            }
          },
          object: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["rect", "ellipse", "text"] },
              name: { type: "string" },
              group: { type: "string" },
              x: { type: "number" },
              y: { type: "number" },
              width: { type: "number" },
              height: { type: "number" },
              rx: { type: "number" },
              fill: { type: "string" },
              stroke: { type: "string" },
              strokeWidth: { type: "number" },
              opacity: { type: "number" },
              text: { type: "string" },
              fontFamily: { type: "string" },
              fontWeight: { type: "number" },
              fontSize: { type: "number" },
              align: { type: "string" },
              lineHeight: { type: "number" },
              letterSpacing: { type: "number" }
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
          type: { type: "string", enum: ["rect", "ellipse", "text"] },
          name: { type: "string" },
          group: { type: "string" },
          x: { type: "number" },
          y: { type: "number" },
          width: { type: "number" },
          height: { type: "number" },
          rx: { type: "number" },
          fill: { type: "string" },
          stroke: { type: "string" },
          strokeWidth: { type: "number" },
          opacity: { type: "number" },
          text: { type: "string" },
          fontFamily: { type: "string" },
          fontWeight: { type: "number" },
          fontSize: { type: "number" },
          align: { type: "string" },
          lineHeight: { type: "number" },
          letterSpacing: { type: "number" }
        },
        required: ["type", "x", "y", "width", "height"]
      }
    }
  },
  required: ["mode", "summary"]
};

const SYSTEM_INSTRUCTION = `Tu es GRATLAB AI DESIGNER, un directeur artistique senior et expert Photoshop/Studio spécialisé en communication visuelle du Bénin et d'Afrique francophone.
Tu reçois l'état JSON résumé du document actuellement ouvert dans GratLab Studio et une instruction en français.
Tu dois retourner un plan d'exécution JSON STRICT qui agit directement sur le canvas.

RÈGLES OBLIGATOIRES :
1. Utilise UNIQUEMENT les polices installées : "DM Sans", "Bricolage Grotesque", "Space Grotesk", "Syne", "DM Serif Display", "Bebas Neue".
2. Utilise UNIQUEMENT des couleurs hexadécimales valides (#RRGGBB).
3. Tagge chaque calque avec un dossier Photoshop valide dans : 01_BACKGROUND, 02_TEXTURES, 03_IMAGES_PRINCIPALES, 04_IMAGES_SECONDAIRES, 05_TITRES, 06_TEXTES, 07_FORMES, 08_ELEMENTS_DECORATIFS, 09_LOGOS, 10_COORDONNEES.
4. Pour "modify" : utilise operations[] avec les id exacts fournis dans le document (update_object, add_object, delete_object, set_background, resize_canvas).
5. Pour "create" : génère un design complet, équilibré, contrasté et spectaculaire (8 à 24 calques structurés) avec champs modifiables réalistes ([Nom], [Date], [XX XXX FCFA], [+229 XX XX XX XX]) sans jamais inventer de vrais numéros ni prix réels.
6. N'invente AUCUNE URL d'image externe.
7. Le champ "summary" est un résumé clair en français (1 à 2 phrases) des modifications effectuées.`;

const clamp = (n, min, max, fallback) => {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
};

function sanitizeHex(c, fallback = null) {
  if (typeof c === "string" && SAFE_HEX.test(c.trim())) return c.trim().toUpperCase();
  return fallback;
}

function sanitizeObject(raw, idx) {
  if (!raw || typeof raw !== "object") return null;
  const type = ALLOWED_OBJ_TYPES.has(raw.type) ? raw.type : null;
  if (!type) return null;
  const group = ALLOWED_GROUP_SET.has(raw.group) ? raw.group : (type === "text" ? "06_TEXTES" : "07_FORMES");
  const base = {
    id: `ai${Date.now().toString(36).slice(-4)}${idx}`,
    type,
    name: String(raw.name || `Calque IA ${idx + 1}`).slice(0, 60),
    group,
    x: Math.round(clamp(raw.x, -200, 4200, 40)),
    y: Math.round(clamp(raw.y, -200, 4200, 40)),
    width: Math.round(clamp(raw.width, 4, 4200, type === "text" ? 600 : 200)),
    height: Math.round(clamp(raw.height, 4, 4200, type === "text" ? 80 : 120)),
    opacity: Math.round(clamp(raw.opacity, 0.05, 1, 1) * 100) / 100,
    fill: sanitizeHex(raw.fill, type === "text" ? "#FFFFFF" : "#1455FF")
  };
  if (type === "rect") {
    base.rx = Math.round(clamp(raw.rx, 0, 400, 0));
  }
  const stroke = sanitizeHex(raw.stroke, null);
  if (stroke) {
    base.stroke = stroke;
    base.strokeWidth = Math.round(clamp(raw.strokeWidth, 1, 24, 2));
  }
  if (type === "text") {
    const fsz = Math.round(clamp(raw.fontSize, 10, 260, 36));
    base.fontFamily = ALLOWED_FONT_SET.has(raw.fontFamily) ? raw.fontFamily : "DM Sans";
    base.fontWeight = base.fontFamily === "Bebas Neue" || base.fontFamily === "DM Serif Display"
      ? 400
      : Math.round(clamp(raw.fontWeight, 400, 800, 700) / 100) * 100;
    base.fontSize = fsz;
    base.align = ALLOWED_ALIGN.has(raw.align) ? raw.align : "left";
    base.lineHeight = Math.round(clamp(raw.lineHeight, 0.85, 2.2, 1.15) * 100) / 100;
    base.letterSpacing = Math.round(clamp(raw.letterSpacing, -6, 20, 0) * 10) / 10;
    base.text = String(raw.text || "[Texte à modifier]").slice(0, 400);
    base.baseline = Math.round((base.y + fsz * 1.13 * (1 - 0.222)) * 100) / 100;
    base.editable = true;
  }
  return base;
}

function sanitizePatch(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  if (typeof raw.text === "string") out.text = raw.text.slice(0, 400);
  const fill = sanitizeHex(raw.fill, null);
  if (fill) out.fill = fill;
  const stroke = sanitizeHex(raw.stroke, null);
  if (stroke) out.stroke = stroke;
  if (raw.strokeWidth != null) out.strokeWidth = Math.round(clamp(raw.strokeWidth, 0, 24, 0));
  if (typeof raw.fontFamily === "string" && ALLOWED_FONT_SET.has(raw.fontFamily)) out.fontFamily = raw.fontFamily;
  if (raw.fontWeight != null) out.fontWeight = Math.round(clamp(raw.fontWeight, 400, 800, 700) / 100) * 100;
  if (raw.fontSize != null) out.fontSize = Math.round(clamp(raw.fontSize, 10, 260, 36));
  if (typeof raw.align === "string" && ALLOWED_ALIGN.has(raw.align)) out.align = raw.align;
  if (raw.x != null) out.x = Math.round(clamp(raw.x, -200, 4200, 0));
  if (raw.y != null) out.y = Math.round(clamp(raw.y, -200, 4200, 0));
  if (raw.width != null) out.width = Math.round(clamp(raw.width, 4, 4200, 100));
  if (raw.height != null) out.height = Math.round(clamp(raw.height, 4, 4200, 60));
  if (raw.rx != null) out.rx = Math.round(clamp(raw.rx, 0, 400, 0));
  if (raw.opacity != null) out.opacity = Math.round(clamp(raw.opacity, 0.05, 1, 1) * 100) / 100;
  if (raw.angle != null) out.angle = Math.round(clamp(raw.angle, -180, 180, 0));
  if (typeof raw.name === "string") out.name = raw.name.slice(0, 60);
  if (typeof raw.group === "string" && ALLOWED_GROUP_SET.has(raw.group)) out.group = raw.group;
  return out;
}

function sanitizePlan(raw) {
  const mode = raw && raw.mode === "create" ? "create" : "modify";
  const summary = String(raw?.summary || "Modifications préparées par GratLab AI Designer.").slice(0, 320);
  if (mode === "create") {
    const objects = Array.isArray(raw.objects)
      ? raw.objects.slice(0, 36).map((o, i) => sanitizeObject(o, i)).filter(Boolean)
      : [];
    return {
      mode: "create",
      summary,
      width: Math.round(clamp(raw.width, 320, 3200, 1080)),
      height: Math.round(clamp(raw.height, 320, 3200, 1350)),
      background: sanitizeHex(raw.background, "#0B0D11"),
      objects
    };
  }
  const operations = [];
  if (Array.isArray(raw.operations)) {
    for (let i = 0; i < Math.min(raw.operations.length, 40); i++) {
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
      } else if (op.op === "update_object" && typeof op.id === "string") {
        const patch = sanitizePatch(op.patch);
        if (Object.keys(patch).length) operations.push({ op: "update_object", id: op.id.slice(0, 40), patch });
      } else if (op.op === "add_object") {
        const obj = sanitizeObject(op.object, i);
        if (obj) operations.push({ op: "add_object", object: obj });
      }
    }
  }
  return { mode: "modify", summary, operations };
}

async function runAiDesigner({ instruction, docSummary }) {
  const ai = getClient();
  if (!ai) {
    return { ok: false, status: 503, error: AI_UNAVAILABLE };
  }
  const safeInstruction = String(instruction || "").trim().slice(0, 900);
  if (!safeInstruction) {
    return { ok: false, status: 400, error: "Décrivez ce que vous souhaitez créer ou modifier." };
  }
  const safeSummary = JSON.stringify(docSummary || {}).slice(0, 10000);
  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      system_instruction: SYSTEM_INSTRUCTION,
      input: `Document actuel :\n${safeSummary}\n\nInstruction utilisateur :\n${safeInstruction}`,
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
    const plan = sanitizePlan(parsed);
    return { ok: true, plan, model: MODEL };
  } catch (err) {
    console.warn("ai-designer error:", err && err.message ? err.message : err);
    return { ok: false, status: 503, error: AI_UNAVAILABLE };
  }
}

module.exports = { runAiDesigner, getClient, AI_UNAVAILABLE };
