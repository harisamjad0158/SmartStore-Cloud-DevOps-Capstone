#!/usr/bin/env python3

"""Verify a published image against its original CI archive."""

import argparse
import hashlib
import json
import re
import sys
import tarfile
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return "sha256:" + hashlib.sha256(data).hexdigest()


def valid_digest(value):
    return isinstance(value, str) and bool(
        re.fullmatch(r"sha256:[a-f0-9]{64}", value)
    )


def blob_digest(path):
    match = re.fullmatch(
        r"blobs/sha256/([a-f0-9]{64})", path
    )

    require(match is not None, "Invalid OCI blob path")

    return "sha256:" + match.group(1)


def read_member(archive, name):
    member = archive.getmember(name)

    require(member.isfile(), "Expected regular archive file")

    stream = archive.extractfile(member)

    require(stream is not None, "Archive member unavailable")

    return stream.read()


def inspect_archive(archive_path, expected_tag):
    with tarfile.open(archive_path, "r:gz") as archive:
        manifest = json.loads(
            read_member(archive, "manifest.json")
        )

        require(
            isinstance(manifest, list)
            and len(manifest) == 1,
            "Expected exactly one application image"
        )

        image = manifest[0]

        require(
            expected_tag in (image.get("RepoTags") or []),
            "Unexpected archive image tag"
        )

        config_path = image["Config"]
        config_bytes = read_member(archive, config_path)
        config_digest = digest(config_bytes)

        require(
            config_digest == blob_digest(config_path),
            "Configuration blob digest mismatch"
        )

        config = json.loads(config_bytes)

        require(
            config.get("architecture") == "amd64",
            "Incorrect architecture"
        )

        require(
            config.get("os") == "linux",
            "Incorrect operating system"
        )

        require(
            config["config"].get("User") == "65532:65532",
            "Incorrect runtime user"
        )

        layers = [
            blob_digest(path)
            for path in image["Layers"]
        ]

        diff_ids = config["rootfs"]["diff_ids"]

        require(
            bool(layers) and len(layers) == len(diff_ids),
            "Invalid filesystem layer count"
        )

        require(
            all(valid_digest(item) for item in diff_ids),
            "Invalid filesystem layer identity"
        )

        for path, expected in zip(image["Layers"], layers):
            member = archive.getmember(path)

            require(member.isfile(), "Invalid layer member")

            stream = archive.extractfile(member)
            require(stream is not None, "Layer unavailable")

            checksum = hashlib.sha256()

            for chunk in iter(
                lambda: stream.read(1024 * 1024), b""
            ):
                checksum.update(chunk)

            require(
                "sha256:" + checksum.hexdigest() == expected,
                "Archive layer digest mismatch"
            )

        return {
            "configDigest": config_digest,
            "layerDigests": layers,
            "diffIds": diff_ids,
            "architecture": config["architecture"],
            "os": config["os"],
            "runtimeUser": config["config"]["User"]
        }


def verify_manifest(identity, manifest):
    require(
        manifest.get("schemaVersion") == 2,
        "Unsupported manifest schema"
    )

    require(
        manifest.get("mediaType") in (
            "application/vnd.oci.image.manifest.v1+json",
            "application/vnd.docker.distribution.manifest.v2+json"
        ),
        "Unsupported platform manifest"
    )

    require(
        manifest["config"]["digest"]
        == identity["configDigest"],
        "Published configuration digest mismatch"
    )

    require(
        [layer["digest"] for layer in manifest["layers"]]
        == identity["layerDigests"],
        "Published layer digest mismatch"
    )


def main():
    parser = argparse.ArgumentParser()

    parser.add_argument("--archive", required=True)
    parser.add_argument("--tag", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--output", required=True)

    args = parser.parse_args()

    identity = inspect_archive(args.archive, args.tag)

    manifest = json.loads(
        Path(args.manifest).read_text()
    )

    verify_manifest(identity, manifest)

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)

    output.write_text(
        json.dumps(identity, indent=2) + "\n"
    )

    print("PASS: Original archive configuration digest")
    print("PASS: Original archive layer integrity")
    print("PASS: Published configuration identity")
    print("PASS: Published ordered layer identities")
    print("PASS: Linux AMD64 non-root image")
    print("IMAGE IDENTITY VERIFICATION PASSED")


if __name__ == "__main__":
    try:
        main()
    except (
        ValueError, KeyError, TypeError,
        OSError, tarfile.TarError
    ) as error:
        print(f"FAIL: {error}", file=sys.stderr)
        sys.exit(1)
