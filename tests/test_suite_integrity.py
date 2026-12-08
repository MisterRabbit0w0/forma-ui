from __future__ import annotations

import ast
import json
import os
import py_compile
import re
import subprocess
import unittest
from pathlib import Path
from typing import Dict, List, Optional, Tuple


REPO_ROOT = Path(__file__).resolve().parent.parent
ALLOWED_PLUGIN_KEYS = {
    "name",
    "displayName",
    "version",
    "description",
    "logo",
    "suggestedPrompts",
    "author",
    "homepage",
    "repository",
    "disabled",
}
IGNORED_DIR_NAMES = {
    ".git",
    "node_modules",
    "__pycache__",
    ".forma-ui",
    ".venv",
    ".tmp",
    "dist",
    "build",
}


def iter_repo_files(suffixes: Tuple[str, ...], exclude_fixtures: bool = True) -> List[Path]:
    matched: List[Path] = []
    for root, dirs, files in os.walk(REPO_ROOT):
        dirs[:] = sorted(
            d for d in dirs
            if d not in IGNORED_DIR_NAMES
            and not (exclude_fixtures and Path(root, d).relative_to(REPO_ROOT).parts[:2] == ("tests", "fixtures"))
        )
        for fname in sorted(files):
            if fname.endswith(suffixes):
                matched.append(Path(root) / fname)
    return matched


def strip_code_from_markdown(text: str) -> str:
    # Remove fenced code blocks (``` or ~~~) preserving line count roughly
    lines = text.splitlines()
    out: List[str] = []
    in_fence = False
    fence_char = ""
    fence_len = 0
    for line in lines:
        stripped = line.lstrip()
        m = re.match(r"^(`{3,}|~{3,})", stripped)
        if m:
            marker = m.group(1)
            if not in_fence:
                in_fence = True
                fence_char = marker[0]
                fence_len = len(marker)
                out.append("")
                continue
            if marker[0] == fence_char and len(marker) >= fence_len and stripped[len(marker):].strip() == "":
                in_fence = False
                out.append("")
                continue
        if in_fence:
            out.append("")
        else:
            # Remove inline code spans `...`
            cleaned = re.sub(r"`[^`]*`", "", line)
            out.append(cleaned)
    return "\n".join(out)


def extract_markdown_links(md_text: str) -> List[Tuple[int, str, str]]:
    cleaned = strip_code_from_markdown(md_text)
    links: List[Tuple[int, str, str]] = []
    # Match [text](target) and ![alt](target)
    pattern = re.compile(r"!?\[([^\]]*)\]\(([^)\s]+)(?:\s+[\"'][^\"']*[\"'])?\)")
    for lineno, line in enumerate(cleaned.splitlines(), start=1):
        for match in pattern.finditer(line):
            label = match.group(1)
            target = match.group(2).strip().strip("<>")
            links.append((lineno, label, target))
    return links


def parse_simple_yaml_frontmatter(text: str) -> Optional[Dict[str, object]]:
    lines = text.splitlines()
    if not lines or lines[0].strip() != "---":
        return None
    end_idx: Optional[int] = None
    for i in range(1, len(lines)):
        if lines[i].strip() == "---":
            end_idx = i
            break
    if end_idx is None:
        return None
    fm_lines = lines[1:end_idx]
    data: Dict[str, object] = {}
    i = 0
    while i < len(fm_lines):
        raw = fm_lines[i]
        if not raw.strip() or raw.lstrip().startswith("#"):
            i += 1
            continue
        m = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", raw)
        if not m:
            i += 1
            continue
        key = m.group(1)
        val = m.group(2).strip()
        if val in ("|", ">", "|-", ">-"):
            block: List[str] = []
            i += 1
            while i < len(fm_lines) and (fm_lines[i].startswith(" ") or fm_lines[i].startswith("\t") or fm_lines[i].strip() == ""):
                block.append(fm_lines[i].strip())
                i += 1
            data[key] = "\n".join(block).strip()
            continue
        if val == "":
            nested: List[str] = []
            i += 1
            while i < len(fm_lines) and (fm_lines[i].startswith(" ") or fm_lines[i].startswith("\t")):
                nested.append(fm_lines[i].strip())
                i += 1
            data[key] = "\n".join(nested)
            continue
        if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
            val = val[1:-1]
        data[key] = val
        i += 1
    return data


