from __future__ import annotations

import json
import re
import struct
import subprocess
import tempfile
import unittest
import zlib
from pathlib import Path
from typing import List


REPO_ROOT = Path(__file__).resolve().parent.parent
FIXTURES_DIR = REPO_ROOT / "tests" / "fixtures"
INSPECT_PAGE = REPO_ROOT / "skills" / "forma-ui" / "scripts" / "inspect_page.mjs"
MOTION_CHECK = REPO_ROOT / "skills" / "forma-motion" / "scripts" / "motion_check.mjs"
FORMA_SPRING = REPO_ROOT / "skills" / "forma-motion" / "assets" / "forma-spring.js"
PREP_OCCLUSION = REPO_ROOT / "skills" / "forma-art-landing" / "scripts" / "prep_occlusion.mjs"
TEMPLATES_DIR = REPO_ROOT / "skills" / "forma-art-landing" / "templates"


def make_white_key_test_png(width: int = 64, height: int = 48) -> bytes:
    """Create a pure #FFFFFF backdrop PNG with a dark green foreground block in the bottom center."""
    def chunk(ctype: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(ctype + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + ctype + data + struct.pack(">I", crc)

    rows: List[bytes] = []
    for y in range(height):
        row = bytearray(b"\x00")
        for x in range(width):
            if 18 <= x < 46 and 24 <= y < 44:
                row.extend(b"\x14\x42\x1a")  # opaque dark botanical green foreground
            else:
                row.extend(b"\xff\xff\xff")  # pure white studio backdrop
        rows.append(bytes(row))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(b"".join(rows)))
        + chunk(b"IEND", b"")
    )

ART_TEMPLATES = [
    "card-gallery.html",
    "spatial-containers.html",
    "material-shaders.html",
    "occlusion-stage.html",
]


def run_cmd(cmd: List[str], timeout: int = 120) -> subprocess.CompletedProcess:
    return subprocess.run(
        cmd,
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )


class TestFormaSpringModule(unittest.TestCase):
    def test_forma_spring_exports_and_physics(self) -> None:
        script = f"""
import assert from 'node:assert/strict';
import {{
  PRESETS,
  solveSpringStep,
  animateSpring,
  flipAnimate,
  observeScrollProgress,
}} from {json.dumps(FORMA_SPRING.as_uri())};

for (const name of ['crisp', 'snappy', 'spatial', 'gentle', 'detent', 'tactile-detent']) {{
  assert.ok(PRESETS[name], `Missing preset: ${{name}}`);
  let st = {{ value: 0, velocity: 0 }};
  let settled = false;
  for (let i = 0; i < 300; i++) {{
    st = solveSpringStep(st, 100, name, 1 / 60);
    if (st.settled) {{
      settled = true;
      break;
    }}
  }}
  assert.equal(settled, true, `Preset ${{name}} failed to settle`);
  assert.equal(st.value, 100);
  assert.equal(st.velocity, 0);
}}

// Overdamped & critically damped custom configs
for (const cfg of [{{ stiffness: 200, damping: 40, mass: 1 }}, {{ stiffness: 200, damping: 28.2842712, mass: 1 }}]) {{
  let st = {{ value: 0, velocity: 0 }};
  for (let i = 0; i < 400 && !st.settled; i++) {{
    st = solveSpringStep(st, 1, cfg, 1 / 60);
  }}
  assert.equal(st.settled, true);
  assert.equal(st.value, 1);
}}

// Interruptible controller test
const updates = [];
const ctrl = animateSpring({{
  from: 0,
  to: 50,
  preset: 'detent',
  onUpdate: (v) => updates.push(v),
}});
ctrl.setTarget(100);
await ctrl.finished;
assert.ok(updates.length >= 1);
assert.equal(ctrl.getState().value, 100);

// SSR-safe helpers
assert.equal(typeof flipAnimate, 'function');
assert.equal(typeof observeScrollProgress, 'function');
const stopScroll = observeScrollProgress(null, () => {{}});
assert.equal(typeof stopScroll, 'function');
stopScroll();
console.log('SPRING_OK');
"""
        proc = run_cmd(["node", "--input-type=module", "-e", script], timeout=30)
        self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
        self.assertIn("SPRING_OK", proc.stdout)


