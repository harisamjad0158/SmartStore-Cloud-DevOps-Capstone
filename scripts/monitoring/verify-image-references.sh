#!/usr/bin/env bash
set -Eeuo pipefail

for VARIABLE in \
    PROMETHEUS_IMAGE \
    GRAFANA_IMAGE \
    ALERTMANAGER_IMAGE
do
    IMAGE="${!VARIABLE:-}"

    if [[ ! "$IMAGE" =~ ^[^[:space:]@]+@sha256:[a-f0-9]{64}$ ]]
    then
        echo "FAIL: $VARIABLE requires an immutable digest"
        exit 1
    fi

    echo "PASS: $VARIABLE uses an immutable digest"
done

printf '\033[1;32mIMAGE REFERENCES VERIFIED\033[0m\n'
