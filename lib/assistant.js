"use strict";
const MODELS = ["gemini-helium", "gemini-3.5-flash-lite"];
const AI_BUSY = "L’assistant se repose, revenez plus tard. Vous pouvez continuer à modifier votre création.";
const SYSTEM = "Tu es un directeur artistique. Réponds en français, en 80 mots maximum, avec des conseils ou des textes prêts à coller. Sans markdown.";
async function askGemini(question, context) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        signal: AbortSignal.timeout(8000),
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: `Textes du visuel : ${context}\nDemande : ${question}` }] }]
        })
      });
      if (!r.ok) {
        console.warn("gemini", model, r.status);
        continue;
      }
      const data = await r.json();
      const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
      if (text) return text;
    } catch (e) {
      console.warn("gemini", model, e.name);
    }
  }
  return null;
}
module.exports = { askGemini, AI_BUSY };
