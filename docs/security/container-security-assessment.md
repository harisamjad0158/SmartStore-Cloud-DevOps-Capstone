# SmartStore Container Security Assessment

## Runtime

- Application image: smartstore:1.1.0
- Runtime: Distroless Node.js 24.23.0
- Operating system: Debian 13.8
- Runtime user: 65532:65532
- Architecture: amd64
- Base image pinned by digest
- No standard shell or npm executable

## Security optimization

| Metric | Bookworm | Distroless |
|---|---:|---:|
| Reported image size | 403 MB | 287 MB |
| High/critical findings | 39 | 2 |

Historical scan results may use different vulnerability
database snapshots.

## Remaining vulnerabilities

| CVE | Package | Severity | Status |
|---|---|---|---|
| CVE-2026-107494 | libssl3t64 | HIGH | fix_deferred |
| CVE-2026-124709 | libssl3t64 | HIGH | fix_deferred |

Installed version: 3.5.9-1~deb13u1

Both findings concern OpenSSL QUIC denial-of-service
conditions. No fixed package version was reported.

## Existing security controls

- Non-root runtime
- All Linux capabilities dropped
- No-new-privileges enabled
- Non-privileged container
- Localhost-only TCP port publication
- 1 GiB memory limit
- 1 CPU limit
- Firebase authentication and authorization
- Server-side input validation

## Exposure assessment

SmartStore uses a conventional Node.js HTTP server.
QUIC functionality is not intentionally configured.

Applicability assessment remains pending.
The absence of a configured QUIC server does not
independently establish that the findings are inapplicable.

## Security decision

Strict vulnerability gate: FAIL.

Local functional testing may continue.
Public deployment approval remains pending.

No vulnerability suppression or risk exception has
been approved.

## Remediation plan

- Monitor upstream security advisories.
- Rebuild using a patched runtime when available.
- Repeat vulnerability scanning.
- Repeat application regression testing.
- Record any explicitly approved risk exception.


## Runtime exposure verification

Local runtime inspection on 2026-12-03 established:

- No QUIC references found in inspected application source.
- No NODE_OPTIONS configured.
- Application listens on TCP port 8080.
- No UDP or UDP6 sockets observed during inspection.
- Node.js version: 24.23.0.
- OpenSSL version: 3.5.9.

These observations suggest reduced exposure to the
reported QUIC vulnerabilities but do not establish
complete non-applicability.

Strict vulnerability gate remains FAIL.
No vulnerability exception has been approved.
