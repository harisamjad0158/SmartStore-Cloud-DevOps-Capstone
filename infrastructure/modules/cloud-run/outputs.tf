output "service_name" {
  value = google_cloud_run_v2_service.this.name
}

output "service_url" {
  value = google_cloud_run_v2_service.this.uri
}

output "service_account_email" {
  value = var.service_account_email
}

output "deployed_image" {
  description = "Cloud Run template image from refreshed state."
  value       = google_cloud_run_v2_service.this.template[0].containers[0].image
}
