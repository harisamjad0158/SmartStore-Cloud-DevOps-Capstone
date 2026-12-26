# SmartStore: Cloud DevOps and DevSecOps Capstone

[![Continuous Deployment](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/workflows/cd.yaml/badge.svg?branch=main)](https://github.com/harisamjad0158/SmartStore-Cloud-DevOps-Capstone/actions/workflows/cd.yaml)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org/)
[![Google Cloud Run](https://img.shields.io/badge/Google%20Cloud-Cloud%20Run-4285F4?logo=googlecloud&logoColor=white)](https://cloud.google.com/run)
[![Terraform](https://img.shields.io/badge/Terraform-1.17-844FBA?logo=terraform&logoColor=white)](https://www.terraform.io/)
[![Trivy](https://img.shields.io/badge/Trivy-release%20gate-1904DA?logo=trivy&logoColor=white)](https://trivy.dev/)


<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1400 1330" role="img" aria-labelledby="t d" xmlns:c2pa="http://c2pa.org/manifest">
<title id="t">SmartStore on Google Cloud: DevSecOps architecture</title>
<desc id="d">A push to GitHub starts two parallel GitHub Actions jobs for source checks and Firebase emulator tests. Both must pass before the container is built, checked and scanned with Trivy. On the main branch the verified bundle is scanned again, published to Artifact Registry by digest and deployed to Cloud Run without traffic. After smoke tests it is promoted, with rollback on failure. Cloud Run uses Firestore and Firebase Authentication. Cloud Monitoring sends alerts to Slack. Terraform manages the Google Cloud resources. A separate Docker Compose stack runs Prometheus, Grafana and Alertmanager for development.</desc>
<!-- Icons: Lucide, ISC License, https://lucide.dev/license -->
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a1024"/><stop offset=".55" stop-color="#141230"/><stop offset="1" stop-color="#33131f"/></linearGradient>
<linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3750"/><stop offset="1" stop-color="#1b2338"/></linearGradient>
<marker id="a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 .6L7 4L0 7.4z" fill="#aebbd3"/></marker>
<marker id="v" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 .6L7 4L0 7.4z" fill="#b794f6"/></marker></defs>
<style>text{font-family:Inter,"Segoe UI",Helvetica,Arial,sans-serif;fill:#f1f5f9}.h{font-size:27px;font-weight:700}.g{font-size:15px;font-weight:600}.n{font-size:14px;font-weight:600;text-anchor:middle}.s{font-size:12.5px;fill:#b3c0d6;text-anchor:middle}.k{font-size:13px;fill:#cbd5e1}.j{font-size:12.5px;fill:#93a4c3}
.l{fill:none;stroke:#8b9bb8;stroke-width:1.6}.q{fill:none;stroke:#b794f6;stroke-width:1.6;stroke-dasharray:6 5}.m{fill:none;stroke:#ffb454;stroke-width:5;stroke-linecap:round;stroke-dasharray:.1 119.9;animation:f 3.6s linear infinite}@keyframes f{from{stroke-dashoffset:120}to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){.m{animation:none;opacity:0}}</style>
<rect width="1400" height="1330" rx="18" fill="url(#bg)"/>
<text x="36" y="50" class="h">SmartStore on Google Cloud: DevSecOps architecture</text>
<path d="M968 43H1010" class="l" marker-end="url(#a)"/><text x="1020" y="48" class="k">delivery and data flow</text><path d="M1186 43H1228" class="q" marker-end="url(#v)"/><text x="1238" y="48" class="k">managed by code</text>
<rect x="210" y="85" width="1150" height="330" rx="14" fill="#7f8fb0" fill-opacity="0.04" stroke="#7f8fb0" stroke-opacity=".75" stroke-width="1.4" stroke-dasharray="7 6"/><text x="228" y="112" class="g">Continuous integration: GitHub Actions</text>
<rect x="210" y="452" width="1150" height="170" rx="14" fill="#38bdf8" fill-opacity="0.05" stroke="#38bdf8" stroke-opacity=".75" stroke-width="1.4"/><text x="228" y="479" class="g">Continuous deployment: GitHub Actions, main branch only</text>
<rect x="210" y="680" width="970" height="370" rx="14" fill="#5b8def" fill-opacity="0.07" stroke="#5b8def" stroke-opacity=".75" stroke-width="1.4"/><text x="980" y="707" class="g">Google Cloud, us-central1</text>
<rect x="285" y="718" width="350" height="166" rx="14" fill="#5b8def" fill-opacity="0.06" stroke="#5b8def" stroke-opacity=".75" stroke-width="1.4" stroke-dasharray="5 5"/><text x="421" y="745" class="g">Cloud Run</text>
<rect x="1210" y="680" width="150" height="210" rx="14" fill="#b794f6" fill-opacity="0.07" stroke="#b794f6" stroke-opacity=".75" stroke-width="1.4"/><text x="1228" y="707" class="g">Provisioning</text>
<rect x="210" y="1092" width="1150" height="200" rx="14" fill="#fb923c" fill-opacity="0.05" stroke="#fb923c" stroke-opacity=".75" stroke-width="1.4" stroke-dasharray="7 6"/><text x="228" y="1119" class="g">Development monitoring: Docker Compose, separate from production</text>
<text x="1285" y="872" class="s" style="font-size:12px">state in Cloud Storage</text>
<path d="M80 244L80 286" class="l" marker-end="url(#a)"/><path d="M80 244L80 286" class="m"/>
<path d="M114 320L176 320Q185 320 185 311L185 189Q185 180 194 180L256 180" class="l" marker-end="url(#a)"/><path d="M114 320L176 320Q185 320 185 311L185 189Q185 180 194 180L256 180" class="m"/>
<path d="M185 320L256 320" class="l" marker-end="url(#a)"/><path d="M185 320L256 320" class="m"/>
<path d="M324 180L416 180" class="l" marker-end="url(#a)"/><path d="M324 180L416 180" class="m"/>
<path d="M484 180L576 180" class="l" marker-end="url(#a)"/><path d="M484 180L576 180" class="m"/>
<path d="M644 180L736 180" class="l" marker-end="url(#a)"/><path d="M644 180L736 180" class="m"/>
<path d="M324 320L496 320" class="l" marker-end="url(#a)"/><path d="M324 320L496 320" class="m"/>
<path d="M564 320L736 320" class="l" marker-end="url(#a)"/><path d="M564 320L736 320" class="m"/>
<path d="M804 180L876 180Q885 180 894 180L966 180" class="l" marker-end="url(#a)"/><path d="M804 180L876 180Q885 180 894 180L966 180" class="m"/>
<path d="M804 320L876 320Q885 320 885 311L885 180.5Q885 180 885.5 180L886 180" class="l"/><path d="M804 320L876 320Q885 320 885 311L885 180.5Q885 180 885.5 180L886 180" class="m"/>
<path d="M1034 180L1206 180" class="l" marker-end="url(#a)"/><path d="M1034 180L1206 180" class="m"/>
<path d="M1240 254L1240 286" class="l" marker-end="url(#a)"/><path d="M1240 254L1240 286" class="m"/>
<path d="M1206 320L1034 320" class="l" marker-end="url(#a)"/><path d="M1206 320L1034 320" class="m"/>
<path d="M1000 394L1000 429Q1000 438 1009 438L1231 438Q1240 438 1240 447L1240 501" class="l" marker-end="url(#a)"/><path d="M1000 394L1000 429Q1000 438 1009 438L1231 438Q1240 438 1240 447L1240 501" class="m"/>
<path d="M1206 535L1104 535" class="l" marker-end="url(#a)"/><path d="M1206 535L1104 535" class="m"/>
<path d="M1036 535L934 535" class="l" marker-end="url(#a)"/><path d="M1036 535L934 535" class="m"/>
<path d="M866 535L764 535" class="l" marker-end="url(#a)"/><path d="M866 535L764 535" class="m"/>
<path d="M696 535L584 535" class="l" marker-end="url(#a)"/><path d="M696 535L584 535" class="m"/>
<path d="M516 535L404 535" class="l" marker-end="url(#a)"/><path d="M516 535L404 535" class="m"/>
<path d="M730 609L730 646Q730 655 739 655L751 655Q760 655 760 664L760 766" class="l" marker-end="url(#a)"/><path d="M730 609L730 646Q730 655 739 655L751 655Q760 655 760 664L760 766" class="m"/>
<path d="M550 609L550 766" class="l" marker-end="url(#a)"/><path d="M550 609L550 766" class="m"/>
<path d="M370 609L370 766" class="l" marker-end="url(#a)"/><path d="M370 609L370 766" class="m"/>
<path d="M726 800L584 800" class="l" marker-end="url(#a)"/><path d="M726 800L584 800" class="m"/>
<path d="M114 800L336 800" class="l" marker-end="url(#a)"/><path d="M114 800L336 800" class="m"/>
<path d="M370 874L370 931" class="l" marker-end="url(#a)"/><path d="M370 874L370 931" class="m"/>
<path d="M370 902L541 902Q550 902 550 911L550 931" class="l" marker-end="url(#a)"/><path d="M370 902L541 902Q550 902 550 911L550 931" class="m"/>
<path d="M550 902L751 902Q760 902 760 911L760 931" class="l" marker-end="url(#a)"/><path d="M550 902L751 902Q760 902 760 911L760 931" class="m"/>
<path d="M760 902L841 902Q850 902 850 911L850 956Q850 965 859 965L906 965" class="l" marker-end="url(#a)"/><path d="M760 902L841 902Q850 902 850 911L850 956Q850 965 859 965L906 965" class="m"/>
<path d="M940 874L940 931" class="l" marker-end="url(#a)"/><path d="M940 874L940 931" class="m"/>
<path d="M974 965L1066 965" class="l" marker-end="url(#a)"/><path d="M974 965L1066 965" class="m"/>
<path d="M1134 965L1251 965" class="l" marker-end="url(#a)"/><path d="M1134 965L1251 965" class="m"/>
<path d="M1251 790L1186 790" class="q" marker-end="url(#v)"/>
<path d="M364 1195L526 1195" class="l" marker-end="url(#a)"/><path d="M364 1195L526 1195" class="m"/>
<path d="M594 1195L746 1195" class="l" marker-end="url(#a)"/><path d="M594 1195L746 1195" class="m"/>
<path d="M674 1195L674 1142Q674 1133 683 1133L881 1133Q890 1133 890 1142L890 1186Q890 1195 899 1195L966 1195" class="l" marker-end="url(#a)"/><path d="M674 1195L674 1142Q674 1133 683 1133L881 1133Q890 1133 890 1142L890 1186Q890 1195 899 1195L966 1195" class="m"/>
<path d="M1034 1195L1186 1195" class="l" marker-end="url(#a)"/><path d="M1034 1195L1186 1195" class="m"/>
<rect x="50" y="140" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(65 155) scale(1.25)" fill="none" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></g><text x="80" y="218" class="n">Developer</text><text x="80" y="235" class="s">push / pull request</text>
<rect x="50" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(65 305) scale(1.25)" fill="none" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6a9 9 0 0 0-9 9V3"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/></g><text x="80" y="368" class="n">GitHub</text><text x="80" y="385" class="s">source code</text>
<rect x="260" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(275 165) scale(1.25)" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/></g><text x="290" y="228" class="n">Gitleaks</text><text x="290" y="245" class="s">secret scan</text>
<rect x="420" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(435 165) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v17.5A2.5 2.5 0 0 1 6.5 22A2.5 2.5 0 0 1 4 19.5V2"/><path d="M20 2v17.5a2.5 2.5 0 0 1-2.5 2.5a2.5 2.5 0 0 1-2.5-2.5V2"/><path d="M3 2h7"/><path d="M14 2h7"/><path d="M9 16H4"/><path d="M20 16h-5"/></g><text x="450" y="228" class="n">Vitest</text><text x="450" y="245" class="s">457 unit tests</text>
<rect x="580" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(595 165) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/></g><text x="610" y="228" class="n">tsc + ESLint</text><text x="610" y="245" class="s">code quality</text>
<rect x="740" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(755 165) scale(1.25)" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V12"/><path d="M20.27 18.27 22 20"/><path d="M21 10.498V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l.98-.559"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/><circle cx="18.5" cy="16.5" r="2.5"/></g><text x="770" y="228" class="n">npm audit</text><text x="770" y="245" class="s">blocks high, critical</text>
<rect x="260" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(275 305) scale(1.25)" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4"/></g><text x="290" y="368" class="n">Firebase emulators</text><text x="290" y="385" class="s">isolated test data</text>
<rect x="500" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(515 305) scale(1.25)" fill="none" stroke="#38d3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></g><text x="530" y="368" class="n">API tests</text><text x="530" y="385" class="s">orders and admin</text>
<rect x="740" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(755 305) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 10 2 2 4-4"/><rect width="20" height="14" x="2" y="3" rx="2"/><path d="M12 17v4"/><path d="M8 21h8"/></g><text x="770" y="368" class="n">Playwright</text><text x="770" y="385" class="s">40 browser tests</text>
<rect x="970" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(985 165) scale(1.25)" fill="none" stroke="#6ea8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z"/><path d="M10 21.9V14L2.1 9.1"/><path d="m10 14 11.9-6.9"/><path d="M14 19.8v-8.1"/><path d="M18 17.5V9.4"/></g><text x="1000" y="228" class="n">Docker build</text><text x="1000" y="245" class="s">pinned base images</text>
<rect x="1210" y="150" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1225 165) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></g><text x="1240" y="228" class="n">Runtime check</text><text x="1240" y="245" class="s">non-root, no caps</text>
<rect x="1210" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1225 305) scale(1.25)" fill="none" stroke="#38d3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/></g><text x="1240" y="368" class="n">Trivy</text><text x="1240" y="385" class="s">blocks high, critical</text>
<rect x="970" y="290" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(985 305) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22V12"/><path d="m16 17 2 2 4-4"/><path d="M21 11.127V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.729l7 4a2 2 0 0 0 2 .001l1.32-.753"/><path d="M3.29 7 12 12l8.71-5"/><path d="m7.5 4.27 8.997 5.148"/></g><text x="1000" y="368" class="n">Release bundle</text><text x="1000" y="385" class="s">SHA-256 checksums</text>
<rect x="1210" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1225 520) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m16 9-5.5 5.5L8 12"/></g><text x="1240" y="583" class="n">Verify bundle</text><text x="1240" y="600" class="s">checksums, commit</text>
<rect x="1040" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1055 520) scale(1.25)" fill="none" stroke="#38d3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><path d="m16 16-1.9-1.9"/></g><text x="1070" y="583" class="n">Trivy again</text><text x="1070" y="600" class="s">independent scan</text>
<rect x="870" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(885 520) scale(1.25)" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/><path d="M14 13.12c0 2.38 0 6.38-1 8.88"/><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/><path d="M2 12a10 10 0 0 1 18-6"/><path d="M2 16h.01"/><path d="M21.8 16c.2-2 .131-5.354 0-6"/><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/><path d="M8.65 22c.21-.66.45-1.32.57-2"/><path d="M9 6.8a6 6 0 0 1 9 5.2v2"/></g><text x="900" y="583" class="n">Keyless login</text><text x="900" y="600" class="s">Workload Identity</text>
<rect x="700" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(715 520) scale(1.25)" fill="none" stroke="#6ea8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 13v8"/><path d="M5 16.75A7 7 0 1115.71 9h1.79a4.5 4.5 0 011.5 8.742"/><path d="m9 16 3-3 3 3"/></g><text x="730" y="583" class="n">Publish image</text><text x="730" y="600" class="s">by digest</text>
<rect x="520" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(535 520) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/></g><text x="550" y="583" class="n">Deploy candidate</text><text x="550" y="600" class="s">0% traffic</text>
<rect x="340" y="505" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(355 520) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09"/><path d="M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05"/></g><text x="370" y="583" class="n">Smoke test, promote</text><text x="370" y="600" class="s">rollback on failure</text>
<rect x="50" y="770" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(65 785) scale(1.25)" fill="none" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></g><text x="80" y="848" class="n">Customer</text><text x="80" y="865" class="s">HTTPS</text>
<rect x="340" y="770" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(355 785) scale(1.25)" fill="none" stroke="#6ea8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></g><text x="370" y="848" class="n">Live revision</text><text x="370" y="865" class="s">Next.js, 0 to 2 instances</text>
<rect x="520" y="770" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(535 785) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/></g><text x="550" y="848" class="n">Candidate</text><text x="550" y="865" class="s">tagged test URL</text>
<rect x="730" y="770" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(745 785) scale(1.25)" fill="none" stroke="#6ea8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/></g><text x="760" y="848" class="n">Artifact Registry</text><text x="760" y="865" class="s">immutable tags</text>
<rect x="910" y="770" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(925 785) scale(1.25)" fill="none" stroke="#4ade80" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></g><text x="940" y="848" class="n">Uptime checks</text><text x="940" y="865" class="s">/api/health, 3 regions</text>
<rect x="340" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(355 950) scale(1.25)" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></g><text x="370" y="1013" class="n">Cloud Firestore</text><text x="370" y="1030" class="s">products, orders</text>
<rect x="520" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(535 950) scale(1.25)" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21a8 8 0 0 1 13.292-6"/><circle cx="10" cy="8" r="5"/><path d="m16 19 2 2 4-4"/></g><text x="550" y="1013" class="n">Firebase Auth</text><text x="550" y="1030" class="s">customer, admin</text>
<rect x="730" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(745 950) scale(1.25)" fill="none" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/></g><text x="760" y="1013" class="n">Cloud Logging</text><text x="760" y="1030" class="s">structured logs</text>
<rect x="910" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(925 950) scale(1.25)" fill="none" stroke="#38d3ee" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></g><text x="940" y="1013" class="n">Cloud Monitoring</text><text x="940" y="1030" class="s">8-panel dashboard</text>
<rect x="1070" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1085 950) scale(1.25)" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 18v-6a5 5 0 1 1 10 0v6"/><path d="M5 21a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-1a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z"/><path d="M21 12h1"/><path d="M18.5 4.5 18 5"/><path d="M2 12h1"/><path d="M12 2v1"/><path d="m4.929 4.929.707.707"/><path d="M12 12v6"/></g><text x="1100" y="1013" class="n">Alert policies</text><text x="1100" y="1030" class="s">5 policies</text>
<rect x="1255" y="935" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1270 950) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></g><text x="1285" y="1013" class="n">Slack</text><text x="1285" y="1030" class="s">production alerts</text>
<rect x="1255" y="760" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1270 775) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 22V7a1 1 0 0 0-1-1H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5a1 1 0 0 0-1-1H2"/><rect x="14" y="2" width="8" height="8" rx="1"/></g><text x="1285" y="838" class="n">Terraform</text><text x="1285" y="855" class="s">20 resources</text>
<rect x="300" y="1165" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(315 1180) scale(1.25)" fill="none" stroke="#6ea8ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 7.7c0-.6-.4-1.2-.8-1.5l-6.3-3.9a1.72 1.72 0 0 0-1.7 0l-10.3 6c-.5.2-.9.8-.9 1.4v6.6c0 .5.4 1.2.8 1.5l6.3 3.9a1.72 1.72 0 0 0 1.7 0l10.3-6c.5-.3.9-1 .9-1.5Z"/><path d="M10 21.9V14L2.1 9.1"/><path d="m10 14 11.9-6.9"/><path d="M14 19.8v-8.1"/><path d="M18 17.5V9.4"/></g><text x="330" y="1243" class="n">SmartStore</text><text x="330" y="1260" class="s">development container</text>
<rect x="530" y="1165" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(545 1180) scale(1.25)" fill="none" stroke="#fb923c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></g><text x="560" y="1243" class="n">Prometheus</text><text x="560" y="1260" class="s">6 alert rules</text>
<rect x="750" y="1165" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(765 1180) scale(1.25)" fill="none" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/></g><text x="780" y="1243" class="n">Grafana</text><text x="780" y="1260" class="s">12-panel dashboard</text>
<rect x="970" y="1165" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(985 1180) scale(1.25)" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M22 8c0-2.3-.8-4.3-2-6"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/><path d="M4 2C2.8 3.7 2 5.7 2 8"/></g><text x="1000" y="1243" class="n">Alertmanager</text><text x="1000" y="1260" class="s">routes alerts</text>
<rect x="1190" y="1165" width="60" height="60" rx="13" fill="url(#tile)" stroke="#4a5878"/><g transform="translate(1205 1180) scale(1.25)" fill="none" stroke="#b794f6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/></g><text x="1220" y="1243" class="n">Slack</text><text x="1220" y="1260" class="s">development alerts</text>
<metadata><c2pa:manifest>AAAWgmp1bWIAAAAeanVtZGMycGEAEQAQgAAAqgA4m3EDYzJwYQAAABZcanVtYgAAAEdqdW1kYzJtYQARABCAAACqADibcQN1cm46YzJwYToyODhhOWYzMy0wNDlmLTQxNWQtODdhNy02OTM2MTQzNWFhY2UAAAADl2p1bWIAAAApanVtZGMyYXMAEQAQgAAAqgA4m3EDYzJwYS5hc3NlcnRpb25zAAAAALxqdW1iAAAARGp1bWRjYm9yABEAEIAAAKoAOJtxE2MycGEuaW5ncmVkaWVudC52MwAAAAAYYzJzaMyGENF4ggM96ltN1uN7yzQAAABwY2JvcqNpZGM6Zm9ybWF0bWltYWdlL3N2Zyt4bWxqaW5zdGFuY2VJRHgseG1wOmlpZDphY2NmY2RiOC03YzEzLTQ2NDMtOTViYS0xZWE4N2U0MmU2YmRscmVsYXRpb25zaGlwaHBhcmVudE9mAAAB4mp1bWIAAABBanVtZGNib3IAEQAQgAAAqgA4m3ETYzJwYS5hY3Rpb25zLnYyAAAAABhjMnNoCPgMJHGmWulr63cD5+/bUQAAAZljYm9yomdhY3Rpb25zgqJmYWN0aW9ua2MycGEub3BlbmVkanBhcmFtZXRlcnOha2luZ3JlZGllbnRzgaJjdXJseC1zZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmluZ3JlZGllbnQudjNkaGFzaFgg6L2P11KT4MV8Swb42E3l7VZFsa+22kU6zhZYdOizfUikZmFjdGlvbngdY29tLmFudGhyb3BpYy5jbGF1ZGUucHJvdmlkZWRqcGFyYW1ldGVyc6F4H2NvbS5hbnRocm9waWMub3JpZ2luLWNvbmZpZGVuY2VndW5rbm93bmtkZXNjcmlwdGlvbnhmQ2xhdWRlIHByb3ZpZGVkIHRoaXMgZmlsZSBhdCB0aGUgcmVxdWVzdCBvZiBhIHVzZXIgYW5kIG1heSBoYXZlIGNyZWF0ZWQgb3IgbW9kaWZpZWQgdGhlIGZpbGUgY29udGVudHMubXNvZnR3YXJlQWdlbnShZG5hbWVmQ2xhdWRlcmFsbEFjdGlvbnNJbmNsdWRlZPUAAADIanVtYgAAAEBqdW1kY2JvcgARABCAAACqADibcRNjMnBhLmhhc2guZGF0YQAAAAAYYzJzaPa1LsBg63KrKxO5nxAzBdcAAACAY2JvcqVjYWxnZnNoYTI1NmNwYWRMAAAAAAAAAAAAAAAAZGhhc2hYIMstUHCv3BEY1za905D5AgVjsexbuM47/DrSKTNwZVa9ZG5hbWVuanVtYmYgbWFuaWZlc3RqZXhjbHVzaW9uc4GiZXN0YXJ0GWpsZmxlbmd0aBkeBAAAAj5qdW1iAAAAJ2p1bWRjMmNsABEAEIAAAKoAOJtxA2MycGEuY2xhaW0udjIAAAACD2Nib3KlY2FsZ2ZzaGEyNTZpc2lnbmF0dXJleE1zZWxmI2p1bWJmPS9jMnBhL3VybjpjMnBhOjI4OGE5ZjMzLTA0OWYtNDE1ZC04N2E3LTY5MzYxNDM1YWFjZS9jMnBhLnNpZ25hdHVyZWppbnN0YW5jZUlEeCx4bXA6aWlkOjEwYzZjNTg0LWViZDUtNGE3Yy04Yjk4LTc0NmY4MzUzMWM5NXJjcmVhdGVkX2Fzc2VydGlvbnODomN1cmx4LXNlbGYjanVtYmY9YzJwYS5hc3NlcnRpb25zL2MycGEuaW5ncmVkaWVudC52M2RoYXNoWCDovY/XUpPgxXxLBvjYTeXtVkWxr7baRTrOFlh06LN9SKJjdXJseCpzZWxmI2p1bWJmPWMycGEuYXNzZXJ0aW9ucy9jMnBhLmFjdGlvbnMudjJkaGFzaFggJ1yV4UZprRaGiEOqhGT9MZ34AHZSIjIHbnEfpUKWAumiY3VybHgpc2VsZiNqdW1iZj1jMnBhLmFzc2VydGlvbnMvYzJwYS5oYXNoLmRhdGFkaGFzaFggC3Q77cjpF1Qcn5PTAKe6032VVJhzMoqm+A0en5bedrh0Y2xhaW1fZ2VuZXJhdG9yX2luZm+jZG5hbWVvQW50aHJvcGljIEZpbGVzZ3ZlcnNpb25lMS4wLjBrc3BlY1ZlcnNpb25lMi40LjAAABA4anVtYgAAAChqdW1kYzJjcwARABCAAACqADibcQNjMnBhLnNpZ25hdHVyZQAAABAIY2JvctKEWQISogEmGCFZAgowggIGMIIBjaADAgECAhRA5aAK7sI50L64g/oGQgU9Z1UTADAKBggqhkjOPQQDAzBJMRcwFQYDVQQKEw5BbnRocm9waWMsIFBCQzEuMCwGA1UEAxMlQW50aHJvcGljIENvbnRlbnQgQ3JlZGVudGlhbHMgUm9vdCBDQTAeFw0yNjA4MDcxODQzNTZaFw0yODA4MDYxOTQzNTZaMEQxFzAVBgNVBAoTDkFudGhyb3BpYywgUEJDMSkwJwYDVQQDEyBBbnRocm9waWMgQ2xhdWRlIENvbnRlbnQgU2lnbmluZzBZMBMGByqGSM49AgEGCCqGSM49AwEHA0IABJh6CmvLUBgFFNU0vUKlOVtE6djd17L5SuwX0LemFisBM3dkd/3cyjxFA3Qo5S46fX0/ihY0VZ7mfb9KF703t5OjWDBWMA4GA1UdDwEB/wQEAwIHgDAVBgNVHSUEDjAMBgorBgEEAYPoXgIBMAwGA1UdEwEB/wQCMAAwHwYDVR0jBBgwFoAUzlHiBIFOZFsj+OPEz5o+nMHXXMIwCgYIKoZIzj0EAwMDZwAwZAIwMXMdFJ4BetLLVY7ORuE9noqbbAZOZn/aArXyTwFAZfKrPzxF2vPoJNf1+UCdg1XGAjBwX1zd9WGqYkqmL5SFqw1QySjr1zJfpJM9+1rdDwSPLMOPOjKuiXjoU/pUUeG9RwmhY3BhZFkNngAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPZYQGK9QAUqg7ZHngsLlZyalNT1wHMKr27N+iRMDBd1zR2Gxi5mXSy5p5xN1U2LXvRQRX/1IlsoC0WSqc44NjvbACo=</c2pa:manifest></metadata></svg>


<img width="158" height="150" alt="smartstore-architecture" src="https://github.com/user-attachments/assets/e05465a4-b0f8-4739-a100-260af84d7794" />



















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
