// Cloudflare Worker: Twitch proxy for the Clip Finder (replaces Wix backend/twitch.web.js)
// Secrets to add in Cloudflare (Settings > Variables and Secrets): TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET
// Optional variable ALLOWED_ORIGIN, e.g. https://yourname.github.io  (default: any site)
let tok = { v: null, exp: 0 };
async function token(env, force) {
  if (!force && tok.v && Date.now() < tok.exp - 60000) return tok.v;
  const r = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET, grant_type: "client_credentials" })
  });
  if (!r.ok) throw new Error("Twitch login failed (" + r.status + "). Check the Worker secrets.");
  const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + Number(j.expires_in) * 1000 };
  return tok.v;
}
async function helix(env, path, pairs = []) {
  const qs = new URLSearchParams(pairs).toString();
  for (let a = 0; a < 2; a++) {
    const r = await fetch("https://api.twitch.tv/helix" + path + "?" + qs, {
      headers: { "Client-Id": env.TWITCH_CLIENT_ID, Authorization: "Bearer " + await token(env, a === 1) }
    });
    if (r.status === 401 && a === 0) continue;
    if (!r.ok) throw new Error("Twitch request failed (" + r.status + ")");
    return r.json();
  }
}
const days = v => { if (v === "all") return "all"; const n = Number(v); return n >= 1 && n <= 365 ? String(Math.floor(n)) : "7"; };
async function gameNames(env, ids) {
  const u = [...new Set(ids.filter(Boolean))], map = {};
  for (let i = 0; i < u.length; i += 100) {
    const j = await helix(env, "/games", u.slice(i, i + 100).map(id => ["id", id]));
    (j.data || []).forEach(g => map[g.id] = g.name);
  }
  return map;
}
const mapClip = (c, gn) => ({ id: c.id, title: c.title || "", url: c.url, creator_name: c.creator_name || "", broadcaster_name: c.broadcaster_name || "", broadcaster_id: c.broadcaster_id || "", created_at: c.created_at, view_count: c.view_count || 0, duration: c.duration || 0, language: c.language || "", thumbnail_url: c.thumbnail_url || "", game_id: c.game_id || "", game_name: gn || "" });

const API = {
  async searchCategories(env, q) {
    q = String(q || "").trim().slice(0, 100); if (!q) return [];
    const j = await helix(env, "/search/categories", [["query", q], ["first", "20"]]);
    return (j.data || []).map(c => ({ id: c.id, name: c.name }));
  },
  async searchStreamers(env, q, liveOnly) {
    q = String(q || "").trim().slice(0, 100); if (!q) return [];
    const p = [["query", q], ["first", "20"]]; if (liveOnly) p.push(["live_only", "true"]);
    const f = await helix(env, "/search/channels", p);
    const out = (f.data || []).map(c => ({ id: c.id, login: c.broadcaster_login, name: c.display_name || c.broadcaster_login, isLive: !!c.is_live, game: c.game_name || "", title: c.title || "" }));
    if (!liveOnly && /^[A-Za-z0-9_]{1,25}$/.test(q) && !out.some(r => r.login === q.toLowerCase())) {
      const u = ((await helix(env, "/users", [["login", q.toLowerCase()]])).data || [])[0];
      if (u) out.unshift({ id: u.id, login: u.login, name: u.display_name || u.login, isLive: false, game: "", title: "" });
    }
    return out;
  },
  async getTopCategories(env) {
    return ((await helix(env, "/games/top", [["first", "30"]])).data || []).map(g => ({ id: g.id, name: g.name }));
  },
  async getTopStreams(env, gameId) {
    const p = [["first", "30"]]; if (gameId && /^\d+$/.test(String(gameId))) p.push(["game_id", String(gameId)]);
    return ((await helix(env, "/streams", p)).data || []).map(s => ({ id: s.user_id, login: s.user_login, name: s.user_name, isLive: true, game: s.game_name || "", title: s.title || "", viewers: s.viewer_count || 0 }));
  },
  async getClipByUrl(env, input) {
    const t = String(input || ""), m = t.match(/clips\.twitch\.tv\/(?:embed\?clip=)?([A-Za-z0-9_-]+)/i) || t.match(/twitch\.tv\/[^/\s]+\/clip\/([A-Za-z0-9_-]+)/i);
    if (!m) throw new Error("That doesn't look like a Twitch clip link.");
    const c = ((await helix(env, "/clips", [["id", m[1]]])).data || [])[0];
    if (!c) throw new Error("Clip not found (it may have been deleted).");
    return [mapClip(c, (await gameNames(env, [c.game_id]))[c.game_id])];
  },
  async getClips(env, o) {
    const mode = o && o.mode === "streamer" ? "streamer" : "category", id = String((o && o.id) || "");
    if (!/^\d+$/.test(id)) throw new Error("Invalid selection. Search and pick a result first.");
    const d = days(o && o.daysBack), name = String((o && o.name) || "").slice(0, 100);
    const start = d === "all" ? new Date("2016-01-01T00:00:00Z") : new Date(Date.now() - Number(d) * 86400000), end = new Date();
    const raw = []; let cursor;
    for (let i = 0; i < 10; i++) {
      const p = [[mode === "category" ? "game_id" : "broadcaster_id", id], ["started_at", start.toISOString()], ["ended_at", end.toISOString()], ["first", "100"]];
      if (cursor) p.push(["after", cursor]);
      const j = await helix(env, "/clips", p); raw.push(...(j.data || []));
      cursor = j.pagination && j.pagination.cursor; if (!cursor) break;
    }
    const names = mode === "streamer" ? await gameNames(env, raw.map(c => c.game_id)) : {};
    return raw.map(c => mapClip(c, mode === "category" ? name : names[c.game_id]));
  },
  async getStreamerProfile(env, id) {
    id = String(id || ""); if (!/^\d+$/.test(id)) return null;
    const u = ((await helix(env, "/users", [["id", id]])).data || [])[0]; if (!u) return null;
    return { id: u.id, login: u.login, display_name: u.display_name, description: u.description || "", profile_image_url: u.profile_image_url || "", broadcaster_type: u.broadcaster_type || "" };
  }
};

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" };
    const out = (b, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return out({ error: "POST only" }, 405);
    try {
      const { fn, args } = await req.json();
      if (!Object.prototype.hasOwnProperty.call(API, fn)) return out({ error: "Unknown function" }, 400);
      return out({ result: await API[fn](env, ...(Array.isArray(args) ? args : [])) });
    } catch (e) { return out({ error: String((e && e.message) || e) }, 500); }
  }
};
