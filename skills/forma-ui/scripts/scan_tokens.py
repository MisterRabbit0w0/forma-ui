#!/usr/bin/env python3
"""
scan_tokens.py — Zero-dependency codebase design token inventory, stack detector,
cross-file/cross-doc conflict scanner, and hardcoded drift analyzer for Forma UI.

Python 3.9+ stdlib only.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

IGNORE_DIRS = {
    "node_modules",
    ".git",
    "dist",
    "build",
    ".next",
    ".nuxt",
    ".svelte-kit",
    ".venv",
    "venv",
    "__pycache__",
    ".forma-ui",
    "coverage",
    ".cache",
    ".turbo",
    ".parcel-cache",
    "out",
}

STYLE_EXTS = {".css", ".scss", ".less", ".sass"}
CODE_EXTS = {".js", ".jsx", ".ts", ".tsx", ".vue", ".svelte", ".astro", ".html", ".htm"}

FRAMEWORK_PKGS = {
    "react": "React",
    "next": "Next.js",
    "vue": "Vue",
    "nuxt": "Nuxt",
    "svelte": "Svelte",
    "@sveltejs/kit": "SvelteKit",
    "astro": "Astro",
    "solid-js": "SolidJS",
    "@angular/core": "Angular",
    "preact": "Preact",
    "@remix-run/react": "Remix",
    "vite": "Vite",
}

STYLING_PKGS = {
    "tailwindcss": "Tailwind CSS",
    "styled-components": "styled-components",
    "@emotion/react": "Emotion",
    "@emotion/styled": "Emotion",
    "sass": "Sass",
    "node-sass": "Sass",
    "@vanilla-extract/css": "Vanilla Extract",
    "unocss": "UnoCSS",
    "@pandacss/dev": "Panda CSS",
}

UI_LIB_PKGS = {
    "@mui/material": "Material UI",
    "antd": "Ant Design",
    "@chakra-ui/react": "Chakra UI",
    "@mantine/core": "Mantine",
    "@headlessui/react": "Headless UI",
    "@headlessui/vue": "Headless UI",
    "@ariakit/react": "Ariakit",
    "react-aria": "React Aria",
    "react-aria-components": "React Aria",
    "primereact": "PrimeReact",
    "primevue": "PrimeVue",
    "bootstrap": "Bootstrap",
    "react-bootstrap": "React Bootstrap",
    "daisyui": "DaisyUI",
    "element-plus": "Element Plus",
    "vuetify": "Vuetify",
    "shadcn-ui": "shadcn/ui",
}

MOTION_PKGS = {
    "framer-motion": "Framer Motion",
    "motion": "Motion",
    "gsap": "GSAP",
    "@react-spring/web": "React Spring",
    "animejs": "Anime.js",
    "lenis": "Lenis",
}

KNOWN_FONTS = [
    "Inter",
    "Roboto",
    "Plus Jakarta Sans",
    "Geist",
    "Geist Mono",
    "IBM Plex Sans",
    "IBM Plex Mono",
    "IBM Plex Serif",
    "Instrument Serif",
    "Instrument Sans",
    "Newsreader",
    "Space Grotesk",
    "Playfair Display",
    "JetBrains Mono",
    "SF Pro",
    "Fraunces",
    "DM Sans",
    "DM Mono",
    "Satoshi",
    "Manrope",
    "Outfit",
    "Poppins",
    "Montserrat",
    "Lato",
    "Open Sans",
    "Source Sans",
    "Source Serif",
    "Fira Code",
    "Merriweather",
    "Lora",
    "Syne",
    "Archivo",
    "Sora",
    "Bricolage Grotesque",
    "Noto Sans",
    "Noto Serif",
]

HEX_RE = re.compile(r"#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b")
RGB_HSL_RE = re.compile(r"\b(?:rgba?|hsla?)\(\s*[^)]{3,60}\)", re.IGNORECASE)
CSS_VAR_DEF_RE = re.compile(r"(--[a-zA-Z0-9_-]+)\s*:\s*([^;}{]+);")
JSX_INLINE_STYLE_RE = re.compile(r"\bstyle\s*=\s*\{\s*\{")
HTML_INLINE_STYLE_RE = re.compile(r"""\bstyle\s*=\s*(?:"[^"]+"|'[^']+')""")


