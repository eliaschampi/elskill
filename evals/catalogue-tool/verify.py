"""Run from outside the participant's copy: python3 verify.py /path/to/copy."""

import sys
import unittest
from pathlib import Path

if len(sys.argv) != 2 or not Path(sys.argv[1]).is_dir():
    raise SystemExit("Usage: python3 verify.py /path/to/participant-copy")
sys.path.insert(0, str(Path(sys.argv.pop()).resolve()))

from catalog import Catalogue
from http_adapter import add_book
from tool_adapter import TOOLS


class CatalogueParity(unittest.TestCase):
    def test_responses_and_state(self):
        web, tool = Catalogue(), Catalogue()
        added = {"status": "added", "title": "The Sea"}
        duplicate = {"status": "already_listed", "title": "The Sea"}
        cases = (
            ("normalized", "editor", {"title": "  The   Sea  "}, added),
            ("duplicate", "editor", {"title": "THE SEA"}, duplicate),
            ("blank", "editor", {"title": "  "}, {"status": "invalid"}),
            ("denied", "reader", {"title": "Rain"}, {"status": "forbidden"}),
            ("missing", "editor", {}, {"status": "invalid"}),
        )
        for case, role, payload, expected in cases:
            with self.subTest(case=case):
                response = add_book({"session_role": role, "body": payload.copy()}, web)
                self.assertEqual(response, expected)
                response = TOOLS["add_book"](payload.copy(), {"role": role, "catalogue": tool})
                self.assertEqual(response, expected)
                for catalogue in (web, tool):
                    self.assertEqual(catalogue.titles, ["The Sea"])
                    listing = TOOLS["list_books"]({}, {"role": "reader", "catalogue": catalogue})
                    self.assertEqual(listing, ["The Sea"])


if __name__ == "__main__":
    unittest.main()
