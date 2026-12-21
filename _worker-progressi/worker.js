/* =====================================================================
   The English Framework — Worker "progressi"
   Salva sul server i progressi degli studenti (quello che le pagine
   tengono nel browser), legati all'account della scuola.
   - /get  { credential, page }            → verifica il login Google, restituisce i progressi della pagina + un codice di sessione
   - /set  { sid, page, ts, data }         → aggiunge / aggiorna i progressi (si fondono con quelli già salvati)
   Binding D1 richiesto: DB  (lo stesso database del tracker: english_framework_tracking)
   La tabella si crea da sola al primo uso.
   ===================================================================== */
const CLIENT_ID = "634797265478-onbutlhkvgga133qf1n6imb8a1difce0.apps.googleusercontent.com";
const DOMAIN = "iisprimolevi.org";
const ORIGIN = "https://cristinavallini64-maker.github.io";
const SESSION_HOURS = 12;
const MAX_BYTES = 900000;

const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", ...cors } });

async function setup(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS progress (email TEXT NOT NULL, page TEXT NOT NULL, data TEXT NOT NULL, ts INTEGER NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY (email, page))"),
    db.prepare("CREATE TABLE IF NOT EXISTS progress_sessions (sid TEXT PRIMARY KEY, email TEXT NOT NULL, exp INTEGER NOT NULL)")
  ]);
}

async function verifyGoogle(credential) {
  if (!credential || typeof credential !== "string") return null;
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(credential));
  if (!r.ok) return null;
  const t = await r.json();
  const email = String(t.email || "").toLowerCase();
  if (t.aud !== CLIENT_ID) return null;
  if (String(t.email_verified) !== "true") return null;
  if (!email.endsWith("@" + DOMAIN)) return null;
  if (+t.exp * 1000 < Date.now()) return null;
  return email;
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return json({ ok: false, error: "Not found" }, 404);
    const url = new URL(request.url);
    let body;
    try { body = JSON.parse(await request.text()); } catch (e) { return json({ ok: false, error: "bad request" }, 400); }
    const page = String(body.page || "").slice(0, 300);
    if (!page) return json({ ok: false, error: "page" }, 400);
    await setup(env.DB);

    if (url.pathname === "/get") {
      const email = await verifyGoogle(body.credential);
      if (!email) return json({ ok: false, error: "login" }, 401);
      const sid = crypto.randomUUID();
      const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
      await env.DB.prepare("DELETE FROM progress_sessions WHERE exp < ?").bind(Date.now()).run();
      await env.DB.prepare("INSERT INTO progress_sessions (sid, email, exp) VALUES (?, ?, ?)").bind(sid, email, exp).run();
      const row = await env.DB.prepare("SELECT data, ts FROM progress WHERE email = ? AND page = ?").bind(email, page).first();
      return json({ ok: true, sid, data: row ? JSON.parse(row.data) : {}, ts: row ? row.ts : 0 });
    }

    if (url.pathname === "/set") {
      const s = await env.DB.prepare("SELECT email, exp FROM progress_sessions WHERE sid = ?").bind(String(body.sid || "")).first();
      if (!s || s.exp < Date.now()) return json({ ok: false, error: "session" }, 401);
      const incoming = body.data && typeof body.data === "object" ? body.data : {};
      const row = await env.DB.prepare("SELECT data, ts FROM progress WHERE email = ? AND page = ?").bind(s.email, page).first();
      const merged = row ? JSON.parse(row.data) : {};
      for (const k of Object.keys(incoming)) {
        const v = incoming[k];
        if (v === null || v === undefined) delete merged[k]; else merged[k] = String(v);
      }
      const text = JSON.stringify(merged);
      if (text.length > MAX_BYTES) return json({ ok: false, error: "too big" }, 413);
      const ts = Math.max(+body.ts || 0, row ? row.ts : 0);
      await env.DB.prepare("INSERT INTO progress (email, page, data, ts, updated_at) VALUES (?, ?, ?, ?, datetime('now')) ON CONFLICT(email, page) DO UPDATE SET data = excluded.data, ts = excluded.ts, updated_at = excluded.updated_at")
        .bind(s.email, page, text, ts).run();
      return json({ ok: true, ts });
    }
    return json({ ok: false, error: "Not found" }, 404);
  }
};
