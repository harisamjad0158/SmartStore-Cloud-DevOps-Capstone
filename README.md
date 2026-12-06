# SmartStore — Cloud DevOps & DevSecOps Capstone
<img width="2752" height="1536" alt="1" src="https://github.com/user-attachments/assets/154a9d30-321e-4711-9008-a41f648aaa9c" />

[![Google Cloud](https://img.shields.io/badge/Google%20Cloud-4285F4?logo=googlecloud&logoColor=white)](https://cloud.google.com/)
[![Terraform](https://img.shields.io/badge/Terraform-844FBA?logo=terraform&logoColor=white)](https://www.terraform.io/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions)
[![Next.js](https://img.shields.io/badge/Next.js-000000?logo=nextdotjs)](https://nextjs.org/)
[![Prometheus](https://img.shields.io/badge/Prometheus-E6522C?logo=prometheus&logoColor=white)](https://prometheus.io/)
[![Grafana](https://img.shields.io/badge/Grafana-F46800?logo=grafana&logoColor=white)](https://grafana.com/)

**A production-oriented e-commerce application demonstrating the complete cloud software delivery lifecycle — from source code to secure, automated deployment and active monitoring.**

[Live application](https://smartstore-atgrs7743q-uc.a.run.app) · [Source repository](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone) · [CI/CD runs](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions)

## Table of contents

- [Project overview](#project-overview)
- [Objectives](#objectives)
- [Architecture](#architecture)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [CI/CD pipeline](#cicd-pipeline)
- [Cloud infrastructure](#cloud-infrastructure)
- [Security](#security)
- [Monitoring and alerting](#monitoring-and-alerting)
- [Testing and verification](#testing-and-verification)
- [Getting started](#getting-started)
- [Operations and recovery](#operations-and-recovery)
- [Known limitations](#known-limitations)
- [Engineering lessons](#engineering-lessons)
- [Author](#author)

## Project overview

SmartStore is a full-stack e-commerce application built with Next.js, TypeScript and managed Firebase services. The project focuses on the engineering work required to deliver an application reliably: reproducible builds, infrastructure as code, automated quality gates, container security, controlled releases and operational visibility.

The production application runs on Google Cloud Run. A separate Docker-based development observability environment provides application-level metrics, dashboards and alerting without exposing the production metrics endpoint publicly.

This is a portfolio and academic capstone, not a claim of enterprise certification or complete disaster-recovery readiness.

## Objectives

| Objective | Implementation |
| --- | --- |
| Build a real application | E-commerce storefront, catalog, REST APIs and protected endpoints |
| Containerize and automate | Docker, Docker Compose, GitHub Actions and Bash |
| Deploy to the cloud | Google Cloud Run and Artifact Registry |
| Integrate managed DB and authentication | Cloud Firestore and Firebase Authentication |
| Automate infrastructure | Terraform with remote state in Cloud Storage |
| Monitor and alert | Prometheus, Grafana, Alertmanager, Cloud Monitoring, Cloud Logging and Slack |
| Prepare final submission | GitHub repository, live deployment, Docker/Compose configurations, workflows and architecture diagram |

## Architecture

```mermaid
flowchart TB
    DEV[Developer] --> GIT[Git / GitHub]
    GIT --> CI[GitHub Actions CI]
    CI --> TEST[Source validation and application tests]
    TEST --> BUILD[Docker image build]
    BUILD --> SCAN[Security gates: Trivy, Gitleaks, npm audit]
    SCAN -->|Pass| CD[GitHub Actions CD]
    SCAN -->|Fail| STOP[Block release]
    CD --> WIF[Workload Identity Federation]
    TF[Terraform] --> STATE[Cloud Storage remote state]
    subgraph GCP[Google Cloud production - us-central1]
        IAM[IAM and service accounts]
        AR[Artifact Registry]
        CAND[Cloud Run candidate revision]
        PROD[Cloud Run production revision]
        DB[(Cloud Firestore)]
        AUTH[Firebase Authentication]
        MON[Cloud Monitoring]
        LOG[Cloud Logging]
        UPTIME[HTTPS uptime checks]
        POLICY[Five alert policies]
        AR -->|Immutable image digest| CAND
        CAND -->|Smoke tests pass / promote| PROD
        PROD -->|Application data| DB
        PROD -->|Validate identity tokens| AUTH
        PROD -->|Native metrics| MON
        PROD -->|Logs| LOG
        UPTIME -->|HTTPS health check| PROD
        UPTIME --> MON
        MON --> POLICY
    end
    WIF --> IAM
    CD -->|Publish verified image| AR
    CD -->|Deploy and validate| CAND
    CD -->|Restore previous revision on failure| PROD
    TF -.-> IAM
    TF -.-> AR
    TF -.-> PROD
    TF -.-> MON
    TF -.-> POLICY
    TF -.-> UPTIME
    USER[Customer browser] -->|HTTPS| PROD
    USER -->|Sign in| AUTH
    POLICY --> PSLACK[Slack production alerts]
    subgraph LOCAL[Development observability - Docker / Cloud Shell]
        APP[SmartStore development container]
        PROM[Prometheus]
        GRAF[Grafana]
        AM[Alertmanager]
        VOL[(Docker volumes)]
        PROM -->|Authenticated metrics scrape| APP
        GRAF -->|PromQL queries| PROM
        PROM -->|Alert rules| AM
        PROM --- VOL
        GRAF --- VOL
        AM --- VOL
    end
    AM --> DSLACK[Slack development alerts]
```

Solid arrows represent application, deployment, identity or monitoring interactions; dashed arrows represent infrastructure management. The development monitoring stack is independent of the production Cloud Run telemetry path. The diagram is logical rather than a physical network topology.

## Technology stack

| Area | Tools and services |
| --- | --- |
| Application | Next.js, TypeScript, Node.js, REST APIs, npm |
| Source control | Git, GitHub, GitHub CLI |
| Containers | Docker, Docker Compose, hardened distroless runtime images |
| CI/CD | GitHub Actions, Bash |
| Infrastructure | Terraform, Google Cloud provider, Cloud Storage remote state |
| Cloud hosting | Google Cloud Run, Artifact Registry |
| Managed data and identity | Cloud Firestore, Firebase Authentication |
| Cloud access | IAM, service accounts, Workload Identity Federation |
| Development observability | Prometheus, Grafana, Alertmanager |
| Production observability | Cloud Monitoring, Cloud Logging, HTTPS uptime checks |
| Notifications | Slack |
| Security | Trivy, Gitleaks, npm audit, SHA256 integrity checks |
| Administration and verification | Google Cloud Shell, gcloud, jq, curl |

## Repository structure

Selected known paths (not an exhaustive directory listing):

```text
.
├── .github/workflows/
│   ├── monitoring-build.yaml
│   ├── grafana-build.yaml
│   ├── grafana-runtime.yaml
│   └── terraform-validation.yaml
├── infrastructure/
│   ├── environments/
│   │   ├── bootstrap/
│   │   └── production/
│   │       ├── monitoring.tf
│   │       ├── monitoring-alerting.tf
│   │       └── monitoring-dashboard.json
│   └── modules/cloud-run/main.tf
├── monitoring/
│   ├── alertmanager/alertmanager.slack.yml
│   └── security/
├── scripts/
│   ├── cd/
│   │   ├── deploy-release.sh
│   │   ├── smoke-test.sh
│   │   └── verify-security.sh
│   └── security/scan-image.sh
├── tests/deployment/test-rollback.sh
├── compose.monitoring.yaml
├── compose.monitoring.slack.yaml
├── package-lock.json
└── README.md
```

See the repository for the complete application tree and CI/CD workflow definitions.

## CI/CD pipeline

The release process separates application validation from publication and deployment. Failed tests or security gates prevent promotion.

```mermaid
flowchart LR
    A[Push / pull request] --> B[Source validation]
    B --> C[Unit, integration and browser tests]
    C --> D[Build and scan image]
    D --> E{Quality gates pass?}
    E -->|No| F[Reject release]
    E -->|Yes, production release| G[Independent security verification]
    G --> H[Publish immutable image]
    H --> I[Deploy candidate without traffic]
    I --> J{Smoke tests pass?}
    J -->|Yes| K[Promote traffic]
    J -->|No| L[Abort candidate]
    K --> M[Production smoke tests]
    M -->|Failure| N[Rollback logic]
```

- Source validation includes TypeScript, ESLint, dependency auditing and secret scanning.
- Container builds are validated and scanned before publication.
- GitHub Actions authenticates to Google Cloud using Workload Identity Federation rather than long-lived service account keys.
- Production images are deployed by immutable digest.
- Candidate revisions are validated before traffic promotion; post-promotion checks and rollback logic protect the release process.
- Terraform CI validates configuration without requiring production cloud credentials.

## Cloud infrastructure

| Resource or capability | Purpose |
| --- | --- |
| Cloud Run | Managed container hosting and autoscaling |
| Artifact Registry | Application image storage |
| Cloud Firestore | Managed application database |
| Firebase Authentication | Managed user identity |
| Cloud Storage | Versioned Terraform remote state |
| IAM and service accounts | Runtime and deployment permissions |
| Workload Identity Federation | Short-lived CI/CD cloud authentication |
| Cloud Monitoring resources | Dashboard, uptime check and alert policies |

The accepted infrastructure contains 20 Terraform-managed resources. The latest verified plan on 2026-12-05 reported no changes. Cloud Run release fields are managed by CD, with Terraform lifecycle handling to avoid reverting the deployed release.

## Security

Security controls are integrated throughout the delivery lifecycle:

| Control | Implementation |
| --- | --- |
| Dependency security | npm audit and patched dependency lockfile |
| Secret detection | Gitleaks |
| Container security | Trivy scanning and HIGH/CRITICAL release gates |
| Runtime hardening | Non-root execution, restricted capabilities and resource limits in the development stack |
| Identity | IAM, dedicated service accounts and Workload Identity Federation |
| Release integrity | Immutable image digests and SHA256 evidence checks |
| Application access | Firebase identity tokens and protected REST endpoints |
| Metrics access | Bearer-token-protected development metrics; production metrics endpoint disabled |

The recorded production release scan reported zero HIGH and zero CRITICAL vulnerabilities. This is a point-in-time result, not a guarantee of current or future vulnerability status.

## Monitoring and alerting

### Development observability

The Docker-based development stack includes SmartStore, Prometheus, Grafana and Alertmanager. Prometheus scrapes authenticated application metrics, Grafana visualizes the collected data, and Alertmanager routes firing and resolved notifications to a development Slack channel.

| Component | Local endpoint |
| --- | --- |
| SmartStore | `http://127.0.0.1:8080` |
| Prometheus | `http://127.0.0.1:9091` |
| Grafana | `http://127.0.0.1:3001` |
| Alertmanager | `http://127.0.0.1:9093` |

Previously verified: three healthy scrape targets, six healthy alerting rules and a 12-panel Grafana dashboard. Alert coverage includes availability, HTTP errors, request latency, process memory, database operation failures and missing metrics. Docker volumes retain data across ordinary container restarts, not necessarily Cloud Shell VM replacement.

### Production observability

Production uses native Google Cloud Monitoring and Cloud Logging rather than the development Prometheus stack. The dashboard covers traffic, errors, latency, CPU, memory, instance count and logs. HTTPS uptime checks monitor `/api/health` from multiple geographic locations.

Five production alert policies cover availability, HTTP error rate, CPU utilization, memory utilization and request latency. Notifications use a separate production Slack channel. A temporary synthetic availability incident previously demonstrated firing and resolved delivery; individual threshold policies were not all exercised.

## Testing and verification

Recorded project results:

| Check | Result |
| --- | ---: |
| Unit tests | 457 passed |
| Integration tests | 36 passed |
| Browser tests | 40 passed |
| Total application tests | **533 passed** |
| Production CI/CD jobs | 4/4 successful |
| Terraform-managed resources | 20 |
| Latest Terraform plan changes | 0 |
| Recorded release HIGH vulnerabilities | 0 |
| Recorded release CRITICAL vulnerabilities | 0 |
| Isolated rollback regression tests | 8/8 passed |
| Development Prometheus targets | 3/3 healthy |
| Development alert rules | 6 |
| Production dashboard panels | 8 |
| Production alert policies | 5 |

Production release evidence: [GitHub Actions run 47457826068](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/runs/47457826068).

The production smoke suite verified health, readiness, storefront, catalog and protected endpoints. The final consolidated acceptance run was still awaiting confirmation when this README was drafted.

## Getting started

### Prerequisites

- Git, Node.js and npm compatible with the repository configuration
- Docker with Docker Compose v2
- Terraform and Google Cloud CLI for infrastructure work
- A Google Cloud project and configured Firebase services for cloud-backed application features
- Appropriate IAM permissions and a Slack integration for alert delivery

Clone and inspect the project:

```bash
git clone https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone.git
cd SmartStore-Cloud-DevOps-Capstone
npm ci
npm run
```

Use the scripts listed by `npm run` and the repository's environment configuration to start and test the application. Supply your own Firebase configuration and required credentials through the supported environment mechanism; never commit secrets. The exact local startup variables and emulator setup must be checked against the current source.

### Infrastructure validation

From the repository root, validate the production configuration without initializing the remote backend:

```bash
terraform -chdir=infrastructure/environments/production init -backend=false
terraform -chdir=infrastructure/environments/production validate
```

Use a separate clean working copy for backend-free validation if the existing working directory is already configured for production state. Actual infrastructure planning requires the configured backend, authorized Google Cloud identity and environment-specific variables, including production Slack channel and uptime host. Review all planned changes before applying anything; cloud resources may incur charges.

### Monitoring setup

The monitoring Compose configuration requires verified Prometheus, Grafana and Alertmanager images, an external Docker network, local secret files and environment-specific overrides. Slack delivery additionally requires the Slack Compose configuration and a securely supplied webhook file. Inspect the tracked Compose files and monitoring build workflows before starting the stack. Do not substitute unverified images or expose credentials.

## Operations and recovery

Run the existing production smoke checks against the live deployment:

```bash
bash scripts/cd/smoke-test.sh https://smartstore-atgrs7743q-uc.a.run.app
```

Run the isolated rollback regression suite:

```bash
bash tests/deployment/test-rollback.sh
```

For deployment failures, inspect GitHub Actions logs, Cloud Run revision status, Cloud Logging and Cloud Monitoring. Preserve the previous verified image and revision until the new release passes smoke checks. Rollback must target a known safe release; do not restore an image with unresolved security issues merely because it was previously deployed.

Monitoring images can be rebuilt using the existing monitoring and Grafana workflows, subject to current build and security gates. Recovery also requires the external runtime configuration and secret material. Do not prune monitoring volumes unless data loss is intended.

## Known limitations

- Private GHCR publication was deferred; monitoring build artifacts have limited retention and the development Docker environment is ephemeral.
- Clean-environment deployment reproduction and monitoring data restoration after VM replacement have not been demonstrated.
- Runtime-specific Compose overrides and production Terraform alerting variables remain external prerequisites.
- Vulnerability results are historical; a fresh scan was not performed during final acceptance.
- The dependency fix was verified in source, but direct inspection of the bundled runtime package version was inconclusive.
- Rollback regression tests use isolated mocks; no live production rollback was executed.
- Individual production threshold alerts have not all been independently triggered.
- Rotation of previously exposed credentials remains to be confirmed before final handover.

## Engineering lessons

The most valuable work in this project was not simply connecting cloud services. It was resolving dependency vulnerabilities, adapting hardened monitoring builds, recovering container artifacts, reconciling Terraform state with automated releases and verifying that monitoring and alerting actually worked.

The project demonstrates why infrastructure, security, testing and observability need to be considered together rather than added after deployment.

## Author

**Haris Amjad** — Cloud & DevOps Engineer

[GitHub profile](https://github.com/harisamjad0158) · [SmartStore repository](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone)

---

SmartStore is a cloud engineering and DevSecOps portfolio capstone. See the repository for applicable licensing terms.
