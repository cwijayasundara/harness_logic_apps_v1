-- Generated from: procedures/company-merge.yml
-- Entity: company
-- Target: Snowflake
-- Merge key: company_id

CREATE OR REPLACE PROCEDURE RAW.SP_MERGE_COMPANY()
RETURNS VARCHAR
LANGUAGE SQL
EXECUTE AS CALLER
AS
$$
BEGIN
    -- Pre-hooks
    TRUNCATE TABLE IF EXISTS STAGING.STG_COMPANY;

    -- Merge from staging into destination
    MERGE INTO RAW.COMPANY AS tgt
    USING STAGING.STG_COMPANY AS src
    ON tgt.company_id = src.company_id
    WHEN MATCHED THEN
        UPDATE SET
            tgt.company_name     = src.company_name,
            tgt.last_modified_at = src.last_modified_at,
            tgt._etl_updated_at  = CURRENT_TIMESTAMP(),
            tgt._etl_is_deleted  = FALSE
    WHEN NOT MATCHED THEN
        INSERT (
            company_id,
            company_name,
            last_modified_at,
            _etl_inserted_at,
            _etl_updated_at,
            _etl_is_deleted
        )
        VALUES (
            src.company_id,
            src.company_name,
            src.last_modified_at,
            CURRENT_TIMESTAMP(),
            CURRENT_TIMESTAMP(),
            FALSE
        );

    -- Post-hooks
    INSERT INTO AUDIT.ETL_LOG (entity, operation, row_count, completed_at)
    SELECT 'company', 'merge', COUNT(*), CURRENT_TIMESTAMP()
    FROM RAW.COMPANY;

    RETURN 'MERGE completed for RAW.COMPANY: ' || SQLROWCOUNT || ' rows affected';
END;
$$;

-- Grants
GRANT SELECT ON TABLE RAW.COMPANY TO ROLE ETL_READER;
GRANT SELECT, INSERT, UPDATE ON TABLE RAW.COMPANY TO ROLE ETL_WRITER;
