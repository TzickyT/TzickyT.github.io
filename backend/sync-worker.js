// Cloudflare Worker: scheduled sync for the TzickyT site (replaces Wix jobs.js / twitchsync.js / steam.js)
// - every 5 min: live status + Twitch profile (avatar, bio, partner) for LOGINS  -> KV "live"
// - every 3 h:   Steam info for STEAM_IDS (8 games per run, rotating)            -> KV "steam"
// Secrets: TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, ADMIN_KEY. Binding: KV. Vars: LOGINS, STEAM_IDS (comma lists)
import clipWorker from "./clip-worker.js";
let tok = { v: null, exp: 0 };
const list = v => String(v || "").split(",").map(s => s.trim()).filter(Boolean);
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
async function token(env, force) {
  if (!force && tok.v && Date.now() < tok.exp - 60000) return tok.v;
  const r = await fetch("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET, grant_type: "client_credentials" }) });
  if (!r.ok) throw new Error("Twitch login failed (" + r.status + ")");
  const j = await r.json(); tok = { v: j.access_token, exp: Date.now() + Number(j.expires_in) * 1000 }; return tok.v;
}
async function helix(env, path, qs) {
  for (let a = 0; a < 2; a++) {
    const r = await fetch("https://api.twitch.tv/helix" + path + "?" + qs, { headers: { "Client-Id": env.TWITCH_CLIENT_ID, Authorization: "Bearer " + await token(env, a === 1) } });
    if (r.status === 401 && a === 0) continue;
    if (!r.ok) throw new Error("Twitch request failed (" + r.status + ")");
    return r.json();
  }
}
async function syncLive(env) {
  const D = JSON.parse(await env.KV.get("data") || "{}");
  const logins = (D.streamers && D.streamers.length ? D.streamers.map(s => s.name) : list(env.LOGINS)).map(s => String(s).trim().toLowerCase()).filter(Boolean);
  if (!logins.includes('tzickyt')) logins.push('tzickyt');
  const prev = JSON.parse(await env.KV.get("live") || "{}"), live = {}, users = {}, out = {};
  for (const c of chunk(logins, 100)) {
    ((await helix(env, "/streams", c.map(l => "user_login=" + encodeURIComponent(l)).join("&") + "&first=100")).data || []).forEach(s => live[s.user_login.toLowerCase()] = s);
    ((await helix(env, "/users", c.map(l => "login=" + encodeURIComponent(l)).join("&"))).data || []).forEach(u => users[u.login.toLowerCase()] = u);
  }
  for (const l of logins) {
    const u = users[l]; if (!u) continue; // login not on Twitch: skip
    const s = live[l], p = prev[l] || {};
    out[l] = { live: !!s, game: s ? s.game_name : "", viewers: s ? s.viewer_count : 0, last: s ? s.started_at : (p.last || ""),
      avatar: u.profile_image_url || "", bio: u.description || "", verified: u.broadcaster_type === "partner" };
  }
  await env.KV.put("live", JSON.stringify(out));
}
async function steamOne(id) {
  const j = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status); return r.json(); };
  const [d, rv, pl] = await Promise.all([
    j("https://store.steampowered.com/api/appdetails?appids=" + id + "&l=english"),
    j("https://store.steampowered.com/appreviews/" + id + "?json=1&num_per_page=0&language=all").catch(() => null),
    j("https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=" + id).catch(() => null)]);
  const x = d && d[id]; if (!x || !x.success) return null;
  const a = x.data, q = rv && rv.query_summary;
  return { name: a.name || "", description: String(a.short_description || "").replace(/<[^>]+>/g, ""), genres: (a.genres || []).map(g => g.description),
    image: a.header_image || "", release: a.release_date ? a.release_date.date : "",
    price: a.is_free ? "Free to play" : (a.price_overview ? a.price_overview.final_formatted : ""), developer: (a.developers || [])[0] || "",
    reviews: q && q.total_reviews ? q.review_score_desc + " (" + Math.round(100 * q.total_positive / q.total_reviews) + "%)" : "",
    players: pl && pl.response && pl.response.player_count != null ? pl.response.player_count : null };
}
async function syncSteam(env) {
  const D = JSON.parse(await env.KV.get("data") || "{}"), ids = D.games && D.games.length ? D.games.map(g => String(g.steam || "").trim()).filter(Boolean) : list(env.STEAM_IDS), m = JSON.parse(await env.KV.get("steam") || "{}"), cur = Number(await env.KV.get("cursor") || 0);
  for (const id of ids.slice(cur, cur + 8)) {
    try { const s = await steamOne(id); if (s) m[id] = s; } catch (e) {}
    await new Promise(r => setTimeout(r, 500));
  }
  await env.KV.put("steam", JSON.stringify(m)); await env.KV.put("cursor", String(cur + 8 >= ids.length ? 0 : cur + 8));
}
const eq = (a, b) => { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; };
async function sign(env, m) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.ADMIN_KEY), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const s = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(m));
  return btoa(String.fromCharCode(...new Uint8Array(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// One object per IP serializes attempts across Worker instances.
// The stored day is UTC, and successful logins do not erase earlier failures.
export class AdminLoginLimit {
  constructor(ctx) { this.storage = ctx.storage; }
  async fetch(req) {
    if (req.method !== "POST") return new Response(null, { status: 405 });
    const { valid } = await req.json();
    const now = Date.now(), day = new Date(now).toISOString().slice(0, 10);
    const reset = Date.parse(day + "T00:00:00Z") + 86400000;
    const result = await this.storage.transaction(async tx => {
      const saved = await tx.get("attempts");
      const count = saved && saved.day === day ? saved.count : 0;
      if (count >= 2) return { locked: true, remaining: 0 };
      if (valid === true) return { locked: false, remaining: 2 - count };
      await tx.put("attempts", { day, count: count + 1, reset });
      return { locked: count + 1 >= 2, remaining: 1 - count };
    });
    await this.storage.setAlarm(reset + 60000);
    return Response.json({ ...result, reset });
  }
  async alarm() {
    const saved = await this.storage.get("attempts");
    if (saved && saved.reset <= Date.now()) await this.storage.deleteAll();
    else if (saved) await this.storage.setAlarm(saved.reset + 60000);
  }
}
export default {
  async scheduled(ev, env, ctx) { ctx.waitUntil(ev.cron.startsWith("*/5") ? syncLive(env) : syncSteam(env)); },
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname;
    if (p === "/clips") return clipWorker.fetch(req, env);
    const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, Authorization" };
    const out = (b, s = 200, cache = "public, max-age=60") => new Response(b, { status: s, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": cache } });
    const err = (m, s) => out(JSON.stringify({ error: m }), s, "no-store");
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method === "GET" && p !== "/backup-site") {
      if (p === "/live" || p === "/steam" || p === "/data") return out(await env.KV.get(p.slice(1)) || "{}");
      if (p.startsWith("/img/")) {
        const v = await env.KV.get("img:" + p.slice(5)), m = v && /^data:([\w\/+.-]+);base64,(.+)$/.exec(v);
        if (!m) return err("not found", 404);
        return new Response(Uint8Array.from(atob(m[2]), c => c.charCodeAt(0)), { headers: { ...cors, "Content-Type": m[1], "Cache-Control": "public, max-age=31536000, immutable" } });
      }
      return err("not found", 404);
    }
    if (!env.ADMIN_KEY) return err("Admin is not set up (add the ADMIN_KEY secret).", 500);
    if (req.method === "POST" && p === "/login") {
      const ip = req.headers.get("CF-Connecting-IP");
      if (!ip || !env.ADMIN_LOGIN_LIMIT) return err("Admin login is temporarily unavailable.", 503);
      const j = await req.json().catch(() => ({}));
      const valid = typeof j?.password === "string" && j.password.length <= 1024 &&
        eq(await sign(env, "p" + j.password), await sign(env, "p" + env.ADMIN_KEY));
      try {
        // Derive an opaque object name so raw IP addresses are not stored.
        const id = env.ADMIN_LOGIN_LIMIT.idFromName(await sign(env, "login-ip:" + ip));
        const response = await env.ADMIN_LOGIN_LIMIT.get(id).fetch("https://admin-limit.internal/check", {
          method: "POST", body: JSON.stringify({ valid })
        });
        if (!response.ok) return err("Admin login is temporarily unavailable.", 503);
        const limit = await response.json();
        if (limit.locked) {
          const retry = Math.max(1, Math.ceil((limit.reset - Date.now()) / 1000));
          return new Response(JSON.stringify({ error: "Two incorrect attempts reached. Try again after midnight UTC." }), {
            status: 429, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", "Retry-After": String(retry) }
          });
        }
        if (!valid) return err("Wrong password. " + limit.remaining + " attempt remaining today.", 401);
        const exp = Date.now() + 12 * 36e5;
        return out(JSON.stringify({ token: exp + "." + await sign(env, String(exp)) }), 200, "no-store");
      } catch {
        return err("Admin login is temporarily unavailable.", 503);
      }
    }
    const [exp, sig] = (req.headers.get("Authorization") || "").replace("Bearer ", "").split(".");
    if (!(exp && Date.now() < +exp && sig && eq(sig, await sign(env, exp)))) return err("Not logged in", 401);
    if (req.method === "GET" && p === "/backup-site") {
      try {
        const r = await fetch("https://codeload.github.com/TzickyT/TzickyT.github.io/zip/refs/heads/main", { redirect: "follow" });
        if (!r.ok || !r.body) return err("GitHub archive unavailable", 502);
        return new Response(r.body, { headers: { ...cors, "Content-Type": "application/zip", "Cache-Control": "no-store" } });
      } catch { return err("GitHub archive unavailable", 502); }
    }
    if (req.method === "POST" && p === "/backup-restore") {
      const j = await req.json().catch(() => ({}));
      const allowed = ["streamers", "games", "posts", "gallery"];
      const incoming = j.data;
      if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return err("Bad backup", 400);
      const keys = Object.keys(incoming);
      if (!keys.length || keys.some(k => !allowed.includes(k) || !Array.isArray(incoming[k]) || incoming[k].length > 500))
        return err("Bad backup", 400);
      const current = JSON.parse(await env.KV.get("data") || "{}");
      for (const k of keys) await env.KV.put("prev:" + k, JSON.stringify(current[k] || []));
      for (const k of keys) current[k] = incoming[k];
      await env.KV.put("data", JSON.stringify(current));
      return out('{"ok":true}', 200, "no-store");
    }
    if (req.method === "PUT" && p === "/data") {
      const j = await req.json().catch(() => ({}));
      if (!["streamers", "games", "posts", "gallery"].includes(j.collection) || !Array.isArray(j.items) || j.items.length > 500) return err("Bad data", 400);
      const d = JSON.parse(await env.KV.get("data") || "{}"); await env.KV.put("prev:" + j.collection, JSON.stringify(d[j.collection] || [])); d[j.collection] = j.items;
      await env.KV.put("data", JSON.stringify(d)); return out('{"ok":true}', 200, "no-store");
    }
    if (req.method === "POST" && p === "/img") {
      const j = await req.json().catch(() => ({}));
      if (!/^data:image\/(jpeg|png|webp|gif);base64,/.test(j.data || "") || j.data.length > 3e6) return err("Use a jpeg, png, webp or gif under about 2 MB.", 400);
      const id = crypto.randomUUID(); await env.KV.put("img:" + id, j.data); return out(JSON.stringify({ id }), 200, "no-store");
    }
    if (req.method === "POST" && p === "/run") {
      const j = await req.json().catch(() => ({}));
      try { await (j.job === "steam" ? syncSteam(env) : syncLive(env)); return out('{"ok":true}', 200, "no-store"); } catch (e) { return err(String(e.message || e), 500); }
    }
    if (req.method === "POST" && p === "/restore") {
      const j = await req.json().catch(() => ({}));
      if (!["streamers", "games", "posts", "gallery"].includes(j.collection)) return err("Bad data", 400);
      const prev = await env.KV.get("prev:" + j.collection); if (!prev) return err("There is no earlier version to go back to.", 404);
      const d = JSON.parse(await env.KV.get("data") || "{}");
      await env.KV.put("prev:" + j.collection, JSON.stringify(d[j.collection] || [])); d[j.collection] = JSON.parse(prev);
      await env.KV.put("data", JSON.stringify(d)); return out('{"ok":true}', 200, "no-store");
    }
    if (req.method === "DELETE" && p.startsWith("/img/")) { await env.KV.delete("img:" + p.slice(5)); return out('{"ok":true}', 200, "no-store"); }
    return err("not found", 404);
  }
};
