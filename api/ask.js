// Fonction Vercel : assistant IA « Pixel » avec Google Gemini.
// La clé GEMINI_API_KEY reste côté serveur. Seuls les comptes autorisés (ALLOWED_EMAILS) peuvent l'utiliser.

const hits = new Map(); // limite simple : 30 questions / 10 min / compte (par instance)

// Vérifie le jeton de connexion Supabase envoyé par le navigateur
async function verify(token) {
  const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return null;
  const r = await fetch(url.replace(/\/$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + token, apikey: key } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? { uid: u.id, email: String(u.email || "").toLowerCase() } : null;
}

function codeOk(req) {
  const want = String(process.env.ACCESS_CODE || "");
  const got = String(req.headers["x-access-code"] || "");
  if (!want || got.length !== want.length) return false;
  let d = 0; for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

export default async function handler(req, res) {
  // Vérification du code d'accès (mode simple, sans Supabase)
  if (req.method === "GET" && "check" in (req.query || {})) return codeOk(req) ? res.status(200).json({ ok: true }) : res.status(401).json({ ok: false });
  if (req.method !== "POST") return res.status(405).json({ error: "POST uniquement" });
  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: "GEMINI_API_KEY manquante" });

  // Accès : compte Supabase autorisé OU code d'accès
  let user = null;
  if (codeOk(req)) user = { uid: "code:" + String(req.headers["x-forwarded-for"] || "anon").split(",")[0], email: "" };
  else {
    const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const u = await verify(token).catch(() => null);
    const allowed = String(process.env.ALLOWED_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
    if (u && (!allowed.length || allowed.includes(u.email))) user = u;
  }
  if (!user) return res.status(401).json({ error: "Non autorisé" });

  const now = Date.now();
  const list = (hits.get(user.uid) || []).filter(t => now - t < 600000);
  if (list.length >= 30) return res.status(429).json({ error: "Trop de questions, réessayez plus tard." });
  list.push(now); hits.set(user.uid, list);

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
  const messages = (Array.isArray(body.messages) ? body.messages.slice(-12) : [])
    .filter(m => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string");
  if (!messages.length || messages[0].role !== "user") return res.status(400).json({ error: "Message invalide" });

  // Format Gemini : rôles « user » / « model »
  const contents = messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content.slice(0, 20000) }] }));
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  try {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents, generationConfig: { maxOutputTokens: 1200, temperature: 0.6, ...(/2\.5-flash/.test(model) ? { thinkingConfig: { thinkingBudget: 0 } } : {}) } }),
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