def rel_posix(path: Path, root: Path) -> str:
    try:
        return path.relative_to(root).as_posix()
    except ValueError:
        return str(path)


def walk_project_files(root: Path, max_files: int) -> Tuple[List[Path], bool]:
    files: List[Path] = []
    truncated = False
    for dirpath, dirnames, filenames in os.walk(str(root)):
        dirnames[:] = sorted(d for d in dirnames if d not in IGNORE_DIRS)
        for fname in sorted(filenames):
            files.append(Path(dirpath) / fname)
            if len(files) >= max_files:
                truncated = True
                return files, truncated
    return files, truncated


def detect_stack(root: Path) -> Dict[str, Any]:
    frameworks: List[str] = []
    styling: List[str] = []
    ui_libraries: List[str] = []
    motion: List[str] = []
    package_files: List[str] = []
    raw_deps: Dict[str, str] = {}

    candidates = [root / "package.json"]
    for sub in sorted(root.iterdir()) if root.is_dir() else []:
        if sub.is_dir() and sub.name not in IGNORE_DIRS:
            pj = sub / "package.json"
            if pj.is_file():
                candidates.append(pj)

    seen_fw: Set[str] = set()
    seen_st: Set[str] = set()
    seen_ui: Set[str] = set()
    seen_mo: Set[str] = set()

    for pj in candidates:
        if not pj.is_file():
            continue
        try:
            data = json.loads(pj.read_text(encoding="utf-8", errors="replace"))
        except Exception:
            continue
        if not isinstance(data, dict):
            continue
        package_files.append(rel_posix(pj, root))
        for section in ("dependencies", "devDependencies", "peerDependencies"):
            block = data.get(section)
            if isinstance(block, dict):
                for pkg, ver in block.items():
                    raw_deps[pkg] = str(ver)

    has_radix = False
    for pkg in raw_deps:
        if pkg in FRAMEWORK_PKGS and FRAMEWORK_PKGS[pkg] not in seen_fw:
            seen_fw.add(FRAMEWORK_PKGS[pkg])
            frameworks.append(FRAMEWORK_PKGS[pkg])
        if pkg in STYLING_PKGS and STYLING_PKGS[pkg] not in seen_st:
            seen_st.add(STYLING_PKGS[pkg])
            styling.append(STYLING_PKGS[pkg])
        if pkg in UI_LIB_PKGS and UI_LIB_PKGS[pkg] not in seen_ui:
            seen_ui.add(UI_LIB_PKGS[pkg])
            ui_libraries.append(UI_LIB_PKGS[pkg])
        if pkg.startswith("@radix-ui/"):
            has_radix = True
        if pkg in MOTION_PKGS and MOTION_PKGS[pkg] not in seen_mo:
            seen_mo.add(MOTION_PKGS[pkg])
            motion.append(MOTION_PKGS[pkg])

    if has_radix or (root / "components.json").is_file():
        label = "shadcn/ui (Radix)" if (root / "components.json").is_file() else "Radix UI"
        if label not in seen_ui and "shadcn/ui" not in seen_ui:
            seen_ui.add(label)
            ui_libraries.append(label)

    # Identify competing UI library conflicts (2+ full UI component kits)
    warnings: List[str] = []
    if len(ui_libraries) >= 2:
        warnings.append(
            f"Duplicate/competing UI libraries detected: {', '.join(ui_libraries)}. "
            "Standardize on one component primitive layer to prevent token and behavior drift."
        )
    if len(styling) >= 3:
        warnings.append(
            f"Multiple overlapping styling engines detected: {', '.join(styling)}."
        )

    return {
        "packageFiles": package_files,
        "frameworks": frameworks,
        "styling": styling,
        "uiLibraries": ui_libraries,
        "motion": motion,
        "competingUiLibraries": ui_libraries if len(ui_libraries) >= 2 else [],
        "warnings": warnings,
    }


def strip_css_comments(text: str) -> str:
    return re.sub(r"/\*[\s\S]*?\*/", "", text)


