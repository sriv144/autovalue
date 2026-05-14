import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";

const { Pool } = pg;
const outDir = path.resolve("dist");
const publicBaseUrl = (process.env.PUBLIC_BASE_URL || "").replace(/\/$/, "");

const pool = new Pool({
  host: process.env.POSTGRES_HOST || "postgres",
  port: Number(process.env.POSTGRES_PORT || 5432),
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function shell(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { --ink:#111714; --muted:#5c665f; --line:#dfe6df; --paper:#fbfcfa; --soft:#f3f7f2; --green:#0f6d52; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, Arial, sans-serif; color:var(--ink); background:var(--paper); }
    .wrap { width:min(980px, calc(100% - 32px)); margin:0 auto; }
    header { border-bottom:1px solid var(--line); background:rgba(251,252,250,.94); position:sticky; top:0; backdrop-filter:blur(12px); }
    nav { min-height:64px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
    .brand { font-weight:780; }
    main { padding:48px 0 72px; }
    h1 { font-size:clamp(38px, 6vw, 70px); line-height:.96; margin:0 0 20px; letter-spacing:0; }
    p { color:var(--muted); line-height:1.65; }
    ul { list-style:none; padding:0; margin:28px 0 0; display:grid; gap:14px; }
    li { background:white; border:1px solid var(--line); border-radius:8px; padding:20px; }
    a { color:inherit; text-decoration:none; }
    a:hover { color:var(--green); }
    .summary { margin:8px 0 0; }
  </style>
</head>
<body>${body}</body>
</html>`;
}

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(path.join(outDir, "p"), { recursive: true });

const { rows } = await pool.query(`
  select slug, title, summary, html
  from pitch_pages
  order by updated_at desc
`);

for (const row of rows) {
  const publicPageUrl = publicBaseUrl ? `${publicBaseUrl}/p/${row.slug}.html` : "";
  const html = publicPageUrl
    ? row.html
        .replaceAll(`http://127.0.0.1:8080/p/${row.slug}`, publicPageUrl)
        .replaceAll(`http://localhost:8080/p/${row.slug}`, publicPageUrl)
    : row.html;
  await fs.writeFile(path.join(outDir, "p", `${row.slug}.html`), html, "utf8");
}

const items = rows.map((row) => `
  <li>
    <a href="./p/${escapeHtml(row.slug)}.html"><strong>${escapeHtml(row.title)}</strong></a>
    <p class="summary">${escapeHtml(row.summary)}</p>
  </li>`).join("");

await fs.writeFile(path.join(outDir, "index.html"), shell("Autovalue Case Studies", `
  <header><nav class="wrap"><div class="brand">Autovalue Case Studies</div><div>${rows.length} pages</div></nav></header>
  <main class="wrap">
    <h1>Generated business case studies</h1>
    <p>Public static exports of the n8n-generated pitch pages. Each page turns an automation audit into a buyer-facing case study with recommendations and impact math.</p>
    <ul>${items || "<li>No pitch pages exported yet.</li>"}</ul>
  </main>
`), "utf8");

await fs.writeFile(path.join(outDir, ".nojekyll"), "", "utf8");
console.log(`Exported ${rows.length} static pages to ${outDir}`);
await pool.end();