class TestSuiteIntegrity(unittest.TestCase):
    def test_plugin_json_schema_and_assets(self) -> None:
        plugin_path = REPO_ROOT / "plugin.json"
        self.assertTrue(plugin_path.is_file(), f"Missing {plugin_path}")
        with plugin_path.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        self.assertIsInstance(data, dict, "plugin.json root must be a JSON object")

        unknown_keys = set(data.keys()) - ALLOWED_PLUGIN_KEYS
        self.assertEqual(
            unknown_keys,
            set(),
            f"plugin.json contains disallowed top-level keys: {sorted(unknown_keys)}",
        )

        for required in ("name", "displayName", "version", "description", "logo"):
            self.assertIn(required, data, f"plugin.json missing required key: {required}")
            self.assertTrue(
                isinstance(data[required], str) and data[required].strip(),
                f"plugin.json key '{required}' must be a non-empty string",
            )

        logo_rel = str(data["logo"])
        self.assertFalse(logo_rel.startswith("/"), "plugin.json logo must be a relative path")
        logo_path = (REPO_ROOT / logo_rel).resolve()
        self.assertTrue(
            logo_path.is_file(),
            f"plugin.json logo file does not exist: {logo_rel}",
        )
        if logo_path.suffix.lower() == ".svg":
            svg_text = logo_path.read_text(encoding="utf-8")
            self.assertIn("<svg", svg_text, "logo.svg must contain an <svg element")
            self.assertIn("viewBox", svg_text, "logo.svg must declare a viewBox")

        if "suggestedPrompts" in data:
            prompts = data["suggestedPrompts"]
            self.assertIsInstance(prompts, list, "suggestedPrompts must be a list")
            self.assertLessEqual(
                len(prompts),
                3,
                f"suggestedPrompts must have <= 3 items, found {len(prompts)}",
            )
            self.assertGreater(len(prompts), 0, "suggestedPrompts should not be empty")
            for idx, item in enumerate(prompts):
                self.assertTrue(
                    isinstance(item, str) and item.strip(),
                    f"suggestedPrompts[{idx}] must be a non-empty string",
                )

    def test_package_json_valid_zero_deps(self) -> None:
        pkg_path = REPO_ROOT / "package.json"
        self.assertTrue(pkg_path.is_file(), f"Missing {pkg_path}")
        with pkg_path.open("r", encoding="utf-8") as fh:
            pkg = json.load(fh)
        self.assertEqual(pkg.get("type"), "module", "package.json should declare type: module")
        deps = pkg.get("dependencies") or {}
        self.assertEqual(deps, {}, f"package.json must have zero runtime dependencies, found: {deps}")

    def test_rules_agents_md_has_no_frontmatter(self) -> None:
        agents_md = REPO_ROOT / "rules" / "AGENTS.md"
        self.assertTrue(agents_md.is_file(), f"Missing {agents_md}")
        content = agents_md.read_text(encoding="utf-8")
        self.assertTrue(content.strip(), "rules/AGENTS.md must not be empty")
        first_line = content.lstrip("\ufeff").splitlines()[0].strip()
        self.assertNotEqual(
            first_line,
            "---",
            "rules/AGENTS.md MUST NOT contain YAML frontmatter",
        )
        self.assertIsNone(
            parse_simple_yaml_frontmatter(content.lstrip("\ufeff")),
            "rules/AGENTS.md MUST NOT have YAML frontmatter",
        )

    def test_all_skills_have_valid_frontmatter(self) -> None:
        skills_dir = REPO_ROOT / "skills"
        self.assertTrue(skills_dir.is_dir(), "Missing skills/ directory")
        skill_dirs = sorted(p for p in skills_dir.iterdir() if p.is_dir() and not p.name.startswith("."))
        self.assertGreaterEqual(len(skill_dirs), 3, "Expected at least 3 skills under skills/")
        expected_names = {"forma-ui", "forma-art-landing", "forma-motion"}
        actual_names = {p.name for p in skill_dirs}
        self.assertTrue(
            expected_names.issubset(actual_names),
            f"Missing expected skills: {sorted(expected_names - actual_names)}",
        )

        for sdir in skill_dirs:
            skill_md = sdir / "SKILL.md"
            self.assertTrue(skill_md.is_file(), f"Missing SKILL.md in {sdir}")
            text = skill_md.read_text(encoding="utf-8")
            fm = parse_simple_yaml_frontmatter(text)
            self.assertIsNotNone(fm, f"{skill_md} missing valid YAML frontmatter (--- ... ---)")
            assert fm is not None
            self.assertIn("name", fm, f"{skill_md} frontmatter missing 'name'")
            self.assertIn("description", fm, f"{skill_md} frontmatter missing 'description'")
            self.assertEqual(
                str(fm["name"]).strip(),
                sdir.name,
                f"{skill_md} frontmatter name '{fm['name']}' does not match folder '{sdir.name}'",
            )
            self.assertGreater(
                len(str(fm["description"]).strip()),
                20,
                f"{skill_md} frontmatter description is unexpectedly short",
            )

    def test_all_relative_markdown_links_resolve(self) -> None:
        md_files = iter_repo_files((".md",), exclude_fixtures=True)
        self.assertGreater(len(md_files), 0, "Expected Markdown files in repository")

        broken: List[str] = []
        for md_path in md_files:
            content = md_path.read_text(encoding="utf-8")
            for lineno, label, target in extract_markdown_links(content):
                if not target or target.startswith(("#", "http://", "https://", "mailto:", "data:", "file://", "tel:")):
                    continue
                clean_target = target.split("#", 1)[0].split("?", 1)[0]
                if not clean_target:
                    continue
                resolved = (md_path.parent / clean_target).resolve()
                if not resolved.exists():
                    rel_md = md_path.relative_to(REPO_ROOT)
                    broken.append(f"{rel_md}:{lineno} -> [{label}]({target}) (missing {resolved})")

        self.assertEqual(
            broken,
            [],
            "Broken relative Markdown links found:\n" + "\n".join(broken),
        )

    def test_all_python_files_compile_py39(self) -> None:
        py_files = iter_repo_files((".py",), exclude_fixtures=True)
        self.assertGreater(len(py_files), 0, "Expected Python files in repository")

        errors: List[str] = []
        for py_path in py_files:
            rel = py_path.relative_to(REPO_ROOT)
            try:
                py_compile.compile(str(py_path), doraise=True)
            except py_compile.PyCompileError as exc:
                errors.append(f"{rel}: py_compile failed: {exc}")
                continue

            source = py_path.read_text(encoding="utf-8")
            try:
                tree = ast.parse(source, filename=str(py_path))
            except SyntaxError as exc:
                errors.append(f"{rel}: AST parse failed: {exc}")
                continue

            # Check runtime isinstance(..., A | B) which fails in Python 3.9 even with future annotations
            for node in ast.walk(tree):
                if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in ("isinstance", "issubclass"):
                    if len(node.args) >= 2 and isinstance(node.args[1], ast.BinOp) and isinstance(node.args[1].op, ast.BitOr):
                        errors.append(
                            f"{rel}:{node.lineno}: Python 3.10+ union syntax in {node.func.id}() fails on Python 3.9"
                        )

            # All skill Python scripts should declare future annotations
            if rel.parts and rel.parts[0] == "skills":
                has_future = any(
                    isinstance(stmt, ast.ImportFrom)
                    and stmt.module == "__future__"
                    and any(alias.name == "annotations" for alias in stmt.names)
                    for stmt in tree.body[:5]
                )
                if not has_future:
                    errors.append(f"{rel}: missing 'from __future__ import annotations'")

        self.assertEqual(errors, [], "Python 3.9 compatibility errors:\n" + "\n".join(errors))

    def test_all_js_mjs_files_pass_node_check(self) -> None:
        js_files = iter_repo_files((".mjs", ".js"), exclude_fixtures=True)
        self.assertGreater(len(js_files), 0, "Expected JS/MJS files in repository")

        errors: List[str] = []
        for js_path in js_files:
            proc = subprocess.run(
                ["node", "--check", str(js_path)],
                capture_output=True,
                text=True,
                check=False,
            )
            if proc.returncode != 0:
                rel = js_path.relative_to(REPO_ROOT)
                errors.append(f"{rel}: node --check failed:\n{proc.stderr.strip()}")

        self.assertEqual(errors, [], "JavaScript syntax check errors:\n" + "\n".join(errors))

    def test_forma_motion_is_strictly_standalone(self) -> None:
        motion_root = (REPO_ROOT / "skills" / "forma-motion").resolve()
        self.assertTrue(motion_root.is_dir(), "Missing skills/forma-motion/")

        violations: List[str] = []
        import_re = re.compile(
            r"""(?:import\s+(?:[^'"]+?\s+from\s+)?|export\s+[^'"]+?\s+from\s+|import\s*\(|require\s*\()\s*['"]([^'"]+)['"]"""
        )

        for root, dirs, files in os.walk(motion_root):
            dirs[:] = [d for d in dirs if d not in IGNORED_DIR_NAMES]
            for fname in sorted(files):
                fpath = Path(root) / fname
                rel = fpath.relative_to(REPO_ROOT)
                if fname.endswith((".js", ".mjs", ".ts", ".mts")):
                    text = fpath.read_text(encoding="utf-8")
                    for m in import_re.finditer(text):
                        spec = m.group(1)
                        if spec.startswith("."):
                            target = (fpath.parent / spec).resolve()
                            if motion_root not in target.parents and target != motion_root:
                                violations.append(f"{rel}: relative import escapes forma-motion: '{spec}'")
                        elif not spec.startswith("node:") and spec not in {
                            "fs", "fs/promises", "path", "os", "url", "http", "https",
                            "crypto", "child_process", "stream", "util", "events", "buffer",
                            "timers", "timers/promises", "net", "readline", "process",
                        }:
                            # Third-party or non-stdlib bare specifier
                            violations.append(f"{rel}: non-stdlib bare import in standalone forma-motion: '{spec}'")
                elif fname.endswith(".md"):
                    text = fpath.read_text(encoding="utf-8")
                    for lineno, label, target in extract_markdown_links(text):
                        if not target or target.startswith(("#", "http://", "https://", "mailto:", "data:", "file://")):
                            continue
                        clean_target = target.split("#", 1)[0].split("?", 1)[0]
                        if not clean_target:
                            continue
                        resolved = (fpath.parent / clean_target).resolve()
                        if motion_root not in resolved.parents and resolved != motion_root:
                            violations.append(
                                f"{rel}:{lineno}: markdown link escapes forma-motion: [{label}]({target})"
                            )

        self.assertEqual(
            violations,
            [],
            "skills/forma-motion/ standalone boundary violations:\n" + "\n".join(violations),
        )

    def test_bundled_ofl_fonts_present_and_valid(self) -> None:
        fonts_dir = REPO_ROOT / "skills" / "forma-ui" / "assets" / "fonts"
        self.assertTrue(fonts_dir.is_dir(), f"Missing bundled fonts dir: {fonts_dir}")

        expected_ttf = ("InstrumentSerif-Regular.ttf", "InstrumentSerif-Italic.ttf")
        expected_woff2 = (
            "Inter-Regular.woff2",
            "Inter-Medium.woff2",
            "Inter-SemiBold.woff2",
            "JetBrainsMono-Regular.woff2",
        )

        for fname in expected_ttf:
            fpath = fonts_dir / fname
            self.assertTrue(fpath.is_file(), f"Missing bundled TTF font: {fpath}")
            data = fpath.read_bytes()
            self.assertGreater(len(data), 10_000, f"TTF font unexpectedly small: {fname}")
            self.assertIn(
                data[:4],
                (b"\x00\x01\x00\x00", b"OTTO", b"true"),
                f"Invalid TTF/OTF magic bytes in {fname}: {data[:4]!r}",
            )

        for fname in expected_woff2:
            fpath = fonts_dir / fname
            self.assertTrue(fpath.is_file(), f"Missing bundled WOFF2 font: {fpath}")
            data = fpath.read_bytes()
            self.assertGreater(len(data), 5_000, f"WOFF2 font unexpectedly small: {fname}")
            self.assertEqual(
                data[:4],
                b"wOF2",
                f"Invalid WOFF2 magic bytes in {fname}: {data[:4]!r}",
            )

        ofl = fonts_dir / "OFL-InstrumentSerif.txt"
        self.assertTrue(ofl.is_file(), f"Missing OFL license file: {ofl}")
        self.assertIn("SIL OPEN FONT LICENSE", ofl.read_text(encoding="utf-8").upper())

    def test_v31_progressive_disclosure_budgets_workdir_and_version(self) -> None:
        agents_md = REPO_ROOT / "rules" / "AGENTS.md"
        skill_md = REPO_ROOT / "skills" / "forma-ui" / "SKILL.md"
        workdir_md = REPO_ROOT / "skills" / "forma-ui" / "references" / "workdir.md"

        self.assertTrue(workdir_md.is_file(), f"Missing {workdir_md}")
        self.assertGreater(workdir_md.stat().st_size, 500, "workdir.md is unexpectedly small")

        agents_bytes = agents_md.stat().st_size
        self.assertLessEqual(
            agents_bytes,
            1450,
            f"rules/AGENTS.md exceeds progressive-disclosure budget: {agents_bytes} > 1450 bytes",
        )

        skill_bytes = skill_md.stat().st_size
        self.assertLessEqual(
            skill_bytes,
            12500,
            f"skills/forma-ui/SKILL.md exceeds progressive-disclosure budget: {skill_bytes} > 12500 bytes",
        )

        plugin_data = json.loads((REPO_ROOT / "plugin.json").read_text(encoding="utf-8"))
        pkg_data = json.loads((REPO_ROOT / "package.json").read_text(encoding="utf-8"))
        self.assertEqual(plugin_data.get("version"), "3.1.0", "plugin.json version must be 3.1.0")
        self.assertEqual(pkg_data.get("version"), "3.1.0", "package.json version must be 3.1.0")


if __name__ == "__main__":
    unittest.main(verbosity=2)
