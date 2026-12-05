ARG RUNTIME_BASE
FROM ${RUNTIME_BASE}

LABEL org.opencontainers.image.title="SmartStore Hardened Grafana"
LABEL org.opencontainers.image.source="https://github.com/grafana/grafana"
LABEL org.opencontainers.image.version="13.3.2"

COPY --chown=65532:65532 grafana /usr/share/grafana/bin/grafana
COPY public/ /usr/share/grafana/public/
COPY conf/ /usr/share/grafana/conf/
COPY plugins-bundled/ /usr/share/grafana/data/plugins-bundled/
COPY LICENSE /usr/share/grafana/LICENSE

COPY --chown=65532:65532 storage/ /var/lib/grafana/
COPY --chown=65532:65532 provisioning/ /etc/grafana/provisioning/

ENV HOME=/var/lib/grafana \
    GF_PATHS_HOME=/usr/share/grafana \
    GF_PATHS_CONFIG=/usr/share/grafana/conf/defaults.ini \
    GF_PATHS_DATA=/var/lib/grafana \
    GF_PATHS_LOGS=/var/lib/grafana/log \
    GF_PATHS_PLUGINS=/var/lib/grafana/plugins \
    GF_PATHS_PROVISIONING=/etc/grafana/provisioning \
    GF_LOG_MODE=console \
    GF_USERS_ALLOW_SIGN_UP=false \
    GF_AUTH_ANONYMOUS_ENABLED=false \
    GF_ANALYTICS_REPORTING_ENABLED=false \
    GF_ANALYTICS_CHECK_FOR_UPDATES=false

WORKDIR /usr/share/grafana

USER 65532:65532

EXPOSE 3000

ENTRYPOINT ["/usr/share/grafana/bin/grafana", "server"]

CMD ["--homepath=/usr/share/grafana", \
     "--packaging=docker"]
