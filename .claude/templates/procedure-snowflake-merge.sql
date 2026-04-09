-- Template: procedure-snowflake-merge
-- Version: 1.0.0
-- Description: Snowflake stored procedure for MERGE from staging to destination table.
-- Parameters:
--   {{procedure_name}}     - Fully qualified procedure name
--   {{staging_table}}      - Staging table (e.g., STAGING.STG_COMPANY)
--   {{destination_table}}  - Destination table (e.g., RAW.COMPANY)
--   {{merge_keys}}         - MERGE ON condition columns
--   {{update_columns}}     - Columns to update on MATCHED
--   {{insert_columns}}     - Columns to insert on NOT MATCHED
--   {{pre_hooks}}          - SQL to execute before merge
--   {{post_hooks}}         - SQL to execute after merge

CREATE OR REPLACE PROCEDURE {{procedure_name}}()
RETURNS VARCHAR
LANGUAGE SQL
EXECUTE AS CALLER
AS
$$
BEGIN
    -- Pre-hooks
    {{pre_hooks}}

    -- Merge from staging into destination
    MERGE INTO {{destination_table}} AS tgt
    USING {{staging_table}} AS src
    ON {{merge_condition}}
    WHEN MATCHED THEN
        UPDATE SET
            {{update_set_clause}},
            _etl_updated_at = CURRENT_TIMESTAMP()
    WHEN NOT MATCHED THEN
        INSERT (
            {{insert_columns}},
            _etl_inserted_at,
            _etl_updated_at
        )
        VALUES (
            {{insert_values}},
            CURRENT_TIMESTAMP(),
            CURRENT_TIMESTAMP()
        );

    -- Post-hooks
    {{post_hooks}}

    RETURN 'MERGE completed for {{destination_table}}: ' || SQLROWCOUNT || ' rows affected';
END;
$$;
