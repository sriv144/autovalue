# Architecture

## Pipeline

```mermaid
flowchart LR
  A[Scheduled or manual run] --> B[Build city/category searches]
  B --> C[Apify discovery task]
  C --> D[Normalize and dedupe businesses]
  D --> E[Upsert prospects in Postgres]
  E --> F[Fetch website/review snippets]
  F --> G[AI audit and scoring]
  G --> H{Accept?}
  H -- no --> I[Mark rejected]
  H -- yes --> J[Store audit]
  J --> K[Store outreach draft]
  K --> L[Human approval queue]
```

## Data Model

- `prospects`: one row per discovered business.
- `opportunity_audits`: AI-generated audit, scores, evidence, and recommended first offer.
- `outreach_drafts`: subject/body and lifecycle status.

## n8n Notes

The importable workflow is intentionally conservative:

- It uses environment variables for API keys.
- It stores drafts instead of sending emails.
- It is designed to be run manually before enabling a schedule.
- Provider-specific nodes may need credentials reattached after import because n8n does not export secrets.

## First Vertical

Start with local services because the audit evidence is easy to gather:

- website has no booking flow
- contact form is weak or missing
- review complaints mention response time, scheduling, or follow-up
- business has enough review volume to justify revenue impact
- service value is high enough to support paid automation work

## SaaS Expansion

For B2B SaaS, keep the same database and audit output but change discovery and scoring:

- discovery: product directories, LinkedIn, review sites, job posts
- pain signals: support volume, feature complaints, onboarding friction, sales hiring
- offers: support concierge, trial activation agent, churn-risk monitor, sales qualification agent
