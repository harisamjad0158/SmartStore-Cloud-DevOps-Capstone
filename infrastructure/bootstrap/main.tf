resource "google_storage_bucket" "terraform_state" {
  name                        = "${var.project_id}-tfstate"
  project                     = var.project_id
  location                    = upper(var.region)
  storage_class               = "STANDARD"
  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"
  force_destroy               = false

  versioning {
    enabled = true
  }

  lifecycle_rule {
    condition {
      num_newer_versions         = 5
      days_since_noncurrent_time = 30
    }

    action {
      type = "Delete"
    }
  }

  lifecycle {
    prevent_destroy = true
  }

  labels = {
    application = "smartstore"
    environment = "production"
    managed_by  = "terraform"
    purpose     = "terraform-state"
  }
}
