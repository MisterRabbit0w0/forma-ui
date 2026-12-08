from __future__ import annotations

import importlib.util
import json
import struct
import subprocess
import tempfile
import unittest
import zlib
from pathlib import Path
from typing import Any, Dict, List
from unittest import mock


REPO_ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = REPO_ROOT / "skills" / "forma-ui" / "scripts"
FIXTURES_DIR = REPO_ROOT / "tests" / "fixtures"

INSPECT_PAGE = SCRIPTS_DIR / "inspect_page.mjs"
BUILD_COMPARE = SCRIPTS_DIR / "build_compare.py"
SCAN_TOKENS = SCRIPTS_DIR / "scan_tokens.py"
CURATE_ASSETS = SCRIPTS_DIR / "curate_assets.py"
INIT_EDITORIAL_STACK = SCRIPTS_DIR / "init_editorial_stack.mjs"


def load_python_module(path: Path, name: str) -> Any:
    spec = importlib.util.spec_from_file_location(name, str(path))
    assert spec is not None and spec.loader is not None
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def make_minimal_png(width: int = 8, height: int = 6) -> bytes:
    """Create a valid minimal RGB PNG using Python stdlib only."""
    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    raw_rows = b"".join(b"\x00" + (b"\x1d\x4e\xd8" * width) for _ in range(height))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw_rows))
        + chunk(b"IEND", b"")
    )


def run_cmd(cmd: List[str], timeout: int = 90) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )


