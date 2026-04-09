"""Company entity transform function.

Generated from: mappings/company-to-canonical.yml
Canonical model: shared/canonical-models/company.json
Source: Salesforce Account
"""

import json
import logging
from datetime import datetime, timezone
from typing import Any

import azure.functions as func

FIELD_MAPPINGS = [
    {"source": "Id", "target": "company_id"},
    {"source": "Name", "target": "company_name"},
    {"source": "SystemModstamp", "target": "last_modified_at"},
]

REQUIRED_FIELDS = ["company_id", "company_name", "last_modified_at"]


def apply_field_mapping(
    record: dict[str, Any],
    field_mappings: list[dict[str, str]],
) -> dict[str, Any]:
    """Map source fields to canonical fields."""
    result = {}
    for mapping in field_mappings:
        result[mapping["target"]] = record.get(mapping["source"])
    return result


def validate_canonical(
    record: dict[str, Any],
    required_fields: list[str],
) -> list[str]:
    """Return missing required fields."""
    return [f for f in required_fields if f not in record or record[f] is None]


def main(req: func.HttpRequest) -> func.HttpResponse:
    """Transform Salesforce Account records into canonical Company model."""
    logging.info("Transform request for entity=company")

    try:
        body = req.get_json()
    except ValueError:
        return func.HttpResponse(
            json.dumps({"error": "Invalid JSON payload"}),
            status_code=400,
            mimetype="application/json",
        )

    records = body.get("records", [])
    if not isinstance(records, list):
        records = [records]

    transformed = []
    errors = []

    for i, record in enumerate(records):
        mapped = apply_field_mapping(record, FIELD_MAPPINGS)
        missing = validate_canonical(mapped, REQUIRED_FIELDS)
        if missing:
            errors.append({
                "index": i,
                "missing_fields": missing,
                "source_record": record,
            })
        else:
            mapped["_etl_timestamp"] = datetime.now(timezone.utc).isoformat()
            mapped["_etl_entity"] = "company"
            transformed.append(mapped)

    return func.HttpResponse(
        json.dumps({
            "entity": "company",
            "transformed_count": len(transformed),
            "error_count": len(errors),
            "records": transformed,
            "errors": errors,
        }),
        status_code=200,
        mimetype="application/json",
    )
