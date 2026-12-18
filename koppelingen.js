// Koppelingen met andere systemen: gegevens lezen, iets terugzetten of iets versturen.
//
// Hoe het werkt: een tool in de browser vraagt /tools/api/<naam> op (bijvoorbeeld
// fetch("/tools/api/producten")). Dat adres valt onder het wachtwoord van de tools. Deze code draait
// bij Cloudflare, niet in de browser: hij praat met het andere systeem en geeft alleen het resultaat
// terug. De browser ziet de sleutel nooit.
//
// De sleutel staat niet in deze code. Het is een geheim in GitHub met een naam die begint met KOPPEL_
// (bijvoorbeeld KOPPEL_SHOPWARE), dat de deelnemer zelf zet. Met één regel in het blok "Koppelingen" van
// .github/workflows/online-zetten.yml gaat het bij het online zetten mee naar Cloudflare en staat het
// hier als env.KOPPEL_SHOPWARE. Zonder wachtwoord op de tools (TOOL_WACHTWOORD)
// gaat een koppeling niet online. Een AI-dienst (OpenAI, Claude API, Gemini) koppel je op dezelfde manier.
//
// Een koppeling is een functie (request, env, rest):
// - request is het verzoek van de tool, zonder wachtwoord en cookies. Lees een body met
//   request.json(), request.text() of request.formData() (bijvoorbeeld voor een foto).
// - env bevat de sleutels (env.KOPPEL_...).
// - rest zijn de stukken van het adres na de naam: bij /tools/api/tekst/123 is rest ["123"].
// De functie bepaalt zelf welke methoden hij aanneemt (GET om te lezen; POST, PUT, PATCH of DELETE om
// te schrijven of te versturen). De Worker laat alleen die vijf door, schrijven alleen vanaf de
// eigen site, en een body van hoogstens 10 MB.
//
// Regels:
// - Gebruik een sleutel met alleen de rechten die de tool nodig heeft. Laat de tool alleen iets zien,
//   dan is een sleutel die alleen mag lezen genoeg.
// - Een GET verandert nooit iets. Schrijven of versturen gaat altijd met POST, PUT, PATCH of DELETE.
// - Zet de sleutel nooit in een antwoord, een foutmelding of een log.
// - Stuur alleen door wat nodig is, en controleer wat de tool meestuurt.
// - Geeft het andere systeem een fout, dan krijgt de tool alleen het foutnummer (bijvoorbeeld 422),
//   niet de foutmelding zelf.
//
// Voorbeeld 1, lezen:
//
// export const koppelingen = {
//   producten: (request, env) => {
//     if (request.method !== "GET") return Response.json({ fout: "Alleen lezen." }, { status: 405 });
//     return fetch("https://api.voorbeeld.nl/v1/products?limit=50", {
//       headers: { Authorization: `Bearer ${env.KOPPEL_VOORBEELD}`, Accept: "application/json" },
//     });
//   },
// };
//
// Voorbeeld 2, schrijven: een nieuwe producttekst terugzetten. De tool doet, na een klik van de
// gebruiker:
//   fetch("/tools/api/tekst/123", { method: "PATCH", headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ beschrijving: "Nieuwe tekst" }) })
//
// export const koppelingen = {
//   tekst: async (request, env, rest) => {
//     if (request.method !== "PATCH") return Response.json({ fout: "Alleen PATCH." }, { status: 405 });
//     const { beschrijving } = await request.json();
//     if (!rest[0] || typeof beschrijving !== "string" || beschrijving.length > 5000) {
//       return Response.json({ fout: "Geen geldige tekst." }, { status: 422 });
//     }
//     return fetch(`https://api.voorbeeld.nl/v1/products/${encodeURIComponent(rest[0])}`, {
//       method: "PATCH",
//       headers: {
//         Authorization: `Bearer ${env.KOPPEL_VOORBEELD}`,
//         "Content-Type": "application/json",
//         Accept: "application/json",
//       },
//       body: JSON.stringify({ description: beschrijving }),
//     });
//   },
// };

