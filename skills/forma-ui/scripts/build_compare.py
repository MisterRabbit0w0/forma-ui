#!/usr/bin/env python3
"""
build_compare.py — Zero-dependency generator for a self-contained, offline
Forma UI direction comparison workbench HTML file.

Python 3.9+ stdlib only.
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import re
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"}
HTML_EXTS = {".html", ".htm"}


def detect_mime(path: Path) -> str:
    ext = path.suffix.lower()
    mapping = {
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".webp": "image/webp",
        ".gif": "image/gif",
        ".svg": "image/svg+xml",
        ".html": "text/html",
        ".htm": "text/html",
    }
    if ext in mapping:
        return mapping[ext]
    guessed, _ = mimetypes.guess_type(str(path))
    return guessed or "application/octet-stream"


def slug_id(raw: str, fallback: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "-", (raw or "").strip()).strip("-").lower()
    return cleaned or fallback


def is_url(value: str) -> bool:
    return bool(re.match(r"^https?://", value.strip(), re.IGNORECASE))


def load_candidate_payload(src: str, base_dir: Optional[Path] = None) -> Dict[str, Any]:
    """Resolve candidate source to embedded HTML string, base64 image data URI, or URL."""
    src_str = src.strip()
    if is_url(src_str):
        return {
            "kind": "url",
            "url": src_str,
            "sourceLabel": src_str,
        }

    candidate_path = Path(src_str)
    if not candidate_path.is_absolute() and base_dir is not None:
        resolved = (base_dir / candidate_path).resolve()
        if resolved.exists():
            candidate_path = resolved
        else:
            candidate_path = candidate_path.resolve()
    else:
        candidate_path = candidate_path.resolve()

    if not candidate_path.exists() or not candidate_path.is_file():
        raise FileNotFoundError(f"Candidate source file not found: {src}")

    ext = candidate_path.suffix.lower()
    if ext in HTML_EXTS:
        html_text = candidate_path.read_text(encoding="utf-8", errors="replace")
        return {
            "kind": "html",
            "html": html_text,
            "sourceLabel": candidate_path.name,
        }
    if ext in IMAGE_EXTS:
        raw_bytes = candidate_path.read_bytes()
        mime = detect_mime(candidate_path)
        b64 = base64.b64encode(raw_bytes).decode("ascii")
        return {
            "kind": "image",
            "dataUrl": f"data:{mime};base64,{b64}",
            "sourceLabel": candidate_path.name,
        }

    raise ValueError(f"Unsupported candidate file extension '{ext}' for {candidate_path}")


def normalize_axes(axes_raw: Any) -> Dict[str, str]:
    axes = axes_raw if isinstance(axes_raw, dict) else {}
    return {
        "layout": str(axes.get("layout", "") or "").strip(),
        "typography": str(axes.get("typography", "") or "").strip(),
        "palette": str(axes.get("palette", "") or "").strip(),
        "anchor": str(axes.get("anchor", "") or "").strip(),
    }


def compute_divergence_report(candidates: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Check 4-axis divergence gate across non-baseline candidates (max 1 shared axis)."""
    non_base = [c for c in candidates if not c.get("isBaseline")]
    overlaps: List[Dict[str, Any]] = []
    axis_keys = ["layout", "typography", "palette", "anchor"]

    for i in range(len(non_base)):
        for j in range(i + 1, len(non_base)):
            a = non_base[i]
            b = non_base[j]
            shared: List[str] = []
            for key in axis_keys:
                va = a["axes"].get(key, "").strip().lower()
                vb = b["axes"].get(key, "").strip().lower()
                if va and vb and va != "—" and va == vb:
                    shared.append(key)
            if len(shared) > 1:
                overlaps.append(
                    {
                        "aId": a["id"],
                        "aName": a["name"],
                        "bId": b["id"],
                        "bName": b["name"],
                        "sharedAxes": shared,
                    }
                )
    return {
        "passed": len(overlaps) == 0,
        "overlaps": overlaps,
        "checkedCount": len(non_base),
    }


