import json
import os
import unittest

from urllib.request import Request, urlopen
from urllib.error import HTTPError

BASE = os.environ.get(
    "SMARTSTORE_BASE_URL",
    "http://127.0.0.1:8082"
).rstrip("/")


def request(path, method="GET", token=None, body=None):
    headers = {"Content-Type": "application/json"}

    if token is not None:
        headers["Authorization"] = token

    payload = None

    if body is not None:
        payload = json.dumps(body).encode()

    req = Request(
        BASE + path,
        data=payload,
        headers=headers,
        method=method
    )

    try:
        with urlopen(req, timeout=30) as response:
            return (
                response.status,
                json.load(response),
                response.headers
            )
    except HTTPError as error:
        return error.code, json.load(error), error.headers


CHECKOUT = {
    "items": [
        {"productId": "p001", "quantity": 1}
    ],
    "idempotencyKey":
        "550e8400-e29b-41d4-a716-446655440000"
}


class OrderSecurityTests(unittest.TestCase):

    def test_01_application_health(self):
        status, body, _ = request("/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(body["success"])

    def test_02_database_readiness(self):
        status, body, _ = request("/api/ready")
        self.assertEqual(status, 200)
        self.assertEqual(
            body["data"]["database"],
            "connected"
        )

    def test_03_anonymous_order_history(self):
        status, _, _ = request("/api/orders")
        self.assertEqual(status, 401)

    def test_04_anonymous_checkout(self):
        status, _, _ = request(
            "/api/orders",
            method="POST",
            body=CHECKOUT
        )
        self.assertEqual(status, 401)

    def test_05_invalid_token(self):
        status, _, _ = request(
            "/api/orders",
            token="Bearer invalid-token"
        )
        self.assertEqual(status, 401)

    def test_06_invalid_authentication_scheme(self):
        status, _, _ = request(
            "/api/orders",
            token="Basic invalid-token"
        )
        self.assertEqual(status, 401)

    def test_07_missing_bearer_token(self):
        status, _, _ = request(
            "/api/orders",
            token="Bearer"
        )
        self.assertEqual(status, 401)

    def test_08_invalid_checkout_token(self):
        status, _, _ = request(
            "/api/orders",
            method="POST",
            token="Bearer invalid-token",
            body=CHECKOUT
        )
        self.assertEqual(status, 401)

    def test_09_private_cache_protection(self):
        _, _, headers = request("/api/orders")
        self.assertEqual(
            headers.get("Cache-Control"),
            "private, no-store"
        )

    def test_10_security_header(self):
        _, _, headers = request("/api/orders")
        self.assertEqual(
            headers.get("X-Content-Type-Options"),
            "nosniff"
        )

    def test_11_public_catalog_available(self):
        status, body, _ = request("/api/products")
        self.assertEqual(status, 200)
        self.assertEqual(body["data"]["count"], 10)

    def test_12_inventory_preserved(self):
        status, body, _ = request("/api/products")
        self.assertEqual(status, 200)

        inventory = sum(
            product["stock"]
            for product in body["data"]["products"]
        )

        self.assertEqual(inventory, 201)


if __name__ == "__main__":
    unittest.main(verbosity=2)
