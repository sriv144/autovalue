CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS prospects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL DEFAULT 'apify',
  source_key TEXT,
  business_name TEXT NOT NULL,
  category TEXT,
  city TEXT,
  region TEXT,
  country TEXT,
  website_url TEXT,
  public_email TEXT,
  phone TEXT,
  address TEXT,
  rating NUMERIC(3,2),
  review_count INTEGER,
  raw_profile JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (source, source_key)
);

CREATE INDEX IF NOT EXISTS idx_prospects_status ON prospects(status);
CREATE INDEX IF NOT EXISTS idx_prospects_category_city ON prospects(category, city);

CREATE TABLE IF NOT EXISTS opportunity_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  automation_score INTEGER NOT NULL CHECK (automation_score BETWEEN 0 AND 100),
  budget_score INTEGER NOT NULL CHECK (budget_score BETWEEN 0 AND 100),
  urgency_score INTEGER NOT NULL CHECK (urgency_score BETWEEN 0 AND 100),
  personalization_score INTEGER NOT NULL CHECK (personalization_score BETWEEN 0 AND 100),
  confidence_score INTEGER NOT NULL CHECK (confidence_score BETWEEN 0 AND 100),
  recommended_offer TEXT NOT NULL,
  audit_markdown TEXT NOT NULL,
  pain_points JSONB NOT NULL DEFAULT '[]'::jsonb,
  automation_ideas JSONB NOT NULL DEFAULT '[]'::jsonb,
  evidence JSONB NOT NULL DEFAULT '[]'::jsonb,
  model_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audits_prospect ON opportunity_audits(prospect_id);
CREATE INDEX IF NOT EXISTS idx_audits_score ON opportunity_audits(confidence_score DESC, automation_score DESC);

CREATE TABLE IF NOT EXISTS outreach_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  audit_id UUID REFERENCES opportunity_audits(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  provider_message_id TEXT,
  approved_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_outreach_status ON outreach_drafts(status);

CREATE TABLE IF NOT EXISTS pitch_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id UUID NOT NULL REFERENCES prospects(id) ON DELETE CASCADE,
  audit_id UUID REFERENCES opportunity_audits(id) ON DELETE SET NULL,
  outreach_draft_id UUID REFERENCES outreach_drafts(id) ON DELETE SET NULL,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  html TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pitch_pages_prospect ON pitch_pages(prospect_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS prospects_set_updated_at ON prospects;
CREATE TRIGGER prospects_set_updated_at
BEFORE UPDATE ON prospects
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS outreach_set_updated_at ON outreach_drafts;
CREATE TRIGGER outreach_set_updated_at
BEFORE UPDATE ON outreach_drafts
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS pitch_pages_set_updated_at ON pitch_pages;
CREATE TRIGGER pitch_pages_set_updated_at
BEFORE UPDATE ON pitch_pages
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
