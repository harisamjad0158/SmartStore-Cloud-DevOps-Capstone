# SmartStore Docker Acceptance Report

## Application

- Application: SmartStore
- Container version: 1.1.0
- Runtime: Distroless Debian 13
- Node.js: 24.23.0
- Runtime UID: 65532
- Local endpoint: http://127.0.0.1:8083

## Regression testing

| Test suite | Passed | Total |
|---|---:|---:|
| Unit tests | 371 | 371 |
| Catalog integration | 25 | 25 |
| Storefront integration | 15 | 15 |
| Order security | 12 | 12 |
| Customer transactions | 18 | 18 |
| Administrator integration | 18 | 18 |
| Total | 459 | 459 |

## Runtime verification

- Docker Compose: Healthy
- Firestore connectivity: PASS
- Firebase Admin authentication: PASS
- Product count: 10
- Inventory count: 201
- Non-root execution: PASS
- Resource limits: PASS
- Linux capabilities dropped: PASS
- Localhost-only port publication: PASS

## Optimization

- Original image: 403 MB
- Optimized image: 287 MB
- Image size reduction: 28.8%
- Historical high/critical findings: 39 to 2
- Critical findings in optimized image: 0

## Acceptance decision

Functional acceptance: PASS.
Container configuration baseline: PASS.
Strict vulnerability acceptance: FAIL.

Two high-severity OpenSSL findings remain unresolved.

Public deployment remains conditional on security
acceptance and product image publication rights.

Browser-based end-to-end testing remains outstanding.