def discover_from_dir(
    folder: Path,
    out_path: Optional[Path],
    baseline_path: Optional[Path] = None,
) -> Tuple[Optional[str], Optional[str], List[Dict[str, Any]]]:
    if not folder.exists() or not folder.is_dir():
        raise FileNotFoundError(f"Directory does not exist: {folder}")

    out_resolved = out_path.resolve() if out_path else None
    base_resolved = baseline_path.resolve() if baseline_path else None
    meta_title: Optional[str] = None
    meta_brief: Optional[str] = None
    candidates: List[Dict[str, Any]] = []
    seen_files: set[Path] = set()
    if base_resolved is not None:
        seen_files.add(base_resolved)

    meta_file = folder / "meta.json"
    if meta_file.exists() and meta_file.is_file():
        meta = json.loads(meta_file.read_text(encoding="utf-8"))
        if isinstance(meta, dict):
            meta_title = meta.get("title")
            meta_brief = meta.get("brief")
            directions = meta.get("directions") or meta.get("candidates") or []
            if isinstance(directions, list):
                for idx, entry in enumerate(directions):
                    if not isinstance(entry, dict):
                        continue
                    src = entry.get("path") or entry.get("src")
                    if not src:
                        continue
                    payload = load_candidate_payload(str(src), base_dir=folder)
                    if not is_url(str(src)):
                        p = (folder / str(src)).resolve()
                        if p.exists():
                            seen_files.add(p)
                    cid = str(entry.get("id") or f"{idx + 1:02d}")
                    name = str(entry.get("name") or Path(str(src)).stem.replace("-", " ").title())
                    candidates.append(
                        {
                            "id": cid,
                            "name": name,
                            "tagline": str(entry.get("tagline") or "").strip(),
                            "northStar": str(entry.get("northStar") or "").strip(),
                            "axes": normalize_axes(entry.get("axes")),
                            "notes": str(entry.get("notes") or "").strip(),
                            "isBaseline": False,
                            "payload": payload,
                        }
                    )

    # Auto-discover remaining .html / image files directly in folder
    allowed_exts = HTML_EXTS | IMAGE_EXTS
    discovered = sorted(
        [
            p
            for p in folder.iterdir()
            if p.is_file()
            and not p.name.startswith(".")
            and p.suffix.lower() in allowed_exts
            and p.resolve() not in seen_files
            and (out_resolved is None or p.resolve() != out_resolved)
            and p.name.lower() != "compare.html"
        ],
        key=lambda p: p.name.lower(),
    )

    for path_item in discovered:
        idx_num = len(candidates) + 1
        payload = load_candidate_payload(str(path_item), base_dir=folder)
        candidates.append(
            {
                "id": f"{idx_num:02d}",
                "name": path_item.stem.replace("-", " ").replace("_", " ").title(),
                "tagline": "",
                "northStar": "",
                "axes": normalize_axes({}),
                "notes": "",
                "isBaseline": False,
                "payload": payload,
            }
        )

    return meta_title, meta_brief, candidates


def parse_inline_candidates(raw_items: List[str]) -> List[Dict[str, Any]]:
    candidates: List[Dict[str, Any]] = []
    for idx, raw in enumerate(raw_items):
        try:
            obj = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid JSON in --candidate #{idx + 1}: {exc}") from exc
        if not isinstance(obj, dict):
            raise ValueError(f"--candidate #{idx + 1} must be a JSON object.")
        src = obj.get("src") or obj.get("path")
        if not src:
            raise ValueError(f"--candidate #{idx + 1} requires 'src' or 'path'.")
        payload = load_candidate_payload(str(src))
        cid = str(obj.get("id") or f"{idx + 1:02d}")
        name = str(obj.get("name") or Path(str(src)).stem.replace("-", " ").title())
        candidates.append(
            {
                "id": cid,
                "name": name,
                "tagline": str(obj.get("tagline") or "").strip(),
                "northStar": str(obj.get("northStar") or "").strip(),
                "axes": normalize_axes(obj.get("axes")),
                "notes": str(obj.get("notes") or "").strip(),
                "isBaseline": False,
                "payload": payload,
            }
        )
    return candidates


def safe_json_for_script(data: Any) -> str:
    """Serialize JSON safely for inline <script> embedding (escapes </script> and line separators)."""
    raw = json.dumps(data, ensure_ascii=False)
    return (
        raw.replace("</", "<\\/")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
    )


