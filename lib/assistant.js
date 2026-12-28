"use strict";
const { getClient } = require("./ai-designer");

const MODEL = "gemini-helium";
const AI_BUSY = "L’assistant se repose, revenez plus tard. Vous pouvez continuer à modifier votre création.";
const SYSTEM = "Tu es un directeur artistique. Réponds en français, en 80 mots maximum, avec des conseils ou des textes prêts à coller. Sans markdown.";

async function askGemini(question, context) {
  const ai = getClient();
  if (!ai) return null;
  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      system_instruction: SYSTEM,
      input: `Textes du visuel : ${context}\nDemande : ${question}`
    });
    const text = String((interaction && interaction.output_text) || "").trim();
    return text || null;
  } catch (e) {
    console.warn("gemini assistant", MODEL, e && e.message ? e.message : e);
    return null;
  }
}

module.exports = { askGemini, AI_BUSY };