class TestInspectPageCLI(unittest.TestCase):
    def test_help_and_dry_run(self) -> None:
        proc_help = run_cmd(["node", str(INSPECT_PAGE), "--help"])
        self.assertEqual(proc_help.returncode, 0, proc_help.stderr)
        self.assertIn("--stress-probe", proc_help.stdout)
        self.assertIn("--stitch", proc_help.stdout)

        proc_dry = run_cmd([
            "node",
            str(INSPECT_PAGE),
            str(FIXTURES_DIR / "clean-page.html"),
            "--size",
            "desktop,mobile",
            "--stress-probe",
            "--dry-run",
        ])
        self.assertEqual(proc_dry.returncode, 0, proc_dry.stderr)
        plan = json.loads(proc_dry.stdout)
        self.assertTrue(plan.get("dryRun"))
        self.assertEqual(len(plan.get("viewports", [])), 2)

    def test_clean_page_passes_with_stress_probe(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "clean"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "clean-page.html"),
                "--size",
                "desktop,mobile",
                "--stress-probe",
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report_path = out_dir / "report.json"
            self.assertTrue(report_path.is_file(), "report.json not created")
            report = json.loads(report_path.read_text(encoding="utf-8"))
            self.assertTrue(report["totals"]["passed"], f"Expected clean-page to pass: {report['totals']}")
            self.assertEqual(report["totals"]["criticalIssues"], 0)
            self.assertEqual(report["totals"]["lintWarnings"], 0)

            for entry in report["results"]:
                self.assertEqual(entry["issues"]["consoleErrors"], [])
                self.assertEqual(entry["issues"]["pageErrors"], [])
                self.assertEqual(entry["issues"]["brokenImages"], [])
                self.assertFalse(entry["geometry"]["horizontalOverflow"]["hasOverflow"])
                self.assertEqual(entry["geometry"]["overlappingPairs"], [])
                self.assertEqual(entry["geometry"]["occludedTargets"], [])
                self.assertEqual(entry["geometry"]["smallTouchTargets"], [])
                self.assertEqual(entry["contrast"]["failures"], [])
                self.assertEqual(entry["lint"]["findings"], [])
                self.assertIsNotNone(entry["stressFindings"])
                self.assertFalse(entry["stressFindings"]["horizontalOverflow"])
                self.assertEqual(entry["stressFindings"]["overflowPx"], 0)
                self.assertTrue(Path(entry["screenshot"]).is_file())

    def test_sloppy_page_catches_all_defects_and_antislop_rules(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "sloppy"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "sloppy-page.html"),
                "--size",
                "desktop,mobile",
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertFalse(report["totals"]["passed"])
            self.assertGreater(report["totals"]["criticalIssues"], 0)

            by_vp = {r["viewport"]["name"]: r for r in report["results"]}
            desktop = by_vp["desktop"]
            mobile = by_vp["mobile"]

            # Broken image + failed HTTP request
            self.assertGreaterEqual(len(desktop["issues"]["brokenImages"]), 1)
            self.assertGreaterEqual(len(desktop["issues"]["failedRequests"]), 1)

            # Geometry: overflow, overlap, click-target occlusion, small mobile touch targets
            self.assertTrue(desktop["geometry"]["horizontalOverflow"]["hasOverflow"])
            self.assertTrue(mobile["geometry"]["horizontalOverflow"]["hasOverflow"])
            self.assertGreaterEqual(len(desktop["geometry"]["overlappingPairs"]), 1)
            self.assertGreaterEqual(len(desktop["geometry"]["occludedTargets"]), 1)
            self.assertGreaterEqual(len(mobile["geometry"]["smallTouchTargets"]), 1)

            # Contrast + typography checks
            self.assertGreaterEqual(len(desktop["contrast"]["failures"]), 1)
            self.assertGreaterEqual(len(desktop["contrast"]["microFonts"]), 1)
            self.assertGreaterEqual(len(desktop["contrast"]["tightLineHeights"]), 1)
            self.assertGreaterEqual(len(desktop["contrast"]["overlongParagraphs"]), 1)

            # All 7 Anti-AI-Slop rendered lint rules on desktop
            lint_rules = {f["rule"] for f in desktop["lint"]["findings"]}
            expected_rules = {
                "nested-card-in-card",
                "fragmented-first-viewport-cards",
                "repeated-status-pills",
                "body-weight-inflation",
                "pastel-circular-icon-badges",
                "indigo-violet-gradient-heading",
                "left-border-callout-boxes",
            }
            self.assertTrue(
                expected_rules.issubset(lint_rules),
                f"Missing anti-slop rules: {sorted(expected_rules - lint_rules)} (got {sorted(lint_rules)})",
            )

    def test_steps_frames_mark_param_and_stitch_modes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            # 1. --steps + --frames + --mark + --param/--states
            out_interactive = tmp_path / "interactive"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "clean-page.html"),
                "--size",
                "desktop",
                "--param",
                "state",
                "--states",
                "default,open",
                "--steps",
                "log: click #toggle-drawer; fill #note-input Kestrel-01; click #save-note",
                "--frames",
                "3",
                "--interval",
                "60",
                "--mark",
                "1=#hero-title; 2=#toggle-drawer",
                "--out",
                str(out_interactive),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_interactive / "report.json").read_text(encoding="utf-8"))
            self.assertEqual(len(report["results"]), 2)
            for r in report["results"]:
                self.assertTrue(Path(r["screenshot"]).is_file())
                self.assertIsNotNone(r["framesSheet"])
                self.assertTrue(Path(r["framesSheet"]).is_file())
                self.assertEqual(len(r["marks"]), 2)
                self.assertEqual(len(r["steps"]), 1)

            # 2. Standalone --stitch + --label
            shot_a = Path(report["results"][0]["screenshot"])
            shot_b = Path(report["results"][1]["screenshot"])
            stitched_out = tmp_path / "stitched.png"
            proc_stitch = run_cmd([
                "node",
                str(INSPECT_PAGE),
                "--stitch",
                str(shot_a),
                "--label",
                "State Default",
                "--stitch",
                str(shot_b),
                "--label",
                "State Open",
                "--out",
                str(stitched_out),
            ])
            self.assertEqual(proc_stitch.returncode, 0, proc_stitch.stdout + "\n" + proc_stitch.stderr)
            self.assertTrue(stitched_out.is_file(), "Stitched PNG was not created")
            self.assertEqual(stitched_out.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")

            # 3. Multi-target auto sheet.png
            out_multi = tmp_path / "multi"
            proc_multi = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "compare-dir" / "dir-a.html"),
                str(FIXTURES_DIR / "compare-dir" / "dir-b.html"),
                "--size",
                "desktop",
                "--thumb",
                "--out",
                str(out_multi),
            ])
            self.assertEqual(proc_multi.returncode, 0, proc_multi.stdout + "\n" + proc_multi.stderr)
            multi_report = json.loads((out_multi / "report.json").read_text(encoding="utf-8"))
            self.assertIsNotNone(multi_report["sheetPath"])
            self.assertTrue(Path(multi_report["sheetPath"]).is_file())

    def test_v3_typography_webgl_fallback_and_crude_svg_detection(self) -> None:
        fixture_html = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>v3 Telemetry & Lint Probe</title>
  <style>
    body { margin: 0; padding: 24px; background: #faf9f5; color: #181a18; font-family: system-ui, sans-serif; }
    h1 { font-family: "UnloadedEditorialDisplay", Georgia, serif; font-size: 44px; margin: 0 0 16px; }
    .stage { display: flex; gap: 24px; align-items: center; }
  </style>
</head>
<body>
  <h1>Precision Daylight Architecture</h1>
  <div class="stage">
    <svg width="340" height="260" viewBox="0 0 340 260" aria-label="Product hardware silhouette">
      <rect x="20" y="20" width="300" height="220" fill="#181a18"/>
      <rect x="40" y="40" width="260" height="180" fill="#2c302c"/>
      <circle cx="170" cy="110" r="45" fill="#d97706"/>
      <circle cx="170" cy="110" r="24" fill="#181a18"/>
      <circle cx="170" cy="110" r="8" fill="#faf9f5"/>
      <rect x="70" y="175" width="200" height="12" fill="#9ca3af"/>
      <rect x="70" y="195" width="140" height="10" fill="#6b7280"/>
      <circle cx="60" cy="60" r="6" fill="#e5e7eb"/>
      <circle cx="280" cy="60" r="6" fill="#e5e7eb"/>
      <circle cx="60" cy="200" r="6" fill="#e5e7eb"/>
      <circle cx="280" cy="200" r="6" fill="#e5e7eb"/>
      <path d="M90 165 L250 165" stroke="#faf9f5" stroke-width="2"/>
    </svg>
    <canvas id="gl-probe" width="180" height="120"></canvas>
  </div>
  <script>
    const c = document.getElementById('gl-probe');
    const gl = c.getContext('webgl2', { preserveDrawingBuffer: true }) || c.getContext('webgl', { preserveDrawingBuffer: true });
    if (gl) {
      gl.viewport(0, 0, c.width, c.height);
      gl.clearColor(0.14, 0.31, 0.22, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  </script>
</body>
</html>
"""
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            probe_file = tmp_path / "v3-probe.html"
            out_dir = tmp_path / "out"
            probe_file.write_text(fixture_html, encoding="utf-8")

            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(probe_file),
                "--size",
                "desktop",
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            entry = report["results"][0]

            # Typography telemetry + silent fallback detection
            self.assertIsInstance(entry["typography"]["loadedFonts"], list)
            self.assertTrue(entry["typography"]["fallbackDetected"])

            # WebGL2 telemetry
            self.assertEqual(entry["webgl"]["canvasCount"], 1)
            self.assertEqual(entry["webgl"]["errorCount"], 0)
            self.assertEqual(entry["webgl"]["blankCount"], 0)
            self.assertFalse(entry["webgl"]["hasBlankOrError"])

            # Both v3.0 lint rules triggered
            rules = {f["rule"] for f in entry["lint"]["findings"]}
            self.assertIn("display-font-fallback", rules)
            self.assertIn("crude-svg-hero-illustration", rules)

    def test_root_decoupling_and_non_ancestor_fallback(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            proj = Path(tmp) / "proj"
            unrelated = Path(tmp) / "unrelated-root"
            unrelated.mkdir(parents=True)
            (proj / "assets").mkdir(parents=True)
            nested_dir = proj / ".forma-ui" / "demo-task" / "explore"
            nested_dir.mkdir(parents=True)
            out_dir = proj / ".forma-ui" / "demo-task" / "shots"

            (proj / "assets" / "shared.css").write_text(
                "body { margin: 0; padding: 24px; background: #f7f5f0; color: #171717; font-family: system-ui, sans-serif; }\n",
                encoding="utf-8",
            )
            (proj / "assets" / "plate.svg").write_text(
                '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" viewBox="0 0 160 100"><rect width="160" height="100" fill="#184e77"/></svg>',
                encoding="utf-8",
            )
            nested_html = nested_dir / "page.html"
            nested_html.write_text(
                """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nested Workspace Target</title>
  <link rel="stylesheet" href="/assets/shared.css" />
</head>
<body>
  <main>
    <h1>Root-Decoupled Preview</h1>
    <p>Verifies root-relative stylesheet and shared SVG asset resolution under explicit --root.</p>
    <img src="../../../assets/plate.svg" alt="Shared plate" width="160" height="100" />
  </main>
</body>
</html>
""",
                encoding="utf-8",
            )

            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(nested_html),
                "--root",
                str(proj),
                "--out",
                str(out_dir),
                "--size",
                "desktop",
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertTrue(report["totals"]["passed"], proc.stdout)
            self.assertEqual(report.get("rootWarnings"), [])
            self.assertEqual(Path(report["rootDir"]).resolve(), proj.resolve())
            entry = report["results"][0]
            self.assertEqual(entry["issues"]["failedRequests"], [])
            self.assertEqual(entry["issues"]["brokenImages"], [])

            # Non-ancestor --root must warn cleanly and fall back safely in --dry-run
            proc_fb = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "clean-page.html"),
                "--root",
                str(unrelated),
                "--dry-run",
            ])
            self.assertEqual(proc_fb.returncode, 0, proc_fb.stdout + "\n" + proc_fb.stderr)
            self.assertIn("not an ancestor", proc_fb.stderr.lower())
            plan = json.loads(proc_fb.stdout)
            self.assertEqual(len(plan.get("rootWarnings", [])), 1)
            self.assertEqual(Path(plan["targets"][0]["serveRoot"]).resolve(), REPO_ROOT.resolve())


EDITORIAL_LINT_IDS = {
    "kicker-overuse",
    "numbered-section-markers",
    "italic-accent-headline",
    "mono-label-saturation",
    "default-split-hero",
    "unsourced-stat-row",
}

SHIP_IDS = {
    "missing-title",
    "title-length",
    "missing-description",
    "missing-og",
    "missing-twitter-card",
    "missing-favicon",
    "missing-lang",
    "h1-count",
    "img-missing-alt",
    "img-missing-dimensions",
    "heavy-image",
    "legacy-image-format",
    "page-weight",
    "lcp",
    "font-display",
}


def chrome_available() -> bool:
    proc = run_cmd([
        "node",
        str(INSPECT_PAGE),
        str(FIXTURES_DIR / "clean-page.html"),
        "--dry-run",
    ])
    if proc.returncode != 0:
        return False
    try:
        return bool(json.loads(proc.stdout).get("chromeBinary"))
    except (ValueError, AttributeError):
        return False


def make_noise_png(width: int, height: int, seed: int = 7) -> bytes:
    """Incompressible RGB PNG (pseudo-random pixels) for page-weight checks."""
    import random

    rng = random.Random(seed)

    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    raw_rows = b"".join(b"\x00" + bytes(rng.getrandbits(8) for _ in range(width * 3)) for _ in range(height))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw_rows, 1))
        + chunk(b"IEND", b"")
    )


class TestEditorialLintAndShip(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if not chrome_available():
            raise unittest.SkipTest("Chrome/Chromium not found; skipping live inspect_page checks")

    def _inspect(self, target: Path, out_dir: Path, *extra: str) -> subprocess.CompletedProcess:
        return run_cmd([
            "node",
            str(INSPECT_PAGE),
            str(target),
            "--size",
            "desktop",
            "--out",
            str(out_dir),
            *extra,
        ])

    def test_help_and_dry_run_accept_ship_flag(self) -> None:
        proc_help = run_cmd(["node", str(INSPECT_PAGE), "--help"])
        self.assertEqual(proc_help.returncode, 0, proc_help.stderr)
        self.assertIn("--ship", proc_help.stdout)

        proc_dry = run_cmd([
            "node",
            str(INSPECT_PAGE),
            str(FIXTURES_DIR / "editorial-slop.html"),
            "--ship",
            "--dry-run",
        ])
        self.assertEqual(proc_dry.returncode, 0, proc_dry.stderr)
        plan = json.loads(proc_dry.stdout)
        self.assertTrue(plan.get("dryRun"))
        self.assertTrue(plan.get("ship"))

    def test_editorial_slop_fixture_triggers_all_new_lint_ids(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "slop"
            proc = self._inspect(FIXTURES_DIR / "editorial-slop.html", out_dir)
            # Lint and ship findings are advisory without --ship
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            entry = report["results"][0]
            self.assertTrue(entry["summary"]["passed"], proc.stdout)

            rules = {f["rule"] for f in entry["lint"]["findings"]}
            self.assertTrue(
                EDITORIAL_LINT_IDS.issubset(rules),
                f"Missing editorial lint ids: {sorted(EDITORIAL_LINT_IDS - rules)} (got {sorted(rules)})",
            )
            kicker = next(f for f in entry["lint"]["findings"] if f["rule"] == "kicker-overuse")
            self.assertGreaterEqual(kicker["count"], 3)
            self.assertLessEqual(len(kicker["samples"]), 5)

            ship = entry["ship"]
            self.assertFalse(ship["ok"])
            self.assertIn("missing-og", ship["findings"])
            self.assertIn("missing-favicon", ship["findings"])
            self.assertEqual(set(ship["checks"].keys()), SHIP_IDS)
            self.assertIn("ship=[", proc.stdout)
            self.assertIn("missing-og", proc.stdout)

    def test_ship_flag_fails_slop_fixture(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "slop-ship"
            proc = self._inspect(FIXTURES_DIR / "editorial-slop.html", out_dir, "--ship")
            self.assertNotEqual(proc.returncode, 0, proc.stdout)
            self.assertIn("[FAIL]", proc.stdout)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertFalse(report["totals"]["passed"])
            self.assertGreater(report["totals"]["shipFindings"], 0)

    def test_ship_ready_fixture_is_clean(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "ready"
            proc = self._inspect(FIXTURES_DIR / "ship-ready.html", out_dir, "--ship")
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            self.assertIn("lint=[none]", proc.stdout)
            self.assertIn("ship=[ok]", proc.stdout)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            entry = report["results"][0]
            self.assertTrue(entry["summary"]["passed"])
            rules = {f["rule"] for f in entry["lint"]["findings"]}
            self.assertEqual(rules & EDITORIAL_LINT_IDS, set())
            self.assertTrue(entry["ship"]["ok"], entry["ship"]["findings"])
            self.assertEqual(entry["ship"]["findings"], [])
            lcp = entry["ship"]["checks"]["lcp"]
            self.assertIn("ms", lcp)
            self.assertFalse(lcp["failed"])

    def test_clean_page_has_no_editorial_lint(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "clean"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(FIXTURES_DIR / "clean-page.html"),
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            for entry in report["results"]:
                rules = {f["rule"] for f in entry["lint"]["findings"]}
                self.assertEqual(rules & EDITORIAL_LINT_IDS, set(), proc.stdout)
                self.assertTrue(entry["summary"]["passed"])

    def test_ship_weight_format_dimension_and_font_display_checks(self) -> None:
        page = """<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Hi</title>
  <style>
    @font-face { font-family: "LocalProbe"; src: local("Arial"); }
    body { margin: 0; padding: 24px; background: #fff; color: #111; font-family: system-ui, sans-serif; }
    img { display: block; max-width: 100%; }
  </style>
</head>
<body>
  <h1>First heading</h1>
  <h1>Second heading</h1>
  <img src="noise.png" />
</body>
</html>
"""
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            (tmp_path / "noise.png").write_bytes(make_noise_png(420, 420))
            target = tmp_path / "heavy.html"
            target.write_text(page, encoding="utf-8")
            out_dir = tmp_path / "out"
            proc = self._inspect(target, out_dir)
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            ship = report["results"][0]["ship"]
            for expected in (
                "title-length",
                "missing-description",
                "missing-lang",
                "h1-count",
                "img-missing-alt",
                "img-missing-dimensions",
                "heavy-image",
                "legacy-image-format",
                "font-display",
            ):
                self.assertIn(expected, ship["findings"], ship["findings"])
            self.assertNotIn("missing-title", ship["findings"])
            self.assertEqual(ship["checks"]["h1-count"]["count"], 2)
            self.assertIn("LocalProbe", ship["checks"]["font-display"]["missing"])
            heavy = ship["checks"]["heavy-image"]["images"][0]
            self.assertGreater(heavy["kb"], 400)
            self.assertEqual(heavy["format"], "png")


class TestInitEditorialStackCLI(unittest.TestCase):
    def test_help_dry_run_and_both_scaffolds(self) -> None:
        self.assertTrue(INIT_EDITORIAL_STACK.is_file(), f"Missing {INIT_EDITORIAL_STACK}")
        proc_h = run_cmd(["node", str(INIT_EDITORIAL_STACK), "--help"])
        self.assertEqual(proc_h.returncode, 0, proc_h.stderr)
        self.assertIn("standalone-editorial", proc_h.stdout)
        self.assertIn("vite-react-tailwind", proc_h.stdout)

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)

            # 1. Dry-run creates zero files
            dry_dir = tmp_path / "dry-target"
            proc_dry = run_cmd([
                "node",
                str(INIT_EDITORIAL_STACK),
                str(dry_dir),
                "--stack",
                "standalone-editorial",
                "--name",
                "dry-atelier",
                "--dry-run",
            ])
            self.assertEqual(proc_dry.returncode, 0, proc_dry.stdout + "\n" + proc_dry.stderr)
            dry_json = json.loads(proc_dry.stdout)
            self.assertTrue(dry_json.get("dryRun"))
            self.assertEqual(dry_json.get("bundledFontsFound"), 6)
            self.assertFalse(dry_dir.exists())

            # 2. Real standalone-editorial scaffold
            sa_dir = tmp_path / "studio-standalone"
            proc_sa = run_cmd([
                "node",
                str(INIT_EDITORIAL_STACK),
                str(sa_dir),
                "--stack",
                "standalone-editorial",
                "--name",
                "studio-lens",
            ])
            self.assertEqual(proc_sa.returncode, 0, proc_sa.stdout + "\n" + proc_sa.stderr)
            for rel in (
                "index.html",
                "tokens.css",
                "styles.css",
                "motion.js",
                "shader.js",
                "app.js",
                "DESIGN.md",
                "fonts/InstrumentSerif-Regular.ttf",
                "fonts/InstrumentSerif-Italic.ttf",
                "fonts/Inter-Regular.woff2",
                "fonts/JetBrainsMono-Regular.woff2",
                "fonts/OFL-InstrumentSerif.txt",
            ):
                self.assertTrue((sa_dir / rel).is_file(), f"Missing standalone scaffold file: {rel}")

            for js_rel in ("motion.js", "shader.js", "app.js"):
                chk = run_cmd(["node", "--check", str(sa_dir / js_rel)])
                self.assertEqual(chk.returncode, 0, f"Syntax error in scaffolded {js_rel}: {chk.stderr}")

            # 3. Real vite-react-tailwind scaffold
            vt_dir = tmp_path / "studio-vite"
            proc_vt = run_cmd([
                "node",
                str(INIT_EDITORIAL_STACK),
                str(vt_dir),
                "--stack",
                "vite-react-tailwind",
                "--name",
                "studio-optics",
            ])
            self.assertEqual(proc_vt.returncode, 0, proc_vt.stdout + "\n" + proc_vt.stderr)
            for rel in (
                "package.json",
                "vite.config.js",
                "index.html",
                "src/main.jsx",
                "src/App.jsx",
                "src/styles/tokens.css",
                "src/lib/motion.js",
                "src/lib/shader.js",
                "DESIGN.md",
                "public/fonts/InstrumentSerif-Regular.ttf",
                "public/fonts/Inter-Regular.woff2",
                "public/fonts/JetBrainsMono-Regular.woff2",
            ):
                self.assertTrue((vt_dir / rel).is_file(), f"Missing vite scaffold file: {rel}")

            pkg = json.loads((vt_dir / "package.json").read_text(encoding="utf-8"))
            self.assertEqual(pkg.get("name"), "studio-optics")
            deps = {**(pkg.get("dependencies") or {}), **(pkg.get("devDependencies") or {})}
            for dep in ("react", "gsap", "lenis", "tailwindcss"):
                self.assertIn(dep, deps, f"Expected '{dep}' in vite scaffold package.json")


class TestBuildCompareCLI(unittest.TestCase):
    def test_build_compare_and_verify_in_chrome(self) -> None:
        proc_help = run_cmd(["python3", str(BUILD_COMPARE), "--help"])
        self.assertEqual(proc_help.returncode, 0, proc_help.stderr)

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            compare_html = tmp_path / "compare.html"

            # Dry run
            proc_dry = run_cmd([
                "python3",
                str(BUILD_COMPARE),
                "--dir",
                str(FIXTURES_DIR / "compare-dir"),
                "--baseline",
                str(FIXTURES_DIR / "clean-page.html"),
                "--out",
                str(compare_html),
                "--dry-run",
            ])
            self.assertEqual(proc_dry.returncode, 0, proc_dry.stderr)
            dry_json = json.loads(proc_dry.stdout)
            self.assertTrue(dry_json.get("dryRun"))
            self.assertFalse(compare_html.exists())

            # Real build with --dir + --baseline
            proc_build = run_cmd([
                "python3",
                str(BUILD_COMPARE),
                "--dir",
                str(FIXTURES_DIR / "compare-dir"),
                "--baseline",
                str(FIXTURES_DIR / "clean-page.html"),
                "--out",
                str(compare_html),
            ])
            self.assertEqual(proc_build.returncode, 0, proc_build.stdout + "\n" + proc_build.stderr)
            self.assertTrue(compare_html.is_file())
            html_text = compare_html.read_text(encoding="utf-8")
            self.assertIn("Current Baseline", html_text)
            self.assertIn("Editorial Ledger", html_text)
            self.assertIn("Nocturne Instrument", html_text)

            # Verify generated compare.html in real headless Chrome (desktop + mobile)
            insp_out = tmp_path / "insp-compare"
            proc_insp = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(compare_html),
                "--size",
                "desktop,mobile",
                "--out",
                str(insp_out),
            ])
            self.assertEqual(proc_insp.returncode, 0, proc_insp.stdout + "\n" + proc_insp.stderr)
            report = json.loads((insp_out / "report.json").read_text(encoding="utf-8"))
            self.assertTrue(report["totals"]["passed"], f"compare.html failed Chrome audit: {report['totals']}")
            for r in report["results"]:
                self.assertEqual(r["issues"]["consoleErrors"], [])
                self.assertEqual(r["issues"]["pageErrors"], [])
                self.assertFalse(r["geometry"]["horizontalOverflow"]["hasOverflow"])

    def test_candidate_mode_detects_4_axis_overlap(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_html = Path(tmp) / "overlap.html"
            c1 = json.dumps({
                "id": "a",
                "name": "Clone A",
                "src": str(FIXTURES_DIR / "compare-dir" / "dir-a.html"),
                "axes": {"layout": "Split", "typography": "Serif", "palette": "Light", "anchor": "Paper"},
            })
            c2 = json.dumps({
                "id": "b",
                "name": "Clone B",
                "src": str(FIXTURES_DIR / "compare-dir" / "dir-b.html"),
                "axes": {"layout": "Split", "typography": "Serif", "palette": "Dark", "anchor": "Glass"},
            })
            proc = run_cmd([
                "python3",
                str(BUILD_COMPARE),
                "--candidate",
                c1,
                "--candidate",
                c2,
                "--out",
                str(out_html),
            ])
            self.assertEqual(proc.returncode, 0, proc.stderr)
            self.assertTrue(out_html.is_file())
            self.assertIn("WARN", proc.stdout.upper())
            self.assertIn("OVERLAP", proc.stdout.upper())


class TestScanTokensCLI(unittest.TestCase):
    def test_scan_tokens_on_mock_brownfield(self) -> None:
        proc_help = run_cmd(["python3", str(SCAN_TOKENS), "--help"])
        self.assertEqual(proc_help.returncode, 0, proc_help.stderr)

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            out_json = tmp_path / "tokens.json"
            out_md = tmp_path / "tokens.md"

            proc = run_cmd([
                "python3",
                str(SCAN_TOKENS),
                str(FIXTURES_DIR / "mock-brownfield"),
                "--out-json",
                str(out_json),
                "--out-md",
                str(out_md),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            self.assertTrue(out_json.is_file())
            self.assertTrue(out_md.is_file())

            data = json.loads(out_json.read_text(encoding="utf-8"))
            self.assertIn("React", data["stack"]["frameworks"])
            self.assertIn("Next.js", data["stack"]["frameworks"])
            self.assertIn("Tailwind CSS", data["stack"]["styling"])
            self.assertGreaterEqual(len(data["stack"]["competingUiLibraries"]), 2)

            conflict_tokens = {c["token"] for c in data["tokenConflicts"]}
            self.assertIn("--color-primary", conflict_tokens)
            self.assertIn("--radius-card", conflict_tokens)

            doc_conflict_axes = {c["axis"] for c in data["designDocs"]["conflicts"]}
            self.assertIn("polarity", doc_conflict_axes)
            self.assertIn("primary-color", doc_conflict_axes)
            self.assertIn("typography", doc_conflict_axes)

            self.assertGreater(data["drift"]["totalHardcodedColors"], 0)
            self.assertGreater(data["drift"]["totalInlineStyles"], 0)
            self.assertIn("brand", data["tailwind"]["theme"]["colors"])

            md = out_md.read_text(encoding="utf-8")
            for heading in (
                "Detected Stack",
                "Token Inventory",
                "Conflicting Definitions",
                "Hardcoded Drift Hotspots",
                "Recommended DESIGN.md Seed",
            ):
                self.assertIn(heading, md)


class TestCurateAssetsOffline(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.mod = load_python_module(CURATE_ASSETS, "curate_assets_under_test")

    def test_cli_help_and_dry_run(self) -> None:
        self.assertEqual(run_cmd(["python3", str(CURATE_ASSETS), "--help"]).returncode, 0)
        proc_s = run_cmd(["python3", str(CURATE_ASSETS), "search", "travertine", "--kind", "photo", "--dry-run"])
        self.assertEqual(proc_s.returncode, 0, proc_s.stderr)
        self.assertTrue(json.loads(proc_s.stdout)["dryRun"])

        proc_f = run_cmd(["python3", str(CURATE_ASSETS), "fetch", "W1,A1", "--dry-run"])
        self.assertEqual(proc_f.returncode, 0, proc_f.stderr)
        self.assertTrue(json.loads(proc_f.stdout)["dryRun"])

    def test_license_classifier(self) -> None:
        classify = self.mod.classify_license
        self.assertEqual(classify("CC0 1.0 Universal"), "page")
        self.assertEqual(classify("Public Domain"), "page")
        self.assertEqual(classify("CC-BY 4.0"), "page")
        self.assertEqual(classify("CC-BY-SA 3.0"), "page")
        self.assertEqual(classify("Anything", is_public_domain=True), "page")
        self.assertEqual(classify("CC-BY-NC 4.0"), "reference")
        self.assertEqual(classify("All Rights Reserved"), "reference")
        self.assertEqual(classify("Editorial only"), "reference")
        self.assertEqual(classify(""), "check")
        self.assertEqual(classify("Custom Studio License"), "check")

    def test_magic_bytes_and_dimensions(self) -> None:
        png = make_minimal_png(16, 12)
        self.assertEqual(self.mod.detect_image_format(png), ("png", ".png"))
        self.assertEqual(self.mod.detect_image_dimensions(png), (16, 12))

        svg = b'<svg xmlns="http://www.w3.org/2000/svg" width="64" height="32"></svg>'
        self.assertEqual(self.mod.detect_image_format(svg), ("svg", ".svg"))
        self.assertEqual(self.mod.detect_image_dimensions(svg), (64, 32))

        self.assertIsNone(self.mod.detect_image_format(b"<html>not an image</html>"))

    def test_cache_contact_sheet_fetch_and_sources_md(self) -> None:
        items: List[Dict[str, Any]] = [
            {
                "id": "W1",
                "source": "Wikimedia Commons",
                "title": "Architectural Fluted Glass Study",
                "author": "Studio Archive",
                "license": "CC-BY 4.0",
                "use": "page",
                "url": "https://example.invalid/fluted.png",
                "thumbUrl": "https://example.invalid/fluted-thumb.png",
                "pageUrl": "https://commons.wikimedia.org/wiki/File:Fluted.png",
                "width": 1600,
                "height": 1200,
            },
            {
                "id": "A1",
                "source": "Art Institute of Chicago",
                "title": "Monochrome Paper Study",
                "author": "Public Domain Archive",
                "license": "CC0",
                "use": "page",
                "url": "https://example.invalid/paper.png",
                "thumbUrl": "https://example.invalid/paper-thumb.png",
                "pageUrl": "https://www.artic.edu/artworks/1",
                "width": 1200,
                "height": 900,
            },
        ]

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp)
            cache_path = self.mod.save_cache(out_dir, items, query="fluted glass", kind="all")
            self.assertTrue(cache_path.is_file())
            loaded = self.mod.load_cache(out_dir)
            self.assertIn("W1", loaded["items"])
            self.assertIn("A1", loaded["items"])

            sheet_path = self.mod.generate_contact_sheet(items, "fluted glass", out_dir / "contact-sheet.html")
            self.assertTrue(sheet_path.is_file())
            sheet_html = sheet_path.read_text(encoding="utf-8")
            self.assertIn("W1", sheet_html)
            self.assertIn("A1", sheet_html)
            self.assertIn("use: page", sheet_html)

            png_bytes = make_minimal_png(24, 18)
            with mock.patch.object(self.mod, "http_get_bytes", return_value=png_bytes):
                rec = self.mod.fetch_single_asset("W1", loaded["items"], out_dir, note="Hero texture")
            self.assertEqual(rec["format"], "png")
            self.assertEqual((rec["width"], rec["height"]), (24, 18))
            self.assertTrue(Path(rec["path"]).is_file())

            sources_md = (out_dir / "SOURCES.md").read_text(encoding="utf-8")
            self.assertIn("Architectural Fluted Glass Study", sources_md)
            self.assertIn(rec["sha256"], sources_md)
            self.assertIn("Hero texture", sources_md)

            # Reject non-image HTML payload
            with mock.patch.object(self.mod, "http_get_bytes", return_value=b"<html>403 Forbidden</html>"):
                with self.assertRaises(ValueError):
                    self.mod.fetch_single_asset("A1", loaded["items"], out_dir)


if __name__ == "__main__":
    unittest.main(verbosity=2)
