/*
  # Lead Distribution System Schema

  ## Overview
  Full-stack lead distribution system with fair round-robin assignment.

  ## Tables

  ### providers
  - id (int, primary key, 1-based)
  - name (text)
  - email (text)
  - monthly_quota (int, default 10)
  - active (bool)
  - created_at

  ### services
  - id (int, primary key)
  - name (text)
  - description (text)

  ### leads
  - id (uuid, primary key)
  - name, email, phone, address (contact info)
  - service_id (FK -> services)
  - status (enum: pending, assigned, completed)
  - idempotency_key (unique, for webhook deduplication)
  - created_at

  ### lead_assignments
  - id (uuid)
  - lead_id (FK -> leads)
  - provider_id (FK -> providers)
  - assigned_at
  - UNIQUE(lead_id, provider_id)

  ### round_robin_state
  - id (int, always 1 - singleton)
  - last_provider_index (int) — tracks fair round-robin pointer

  ## Business Logic
  - Each lead assigned to exactly 3 providers
  - Service 1 always gets Provider 1
  - Service 2 always gets Provider 5
  - Service 3 always gets Provider 1 and Provider 4
  - Remaining slots filled by round-robin
  - Monthly quota = 10 per provider
  - Duplicate prevention: unique(phone, service_id) on leads

  ## Security
  - RLS enabled on all tables
*/

-- Providers table
CREATE TABLE IF NOT EXISTS providers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  monthly_quota INTEGER NOT NULL DEFAULT 10,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE providers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Providers readable by all authenticated"
  ON providers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Providers readable anonymously"
  ON providers FOR SELECT
  TO anon
  USING (true);

-- Services table
CREATE TABLE IF NOT EXISTS services (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Services readable by authenticated"
  ON services FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Services readable anonymously"
  ON services FOR SELECT
  TO anon
  USING (true);

-- Leads table
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  service_id INTEGER NOT NULL REFERENCES services(id),
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('pending', 'assigned', 'completed')),
  idempotency_key TEXT UNIQUE,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS leads_phone_service_unique ON leads(phone, service_id);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Leads insertable anonymously"
  ON leads FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Leads insertable by authenticated"
  ON leads FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Leads readable by authenticated"
  ON leads FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Leads readable anonymously"
  ON leads FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Leads updatable by authenticated"
  ON leads FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Lead assignments table
CREATE TABLE IF NOT EXISTS lead_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  provider_id INTEGER NOT NULL REFERENCES providers(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(lead_id, provider_id)
);

ALTER TABLE lead_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Assignments insertable anonymously"
  ON lead_assignments FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Assignments insertable by authenticated"
  ON lead_assignments FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Assignments readable by authenticated"
  ON lead_assignments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Assignments readable anonymously"
  ON lead_assignments FOR SELECT
  TO anon
  USING (true);

-- Round-robin state (singleton row)
CREATE TABLE IF NOT EXISTS round_robin_state (
  id INTEGER PRIMARY KEY DEFAULT 1,
  last_provider_index INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT singleton CHECK (id = 1)
);

ALTER TABLE round_robin_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "RR state readable anonymously"
  ON round_robin_state FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "RR state readable by authenticated"
  ON round_robin_state FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "RR state updatable anonymously"
  ON round_robin_state FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);

CREATE POLICY "RR state updatable by authenticated"
  ON round_robin_state FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "RR state insertable anonymously"
  ON round_robin_state FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "RR state insertable by authenticated"
  ON round_robin_state FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Seed providers (1-8)
INSERT INTO providers (id, name, email, monthly_quota, active) VALUES
  (1, 'Provider 1', 'provider1@example.com', 10, true),
  (2, 'Provider 2', 'provider2@example.com', 10, true),
  (3, 'Provider 3', 'provider3@example.com', 10, true),
  (4, 'Provider 4', 'provider4@example.com', 10, true),
  (5, 'Provider 5', 'provider5@example.com', 10, true),
  (6, 'Provider 6', 'provider6@example.com', 10, true),
  (7, 'Provider 7', 'provider7@example.com', 10, true),
  (8, 'Provider 8', 'provider8@example.com', 10, true)
ON CONFLICT (id) DO NOTHING;

-- Seed services (1-3)
INSERT INTO services (id, name, description) VALUES
  (1, 'Plumbing', 'Plumbing installation and repair services'),
  (2, 'Electrical', 'Electrical wiring and fixture services'),
  (3, 'HVAC', 'Heating, ventilation, and air conditioning services')
ON CONFLICT (id) DO NOTHING;

-- Initialize round-robin state
INSERT INTO round_robin_state (id, last_provider_index) VALUES (1, 0)
ON CONFLICT (id) DO NOTHING;
