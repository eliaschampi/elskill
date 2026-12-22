"""Exercise manifest discovery and conditional reference hints."""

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

    def hints(self, output):
        return set(output.split("read-if-touched:")[-1].split())

    def test_driver_manifests_name_postgres(self):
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
                self.assertIn("database: PostgreSQL", output)
                self.assertIn("backend.md", self.hints(output))

    def test_root_manifest_survives_the_scan_limit(self):
        files = {f"module-{n}/Gemfile": 'gem "sqlite3"' for n in range(12)}
        files["package.json"] = '{"dependencies":{"pg":"8"}}'
        output = self.probe(files)
        manifests = next(line for line in output.splitlines() if line.startswith("manifests:"))
        self.assertEqual(len(manifests.split()[1:]), 12)
        self.assertIn("./package.json", manifests.split())
        self.assertIn("database: PostgreSQL", output)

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
                self.assertNotIn("database: PostgreSQL", output)

    def test_prisma_provider_controls_postgres_hint(self):
        for provider in ("sqlite", "postgresql"):
            with self.subTest(provider=provider):
                output = self.probe({
                    "package.json": '{"dependencies":{"prisma":"*"}}',
                    "prisma/schema.prisma": f'datasource db {{\n  provider = "{provider}"\n}}',
                })
                self.assertEqual("database: PostgreSQL" in output, provider == "postgresql")

    def test_kysely_implies_a_server(self):
        for framework in ("react", "@sveltejs/kit"):
            with self.subTest(framework=framework):
                package = {"dependencies": {"kysely": "*", framework: "*"}}
                output = self.probe({"package.json": json.dumps(package)})
                self.assertIn("backend.md", self.hints(output))

    def test_instruction_files_for_each_agent(self):
        output = self.probe({"GEMINI.md": "# Rules\n", ".claude/rules/api.md": "# API\n", "package.json": "{}"})
        line = next(line for line in output.splitlines() if line.startswith("instructions:"))
        self.assertEqual(line.split()[1:], ["GEMINI.md", ".claude/rules"])
        control = self.probe({"package.json": "{}"})
        self.assertIn("instructions: none (A2: infer from precedent)", control.splitlines())

    def test_ui_hint_requires_flutter_sdk_evidence(self):
        for manifest, flutter in (
            ("dependencies:\n  flutter:\n    sdk: flutter # SDK dependency\n", True),
            ('environment:\n  sdk: ">=3.5.0 <4.0.0"\n', False),
        ):
            with self.subTest(manifest=manifest):
                output = self.probe({"apps/editor/pubspec.yaml": manifest})
                self.assertIn("./apps/editor/pubspec.yaml", output)
                self.assertEqual({"design.md", "native.md"} <= self.hints(output), flutter)

    def test_native_toolkits_and_declared_versions(self):
        output = self.probe({"Cargo.toml": '[dependencies]\ngpui = "=0.3.0"\nserde = { version = "1.0", features = ["derive"] }\ntokio.workspace = true\n'})
        self.assertIn("rust: tokio serde@1.0 gpui@=0.3.0", output)
        self.assertTrue({"rust.md", "design.md", "native.md"} <= self.hints(output))
        output = self.probe({"package.json": '{"exports":{"svelte":"./dist/index.js"},"devDependencies":{"svelte":"^5.56.4","@sveltejs/kit":"~2.70.3"}}'})
        self.assertIn("node: @sveltejs/kit@~2.70.3 svelte@^5.56.4", output)
        self.assertNotIn("native.md", output)

    def test_cli_manifest_does_not_imply_server(self):
        output = self.probe({"Cargo.toml": '[dependencies]\ntokio = "1"'})
        self.assertIn("rust.md", output)
        self.assertNotIn("backend.md", output)
        for manifest in ("go.work", "go.mod"):
            with self.subTest(manifest=manifest):
                output = self.probe({manifest: "go 1.23\n"})
                self.assertIn(f"manifests: ./{manifest}", output)
                self.assertEqual("go test ./..." in output, manifest == "go.mod")
                self.assertIn("go.md", output)
                self.assertNotIn("backend.md", output)

    def test_c_sources_trigger_a_hint_without_assuming_a_build_system(self):
        for source in ("main.c", "lib core/src/buffer.c"):
            with self.subTest(source=source):
                output = self.probe({source: "", "Makefile": "check:\n\t@exit 1\n"})
                self.assertIn("c.md", output.split("read-if-touched:")[-1].split())
                self.assertIn("Makefile targets: check", output)
                self.assertNotIn("backend.md", output)
        control = self.probe({
            "CMakeLists.txt": "", "src/tool.cpp": "", "src/tool.h": "",
            "vendor/dep.c": "", "build/generated.c": "", "target/tmp.c": "",
        })
        self.assertNotIn("c.md", control.split("read-if-touched:")[-1].split())

    def test_c_sources_do_not_displace_manifests(self):
        files = {f"src/example-{n}.c": "" for n in range(20)}
        files["tools/cli/go.mod"] = "module example.org/tool"
        output = self.probe(files)
        self.assertIn("go (./tools/cli): go test ./...", output)
        self.assertIn("c.md", output.split("read-if-touched:")[-1].split())

    def test_monorepo_check_hints_name_each_working_directory(self):
        output = self.probe({
            "go.work": "go 1.23\nuse ./services/api",
            "services/api/go.mod": "module example.org/api",
            "src tauri/Cargo.toml": "[package]\nname='shell'",
            "apps/ui/pubspec.yaml": "dependencies:\n  flutter:\n    sdk: flutter\n",
            "apps/ui/test/widget_test.dart": "",
            "tools/cli/pubspec.yaml": "name: cli\n",
        })
        for line in ("go (./services/api): go test ./...", "cargo (./src tauri): cargo fmt --check",
                     "flutter (./apps/ui): flutter analyze, flutter test", "dart (./tools/cli): dart analyze"):
            self.assertIn(line, output)
        self.assertNotIn("\ngo: go test", output)
        self.assertNotIn("dart test", output)

    def test_unused_composer_manifests_do_not_displace_module_hints(self):
        files = {f"archived/pkg-{n}/composer.json": "{}" for n in range(12)}
        files["workers/z/go.mod"] = "module example.org/worker"
        output = self.probe(files)
        self.assertIn("./workers/z/go.mod", output)
