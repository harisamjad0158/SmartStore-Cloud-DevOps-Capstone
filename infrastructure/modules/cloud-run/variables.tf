variable "project_id" {
  type = string
}

variable "region" {
  type = string
}

variable "service_name" {
  type = string
}

variable "image" {
  type = string

  validation {
    condition = can(regex(
      "@sha256:[a-f0-9]{64}$", var.image
    ))
    error_message = "An immutable image digest is required."
  }
}

variable "service_account_email" {
  type = string
}

variable "public_access" {
  type    = bool
  default = false
}