class TestMotionCheckCLI(unittest.TestCase):
    def test_help_and_dry_run(self) -> None:
        proc_h = run_cmd(["node", str(MOTION_CHECK), "--help"])
        self.assertEqual(proc_h.returncode, 0, proc_h.stderr)
        self.assertIn("--static-only", proc_h.stdout)

        proc_d = run_cmd([
            "node",
            str(MOTION_CHECK),
            str(FIXTURES_DIR / "motion-fixture.html"),
            "--dry-run",
        ])
        self.assertEqual(proc_d.returncode, 0, proc_d.stderr)
        plan = json.loads(proc_d.stdout)
        self.assertTrue(plan.get("dryRun"))

    def test_motion_fixture_static_and_runtime_contact_sheet(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "motion-bad"
            proc = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(FIXTURES_DIR / "motion-fixture.html"),
                "--steps",
                "click #trigger-spring",
                "--frames",
                "6",
                "--interval",
                "50",
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)

            report_path = out_dir / "motion-report.json"
            sheet_path = out_dir / "contact-sheet.png"
            self.assertTrue(report_path.is_file(), "motion-report.json missing")
            self.assertTrue(sheet_path.is_file(), "contact-sheet.png missing")
            self.assertEqual(sheet_path.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")

            report = json.loads(report_path.read_text(encoding="utf-8"))
            summary = report["summary"]
            self.assertFalse(summary["reducedMotionPresent"])
            self.assertEqual(summary["framesCaptured"], 6)
            self.assertTrue(summary["motionDetected"])
            self.assertGreaterEqual(summary["activeTransitions"], 1)

            rules_found = {f["rule"] for f in report["staticFindings"]}
            expected_rules = {
                "transition-all",
                "layout-thrashing-animation",
                "sluggish-duration",
                "linear-ui-easing",
                "missing-reduced-motion",
            }
            self.assertTrue(
                expected_rules.issubset(rules_found),
                f"Missing motion lint rules: {sorted(expected_rules - rules_found)} (got {sorted(rules_found)})",
            )

            runtime = report["runtime"]
            self.assertIsNotNone(runtime)
            self.assertEqual(len(runtime["frameDiffs"]), 5)
            self.assertTrue(any(d["changed"] for d in runtime["frameDiffs"]))

    def test_clean_motion_fixture_passes_static_lint(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "motion-clean"
            proc = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(FIXTURES_DIR / "motion-clean.html"),
                "--static-only",
                "--out",
                str(out_dir),
            ])
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "motion-report.json").read_text(encoding="utf-8"))
            self.assertTrue(report["summary"]["reducedMotionPresent"])
            self.assertEqual(report["summary"]["staticErrors"], 0)
            self.assertEqual(report["summary"]["staticWarnings"], 0)
            self.assertEqual(report["staticFindings"], [])

    def test_root_option_dry_run_and_non_ancestor_fallback(self) -> None:
        proc_ok = run_cmd([
            "node",
            str(MOTION_CHECK),
            str(FIXTURES_DIR / "motion-clean.html"),
            "--root",
            ".",
            "--dry-run",
        ])
        self.assertEqual(proc_ok.returncode, 0, proc_ok.stdout + "\n" + proc_ok.stderr)
        plan_ok = json.loads(proc_ok.stdout)
        self.assertTrue(plan_ok.get("dryRun"))
        self.assertEqual(Path(plan_ok["root"]).resolve(), REPO_ROOT.resolve())
        self.assertEqual(Path(plan_ok["serveRoot"]).resolve(), REPO_ROOT.resolve())

        with tempfile.TemporaryDirectory() as unrelated:
            proc_fb = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(FIXTURES_DIR / "motion-clean.html"),
                "--root",
                unrelated,
                "--dry-run",
            ])
            self.assertEqual(proc_fb.returncode, 0, proc_fb.stdout + "\n" + proc_fb.stderr)
            self.assertIn("not an ancestor", proc_fb.stderr.lower())
            plan_fb = json.loads(proc_fb.stdout)
            self.assertEqual(Path(plan_fb["serveRoot"]).resolve(), REPO_ROOT.resolve())


