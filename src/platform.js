/* Plateforme : connexion Supabase + les services utilisés par app.js via window.claude.use(nom)
   - db        : base de données (table Supabase « docs », API façon documents/collections)
   - user      : utilisateur connecté
   - sample    : assistant IA Gemini (appelle /api/ask sur Vercel)
   - downloads : téléchargement de fichiers (PDF)
   - room      : présence en ligne + événements (main levée), via la base
   - tts       : non fourni -> Pixel utilise la voix du navigateur */
import { createClient } from "@supabase/supabase-js";
import { jsPDF } from "jspdf";

window.jspdf = { jsPDF };

const SB_URL = import.meta.env.VITE_SUPABASE_URL;
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const configured = !!(SB_URL && SB_KEY);
const env = import.meta.env;
// Valeurs par défaut (lien Zoom, date de début…) : utilisées même sans base de données
window.FD_DEFAULTS = Object.fromEntries(Object.entries({
  meetUrl: env.VITE_MEETING_URL, meetId: env.VITE_MEETING_ID, meetPwd: env.VITE_MEETING_PWD,
  meetNote: env.VITE_MEETING_NOTE, startDate: env.VITE_START_DATE, studentName: env.VITE_STUDENT_NAME,
}).filter(([, v]) => v));
const sb = configured ? createClient(SB_URL, SB_KEY) : null;

/* ---------- connexion ---------- */
let currentUser = null;
let authResolve;
const authReady = new Promise(r => (authResolve = r));
const $ = id => document.getElementById(id);

function showLogin(msg) {
  $("login").classList.remove("hide");
  $("loginErr").textContent = msg || "";
  setTimeout(() => $("lgEmail").focus(), 50);
}
if (!configured) {
  /* Mode simple (sans Supabase) : un code d'accès protège l'assistant IA. */
  const box = $("loginForm");
  box.querySelectorAll('label[for="lgEmail"],#lgEmail,label[for="lgPass"],#lgPass,#lgForgot').forEach(e => e.remove());
  box.querySelector("p.muted").textContent = "Entrez le code d'accès que votre enseignant vous a donné.";
  const lab = document.createElement("label"); lab.htmlFor = "lgCode"; lab.textContent = "Code d'accès";
  const inp = document.createElement("input"); inp.id = "lgCode"; inp.autocomplete = "off"; inp.required = true; inp.maxLength = 64;
  box.insertBefore(inp, $("loginErr")); box.insertBefore(lab, inp);
  const done = code => { localStorage.setItem("fd-access", code); currentUser = localUser(); $("login").classList.add("hide"); authResolve(currentUser); };
  const check = async code => { try { const r = await fetch("/api/ask?check=1", { headers: { "x-access-code": code } }); return r.ok; } catch { return false; } };
  const saved = (() => { try { return localStorage.getItem("fd-access") || ""; } catch { return ""; } })();
  (async () => {
    if (saved && await check(saved)) return done(saved);
    $("login").classList.remove("hide"); setTimeout(() => inp.focus(), 50);
  })();
  box.addEventListener("submit", async e => {
    e.preventDefault(); $("lgBtn").disabled = true; $("loginErr").textContent = "";
    const code = inp.value.trim();
    if (await check(code)) done(code); else $("loginErr").textContent = "Code incorrect.";
    $("lgBtn").disabled = false;
  });
} else {
  sb.auth.onAuthStateChange((event, session) => {
    const u = session && session.user;
    if (u) {
      const first = !currentUser;
      currentUser = {
        uid: u.id,
        email: u.email,
        getIdToken: async () => ((await sb.auth.getSession()).data.session || {}).access_token || "",
      };
      $("login").classList.add("hide");
      if (first) authResolve(currentUser);
    } else {
      if (currentUser) location.reload();
      showLogin();
    }
  });
  $("loginForm").addEventListener("submit", async e => {
    e.preventDefault();
    $("loginErr").textContent = "";
    $("lgBtn").disabled = true;
    const { error } = await sb.auth.signInWithPassword({ email: $("lgEmail").value.trim(), password: $("lgPass").value });
    if (error) {
      const m = String(error.message || "").toLowerCase();
      $("loginErr").textContent = m.includes("invalid") ? "E-mail ou mot de passe incorrect."
        : m.includes("confirm") ? "Compte non confirmé : confirmez l'e-mail ou cochez « Auto Confirm » dans Supabase."
        : m.includes("rate") || m.includes("too many") ? "Trop d'essais. Réessayez dans quelques minutes."
        : "Connexion impossible. Vérifiez votre internet.";
    }
    $("lgBtn").disabled = false;
  });
  $("lgForgot").addEventListener("click", async () => {
    const em = $("lgEmail").value.trim();
    if (!em) { $("loginErr").textContent = "Entrez d'abord votre e-mail."; return; }
    const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin });
    $("loginErr").textContent = error ? "Envoi impossible pour cet e-mail." : "E-mail de réinitialisation envoyé.";
  });
  const box = document.querySelector("#setModal .box");
  if (box) {
    const p = document.createElement("div");
    p.className = "row";
    p.style.marginTop = "18px";
    p.innerHTML = '<button type="button" id="logoutBtn" class="ghost" style="flex:1">Se déconnecter</button>';
    box.appendChild(p);
    $("logoutBtn").addEventListener("click", () => sb.auth.signOut());
  }
}

