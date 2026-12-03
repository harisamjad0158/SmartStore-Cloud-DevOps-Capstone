terraform {
  backend "gcs" {
    bucket = "smartstore-capstone-672091-tfstate"
    prefix = "production"
  }
}
