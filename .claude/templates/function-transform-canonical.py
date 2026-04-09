"""
Template: function-transform-canonical
Version: 1.0.0

Transforms source records into canonical model using a field mapping definition.
Parameters:
  - entity_id: entity identifier
  - mapping_fields: list of {source, target, transform?} from the mapping config
  - canonical_required_fields: list of required canonical field names
"""

import json
import logging
from datetime import datetime, timezone
from typing import Any

import azure.functions as func


def apply_field_mapping(
    record: dict[str, Any],
    field_mappings: list[dict[str, str]],
) -> dict[str, Any]:
    """Map source fields to canonical fields using the mapping definition."""
    result = {}
    for mapping in field_mappings:
        source_key = mapping["source"]
        target_key = mapping["target"]
        value = record.get(source_key)

        transform = mapping.get("transform")
        if transform == "to_upper" and isinstance(value, str):
            value = value.upper()
        elif transform == "to_lower" and isinstance(value, str):
            value = value.lower()
        elif transform == "iso_datetime" and value is not None:
            value = str(value)

        result[target_key] = value
    return result


def validate_canonical(
    record: dict[str, Any],
    required_fields: list[str],
) -> list[str]:
    """Return list of missing required fields."""
    return [f for f in required_fields if f not in record or record[f] is None]


def main(req: func.HttpRequest) -> func.HttpResponse:
    """HTTP-triggered transform function for {{entity_id}}."""
    logging.info("Transform request for entity={{entity_id}}")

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

    # Field mappings injected from mapping config at generation time
    field_mappings = {{field_mappings_json}}  # noqa: F821 — replaced at generation
    required_fields = {{required_fields_json}}  # noqa: F821

    transformed = []
    errors = []

    for i, record in enumerate(records):
        mapped = apply_field_mapping(record, field_mappings)
        missing = validate_canonical(mapped, required_fields)
        if missing:
            errors.append({
                "index": i,
                "missing_fields": missing,
                "source_record": record,
            })
        else:
            mapped["_etl_timestamp"] = datetime.now(timezone.utc).isoformat()
            mapped["_etl_entity"] = "{{entity_id}}"
            transformed.append(mapped)

    return func.HttpResponse(
        json.dumps({
            "entity": "{{entity_id}}",
            "transformed_count": len(transformed),
            "error_count": len(errors),
            "records": transformed,
            "errors": errors,
        }),
        status_code=200,
        mimetype="application/json",
    )
