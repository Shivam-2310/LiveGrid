-- Reference DDL for the PixelBoard database.
--
-- The application uses Hibernate's `ddl-auto: update` to materialise this
-- schema automatically at startup. This file is the source of truth when
-- you want to provision the DB outside of the JVM (e.g. Flyway/Liquibase,
-- migrations in CI, or read-replica bootstrap).

CREATE TABLE IF NOT EXISTS users (
    id          VARCHAR(36)  PRIMARY KEY,
    name        VARCHAR(32)  NOT NULL,
    color       VARCHAR(9)   NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL,
    last_claim_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_name ON users (name);

CREATE TABLE IF NOT EXISTS cells (
    id          BIGINT       PRIMARY KEY,             -- y * width + x
    x           INTEGER      NOT NULL,
    y           INTEGER      NOT NULL,
    owner_id    VARCHAR(36),
    owner_name  VARCHAR(32),
    owner_color VARCHAR(9),
    updated_at  TIMESTAMPTZ,
    version     BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT uk_cells_xy UNIQUE (x, y)
);

CREATE INDEX IF NOT EXISTS idx_cells_xy    ON cells (x, y);
CREATE INDEX IF NOT EXISTS idx_cells_owner ON cells (owner_id);
