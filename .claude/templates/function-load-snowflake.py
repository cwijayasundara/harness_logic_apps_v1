"""
Template: function-load-snowflake
Version: 1.0.0

Loads canonical records into Snowflake via batch merge.
Parameters:
  - entity_id: entity identifier
  - destination_table: fully qualified Snowflake table (e.g., RAW.COMPANY)
  - idempotency_key: field used for merge deduplication
  - batch_size: max records per batch insert
"""

import json
import logging
import os
from typing import Any

import azure.functions as func


def build_merge_payload(
    records: list[dict[str, Any]],
    destination: str,
    idempotency_key: str,
    batch_size: int,
) -> list[dict[str, Any]]:
    """Prepare batched merge payloads for Snowflake."""
    batches = []
    for i in range(0, len(records), batch_size):
        batch = records[i : i + batch_size]
        batches.append({
            "destination": destination,
            "merge_key": idempotency_key,
            "records": batch,
            "record_count": len(batch),
        })
    return batches


def main(req: func.HttpRequest) -> func.HttpResponse:
    """HTTP-triggered Snowflake loader for {{entity_id}}."""
    logging.info("Load request for entity={{entity_id}}, target={{destination_table}}")

    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse(
            json.dumps({"error": "Invalid JSON payload"}),
            status_code=400,
            mimetype="application/json",
        )

    records = body.get("records", [])
    if not records:
        return func.HttpResponse(
            json.dumps({"entity": "{{entity_id}}", "loaded_count": 0, "batches": 0}),
            status_code=200,
            mimetype="application/json",
        )

    destination = "{{destination_table}}"
    idempotency_key = "{{idempotency_key}}"
    batch_size = {{batch_size}}  # noqa: F821

    batches = build_merge_payload(records, destination, idempotency_key, batch_size)

    snowflake_account = os.environ.get("SNOWFLAKE_ACCOUNT")
    if not snowflake_account:
        return func.HttpResponse(
            json.dumps({"error": "SNOWFLAKE_ACCOUNT not configured"}),
            status_code=500,
            mimetype="application/json",
        )

    # Snowflake connection and merge execution would go here.
    # In mock-first mode, return the batch plan without executing.
    loaded_count = sum(b["record_count"] for b in batches)

    return func.HttpResponse(
        json.dumps({
            "entity": "{{entity_id}}",
            "destination": destination,
            "loaded_count": loaded_count,
            "batches": len(batches),
            "batch_details": batches,
        }),
        status_code=200,
        mimetype="application/json",
    )
