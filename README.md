# AI Opportunity Radar + Outreach Agent

An n8n-powered local stack for discovering businesses, researching automation opportunities, scoring prospects, generating a 1-page AI Opportunity Audit, and creating human-approved outreach drafts.

## What This Implements

- Local n8n + Postgres via Docker Compose.
- A prospect/audit/outreach database schema.
- Importable n8n workflow blueprints for:
  - market discovery
  - research and scoring
  - audit and outreach draft generation
  - approval-ready draft storage
- Draft-first safety posture. Sending is intentionally not enabled in v1.

## Quick Start

1. Copy the environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Edit `.env` and set at minimum:

   - `N8N_ENCRYPTION_KEY`
   - `POSTGRES_PASSWORD`
   - `APIFY_API_TOKEN`
   - `APIFY_GOOGLE_MAPS_TASK_ID`
   - `NVIDIA_API_KEY`

3. Start the stack:

   ```powershell
   docker compose up -d
   ```

4. Open n8n:

   [http://localhost:5678](http://localhost:5678)

5. Import the workflow:

   ```powershell
   docker compose exec n8n n8n import:workflow --input=/workflows/ai-opportunity-radar-v1.json
   ```

6. In n8n, create credentials for:

   - Postgres: host `postgres`, database/user from `.env`, password from `.env`
   - Gmail, if you want draft creation inside Gmail later
   - NVIDIA NIM/Nemotron key through `.env`

7. Open the imported workflow, connect credentials where prompted, and run it manually with one category/city before enabling the schedule.

## Apify Setup

Create an Apify actor task that searches Google Maps or business directories. The imported workflow expects the task to return items similar to:

```json
{
  "title": "Example Dental",
  "categoryName": "Dentist",
  "city": "Austin",
  "state": "TX",
  "countryCode": "US",
  "website": "https://example.com",
  "phone": "+1...",
  "address": "123 Main St",
  "totalScore": 4.7,
  "reviewsCount": 120,
  "placeId": "..."
}
```

If your Apify actor uses different field names, update the `Normalize Businesses` Code node.

## Safety Defaults

- The workflow stores outreach as `draft` rows in Postgres.
- It does not send emails automatically.
- The scoring node rejects low-confidence prospects.
- API keys live in `.env`, not workflow JSON.

## Autonomy Ladder

1. v1: generate audits and outreach drafts only.
2. v1.5: create Gmail drafts after human review.
3. v2: send only manually approved messages.
4. v3: auto-send high-confidence leads with daily limits, bounce monitoring, and unsubscribe handling.

## Useful Commands

```powershell
docker compose pull
docker compose up -d
docker compose logs -f n8n
docker compose exec postgres psql -U autovalue -d autovalue -c "select status, count(*) from prospects group by status;"
docker compose down
```