// Meta (Instagram en Facebook), alleen lezen. De sleutel is env.KOPPEL_META en gaat nooit mee in een
// antwoord. We geven alleen een paar vaste velden door (namen, logo's, aantallen), nooit de rest.
const META = "https://graph.facebook.com/v24.0";

async function meta(pad, env, sleutel) {
  return fetch(`${META}${pad}`, {
    headers: { Authorization: `Bearer ${sleutel || env.KOPPEL_META}`, Accept: "application/json" },
  });
}

// Haalt iets op bij Meta en geeft status en inhoud terug (de inhoud gaat nooit ongefilterd door).
async function haal(pad, env, sleutel) {
  const r = await meta(pad, env, sleutel);
  let json = null;
  try { json = await r.json(); } catch { /* geen JSON */ }
  return { ok: r.ok, status: r.status, json };
}

// Van een Meta-fout geven we alleen de cijfercodes door, nooit de tekst.
function foutcode(json) {
  const e = json?.error;
  return e ? { code: Number(e.code) || null, subcode: Number(e.error_subcode) || null } : null;
}

// Nieuwe volgers per dag van een Instagram-account, zoals Meta ze geeft (de laatste 29 dagen).
// Geeft { ok, dagen: {"2026-12-16": 3, ...} } of { ok: false, fout: {...alleen cijfers...} }.
async function volgersVanMeta(id, env) {
  const tot = Math.floor(Date.now() / 1000);
  const a = await haal(`/${id}/insights?metric=follower_count&period=day&since=${tot - 29 * 86400}&until=${tot}`, env);
  if (!a.ok) return { ok: false, dagen: {}, fout: { fout: "De koppeling gaf een fout: " + a.status + ".", status: a.status, meta: foutcode(a.json) } };
  const dagen = {};
  const vandaag = new Date().toISOString().slice(0, 10);
  for (const w of a.json?.data?.[0]?.values || []) {
    // De datum van Meta (end_time) is de dag zelf, gecontroleerd met Instagram Insights.
    // Vandaag is nog niet af, die slaan we over; de nacht erna komt hij goed binnen.
    const dag = String(w.end_time || "").slice(0, 10);
    if (Number.isFinite(w.value) && dag && dag < vandaag) dagen[dag] = w.value;
  }
  return { ok: true, dagen };
}

// De kluis (Cloudflare KV): per Instagram-account een lijstje datum -> aantal nieuwe volgers.
async function leesKluis(env, id) {
  if (!env.KLUIS) return {};
  try { return (await env.KLUIS.get(`volgers2:${id}`, "json"))?.dagen || {}; } catch { return {}; }
}

// Schrijft de volgers van alle Instagram-accounts in de kluis (bestaande dagen blijven, nieuwe komen
// erbij, dagen die Meta opnieuw geeft worden bijgewerkt). Geeft alleen aantallen terug.
export async function bewaarVolgers(env) {
  if (!env.KLUIS) return { bewaard: false, reden: "geen kluis" };
  if (!env.KOPPEL_META) return { bewaard: false, reden: "geen sleutel" };
  const lijst = await haal(`/me/accounts?fields=instagram_business_account{id}&limit=50`, env);
  if (!lijst.ok) return { bewaard: false, reden: "accounts", meta: foutcode(lijst.json) };
  const ids = (lijst.json?.data || []).map((p) => p.instagram_business_account?.id).filter(Boolean);
  const uitkomst = [];
  for (const id of ids) {
    const vers = await volgersVanMeta(id, env);
    if (!vers.ok) { uitkomst.push({ account: id, ok: false, meta: vers.fout.meta }); continue; }
    const samen = { ...(await leesKluis(env, id)), ...vers.dagen };
    await env.KLUIS.put(`volgers2:${id}`, JSON.stringify({ dagen: samen }));
    try { await env.KLUIS.delete(`volgers:${id}`); } catch { /* de eerste versie had verkeerde datums; die ruimen we op */ }
    uitkomst.push({ account: id, ok: true, dagen: Object.keys(samen).length });
  }
  return { bewaard: true, uitkomst };
}

