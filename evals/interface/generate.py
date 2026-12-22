"""One completion per cell, no model tools. Keep the first response, including failures."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import time

here = Path(__file__).resolve().parent
cases = json.loads((here / "cases.json").read_text())
desk = (here / "desk.html").read_text()


def prompt(case, guide):
    brief = cases[case]
    refs = [] if case == "copy" else ["code", "design", "composition", "web-platform"]
    if isinstance(brief, list):
        refs.append("design-direction")
        subject, start, end, *modes = brief
        control = {
            "button": 'button with id="flip" to switch between states',
            "select": 'native select with id="flip" and exactly two options in state order',
            "checkbox": 'native checkbox with id="flip", initially unchecked, to switch states',
        }[modes[0] if modes else "button"]
        task = f"""Create a distinctive public page. {subject}
Use a visible {control}. Show the current state in visible text inside id="result", initially "{start}", then "{end}", then back. The experience should work on phones and desktop."""
    else:
        task = brief + "\n" + desk
    files = [guide / "SKILL.md", *(guide / "references" / (r + ".md") for r in refs)]
    system = "\n".join(p.read_text() for p in files)
    return system, task + "\nReturn only the complete standalone HTML file, inline CSS and JS, no external resources. Tools are unavailable. The harness runs the browser checks."


def generate(out, model, name, system, task):
    record = out / (name + ".json")
    if record.exists():
        raise SystemExit(f"Refusing to replace {record}")
    start = time.monotonic()
    with tempfile.TemporaryDirectory() as cwd:
        run = subprocess.run([
            "claude", "-p", "--model", model, "--setting-sources", "project", "--strict-mcp-config",
            "--disable-slash-commands", "--no-session-persistence", "--output-format", "json",
            "--tools", "", "--max-budget-usd", "0.25", "--system-prompt", system, "--", task,
        ], cwd=cwd, capture_output=True, text=True, timeout=240)
    reply = json.loads(run.stdout)
    usage = reply["usage"]
    result = {
        "model": list(reply["modelUsage"]), "seconds": round(time.monotonic() - start, 2),
        "input": sum(usage[k] for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens")),
        "output": usage["output_tokens"], "usd": reply["total_cost_usd"],
        "error": bool(run.returncode or reply.get("is_error")),
    }
    record.write_text(json.dumps(result) + "\n")
    print(name, result, flush=True)
    if result["error"]:
        raise SystemExit("Model request failed")
    html = reply["result"].strip().removeprefix("```html").removeprefix("```").removesuffix("```").strip()
    (out / (name + ".html")).write_text(html + "\n")


if __name__ == "__main__":
    old, new, dest, model, count, *suite = sys.argv[1:]
    if suite:
        cases = json.loads(Path(suite[0]).read_text())
    out = Path(dest)
    out.mkdir(parents=True, exist_ok=True)
    pair = [("old", Path(old)), ("new", Path(new))]
    for repeat in range(1, int(count) + 1):
        for i, case in enumerate(cases):
            for label, root in (pair if (i + repeat) % 2 else reversed(pair)):
                generate(out, model, f"{case}.{repeat}.{label}", *prompt(case, root))
