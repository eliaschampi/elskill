"""Compare guide token counts and rule ID parity against a frozen guide. Requires tiktoken and PyYAML."""
from collections import Counter
from pathlib import Path
import sys

import tiktoken
from check import prose, split_rules

ENTRY_TOKEN_LIMIT = 1350
REF_TOKEN_LIMIT = 3000
ROUTE_TOKEN_LIMIT = 8500


def est_tokens(path):
    return (path.stat().st_size + 3) // 4


def measure(root):
    encoding = tiktoken.get_encoding("o200k_base")
    sizes = {}
    est = {}
    rules = Counter()
    for path in sorted(root.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        rel = path.relative_to(root)
        sizes[rel] = len(encoding.encode(text))
        est[rel] = est_tokens(path)
        defined, _ = split_rules(prose(text))
        rules.update(defined)
    if Path("SKILL.md") not in sizes or not rules:
        raise SystemExit(f"Missing guide or rule definitions in {root}")
    return sizes, est, rules


def check_budgets(est):
    errors = []
    entry = est[Path("SKILL.md")]
    if entry > ENTRY_TOKEN_LIMIT:
        errors.append(f"SKILL.md exceeds budget (~{entry}/{ENTRY_TOKEN_LIMIT})")
    refs = sorted((size for rel, size in est.items() if rel != Path("SKILL.md")), reverse=True)
    for rel, size in est.items():
        if rel != Path("SKILL.md") and size > REF_TOKEN_LIMIT:
            errors.append(f"{rel} exceeds budget (~{size}/{REF_TOKEN_LIMIT})")
    route = entry + sum(refs[:3])
    if route > ROUTE_TOKEN_LIMIT:
        errors.append(f"SKILL.md with the three largest references exceeds budget (~{route}/{ROUTE_TOKEN_LIMIT})")
    if errors:
        raise SystemExit("\n".join(errors))


def compare(before, after, no_grow=False):
    old, _, previous = measure(before)
    new, est, current = measure(after)
    if old.keys() != new.keys():
        raise SystemExit(f"Review changed routes: {old.keys() ^ new.keys()}")
    if previous != current:
        raise SystemExit(f"Removed {previous - current}, added {current - previous}")
    for path in old:
        print(f"{path!s:36} {old[path]:5} {new[path]:5} {new[path] - old[path]:+5}")
    print(f"Guide: {sum(old.values())} -> {sum(new.values())}. Same {len(current)} rule IDs.")
    check_budgets(est)
    if no_grow and any(new[path] > old[path] for path in old):
        raise SystemExit("A guide file grew")


if __name__ == "__main__":
    args = sys.argv[1:]
    no_grow = "--no-grow" in args
    paths = [arg for arg in args if arg != "--no-grow"]
    if len(paths) != 2:
        raise SystemExit("usage: compare_guides.py [--no-grow] <before> <after>")
    compare(Path(paths[0]), Path(paths[1]), no_grow=no_grow)