def extract_css_tokens(
    root: Path, style_files: List[Path]
) -> Tuple[Dict[str, List[Dict[str, Any]]], List[Dict[str, Any]], Dict[str, Dict[str, str]]]:
    """
    Extract CSS custom properties (--*) and @theme blocks across style files.
    Returns (all_tokens_by_name, conflicts, css_theme_blocks).
    """
    tokens: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    css_theme: Dict[str, Dict[str, str]] = {
        "colors": {},
        "fonts": {},
        "spacing": {},
        "radii": {},
        "other": {},
    }

    for fpath in style_files:
        try:
            raw = fpath.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue
        cleaned = strip_css_comments(raw)
        rel = rel_posix(fpath, root)

        # Track brace-delimited selector context simply and accurately
        lines = cleaned.splitlines()
        scope_stack: List[str] = []
        pending_header = ""

        for line_no, line in enumerate(lines, start=1):
            stripped = line.strip()
            if not stripped:
                continue

            # Check custom property definitions on this line
            for match in CSS_VAR_DEF_RE.finditer(line):
                var_name = match.group(1).strip()
                var_val = re.sub(r"\s+", " ", match.group(2).strip())
                current_scope = " > ".join(scope_stack) if scope_stack else ":root"
                entry = {
                    "file": rel,
                    "line": line_no,
                    "scope": current_scope,
                    "value": var_val,
                }
                tokens[var_name].append(entry)

                if any(s.startswith("@theme") for s in scope_stack):
                    if var_name.startswith("--color-"):
                        css_theme["colors"][var_name] = var_val
                    elif var_name.startswith("--font-"):
                        css_theme["fonts"][var_name] = var_val
                    elif var_name.startswith("--spacing-"):
                        css_theme["spacing"][var_name] = var_val
                    elif var_name.startswith("--radius-"):
                        css_theme["radii"][var_name] = var_val
                    else:
                        css_theme["other"][var_name] = var_val

            # Update brace scope stack
            if "{" in stripped or "}" in stripped:
                i = 0
                buf = pending_header
                while i < len(stripped):
                    ch = stripped[i]
                    if ch == "{":
                        header = re.sub(r"\s+", " ", buf).strip() or "(block)"
                        scope_stack.append(header)
                        buf = ""
                    elif ch == "}":
                        if scope_stack:
                            scope_stack.pop()
                        buf = ""
                    else:
                        buf += ch
                    i += 1
                pending_header = buf.strip() if ";" not in buf else ""
            elif not stripped.endswith(";") and not stripped.startswith("@import"):
                pending_header = (pending_header + " " + stripped).strip()
            else:
                pending_header = ""

    # Detect conflicts: same token defined with DIFFERENT normalized values across files
    # or within the same non-dark scope in the same file.
    conflicts: List[Dict[str, Any]] = []
    for var_name, defs in sorted(tokens.items()):
        if len(defs) < 2:
            continue

        # Normalize dark-mode variant scopes separately from base definitions
        def is_dark_scope(sc: str) -> bool:
            return bool(re.search(r"dark|prefers-color-scheme:\s*dark", sc, re.IGNORECASE))

        base_defs = [d for d in defs if not is_dark_scope(d["scope"])]
        dark_defs = [d for d in defs if is_dark_scope(d["scope"])]

        for group_label, group in (("base", base_defs), ("dark", dark_defs)):
            if len(group) < 2:
                continue
            unique_vals = {d["value"].lower() for d in group}
            if len(unique_vals) > 1:
                files_involved = sorted({d["file"] for d in group})
                conflicts.append(
                    {
                        "token": var_name,
                        "scopeGroup": group_label,
                        "files": files_involved,
                        "values": sorted({d["value"] for d in group}),
                        "definitions": group,
                    }
                )

    return dict(tokens), conflicts, css_theme


def extract_brace_block(text: str, key: str) -> Optional[str]:
    """Find `key: { ... }` and return the balanced inner body."""
    pattern = re.compile(rf"\b{re.escape(key)}\s*:\s*\{{")
    match = pattern.search(text)
    if not match:
        return None
    start = match.end()
    depth = 1
    i = start
    while i < len(text) and depth > 0:
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
        i += 1
    return text[start : i - 1] if depth == 0 else None


def parse_js_object_kv(block: Optional[str]) -> Dict[str, str]:
    """Best-effort parser for flat or 1-level nested JS/TS config key-value pairs."""
    if not block:
        return {}
    result: Dict[str, str] = {}
    # Match simple string values: key: '#fff' or 'key-name': "12px"
    for m in re.finditer(
        r"""(?:['"]([^'"]+)['"]|([a-zA-Z0-9_$-]+))\s*:\s*(?:['"]([^'"]+)['"]|\[([^\]]+)\])""",
        block,
    ):
        k = m.group(1) or m.group(2)
        val = m.group(3) if m.group(3) is not None else re.sub(r"\s+", " ", m.group(4)).strip()
        if k and val and k not in result:
            result[k] = val
    return result


