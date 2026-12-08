import json
import re
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
PACK = REPO_ROOT / "evals" / "scripts" / "pack_blind.py"


class TestEvalProtocol(unittest.TestCase):
    def test_briefs_and_rubric_exist(self) -> None:
        briefs = sorted((REPO_ROOT / "evals" / "briefs").glob("*.md"))
        self.assertEqual(len(briefs), 6, [b.name for b in briefs])
        rubric = (REPO_ROOT / "evals" / "rubric.md").read_text(encoding="utf-8")
        for word in ("forma", "buyout", "slop"):
            self.assertIsNone(
                re.search(rf"\b{word}\b", rubric, re.IGNORECASE),
                f"rubric must stay neutral (found '{word}')",
            )

    def test_pack_blind_hides_contestants_and_writes_key(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            runs = Path(tmp) / "runs"
            for contestant in ("none", "forma", "other"):
                run_dir = runs / "p1" / contestant / "r1"
                run_dir.mkdir(parents=True)
                (run_dir / "index.html").write_text(
                    f"<!doctype html><title>{contestant}</title><h1>{contestant}</h1>", encoding="utf-8"
                )
            out = Path(tmp) / "blind"
            proc = subprocess.run(
                [sys.executable, str(PACK), "--runs", str(runs), "--out", str(out), "--seed", "11"],
                capture_output=True, text=True, timeout=60,
            )
            self.assertEqual(proc.returncode, 0, proc.stdout + proc.stderr)
            self.assertNotIn("forma", proc.stdout)
            key = json.loads((out / "KEY.json").read_text(encoding="utf-8"))
            self.assertEqual(key["seed"], 11)
            codes = key["key"]["p1"]
            self.assertEqual(sorted(v["contestant"] for v in codes.values()), ["forma", "none", "other"])
            for code in codes:
                self.assertTrue((out / "p1" / code / "index.html").is_file())
                self.assertNotIn(codes[code]["contestant"], code.lower())
            self.assertTrue((out / "p1" / "compare.html").is_file())

            # Same seed -> same assignment (reproducible)
            out2 = Path(tmp) / "blind2"
            subprocess.run(
                [sys.executable, str(PACK), "--runs", str(runs), "--out", str(out2), "--seed", "11"],
                capture_output=True, text=True, timeout=60, check=True,
            )
            key2 = json.loads((out2 / "KEY.json").read_text(encoding="utf-8"))
            self.assertEqual(key["key"], key2["key"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
