"""Exercise the optional stack probe against projects with different SQL dialects."""

import json
import subprocess
import tempfile
import unittest
from pathlib import Path

PROBE = Path(__file__).resolve().parents[1] / "el/scripts/probe.sh"


class ProbeTests(unittest.TestCase):
    def probe(self, files):
        with tempfile.TemporaryDirectory() as directory:
            project = Path(directory)
            for name, content in files.items():
                path = project / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text(content)
            return subprocess.check_output(["sh", str(PROBE), directory], text=True)

    def test_driver_manifests_route_to_postgres(self):
        for manifest, content in (
            ("package.json", '{"dependencies":{"pg":"8"}}'),
            ("pyproject.toml", '[project]\ndependencies = ["psycopg[binary]>=3"]'),
            ("go.mod", "module example.org/app\nrequire github.com/jackc/pgx/v5 v5.7.0"),
            ("Gemfile", 'gem "pg", "~> 1.5"'),
            ("Cargo.toml", '[dependencies]\nsqlx = { version = "0.8", features = ["postgres"] }'),
        ):
            with self.subTest(manifest=manifest):
                output = self.probe({manifest: content})
                self.assertIn(f"manifests: ./{manifest}", output)
                self.assertIn("postgres.md", output)

    def test_root_manifest_survives_the_scan_limit(self):
        files = {f"module-{n}/Gemfile": 'gem "sqlite3"' for n in range(12)}
        files["package.json"] = '{"dependencies":{"pg":"8"}}'
        output = self.probe(files)
        manifests = next(line for line in output.splitlines() if line.startswith("manifests:"))
        self.assertEqual(len(manifests.split()[1:]), 12)
        self.assertIn("./package.json", manifests.split())
        self.assertIn("postgres.md", output)

    def test_generic_sql_or_migrations_do_not_imply_postgres(self):
        for files in (
            {"migrations/001.sql": "CREATE TABLE entry (id integer);"},
            {"package.json": '{"dependencies":{"kysely":"*","drizzle-orm":"*","typeorm":"*"}}'},
            {"Cargo.toml": '[dependencies]\nsqlx = { version = "0.8", features = ["sqlite"] }'},
            {"pyproject.toml": '[project]\ndependencies = ["sqlalchemy"]'},
            {"go.mod": "module example.org/app"},
            {"Gemfile": 'gem "sqlite3"'},
        ):
            with self.subTest(files=files):
                output = self.probe(files)
                name = next(iter(files))
                self.assertIn("migrations: ./migrations" if "/" in name else f"manifests: ./{name}", output)
                self.assertNotIn("postgres.md", output)

    def test_prisma_provider_controls_postgres_hint(self):
        for provider in ("sqlite", "postgresql"):
            with self.subTest(provider=provider):
                output = self.probe({
                    "package.json": '{"dependencies":{"prisma":"*"}}',
                    "prisma/schema.prisma": f'datasource db {{\n  provider = "{provider}"\n}}',
                })
                self.assertEqual("postgres.md" in output, provider == "postgresql")

    def test_kysely_hint_uses_the_detected_framework(self):
        for framework in ("react", "@sveltejs/kit"):
            with self.subTest(framework=framework):
                package = {"dependencies": {"kysely": "*", framework: "*"}}
                output = self.probe({"package.json": json.dumps(package)})
                self.assertIn("backend.md", output)
                self.assertEqual("sveltekit-kysely.md" in output, framework == "@sveltejs/kit")

    def test_instruction_files_for_each_agent(self):
        output = self.probe({"GEMINI.md": "# Rules\n", ".claude/rules/api.md": "# API\n", "package.json": "{}"})
        line = next(line for line in output.splitlines() if line.startswith("instructions:"))
        self.assertEqual(line.split()[1:], ["GEMINI.md", ".claude/rules"])
        control = self.probe({"package.json": "{}"})
        self.assertIn("instructions: none (A2: infer from precedent)", control.splitlines())
