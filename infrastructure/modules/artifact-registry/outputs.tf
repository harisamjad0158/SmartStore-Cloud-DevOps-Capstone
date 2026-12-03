output "repository_id" {
  value = google_artifact_registry_repository.application.repository_id
}

output "repository_name" {
  value = google_artifact_registry_repository.application.name
}

output "repository_url" {
  value = "${var.region}-docker.pkg.dev/${var.project_id}/${var.repository_id}"
}
