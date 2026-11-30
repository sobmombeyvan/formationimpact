// Fonction Vercel : voix de Pixel avec la synthèse vocale de Gemini.
// Reçoit { text } et renvoie un fichier audio WAV.
import { getUser, limited } from "./_auth.js";

const MODELS = [process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"];

function wav(pcm, rate = 24000) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8);
  h.write("fmt ", 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST uniquement" });
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "GEMINI_API_KEY manquante" });
  const user = await getUser(req);
  if (!user) return res.status(401).json({ error: "Non autorisé" });
  if (limited("tts:" + user.uid, 120, 600000)) return res.status(429).json({ error: "Trop de lectures, réessayez plus tard." });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const text = String(body.text || "").trim().slice(0, 1500);
  if (!text) return res.status(400).json({ error: "Texte vide" });
  const voice = /^[A-Za-z]{2,20}$/.test(body.voice || "") ? body.voice : process.env.GEMINI_TTS_VOICE || "Puck";
  const prompt = "Lis ce texte en français, d'une voix chaleureuse, claire et enjouée de tuteur bienveillant, à un rythme posé :\n\n" + text;

  for (const model of MODELS) {
    try {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
        }),
      });
      const j = await r.json();
      if (r.status === 404) continue; // modèle indisponible : on essaie le suivant
      if (!r.ok) return res.status(r.status === 429 ? 429 : 502).json({ error: (j.error && j.error.message) || "Erreur voix" });
      const part = ((j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || []).find(p => p.inlineData && p.inlineData.data);
      if (!part) return res.status(502).json({ error: "Pas d'audio" });
      const rate = +((/rate=(\d+)/.exec(part.inlineData.mimeType || "") || [])[1] || 24000);
      const audio = wav(Buffer.from(part.inlineData.data, "base64"), rate);
      res.setHeader("content-type", "audio/wav");
      res.setHeader("cache-control", "private, max-age=86400");
      return res.status(200).send(audio);
    } catch (e) { /* essai du modèle suivant */ }
  }
  return res.status(502).json({ error: "Service voix injoignable" });
}
