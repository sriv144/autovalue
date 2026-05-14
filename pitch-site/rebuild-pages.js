import pg from "pg";
import { buildCaseStudyPage } from "./case-study-template.js";

const { Pool } = pg;
const pool = new Pool({
  host: process.env.POSTGRES_HOST || "postgres",
  port: Number(process.env.POSTGRES_PORT || 5432),
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

const { rows } = await pool.query(`
  select
    p.*,
    to_jsonb(a.*) as audit,
    to_jsonb(d.*) as draft
  from outreach_drafts d
  join opportunity_audits a on a.id = d.audit_id
  join prospects p on p.id = d.prospect_id
  where d.status = 'draft'
  order by d.created_at desc
`);

for (const row of rows) {
  const { audit, draft, ...prospect } = row;
  const page = buildCaseStudyPage({ prospect, audit, draft });
  await pool.query(`
    insert into pitch_pages (prospect_id, audit_id, outreach_draft_id, slug, title, summary, html)
    values ($1, $2, $3, $4, $5, $6, $7)
    on conflict (slug) do update set
      audit_id = excluded.audit_id,
      outreach_draft_id = excluded.outreach_draft_id,
      title = excluded.title,
      summary = excluded.summary,
      html = excluded.html
  `, [prospect.id, audit.id, draft.id, page.slug, page.title, page.summary, page.html]);
  console.log(`rebuilt ${page.pageUrl}`);
}

await pool.end();
