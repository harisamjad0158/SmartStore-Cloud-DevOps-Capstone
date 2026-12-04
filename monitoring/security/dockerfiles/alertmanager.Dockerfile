ARG RUNTIME_BASE
FROM ${RUNTIME_BASE}

LABEL org.opencontainers.image.title="SmartStore Hardened Alertmanager"
LABEL org.opencontainers.image.source="https://github.com/prometheus/alertmanager"
LABEL org.opencontainers.image.licenses="Apache-2.0"

COPY --chown=65532:65532 alertmanager /bin/alertmanager
COPY --chown=65532:65532 amtool /bin/amtool

COPY alertmanager.yml /etc/alertmanager/alertmanager.yml
COPY LICENSE NOTICE /

COPY --chown=65532:65532 storage/ /alertmanager/

WORKDIR /alertmanager

USER 65532:65532

EXPOSE 9093

ENTRYPOINT ["/bin/alertmanager"]

CMD ["--config.file=/etc/alertmanager/alertmanager.yml", \
     "--storage.path=/alertmanager"]
