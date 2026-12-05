# SmartStore production monitoring.
# Slack authorization is managed outside Terraform.
# No Slack credentials are stored in this configuration.

variable "production_slack_channel_name" {
  description = "Authorized Cloud Monitoring Slack channel resource name."
  type        = string

  validation {
    condition = can(regex(
      "^projects/[^/]+/notificationChannels/[^/]+$",
      var.production_slack_channel_name
    ))
    error_message = "A valid notification channel resource name is required."
  }
}

variable "production_uptime_host" {
  description = "Public hostname of the production Cloud Run service."
  type        = string
}

locals {
  production_monitoring_labels = {
    application = "smartstore"
    environment = "production"
    managed_by  = "terraform"
  }

  cloud_run_monitoring_filter = join(" AND ", [
    "resource.type = \"cloud_run_revision\"",
    "resource.labels.service_name = \"smartstore\"",
    "resource.labels.location = \"${var.region}\""
  ])
}

resource "google_monitoring_uptime_check_config" "smartstore" {
  project      = var.project_id
  display_name = "SmartStore Production HTTPS"
  timeout      = "10s"
  period       = "60s"

  selected_regions = [
    "USA",
    "EUROPE",
    "ASIA_PACIFIC"
  ]

  monitored_resource {
    type = "uptime_url"

    labels = {
      project_id = var.project_id
      host       = var.production_uptime_host
    }
  }

  http_check {
    path           = "/api/health"
    port           = 443
    use_ssl        = true
    validate_ssl   = true
    request_method = "GET"
  }

  user_labels = local.production_monitoring_labels
}

resource "google_monitoring_alert_policy" "availability" {
  project      = var.project_id
  display_name = "SmartStore Production - Unavailable"
  combiner     = "OR"
  enabled      = true
  severity     = "CRITICAL"

  notification_channels = [
    var.production_slack_channel_name
  ]

  user_labels = local.production_monitoring_labels

  conditions {
    display_name = "At least two uptime checkers failing"

    condition_threshold {
      filter = join(" AND ", [
        "resource.type = \"uptime_url\"",
        "metric.type = \"monitoring.googleapis.com/uptime_check/check_passed\"",
        "metric.labels.check_id = \"${google_monitoring_uptime_check_config.smartstore.uptime_check_id}\""
      ])

      comparison      = "COMPARISON_GT"
      threshold_value = 1
      duration        = "120s"

      aggregations {
        alignment_period     = "60s"
        per_series_aligner   = "ALIGN_NEXT_OLDER"
        cross_series_reducer = "REDUCE_COUNT_FALSE"
      }

      trigger {
        count = 1
      }
    }
  }

  documentation {
    mime_type = "text/markdown"
    content   = "Production HTTPS health checks are failing. Inspect Cloud Run health, recent deployments and application logs."
  }

  alert_strategy {
    auto_close = "1800s"
  }
}

resource "google_monitoring_alert_policy" "http_errors" {
  project      = var.project_id
  display_name = "SmartStore Production - High HTTP Error Rate"
  combiner     = "OR"
  enabled      = true
  severity     = "CRITICAL"

  notification_channels = [
    var.production_slack_channel_name
  ]

  user_labels = local.production_monitoring_labels

  conditions {
    display_name = "HTTP 5xx ratio above 5 percent"

    condition_threshold {
      filter = join(" AND ", [
        local.cloud_run_monitoring_filter,
        "metric.type = \"run.googleapis.com/request_count\"",
        "metric.labels.response_code_class = \"5xx\""
      ])

      denominator_filter = join(" AND ", [
        local.cloud_run_monitoring_filter,
        "metric.type = \"run.googleapis.com/request_count\""
      ])

      comparison      = "COMPARISON_GT"
      threshold_value = 0.05
      duration        = "300s"

      aggregations {
        alignment_period     = "60s"
        per_series_aligner   = "ALIGN_RATE"
        cross_series_reducer = "REDUCE_SUM"
      }

      denominator_aggregations {
        alignment_period     = "60s"
        per_series_aligner   = "ALIGN_RATE"
        cross_series_reducer = "REDUCE_SUM"
      }

      trigger {
        count = 1
      }
    }
  }

  documentation {
    mime_type = "text/markdown"
    content   = "More than 5 percent of observed HTTP requests are returning server errors. Review request logs and the latest Cloud Run revision."
  }

  alert_strategy {
    auto_close = "1800s"
  }
}

locals {
  production_threshold_alerts = {
    latency = {
      display_name = "High Request Latency"
      metric       = "run.googleapis.com/request_latencies"
      aligner      = "ALIGN_PERCENTILE_95"
      reducer      = "REDUCE_MAX"
      threshold    = 1000
      description  = "Worst-series P95 request latency exceeds 1000 milliseconds."
    }

    cpu = {
      display_name = "High CPU Utilization"
      metric       = "run.googleapis.com/container/cpu/utilizations"
      aligner      = "ALIGN_PERCENTILE_95"
      reducer      = "REDUCE_MAX"
      threshold    = 0.80
      description  = "Worst-series P95 CPU utilization exceeds 80 percent."
    }

    memory = {
      display_name = "High Memory Utilization"
      metric       = "run.googleapis.com/container/memory/utilizations"
      aligner      = "ALIGN_PERCENTILE_95"
      reducer      = "REDUCE_MAX"
      threshold    = 0.85
      description  = "Worst-series P95 memory utilization exceeds 85 percent."
    }
  }
}

resource "google_monitoring_alert_policy" "threshold" {
  for_each = local.production_threshold_alerts

  project      = var.project_id
  display_name = "SmartStore Production - ${each.value.display_name}"
  combiner     = "OR"
  enabled      = true
  severity     = "WARNING"

  notification_channels = [
    var.production_slack_channel_name
  ]

  user_labels = local.production_monitoring_labels

  conditions {
    display_name = each.value.display_name

    condition_threshold {
      filter = join(" AND ", [
        local.cloud_run_monitoring_filter,
        "metric.type = \"${each.value.metric}\""
      ])

      comparison      = "COMPARISON_GT"
      threshold_value = each.value.threshold
      duration        = "300s"

      aggregations {
        alignment_period     = "60s"
        per_series_aligner   = each.value.aligner
        cross_series_reducer = each.value.reducer
      }

      trigger {
        count = 1
      }
    }
  }

  documentation {
    mime_type = "text/markdown"
    content   = each.value.description
  }

  alert_strategy {
    auto_close = "1800s"
  }
}