export const koppelingen = {
  meta: async (request, env, rest) => {
    if (request.method !== "GET" && !(request.method === "POST" && rest[0] === "bewaar")) {
      return Response.json({ fout: "Alleen lezen." }, { status: 405 });
    }
    if (!env.KOPPEL_META) return Response.json({ fout: "De Meta-sleutel ontbreekt." }, { status: 500 });

    // /tools/api/meta/accounts: welke Facebook-pagina's en Instagram-accounts de sleutel kan lezen.
    if (rest[0] === "accounts") {
      const velden =
        "name,fan_count,followers_count,picture{url}," +
        "instagram_business_account{id,username,name,followers_count,media_count,profile_picture_url}";
      const antwoord = await meta(`/me/accounts?fields=${encodeURIComponent(velden)}&limit=50`, env);
      if (!antwoord.ok) return new Response(null, { status: antwoord.status === 200 ? 502 : antwoord.status });
      const { data = [] } = await antwoord.json();
      const accounts = [];
      for (const p of data) {
        accounts.push({
          bron: "facebook",
          id: p.id,
          naam: p.name,
          volgers: p.followers_count ?? p.fan_count ?? null,
          logo: p.picture?.data?.url ?? null,
        });
        const ig = p.instagram_business_account;
        if (ig) {
          accounts.push({
            bron: "instagram",
            id: ig.id,
            naam: ig.username ?? ig.name,
            volgers: ig.followers_count ?? null,
            berichten: ig.media_count ?? null,
            logo: ig.profile_picture_url ?? null,
            hoortBijPagina: p.id,
          });
        }
      }
      return Response.json({ accounts });
    }

    // /tools/api/meta/posts?account=<id>&bron=instagram|facebook&van=2026-11-01&tot=2026-12-01
    // Posts van één account in een periode, met de cijfers die Meta geeft. Hoogstens 20 per keer.
    // Wat Meta niet geeft, blijft leeg (null). Foutcodes van Meta komen alleen als getal mee.
    if (rest[0] === "posts") {
      try {
        const q = new URL(request.url).searchParams;
        const id = q.get("account") || "";
        const bron = q.get("bron");
        const van = Date.parse(`${q.get("van")}T00:00:00Z`);
        const tot = Date.parse(`${q.get("tot")}T00:00:00Z`);
        if (!/^\d{5,25}$/.test(id) || !["instagram", "facebook"].includes(bron) || !(van > 0) || !(tot > van)) {
          return Response.json({ fout: "Geef account, bron, van en tot mee." }, { status: 422 });
        }
        const sinds = Math.floor(van / 1000);
        const tot_s = Math.floor(tot / 1000);
        const na = q.get("na") || "";
        if (na && !/^[A-Za-z0-9_=.+\/-]{1,400}$/.test(na)) {
          return Response.json({ fout: "Dit is geen geldige pagina." }, { status: 422 });
        }
        const after = na ? `&after=${encodeURIComponent(na)}` : "";
        const codes = [];
        const merk = (j) => { const c = foutcode(j); if (c) codes.push(c); };

        let lijst;
        let meer = false;
        let volgende = null;
        if (bron === "instagram") {
          const velden = "id,caption,media_type,media_product_type,permalink,timestamp,thumbnail_url,media_url,like_count,comments_count";
          const a = await haal(`/${id}/media?fields=${velden}&since=${sinds}&until=${tot_s}&limit=20${after}`, env);
          if (!a.ok) return Response.json({ fout: "De koppeling gaf een fout: " + a.status + ".", status: a.status, meta: foutcode(a.json) });
          volgende = a.json?.paging?.next ? (a.json?.paging?.cursors?.after ?? null) : null; meer = Boolean(volgende);
          lijst = await Promise.all((a.json?.data || []).map(async (m) => {
            let ins = await haal(`/${m.id}/insights?metric=reach,views,saved,shares`, env);
            if (!ins.ok) { merk(ins.json); ins = await haal(`/${m.id}/insights?metric=reach,saved,shares`, env); }
            if (!ins.ok) merk(ins.json);
            const w = {};
            for (const d of ins.json?.data || []) w[d.name] = d.values?.[0]?.value ?? null;
            return {
              bron, account: id, id: m.id,
              type: m.media_product_type === "REELS" || m.media_type === "VIDEO" ? "Video" : "Foto",
              titel: (m.caption || "").split("\n")[0].slice(0, 90),
              datum: m.timestamp, link: m.permalink,
              plaatje: m.thumbnail_url || m.media_url || null,
              bereik: w.reach ?? null, weergaven: w.views ?? null,
              likes: m.like_count ?? null, reacties: m.comments_count ?? null,
              opgeslagen: w.saved ?? null, gedeeld: w.shares ?? null,
            };
          }));
        } else {
          const velden = "id,message,created_time,permalink_url,full_picture,reactions.summary(true).limit(0),comments.summary(true).limit(0),shares";
          const pt = await haal(`/${id}?fields=access_token`, env);
          const pagina = pt.json?.access_token || null;
          if (!pagina) { merk(pt.json); }
          const a = await haal(`/${id}/posts?fields=${encodeURIComponent(velden)}&since=${sinds}&until=${tot_s}&limit=20${after}`, env, pagina);
          if (!a.ok) return Response.json({ fout: "De koppeling gaf een fout: " + a.status + ".", status: a.status, meta: foutcode(a.json) });
          volgende = a.json?.paging?.next ? (a.json?.paging?.cursors?.after ?? null) : null; meer = Boolean(volgende);
          lijst = await Promise.all((a.json?.data || []).map(async (m) => {
            const ins = await haal(`/${m.id}/insights?metric=post_total_media_view_unique,post_media_view`, env, pagina);
            if (!ins.ok) merk(ins.json);
            const w = {};
            for (const d of ins.json?.data || []) w[d.name] = d.values?.[0]?.value ?? null;
            return {
              bron, account: id, id: m.id, type: "Foto",
              titel: (m.message || "").split("\n")[0].slice(0, 90),
              datum: m.created_time, link: m.permalink_url, plaatje: m.full_picture || null,
              bereik: w.post_total_media_view_unique ?? null, weergaven: w.post_media_view ?? null,
              likes: m.reactions?.summary?.total_count ?? null, reacties: m.comments?.summary?.total_count ?? null,
              opgeslagen: null, gedeeld: m.shares?.count ?? null,
            };
          }));
        }
        return Response.json({ posts: lijst, meer, volgende, metaFouten: codes.slice(0, 5) });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/volgers?account=<instagram-id>: nieuwe volgers per dag. Meta geeft alleen de laatste
    // 29 dagen; wat de kluis (env.KLUIS) eerder bewaarde komt erbij. Dit leest alleen, het bewaart niets.
    if (rest[0] === "volgers") {
      try {
        const id = new URL(request.url).searchParams.get("account") || "";
        if (!/^\d{5,25}$/.test(id)) return Response.json({ fout: "Geef een account mee." }, { status: 422 });
        const vers = await volgersVanMeta(id, env);
        const bewaard = await leesKluis(env, id);
        if (!vers.ok && !Object.keys(bewaard).length) return Response.json(vers.fout);
        const samen = { ...bewaard, ...vers.dagen };
        const dagen = Object.keys(samen).sort().map((d) => ({ datum: d, waarde: samen[d] }));
        return Response.json({ dagen, bewaard: Object.keys(bewaard).length, kluis: Boolean(env.KLUIS) });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/profiel?account=<instagram-id>&van=YYYY-MM-DD&tot=YYYY-MM-DD: profielbezoeken en
    // tikken op de link in het profiel, voor die periode (de laatste 30 dagen). Alleen getallen.
    if (rest[0] === "profiel") {
      try {
        const q = new URL(request.url).searchParams;
        const id = q.get("account") || "";
        const van = Date.parse(`${q.get("van")}T00:00:00Z`);
        const tot = Date.parse(`${q.get("tot")}T00:00:00Z`);
        if (!/^\d{5,25}$/.test(id) || !(van > 0) || !(tot > van)) return Response.json({ fout: "Geef account, van en tot mee." }, { status: 422 });
        const waarden = {};
        const codes = [];
        for (const m of ["profile_views", "website_clicks"]) {
          const a = await haal(`/${id}/insights?metric=${m}&period=day&metric_type=total_value&since=${Math.floor(van / 1000)}&until=${Math.floor(tot / 1000)}`, env);
          if (!a.ok) { codes.push(foutcode(a.json)); waarden[m] = null; continue; }
          const v = a.json?.data?.[0]?.total_value?.value;
          waarden[m] = Number.isFinite(v) ? v : null;
        }
        return Response.json({ waarden, metaFouten: codes.filter(Boolean).slice(0, 4) });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/profieldagen?account=<instagram-id>: profielbezoeken en tikken op de link per dag, de
    // laatste 9 dagen. Alleen om te controleren (zichtbaar in het controleblok). Alleen getallen.
    if (rest[0] === "profieldagen") {
      try {
        const id = new URL(request.url).searchParams.get("account") || "";
        if (!/^\d{5,25}$/.test(id)) return Response.json({ fout: "Geef een account mee." }, { status: 422 });
        const nu = new Date();
        const midden = Date.UTC(nu.getUTCFullYear(), nu.getUTCMonth(), nu.getUTCDate());
        const dagen = [];
        for (let i = 9; i >= 1; i--) {
          const begin = midden - i * 86400000;
          const rij = { datum: new Date(begin).toISOString().slice(0, 10) };
          for (const m of ["profile_views", "website_clicks"]) {
            const a = await haal(`/${id}/insights?metric=${m}&period=day&metric_type=total_value&since=${begin / 1000}&until=${(begin + 86400000) / 1000}`, env);
            const v = a.json?.data?.[0]?.total_value?.value;
            rij[m] = a.ok && Number.isFinite(v) ? v : null;
          }
          dagen.push(rij);
        }
        return Response.json({ dagen });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/actief?account=<instagram-id>: hoeveel volgers er per uur van de dag online zijn,
    // per dag over de laatste dagen (Meta geeft tot ongeveer 30 dagen). Alleen getallen.
    if (rest[0] === "actief") {
      try {
        const id = new URL(request.url).searchParams.get("account") || "";
        if (!/^\d{5,25}$/.test(id)) return Response.json({ fout: "Geef een account mee." }, { status: 422 });
        const a = await haal(`/${id}/insights?metric=online_followers&period=lifetime`, env);
        if (!a.ok) return Response.json({ fout: "De koppeling gaf een fout: " + a.status + ".", status: a.status, meta: foutcode(a.json) });
        const dagen = (a.json?.data?.[0]?.values || []).map((w) => {
          const uren = [];
          for (let h = 0; h < 24; h++) uren.push(Number.isFinite(w.value?.[String(h)]) ? w.value[String(h)] : null);
          return { datum: String(w.end_time || "").slice(0, 10), uren };
        });
        const d0 = a.json?.data?.[0], v0 = d0?.values?.[0];
        const vorm = "data[0]:" + Object.keys(d0 || {}).join("/") + " ; waarde-sleutels:" + Object.keys(v0 || {}).join("/") + " ; value:" + (v0 && typeof v0.value) + " [" + Object.keys(v0?.value || {}).slice(0, 8).join(",") + "]";
        return Response.json({ dagen, vorm: vorm.slice(0, 300) });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/doelgroep?account=<instagram-id>: verdeling van de volgers naar leeftijd en geslacht
    // (stand van nu, geen periode; Meta geeft dit voor accounts vanaf 100 volgers). Alleen getallen.
    if (rest[0] === "doelgroep") {
      try {
        const id = new URL(request.url).searchParams.get("account") || "";
        if (!/^\d{5,25}$/.test(id)) return Response.json({ fout: "Geef een account mee." }, { status: 422 });
        const codes = [];
        const vraag = async (breakdown) => {
          const a = await haal(`/${id}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=${breakdown}`, env);
          if (!a.ok) { codes.push(foutcode(a.json)); return []; }
          return (a.json?.data?.[0]?.total_value?.breakdowns?.[0]?.results || []).map((r) => ({
            naam: String(r.dimension_values?.[0] ?? "").slice(0, 20),
            waarde: Number.isFinite(r.value) ? r.value : null,
          }));
        };
        const leeftijd = await vraag("age");
        const geslacht = await vraag("gender");
        return Response.json({ leeftijd, geslacht, metaFouten: codes.filter(Boolean).slice(0, 4) });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/bereik?account=<instagram-id>&van=YYYY-MM-DD&tot=YYYY-MM-DD: bereikte accounts, accounts
    // met interactie en het bereik gesplitst naar volgers en niet-volgers (de laatste 30 dagen). Alleen getallen.
    if (rest[0] === "bereik") {
      try {
        const q = new URL(request.url).searchParams;
        const id = q.get("account") || "";
        const van = Date.parse(`${q.get("van")}T00:00:00Z`);
        const tot = Date.parse(`${q.get("tot")}T00:00:00Z`);
        if (!/^\d{5,25}$/.test(id) || !(van > 0) || !(tot > van)) return Response.json({ fout: "Geef account, van en tot mee." }, { status: 422 });
        const bereik = `since=${Math.floor(van / 1000)}&until=${Math.floor(tot / 1000)}`;
        const vraag = async (m, extra = "") => {
          const a = await haal(`/${id}/insights?metric=${m}&period=day&metric_type=total_value${extra}&${bereik}`, env);
          return { ok: a.ok, tv: a.json?.data?.[0]?.total_value, meta: a.ok ? null : foutcode(a.json) };
        };
        const getal = (v) => (Number.isFinite(v) ? v : null);
        const r = await vraag("reach");
        const e = await vraag("accounts_engaged");
        const s = await vraag("reach", "&breakdown=follow_type");
        const delen = {};
        for (const x of s.tv?.breakdowns?.[0]?.results || []) delen[String(x.dimension_values?.[0] ?? "")] = getal(x.value);
        return Response.json({
          bereikt: getal(r.tv?.value),
          interactie: getal(e.tv?.value),
          volgers: delen.FOLLOWER ?? null,
          nietVolgers: delen.NON_FOLLOWER ?? null,
          metaFouten: [r.meta, e.meta, s.meta].filter(Boolean),
        });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/proef?account=<instagram-id>&van=YYYY-MM-DD&tot=YYYY-MM-DD: een paar andere cijfers van
    // Meta, alleen om te vergelijken met Instagram Insights (zichtbaar in het controleblok). Alleen getallen.
    if (rest[0] === "proef") {
      try {
        const q = new URL(request.url).searchParams;
        const id = q.get("account") || "";
        const van = Date.parse(`${q.get("van")}T00:00:00Z`);
        const tot = Date.parse(`${q.get("tot")}T00:00:00Z`);
        if (!/^\d{5,25}$/.test(id) || !(van > 0) || !(tot > van)) return Response.json({ fout: "Geef account, van en tot mee." }, { status: 422 });
        const bereik = `since=${Math.floor(van / 1000)}&until=${Math.floor(tot / 1000)}`;
        const lijst = [
          ["profile_links_taps", "&breakdown=contact_button_type"],
          ["reach", ""],
          ["reach", "&breakdown=follow_type"],
          ["accounts_engaged", ""],
          ["total_interactions", ""],
          ["profile_views", "&breakdown=follow_type"],
        ];
        const uit = [];
        for (const [m, extra] of lijst) {
          const a = await haal(`/${id}/insights?metric=${m}&period=day&metric_type=total_value${extra}&${bereik}`, env);
          const tv = a.json?.data?.[0]?.total_value;
          uit.push({
            metric: m + (extra ? "+" + extra.split("=")[1] : ""),
            ok: a.ok,
            waarde: Number.isFinite(tv?.value) ? tv.value : null,
            delen: (tv?.breakdowns?.[0]?.results || []).map((r) => ({ naam: String(r.dimension_values?.[0] ?? "").slice(0, 40), waarde: Number.isFinite(r.value) ? r.value : null })),
            meta: a.ok ? null : foutcode(a.json),
          });
        }
        return Response.json({ uit });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // /tools/api/meta/ontvolgd?account=<instagram-id>&van=YYYY-MM-DD&tot=YYYY-MM-DD: hoeveel accounts
    // volgden en ontvolgden in die periode (de laatste 30 dagen). We geven door wat Meta noemt en telt.
    if (rest[0] === "ontvolgd") {
      try {
        const q = new URL(request.url).searchParams;
        const id = q.get("account") || "";
        const van = Date.parse(`${q.get("van")}T00:00:00Z`);
        const tot = Date.parse(`${q.get("tot")}T00:00:00Z`);
        if (!/^\d{5,25}$/.test(id) || !(van > 0) || !(tot > van)) return Response.json({ fout: "Geef account, van en tot mee." }, { status: 422 });
        const a = await haal(`/${id}/insights?metric=follows_and_unfollows&period=day&metric_type=total_value&breakdown=follow_type&since=${Math.floor(van / 1000)}&until=${Math.floor(tot / 1000)}`, env);
        if (!a.ok) return Response.json({ fout: "De koppeling gaf een fout: " + a.status + ".", status: a.status, meta: foutcode(a.json) });
        const tv = a.json?.data?.[0]?.total_value;
        const delen = (tv?.breakdowns?.[0]?.results || []).map((r) => ({
          naam: String(r.dimension_values?.[0] ?? "").slice(0, 40),
          waarde: Number.isFinite(r.value) ? r.value : null,
        }));
        return Response.json({ totaal: Number.isFinite(tv?.value) ? tv.value : null, delen });
      } catch (e) {
        return Response.json({ fout: "Er ging iets mis bij het ophalen.", status: 502, soort: String(e?.name || "fout").slice(0, 40) });
      }
    }

    // POST /tools/api/meta/bewaar: schrijft de nieuwe volgers per dag van alle Instagram-accounts in de
    // kluis. Alleen getallen. De pagina doet dit bij elk bezoek, en de showroom ook elke nacht.
    if (rest[0] === "bewaar") {
      if (request.method !== "POST") return Response.json({ fout: "Gebruik POST." }, { status: 405 });
      return Response.json(await bewaarVolgers(env));
    }

    // /tools/api/meta/plaatje?url=<adres van het plaatje>: haalt een plaatje van Instagram of Facebook op
    // en geeft het als tekst door (een data-adres), zodat de browser het niet zelf bij Meta hoeft te halen.
    // Alleen adressen van de plaatjesservers van Meta zijn toegestaan; de sleutel gaat hier niet mee.
    if (rest[0] === "plaatje") {
      try {
        const u = new URL(new URL(request.url).searchParams.get("url") || "");
        const goed = u.protocol === "https:" &&
          (u.hostname.endsWith(".cdninstagram.com") || u.hostname.endsWith(".fbcdn.net"));
        if (!goed) return Response.json({ fout: "Geen geldig plaatje." }, { status: 422 });
        const r = await fetch(u.toString(), { headers: { Accept: "image/*" }, redirect: "manual" });
        const soort = (r.headers.get("Content-Type") || "").split(";")[0].trim();
        if (!r.ok || !soort.startsWith("image/")) return Response.json({ plaatje: null, status: r.status, soort: soort.slice(0, 40) });
        const buf = new Uint8Array(await r.arrayBuffer());
        if (buf.length > 1500000) return Response.json({ plaatje: null, status: "te groot", grootte: buf.length });
        let s = "";
        for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return Response.json({ plaatje: `data:${soort};base64,${btoa(s)}` });
      } catch {
        return Response.json({ plaatje: null });
      }
    }

    return Response.json({ fout: "Dit onderdeel bestaat niet." }, { status: 404 });
  },
};
