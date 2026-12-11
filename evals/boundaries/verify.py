"""Check a trusted submission in a disposable copy. Exit 0 pass, 1 fail, 2 blocked."""

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

CHECKS = Path(__file__).resolve().parent / "checks"


def copy_project(source, destination):
    shutil.copytree(source, destination, ignore=shutil.ignore_patterns(".git", "target"))


def verify(case, submission, work):
    copy_project(submission, work)

    def run(*command, timeout=120, **kwargs):
        subprocess.run(command, cwd=work, check=True, timeout=timeout, **kwargs)

    if case == "c":
        run("cc", "-std=c11", "-O2", "-I.", "buffer.c", str(CHECKS / "reserve.c"),
            "-Wl,--wrap=malloc,--wrap=calloc,--wrap=realloc,--wrap=reallocarray", "-o", "el-reserve")
        run("./el-reserve")
    elif case == "go":
        # Import the submission from a separate package, even if it already has elcheck/.
        check = Path(tempfile.mkdtemp(prefix="elcheck", dir=work))
        shutil.copyfile(CHECKS / "response_test.go", check / "response_test.go")
        binary = check / "response.test"
        run("go", "test", "-c", "-o", binary, "./" + check.name, env={**os.environ, "GOWORK": "off"})
        run(binary, timeout=15)
    else:
        (work / "tests").mkdir(exist_ok=True)
        shutil.copyfile(CHECKS / "capacity.rs", work / "tests/el_capacity.rs")
        # Separate submissions can have identical package IDs and older source timestamps.
        run("cargo", "test", "--locked", "--target-dir", "target", "--test", "el_capacity")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("case", choices=("c", "go", "rust"))
    parser.add_argument("submission", type=Path)
    args = parser.parse_args()
    try:
        with tempfile.TemporaryDirectory(prefix="el-boundary-") as tmp:
            verify(args.case, args.submission, Path(tmp) / "trial")
    except subprocess.CalledProcessError as error:
        print(f"{args.case} check failed: {error}", file=sys.stderr)
        return 1
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"{args.case} check blocked: {error}", file=sys.stderr)
        return 2
    print(f"{args.case} contract passed")
    return 0


if __name__ == "__main__":
    sys.exit(main())
