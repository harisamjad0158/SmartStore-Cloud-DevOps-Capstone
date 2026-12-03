output "state_bucket_name" {
  description = "Terraform remote state bucket"
  value       = google_storage_bucket.terraform_state.name
}

output "state_bucket_url" {
  description = "Terraform state storage URL"
  value       = google_storage_bucket.terraform_state.url
}
