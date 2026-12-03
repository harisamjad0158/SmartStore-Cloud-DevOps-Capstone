resource "google_artifact_registry_repository" "application" {
  project       = var.project_id
  location      = var.region
  repository_id = var.repository_id
  description   = "SmartStore application container images"
  format        = "DOCKER"
  mode          = "STANDARD_REPOSITORY"

  docker_config {
    immutable_tags = true
  }

  labels = {
    application = "smartstore"
    environment = "production"
    managed_by  = "terraform"
  }
}