function localUser() {
  let id = ""; try { id = localStorage.getItem("fd-uid") || ""; if (!id) { id = "local-" + Math.random().toString(36).slice(2, 12); localStorage.setItem("fd-uid", id); } } catch { id = "local"; }
  return { uid: id, email: "", getIdToken: async () => "" };
}

/* ---------- base de données ----------
   Une seule table « docs » (voir supabase.sql) : chaque ligne = un document identifié par son chemin
   (ex. "chat/abc123"), avec sa collection ("chat"), ses données JSON et une clé de tri
   (champ « at » ou « start » des données). Le temps réel passe par Supabase Realtime,
   avec une relecture de secours toutes les 20 s. */
const TABLE = "docs";
const colOf = p => p.split("/").slice(0, -1).join("/");
const sortKey = d => (d && typeof d.at === "number" ? d.at : d && typeof d.start === "number" ? d.start : null);
const snap = (path, data, exists) => ({ id: path.split("/").pop(), exists, data: () => data, metadata: { fromCache: false, hasPendingWrites: false } });
const mapErr = e => {
  const m = String((e && (e.code || e.message)) || "");
  return { code: m.includes("42501") || m.toLowerCase().includes("row-level") || m.includes("PGRST301") ? "invalid_argument" : "unavailable", message: String((e && e.message) || e) };
};
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join("");

const listeners = new Set();
let pendingRuns = new Set(), flushT = null;
function notify(path) {
  for (const l of listeners) if (l.match(path)) pendingRuns.add(l);
  clearTimeout(flushT);
  flushT = setTimeout(() => { const ls = [...pendingRuns]; pendingRuns = new Set(); ls.forEach(l => l.run()); }, 40);
}
let channel = null;
function ensureRealtime() {
  if (channel || !sb) return;
  channel = sb.channel("fd-docs")
    .on("postgres_changes", { event: "*", schema: "public", table: TABLE }, p => {
      const path = (p.new && p.new.path) || (p.old && p.old.path);
      if (path) notify(path);
    })
    .subscribe();
  setInterval(() => listeners.forEach(l => l.run()), 20000);
}
function listen(match, fetcher, next, err) {
  ensureRealtime();
  let last = null, alive = true;
  const l = {
    match,
    run: async () => {
      if (!alive) return;
      try {
        const v = await fetcher();
        const key = JSON.stringify(v.key);
        if (key === last) return;
        last = key;
        next(v.value);
      } catch (e) { if (err) err(mapErr(e)); }
    },
  };
  listeners.add(l);
  l.run();
  return () => { alive = false; listeners.delete(l); };
}