class TestArtLandingTemplatesInChrome(unittest.TestCase):
    def test_templates_have_zero_external_runtime_dependencies(self) -> None:
        ext_re = re.compile(r"""(?:src|href)\s*=\s*["']https?://""", re.IGNORECASE)
        for name in ART_TEMPLATES:
            path = TEMPLATES_DIR / name
            self.assertTrue(path.is_file(), f"Missing art-landing template: {path}")
            content = path.read_text(encoding="utf-8")
            self.assertIsNone(
                ext_re.search(content),
                f"Template {name} contains external http(s) src/href dependency",
            )

    def test_all_four_templates_pass_chrome_desktop_and_mobile_audit(self) -> None:
        template_paths = [str(TEMPLATES_DIR / name) for name in ART_TEMPLATES]
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "templates"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                *template_paths,
                "--size",
                "desktop,mobile",
                "--out",
                str(out_dir),
            ], timeout=180)
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)

            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertEqual(len(report["results"]), len(ART_TEMPLATES) * 2)
            self.assertTrue(
                report["totals"]["passed"],
                f"Art-landing templates failed audit:\n{proc.stdout}",
            )
            self.assertEqual(report["totals"]["criticalIssues"], 0, proc.stdout)

            for r in report["results"]:
                label = f"{r['target']} ({r['viewport']['name']})"
                self.assertEqual(r["issues"]["consoleErrors"], [], f"{label}: consoleErrors")
                self.assertEqual(r["issues"]["pageErrors"], [], f"{label}: pageErrors")
                self.assertEqual(r["issues"]["failedRequests"], [], f"{label}: failedRequests")
                self.assertEqual(r["issues"]["brokenImages"], [], f"{label}: brokenImages")
                self.assertEqual(r["issues"]["emptyCanvases"], [], f"{label}: emptyCanvases")
                self.assertFalse(
                    r["geometry"]["horizontalOverflow"]["hasOverflow"],
                    f"{label}: horizontal overflow {r['geometry']['horizontalOverflow']}",
                )
                self.assertEqual(r["geometry"]["overlappingPairs"], [], f"{label}: overlappingPairs")
                self.assertEqual(r["geometry"]["occludedTargets"], [], f"{label}: occludedTargets")
                self.assertEqual(r["geometry"]["smallTouchTargets"], [], f"{label}: smallTouchTargets")
                self.assertEqual(r["contrast"]["failures"], [], f"{label}: contrast failures")
                self.assertEqual(r["contrast"]["microFonts"], [], f"{label}: microFonts")
                self.assertTrue(Path(r["screenshot"]).is_file(), f"{label}: missing screenshot")


