output "runtime_email" {
  value = google_service_account.runtime.email
}

output "deployer_email" {
  value = google_service_account.deployer.email
}

output "runtime_name" {
  value = google_service_account.runtime.name
}

output "deployer_name" {
  value = google_service_account.deployer.name
}