async function readDoc(path) {
  const { data, error } = await sb.from(TABLE).select("data").eq("path", path).maybeSingle();
  if (error) throw mapErr(error);
  return data ? snap(path, data.data, true) : snap(path, undefined, false);
}
async function writeDoc(path, d) {
  const { error } = await sb.from(TABLE).upsert({ path, col: colOf(path), data: d, sort_key: sortKey(d), updated_at: new Date().toISOString() });
  if (error) throw mapErr(error);
  notify(path);
}
function docRef(path) {
  return {
    id: path.split("/").pop(), path,
    get: () => readDoc(path),
    set: d => writeDoc(path, JSON.parse(JSON.stringify(d))),
    update: async d => {
      const cur = await readDoc(path);
      if (!cur.exists) throw { code: "invalid_argument", message: "Document absent" };
      await writeDoc(path, { ...cur.data(), ...JSON.parse(JSON.stringify(d)) });
    },
    delete: async () => {
      const { error } = await sb.from(TABLE).delete().eq("path", path);
      if (error) throw mapErr(error);
      notify(path);
    },
    onSnapshot: (next, err) => listen(p => p === path, async () => { const s = await readDoc(path); return { key: s.exists ? s.data() : null, value: s }; }, next, err),
    collection: p => colRef(path + "/" + p),
  };
}
function colRef(path, opts = {}) {
  const run = async () => {
    let q = sb.from(TABLE).select("path,data").eq("col", path);
    if (opts.order) q = q.order("sort_key", { ascending: opts.order !== "desc", nullsFirst: false });
    if (opts.limit) q = q.limit(opts.limit);
    const { data, error } = await q;
    if (error) throw mapErr(error);
    let docs = (data || []).map(r => snap(r.path, r.data, true));
    for (const [f, op, v] of opts.where || []) docs = docs.filter(d => { const x = (d.data() || {})[f]; return op === "==" ? x === v : op === "!=" ? x !== v : op === "<" ? x < v : op === "<=" ? x <= v : op === ">" ? x > v : op === ">=" ? x >= v : op === "in" ? v.includes(x) : true; });
    return { docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false } };
  };
  return {
    path,
    doc: id => docRef(path + "/" + (id || rid())),
    add: async d => { const r = docRef(path + "/" + rid()); await r.set(d); return r; },
    orderBy: (f, dir) => colRef(path, { ...opts, order: dir || "asc" }), // trie sur « at » ou « start »
    limit: n => colRef(path, { ...opts, limit: n }),
    where: (f, op, v) => colRef(path, { ...opts, where: [...(opts.where || []), [f, op, v]] }),
    get: run,
    onSnapshot: (next, err) => listen(p => colOf(p) === path, async () => { const s = await run(); return { key: s.docs.map(d => [d.id, d.data()]), value: s }; }, next, err),
  };
}
const db = sb ? { doc: docRef, collection: colRef } : null;

/* ---------- utilisateur ---------- */
const teacherEmail = String(import.meta.env.VITE_TEACHER_EMAIL || "").toLowerCase();
const user = {
  isOwner: async () => !!currentUser && String(currentUser.email || "").toLowerCase() === teacherEmail,
  canEdit: async () => !!currentUser && String(currentUser.email || "").toLowerCase() === teacherEmail,
  id: async () => (currentUser ? currentUser.uid : null),
  me: async () => ({ id: currentUser && currentUser.uid, name: currentUser && (currentUser.displayName || currentUser.email) }),
  profiles: async ids => Object.fromEntries(ids.map(i => [i, { name: "" }])),
};

/* ---------- assistant IA (fonction Vercel /api/ask) ---------- */
async function sample(input, opts = {}) {
  const messages = typeof input === "string" ? [{ role: "user", content: input }] : input;
  const token = currentUser ? await currentUser.getIdToken() : "";
  let r;
  try {
    r = await fetch("/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer " + token, "x-access-code": (() => { try { return localStorage.getItem("fd-access") || ""; } catch { return ""; } })() },
      body: JSON.stringify({ messages }),
      signal: opts.signal,
    });
  } catch (e) { throw { code: "unavailable", message: String(e) }; }
  if (r.status === 429) throw { code: "rate_limited", message: "Trop de demandes" };
  if (r.status === 401 || r.status === 403) throw { code: "not_granted", message: "Non autorisé" };
  if (!r.ok) throw { code: "unavailable", message: "Erreur " + r.status };
  const j = await r.json();
  const text = String(j.text || "");
  if (opts.onText) opts.onText({ text, delta: text });
  return { text, truncated: false };
}