class TestDogfoodBenchmarksInChrome(unittest.TestCase):
    def test_benchmark_01_art_landing_and_compare_workbench(self) -> None:
        b1_dir = REPO_ROOT / "benchmarks" / "01-art-landing-compare"
        targets = [
            str(b1_dir / "01-fluted-glass.html"),
            str(b1_dir / "02-cotton-letterpress.html"),
            str(b1_dir / "03-lacquer-atelier.html"),
            str(b1_dir / "compare.html"),
        ]
        for t in targets:
            self.assertTrue(Path(t).is_file(), f"Missing benchmark 1 deliverable: {t}")

        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "b1"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                *targets,
                "--size",
                "desktop,mobile",
                "--out",
                str(out_dir),
            ], timeout=180)
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertTrue(report["totals"]["passed"], proc.stdout)
            self.assertEqual(report["totals"]["criticalIssues"], 0, proc.stdout)
            for r in report["results"]:
                # v1.0 offline system-font benchmarks may trigger v3.0's display-font-fallback advisory;
                # enforce zero anti-slop lint findings across every direction and compare.html.
                non_fallback_lint = [
                    f for f in r["lint"]["findings"]
                    if f.get("rule") != "display-font-fallback"
                ]
                self.assertEqual(non_fallback_lint, [], f"{r['target']} ({r['viewport']['name']}): {non_fallback_lint}")
                self.assertEqual(r["contrast"]["microFonts"], [])
                self.assertEqual(r["geometry"]["smallTouchTargets"], [])

    def test_benchmark_02_saas_workspace_stress_and_motion(self) -> None:
        b2_html = REPO_ROOT / "benchmarks" / "02-saas-workspace" / "index.html"
        self.assertTrue(b2_html.is_file(), f"Missing benchmark 2 deliverable: {b2_html}")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            insp_dir = tmp_path / "b2-insp"
            proc_i = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(b2_html),
                "--size",
                "desktop,mobile",
                "--stress-probe",
                "--out",
                str(insp_dir),
            ], timeout=120)
            self.assertEqual(proc_i.returncode, 0, proc_i.stdout + "\n" + proc_i.stderr)
            ireport = json.loads((insp_dir / "report.json").read_text(encoding="utf-8"))
            self.assertTrue(ireport["totals"]["passed"], proc_i.stdout)
            self.assertEqual(ireport["totals"]["criticalIssues"], 0, proc_i.stdout)
            self.assertEqual(ireport["totals"]["lintWarnings"], 0, proc_i.stdout)
            for r in ireport["results"]:
                self.assertEqual(r["geometry"]["smallTouchTargets"], [])
                self.assertFalse(r["stressFindings"]["horizontalOverflow"])
                self.assertEqual(r["stressFindings"]["clippedText"], [])
                self.assertEqual(r["stressFindings"]["overlaps"], [])

            mot_dir = tmp_path / "b2-mot"
            proc_m = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(b2_html),
                "--steps",
                "click #open-create-drawer",
                "--frames",
                "6",
                "--interval",
                "40",
                "--out",
                str(mot_dir),
            ], timeout=120)
            self.assertEqual(proc_m.returncode, 0, proc_m.stdout + "\n" + proc_m.stderr)
            mreport = json.loads((mot_dir / "motion-report.json").read_text(encoding="utf-8"))
            self.assertEqual(mreport["summary"]["staticErrors"], 0)
            self.assertEqual(mreport["summary"]["staticWarnings"], 0)
            self.assertTrue(mreport["summary"]["reducedMotionPresent"])
            self.assertTrue(mreport["summary"]["motionDetected"])
            self.assertGreaterEqual(mreport["summary"]["activeTransitions"], 1)
            self.assertTrue((mot_dir / "contact-sheet.png").is_file())


