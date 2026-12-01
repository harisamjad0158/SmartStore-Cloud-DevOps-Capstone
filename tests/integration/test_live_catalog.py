import json
import os
import unittest

from urllib.request import urlopen
from urllib.error import HTTPError

BASE_URL = os.environ.get(
    "SMARTSTORE_BASE_URL",
    "http://127.0.0.1:8082",
).rstrip("/")


def request(path):
    try:
        with urlopen(BASE_URL + path, timeout=30) as response:
            return (
                response.status,
                json.load(response),
                response.headers,
            )
    except HTTPError as error:
        return error.code, json.load(error), error.headers


class CatalogIntegrationTests(unittest.TestCase):

    def get_products(self, query=""):
        status, body, _ = request("/api/products" + query)
        self.assertEqual(status, 200)
        self.assertTrue(body["success"])
        self.assertEqual(
            body["data"]["count"],
            len(body["data"]["products"]),
        )
        return body["data"]["products"]

    def test_01_health(self):
        status, body, _ = request("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(body["data"]["status"], "healthy")

    def test_02_readiness(self):
        status, body, _ = request("/api/ready")
        self.assertEqual(status, 200)
        self.assertEqual(body["data"]["database"], "connected")

    def test_03_product_count(self):
        self.assertEqual(len(self.get_products()), 10)

    def test_04_unique_ids(self):
        products = self.get_products()
        self.assertEqual(len({p["id"] for p in products}), 10)

    def test_05_unique_slugs(self):
        products = self.get_products()
        self.assertEqual(len({p["slug"] for p in products}), 10)

    def test_06_inventory(self):
        self.assertEqual(
            sum(p["stock"] for p in self.get_products()), 201
        )

    def test_07_categories(self):
        self.assertEqual(
            len({p["category"] for p in self.get_products()}), 6
        )

    def test_08_featured(self):
        self.assertEqual(
            sum(p["featured"] for p in self.get_products()), 7
        )

    def test_09_audio_filter(self):
        products = self.get_products("?category=audio")
        self.assertEqual(len(products), 2)
        self.assertTrue(
            all(p["category"] == "audio" for p in products)
        )

    def test_10_search(self):
        self.assertEqual(
            len(self.get_products("?query=SAMSUNG")), 3
        )

    def test_11_brand_filter(self):
        self.assertEqual(
            len(self.get_products("?brand=Apple")), 5
        )

    def test_12_ascending_prices(self):
        prices = [
            p["priceCents"]
            for p in self.get_products("?sort=price-asc")
        ]
        self.assertEqual(prices, sorted(prices))

    def test_13_descending_prices(self):
        prices = [
            p["priceCents"]
            for p in self.get_products("?sort=price-desc")
        ]
        self.assertEqual(prices, sorted(prices, reverse=True))

    def test_14_empty_search(self):
        self.assertEqual(
            self.get_products("?query=nonexistent-product"), []
        )

    def test_15_in_stock(self):
        products = self.get_products("?inStock=true")
        self.assertEqual(len(products), 10)
        self.assertTrue(all(p["stock"] > 0 for p in products))

    def test_16_product_details(self):
        status, body, _ = request(
            "/api/products/samsung-galaxy-s26-ultra"
        )
        self.assertEqual(status, 200)
        self.assertEqual(body["data"]["id"], "p001")

    def test_17_missing_product(self):
        status, body, _ = request("/api/products/missing-product")
        self.assertEqual(status, 404)
        self.assertEqual(
            body["error"]["code"], "PRODUCT_NOT_FOUND"
        )

    def test_18_invalid_category(self):
        status, body, _ = request("/api/products?category=invalid")
        self.assertEqual(status, 400)
        self.assertEqual(body["error"]["code"], "INVALID_FILTERS")

    def test_19_invalid_sort(self):
        status, _, _ = request("/api/products?sort=invalid")
        self.assertEqual(status, 400)

    def test_20_invalid_stock_filter(self):
        status, _, _ = request("/api/products?inStock=yes")
        self.assertEqual(status, 400)

    def test_21_duplicate_parameter(self):
        status, _, _ = request("/api/products?query=a&query=b")
        self.assertEqual(status, 400)

    def test_22_unknown_parameter(self):
        status, _, _ = request("/api/products?unknown=value")
        self.assertEqual(status, 400)

    def test_23_invalid_slug(self):
        status, _, _ = request("/api/products/INVALID")
        self.assertEqual(status, 400)

    def test_24_cache_protection(self):
        _, _, headers = request("/api/products")
        self.assertEqual(headers["Cache-Control"], "no-store")

    def test_25_security_header(self):
        _, _, headers = request("/api/products")
        self.assertEqual(
            headers["X-Content-Type-Options"], "nosniff"
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
