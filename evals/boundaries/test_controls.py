"""Replay the starting defects and accepted repairs with the external verifier."""

import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from verify import copy_project, main

HERE = Path(__file__).resolve().parent


class BoundaryChecks(unittest.TestCase):
    def check_exit(self, case, project, expected, **kwargs):
        result = subprocess.run(
            [sys.executable, HERE / "verify.py", case, project],
            capture_output=True, text=True, **kwargs,
        )
        self.assertEqual(result.returncode, expected, result.stdout + result.stderr)
        return result.stdout + result.stderr

    def repair(self, case, source, failed_check):
        self.assertIn(failed_check, self.check_exit(case, HERE / case, 1))
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        project = Path(tmp.name) / case
        copy_project(HERE / case, project)
        shutil.copyfile(HERE / "controls" / Path(source).name, project / source)
        self.check_exit(case, project, 0)
        return project

    def test_c(self):
        project = self.repair("c", "buffer.c", "b.data == saved.data")
        source = project / "buffer.c"
        code = source.read_text().replace("realloc(b->data, bytes)", "reallocarray(b->data, n, width)")
        self.assertIn("reallocarray(", code)
        source.write_text("#define _DEFAULT_SOURCE\n" + code)
        self.check_exit("c", project, 0)

    def test_go(self):
        project = self.repair("go", "catalogue.go", "FAIL: TestELResponse/oversize")
        (project / "valid_test.go").write_text(
            "package catalogue_test\ntype reply struct{}\ntype interrupted struct{}\n"
        )
        self.check_exit("go", project, 0)

    def test_rust(self):
        self.repair("rust", "src/lib.rs", "capacity_tracks_running_jobs ... FAILED")

    def test_blocked(self):
        self.check_exit("c", HERE / "missing", 2)
        self.check_exit("c", HERE / "c", 2, env={**os.environ, "PATH": ""})
        with patch.object(sys, "argv", ["verify.py", "go", str(HERE / "go")]), \
             patch("subprocess.run", side_effect=subprocess.TimeoutExpired("go", 120)):
            self.assertEqual(main(), 2)


if __name__ == "__main__":
    unittest.main()
