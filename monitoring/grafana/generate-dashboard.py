#!/usr/bin/env python3

"""Generate the SmartStore Grafana dashboard."""

import json
from pathlib import Path

DS = {
    "type": "prometheus",
    "uid": "smartstore-prometheus",
}

PANELS = [
    (
        "Application Availability",
        'up{job="smartstore"}',
        "none", "stat",
    ),
    (
        "HTTP Request Rate",
        'sum(rate(smartstore_http_requests_total[5m]))',
        "reqps", "timeseries",
    ),
    (
        "HTTP Server Error Rate",
        '100 * (sum(rate(smartstore_http_requests_total{status=~"5.."}[5m])) or vector(0)) / clamp_min(sum(rate(smartstore_http_requests_total[5m])), 0.000001)',
        "percent", "timeseries",
    ),
    (
        "HTTP P95 Latency",
        'histogram_quantile(0.95, sum by (le) (rate(smartstore_http_request_duration_seconds_bucket[5m])))',
        "s", "timeseries",
    ),
    (
        "Process Memory",
        'process_resident_memory_bytes{job="smartstore"}',
        "bytes", "timeseries",
    ),
    (
        "Process CPU",
        '100 * rate(process_cpu_seconds_total{job="smartstore"}[5m])',
        "percent", "timeseries",
    ),
    (
        "Database Operations",
        'sum by (operation, outcome) (rate(smartstore_database_operations_total[5m]))',
        "ops", "timeseries",
    ),
    (
        "Database Failures",
        'sum(increase(smartstore_database_operations_total{outcome="failure"}[5m])) or vector(0)',
        "short", "stat",
    ),
    (
        "Active HTTP Requests",
        'sum(smartstore_http_requests_in_progress)',
        "short", "timeseries",
    ),
    (
        "Order Events",
        'sum by (outcome) (increase(smartstore_orders_total[5m]))',
        "short", "timeseries",
    ),
    (
        "HTTP Status Distribution",
        'sum by (status) (increase(smartstore_http_requests_total[5m]))',
        "short", "timeseries",
    ),
    (
        "Database P95 Latency",
        'histogram_quantile(0.95, sum by (le, operation) (rate(smartstore_database_operation_duration_seconds_bucket[5m])))',
        "s", "timeseries",
    ),
]

panels = []

for i, (title, expr, unit, kind) in enumerate(PANELS):
    defaults = {"unit": unit}

    if i == 0:
        defaults["mappings"] = [{
            "type": "value",
            "options": {
                "0": {"text": "DOWN", "color": "red"},
                "1": {"text": "UP", "color": "green"},
            },
        }]

    panels.append({
        "id": i + 1,
        "title": title,
        "type": kind,
        "datasource": DS,
        "gridPos": {
            "h": 8,
            "w": 12,
            "x": (i % 2) * 12,
            "y": (i // 2) * 8,
        },
        "targets": [{
            "refId": "A",
            "expr": expr,
            "datasource": DS,
            "instant": kind == "stat",
            "range": kind != "stat",
        }],
        "fieldConfig": {
            "defaults": defaults,
            "overrides": [],
        },
        "options": {},
    })

dashboard = {
    "uid": "smartstore-observability",
    "title": "SmartStore - Application Monitoring",
    "schemaVersion": 39,
    "version": 1,
    "editable": False,
    "timezone": "browser",
    "refresh": "15s",
    "tags": ["smartstore", "devops", "monitoring"],
    "time": {"from": "now-30m", "to": "now"},
    "panels": panels,
}

output = (
    Path(__file__).parent
    / "dashboards"
    / "smartstore.json"
)

output.write_text(json.dumps(dashboard, indent=2) + "\n")

assert len(panels) == 12

print("PASS: Dashboard generated")
print("PASS: 12 monitoring panels")
print("PASS: Prometheus datasource configured")
