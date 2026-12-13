const headers = {
  "Content-Type":"text/html; charset=utf-8", "Cache-Control":"private, no-store",
  "Referrer-Policy":"no-referrer", "X-Robots-Tag":"noindex, nofollow",
  "X-Content-Type-Options":"nosniff",
  "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'"
};
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const out = (body,status=200) => new Response(`<!doctype html><html lang="fi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>VAIMEA / Tilastot</title>
<style>body{background:#080808;color:#f4f4ef;font:16px/1.6 Arial,sans-serif;max-width:920px;margin:6vh auto;padding:0 5vw}
h1,h2{letter-spacing:-.04em}small,p{color:#bbb}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
td,th{padding:.55em 0;border-bottom:1px solid #333;text-align:left;overflow-wrap:anywhere}
td:last-child,th:last-child{text-align:right;width:7em}input,button{padding:.7em;font:inherit;max-width:90%}
b{display:block;height:3px;background:#ddd}section{display:flex;flex-wrap:wrap;gap:2em}strong{font-size:2rem;display:block}</style>
<main><h1>VAIMEA / Tilastot</h1>${body}</main></html>`, {status,headers});

async function valid(a,b) {
  const digest = async s => new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
  const x = await digest(a), y = await digest(b);
  let diff = 0;
  for (let i=0;i<32;i++) diff |= x[i]^y[i];
  return diff === 0;
}

function table(title,rows) {
  const max = Math.max(1,...rows.map(r=>r.n));
  return `<h2>${title}</h2><table><thead><tr><th scope="col">Jakso tai sivu</th><th scope="col">Lataukset</th></tr></thead><tbody>` +
    rows.map(r=>`<tr><td>${esc(r.label)}<b style="width:${100*r.n/max}%"></b></td><td>${r.n}</td></tr>`).join("") + "</tbody></table>";
}

export async function report(req,env,today) {
  const key = env.REPORT_KEY;
  if (!key || key.length < 32) return out("Ei käytössä",404);
  if (req.method==="GET") return out(`<form method="post" action="/_tilastot/"><label>Raportin avain<br>
    <input required type="password" name="key" autocomplete="current-password"></label>
    <button>Avaa raportti</button></form>`);
  if (req.method!=="POST" || req.headers.get("Origin")!=="https://vaimeatapa.fi" ||
      !req.headers.get("Content-Type")?.startsWith("application/x-www-form-urlencoded") ||
      !(Number(req.headers.get("Content-Length") ?? Infinity) <= 1024)) return out("Pääsy estetty",403);
  const input = new URLSearchParams(await req.text());
  if (!await valid(input.get("key") || "",key)) return out("Pääsy estetty",403);
  const query = async sql => (await env.DB.prepare(sql).bind(today).all()).results;
  const [total] = await query(`SELECT min(day) start, sum(hits) n,
    sum(CASE WHEN day=?1 THEN hits ELSE 0 END) d,
    sum(CASE WHEN day>=date(?1,'-6 days') THEN hits ELSE 0 END) w,
    sum(CASE WHEN day>=date(?1,'-29 days') THEN hits ELSE 0 END) m,
    sum(CASE WHEN day BETWEEN date(?1,'-59 days') AND date(?1,'-30 days') THEN hits ELSE 0 END) prev,
    min(day)<=date(?1,'-59 days') complete FROM loads WHERE day<=?1`);
  if (!total.n) return out("Ei vielä latauksia.");
  const trend = total.complete && total.prev ? Math.round((total.m/total.prev-1)*100)+" %" : "–";
  const daily = await query(`WITH RECURSIVE days(day) AS (SELECT ?1 UNION ALL SELECT date(day,'-1 day')
    FROM days WHERE day>date(?1,'-29 days')) SELECT days.day label,coalesce(sum(hits),0) n
    FROM days LEFT JOIN loads USING(day) WHERE days.day >= (SELECT min(day) FROM loads)
    GROUP BY days.day ORDER BY days.day DESC`);
  const pages = await query(`SELECT page label,sum(hits) n FROM loads WHERE day BETWEEN date(?1,'-29 days') AND ?1
    GROUP BY page ORDER BY n DESC,page LIMIT 100`);
  const weeks = await query(`SELECT date(day,'-6 days','weekday 1') label,sum(hits) n FROM loads
    WHERE day<=?1 GROUP BY label ORDER BY label DESC LIMIT 12`);
  const sections = await query(`SELECT CASE WHEN page LIKE '/esseet/%' THEN 'Esseet'
    WHEN page LIKE '/kolumnit/%' THEN 'Kolumnit' WHEN page LIKE '/kirjat/%' THEN 'Kirjat'
    WHEN page='/' THEN 'Etusivu' ELSE 'Muut sivut' END label,sum(hits) n
    FROM loads WHERE day BETWEEN date(?1,'-29 days') AND ?1 GROUP BY label ORDER BY n DESC`);
  const months = await query(`SELECT substr(day,1,7) label,sum(hits) n FROM loads WHERE day<=?1
    GROUP BY label ORDER BY label DESC LIMIT 24`);
  return out(`<p>${today} · Suomen aika · Tilastot alkaen ${total.start}</p><section>` +
    [["Tänään",total.d],["7 päivää",total.w],["30 päivää",total.m],["Muutos / edelliset 30 pv",trend],["Kaikki",total.n]]
    .map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join("") +
    "</section><p>Jaksot sisältävät kuluvan päivän. Myös robotit, esilataukset ja uudelleenlataukset voivat kasvattaa lukuja. Luvut eivät kuvaa eri lukijoita.</p>" +
    table("Osastot / 30 päivää",sections)+table("Sivut / 30 päivää · enintään 100",pages)+table("Päivittäin / 30 päivää",daily)+table("Viikot / maanantaista alkaen",weeks)+table("Kuukausittain / 24 kk",months));
}
