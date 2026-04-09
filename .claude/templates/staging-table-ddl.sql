-- Template: staging-table-ddl
-- Version: 1.0.0
-- Description: Create staging table for ETL load with transient storage.
-- Parameters:
--   {{staging_table}}  - Fully qualified staging table name
--   {{columns}}        - Column definitions from procedure config

CREATE OR REPLACE TRANSIENT TABLE {{staging_table}} (
    {{column_definitions}},
    _etl_batch_id       VARCHAR        NOT NULL,
    _etl_loaded_at      TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP()
);
