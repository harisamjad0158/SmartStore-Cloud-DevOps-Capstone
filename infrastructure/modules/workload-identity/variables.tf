variable "project_id" {
  type        = string
  description = "Google Cloud project ID."
}

variable "repository_id" {
  type        = string
  description = "Immutable GitHub repository ID."
}

variable "repository_owner_id" {
  type        = string
  description = "Immutable GitHub owner ID."
}

variable "repository_name" {
  type        = string
  description = "GitHub owner and repository name."
}

variable "deployer_service_account" {
  type        = string
  description = "Deployment service account resource name."
}
