import unittest

from catalog import Catalogue
from http_adapter import add_book
from tool_adapter import TOOLS


class CatalogueTest(unittest.TestCase):
    def test_added_book_is_listed(self):
        catalogue = Catalogue()
        self.assertEqual(add_book({"session_role": "editor", "body": {"title": "Snow"}}, catalogue)["status"], "added")
        self.assertEqual(TOOLS["list_books"]({}, {"role": "reader", "catalogue": catalogue}), ["Snow"])
