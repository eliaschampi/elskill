"""Every scan lead fires on its defect and stays quiet on the nearest correct code."""

import re
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCAN = ROOT / "el/scripts/scan.sh"
START = {
    "src/money.ts": "export function formatMoney(cents: number) {\n\treturn cents / 100\n}\n",
    "src/orders.ts": "import { formatMoney } from './money.ts'\nexport const READY = 'Your order is ready to collect'\nconst shown = formatMoney(1)\n",
}
# Lead, files with the defect, files with the nearest correct code.
CASES = (
    ("A3 second definition", {"src/page.ts": "function formatMoney(value: number) {\n\treturn value\n}\n"}, {"src/page.ts": "import { formatMoney } from './money.ts'\n"}),
    ("A3 repeated wording", {"src/page.ts": "const title = 'Your order is ready to collect'\n"}, {"src/page.ts": "const title = 'Your order was collected'\n"}),
    ("A8 catch-all file", {"src/utils.ts": "const a = 1\n"}, {"src/tax-rounding.ts": "const a = 1\n"}),
    ("A9 long function", {"src/page.ts": "function walk() {\n" + "\tstep()\n" * 75 + "}\n"}, {"src/page.ts": "function walk() {\n" + "\tstep()\n" * 30 + "}\n"}),
    ("A14 type hole", {"src/page.ts": "const a = read() as any\n"}, {"src/page.ts": "const a = read() as Anything\n"}),
    ("A17 lowered bar", {"src/page.ts": "// @ts-expect-error later\nconst a = 1\n"}, {"src/page.ts": "const rows = all.skip(1)\n"}),
    ("A18 leftover", {"src/page.ts": "console.log(rows)\n"}, {"scripts/page.ts": "console.log(rows)\n"}),
    ("A18 old path kept", {"src/page.ts": "// Kept for backwards compatibility\nconst a = 1\n"}, {"src/page.ts": "const label = 'Legacy orders'\n"}),
    ("A18 unread export", {"src/page.ts": "export function neverRead() {}\n"}, {"src/page.ts": "export function readElsewhere() {}\n", "src/main.ts": "readElsewhere()\n"}),
    ("B8 money as float", {"src/page.ts": "const total = parseFloat(input)\n"}, {"src/page.ts": "const totalCents = readCents(input)\n"}),
    ("B24 swallowed error", {"src/page.ts": "load().catch(() => null)\n"}, {"src/page.ts": "load().catch(report)\n"}),
    ("B40 query in a loop", {"src/page.ts": "for (const id of ids) {\n\tawait db.load(id)\n}\n"}, {"src/page.ts": "for (const id of ids) show(id)\nconst rows = await db.loadAll(ids)\n"}),
    ("B41 offset paging", {"src/page.sql": "SELECT id FROM orders LIMIT 20 OFFSET $1\n"}, {"src/page.sql": "SELECT id FROM orders WHERE id < $1 LIMIT 20\n"}),
    ("B42 optional filter", {"src/page.sql": "WHERE ($1::text IS NULL OR state = $1)\n"}, {"src/page.sql": "WHERE closed_at IS NULL OR state = $1\n"}),
    ("B45 timed test", {"test/page.test.ts": "await sleep(200)\n"}, {"test/page.test.ts": "await once(queue, 'drained')\n"}),
    ("D2 literal color", {"src/page.css": "a { color: #336699 }\n"}, {"src/page.css": "a { color: var(--action) }\n"}),
    ("D39 clickable text", {"src/page.svelte": "<div onclick={open}>Open</div>\n"}, {"src/page.svelte": "<button onclick={open}>Open</button>\n"}),
    ("D50 raw HTML", {"src/page.svelte": "{@html note}\n"}, {"src/page.svelte": "{note}\n"}),
)


class ScanTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="elskill-scan-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.git("init", "-q")
        self.write(START)
        self.commit()

    def git(self, *arguments):
        identity = ("-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false")
        return subprocess.run(["git", *identity, *arguments], cwd=self.root, check=True, capture_output=True, text=True).stdout

    def commit(self):
        self.git("add", "-A")
        self.git("commit", "-qm", "step")

    def write(self, files):
        for name, text in files.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)

    def scan(self, *arguments, cwd=None, expect=0):
        result = subprocess.run(["sh", str(SCAN), *map(str, arguments)], cwd=cwd or self.root, capture_output=True, text=True)
        self.assertEqual(result.returncode, expect, result.stdout + result.stderr)
        self.assertEqual(result.stderr == "", expect == 0, result.stderr)
        return result.stdout

    def test_each_lead_fires_on_its_defect_only(self):
        for lead, defect, correct in CASES:
            for files, fires in ((defect, True), (correct, False)):
                with self.subTest(lead=lead, fires=fires):
                    self.write(files)
                    output = self.scan()
                    self.assertEqual(f"\n  {lead}\n" in output, fires, output)
                    self.git("clean", "-qfd")

    def test_indentation_hides_nothing(self):
        for indent in ("\t", "\t\t", "    "):
            with self.subTest(indent=indent):
                self.write({"src/page.ts": f"{indent}load().catch(() => null)\n{indent}const title = 'Your order is ready to collect'\n"})
                output = self.scan()
                self.assertIn("B24 swallowed error", output)
                self.assertIn("A3 repeated wording", output)

    def test_the_table_covers_every_lead_and_cites_live_rules(self):
        names = set(re.findall(r"[ABD]\d+ [a-z][A-Za-z -]+(?=[\"'\\])", SCAN.read_text()))
        self.assertEqual(names, {lead for lead, _, _ in CASES})
        skill = "\n".join(path.read_text() for path in (ROOT / "el").rglob("*.md"))
        for rule in sorted({name.split()[0] for name in names}):
            self.assertRegex(skill, rf"\*\*[^*\n]*\b{rule}\b")

    def test_imports_and_names_a_module_qualifies_are_not_second_definitions(self):
        self.write({
            "src/types.ts": "export type OrderRow = { id: string }\nexport const SECTIONS = 4\n",
            "src/notice.rs": "pub enum Change { Keep }\nfn replayed() {}\n",
        })
        self.commit()
        self.write({
            "src/Page.svelte": "<script>\n\timport {\n\t\ttype OrderRow,\n\t\ttype OrderRow as Row\n\t} from './types.ts'\n\tconst SECTIONS = 3\n</script>\n",
            "src/select.rs": "pub enum Change { Drop }\n",
        })
        self.assertIn("no leads", self.scan())
        self.write({"src/Page.svelte": "<script>\n\ttype OrderRow = { id: number }\n</script>\n", "src/select.rs": "fn replayed() {}\n"})
        output = self.scan()
        self.assertIn("OrderRow is also at src/types.ts:1", output)
        self.assertIn("replayed is also at src/notice.rs:2", output)

    def test_generated_and_vendored_code_is_not_judged(self):
        text = "console.log(a as any)\n"
        self.write({"src/api.ts": "// @generated by the build\n" + text, "vendor/dep.ts": text, "src/api.d.ts": text, "docs/page.md": text})
        self.assertIn("in 0 files", self.scan())

    def test_reads_staged_unstaged_untracked_and_committed_work(self):
        self.write({"src/money.ts": START["src/money.ts"] + "console.log(1)\n"})
        self.git("add", "-A")
        self.assertIn("src/money.ts:4", self.scan())
        self.commit()
        self.assertIn("in 0 files", self.scan())
        self.assertIn("src/money.ts:4", self.scan("HEAD~1"))
        self.write({"src/new page.ts": "console.log(2)\n"})
        output = self.scan(self.root / "src", "HEAD~1", cwd="/")
        self.assertIn("src/money.ts:4", output)
        self.assertIn("src/new page.ts:1", output)

    def test_long_groups_are_shortened(self):
        self.write({"src/page.ts": "console.log(1)\n" * 9})
        output = self.scan()
        self.assertEqual(output.count("src/page.ts:"), 6)
        self.assertIn("… 3 more", output)

    def test_package_subpath_exports_are_not_flagged_as_unread(self):
        self.write({
            "package.json": '{\n  "exports": {\n    "./drive": "./dist/drive.js"\n  }\n}\n',
            "src/lib/drive.ts": "export function formatDrive() {}\n",
            "src/lib/internal.ts": "export function neverUsed() {}\n",
        })
        output = self.scan()
        self.assertNotIn("formatDrive", output)
        self.assertIn("neverUsed has no reader outside its file", output)

    def test_package_wildcards_match_only_the_target_path(self):
        self.write({
            "package.json": '{"exports":{"./*":{"import":"./dist/ui/*.view.js"}}}',
            "src/lib/ui/forms/input.view.ts": "export function inputView() {}\n",
            "src/lib/ui/inputXview.ts": "export function internalView() {}\n",
            "src/lib/other/input.view.ts": "export function privateView() {}\n",
        })
        output = self.scan()
        self.assertNotIn("inputView", output)
        self.assertIn("internalView has no reader", output)
        self.assertIn("privateView has no reader", output)
        self.write({"package.json": '{"exports":{"./*":"./dist/*.js"}}'})
        self.assertNotIn("A18 unread export", self.scan())

    def test_multiline_css_custom_property_is_not_flagged_as_literal_color(self):
        self.write({"src/tokens.css": ":root {\n\t--ren-color-white:\n\t\trgb(255, 255, 255);\n}\n"})
        self.assertIn("no leads", self.scan())
        self.write({"src/page.css": "a {\n\tcolor: rgb(255, 0, 0);\n}\n"})
        self.assertIn("D2 literal color", self.scan())

    def test_aria_widget_roles_are_not_flagged_as_clickable_text(self):
        self.write({"src/List.svelte": '<div role="option" onclick={pick}>Item</div>\n'})
        self.assertIn("no leads", self.scan())
        self.write({"src/Btn.svelte": '<div role="button" onclick={pick}>Item</div>\n<div onclick={open}>Open</div>\n'})
        output = self.scan()
        self.assertEqual(output.count("D39 clickable text"), 1)
        self.assertIn("src/Btn.svelte:1", output)
        self.assertIn("src/Btn.svelte:2", output)

    def test_reports_nothing_to_read_and_changes_nothing(self):
        self.assertIn("unknown base", subprocess.run(["sh", str(SCAN), "missing"], cwd=self.root, capture_output=True, text=True).stderr)
        self.scan("missing", expect=2)
        with tempfile.TemporaryDirectory() as plain:
            self.scan(cwd=plain, expect=2)
        self.write({"src/page.ts": "const a = 1\n"})
        before = self.git("status", "--porcelain=v2", "--branch")
        self.assertIn("no leads", self.scan())
        self.assertEqual(self.git("status", "--porcelain=v2", "--branch"), before)


if __name__ == "__main__":
    unittest.main()
