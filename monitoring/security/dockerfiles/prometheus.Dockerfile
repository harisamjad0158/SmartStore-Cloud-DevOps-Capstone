ARG RUNTIME_BASE
FROM ${RUNTIME_BASE}

LABEL org.opencontainers.image.title="SmartStore Hardened Prometheus"
LABEL org.opencontainers.image.source="https://github.com/prometheus/prometheus"
LABEL org.opencontainers.image.licenses="Apache-2.0"

COPY --chown=65532:65532 prometheus /bin/prometheus
COPY --chown=65532:65532 promtool /bin/promtool

COPY prometheus.yml /etc/prometheus/prometheus.yml
COPY LICENSE NOTICE /

COPY --chown=65532:65532 storage/ /prometheus/

WORKDIR /prometheus

USER 65532:65532

EXPOSE 9090

ENTRYPOINT ["/bin/prometheus"]

CMD ["--config.file=/etc/prometheus/prometheus.yml", \
     "--storage.tsdb.path=/prometheus"]
