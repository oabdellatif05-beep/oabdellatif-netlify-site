// Link tracking for CV and outreach links.
//
// A CV sent to a firm carries links like  https://oabdellatif.com/p/k3x9pq
// or, for a project page,                 https://oabdellatif.com/p/k3x9pq/work/ramhan-island/
// The visit is logged against the code, then the visitor is sent to the real page.
//
// Codes are random and meaningless on their own: which firm a code belongs to is kept
// only in Omar's private dashboard, so the public stats endpoint reveals nothing.
// No IP addresses are stored.
//
// Everything else on the site is served straight from the static assets (run_worker_first
// in wrangler.jsonc only routes /p/* and /p-stats to this script).

import { DurableObject } from "cloudflare:workers";

const CODE = /^[a-z0-9]{4,12}$/;

// Link checkers, previewers and security scanners: their visits are logged but flagged,
// so a mail scanner opening the link is not mistaken for a person.
const BOT_UA = /bot|crawl|spider|preview|scan|safelinks|microsoft office|outlook|python|curl|wget|go-http|java\/|okhttp|headless|axios|node-fetch|slack|whatsapp|telegram|facebookexternalhit|skype|discord|proofpoint|mimecast|barracuda|zscaler/i;
const DATACENTER_ORG = /microsoft|amazon|google|digitalocean|ovh|hetzner|linode|akamai|oracle|alibaba|proofpoint|mimecast|barracuda|zscaler|cloudflare|fastly|leaseweb|choopa|vultr/i;

export class LinkLog extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS hits (
      ts TEXT, code TEXT, path TEXT, country TEXT, city TEXT, region TEXT,
      org TEXT, ua TEXT, likely_bot INTEGER, referer TEXT)`);
  }
  log(h) {
    this.sql.exec(
      "INSERT INTO hits VALUES (?,?,?,?,?,?,?,?,?,?)",
      h.ts, h.code, h.path, h.country, h.city, h.region, h.org, h.ua, h.likely_bot, h.referer
    );
  }
  stats(since) {
    return this.sql
      .exec("SELECT * FROM hits WHERE ts >= ? ORDER BY ts DESC LIMIT 2000", since || "")
      .toArray();
  }
}

function clip(s, n) {
  return (s || "").slice(0, n);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Recent visits as JSON, read by Claude and copied into the private dashboard.
    if (url.pathname === "/p-stats" || url.pathname === "/p-stats/") {
      const stub = env.LINKLOG.get(env.LINKLOG.idFromName("main"));
      const rows = await stub.stats(url.searchParams.get("since"));
      return new Response(JSON.stringify({ count: rows.length, hits: rows }, null, 1), {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": "no-store",
          "x-robots-tag": "noindex",
        },
      });
    }

    // /p/<code>  or  /p/<code>/<any site path>
    const m = url.pathname.match(/^\/p\/([^/]+)(\/.*)?$/);
    if (!m || !CODE.test(m[1].toLowerCase())) {
      return Response.redirect(new URL("/", url).toString(), 302);
    }
    const code = m[1].toLowerCase();
    let target = m[2] && m[2] !== "/" ? m[2] : "/";
    if (target.startsWith("//")) target = "/"; // never redirect off the site

    const cf = request.cf || {};
    const ua = request.headers.get("user-agent") || "";
    const org = cf.asOrganization || "";
    const hit = {
      ts: new Date().toISOString(),
      code,
      path: clip(target, 200),
      country: cf.country || "",
      city: cf.city || "",
      region: cf.region || "",
      org: clip(org, 120),
      ua: clip(ua, 300),
      likely_bot: BOT_UA.test(ua) || DATACENTER_ORG.test(org) || !ua ? 1 : 0,
      referer: clip((request.headers.get("referer") || "").replace(/[?#].*$/, ""), 200),
    };
    if (request.method === "GET") {
      const stub = env.LINKLOG.get(env.LINKLOG.idFromName("main"));
      ctx.waitUntil(stub.log(hit));
    }

    const dest = new URL(target + url.search, url);
    return new Response(null, {
      status: 302,
      headers: { location: dest.toString(), "cache-control": "no-store", "x-robots-tag": "noindex" },
    });
  },
};
