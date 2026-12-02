import json
import re
import os
import unittest

from urllib.request import urlopen
from urllib.error import HTTPError
from urllib.parse import urlencode

BASE_URL = os.environ.get(
    "SMARTSTORE_BASE_URL",
    "http://127.0.0.1:8082",
).rstrip("/")


def request(path):
    try:
        with urlopen(BASE_URL + path, timeout=30) as response:
            return (
                response.status,
                response.read().decode("utf-8"),
                response.headers,
            )
    except HTTPError as error:
        return (
            error.code,
            error.read().decode("utf-8"),
            error.headers,
        )


class StorefrontTests(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        status, body, _ = request("/api/products")

        if status != 200:
            raise RuntimeError("Live catalog unavailable")

        cls.products = json.loads(body)["data"]["products"]

        if not cls.products:
            raise RuntimeError("Catalog is empty")

    def page(self, path):
        status, body, _ = request(path)
        self.assertEqual(status, 200)
        return re.sub(r"<!--.*?-->", "", body, flags=re.DOTALL)

    def test_01_homepage(self):
        self.assertIn("Featured Products", self.page("/"))

    def test_02_featured_products(self):
        body = self.page("/")

        for product in self.products:
            if product["featured"]:
                self.assertIn(product["name"], body)

    def test_03_shop(self):
        self.assertIn("Shop Electronics", self.page("/shop"))

    def test_04_live_catalog(self):
        body = self.page("/shop")

        for product in self.products:
            self.assertIn(product["name"], body)

    def test_05_search(self):
        body = self.page("/shop?q=Samsung")
        self.assertIn("3 products found", body)

    def test_06_category_filter(self):
        body = self.page("/shop?category=audio")
        self.assertIn("2 products found", body)

    def test_07_brand_filter(self):
        body = self.page("/shop?brand=Sony")
        self.assertIn("2 products found", body)

    def test_08_empty_search(self):
        body = self.page("/shop?q=nonexistent-test-product")
        self.assertIn("No matching products", body)

    def test_09_product_details(self):
        for product in self.products:
            with self.subTest(product=product["slug"]):
                body = self.page(
                    "/products/" + product["slug"]
                )
                self.assertIn(product["name"], body)

    def test_10_live_inventory(self):
        for product in self.products:
            with self.subTest(product=product["slug"]):
                body = self.page(
                    "/products/" + product["slug"]
                )

                expected = (
                    f'{product["stock"]} units in demo inventory'
                    if product["stock"] > 0
                    else "Out of stock"
                )

                self.assertIn(expected, body)

    def test_11_missing_product(self):
        status, _, _ = request(
            "/products/nonexistent-test-product"
        )
        self.assertEqual(status, 404)

    def test_12_account(self):
        self.page("/account")

    def test_13_cart(self):
        self.page("/cart")

    def test_14_product_images(self):
        for product in self.products:
            with self.subTest(image=product["image"]):
                with urlopen(
                    BASE_URL + product["image"],
                    timeout=15,
                ) as response:
                    self.assertEqual(response.status, 200)
                    self.assertTrue(
                        response.headers["Content-Type"]
                        .startswith("image/")
                    )
                    self.assertGreater(len(response.read()), 0)

    def test_15_combined_filters(self):
        query = urlencode({
            "category": "smartphones",
            "brand": "Samsung",
            "inStock": "true",
        })

        body = self.page("/shop?" + query)
        self.assertIn("3 products found", body)


if __name__ == "__main__":
    unittest.main(verbosity=2)
