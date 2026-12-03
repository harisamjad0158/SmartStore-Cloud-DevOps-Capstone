resource "google_service_account" "runtime" {
  project      = var.project_id
  account_id   = "smartstore-runtime"
  display_name = "SmartStore Runtime"
  description  = "Cloud Run application identity"
}

resource "google_service_account" "deployer" {
  project      = var.project_id
  account_id   = "smartstore-deployer"
  display_name = "SmartStore CI/CD Deployer"
  description  = "Keyless application deployment identity"
}

resource "google_project_iam_member" "runtime_roles" {
  for_each = toset([
    "roles/datastore.user",
    "roles/firebaseauth.viewer"
  ])

  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.runtime.email}"
}

resource "google_service_account_iam_member" "runtime_user" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.deployer.email}"
}
