# Connector Guide

Connector profiles define reusable source-system behavior.

## Each Connector Should Capture

- auth strategy
- token refresh behavior
- pagination strategy
- retry and rate limiting rules
- representative payload samples

Start with `salesforce.yml` and `kyriba.yml` and keep endpoint-specific logic out of entity configs where possible.
