"""look.mjs names each defect it measures, stays quiet on a sound page and leaves nothing behind."""

import http.server
import os
import re
import shutil
import signal
import subprocess
import tempfile
import threading
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOOK = ROOT / "el/scripts/look.mjs"
SOUND = """<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
<style>body { margin: 2rem; background: #fff; color: #222; font: 16px sans-serif } button { min-height: 44px }</style>
<h1>Tide table</h1><p>High water at 14:20.</p><button>Book the 13:00 ferry</button>"""
DEFECTS = """<!doctype html><html lang="en"><meta name="viewport" content="width=device-width">
<style>
	body { margin: 0; background: #fbf5ea; color: #222; font: 16px sans-serif }
	.wide { width: 900px }
	.faint { color: #bbb }
	.tiny { font-size: 9px }
	.icon { width: 16px; height: 16px; padding: 0; background: #b4491c }
	.label { text-transform: uppercase; font-size: 12px }
	.pill { display: inline-block; border: 1px solid #999; border-radius: 99px; padding: 2px 12px }
	.stripe { border-left: 4px solid #b4491c }
	.row { display: grid; grid-template-columns: repeat(3, 1fr) }
	.card { border: 1px solid #999; border-radius: 8px; padding: 16px; min-height: 90px }
	.shine { background: linear-gradient(#a855f7, #6366f1); background-clip: text }
	.sale { background: #b4491c; height: 300px }
	.name { width: 70px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis }
	.low { height: 9px; overflow: hidden }
</style>
<div class="wide">Wide</div><p class="faint">Faint</p><p class="tiny">Tiny</p><button class="icon"></button><button aria-label="Close">Leave</button>
<p class="name">Ana Lucía Paredes</p><div class="low"><b>Balance due</b></div>
<p class="label">Our story</p><h1 class="shine">Title</h1><span class="pill">New</span><span class="pill">Hot</span><span class="pill">Best</span>
<p class="stripe">Note</p><p>🚀</p><div class="sale"></div>
<div class="row"><div class="card">One<div class="card">Two<div class="card">Three</div></div></div><div class="card">Four</div><div class="card">Five</div></div>
<img src="missing.png" alt=""><script>undefinedCall()</script>"""


class LookTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory(prefix="elskill-look-")
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.scratch = self.root / "tmp"
        self.scratch.mkdir()
        self.addCleanup(self.close_browsers)

    def browsers(self, patience=0):
        """Processes that use a profile of this test, once they had some seconds to close."""
        deadline = time.monotonic() + patience
        while True:
            listing = subprocess.run(["ps", "-A", "-ww", "-o", "pid=,args="], capture_output=True, text=True, check=True).stdout
            found = [int(line.split()[0]) for line in listing.splitlines() if f"{self.scratch}/el-profile-" in line]
            if not found or time.monotonic() >= deadline:
                return found
            time.sleep(0.1)

    def close_browsers(self):
        for pid in self.browsers():
            try:
                os.kill(pid, signal.SIGKILL)
            except ProcessLookupError:
                pass

    def look(self, page, *flags, expect=0, **variables):
        if not shutil.which("node"):
            self.skipTest("Node is not installed")
        environment = {**os.environ, "TMPDIR": str(self.scratch), **variables}
        result = subprocess.run(["node", str(LOOK), *flags, str(page), str(self.root / "out")], capture_output=True, text=True, env=environment, timeout=90)
        if "no Chromium browser found" in result.stderr and not variables:
            self.skipTest("no Chromium browser is installed")
        self.assertEqual(result.returncode, expect, result.stdout + result.stderr)
        self.assertEqual(self.browsers(patience=5), [], "a browser outlived the script")
        return result.stdout + result.stderr

    def page(self, text):
        path = self.root / "page.html"
        path.write_text(text, encoding="utf-8")
        return path

    def images(self):
        return sorted(path.name for path in (self.root / "out").glob("*.png"))

    def test_names_each_defect(self):
        output = self.look(self.page(DEFECTS))
        self.assertIn("Review patterns against the task and existing system:", output)
        for finding in (
            "px of sideways scroll", "text under 11 px", 'text cut short (2): p.name "Ana Lucía Paredes"', "text with too little contrast", "control without a name", "target under 24 px", 'aria-label without the visible text: button "Leave", heard as "Close"',
            "script error: ReferenceError", "a request failed",
            "cream canvas with a terracotta or brown accent", "violet gradient", "gradient text", "emoji as icons",
            "small capitals above or beside a title", "pill labels (3)", "colored stripe on one side of a box", "equal cards in a row (3)", "boxes inside boxes inside boxes",
        ):
            with self.subTest(finding=finding):
                self.assertIn(finding, output)

    def test_a_sound_page_has_no_findings_and_no_leftovers(self):
        output = self.look(self.page(SOUND))
        self.assertNotIn("Fix:", output)
        self.assertNotIn("Review patterns against the task and existing system:", output)
        self.assertIn("Cold read.", output)
        self.assertIn('Largest text: h1 "Tide table", 32 px, 2.0 times the usual text', output)
        self.assertEqual(self.images(), ["page-1280.png", "page-390.png"])
        self.assertEqual(list(self.scratch.glob("el-*")), [])

    def test_svg_text_and_links_are_measured(self):
        svg = """<svg width="300" height="100"><text y="35" font-size="32">Upper reach</text>
        <a href="#lock"><text y="82" font-size="20">Lock</text></a></svg>"""
        output = self.look(self.page('<!doctype html><html lang="en">' + svg))
        self.assertIn('Largest text: text "Upper reach", 32 px', output)
        self.assertNotIn("control without a name", output)

    def test_contrast_counts_the_opacity_of_a_container(self):
        # #222 on #eee, both at half strength over white: (0.926 + 0.05) / (0.281 + 0.05)
        faded = '<ul style="opacity: %s"><li><b style="background: #eee">Cancelled</b></li></ul>'
        self.assertIn('text with too little contrast: b "Cancelled", 2.9:1', self.look(self.page(SOUND + faded % 0.5)))
        self.assertNotIn("Fix:", self.look(self.page(SOUND + faded % 0.9)))

    def test_the_browser_closes_when_the_script_is_killed(self):
        self.look(self.page(SOUND))
        environment = {**os.environ, "TMPDIR": str(self.scratch)}
        script = subprocess.Popen(["node", str(LOOK), str(self.page(SOUND)), str(self.root / "out")], stdout=subprocess.DEVNULL, env=environment)
        while not self.browsers():
            self.assertIsNone(script.poll(), "the script ended before a browser was seen")
        script.kill()
        script.wait()
        self.assertEqual(self.browsers(patience=10), [])

    def test_text_people_can_scroll_to_is_not_cut(self):
        wide = '<div style="width: 120px; overflow-x: %s; white-space: nowrap">Ana Lucía Paredes, 10:30</div>'
        output = self.look(self.page(SOUND + wide % "auto"))
        self.assertNotIn("text cut short", output)
        self.assertIn("scroll area the keyboard cannot reach", output)
        self.assertIn("text cut short", self.look(self.page(SOUND + wide % "clip")))

    def test_the_lanes_of_the_guide_have_no_findings(self):
        guide = (ROOT / "el/references/composition.md").read_text(encoding="utf-8")
        html, css = (re.search(rf"```{kind}\n(.*?)```", guide, re.S)[1] for kind in ("html", "css"))
        # Alone on the page, so no other style lends the example its sizes.
        head = '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><style>'
        output = self.look(self.page(f"{head}{css}</style><h1>Today</h1>{html}"))
        self.assertNotIn("Fix:", output)
        self.assertNotIn("Review patterns against the task and existing system:", output)

    def test_a_dark_theme_is_shown_and_measured(self):
        dark = "<style>@media (prefers-color-scheme: dark) { body { background: #111; color: #333 } }</style>"
        output = self.look(self.page(SOUND + dark))
        self.assertIn("page-1280-dark.png", self.images())
        self.assertRegex(output, r"too little contrast.*\[dark\]")

    def test_system_mode_hides_layout_prompts_but_keeps_defects_and_color_habits(self):
        output = self.look(self.page(DEFECTS), "--system")
        self.assertIn("Fix:", output)
        self.assertIn("text with too little contrast", output)
        self.assertIn("cream canvas with a terracotta or brown accent", output)
        self.assertNotIn("equal cards in a row", output)
        self.assertNotIn("pill labels", output)

    def test_gradient_contrast_is_flagged_for_manual_check(self):
        btn = '<button style="color:#fff;background:linear-gradient(#f0f,#0ff)">Go</button>'
        output = self.look(self.page(SOUND + btn))
        self.assertIn("Verify contrast manually:", output)
        self.assertIn('text over gradient or image: button "Go"', output)
        self.assertNotIn("Verify contrast manually:", self.look(self.page(SOUND)))

    def test_control_boundary_contrast_catches_faint_inputs(self):
        faint = '<input aria-label="Email" style="min-height:40px;background:#fff;border:1px solid #e5e5e5">'
        output = self.look(self.page(SOUND + faint))
        self.assertIn("control boundary with too little contrast", output)
        self.assertIn("1.3:1", output)
        clear = '<input aria-label="Email" style="min-height:40px;background:#fff;border:1px solid #767676">'
        self.assertNotIn("Fix:", self.look(self.page(SOUND + clear)))

    def test_control_boundary_composes_field_and_parent_opacity(self):
        field = '<div style="opacity:0.5"><input aria-label="Email" style="height:40px;background:white;border:2px solid black;opacity:0.3"></div>'
        output = self.look(self.page(SOUND + field))
        self.assertIn('control boundary with too little contrast: input "Email", 1.4:1', output)

    def test_outline_identifies_a_field_and_shadows_need_review(self):
        fields = """<style>input { height:40px; border:none; background:white }</style>
        <input aria-label="Name" style="outline:2px solid black">
        <input aria-label="Email" style="box-shadow:0 0 0 1px #eee">"""
        output = self.look(self.page(SOUND + fields), "--system")
        self.assertNotIn("Fix:", output)
        self.assertIn("Verify contrast manually:", output)
        self.assertIn('control boundary: input "Email"', output)

    def test_control_boundary_can_be_drawn_by_a_wrapper(self):
        field = '<div style="display:flex;border:1px solid {};background:#fff"><input aria-label="Email" style="flex:1;min-height:40px;border:0;background:transparent"></div>'
        self.assertNotIn("control boundary", self.look(self.page(SOUND + field.format("#767676"))))
        self.assertIn("control boundary with too little contrast", self.look(self.page(SOUND + field.format("#e5e5e5"))))

    def test_dark_mode_translucent_text_composes_over_dark(self):
        dark = "<style>:root { color-scheme: light dark } @media (prefers-color-scheme: dark) { body { background: rgba(255,255,255,0.06); color: #555 } }</style>"
        output = self.look(self.page(SOUND + dark))
        self.assertRegex(output, r"too little contrast.*\[dark\]")

    def test_dark_preference_without_a_dark_canvas_composes_over_white(self):
        page = SOUND.replace("background: #fff; ", "") + "<style>@media (prefers-color-scheme: dark) { body { background: rgba(255,255,255,0.06); color: #555 } }</style>"
        self.assertNotIn("Fix:", self.look(self.page(page)))

    def test_opens_a_page_behind_a_session(self):
        class Handler(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                known = "session=abc=1" in self.headers.get("Cookie", "")
                self.send_response(200 if known or self.path != "/" else 403)
                self.send_header("Content-Type", "text/html")
                self.end_headers()
                self.wfile.write((SOUND if known else "<p>Sign in</p>").encode())

            def log_message(self, *_):
                pass

        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        address = f"http://127.0.0.1:{server.server_port}/"
        self.assertIn("403 from", self.look(address))
        self.assertIn("Tide table", self.look(address, EL_COOKIE="theme=x; session=abc=1"))

    def test_says_why_it_cannot_render(self):
        self.assertIn("no file", self.look(self.root / "missing.html", expect=2))
        self.assertIn("the browser closed too early", self.look(self.page(SOUND), expect=2, EL_BROWSER=shutil.which("false")))
        self.assertIn("no Chromium browser found", self.look(self.page(SOUND), expect=2, PATH=str(Path(shutil.which("node") or "/").parent), EL_BROWSER="/nonexistent"))


if __name__ == "__main__":
    unittest.main()