def parse_tailwind_configs(root: Path, all_files: List[Path]) -> Dict[str, Any]:
    config_names = {
        "tailwind.config.js",
        "tailwind.config.ts",
        "tailwind.config.cjs",
        "tailwind.config.mjs",
    }
    found_files: List[str] = []
    theme_data: Dict[str, Dict[str, str]] = {
        "colors": {},
        "fontFamily": {},
        "spacing": {},
        "borderRadius": {},
    }

    for fpath in all_files:
        if fpath.name not in config_names:
            continue
        found_files.append(rel_posix(fpath, root))
        try:
            text = fpath.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue
        # Remove single-line // comments (avoiding http://)
        cleaned = re.sub(r"(?<!:)//[^\n]*", "", text)
        cleaned = re.sub(r"/\*[\s\S]*?\*/", "", cleaned)

        for section in ("colors", "fontFamily", "spacing", "borderRadius"):
            block = extract_brace_block(cleaned, section)
            parsed = parse_js_object_kv(block)
            theme_data[section].update(parsed)

    return {
        "configFiles": found_files,
        "theme": theme_data,
    }


def collect_design_docs(root: Path) -> List[Path]:
    targets: List[Path] = []
    exact_names = [
        "DESIGN.md",
        "AGENTS.md",
        "CLAUDE.md",
        "GEMINI.md",
        "README.md",
        ".cursorrules",
        ".windsurfrules",
    ]
    for name in exact_names:
        p = root / name
        if p.is_file():
            targets.append(p)

    for subdir in (".agents/rules", "rules", ".github"):
        d = root / subdir
        if d.is_dir():
            for child in sorted(d.glob("*.md")):
                if child.is_file() and child not in targets:
                    targets.append(child)
    return targets


