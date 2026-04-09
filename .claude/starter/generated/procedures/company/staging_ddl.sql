-- Generated from: procedures/company-merge.yml
-- Entity: company
-- Target: Snowflake

CREATE OR REPLACE TRANSIENT TABLE STAGING.STG_COMPANY (
    company_id          VARCHAR(50)    NOT NULL,
    company_name        VARCHAR(255)   NOT NULL,
    last_modified_at    TIMESTAMP_NTZ  NOT NULL,
    _etl_batch_id       VARCHAR        NOT NULL,
    _etl_loaded_at      TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP()
);
