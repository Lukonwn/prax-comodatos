-- PRAX COMODATOS — esquema inicial

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TABLE admins (
  id            BIGSERIAL PRIMARY KEY,
  email         TEXT NOT NULL,
  name          TEXT NOT NULL DEFAULT 'Administrador',
  password_hash TEXT NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX admins_email_key ON admins (lower(email));

CREATE TABLE admin_sessions (
  id          BIGSERIAL PRIMARY KEY,
  admin_id    BIGINT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash  TEXT NOT NULL UNIQUE,
  csrf_token  TEXT NOT NULL,
  ip          TEXT,
  user_agent  TEXT,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX admin_sessions_expires_idx ON admin_sessions (expires_at);

CREATE TABLE equipment (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL CHECK (length(btrim(name)) > 0),
  description TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL CHECK (category IN (
    'geladeira-1-porta','geladeira-2-portas','geladeira-3-portas','balcao-refrigerado',
    'expositor','cooler','post-mix','mesa','cadeira')),
  image_url   TEXT,
  image_data  BYTEA,
  image_mime  TEXT,
  active      BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX equipment_active_sort_idx ON equipment (active, sort_order);

CREATE TABLE registrations (
  id                    BIGSERIAL PRIMARY KEY,
  protocol              TEXT NOT NULL UNIQUE,
  cnpj                  TEXT NOT NULL CHECK (cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
  razao_social          TEXT,
  trade_name            TEXT NOT NULL,
  cep                   TEXT NOT NULL CHECK (cep ~ '^[0-9]{8}$'),
  street                TEXT NOT NULL,
  number                TEXT NOT NULL,
  complement            TEXT,
  neighborhood          TEXT NOT NULL,
  city                  TEXT NOT NULL,
  state                 CHAR(2) NOT NULL,
  email                 TEXT NOT NULL,
  phone                 TEXT NOT NULL CHECK (phone ~ '^[0-9]{10,11}$'),
  already_open          BOOLEAN NOT NULL,
  monthly_revenue       TEXT NOT NULL,
  opening_hours         TEXT NOT NULL,
  delivery_restrictions TEXT,
  notes                 TEXT,
  consent_at            TIMESTAMPTZ NOT NULL,
  -- consulta cadastral (BrasilAPI) usada na decisão
  cnpj_opening_date     DATE,
  cnpj_situation        TEXT,
  cnpj_days_existing    INTEGER,
  cnpj_checked_at       TIMESTAMPTZ,
  cnpj_lookup_error     TEXT,
  -- decisão
  status                TEXT NOT NULL CHECK (status IN
    ('approved_automatic','pending_manual_review','approved_manual','rejected')),
  decision_reason       TEXT NOT NULL,
  decision_source       TEXT NOT NULL CHECK (decision_source IN ('system','admin')),
  decided_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_by            BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX registrations_status_idx  ON registrations (status);
CREATE INDEX registrations_created_idx ON registrations (created_at DESC);
CREATE INDEX registrations_cnpj_idx    ON registrations (cnpj);
CREATE INDEX registrations_state_idx   ON registrations (state);

CREATE TABLE registration_equipment (
  registration_id BIGINT NOT NULL REFERENCES registrations(id) ON DELETE CASCADE,
  equipment_id    BIGINT NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
  PRIMARY KEY (registration_id, equipment_id)
);
CREATE INDEX registration_equipment_equipment_idx ON registration_equipment (equipment_id);

CREATE TABLE registration_audit_logs (
  id              BIGSERIAL PRIMARY KEY,
  registration_id BIGINT REFERENCES registrations(id) ON DELETE SET NULL,
  entity_type     TEXT NOT NULL DEFAULT 'registration',
  entity_id       TEXT,
  action          TEXT NOT NULL,
  actor_type      TEXT NOT NULL CHECK (actor_type IN ('system','admin','public')),
  actor_admin_id  BIGINT REFERENCES admins(id) ON DELETE SET NULL,
  actor_label     TEXT,
  from_status     TEXT,
  to_status       TEXT,
  details         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_registration_idx ON registration_audit_logs (registration_id, created_at DESC);
CREATE INDEX audit_created_idx      ON registration_audit_logs (created_at DESC);

CREATE TABLE settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by BIGINT REFERENCES admins(id) ON DELETE SET NULL
);

CREATE TRIGGER admins_updated        BEFORE UPDATE ON admins        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER equipment_updated     BEFORE UPDATE ON equipment     FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER registrations_updated BEFORE UPDATE ON registrations FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER settings_updated      BEFORE UPDATE ON settings      FOR EACH ROW EXECUTE FUNCTION set_updated_at();
