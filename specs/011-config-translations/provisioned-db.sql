-- =============================================================================
-- SpecKit 011 (Configuration Translations): one-off changes for an ALREADY
-- PROVISIONED database (local volume created before this feature, or Neon).
-- Fresh volumes get the same from db/sql/11-admin-ddl.sql and
-- db/sql/52-inits-insert.sql. Additive and safe to re-run.
--
--   docker compose exec -T db psql -U synapxia -d synapxia -v ON_ERROR_STOP=1 \
--     < specs/011-config-translations/provisioned-db.sql
--
-- Rollback:
--   DROP TABLE IF EXISTS translations;
-- =============================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS translations (
    entity      VARCHAR(50)   NOT NULL,
    entity_key  VARCHAR(100)  NOT NULL,
    field       VARCHAR(30)   NOT NULL,
    lang        VARCHAR(10)   NOT NULL,
    value       VARCHAR(2000) NOT NULL,
    is_active   BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ,
    CONSTRAINT pk_translations PRIMARY KEY (entity, entity_key, field, lang)
);

INSERT INTO translations (entity, entity_key, field, lang, value) VALUES
('CRITERIA', 'CLARITY_MATURITY',  'name',        'es', 'Claridad y madurez de la necesidad'),
('CRITERIA', 'CLARITY_MATURITY',  'description', 'es', 'Nivel de definición de la necesidad'),
('CRITERIA', 'SUPPORT_OBJECTIVE', 'name',        'es', 'Objetivo del apoyo'),
('CRITERIA', 'SUPPORT_OBJECTIVE', 'description', 'es', 'Tipo de apoyo requerido'),
('CRITERIA', 'COMPLEXITY',        'name',        'es', 'Complejidad técnica y funcional'),
('CRITERIA', 'COMPLEXITY',        'description', 'es', 'Nivel de complejidad de la solución'),
('CRITERIA', 'DATA_INTEGRATIONS', 'name',        'es', 'Datos e integraciones'),
('CRITERIA', 'DATA_INTEGRATIONS', 'description', 'es', 'Uso de datos e integraciones'),
('CRITERIA', 'RISK_IMPACT',       'name',        'es', 'Riesgo e impacto operativo'),
('CRITERIA', 'RISK_IMPACT',       'description', 'es', 'Nivel de riesgo operativo'),
('CRITERIA', 'SUSTAINABILITY',    'name',        'es', 'Sostenibilidad y nivel de adopción esperado'),
('CRITERIA', 'SUSTAINABILITY',    'description', 'es', 'Nivel de uso y adopción')
ON CONFLICT (entity, entity_key, field, lang) DO NOTHING;

COMMIT;
