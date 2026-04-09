-- Generated from: procedures/company-merge.yml
-- Entity: company
-- Target: Snowflake

CREATE TABLE IF NOT EXISTS RAW.COMPANY (
    company_id          VARCHAR(50)    NOT NULL,
    company_name        VARCHAR(255)   NOT NULL,
    last_modified_at    TIMESTAMP_NTZ  NOT NULL,
    _etl_inserted_at    TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    _etl_updated_at     TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    _etl_is_deleted     BOOLEAN        NOT NULL DEFAULT FALSE
);
