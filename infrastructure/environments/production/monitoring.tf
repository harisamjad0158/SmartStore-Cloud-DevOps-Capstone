# Native production monitoring for SmartStore.
resource "google_monitoring_dashboard" "smartstore" {
  project = var.project_id

  dashboard_json = replace(
    replace(
      file("${path.module}/monitoring-dashboard.json"),
      "smartstore-capstone-672091",
      var.project_id
    ),
    "us-central1",
    var.region
  )
}
