-- ============================================================
-- NotoConnect — Supabase Schema
-- Kwahlelwa Group | Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── SITES TABLE ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sites (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  area_name                 TEXT NOT NULL,
  municipality              TEXT NOT NULL,

  -- Connectivity Pre-Check
  fibre_status              TEXT NOT NULL CHECK (fibre_status IN ('WIDESPREAD', 'LIMITED', 'NONE')),
  mobile_status             TEXT NOT NULL CHECK (mobile_status IN ('STRONG_LTE_5G', 'MODERATE_LTE', 'WEAK')),
  wifi_resellers            BOOLEAN NOT NULL DEFAULT FALSE,
  data_expensive            BOOLEAN NOT NULL DEFAULT FALSE,

  -- Auto classification
  connectivity_classification TEXT NOT NULL CHECK (
    connectivity_classification IN ('UNDERSERVED', 'SEMI_SERVED', 'SATURATED')
  ),

  -- Household threshold
  household_range           TEXT NOT NULL CHECK (household_range IN ('0-1000', '1000-3000', '3000+')),

  -- Saturated gate
  saturated_justification   TEXT,
  proceed_despite_saturated BOOLEAN DEFAULT FALSE,

  -- Pipeline status
  status                    TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'REJECTED')),

  -- Audit
  created_by                TEXT,
  created_at                TIMESTAMPTZ DEFAULT NOW(),
  updated_at                TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER sites_updated_at
  BEFORE UPDATE ON sites
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── RLS POLICIES ─────────────────────────────────────────────
-- Enable Row Level Security
ALTER TABLE sites ENABLE ROW LEVEL SECURITY;

-- Allow all operations for anon (tighten when you add auth)
CREATE POLICY "Allow all for anon" ON sites
  FOR ALL USING (true) WITH CHECK (true);

-- ── INDEXES ──────────────────────────────────────────────────
CREATE INDEX idx_sites_classification ON sites (connectivity_classification);
CREATE INDEX idx_sites_municipality ON sites (municipality);
CREATE INDEX idx_sites_status ON sites (status);
CREATE INDEX idx_sites_created_at ON sites (created_at DESC);

-- ── USEFUL VIEWS ─────────────────────────────────────────────
CREATE OR REPLACE VIEW pipeline_summary AS
SELECT
  connectivity_classification,
  household_range,
  COUNT(*) AS site_count
FROM sites
WHERE status = 'ACTIVE'
GROUP BY connectivity_classification, household_range
ORDER BY connectivity_classification;
