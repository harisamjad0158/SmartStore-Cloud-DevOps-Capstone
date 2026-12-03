variable "project_id" {
  description = "Google Cloud project ID"
  type        = string
  default     = "smartstore-capstone-672091"
}

variable "region" {
  description = "Application deployment region"
  type        = string
  default     = "us-central1"
}

variable "repository_id" {
  description = "Application container repository"
  type        = string
  default     = "smartstore-images"
}