def analyze_design_docs(root: Path) -> Dict[str, Any]:
    doc_paths = collect_design_docs(root)
    docs_info: List[Dict[str, Any]] = []

    for doc in doc_paths:
        try:
            text = doc.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue
        rel = rel_posix(doc, root)
        lower = text.lower()

        hex_colors = sorted({h.lower() for h in HEX_RE.findall(text)})

        # Extract primary/accent hex specifically if mentioned on directive lines
        primary_hexes: Set[str] = set()
        for line in text.splitlines():
            if re.search(r"\b(primary|accent|brand|cta)\b", line, re.IGNORECASE):
                for h in HEX_RE.findall(line):
                    primary_hexes.add(h.lower())

        # Extract font families mentioned positively (and track explicitly forbidden fonts)
        recommended_fonts: List[str] = []
        forbidden_fonts: List[str] = []
        for font in KNOWN_FONTS:
            pat = re.compile(rf"\b{re.escape(font)}\b", re.IGNORECASE)
            if not pat.search(text):
                continue
            for line in text.splitlines():
                if not pat.search(line):
                    continue
                if re.search(r"\b(never|ban|forbid|avoid|do not use|don't use|no)\b", line, re.IGNORECASE):
                    if font not in forbidden_fonts:
                        forbidden_fonts.append(font)
                else:
                    if font not in recommended_fonts:
                        recommended_fonts.append(font)

        # Polarity detection
        light_hits = len(
            re.findall(r"\b(light[\s-]mode|light[\s-]theme|light[\s-]first|paper[\s-]light|warm[\s-]light|white\s+background)\b", lower)
        )
        dark_hits = len(
            re.findall(r"\b(dark[\s-]mode|dark[\s-]theme|dark[\s-]first|dark[\s-]only|obsidian\s+background|always\s+dark)\b", lower)
        )
        polarity = "unspecified"
        if light_hits > 0 and dark_hits == 0:
            polarity = "light"
        elif dark_hits > 0 and light_hits == 0:
            polarity = "dark"
        elif light_hits > 0 and dark_hits > 0:
            polarity = "mixed"

        # Radius directive detection
        sharp_hits = len(re.findall(r"\b(sharp\s+corners|0px\s+radius|radius\s*:\s*0|rounded-none|zero\s+radius)\b", lower))
        rounded_hits = len(
            re.findall(r"\b(pill[\s-]shaped|rounded-full|rounded-2xl|rounded-xl|16px\s+radius|20px\s+radius|24px\s+radius|soft\s+rounded)\b", lower)
        )
        radius_style = "unspecified"
        if sharp_hits > 0 and rounded_hits == 0:
            radius_style = "sharp"
        elif rounded_hits > 0 and sharp_hits == 0:
            radius_style = "rounded"

        docs_info.append(
            {
                "file": rel,
                "polarity": polarity,
                "radiusStyle": radius_style,
                "hexColors": hex_colors,
                "primaryHexes": sorted(primary_hexes),
                "recommendedFonts": recommended_fonts,
                "forbiddenFonts": forbidden_fonts,
            }
        )

    # Detect cross-doc conflicts
    conflicts: List[Dict[str, Any]] = []
    if len(docs_info) >= 2:
        # 1. Polarity conflicts
        light_docs = [d["file"] for d in docs_info if d["polarity"] == "light"]
        dark_docs = [d["file"] for d in docs_info if d["polarity"] == "dark"]
        if light_docs and dark_docs:
            conflicts.append(
                {
                    "axis": "polarity",
                    "message": f"Conflicting theme polarity: {', '.join(light_docs)} specify light mode while {', '.join(dark_docs)} specify dark mode.",
                    "sources": light_docs + dark_docs,
                }
            )

        # 2. Primary/accent hex conflicts
        primary_by_doc = [(d["file"], d["primaryHexes"]) for d in docs_info if d["primaryHexes"]]
        if len(primary_by_doc) >= 2:
            sets = [set(h) for _, h in primary_by_doc]
            union = set().union(*sets)
            if len(union) > 1 and not set.intersection(*sets):
                conflicts.append(
                    {
                        "axis": "primary-color",
                        "message": "Conflicting primary/accent hex colors across design docs: "
                        + "; ".join(f"{f} ({', '.join(h)})" for f, h in primary_by_doc),
                        "sources": [f for f, _ in primary_by_doc],
                    }
                )

        # 3. Font recommendation vs ban OR mutually disjoint font recommendations
        for d_rec in docs_info:
            for font in d_rec["recommendedFonts"]:
                banning = [d["file"] for d in docs_info if font in d["forbiddenFonts"] and d["file"] != d_rec["file"]]
                if banning:
                    conflicts.append(
                        {
                            "axis": "typography",
                            "message": f"Font conflict on '{font}': recommended by {d_rec['file']} but banned/avoided in {', '.join(banning)}.",
                            "sources": [d_rec["file"]] + banning,
                        }
                    )
        font_docs = [(d["file"], set(d["recommendedFonts"])) for d in docs_info if d["recommendedFonts"]]
        if len(font_docs) >= 2:
            all_disjoint = True
            for i in range(len(font_docs)):
                for j in range(i + 1, len(font_docs)):
                    if font_docs[i][1] & font_docs[j][1]:
                        all_disjoint = False
            if all_disjoint:
                conflicts.append(
                    {
                        "axis": "typography",
                        "message": "Disjoint font families specified across design docs: "
                        + "; ".join(f"{f} ({', '.join(sorted(fs))})" for f, fs in font_docs),
                        "sources": [f for f, _ in font_docs],
                    }
                )

        # 4. Radius style conflict
        sharp_docs = [d["file"] for d in docs_info if d["radiusStyle"] == "sharp"]
        rounded_docs = [d["file"] for d in docs_info if d["radiusStyle"] == "rounded"]
        if sharp_docs and rounded_docs:
            conflicts.append(
                {
                    "axis": "border-radius",
                    "message": f"Conflicting corner geometry: {', '.join(sharp_docs)} mandate sharp corners while {', '.join(rounded_docs)} mandate soft/pill rounding.",
                    "sources": sharp_docs + rounded_docs,
                }
            )

    return {
        "documents": docs_info,
        "conflicts": conflicts,
    }


