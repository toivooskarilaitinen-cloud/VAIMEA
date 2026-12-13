import { report } from "./report.mjs";

const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" });
export const localDay = date => day.format(date);
export const schema = `CREATE TABLE IF NOT EXISTS loads (
  day TEXT NOT NULL, page TEXT NOT NULL, hits INTEGER NOT NULL CHECK(hits > 0),
  PRIMARY KEY(day, page)
) WITHOUT ROWID`;
const increment = `INSERT INTO loads(day,page,hits) VALUES(?,?,1)
  ON CONFLICT(day,page) DO UPDATE SET hits=hits+1`;

export function eligible(req, res) {
  return req.method === "GET" && res.status === 200 &&
    /^text\/html(?:;|$)/i.test(res.headers.get("content-type") || "") &&
    !res.headers.has("content-disposition");
}

// Only the site's own build-time marker, never the incoming URL or headers.
export async function publishedPage(res) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let head = "";
  try {
    while (head.length < 4096) {
      const { value, done } = await reader.read();
      if (done) break;
      head += decoder.decode(value.subarray(0, 4096), { stream: true });
      if (head.includes("</head>") || head.includes('name="viewport"')) break;
    }
  } finally { reader.cancel().catch(() => {}); }
  const marker = head.split(/<\/head>|<body/i)[0].match(/<meta name="vaimea-page" content="([^"]+)">/);
  if (!marker) return null;
  try {
    const path = decodeURIComponent(marker[1]);
    if (path.length > 512 || !path.startsWith("/") || /[?#\\\x00-\x1f]/.test(path) || path.includes("//")) return null;
    return path;
  } catch { return null; }
}

let ready;
export async function count(res, db, date) {
  const page = await publishedPage(res);
  if (!page) return;
  if (!ready) ready = db.prepare(schema).run().catch(error => { ready = undefined; throw error; });
  await ready;
  await db.prepare(increment).bind(localDay(date), page).run();
}

export async function serve(req, env, ctx, origin) {
  const url = new URL(req.url);
  if (url.hostname !== "vaimeatapa.fi" || url.protocol !== "https:") return origin(req);
  if (url.pathname === "/_tilastot" || url.pathname === "/_tilastot/") {
    // Never pass a request containing an admin secret to the origin.
    try { return await report(req, env, localDay(new Date())); }
    catch { return new Response("Raportti ei ole saatavilla.", {status:503,headers:{"Cache-Control":"no-store"}}); }
  }
  const res = await origin(req);
  if (res.body && eligible(req, res)) {
    try {
      ctx.waitUntil(count(res.clone(), env.DB, new Date()).catch(() => {}));
    } catch { /* A missing statistic must never block the page. */ }
  }
  return res;
}

export default { fetch(req, env, ctx) { return serve(req, env, ctx, fetch); } };
