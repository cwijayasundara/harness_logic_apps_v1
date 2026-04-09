-- Template: destination-table-ddl
-- Version: 1.0.0
-- Description: Create destination table with ETL audit columns.
-- Parameters:
--   {{destination_table}}  - Fully qualified destination table name
--   {{columns}}            - Column definitions from procedure config

CREATE TABLE IF NOT EXISTS {{destination_table}} (
    {{column_definitions}},
    _etl_inserted_at    TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    _etl_updated_at     TIMESTAMP_NTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP(),
    _etl_is_deleted     BOOLEAN        NOT NULL DEFAULT FALSE
);
