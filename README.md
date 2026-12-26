# SmartStore: Cloud DevOps and DevSecOps Capstone

[![Continuous Deployment](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/workflows/cd.yaml/badge.svg?branch=main)](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/workflows/cd.yaml)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org/)
[![Google Cloud Run](https://img.shields.io/badge/Google%20Cloud-Cloud%20Run-4285F4?logo=googlecloud&logoColor=white)](https://cloud.google.com/run)
[![Terraform](https://img.shields.io/badge/Terraform-1.17-844FBA?logo=terraform&logoColor=white)](https://www.terraform.io/)
[![Trivy](https://img.shields.io/badge/Trivy-release%20gate-1904DA?logo=trivy&logoColor=white)](https://trivy.dev/)

SmartStore is an online shop built with Next.js and Firebase. It runs on Google Cloud Run. The focus of the project is delivery: every release is tested, scanned, deployed without traffic, checked and only then promoted.

[Live application](https://smartstore-atgrs7743q-uc.a.run.app) · [Pipeline runs](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions)

> This is a portfolio and academic project. Checkout uses simulated payments.

**Contents:** [Architecture](#architecture) · [Technology](#technology) · [Getting started](#getting-started) · [Pipelines](#pipelines) · [Infrastructure](#infrastructure) · [Security](#security) · [Monitoring](#monitoring) · [Recorded results](#recorded-results) · [Operations](#operations) · [Known limitations](#known-limitations)

## Architecture

![SmartStore architecture: GitHub Actions tests, scans and deploys the container to Google Cloud Run, with Firestore, Firebase Authentication, Cloud Monitoring and Slack alerts](docs/architecture/smartstore-architecture.svg)

1. **Test.** Source checks and Firebase emulator tests run in parallel. Both must pass before the container is built.
2. **Scan.** Trivy blocks the release if it finds any high or critical vulnerability.
3. **Deploy.** On `main`, the pipeline checks and scans the image again, publishes the image and deploys it by digest and starts a Cloud Run revision with 0% traffic.
4. **Promote.** Smoke tests run against the new revision, and again after promotion. If a check fails after promotion starts, traffic goes back to the previous revision.

<details>
<summary>Project overview image</summary>

<img width="2752" height="1536" alt="SmartStore project overview" src="https://github.com/user-attachments/assets/154a9d30-321e-4711-9008-a41f648aaa9c" />

</details>

## Project status

| Part | Status |
| --- | --- |
| Application and automated tests | Historical passing results recorded |
| Cloud Run and Artifact Registry | Historical release evidence recorded |
| Terraform | No changes in the recorded plan |
| Production monitoring | Availability alert tested; other alerts not fully exercised |
| Development monitoring | Configured; images and runtime prerequisites required |
| Clean cloud rebuild and live rollback | Not demonstrated |

## Technology

| Area | Tools |
| --- | --- |
| Application | Next.js 16, React 19, TypeScript, Tailwind CSS, Zod, Zustand, Node.js 26 |
| Data and sign-in | Cloud Firestore, Firebase Authentication |
| Containers | Docker, Docker Compose, Chainguard Node.js runtime image |
| Pipeline | GitHub Actions, Bash, Workload Identity Federation |
| Infrastructure | Terraform, Cloud Run, Artifact Registry, Cloud Storage |
| Tests | Vitest, Playwright, Firebase Emulator Suite |
| Security checks | Gitleaks, npm audit, Trivy |
| Monitoring | Cloud Monitoring and Cloud Logging in production; Prometheus, Grafana and Alertmanager in development; Slack |

## API

| Endpoint | Methods | Access |
| --- | --- | --- |
| `/api/health`, `/api/ready` | GET | Public |
| `/api/products`, `/api/products/[slug]` | GET | Public |
| `/api/orders` | GET, POST | Signed-in customer |
| `/api/admin/products` | GET, POST | Administrator |
| `/api/admin/products/[id]` | PUT, DELETE | Administrator |
| `/api/metrics` | GET | Bearer token; off unless `METRICS_ENABLED=true` |

## Getting started

You need Git, Node.js 26.14.0 (see `.nvmrc`) and npm.

```bash
git clone https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone.git
cd SmartStore-Cloud-DevOps-Capstone
npm ci
npm test
```

### Run the shop with your own Firebase project

```bash
cp .env.example .env.local
```

1. In `.env.local`, set `GOOGLE_CLOUD_PROJECT` and the `NEXT_PUBLIC_FIREBASE_*` values to your own project.
2. Delete the empty `FIRESTORE_EMULATOR_HOST` and `FIREBASE_AUTH_EMULATOR_HOST` lines.
3. Sign in for server access to Firestore, then start the app:

```bash
gcloud auth application-default login
npm run dev
```

Open <http://localhost:3000>. The catalog is empty until your Firestore contains products. The included seed script is locked to the original project.

### Run the integration and browser tests

These use the Firebase emulators, so no cloud account is needed. The scripts are written for Linux and also need Java 21, `jq`, `python3` and `ss`.

```bash
npm install --global firebase-tools@15.34.2
npx playwright install --with-deps chromium
bash scripts/ci/build-emulator-app.sh
bash scripts/ci/prepare-browser.sh
bash scripts/ci/run-integration.sh
```

### Build the container

This needs a complete `.env.local`.

```bash
bash scripts/build-image.sh
docker compose up -d
```

The container listens on <http://127.0.0.1:8083>. `compose.yaml` contains the original project ID and does not pass in Google Cloud credentials. Add your own before using the catalog or orders.

## Pipelines

| Workflow | Runs on | Purpose |
| --- | --- | --- |
| [`ci.yaml`](.github/workflows/ci.yaml) | Pull requests, `develop`, `feature/**` | Tests, container build, vulnerability scan |
| [`cd.yaml`](.github/workflows/cd.yaml) | `main` | Runs CI, then publishes and deploys |
| [`terraform-validation.yaml`](.github/workflows/terraform-validation.yaml) | Infrastructure changes | `terraform validate` and dashboard check |
| [`monitoring-build.yaml`](.github/workflows/monitoring-build.yaml) | Manual, monitoring branch | Hardened Prometheus and Alertmanager images |
| [`grafana-build.yaml`](.github/workflows/grafana-build.yaml) | Manual, monitoring branch | Hardened Grafana image |
| [`grafana-runtime.yaml`](.github/workflows/grafana-runtime.yaml) | Manual, monitoring branch | Runtime checks for the Grafana image |

## Infrastructure

Terraform manages 20 production resources, plus the storage bucket for its state. Application releases belong to the pipeline, so Terraform ignores the deployed image and traffic settings.

| Setting | Value |
| --- | --- |
| Region | `us-central1` |
| Scaling | 0 to 2 instances, 20 requests each |
| Limits | 1 CPU, 1 GiB memory |
| Image tags | Immutable |

Validate the configuration without cloud access, in a separate clone:

```bash
terraform -chdir=infrastructure/environments/production init -backend=false
terraform -chdir=infrastructure/environments/production validate
```

Applying it needs your own project, state bucket and Slack notification channel. Cloud resources can cost money, so review the plan first.

## Security

- **No stored cloud keys.** GitHub Actions signs in through Workload Identity Federation. Only `cd.yaml` on `main` is accepted.
- **Strict scan policy.** No high or critical vulnerabilities, no exceptions, and unfixed findings count.
- **Checked releases.** Checksums and image identity are compared before and after publishing.
- **Small runtime.** The container runs as user `65532`. Local and CI containers also drop all Linux capabilities.
- **Closed database.** Firestore rules deny all direct client access. Data goes through the server API.
- **Pinned inputs.** Base images use digests and GitHub Actions use commit hashes.

## Monitoring

**Production** uses Cloud Monitoring. An HTTPS check calls `/api/health` every 60 seconds from three regions. Alerts go to Slack:

| Alert | Condition |
| --- | --- |
| Unavailable | At least two checkers fail for 2 minutes |
| HTTP errors | More than 5% server errors for 5 minutes |
| Latency | P95 above 1 second for 5 minutes |
| CPU | P95 above 80% for 5 minutes |
| Memory | P95 above 85% for 5 minutes |

**Development** has a separate Docker Compose stack:

| Tool | Address | Contents |
| --- | --- | --- |
| Prometheus | <http://127.0.0.1:9091> | 3 targets, 6 alert rules |
| Grafana | <http://127.0.0.1:3001> | 12-panel dashboard |
| Alertmanager | <http://127.0.0.1:9093> | Optional Slack delivery |

This stack needs image references, a Docker network, a metrics token and a SmartStore container named `smartstore-observability`. These are not included; see [`compose.monitoring.yaml`](compose.monitoring.yaml).

## Recorded results

| Check | Result |
| --- | ---: |
| Unit tests | 457 passed |
| Integration tests | 36 passed |
| Browser tests | 40 passed |
| Rollback tests with simulated Cloud Run | 8 of 8 passed |
| Release scan | 0 high, 0 critical |
| Latest Terraform plan (2026-12-05) | No changes |

Release evidence: [pipeline run 47457826068](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/runs/47457826068). Scan results describe that date only.

## Operations

Check the live deployment, or test the rollback logic without touching the cloud:

```bash
bash scripts/cd/smoke-test.sh https://smartstore-atgrs7743q-uc.a.run.app
bash tests/deployment/test-rollback.sh
```

If a deployment fails, check the pipeline log first, then the Cloud Run revision and Cloud Logging. Only roll back to a release without known security problems.

## Repository structure

```text
.
├── .github/workflows/        Pipelines
├── config/                   CI, Firebase and security settings
├── docs/                     Architecture, reports and security notes
├── infrastructure/
│   ├── bootstrap/            Terraform state bucket
│   ├── environments/production/
│   └── modules/              Artifact Registry, Cloud Run, IAM, Workload Identity
├── monitoring/               Prometheus, Grafana and Alertmanager
├── scripts/                  Build, test, deploy and scan scripts
├── src/                      Next.js application
├── tests/                    Unit, integration, browser, deployment and monitoring tests
├── Dockerfile
└── compose.yaml
```

## Known limitations

- Rollback has been tested with simulations only, never in production.
- An availability alert was tested end to end. The other alerts have not all been triggered.
- Monitoring images are kept for 7 days as pipeline artifacts and are not published to a registry.
- A full rebuild from an empty cloud project has not been demonstrated.
- Rotation of previously exposed credentials still has to be confirmed.

## Clean up

Stop the local application without deleting volumes:

```bash
docker compose down
```

Review the cloud project and Terraform state before removing any paid resources. Do not destroy production resources or delete Firestore data without an approved backup and removal plan.

## Author

**Haris Amjad**, Cloud and DevOps Engineer · [GitHub](https://github.com/harisamjad0158)

No license file is included, so please ask before reusing the code. Diagram icons: [Lucide](https://lucide.dev/license), ISC License.
