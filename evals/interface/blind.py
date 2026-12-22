"""Compare screenshots in both orders without sending source, paths or guide labels."""
import base64
import json
from pathlib import Path
import subprocess
import sys
import tempfile

here = Path(__file__).resolve().parent
rubric = (here / "rubric.txt").read_text()


def vote(folder, case, brief, order):
    record = folder / f"{case}.{order[0]}-first.vote.json"
    if record.exists():
        raise SystemExit(f"Already scored: {record}")
    parts = [{"type": "text", "text": brief}]
    for label, arm in zip("AB", order):
        parts.append({"type": "text", "text": label})
        for width in (1280, 390):
            for state in ("before", "after"):
                image = folder / f"{case}.1.{arm}.html-{width}-{state}.png"
                if image.exists():
                    data = base64.b64encode(image.read_bytes()).decode()
                    parts.append({"type": "image", "source": {"type": "base64", "media_type": "image/png", "data": data}})
                else:
                    parts.append({"type": "text", "text": f"{width} {state} unavailable"})
    message = {"type": "user", "message": {"role": "user", "content": parts}}
    with tempfile.TemporaryDirectory() as cwd:
        run = subprocess.run([
            "claude", "-p", "--model", "sonnet", "--setting-sources", "project", "--strict-mcp-config",
            "--disable-slash-commands", "--no-session-persistence", "--verbose", "--input-format", "stream-json",
            "--output-format", "stream-json", "--tools", "", "--max-budget-usd", "0.25", "--system-prompt", rubric,
        ], cwd=cwd, input=json.dumps(message) + "\n", capture_output=True, text=True, timeout=150)
    reply = next(event for event in map(json.loads, run.stdout.splitlines()) if event["type"] == "result")
    saved = {"order": order, "model": list(reply["modelUsage"]), "usd": reply["total_cost_usd"],
             "error": bool(run.returncode or reply.get("is_error")), "answer": reply.get("result")}
    record.write_text(json.dumps(saved, ensure_ascii=False) + "\n")
    print(record.name, saved["error"], flush=True)
    if saved["error"]:
        raise SystemExit("No visual judgment returned")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    suite = Path(sys.argv[2]) if len(sys.argv) > 2 else here / "holdout.json"
    for case, (brief, *_) in json.loads(suite.read_text()).items():
        if all((folder / f"{case}.1.{arm}.html").exists() for arm in ("old", "new")):
            vote(folder, case, brief, ["old", "new"])
            vote(folder, case, brief, ["new", "old"])
