#!/usr/bin/env python3
"""Blind-pack evaluation runs for the Forma UI public evaluation protocol.

Expected input layout (one folder per run, deliverable inside):

    <runs>/<brief-id>/<contestant>/<run-n>/  (index.html or out/index.html, plus assets)

Output layout:

    <out>/<brief-id>/<CODE>/...      copied deliverable under a random code
    <out>/<brief-id>/compare.html    side-by-side workbench (build_compare.py)
    <out>/KEY.json                   code -> contestant/run (keep away from reviewers)

Standard library only. Python 3.9+.
"""
import argparse
import json
import random
import shutil
import string
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Optional

REPO_ROOT = Path(__file__).resolve().parents[2]
INSPECT = REPO_ROOT / "skills" / "forma-ui" / "scripts" / "inspect_page.mjs"
COMPARE = REPO_ROOT / "skills" / "forma-ui" / "scripts" / "build_compare.py"


def find_entry(run_dir: Path) -> Optional[Path]:
    for candidate in (run_dir / "index.html", run_dir / "out" / "index.html"):
        if candidate.is_file():
            return candidate
    htmls = sorted(run_dir.rglob("*.html"))
    return htmls[0] if htmls else None


def make_codes(n: int, rng: random.Random) -> List[str]:
    pool = [a + b for a in string.ascii_uppercase for b in string.ascii_uppercase]
    rng.shuffle(pool)
    return pool[:n]


def collect(runs: Path) -> Dict[str, List[Dict[str, str]]]:
    briefs: Dict[str, List[Dict[str, str]]] = {}
    for brief_dir in sorted(p for p in runs.iterdir() if p.is_dir()):
        items = []
        for contestant_dir in sorted(p for p in brief_dir.iterdir() if p.is_dir()):
            for run_dir in sorted(p for p in contestant_dir.iterdir() if p.is_dir()):
                entry = find_entry(run_dir)
                items.append({
                    "contestant": contestant_dir.name,
                    "run": run_dir.name,
                    "dir": str(run_dir),
                    "entry": str(entry) if entry else "",
                })
        if items:
            briefs[brief_dir.name] = items
    return briefs


def main(argv: Optional[List[str]] = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--runs", required=True, help="Folder of runs: <brief>/<contestant>/<run>/")
    ap.add_argument("--out", required=True, help="Output folder for the blind pack")
    ap.add_argument("--seed", type=int, required=True, help="Published random seed")
    ap.add_argument("--inspect", action="store_true", help="Render desktop/mobile screenshots with inspect_page.mjs")
    ap.add_argument("--dry-run", action="store_true", help="Print the plan without copying")
    args = ap.parse_args(argv)

    runs = Path(args.runs)
    if not runs.is_dir():
        print(f"error: --runs folder not found: {runs}", file=sys.stderr)
        return 2
    out = Path(args.out)
    rng = random.Random(args.seed)
    briefs = collect(runs)
    if not briefs:
        print("error: no runs found", file=sys.stderr)
        return 2

    key: Dict[str, Dict[str, Dict[str, str]]] = {}
    for brief, items in briefs.items():
        rng.shuffle(items)
        codes = make_codes(len(items), rng)
        key[brief] = {}
        brief_out = out / brief
        candidates = []
        for code, item in zip(codes, items):
            key[brief][code] = {"contestant": item["contestant"], "run": item["run"]}
            dest = brief_out / code
            print(f"{brief}/{code} <- {'(hidden)' if not args.dry_run else item['contestant'] + '/' + item['run']}")
            if args.dry_run:
                continue
            if dest.exists():
                shutil.rmtree(dest)
            shutil.copytree(item["dir"], dest)
            entry_rel = Path(item["entry"]).relative_to(item["dir"]) if item["entry"] else None
            if entry_rel is not None:
                candidates.append({"id": code, "name": f"Candidate {code}", "src": str((dest / entry_rel).resolve())})
                if args.inspect:
                    subprocess.run([
                        "node", str(INSPECT), str(dest / entry_rel), "--root", str(dest),
                        "--size", "desktop,mobile", "--full", "--out", str(dest / "_shots"),
                    ], check=False)
        if not args.dry_run and candidates:
            cmd = [sys.executable, str(COMPARE), "--out", str(brief_out / "compare.html"), "--title", f"Blind pack — {brief}"]
            for cand in candidates:
                cmd += ["--candidate", json.dumps(cand)]
            subprocess.run(cmd, check=False)

    if not args.dry_run:
        out.mkdir(parents=True, exist_ok=True)
        (out / "KEY.json").write_text(json.dumps({"seed": args.seed, "key": key}, indent=2), encoding="utf-8")
        print(f"Key written to {out / 'KEY.json'} — do not share with reviewers until scoring closes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
