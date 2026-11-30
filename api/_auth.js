// Vérification d'accès commune aux fonctions (fichier « _ » : pas une route publique).
// Accès accepté : code d'accès (ACCESS_CODE) OU compte Supabase autorisé (ALLOWED_EMAILS).

export function codeOk(req) {
  const want = String(process.env.ACCESS_CODE || "");
  const got = String(req.headers["x-access-code"] || "");
  if (!want || got.length !== want.length) return false;
  let d = 0;
  for (let i = 0; i < want.length; i++) d |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return d === 0;
}

async function verifySupabase(token) {
  const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!token || !url || !key) return null;
  const r = await fetch(url.replace(/\/$/, "") + "/auth/v1/user", { headers: { Authorization: "Bearer " + token, apikey: key } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? { uid: u.id, email: String(u.email || "").toLowerCase() } : null;
}

export async function getUser(req) {
  if (codeOk(req)) return { uid: "code:" + String(req.headers["x-forwarded-for"] || "anon").split(",")[0].trim(), email: "" };
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const u = await verifySupabase(token).catch(() => null);
  const allowed = String(process.env.ALLOWED_EMAILS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
  return u && (!allowed.length || allowed.includes(u.email)) ? u : null;
}

// Limite simple par compte (par instance du serveur)
const hits = new Map();
export function limited(key, max, windowMs) {
  const now = Date.now();
  const list = (hits.get(key) || []).filter(t => now - t < windowMs);
  if (list.length >= max) return true;
  list.push(now); hits.set(key, list);
  return false;
}