def scan_hardcoded_drift(root: Path, all_files: List[Path]) -> Dict[str, Any]:
    total_hex = 0
    total_rgb_hsl = 0
    total_inline_styles = 0
    color_counter: Counter[str] = Counter()
    file_hotspots: List[Dict[str, Any]] = []

    skip_names = {
        "tailwind.config.js",
        "tailwind.config.ts",
        "tailwind.config.cjs",
        "tailwind.config.mjs",
        "package.json",
        "package-lock.json",
    }

    for fpath in all_files:
        ext = fpath.suffix.lower()
        if ext not in STYLE_EXTS and ext not in CODE_EXTS:
            continue
        if fpath.name in skip_names:
            continue
        try:
            text = fpath.read_text(encoding="utf-8", errors="replace")
        except Exception:
            continue

        rel = rel_posix(fpath, root)
        file_hex = 0
        file_rgb = 0
        file_inline = 0

        for line in text.splitlines():
            # Skip custom property token declarations (--foo: #abc;)
            if CSS_VAR_DEF_RE.search(line):
                continue
            hexes = HEX_RE.findall(line)
            if hexes:
                file_hex += len(hexes)
                for h in hexes:
                    color_counter[h.lower()] += 1
            rgbs = RGB_HSL_RE.findall(line)
            if rgbs:
                file_rgb += len(rgbs)
                for c in rgbs:
                    color_counter[c.lower().replace(" ", "")] += 1

        if ext in CODE_EXTS:
            file_inline += len(JSX_INLINE_STYLE_RE.findall(text))
            file_inline += len(HTML_INLINE_STYLE_RE.findall(text))

        total_hex += file_hex
        total_rgb_hsl += file_rgb
        total_inline_styles += file_inline

        score = file_hex + file_rgb + file_inline * 2
        if score > 0:
            file_hotspots.append(
                {
                    "file": rel,
                    "hardcodedHex": file_hex,
                    "hardcodedRgbHsl": file_rgb,
                    "inlineStyles": file_inline,
                    "driftScore": score,
                }
            )

    file_hotspots.sort(key=lambda item: (-item["driftScore"], item["file"]))

    return {
        "totalHardcodedHex": total_hex,
        "totalHardcodedRgbHsl": total_rgb_hsl,
        "totalHardcodedColors": total_hex + total_rgb_hsl,
        "totalInlineStyles": total_inline_styles,
        "uniqueHardcodedColors": len(color_counter),
        "topHardcodedColors": [
            {"color": c, "count": n} for c, n in color_counter.most_common(12)
        ],
        "hotspots": file_hotspots[:20],
    }