class TestPrepOcclusionCLI(unittest.TestCase):
    def test_prep_occlusion_help_dry_run_and_white_key_alpha(self) -> None:
        self.assertTrue(PREP_OCCLUSION.is_file(), f"Missing {PREP_OCCLUSION}")
        proc_h = run_cmd(["node", str(PREP_OCCLUSION), "--help"], timeout=30)
        self.assertEqual(proc_h.returncode, 0, proc_h.stderr)
        self.assertIn("--edge-decontaminate", proc_h.stdout)
        self.assertIn("--analyze-only", proc_h.stdout)

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            src_png = tmp_path / "raw-white.png"
            out_png = tmp_path / "matted-alpha.png"
            rep_json = tmp_path / "occlusion-report.json"
            src_png.write_bytes(make_white_key_test_png(64, 48))

            proc_dry = run_cmd([
                "node",
                str(PREP_OCCLUSION),
                str(src_png),
                "--out",
                str(out_png),
                "--mode",
                "white-key",
                "--dry-run",
            ], timeout=30)
            self.assertEqual(proc_dry.returncode, 0, proc_dry.stdout + "\n" + proc_dry.stderr)
            dry_data = json.loads(proc_dry.stdout)
            self.assertTrue(dry_data.get("dryRun"))
            self.assertFalse(out_png.exists())

            proc_run = run_cmd([
                "node",
                str(PREP_OCCLUSION),
                str(src_png),
                "--out",
                str(out_png),
                "--mode",
                "white-key",
                "--threshold",
                "242",
                "--feather",
                "20",
                "--edge-decontaminate",
                "--report",
                str(rep_json),
            ], timeout=90)
            self.assertEqual(proc_run.returncode, 0, proc_run.stdout + "\n" + proc_run.stderr)
            self.assertTrue(out_png.is_file(), "Matted RGBA PNG was not written")
            out_bytes = out_png.read_bytes()
            self.assertEqual(out_bytes[:8], b"\x89PNG\r\n\x1a\n")
            # PNG IHDR color type byte is at offset 25; 6 = RGBA
            self.assertEqual(out_bytes[25], 6, "Expected RGBA (color type 6) output PNG")

            self.assertTrue(rep_json.is_file(), "Report JSON was not written")
            rep = json.loads(rep_json.read_text(encoding="utf-8"))
            self.assertEqual(rep["mode"]["resolved"], "white-key")
            self.assertGreater(rep["coverage"]["transparentRatio"], 0.5)
            self.assertGreater(rep["coverage"]["opaqueRatio"], 0.1)
            self.assertIn("largestClearRect", rep["airZones"])

    def test_prep_occlusion_analyze_only_pixel_sampled_palette(self) -> None:
        plate = REPO_ROOT / "benchmarks" / "04-art-landing-flagship" / "assets" / "solstice-bg.jpg"
        self.assertTrue(plate.is_file(), f"Missing backplate: {plate}")

        proc = run_cmd([
            "node",
            str(PREP_OCCLUSION),
            str(plate),
            "--analyze-only",
        ], timeout=60)
        self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
        rep = json.loads(proc.stdout)
        self.assertTrue(rep["analyzeOnly"])
        palette = rep.get("palette")
        self.assertIsInstance(palette, dict, "Missing pixel-sampled palette in --analyze-only output")
        assert palette is not None
        for key in ("ground", "surface", "ink", "mutedInk", "accent", "hairline", "shadowTint", "recommendedTokensCss"):
            self.assertTrue(palette.get(key), f"palette missing '{key}'")
        self.assertGreaterEqual(palette["contrast"]["inkOnGround"], 10.0)
        self.assertIn("--plate-ground:", palette["recommendedTokensCss"])
        self.assertIn("--plate-accent:", palette["recommendedTokensCss"])
        self.assertIn("--plate-shadow-tint:", palette["recommendedTokensCss"])


