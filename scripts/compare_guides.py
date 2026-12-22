"""Check the same reference routes against a frozen guide. Requires tiktoken and PyYAML."""
from collections import Counter
from pathlib import Path
import sys

import tiktoken
from check import prose, split_rules


def measure(root):
    encoding = tiktoken.get_encoding("o200k_base")
    sizes = {}
    rules = Counter()
    for path in sorted(root.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        sizes[path.relative_to(root)] = len(encoding.encode(text))
        defined, _ = split_rules(prose(text))
        rules.update(defined)
    if Path("SKILL.md") not in sizes or not rules:
        raise SystemExit(f"Missing guide or rule definitions in {root}")
    return sizes, rules


def compare(before, after):
    old, previous = measure(before)
    new, current = measure(after)
    if old.keys() != new.keys():
        raise SystemExit(f"Review changed routes: {old.keys() ^ new.keys()}")
    if previous != current:
        raise SystemExit(f"Removed {previous - current}, added {current - previous}")
    for path in old:
        print(f"{path!s:36} {old[path]:5} {new[path]:5} {new[path] - old[path]:+5}")
    print(f"Guide: {sum(old.values())} -> {sum(new.values())}. Same {len(current)} rule IDs.")
    if any(new[path] > old[path] for path in old):
        raise SystemExit("A guide file grew")


if __name__ == "__main__":
    compare(*map(Path, sys.argv[1:]))