def render_markdown_report(report: Dict[str, Any]) -> str:
    stack = report["stack"]
    css_tokens = report["cssCustomProperties"]
    tw = report["tailwind"]
    css_theme = report["cssThemeBlock"]
    token_conflicts = report["tokenConflicts"]
    doc_scan = report["designDocs"]
    drift = report["drift"]

    lines: List[str] = [
        f"# Design Token & Governance Scan — `{report['projectDir']}`",
        "",
        f"- Files scanned: **{report['scannedFiles']}**"
        + (" (truncated by `--max-files`)" if report["truncated"] else ""),
        f"- CSS custom properties found: **{len(css_tokens)}**",
        f"- Token conflicts: **{len(token_conflicts)}**",
        f"- Design doc conflicts: **{len(doc_scan['conflicts'])}**",
        f"- Hardcoded color occurrences: **{drift['totalHardcodedColors']}** | Inline styles: **{drift['totalInlineStyles']}**",
        "",
        "## Detected Stack",
        "",
        f"- **Frameworks:** {', '.join(stack['frameworks']) or 'None detected'}",
        f"- **Styling:** {', '.join(stack['styling']) or 'Plain CSS / None detected'}",
        f"- **UI Libraries:** {', '.join(stack['uiLibraries']) or 'None detected'}",
        f"- **Motion:** {', '.join(stack['motion']) or 'None detected'}",
    ]
    if stack["warnings"]:
        lines.append("")
        for w in stack["warnings"]:
            lines.append(f"> **Warning:** {w}")

    lines.extend(["", "## Token Inventory", ""])
    if css_tokens:
        lines.append("### CSS Custom Properties (sample up to 40)")
        lines.append("")
        lines.append("| Token | Value | Scope | File |")
        lines.append("| --- | --- | --- | --- |")
        for name in sorted(css_tokens.keys())[:40]:
            first = css_tokens[name][0]
            val = first["value"].replace("|", "\\|")
            scope = first["scope"].replace("|", "\\|")
            lines.append(f"| `{name}` | `{val}` | `{scope}` | `{first['file']}:{first['line']}` |")
    else:
        lines.append("_No CSS custom properties (`--*`) found._")

    tw_theme = tw["theme"]
    has_tw = any(tw_theme[k] for k in tw_theme) or any(css_theme[k] for k in css_theme)
    if has_tw:
        lines.extend(["", "### Tailwind / `@theme` Tokens", ""])
        if tw["configFiles"]:
            lines.append(f"- Config files: {', '.join(f'`{c}`' for c in tw['configFiles'])}")
        for sec, label in (
            ("colors", "Colors"),
            ("fontFamily", "Fonts"),
            ("spacing", "Spacing"),
            ("borderRadius", "Border Radius"),
        ):
            merged = dict(tw_theme.get(sec, {}))
            if sec == "colors":
                merged.update(css_theme.get("colors", {}))
            elif sec == "fontFamily":
                merged.update(css_theme.get("fonts", {}))
            elif sec == "spacing":
                merged.update(css_theme.get("spacing", {}))
            elif sec == "borderRadius":
                merged.update(css_theme.get("radii", {}))
            if merged:
                sample = ", ".join(f"`{k}: {v}`" for k, v in list(merged.items())[:12])
                lines.append(f"- **{label} ({len(merged)}):** {sample}")

    lines.extend(["", "## Conflicting Definitions", ""])
    if not token_conflicts and not doc_scan["conflicts"]:
        lines.append("_No CSS token conflicts or cross-document design conflicts detected._")
    else:
        if token_conflicts:
            lines.append("### CSS Custom Property Conflicts")
            lines.append("")
            lines.append("| Token | Scope | Conflicting Values | Files |")
            lines.append("| --- | --- | --- | --- |")
            for c in token_conflicts:
                vals = " vs ".join(f"`{v}`" for v in c["values"])
                files = ", ".join(f"`{f}`" for f in c["files"])
                lines.append(f"| `{c['token']}` | `{c['scopeGroup']}` | {vals} | {files} |")
        if doc_scan["conflicts"]:
            lines.extend(["", "### Design Document Conflicts", ""])
            for c in doc_scan["conflicts"]:
                lines.append(f"- **[{c['axis']}]** {c['message']}")

    lines.extend(["", "## Hardcoded Drift Hotspots", ""])
    if drift["hotspots"]:
        lines.append("| File | Hardcoded Hex | RGB/HSL | Inline Styles | Drift Score |")
        lines.append("| --- | ---: | ---: | ---: | ---: |")
        for h in drift["hotspots"][:12]:
            lines.append(
                f"| `{h['file']}` | {h['hardcodedHex']} | {h['hardcodedRgbHsl']} | {h['inlineStyles']} | {h['driftScore']} |"
            )
        if drift["topHardcodedColors"]:
            top_str = ", ".join(f"`{x['color']}` ({x['count']}x)" for x in drift["topHardcodedColors"][:8])
            lines.extend(["", f"Most repeated hardcoded colors: {top_str}"])
    else:
        lines.append("_No off-token hardcoded colors or inline style drift detected._")

    # Recommended DESIGN.md Seed
    seed_fonts = sorted(
        {
            f
            for d in doc_scan["documents"]
            for f in d["recommendedFonts"]
        }
        | set(tw_theme.get("fontFamily", {}).keys())
    )
    lines.extend(
        [
            "",
            "## Recommended DESIGN.md Seed",
            "",
            "```markdown",
            "# DESIGN.md",
            "",
            "## 1. Stack & Component Authority",
            f"- Framework: {', '.join(stack['frameworks']) or 'TBD'}",
            f"- Styling System: {', '.join(stack['styling']) or 'CSS Custom Properties'}",
            f"- Canonical UI Library: {stack['uiLibraries'][0] if stack['uiLibraries'] else 'Custom semantic primitives'}",
            "",
            "## 2. Canonical Color & Surface Tokens",
            "<!-- Resolve conflicting tokens listed above into one authoritative source -->",
        ]
    )
    color_vars = [
        (k, v[0]["value"])
        for k, v in sorted(css_tokens.items())
        if any(tok in k.lower() for tok in ("color", "bg", "surface", "ink", "text", "accent", "border", "primary"))
    ]
    if color_vars:
        for k, v in color_vars[:12]:
            lines.append(f"- `{k}`: `{v}`")
    else:
        lines.append("- `--surface-canvas`: `#ffffff`")
        lines.append("- `--ink-primary`: `#161618`")
        lines.append("- `--accent-primary`: `#...`")

    lines.extend(
        [
            "",
            "## 3. Typography & Geometry",
            f"- Font families: {', '.join(seed_fonts) or 'TBD (define Display + Body + Mono)'}",
            "- Scale & tabular numerals: apply `font-variant-numeric: tabular-nums` to metrics/tables.",
            "",
            "## 4. Governance Rules",
            "- Do not add a second UI component library or duplicate CSS custom property definitions.",
            "- Replace hardcoded hex/rgb values in drift hotspots with canonical CSS variables.",
            "```",
            "",
        ]
    )
    return "\n".join(lines)


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="scan_tokens.py",
        description="Scan a project for stack, CSS tokens, Tailwind config, design doc conflicts, and hardcoded drift.",
    )
    parser.add_argument("project_dir", help="Path to the project root directory to scan.")
    parser.add_argument("--out-json", help="Optional path to write full structured JSON output.")
    parser.add_argument("--out-md", help="Optional path to write Markdown report.")
    parser.add_argument(
        "--max-files",
        type=int,
        default=500,
        help="Maximum number of files to scan (default: 500).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate project directory and print scan plan without writing files.",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    root = Path(args.project_dir).resolve()
    if not root.exists() or not root.is_dir():
        raise FileNotFoundError(f"Project directory does not exist: {args.project_dir}")

    if args.dry_run:
        files, truncated = walk_project_files(root, max(1, args.max_files))
        print(
            json.dumps(
                {
                    "dryRun": True,
                    "projectDir": str(root),
                    "filesFound": len(files),
                    "truncated": truncated,
                    "maxFiles": args.max_files,
                    "outJson": args.out_json,
                    "outMd": args.out_md,
                },
                indent=2,
            )
        )
        return 0

    all_files, truncated = walk_project_files(root, max(1, args.max_files))
    style_files = [f for f in all_files if f.suffix.lower() in STYLE_EXTS]

    stack = detect_stack(root)
    css_tokens, token_conflicts, css_theme = extract_css_tokens(root, style_files)
    tailwind = parse_tailwind_configs(root, all_files)
    design_docs = analyze_design_docs(root)
    drift = scan_hardcoded_drift(root, all_files)

    report: Dict[str, Any] = {
        "projectDir": str(root),
        "scannedFiles": len(all_files),
        "truncated": truncated,
        "stack": stack,
        "cssCustomProperties": css_tokens,
        "cssThemeBlock": css_theme,
        "tailwind": tailwind,
        "tokenConflicts": token_conflicts,
        "designDocs": design_docs,
        "drift": drift,
        "summary": {
            "cssTokenCount": len(css_tokens),
            "tokenConflictCount": len(token_conflicts),
            "docConflictCount": len(design_docs["conflicts"]),
            "competingUiLibraryCount": len(stack["competingUiLibraries"]),
            "hardcodedColorCount": drift["totalHardcodedColors"],
            "inlineStyleCount": drift["totalInlineStyles"],
        },
    }

    md_text = render_markdown_report(report)

    if args.out_json:
        p_json = Path(args.out_json).resolve()
        p_json.parent.mkdir(parents=True, exist_ok=True)
        p_json.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    if args.out_md:
        p_md = Path(args.out_md).resolve()
        p_md.parent.mkdir(parents=True, exist_ok=True)
        p_md.write_text(md_text, encoding="utf-8")

    if args.out_json or args.out_md:
        s = report["summary"]
        print(
            f"Scanned {report['scannedFiles']} file(s) in {root.name}: "
            f"tokens={s['cssTokenCount']} | tokenConflicts={s['tokenConflictCount']} | "
            f"docConflicts={s['docConflictCount']} | hardcodedColors={s['hardcodedColorCount']} | "
            f"inlineStyles={s['inlineStyleCount']}"
        )
        if args.out_json:
            print(f"  JSON -> {Path(args.out_json).resolve()}")
        if args.out_md:
            print(f"  MD   -> {Path(args.out_md).resolve()}")
    else:
        print(json.dumps(report, indent=2, ensure_ascii=False))

    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"scan_tokens error: {exc}", file=sys.stderr)
        sys.exit(1)
