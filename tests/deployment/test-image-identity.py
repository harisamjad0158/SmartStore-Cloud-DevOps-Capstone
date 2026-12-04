#!/usr/bin/env python3

import copy
import importlib.util
import io
import json
import tarfile
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]

SPEC = importlib.util.spec_from_file_location(
    "image_identity",
    ROOT / "scripts/cd/verify-image-identity.py"
)

VERIFIER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(VERIFIER)

TAG = "smartstore:ci-test"


class ImageIdentityTests(unittest.TestCase):

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)

        self.archive = Path(self.temp.name) / "image.tar.gz"

        self.layers = [b"layer-one", b"layer-two"]

        self.config = {
            "architecture": "amd64",
            "os": "linux",
            "config": {
                "User": "65532:65532",
                "Entrypoint": ["/usr/bin/node"],
                "Cmd": ["server.js"],
                "WorkingDir": "/app"
            },
            "rootfs": {
                "type": "layers",
                "diff_ids": [
                    VERIFIER.digest(layer)
                    for layer in self.layers
                ]
            }
        }

    def create_archive(
        self,
        tag=TAG,
        corrupt=False,
        missing=False,
        corrupt_config=False
    ):
        config_bytes = json.dumps(self.config).encode()

        config_digest = VERIFIER.digest(config_bytes)

        config_path = config_digest.replace(
            "sha256:", "blobs/sha256/"
        )

        layer_digests = [
            VERIFIER.digest(layer)
            for layer in self.layers
        ]

        layer_paths = [
            value.replace("sha256:", "blobs/sha256/")
            for value in layer_digests
        ]

        manifest = [{
            "Config": config_path,
            "RepoTags": [tag],
            "Layers": layer_paths
        }]

        def add(tar, name, data):
            info = tarfile.TarInfo(name)
            info.size = len(data)
            tar.addfile(info, io.BytesIO(data))

        with tarfile.open(self.archive, "w:gz") as tar:
            add(
                tar,
                "manifest.json",
                json.dumps(manifest).encode()
            )

            add(
                tar,
                config_path,
                config_bytes + b" "
                if corrupt_config else config_bytes
            )

            for index, (path, data) in enumerate(
                zip(layer_paths, self.layers)
            ):
                if missing and index == 0:
                    continue

                if corrupt and index == 0:
                    data += b"modified"

                add(tar, path, data)

        return {
            "schemaVersion": 2,
            "mediaType":
                "application/vnd.oci.image.manifest.v1+json",
            "config": {"digest": config_digest},
            "layers": [
                {"digest": value}
                for value in layer_digests
            ]
        }

    def inspect(self):
        return VERIFIER.inspect_archive(
            self.archive, TAG
        )

    def test_exact_identity(self):
        manifest = self.create_archive()
        VERIFIER.verify_manifest(
            self.inspect(), manifest
        )

    def test_docker_manifest(self):
        manifest = self.create_archive()
        manifest["mediaType"] = (
            "application/vnd.docker.distribution."
            "manifest.v2+json"
        )
        VERIFIER.verify_manifest(
            self.inspect(), manifest
        )

    def test_wrong_configuration_digest(self):
        manifest = self.create_archive()
        manifest["config"]["digest"] = (
            "sha256:" + "0" * 64
        )
        with self.assertRaises(ValueError):
            VERIFIER.verify_manifest(
                self.inspect(), manifest
            )

    def test_corrupted_configuration_blob(self):
        self.create_archive(corrupt_config=True)
        with self.assertRaises(ValueError):
            self.inspect()

    def test_corrupted_layer(self):
        self.create_archive(corrupt=True)
        with self.assertRaises(ValueError):
            self.inspect()

    def test_missing_layer(self):
        self.create_archive(missing=True)
        with self.assertRaises(KeyError):
            self.inspect()

    def test_reordered_layers(self):
        manifest = self.create_archive()
        manifest["layers"].reverse()
        with self.assertRaises(ValueError):
            VERIFIER.verify_manifest(
                self.inspect(), manifest
            )

    def test_wrong_architecture(self):
        self.config["architecture"] = "arm64"
        self.create_archive()
        with self.assertRaises(ValueError):
            self.inspect()

    def test_wrong_operating_system(self):
        self.config["os"] = "windows"
        self.create_archive()
        with self.assertRaises(ValueError):
            self.inspect()

    def test_root_runtime_user(self):
        self.config["config"]["User"] = "0:0"
        self.create_archive()
        with self.assertRaises(ValueError):
            self.inspect()

    def test_wrong_tag(self):
        self.create_archive(tag="unrelated:latest")
        with self.assertRaises(ValueError):
            self.inspect()

    def test_invalid_schema(self):
        manifest = self.create_archive()
        manifest["schemaVersion"] = 1
        with self.assertRaises(ValueError):
            VERIFIER.verify_manifest(
                self.inspect(), manifest
            )

    def test_invalid_manifest_type(self):
        manifest = self.create_archive()
        manifest["mediaType"] = "invalid"
        with self.assertRaises(ValueError):
            VERIFIER.verify_manifest(
                self.inspect(), manifest
            )

    def test_modified_entrypoint(self):
        manifest = self.create_archive()
        modified = copy.deepcopy(self.config)

        modified["config"]["Entrypoint"] = ["/bin/sh"]

        manifest["config"]["digest"] = VERIFIER.digest(
            json.dumps(modified).encode()
        )

        with self.assertRaises(ValueError):
            VERIFIER.verify_manifest(
                self.inspect(), manifest
            )

    def test_invalid_filesystem_layer_count(self):
        self.config["rootfs"]["diff_ids"].pop()
        self.create_archive()
        with self.assertRaises(ValueError):
            self.inspect()


if __name__ == "__main__":
    unittest.main(verbosity=2)
