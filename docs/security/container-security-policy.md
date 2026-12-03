# SmartStore Container Security Policy

- Zero HIGH vulnerabilities permitted.
- Zero CRITICAL vulnerabilities permitted.
- Unfixed vulnerabilities must not be ignored.
- No vulnerability exceptions or suppression.
- Scan the complete application image.
- Block publication and deployment on failure.
- Pin production base images by digest.
- Repeat regression tests after runtime changes.
- Enforce this policy in CI/CD.

## Current status

Distroless application: 2 HIGH findings.
Chainguard base: 0 HIGH, 0 CRITICAL findings.
Chainguard Node.js version compatibility: pending.
Complete application security acceptance: pending.

## Product assets

Permission to publish all ten product images
has been confirmed by the project owner.