/* ---------- voix de Pixel (Gemini TTS via /api/tts) ---------- */
const voiceCache = new Map();
function authHeaders() {
  let code = ""; try { code = localStorage.getItem("fd-access") || ""; } catch {}
  return { "content-type": "application/json", "x-access-code": code };
}
function geminiVoice(text) {
  if (voiceCache.has(text)) return voiceCache.get(text);
  const p = (async () => {
    const h = authHeaders();
    if (configured && currentUser) h.authorization = "Bearer " + (await currentUser.getIdToken());
    const r = await fetch("/api/tts", { method: "POST", headers: h, body: JSON.stringify({ text }) });
    if (!r.ok) throw { code: r.status === 429 ? "rate_limited" : "unavailable" };
    return URL.createObjectURL(await r.blob());
  })();
  voiceCache.set(text, p);
  p.catch(() => voiceCache.delete(text));
  if (voiceCache.size > 60) { const k = voiceCache.keys().next().value; voiceCache.delete(k); }
  return p;
}
authReady.then(() => { window.FDVoice = { load: geminiVoice, prefetch: t => geminiVoice(t).catch(() => {}) }; });

/* ---------- téléchargements ---------- */
const downloads = {
  save: async ({ filename, data }) => {
    const blob = data instanceof Blob ? data : new Blob([data]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    return { status: "saved" };
  },
};

/* ---------- présence + événements (remplace « room ») ---------- */
function makeRoom() {
  if (!sb) return null;
  const peer = "p" + Math.random().toString(36).slice(2, 12);
  const start = Date.now();
  let mine = {};
  let peers = [];
  const peerSubs = [];
  const pres = docRef("presence/" + peer);
  const beat = () => pres.set({ by: currentUser ? currentUser.uid : null, presence: mine, ts: Date.now() }).catch(() => {});
  beat();
  setInterval(beat, 20000);
  addEventListener("pagehide", () => { pres.delete().catch(() => {}); });
  colRef("presence").onSnapshot(s => {
    const now = Date.now();
    peers = s.docs
      .map(d => ({ id: d.id, v: d.data() || {} }))
      .filter(x => now - (x.v.ts || 0) < 60000 || x.id === peer)
      .map(x => Object.freeze({ peer: x.id, by: x.v.by || null, isMe: x.id === peer, sameTab: x.id === peer, kind: "viewer", guest: false, presence: x.v.presence || {}, updatedAt: x.v.ts || 0 }));
    const ch = { peers, joined: [], left: [], updated: [] };
    peerSubs.forEach(f => f(ch));
  }, () => {});
  setInterval(() => { const ch = { peers, joined: [], left: [], updated: [] }; peerSubs.forEach(f => f(ch)); }, 30000);
  const topicSubs = {};
  const seen = new Set();
  colRef("events").orderBy("at", "desc").limit(15).onSnapshot(s => {
    s.docs.forEach(d => {
      if (seen.has(d.id)) return;
      seen.add(d.id);
      const v = d.data() || {};
      if ((v.at || 0) < start - 5000) return;
      (topicSubs[v.topic] || []).forEach(f => f({ topic: v.topic, data: v.data, peer: v.peer, by: v.by || null, isMe: v.peer === peer, sameTab: v.peer === peer, kind: "viewer", guest: false }));
    });
  }, () => {});
  return {
    presence: async patch => {
      mine = { ...mine, ...patch };
      Object.keys(mine).forEach(k => mine[k] === null && delete mine[k]);
      await pres.update({ presence: mine, ts: Date.now() }).catch(() => beat());
    },
    onPeers: f => { peerSubs.push(f); setTimeout(() => f({ peers, joined: peers, left: [], updated: [] }), 0); return () => {}; },
    peers: () => peers,
    emit: async (topic, data) => { await colRef("events").add({ topic, data: data ?? null, peer, by: currentUser ? currentUser.uid : null, at: Date.now() }); },
    on: (topic, f) => { (topicSubs[topic] = topicSubs[topic] || []).push(f); return () => {}; },
    connected: () => true,
    onConnection: f => { setTimeout(() => f(true), 0); return () => {}; },
  };
}
let roomInst;

/* ---------- point d'entrée utilisé par app.js ---------- */
window.claude = {
  use: async name => {
    await authReady;
    if (!configured) {
      if (name === "sample") return sample;
      if (name === "downloads") return downloads;
      if (name === "user") return user;
      return null; // pas de base : chat, direct et suivi désactivés
    }
    switch (name) {
      case "db": return db;
      case "user": return user;
      case "sample": return sample;
      case "downloads": return downloads;
      case "room": return (roomInst = roomInst || makeRoom());
      default: return null; // tts : voix du navigateur
    }
  },
};
