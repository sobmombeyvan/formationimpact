// Fonction Vercel : assistant IA « Pixel » avec Google Gemini.
// La clé GEMINI_API_KEY reste côté serveur.
import { codeOk, getUser, limited } from "./_auth.js";

export default async function handler(req, res) {
  // Vérification du code d'accès (écran d'entrée du site)
  if (req.method === "GET" && "check" in (req.query || {})) return codeOk(req) ? res.status(200).json({ ok: true }) : res.status(401).json({ ok: false });
  if (req.method !== "POST") return res.status(405).json({ error: "POST uniquement" });
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "GEMINI_API_KEY manquante" });

  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "Non autorisé" });
  if (limited("ask:" + user.uid, 40, 600000)) return res.status(429).json({ error: "Trop de questions, réessayez plus tard." });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const messages = (Array.isArray(body.messages) ? body.messages.slice(-12) : [])
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string");
  if (!messages.length || messages[0].role !== "user") return res.status(400).json({ error: "Message invalide" });

  // Format Gemini : rôles « user » / « model »
  const contents = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content.slice(0, 20000) }] }));
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const generationConfig = { maxOutputTokens: 1200, temperature: 0.6 };
  if (/2\.5-flash/.test(model)) generationConfig.thinkingConfig = { thinkingBudget: 0 }; // réponses rapides

  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents, generationConfig }),
    });
    const j = await r.json();
    if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: (j.error && j.error.message) || "Erreur IA" });
    const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    const text = parts.map(p => p.text || "").join("").trim();
    return res.status(200).json({ text: text || "Je n'ai pas pu répondre à cette question. Pouvez-vous la reformuler ?" });
  } catch (e) {
    return res.status(502).json({ error: "Service IA injoignable" });
  }
}
