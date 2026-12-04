#!/usr/bin/env bash
set -Eeuo pipefail

MANIFEST="${1:?Manifest JSON file required}"
PARENT="${2:?Parent digest required}"

[[ "$PARENT" =~ ^sha256:[a-f0-9]{64}$ ]]
test -s "$MANIFEST"

jq -er --arg parent "$PARENT" '
    if .schemaVersion != 2 then
        error("Unsupported manifest schema")

    elif (
        .mediaType ==
            "application/vnd.oci.image.index.v1+json"
        or
        .mediaType ==
            "application/vnd.docker.distribution.manifest.list.v2+json"
    ) then
        [
            .manifests[] |
            select(
                .platform.os == "linux" and
                .platform.architecture == "amd64"
            )
        ] |
        if length != 1 then
            error("Expected exactly one Linux AMD64 manifest")
        elif (
            .[0].mediaType !=
                "application/vnd.oci.image.manifest.v1+json"
            and
            .[0].mediaType !=
                "application/vnd.docker.distribution.manifest.v2+json"
        ) then
            error("Unsupported child manifest type")
        elif (
            .[0].digest |
            test("^sha256:[a-f0-9]{64}$")
        ) then
            .[0].digest
        else
            error("Invalid child digest")
        end

    elif (
        .mediaType ==
            "application/vnd.oci.image.manifest.v1+json"
        or
        .mediaType ==
            "application/vnd.docker.distribution.manifest.v2+json"
    ) then
        if (
            (.config.digest |
                test("^sha256:[a-f0-9]{64}$"))
            and
            (.layers | type == "array")
        ) then
            $parent
        else
            error("Invalid image manifest")
        end

    else
        error("Unsupported manifest media type")
    end
' "$MANIFEST"
