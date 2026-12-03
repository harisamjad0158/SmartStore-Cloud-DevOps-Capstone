variable "smartstore_image" {
  description = "Verified immutable SmartStore image."
  type        = string
}

variable "smartstore_public_access" {
  description = "Enable public Cloud Run invocation."
  type        = bool
  default     = false
}

module "cloud_run" {
  source = "../../modules/cloud-run"

  project_id   = "smartstore-capstone-672091"
  region       = "us-central1"
  service_name = "smartstore"
  image        = var.smartstore_image

  service_account_email = "smartstore-runtime@smartstore-capstone-672091.iam.gserviceaccount.com"

  public_access = var.smartstore_public_access

  depends_on = [module.iam]
}

output "smartstore_url" {
  value = module.cloud_run.service_url
}

output "smartstore_deployed_image" {
  value = module.cloud_run.deployed_image
}
