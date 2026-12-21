# oabdellatif-site

Static portfolio site (plain HTML, CSS and JS, no build step). Imported from the Netlify deploy `oabdellatif-site.zip`.

- Host: Cloudflare Workers static assets (`wrangler.jsonc`). Deploy command: `npx wrangler deploy`. Build command: none.
- `_redirects` and `_headers` are read by Cloudflare as well as Netlify.

## Tracked links

`worker.js` logs visits to `/p/<code>` (and `/p/<code>/<page>`) in a Durable Object, then redirects to the page. Codes are random; which firm owns a code lives only in the private application dashboard. `/p-stats` returns recent visits as JSON (no IPs stored). Everything else is served straight from the static files.