class TestMotionV2AuditAndFlagshipBenchmarks(unittest.TestCase):
    def test_motion_v2_audit_and_scroll_film_reversibility(self) -> None:
        ctrl_html = REPO_ROOT / "benchmarks" / "05-motion-ablation" / "raw" / "control-motion.html"
        forma_html = REPO_ROOT / "benchmarks" / "05-motion-ablation" / "raw" / "forma-motion.html"
        self.assertTrue(ctrl_html.is_file(), f"Missing {ctrl_html}")
        self.assertTrue(forma_html.is_file(), f"Missing {forma_html}")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            # 1. Control candidate must surface live runtime accidents
            ctrl_out = tmp_path / "ctrl"
            proc_c = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(ctrl_html),
                "--audit",
                "--scroll-film",
                "#one-take-stage",
                "--out",
                str(ctrl_out),
            ], timeout=120)
            self.assertEqual(proc_c.returncode, 0, proc_c.stdout + "\n" + proc_c.stderr)
            crep = json.loads((ctrl_out / "motion-report.json").read_text(encoding="utf-8"))
            self.assertFalse(crep["summary"]["auditPassed"])
            self.assertGreaterEqual(crep["summary"]["runtimeErrors"], 1)
            self.assertEqual(crep["runtime"]["scrollFilm"]["framesCaptured"], 13)
            self.assertTrue((ctrl_out / "scroll-film.png").is_file())

            # 2. Forma v2.0 candidate must pass all 12 runtime checks + reversible 13-frame scroll film
            forma_out = tmp_path / "forma"
            proc_f = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(forma_html),
                "--audit",
                "--scroll-film",
                "#one-take-stage",
                "--out",
                str(forma_out),
            ], timeout=120)
            self.assertEqual(proc_f.returncode, 0, proc_f.stdout + "\n" + proc_f.stderr)
            frep = json.loads((forma_out / "motion-report.json").read_text(encoding="utf-8"))
            self.assertEqual(frep["summary"]["staticErrors"], 0)
            self.assertEqual(frep["summary"]["staticWarnings"], 0)
            self.assertTrue(frep["summary"]["reducedMotionPresent"])
            self.assertTrue(frep["summary"]["auditPassed"])
            self.assertEqual(frep["summary"]["runtimeErrors"], 0)
            self.assertEqual(frep["summary"]["runtimeWarnings"], 0)
            self.assertEqual(frep["runtime"]["scrollFilm"]["framesCaptured"], 13)
            self.assertTrue(frep["summary"]["scrollReversible"])
            self.assertGreaterEqual(frep["runtime"]["scrollFilm"]["activeTransitions"], 10)
            self.assertTrue((forma_out / "scroll-film.png").is_file())

    def test_flagship_dual_plane_benchmarks_assets_and_chrome_render(self) -> None:
        flagship_dir = REPO_ROOT / "benchmarks" / "04-art-landing-flagship"
        reports_path = flagship_dir / "assets" / "occlusion-reports.json"
        self.assertTrue(reports_path.is_file(), f"Missing {reports_path}")
        reports = json.loads(reports_path.read_text(encoding="utf-8"))

        for key in ("solstice-grid", "vespera-bio", "aurelia"):
            self.assertIn(key, reports, f"Missing {key} in occlusion-reports.json")
            entry = reports[key]
            self.assertGreater(entry["coverage"]["transparentRatio"], 0.5)
            self.assertIn("largestClearRect", entry["airZones"])
            alpha_path = flagship_dir / entry["out"]
            self.assertTrue(alpha_path.is_file(), f"Missing matted plate: {alpha_path}")

        pages = [
            flagship_dir / "solstice-grid.html",
            flagship_dir / "vespera-bio.html",
            flagship_dir / "aurelia.html",
        ]
        self.assertTrue((flagship_dir / "showcase-compare.html").is_file())

        # Check all local src/href attributes in flagship HTMLs resolve on disk
        local_ref_re = re.compile(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", re.IGNORECASE)
        for html_file in pages:
            self.assertTrue(html_file.is_file(), f"Missing {html_file}")
            txt = html_file.read_text(encoding="utf-8")
            for m in local_ref_re.finditer(txt):
                ref = m.group(1).strip()
                if not ref or ref.startswith(("#", "http://", "https://", "data:", "mailto:", "javascript:")):
                    continue
                clean = ref.split("#", 1)[0].split("?", 1)[0]
                if clean:
                    self.assertTrue(
                        (html_file.parent / clean).resolve().exists(),
                        f"Broken local asset ref '{ref}' in {html_file.name}",
                    )

        # Render all 3 flagship pages in real Chrome and confirm 0 broken images / console errors
        with tempfile.TemporaryDirectory() as tmp:
            out_dir = Path(tmp) / "flagship"
            proc = run_cmd([
                "node",
                str(INSPECT_PAGE),
                *[str(p) for p in pages],
                "--size",
                "desktop",
                "--thumb",
                "--out",
                str(out_dir),
            ], timeout=120)
            self.assertEqual(proc.returncode, 0, proc.stdout + "\n" + proc.stderr)
            report = json.loads((out_dir / "report.json").read_text(encoding="utf-8"))
            self.assertEqual(len(report["results"]), 3)
            for r in report["results"]:
                self.assertEqual(r["issues"]["consoleErrors"], [], f"{r['target']}: consoleErrors")
                self.assertEqual(r["issues"]["pageErrors"], [], f"{r['target']}: pageErrors")
                self.assertEqual(r["issues"]["failedRequests"], [], f"{r['target']}: failedRequests")
                self.assertEqual(r["issues"]["brokenImages"], [], f"{r['target']}: brokenImages")


class TestVerreV3FlagshipInChrome(unittest.TestCase):
    def test_verre_v3_flagship_visual_webgl_fonts_and_motion_audit(self) -> None:
        verre_html = REPO_ROOT / "benchmarks" / "06-verre-flagship" / "index.html"
        self.assertTrue(verre_html.is_file(), f"Missing v3 flagship: {verre_html}")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)

            # 1. Real Chrome visual + typography + WebGL2 + stress audit
            vis_dir = tmp_path / "verre-vis"
            proc_v = run_cmd([
                "node",
                str(INSPECT_PAGE),
                str(verre_html),
                "--size",
                "desktop,mobile",
                "--stress-probe",
                "--out",
                str(vis_dir),
            ], timeout=120)
            self.assertEqual(proc_v.returncode, 0, proc_v.stdout + "\n" + proc_v.stderr)
            vrep = json.loads((vis_dir / "report.json").read_text(encoding="utf-8"))
            self.assertTrue(vrep["totals"]["passed"], proc_v.stdout)
            self.assertEqual(vrep["totals"]["criticalIssues"], 0, proc_v.stdout)
            self.assertEqual(vrep["totals"]["lintWarnings"], 0, proc_v.stdout)

            for r in vrep["results"]:
                vp = r["viewport"]["name"]
                loaded_fonts = r["typography"]["loadedFonts"]
                self.assertIn("Instrument Serif", loaded_fonts, f"{vp}: Instrument Serif not loaded ({loaded_fonts})")
                self.assertIn("Inter", loaded_fonts, f"{vp}: Inter not loaded ({loaded_fonts})")
                self.assertIn("JetBrains Mono", loaded_fonts, f"{vp}: JetBrains Mono not loaded ({loaded_fonts})")
                self.assertFalse(r["typography"]["fallbackDetected"], f"{vp}: unexpected display-font-fallback")
                self.assertGreaterEqual(r["webgl"]["canvasCount"], 1, f"{vp}: expected live WebGL2 canvas")
                self.assertEqual(r["webgl"]["errorCount"], 0, f"{vp}: WebGL error")
                self.assertEqual(r["webgl"]["blankCount"], 0, f"{vp}: WebGL blank canvas")
                self.assertEqual(r["lint"]["findings"], [], f"{vp}: unexpected lint findings")
                self.assertEqual(r["geometry"]["smallTouchTargets"], [], f"{vp}: smallTouchTargets")
                self.assertFalse(r["stressFindings"]["horizontalOverflow"], f"{vp}: stress overflow")
                self.assertEqual(r["stressFindings"]["clippedText"], [], f"{vp}: stress clippedText")
                self.assertEqual(r["stressFindings"]["overlaps"], [], f"{vp}: stress overlaps")

            # 2. Real Chrome runtime motion --audit + 13-frame reversible --scroll-film
            mot_dir = tmp_path / "verre-motion"
            proc_m = run_cmd([
                "node",
                str(MOTION_CHECK),
                str(verre_html),
                "--audit",
                "--scroll-film",
                "#one-take-stage",
                "--out",
                str(mot_dir),
            ], timeout=120)
            self.assertEqual(proc_m.returncode, 0, proc_m.stdout + "\n" + proc_m.stderr)
            mrep = json.loads((mot_dir / "motion-report.json").read_text(encoding="utf-8"))
            self.assertEqual(mrep["summary"]["staticErrors"], 0)
            self.assertEqual(mrep["summary"]["staticWarnings"], 0)
            self.assertTrue(mrep["summary"]["reducedMotionPresent"])
            self.assertTrue(mrep["summary"]["auditPassed"], proc_m.stdout)
            self.assertEqual(mrep["summary"]["runtimeErrors"], 0, proc_m.stdout)
            self.assertEqual(mrep["summary"]["runtimeWarnings"], 0, proc_m.stdout)
            self.assertEqual(mrep["runtime"]["scrollFilm"]["framesCaptured"], 13)
            self.assertTrue(mrep["summary"]["scrollReversible"], proc_m.stdout)
            self.assertGreaterEqual(mrep["runtime"]["scrollFilm"]["activeTransitions"], 10)
            self.assertTrue((mot_dir / "scroll-film.png").is_file())


if __name__ == "__main__":
    unittest.main(verbosity=2)