def render_workbench_html(
    title: str,
    brief: str,
    candidates: List[Dict[str, Any]],
    divergence: Dict[str, Any],
) -> str:
    data_blob = safe_json_for_script(
        {
            "title": title,
            "brief": brief,
            "candidates": candidates,
            "divergence": divergence,
        }
    )

    escaped_title = (
        title.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )

    return f"""<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>{escaped_title} — Forma UI Compare Workbench</title>
  <style>
    :root {{
      --bg: #f5f4f0;
      --surface: #ffffff;
      --surface-muted: #eceae3;
      --ink: #161618;
      --ink-muted: #57585f;
      --border: #d8d5cc;
      --border-strong: #b8b4a8;
      --accent: #161618;
      --accent-ink: #ffffff;
      --warn-bg: #fff3ec;
      --warn-border: #c2410c;
      --warn-ink: #9a3412;
      --ok-ink: #166534;
      --stage-bg: #e7e5de;
      --bezel: #222328;
      --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }}

    html[data-theme="dark"] {{
      --bg: #111215;
      --surface: #181a1f;
      --surface-muted: #20232a;
      --ink: #f2f2ef;
      --ink-muted: #9fa4b0;
      --border: #2b2f38;
      --border-strong: #434957;
      --accent: #f2f2ef;
      --accent-ink: #111215;
      --warn-bg: #2c160e;
      --warn-border: #ea580c;
      --warn-ink: #fdba74;
      --ok-ink: #86efac;
      --stage-bg: #0c0d10;
      --bezel: #30343e;
    }}

    *, *::before, *::after {{
      box-sizing: border-box;
    }}

    html, body {{
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      font-size: 14px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
      overflow-x: hidden;
    }}

    button {{
      font: inherit;
      color: inherit;
      background: transparent;
      border: 1px solid var(--border);
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }}

    button:focus-visible, [tabindex]:focus-visible {{
      outline: 2px solid var(--ink);
      outline-offset: 2px;
    }}

    .topbar {{
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 20px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 16px;
    }}

    .brand-group {{
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
      max-width: 560px;
    }}

    .brand-row {{
      display: flex;
      align-items: baseline;
      gap: 10px;
      flex-wrap: wrap;
    }}

    .eyebrow {{
      font-family: var(--font-mono);
      font-size: 12px;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--ink-muted);
    }}

    h1 {{
      margin: 0;
      font-size: 17px;
      font-weight: 600;
      letter-spacing: -0.015em;
      line-height: 1.25;
      color: var(--ink);
    }}

    .brief-line {{
      margin: 0;
      font-size: 13px;
      color: var(--ink-muted);
      line-height: 1.4;
      max-width: 68ch;
    }}

    .toolbar {{
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }}

    .seg-group {{
      display: inline-flex;
      border: 1px solid var(--border);
      border-radius: 6px;
      overflow: hidden;
      background: var(--surface-muted);
    }}

    .seg-btn {{
      border: 0;
      border-right: 1px solid var(--border);
      padding: 0 12px;
      min-height: 36px;
      font-size: 13px;
      font-weight: 500;
      color: var(--ink-muted);
      background: transparent;
      white-space: nowrap;
    }}

    .seg-btn:last-child {{
      border-right: 0;
    }}

    .seg-btn[aria-pressed="true"] {{
      background: var(--accent);
      color: var(--accent-ink);
    }}

    .tool-btn {{
      min-height: 36px;
      padding: 0 12px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      background: var(--surface);
      color: var(--ink);
      white-space: nowrap;
    }}

    .tool-btn:hover {{
      border-color: var(--border-strong);
      background: var(--surface-muted);
    }}

    .tool-btn.warn-btn {{
      border-color: var(--warn-border);
      background: var(--warn-bg);
      color: var(--warn-ink);
    }}

    .jump-bar {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding: 10px 20px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
    }}

    .jump-tabs {{
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
    }}

    .jump-tab {{
      min-height: 34px;
      padding: 0 11px;
      border-radius: 5px;
      font-size: 13px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink-muted);
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }}

    .jump-tab[aria-current="true"] {{
      border-color: var(--ink);
      color: var(--ink);
      font-weight: 600;
    }}

    .key-hint {{
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--ink-muted);
    }}

    .workspace {{
      padding: 20px;
      max-width: 1920px;
      margin: 0 auto;
    }}

    /* Compare Grid */
    .compare-grid {{
      display: grid;
      gap: 18px;
      grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
      align-items: start;
    }}

    .compare-grid.single-mode {{
      grid-template-columns: minmax(0, 1fr);
    }}

    .cand-col {{
      background: transparent;
      border-top: 2px solid var(--border-strong);
      display: flex;
      flex-direction: column;
      min-width: 0;
    }}

    .cand-col.is-active {{
      border-top-color: var(--ink);
    }}

    .cand-head {{
      padding: 14px 0 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }}

    .cand-title-row {{
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }}

    .cand-id-name {{
      display: flex;
      align-items: baseline;
      gap: 8px;
      min-width: 0;
    }}

    .cand-id {{
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--ink-muted);
    }}

    .cand-name {{
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: var(--ink);
      line-height: 1.3;
    }}

    .baseline-tag {{
      font-family: var(--font-mono);
      font-size: 12px;
      color: var(--ink-muted);
      border: 1px solid var(--border);
      padding: 1px 7px;
      border-radius: 4px;
    }}

    .cand-actions {{
      display: flex;
      align-items: center;
      gap: 6px;
    }}

    .select-btn {{
      min-height: 34px;
      padding: 0 12px;
      border-radius: 5px;
      font-size: 13px;
      font-weight: 500;
      background: var(--accent);
      color: var(--accent-ink);
      border-color: var(--accent);
      white-space: nowrap;
    }}

    .select-btn:hover {{
      opacity: 0.9;
    }}

    .inspect-btn {{
      min-height: 34px;
      padding: 0 10px;
      border-radius: 5px;
      font-size: 13px;
      background: var(--surface);
      color: var(--ink);
      white-space: nowrap;
    }}

    .cand-meta {{
      margin: 0;
      font-size: 13px;
      color: var(--ink-muted);
      line-height: 1.45;
    }}

    .axes-strip {{
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 4px 12px;
      padding-top: 6px;
      border-top: 1px solid var(--border);
      font-size: 12px;
    }}

    .axis-item {{
      display: flex;
      gap: 6px;
      min-width: 0;
    }}

    .axis-key {{
      font-family: var(--font-mono);
      color: var(--ink-muted);
      flex-shrink: 0;
    }}

    .axis-val {{
      color: var(--ink);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }}

    .stage-wrap {{
      background: var(--stage-bg);
      padding: 12px;
      display: flex;
      justify-content: center;
      align-items: flex-start;
      overflow: hidden;
      min-height: 260px;
    }}

    .viewport-shell {{
      position: relative;
      overflow: hidden;
      background: #ffffff;
    }}

    .viewport-shell.mobile-frame {{
      border: 8px solid var(--bezel);
      border-radius: 26px;
    }}

    .viewport-scaler {{
      transform-origin: top left;
      position: absolute;
      top: 0;
      left: 0;
    }}

    .viewport-scaler iframe {{
      display: block;
      border: 0;
      background: #ffffff;
    }}

    .viewport-img {{
      display: block;
      width: 100%;
      height: auto;
      max-width: 100%;
    }}

    .cand-foot {{
      padding: 10px 0;
      border-bottom: 1px solid var(--border);
      font-size: 12px;
      color: var(--ink-muted);
      display: flex;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }}

    /* Single Inspector Actual Size mode */
    .single-stage-scroll {{
      background: var(--stage-bg);
      padding: 20px;
      overflow-x: auto;
      display: flex;
      justify-content: center;
    }}

    /* Drawer for 4-Axis Divergence Matrix */
    .drawer-backdrop {{
      position: fixed;
      inset: 0;
      background: rgba(12, 13, 16, 0.45);
      z-index: 60;
      display: none;
      justify-content: flex-end;
    }}

    .drawer-backdrop[data-open="true"] {{
      display: flex;
    }}

    .drawer-panel {{
      width: min(760px, 100vw);
      max-width: 100%;
      height: 100%;
      background: var(--surface);
      border-left: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }}

    .drawer-head {{
      padding: 16px 20px;
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }}

    .drawer-head h2 {{
      margin: 0;
      font-size: 16px;
      font-weight: 600;
    }}

    .drawer-body {{
      padding: 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }}

    .gate-banner {{
      padding: 12px 14px;
      border: 1px solid var(--border);
      border-radius: 6px;
      font-size: 13px;
      background: var(--surface-muted);
    }}

    .gate-banner.has-overlap {{
      border-color: var(--warn-border);
      background: var(--warn-bg);
      color: var(--warn-ink);
    }}

    .gate-banner.is-pass {{
      color: var(--ok-ink);
    }}

    .matrix-wrap {{
      overflow-x: auto;
      border: 1px solid var(--border);
      border-radius: 6px;
    }}

    table.matrix {{
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }}

    table.matrix th, table.matrix td {{
      text-align: left;
      padding: 10px 12px;
      border-bottom: 1px solid var(--border);
      vertical-align: top;
    }}

    table.matrix th {{
      background: var(--surface-muted);
      font-weight: 600;
      font-size: 12px;
      font-family: var(--font-mono);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--ink-muted);
    }}

    table.matrix tr:last-child td {{
      border-bottom: 0;
    }}

    td.overlap-cell {{
      background: var(--warn-bg);
      color: var(--warn-ink);
      font-weight: 600;
    }}

    /* Handoff Dialog */
    .modal-backdrop {{
      position: fixed;
      inset: 0;
      background: rgba(12, 13, 16, 0.5);
      z-index: 70;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }}

    .modal-backdrop[data-open="true"] {{
      display: flex;
    }}

    .modal-box {{
      width: min(580px, 100%);
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      overflow: hidden;
    }}

    .modal-head {{
      padding: 14px 18px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
    }}

    .modal-head h2 {{
      margin: 0;
      font-size: 15px;
      font-weight: 600;
    }}

    .modal-body {{
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }}

    .handoff-text {{
      width: 100%;
      min-height: 150px;
      padding: 10px 12px;
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.5;
      color: var(--ink);
      background: var(--surface-muted);
      border: 1px solid var(--border);
      border-radius: 5px;
      resize: vertical;
    }}

    .toast {{
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 80;
      background: var(--ink);
      color: var(--bg);
      padding: 10px 16px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
      opacity: 0;
      pointer-events: none;
      transform: translateY(8px);
      transition: opacity 160ms ease, transform 160ms ease;
    }}

    .toast[data-visible="true"] {{
      opacity: 1;
      transform: translateY(0);
    }}

    @media (max-width: 960px) {{
      .compare-grid {{
        grid-template-columns: minmax(0, 1fr);
      }}
    }}

    @media (max-width: 640px) {{
      .topbar {{
        padding: 12px 14px;
      }}
      .jump-bar {{
        padding: 10px 14px;
      }}
      .workspace {{
        padding: 12px;
      }}
      .seg-btn, .tool-btn, .jump-tab, .select-btn, .inspect-btn {{
        min-height: 40px;
      }}
      .key-hint {{
        display: none;
      }}
      .axes-strip {{
        grid-template-columns: minmax(0, 1fr);
      }}
    }}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="brand-group">
      <div class="brand-row">
        <span class="eyebrow">Forma UI · Compare</span>
        <h1 id="wb-title"></h1>
      </div>
      <p class="brief-line" id="wb-brief"></p>
    </div>

    <div class="toolbar" role="toolbar" aria-label="Workbench controls">
      <div class="seg-group" role="group" aria-label="View mode">
        <button type="button" class="seg-btn" id="btn-mode-compare" aria-pressed="true">Compare Grid</button>
        <button type="button" class="seg-btn" id="btn-mode-single" aria-pressed="false">Single Inspector</button>
      </div>

      <div class="seg-group" role="group" aria-label="Viewport size">
        <button type="button" class="seg-btn" id="btn-vp-desktop" aria-pressed="true">Desktop 1280</button>
        <button type="button" class="seg-btn" id="btn-vp-mobile" aria-pressed="false">Mobile 390</button>
      </div>

      <button type="button" class="tool-btn" id="btn-matrix">4-Axis Matrix</button>
      <button type="button" class="tool-btn" id="btn-theme">Dark Chrome</button>
    </div>
  </header>

  <nav class="jump-bar" aria-label="Direction switcher">
    <div class="jump-tabs" id="jump-tabs"></div>
    <span class="key-hint">Keys: ←/→ cycle · 1-9 jump · C grid/single · M desktop/mobile · D matrix</span>
  </nav>

  <main class="workspace">
    <section class="compare-grid" id="compare-grid" aria-label="Candidate previews"></section>
  </main>

  <div class="drawer-backdrop" id="matrix-drawer" data-open="false" role="dialog" aria-modal="true" aria-labelledby="matrix-title">
    <div class="drawer-panel">
      <div class="drawer-head">
        <h2 id="matrix-title">4-Axis Divergence Matrix</h2>
        <button type="button" class="tool-btn" id="btn-close-matrix">Close</button>
      </div>
      <div class="drawer-body" id="matrix-body"></div>
    </div>
  </div>

  <div class="modal-backdrop" id="handoff-modal" data-open="false" role="dialog" aria-modal="true" aria-labelledby="handoff-title">
    <div class="modal-box">
      <div class="modal-head">
        <h2 id="handoff-title">Direction Handoff Prompt</h2>
        <button type="button" class="tool-btn" id="btn-close-handoff">Close</button>
      </div>
      <div class="modal-body">
        <p class="cand-meta" id="handoff-status">Paste this selection directly back to your agent:</p>
        <textarea class="handoff-text" id="handoff-textarea" readonly aria-label="Handoff prompt"></textarea>
        <div class="cand-actions">
          <button type="button" class="select-btn" id="btn-copy-again">Copy Prompt</button>
        </div>
      </div>
    </div>
  </div>

  <div class="toast" id="toast" role="status" aria-live="polite" data-visible="false"></div>

  <script>
    const WORKBENCH_DATA = {data_blob};

    const state = {{
      mode: 'compare', // 'compare' | 'single'
      viewport: 'desktop', // 'desktop' | 'mobile'
      activeIndex: 0,
      theme: 'light',
      matrixOpen: false,
    }};

    const els = {{
      title: document.getElementById('wb-title'),
      brief: document.getElementById('wb-brief'),
      grid: document.getElementById('compare-grid'),
      tabs: document.getElementById('jump-tabs'),
      btnCompare: document.getElementById('btn-mode-compare'),
      btnSingle: document.getElementById('btn-mode-single'),
      btnDesktop: document.getElementById('btn-vp-desktop'),
      btnMobile: document.getElementById('btn-vp-mobile'),
      btnMatrix: document.getElementById('btn-matrix'),
      btnTheme: document.getElementById('btn-theme'),
      drawer: document.getElementById('matrix-drawer'),
      drawerBody: document.getElementById('matrix-body'),
      btnCloseMatrix: document.getElementById('btn-close-matrix'),
      modal: document.getElementById('handoff-modal'),
      modalStatus: document.getElementById('handoff-status'),
      modalText: document.getElementById('handoff-textarea'),
      btnCloseModal: document.getElementById('btn-close-handoff'),
      btnCopyAgain: document.getElementById('btn-copy-again'),
      toast: document.getElementById('toast'),
    }};

    let toastTimer = null;
    function showToast(msg) {{
      els.toast.textContent = msg;
      els.toast.setAttribute('data-visible', 'true');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {{
        els.toast.setAttribute('data-visible', 'false');
      }}, 2600);
    }}

    function buildHandoffPrompt(cand) {{
      const lines = [
        'Selected Direction: ' + cand.id + ' · ' + cand.name,
      ];
      if (cand.northStar) lines.push('Design North Star: ' + cand.northStar);
      const ax = cand.axes || {{}};
      const axParts = [];
      if (ax.layout) axParts.push('Layout=' + ax.layout);
      if (ax.typography) axParts.push('Typography=' + ax.typography);
      if (ax.palette) axParts.push('Palette=' + ax.palette);
      if (ax.anchor) axParts.push('Anchor=' + ax.anchor);
      if (axParts.length) lines.push('4-Axis Signature: ' + axParts.join(' | '));
      if (cand.notes) lines.push('Notes: ' + cand.notes);
      lines.push('');
      lines.push('Proceed with this direction: implement the full desktop + mobile build, preserve its visual North Star, and run real-browser verification.');
      return lines.join('\\n');
    }}

    async function selectDirection(cand) {{
      const prompt = buildHandoffPrompt(cand);
      els.modalText.value = prompt;
      let copied = false;
      try {{
        if (navigator.clipboard && navigator.clipboard.writeText) {{
          await navigator.clipboard.writeText(prompt);
          copied = true;
        }}
      }} catch {{
        copied = false;
      }}

      if (copied) {{
        els.modalStatus.textContent = 'Copied handoff prompt for "' + cand.name + '" to clipboard.';
        showToast('Copied handoff prompt for ' + cand.name);
      }} else {{
        els.modalStatus.textContent = 'Clipboard blocked — copy the handoff prompt below:';
        els.modal.setAttribute('data-open', 'true');
        els.modalText.focus();
        els.modalText.select();
      }}
    }}

    function getViewportDims() {{
      return state.viewport === 'mobile'
        ? {{ w: 390, h: 780 }}
        : {{ w: 1280, h: 820 }};
    }}

    const stageScalers = [];

    function rescaleStages() {{
      const dims = getViewportDims();
      for (const entry of stageScalers) {{
        const availW = Math.max(180, entry.wrap.clientWidth - 28);
        const scale = state.mode === 'single'
          ? Math.min(1, availW / dims.w)
          : Math.min(1, availW / dims.w);
        const scaledW = Math.round(dims.w * scale);
        const scaledH = Math.round(dims.h * scale);

        entry.shell.style.width = scaledW + 'px';
        entry.shell.style.height = scaledH + 'px';
        entry.shell.classList.toggle('mobile-frame', state.viewport === 'mobile');

        entry.scaler.style.width = dims.w + 'px';
        entry.scaler.style.height = dims.h + 'px';
        entry.scaler.style.transform = 'scale(' + scale.toFixed(4) + ')';

        if (entry.iframe) {{
          entry.iframe.width = String(dims.w);
          entry.iframe.height = String(dims.h);
        }}
      }}
    }}

    function renderCard(cand, idx) {{
      const col = document.createElement('article');
      col.className = 'cand-col' + (idx === state.activeIndex ? ' is-active' : '');

      const head = document.createElement('div');
      head.className = 'cand-head';

      const titleRow = document.createElement('div');
      titleRow.className = 'cand-title-row';

      const idName = document.createElement('div');
      idName.className = 'cand-id-name';
      const idSpan = document.createElement('span');
      idSpan.className = 'cand-id';
      idSpan.textContent = cand.id;
      const nameH = document.createElement('h2');
      nameH.className = 'cand-name';
      nameH.textContent = cand.name;
      idName.append(idSpan, nameH);

      if (cand.isBaseline) {{
        const bTag = document.createElement('span');
        bTag.className = 'baseline-tag';
        bTag.textContent = 'Baseline';
        idName.appendChild(bTag);
      }}

      const actions = document.createElement('div');
      actions.className = 'cand-actions';

      if (state.mode === 'compare') {{
        const inspBtn = document.createElement('button');
        inspBtn.type = 'button';
        inspBtn.className = 'inspect-btn';
        inspBtn.textContent = 'Inspect';
        inspBtn.addEventListener('click', () => {{
          state.activeIndex = idx;
          state.mode = 'single';
          render();
        }});
        actions.appendChild(inspBtn);
      }}

      if (!cand.isBaseline) {{
        const selBtn = document.createElement('button');
        selBtn.type = 'button';
        selBtn.className = 'select-btn';
        selBtn.textContent = 'Select Direction';
        selBtn.addEventListener('click', () => selectDirection(cand));
        actions.appendChild(selBtn);
      }}

      titleRow.append(idName, actions);
      head.appendChild(titleRow);

      if (cand.tagline || cand.northStar) {{
        const meta = document.createElement('p');
        meta.className = 'cand-meta';
        meta.textContent = [cand.northStar, cand.tagline].filter(Boolean).join(' — ');
        head.appendChild(meta);
      }}

      const ax = cand.axes || {{}};
      if (ax.layout || ax.typography || ax.palette || ax.anchor) {{
        const strip = document.createElement('div');
        strip.className = 'axes-strip';
        const defs = [
          ['Layout', ax.layout || '—'],
          ['Type', ax.typography || '—'],
          ['Palette', ax.palette || '—'],
          ['Anchor', ax.anchor || '—'],
        ];
        for (const [k, v] of defs) {{
          const item = document.createElement('div');
          item.className = 'axis-item';
          const kEl = document.createElement('span');
          kEl.className = 'axis-key';
          kEl.textContent = k + ':';
          const vEl = document.createElement('span');
          vEl.className = 'axis-val';
          vEl.textContent = v;
          vEl.title = v;
          item.append(kEl, vEl);
          strip.appendChild(item);
        }}
        head.appendChild(strip);
      }}

      col.appendChild(head);

      const wrap = document.createElement('div');
      wrap.className = 'stage-wrap';

      const payload = cand.payload || {{}};
      if (payload.kind === 'image') {{
        const img = document.createElement('img');
        img.className = 'viewport-img';
        img.src = payload.dataUrl;
        img.alt = cand.name + ' preview';
        wrap.appendChild(img);
      }} else {{
        const shell = document.createElement('div');
        shell.className = 'viewport-shell';
        const scaler = document.createElement('div');
        scaler.className = 'viewport-scaler';
        const iframe = document.createElement('iframe');
        iframe.title = cand.name + ' live preview';
        iframe.setAttribute('sandbox', 'allow-scripts allow-forms allow-same-origin');
        if (payload.kind === 'html') {{
          iframe.srcdoc = payload.html;
        }} else if (payload.kind === 'url') {{
          iframe.src = payload.url;
        }}
        scaler.appendChild(iframe);
        shell.appendChild(scaler);
        wrap.appendChild(shell);
        stageScalers.push({{ wrap, shell, scaler, iframe }});
      }}

      col.appendChild(wrap);

      const foot = document.createElement('div');
      foot.className = 'cand-foot';
      const srcSpan = document.createElement('span');
      srcSpan.textContent = payload.sourceLabel || '';
      const noteSpan = document.createElement('span');
      noteSpan.textContent = cand.notes || '';
      foot.append(srcSpan, noteSpan);
      col.appendChild(foot);

      return col;
    }}

    function renderMatrix() {{
      const div = WORKBENCH_DATA.divergence || {{ passed: true, overlaps: [] }};
      const cands = WORKBENCH_DATA.candidates || [];
      els.drawerBody.innerHTML = '';

      const banner = document.createElement('div');
      banner.className = 'gate-banner ' + (div.passed ? 'is-pass' : 'has-overlap');
      if (div.passed) {{
        banner.textContent = '4-Axis Divergence Gate: PASS — every pair of directions shares at most 1 axis.';
      }} else {{
        const details = div.overlaps.map((o) =>
          o.aName + ' & ' + o.bName + ' share ' + o.sharedAxes.length + ' axes (' + o.sharedAxes.join(', ') + ')'
        ).join('; ');
        banner.textContent = '4-Axis Divergence Warning: ' + details + '. Replace color-swapped clones so pairs share <= 1 axis.';
      }}
      els.drawerBody.appendChild(banner);

      const overlapLookup = new Set();
      for (const o of div.overlaps || []) {{
        for (const ax of o.sharedAxes) {{
          overlapLookup.add(o.aId + ':' + ax);
          overlapLookup.add(o.bId + ':' + ax);
        }}
      }}

      const wrap = document.createElement('div');
      wrap.className = 'matrix-wrap';
      const table = document.createElement('table');
      table.className = 'matrix';
      const thead = document.createElement('thead');
      thead.innerHTML = '<tr><th>Direction</th><th>Layout</th><th>Typography</th><th>Palette</th><th>Visual Anchor</th></tr>';
      const tbody = document.createElement('tbody');

      for (const c of cands) {{
        const tr = document.createElement('tr');
        const tdName = document.createElement('td');
        tdName.textContent = c.id + ' · ' + c.name;
        tr.appendChild(tdName);
        for (const key of ['layout', 'typography', 'palette', 'anchor']) {{
          const td = document.createElement('td');
          td.textContent = (c.axes && c.axes[key]) ? c.axes[key] : '—';
          if (overlapLookup.has(c.id + ':' + key)) {{
            td.className = 'overlap-cell';
          }}
          tr.appendChild(td);
        }}
        tbody.appendChild(tr);
      }}
      table.append(thead, tbody);
      wrap.appendChild(table);
      els.drawerBody.appendChild(wrap);
    }}

    function render() {{
      const cands = WORKBENCH_DATA.candidates || [];
      els.title.textContent = WORKBENCH_DATA.title || 'Design Direction Compare';
      els.brief.textContent = WORKBENCH_DATA.brief || '';
      els.brief.style.display = WORKBENCH_DATA.brief ? 'block' : 'none';

      els.btnCompare.setAttribute('aria-pressed', String(state.mode === 'compare'));
      els.btnSingle.setAttribute('aria-pressed', String(state.mode === 'single'));
      els.btnDesktop.setAttribute('aria-pressed', String(state.viewport === 'desktop'));
      els.btnMobile.setAttribute('aria-pressed', String(state.viewport === 'mobile'));
      els.btnTheme.textContent = state.theme === 'dark' ? 'Light Chrome' : 'Dark Chrome';

      const hasOverlap = WORKBENCH_DATA.divergence && !WORKBENCH_DATA.divergence.passed;
      els.btnMatrix.classList.toggle('warn-btn', Boolean(hasOverlap));
      els.btnMatrix.textContent = hasOverlap ? '4-Axis Matrix (Overlap)' : '4-Axis Matrix';

      // Jump tabs
      els.tabs.innerHTML = '';
      cands.forEach((c, i) => {{
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'jump-tab';
        btn.setAttribute('aria-current', String(i === state.activeIndex));
        btn.textContent = c.id + ' · ' + c.name;
        btn.addEventListener('click', () => {{
          state.activeIndex = i;
          render();
        }});
        els.tabs.appendChild(btn);
      }});

      // Grid / Single view
      stageScalers.length = 0;
      els.grid.innerHTML = '';
      els.grid.classList.toggle('single-mode', state.mode === 'single');
      const cols = Math.min(3, Math.max(1, cands.length));
      els.grid.style.setProperty('--cols', String(cols));

      if (state.mode === 'single') {{
        const active = cands[state.activeIndex] || cands[0];
        if (active) {{
          els.grid.appendChild(renderCard(active, state.activeIndex));
        }}
      }} else {{
        cands.forEach((c, i) => {{
          els.grid.appendChild(renderCard(c, i));
        }});
      }}

      requestAnimationFrame(rescaleStages);
    }}

    els.btnCompare.addEventListener('click', () => {{ state.mode = 'compare'; render(); }});
    els.btnSingle.addEventListener('click', () => {{ state.mode = 'single'; render(); }});
    els.btnDesktop.addEventListener('click', () => {{ state.viewport = 'desktop'; render(); }});
    els.btnMobile.addEventListener('click', () => {{ state.viewport = 'mobile'; render(); }});
    els.btnTheme.addEventListener('click', () => {{
      state.theme = state.theme === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', state.theme);
      render();
    }});
    els.btnMatrix.addEventListener('click', () => {{
      renderMatrix();
      els.drawer.setAttribute('data-open', 'true');
    }});
    els.btnCloseMatrix.addEventListener('click', () => {{
      els.drawer.setAttribute('data-open', 'false');
    }});
    els.drawer.addEventListener('click', (e) => {{
      if (e.target === els.drawer) els.drawer.setAttribute('data-open', 'false');
    }});
    els.btnCloseModal.addEventListener('click', () => {{
      els.modal.setAttribute('data-open', 'false');
    }});
    els.modal.addEventListener('click', (e) => {{
      if (e.target === els.modal) els.modal.setAttribute('data-open', 'false');
    }});
    els.btnCopyAgain.addEventListener('click', async () => {{
      try {{
        await navigator.clipboard.writeText(els.modalText.value);
        showToast('Copied handoff prompt');
      }} catch {{
        els.modalText.focus();
        els.modalText.select();
        showToast('Press Cmd/Ctrl+C to copy');
      }}
    }});

    window.addEventListener('keydown', (e) => {{
      const tag = (e.target && e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const total = (WORKBENCH_DATA.candidates || []).length;
      if (e.key === 'Escape') {{
        els.drawer.setAttribute('data-open', 'false');
        els.modal.setAttribute('data-open', 'false');
      }} else if (e.key === 'ArrowRight' && total > 0) {{
        state.activeIndex = (state.activeIndex + 1) % total;
        render();
      }} else if (e.key === 'ArrowLeft' && total > 0) {{
        state.activeIndex = (state.activeIndex - 1 + total) % total;
        render();
      }} else if (e.key === 'c' || e.key === 'C') {{
        state.mode = state.mode === 'compare' ? 'single' : 'compare';
        render();
      }} else if (e.key === 'm' || e.key === 'M') {{
        state.viewport = state.viewport === 'desktop' ? 'mobile' : 'desktop';
        render();
      }} else if (e.key === 'd' || e.key === 'D') {{
        const open = els.drawer.getAttribute('data-open') === 'true';
        if (!open) renderMatrix();
        els.drawer.setAttribute('data-open', String(!open));
      }} else if (/^[1-9]$/.test(e.key)) {{
        const idx = Number(e.key) - 1;
        if (idx < total) {{
          state.activeIndex = idx;
          render();
        }}
      }}
    }});

    window.addEventListener('resize', rescaleStages);
    render();
  </script>
</body>
</html>
"""


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="build_compare.py",
        description="Build a self-contained offline HTML comparison workbench for Forma UI design directions.",
    )
    parser.add_argument(
        "--out",
        required=True,
        help="Destination path for the generated comparison HTML file.",
    )
    parser.add_argument(
        "--dir",
        dest="dir_path",
        help="Directory containing candidate .html/.png/.jpg/.webp files and optional meta.json.",
    )
    parser.add_argument(
        "--candidate",
        action="append",
        default=[],
        help="Repeatable JSON object: {id, name, src, northStar, axes, notes}.",
    )
    parser.add_argument(
        "--baseline",
        help="Optional baseline HTML/image path or URL pinned first as '00 · Current Baseline'.",
    )
    parser.add_argument(
        "--title",
        help="Workbench header title (overrides meta.json title).",
    )
    parser.add_argument(
        "--brief",
        help="One-line product/design brief displayed under the title.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate inputs and print summary JSON without writing output HTML.",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    if not args.dir_path and not args.candidate:
        parser.error("Provide --dir <folder> and/or one or more --candidate '<json>' flags.")

    out_path = Path(args.out).resolve()
    candidates: List[Dict[str, Any]] = []
    meta_title: Optional[str] = None
    meta_brief: Optional[str] = None

    baseline_resolved: Optional[Path] = None
    if args.baseline:
        if not is_url(args.baseline):
            baseline_resolved = Path(args.baseline).resolve()
        base_payload = load_candidate_payload(args.baseline)
        candidates.append(
            {
                "id": "00",
                "name": "Current Baseline",
                "tagline": "Existing baseline reference",
                "northStar": "Current state before renovation",
                "axes": normalize_axes({}),
                "notes": "Pinned baseline",
                "isBaseline": True,
                "payload": base_payload,
            }
        )

    if args.dir_path:
        m_title, m_brief, dir_cands = discover_from_dir(
            Path(args.dir_path), out_path, baseline_resolved
        )
        meta_title = m_title
        meta_brief = m_brief
        candidates.extend(dir_cands)

    if args.candidate:
        candidates.extend(parse_inline_candidates(args.candidate))

    if not candidates:
        raise ValueError("No valid candidates were discovered or provided.")

    final_title = args.title or meta_title or "Design Direction Comparison"
    final_brief = args.brief if args.brief is not None else (meta_brief or "")
    divergence = compute_divergence_report(candidates)

    if args.dry_run:
        summary = {
            "dryRun": True,
            "out": str(out_path),
            "title": final_title,
            "brief": final_brief,
            "candidateCount": len(candidates),
            "candidates": [
                {
                    "id": c["id"],
                    "name": c["name"],
                    "isBaseline": c["isBaseline"],
                    "kind": c["payload"]["kind"],
                    "source": c["payload"].get("sourceLabel", ""),
                    "axes": c["axes"],
                }
                for c in candidates
            ],
            "divergence": divergence,
        }
        print(json.dumps(summary, indent=2, ensure_ascii=False))
        return 0

    html = render_workbench_html(final_title, final_brief, candidates, divergence)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")

    status = "PASS" if divergence["passed"] else f"WARN ({len(divergence['overlaps'])} overlap(s))"
    print(
        f"Built comparison workbench -> {out_path} "
        f"({len(candidates)} candidate(s), 4-axis divergence: {status})"
    )
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"build_compare error: {exc}", file=sys.stderr)
        sys.exit(1)
