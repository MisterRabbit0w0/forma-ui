#!/usr/bin/env python3
"""
curate_assets.py — Zero-dependency open-license media search, offline contact sheet
generator, verified downloader, and SOURCES.md attribution recorder for Forma UI.

Python 3.9+ stdlib only.
"""
from __future__ import annotations

import argparse
import datetime as _dt
import hashlib
import html as _html
import json
import re
import struct
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

USER_AGENT = "FormaUI-AssetCurator/1.0 (https://github.com/forma-ui; open-license-media-tool)"
DEFAULT_TIMEOUT = 12
CACHE_FILENAME = ".curate-cache.json"
CONTACT_SHEET_FILENAME = "contact-sheet.html"
SOURCES_FILENAME = "SOURCES.md"

KIND_SOURCES = {
    "all": ("wikimedia", "artic", "met", "nasa", "polyhaven"),
    "photo": ("wikimedia", "nasa"),
    "art": ("artic", "met", "wikimedia"),
    "texture": ("polyhaven", "wikimedia"),
    "science": ("nasa", "wikimedia"),
}


def strip_html_tags(text: str) -> str:
    if not text:
        return ""
    no_tags = re.sub(r"<[^>]+>", " ", text)
    return re.sub(r"\s+", " ", _html.unescape(no_tags)).strip()


def slugify_filename(text: str, fallback: str = "asset") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "-", (text or "").strip()).strip("-._").lower()
    return (cleaned[:64] or fallback)


def classify_license(license_text: str, is_public_domain: bool = False) -> str:
    """
    Classify a media license into:
      - 'page': safe for direct page integration (CC0, Public Domain, CC-BY, CC-BY-SA)
      - 'reference': restricted/editorial/NC/ND/copyrighted (reference only, do not ship)
      - 'check': unknown or needs manual verification
    """
    if is_public_domain:
        return "page"
    raw = (license_text or "").strip().lower()
    if not raw:
        return "check"

    # Explicitly restricted / non-commercial / no-derivatives / copyrighted
    restricted_patterns = [
        r"\ball\s+rights\s+reserved\b",
        r"\bcopyright(?:ed)?\b",
        r"\bfair\s+use\b",
        r"\beditorial\s+only\b",
        r"\brestricted\b",
        r"\bcc[\s-]*by[\s-]*nc\b",
        r"\bcc[\s-]*by[\s-]*nd\b",
        r"\bnon[\s-]*commercial\b",
        r"\bno[\s-]*deriv",
    ]
    for pat in restricted_patterns:
        if re.search(pat, raw):
            return "reference"

    # Open permissive licenses safe for page integration (with attribution where required)
    permissive_patterns = [
        r"\bcc0\b",
        r"\bcc[\s-]*zero\b",
        r"\bpublic\s+domain\b",
        r"\bpd[\s-]*us\b",
        r"\bpd[\s-]*old\b",
        r"\bpd[\s-]*art\b",
        r"\bpdm\b",
        r"\bnasa\b",
        r"\bcc[\s-]*by(?:[\s-]*sa)?(?:\s*[\d.]+)?\b",
        r"\bcreative\s+commons\s+attribution\b",
        r"\bmit\b",
        r"\bunsplash\b",
    ]
    for pat in permissive_patterns:
        if re.search(pat, raw):
            return "page"

    return "check"


def detect_image_format(data: bytes) -> Optional[Tuple[str, str]]:
    """
    Validate magic bytes of downloaded media and return (format_name, file_ext),
    or None if invalid/non-image.
    """
    if not data or len(data) < 8:
        return None
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return ("png", ".png")
    if data[:3] == b"\xff\xd8\xff":
        return ("jpeg", ".jpg")
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return ("gif", ".gif")
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ("webp", ".webp")

    # SVG XML check (strip UTF-8 BOM + leading whitespace)
    head = data[:512].lstrip(b"\xef\xbb\xbf \t\r\n").lower()
    if (head.startswith(b"<svg") or head.startswith(b"<?xml")) and b"<svg" in data[:2048].lower():
        return ("svg", ".svg")

    return None


def detect_image_dimensions(data: bytes) -> Tuple[Optional[int], Optional[int]]:
    """Extract (width, height) from PNG, GIF, JPEG, WebP, or SVG using Python stdlib only."""
    fmt_info = detect_image_format(data)
    if not fmt_info:
        return (None, None)
    fmt, _ = fmt_info

    try:
        if fmt == "png" and len(data) >= 24:
            w, h = struct.unpack(">II", data[16:24])
            return (int(w), int(h))

        if fmt == "gif" and len(data) >= 10:
            w, h = struct.unpack("<HH", data[6:10])
            return (int(w), int(h))

        if fmt == "jpeg":
            i = 2
            n = len(data)
            while i < n:
                while i < n and data[i] == 0xFF:
                    i += 1
                if i >= n:
                    break
                marker = data[i]
                i += 1
                if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                    continue
                if i + 2 > n:
                    break
                seg_len = struct.unpack(">H", data[i : i + 2])[0]
                if marker in (0xC0, 0xC1, 0xC2, 0xC3) and i + 7 <= n:
                    h, w = struct.unpack(">HH", data[i + 3 : i + 7])
                    return (int(w), int(h))
                if seg_len < 2:
                    break
                i += seg_len

        if fmt == "webp" and len(data) >= 30:
            chunk = data[12:16]
            if chunk == b"VP8X" and len(data) >= 30:
                w = 1 + int.from_bytes(data[24:27], "little")
                h = 1 + int.from_bytes(data[27:30], "little")
                return (w, h)
            if chunk == b"VP8 " and len(data) >= 30:
                w, h = struct.unpack("<HH", data[26:30])
                return (w & 0x3FFF, h & 0x3FFF)
            if chunk == b"VP8L" and len(data) >= 25:
                bits = struct.unpack("<I", data[21:25])[0]
                w = (bits & 0x3FFF) + 1
                h = ((bits >> 14) & 0x3FFF) + 1
                return (w, h)

        if fmt == "svg":
            snippet = data[:2048].decode("utf-8", errors="ignore")
            wm = re.search(r'\bwidth\s*=\s*["\'](\d+(?:\.\d+)?)', snippet)
            hm = re.search(r'\bheight\s*=\s*["\'](\d+(?:\.\d+)?)', snippet)
            if wm and hm:
                return (int(float(wm.group(1))), int(float(hm.group(1))))
            vb = re.search(
                r'\bviewBox\s*=\s*["\'][\d.\-]+\s+[\d.\-]+\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)',
                snippet,
                re.IGNORECASE,
            )
            if vb:
                return (int(float(vb.group(1))), int(float(vb.group(2))))
    except Exception:
        return (None, None)

    return (None, None)


def http_get_json(url: str, timeout: int = DEFAULT_TIMEOUT) -> Any:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"))


def http_get_bytes(url: str, timeout: int = DEFAULT_TIMEOUT) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept": "image/*,*/*;q=0.8",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


# ---------------------------------------------------------------------------
# Open-license source adapters
# ---------------------------------------------------------------------------

def search_wikimedia(query: str, limit: int) -> List[Dict[str, Any]]:
    params = urllib.parse.urlencode(
        {
            "action": "query",
            "generator": "search",
            "gsrnamespace": "6",
            "gsrsearch": query,
            "gsrlimit": str(max(1, min(limit, 20))),
            "prop": "imageinfo",
            "iiprop": "url|size|extmetadata|mime",
            "iiurlwidth": "640",
            "format": "json",
        }
    )
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    data = http_get_json(url)
    pages = (data.get("query") or {}).get("pages") or {}
    results: List[Dict[str, Any]] = []
    idx = 0
    for _, page in sorted(pages.items(), key=lambda kv: kv[1].get("index", 999)):
        info_list = page.get("imageinfo") or []
        if not info_list:
            continue
        info = info_list[0]
        mime = str(info.get("mime") or "")
        if not mime.startswith("image/"):
            continue
        meta = info.get("extmetadata") or {}
        lic_short = strip_html_tags(str((meta.get("LicenseShortName") or {}).get("value") or ""))
        artist = strip_html_tags(str((meta.get("Artist") or {}).get("value") or ""))
        title = str(page.get("title") or "").replace("File:", "").strip()
        idx += 1
        results.append(
            {
                "id": f"W{idx}",
                "source": "Wikimedia Commons",
                "title": title,
                "author": artist or "Wikimedia Commons contributor",
                "license": lic_short or "Unknown",
                "use": classify_license(lic_short),
                "width": info.get("width"),
                "height": info.get("height"),
                "url": info.get("url") or "",
                "thumbUrl": info.get("thumburl") or info.get("url") or "",
                "pageUrl": info.get("descriptionurl") or "",
            }
        )
        if len(results) >= limit:
            break
    return results


def search_artic(query: str, limit: int) -> List[Dict[str, Any]]:
    params = urllib.parse.urlencode(
        {
            "q": query,
            "limit": str(max(1, min(limit * 2, 20))),
            "fields": "id,title,artist_display,date_display,image_id,is_public_domain,thumbnail",
        }
    )
    url = f"https://api.artic.edu/api/v1/artworks/search?{params}"
    data = http_get_json(url)
    rows = data.get("data") or []
    iiif_base = ((data.get("config") or {}).get("iiif_url") or "https://www.artic.edu/iiif/2").rstrip("/")
    results: List[Dict[str, Any]] = []
    idx = 0
    for row in rows:
        img_id = row.get("image_id")
        if not img_id:
            continue
        is_pd = bool(row.get("is_public_domain"))
        lic = "CC0 Public Domain" if is_pd else "Rights Check Required"
        thumb_meta = row.get("thumbnail") or {}
        idx += 1
        results.append(
            {
                "id": f"A{idx}",
                "source": "Art Institute of Chicago",
                "title": str(row.get("title") or f"Artwork {row.get('id')}").strip(),
                "author": str(row.get("artist_display") or "Unknown artist").splitlines()[0].strip(),
                "license": lic,
                "use": classify_license(lic, is_public_domain=is_pd),
                "width": thumb_meta.get("width"),
                "height": thumb_meta.get("height"),
                "url": f"{iiif_base}/{img_id}/full/1600,/0/default.jpg",
                "thumbUrl": f"{iiif_base}/{img_id}/full/600,/0/default.jpg",
                "pageUrl": f"https://www.artic.edu/artworks/{row.get('id')}",
            }
        )
        if len(results) >= limit:
            break
    return results


def search_met(query: str, limit: int) -> List[Dict[str, Any]]:
    params = urllib.parse.urlencode(
        {"hasImages": "true", "isPublicDomain": "true", "q": query}
    )
    search_url = f"https://collectionapi.metmuseum.org/public/collection/v1/search?{params}"
    data = http_get_json(search_url)
    obj_ids = (data.get("objectIDs") or [])[: max(1, min(limit, 5))]
    results: List[Dict[str, Any]] = []
    idx = 0
    for oid in obj_ids:
        try:
            obj = http_get_json(
                f"https://collectionapi.metmuseum.org/public/collection/v1/objects/{oid}",
                timeout=8,
            )
        except Exception:
            continue
        primary = obj.get("primaryImage") or obj.get("primaryImageSmall")
        if not primary:
            continue
        is_pd = bool(obj.get("isPublicDomain"))
        lic = "CC0 Public Domain (Met Open Access)" if is_pd else "Met Museum Rights Check"
        idx += 1
        results.append(
            {
                "id": f"M{idx}",
                "source": "Met Museum Open Access",
                "title": str(obj.get("title") or f"Met Object {oid}").strip(),
                "author": str(obj.get("artistDisplayName") or obj.get("culture") or "Unknown").strip(),
                "license": lic,
                "use": classify_license(lic, is_public_domain=is_pd),
                "width": None,
                "height": None,
                "url": primary,
                "thumbUrl": obj.get("primaryImageSmall") or primary,
                "pageUrl": obj.get("objectURL") or "",
            }
        )
        if len(results) >= limit:
            break
    return results


def search_nasa(query: str, limit: int) -> List[Dict[str, Any]]:
    params = urllib.parse.urlencode(
        {"q": query, "media_type": "image", "page_size": str(max(1, min(limit, 20)))}
    )
    url = f"https://images-api.nasa.gov/search?{params}"
    data = http_get_json(url)
    items = ((data.get("collection") or {}).get("items")) or []
    results: List[Dict[str, Any]] = []
    idx = 0
    for entry in items:
        meta_list = entry.get("data") or []
        links = entry.get("links") or []
        if not meta_list or not links:
            continue
        meta = meta_list[0]
        thumb = ""
        for lnk in links:
            if lnk.get("render") == "image" or lnk.get("rel") == "preview":
                thumb = lnk.get("href") or ""
                break
        if not thumb:
            continue
        idx += 1
        nasa_id = meta.get("nasa_id") or f"nasa-{idx}"
        results.append(
            {
                "id": f"N{idx}",
                "source": "NASA Images",
                "title": str(meta.get("title") or nasa_id).strip(),
                "author": str(meta.get("photographer") or meta.get("center") or "NASA").strip(),
                "license": "NASA Public Domain",
                "use": classify_license("NASA Public Domain", is_public_domain=True),
                "width": None,
                "height": None,
                "url": thumb,
                "thumbUrl": thumb,
                "pageUrl": f"https://images.nasa.gov/details/{urllib.parse.quote(str(nasa_id))}",
            }
        )
        if len(results) >= limit:
            break
    return results


def search_polyhaven(query: str, limit: int) -> List[Dict[str, Any]]:
    url = "https://api.polyhaven.com/assets?t=textures"
    data = http_get_json(url)
    if not isinstance(data, dict):
        return []
    tokens = [t for t in re.split(r"\s+", query.strip().lower()) if t]
    scored: List[Tuple[int, str, Dict[str, Any]]] = []
    for slug, info in data.items():
        if not isinstance(info, dict):
            continue
        haystack = " ".join(
            [
                slug,
                str(info.get("name") or ""),
                " ".join(str(x) for x in (info.get("categories") or [])),
                " ".join(str(x) for x in (info.get("tags") or [])),
            ]
        ).lower()
        score = sum(1 for tok in tokens if tok in haystack)
        if score > 0:
            scored.append((score, slug, info))
    scored.sort(key=lambda x: (-x[0], x[1]))
    results: List[Dict[str, Any]] = []
    for idx, (_, slug, info) in enumerate(scored[:limit], start=1):
        thumb = f"https://cdn.polyhaven.com/asset_img/thumbs/{slug}.png?width=640"
        primary = f"https://cdn.polyhaven.com/asset_img/primary/{slug}.png?height=1080"
        authors = info.get("authors")
        author_str = ", ".join(authors.keys()) if isinstance(authors, dict) else "Poly Haven"
        results.append(
            {
                "id": f"P{idx}",
                "source": "Poly Haven",
                "title": str(info.get("name") or slug).strip(),
                "author": author_str or "Poly Haven",
                "license": "CC0 1.0",
                "use": classify_license("CC0 1.0", is_public_domain=True),
                "width": None,
                "height": None,
                "url": primary,
                "thumbUrl": thumb,
                "pageUrl": f"https://polyhaven.com/a/{slug}",
            }
        )
    return results


ADAPTERS = {
    "wikimedia": search_wikimedia,
    "artic": search_artic,
    "met": search_met,
    "nasa": search_nasa,
    "polyhaven": search_polyhaven,
}


# ---------------------------------------------------------------------------
# Cache, Contact Sheet & SOURCES.md
# ---------------------------------------------------------------------------

def save_cache(
    target_dir: Path,
    items: List[Dict[str, Any]],
    query: str = "",
    kind: str = "all",
) -> Path:
    target_dir.mkdir(parents=True, exist_ok=True)
    cache_path = target_dir / CACHE_FILENAME
    payload = {
        "updatedAt": _dt.datetime.now(_dt.timezone.utc).isoformat(),
        "query": query,
        "kind": kind,
        "items": {item["id"]: item for item in items},
        "order": [item["id"] for item in items],
    }
    cache_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    return cache_path


def load_cache(target_dir: Path) -> Dict[str, Any]:
    cache_path = target_dir / CACHE_FILENAME
    if not cache_path.is_file():
        return {"items": {}, "order": [], "query": ""}
    data = json.loads(cache_path.read_text(encoding="utf-8"))
    if not isinstance(data, dict):
        return {"items": {}, "order": [], "query": ""}
    return data


def generate_contact_sheet(
    items: List[Dict[str, Any]],
    query: str,
    out_path: Path,
) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    cards_html: List[str] = []
    for it in items:
        cid = _html.escape(str(it.get("id", "")))
        title = _html.escape(str(it.get("title", "Untitled")))
        source = _html.escape(str(it.get("source", "")))
        author = _html.escape(str(it.get("author", "")))
        lic = _html.escape(str(it.get("license", "Unknown")))
        use_tier = _html.escape(str(it.get("use", "check")))
        thumb = _html.escape(str(it.get("thumbUrl") or it.get("url") or ""))
        page_url = _html.escape(str(it.get("pageUrl") or it.get("url") or ""))
        w = it.get("width")
        h = it.get("height")
        dims = f"{w}×{h}" if w and h else "dimensions on fetch"

        cards_html.append(
            f"""      <article class="card" data-use="{use_tier}">
        <div class="thumb-wrap">
          <img src="{thumb}" alt="{title}" loading="lazy" />
        </div>
        <div class="meta">
          <div class="row">
            <span class="id-code">{cid}</span>
            <span class="use-tag use-{use_tier}">use: {use_tier}</span>
          </div>
          <h2>{title}</h2>
          <p class="sub">{source} · {author}</p>
          <p class="detail">{dims} · {lic}</p>
          <div class="links">
            <a href="{page_url}" target="_blank" rel="noopener noreferrer">Source Record</a>
            <code>fetch {cid}</code>
          </div>
        </div>
      </article>"""
        )

    esc_q = _html.escape(query)
    body_cards = "\n".join(cards_html) if cards_html else '<p class="empty">No results matched this query.</p>'

    html_doc = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Asset Contact Sheet — {esc_q}</title>
  <style>
    :root {{
      --bg: #f6f5f1;
      --surface: #ffffff;
      --ink: #17171a;
      --muted: #5a5b63;
      --border: #dad7ce;
      --ok: #166534;
      --warn: #9a3412;
      --ref: #6b21a8;
    }}
    *, *::before, *::after {{ box-sizing: border-box; }}
    body {{
      margin: 0;
      padding: 24px;
      background: var(--bg);
      color: var(--ink);
      font: 14px/1.5 -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif;
    }}
    header {{
      max-width: 1320px;
      margin: 0 auto 20px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 8px 16px;
    }}
    h1 {{ margin: 0; font-size: 20px; font-weight: 600; }}
    .summary {{ margin: 0; color: var(--muted); font-size: 13px; }}
    .grid {{
      max-width: 1320px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
      gap: 16px;
    }}
    .card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      overflow: hidden;
      display: flex;
      flex-direction: column;
    }}
    .thumb-wrap {{
      aspect-ratio: 4 / 3;
      background: #e9e7df;
      overflow: hidden;
    }}
    .thumb-wrap img {{
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }}
    .meta {{
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }}
    .row {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 12px;
    }}
    .id-code {{ font-weight: 700; color: var(--ink); }}
    .use-tag {{ padding: 1px 6px; border: 1px solid var(--border); border-radius: 3px; }}
    .use-page {{ color: var(--ok); border-color: #bbf7d0; }}
    .use-check {{ color: var(--warn); border-color: #fed7aa; }}
    .use-reference {{ color: var(--ref); border-color: #e9d5ff; }}
    .meta h2 {{ margin: 0; font-size: 14px; font-weight: 600; line-height: 1.35; }}
    .sub, .detail {{ margin: 0; font-size: 12px; color: var(--muted); }}
    .links {{
      margin-top: auto;
      padding-top: 8px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
    }}
    a {{ color: var(--ink); }}
    code {{
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: var(--bg);
      padding: 2px 6px;
      border-radius: 3px;
      font-size: 12px;
    }}
  </style>
</head>
<body>
  <header>
    <h1>Forma UI Asset Contact Sheet — &ldquo;{esc_q}&rdquo;</h1>
    <p class="summary">{len(items)} result(s) cached · Fetch with <code>python3 curate_assets.py fetch &lt;ID&gt;</code></p>
  </header>
  <main class="grid">
{body_cards}
  </main>
</body>
</html>
"""
    out_path.write_text(html_doc, encoding="utf-8")
    return out_path


def append_sources_md(sources_path: Path, record: Dict[str, Any]) -> Path:
    """Append a structured Markdown attribution record to SOURCES.md."""
    sources_path.parent.mkdir(parents=True, exist_ok=True)
    if not sources_path.exists():
        header = (
            "# Media Asset Sources & Attribution\n\n"
            "Generated by `forma-ui/scripts/curate_assets.py`. Verify license tiers before shipping.\n\n"
        )
        sources_path.write_text(header, encoding="utf-8")

    w = record.get("width")
    h = record.get("height")
    dims = f"{w}x{h}" if w and h else "unknown"
    date_str = record.get("fetchedAt") or _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%d")

    lines = [
        f"## `{record['filename']}`",
        f"- **ID / Source:** {record.get('id', 'direct')} ({record.get('source', 'Direct URL')})",
        f"- **Title:** {record.get('title', record['filename'])}",
        f"- **Author / Attribution:** {record.get('author', 'Unknown')}",
        f"- **License:** {record.get('license', 'Unknown')} (`use: {record.get('use', 'check')}`)",
        f"- **Dimensions / Format:** {dims} ({record.get('format', 'unknown')}, {record.get('bytes', 0)} bytes)",
        f"- **SHA-256:** `{record.get('sha256', '')}`",
        f"- **Source URL:** {record.get('url', '')}",
        f"- **Fetched:** {date_str}",
    ]
    if record.get("pageUrl"):
        lines.append(f"- **Record Page:** {record['pageUrl']}")
    if record.get("note"):
        lines.append(f"- **Note:** {record['note']}")
    lines.append("")

    with sources_path.open("a", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    return sources_path


# ---------------------------------------------------------------------------
# Subcommand handlers
# ---------------------------------------------------------------------------

def cmd_search(args: argparse.Namespace) -> int:
    out_dir = Path(args.dir).resolve()
    providers = KIND_SOURCES.get(args.kind, KIND_SOURCES["all"])
    dry_run = bool(getattr(args, "dry_run", False) or getattr(args, "global_dry_run", False))

    if dry_run:
        print(
            json.dumps(
                {
                    "mode": "search",
                    "dryRun": True,
                    "query": args.query,
                    "kind": args.kind,
                    "limit": args.limit,
                    "providers": list(providers),
                    "dir": str(out_dir),
                    "cachePath": str(out_dir / CACHE_FILENAME),
                    "contactSheetPath": str(out_dir / CONTACT_SHEET_FILENAME),
                },
                indent=2,
            )
        )
        return 0

    per_provider = max(2, (args.limit + len(providers) - 1) // len(providers))
    collected: List[Dict[str, Any]] = []
    errors: List[str] = []

    for pname in providers:
        fn = ADAPTERS[pname]
        try:
            batch = fn(args.query, per_provider)
            collected.extend(batch)
        except Exception as exc:
            errors.append(f"{pname}: {exc}")

    # Trim while keeping diverse sources (round-robin or capped cleanly)
    collected = collected[: args.limit]
    cache_path = save_cache(out_dir, collected, query=args.query, kind=args.kind)
    sheet_path = generate_contact_sheet(collected, args.query, out_dir / CONTACT_SHEET_FILENAME)

    print(f"Found {len(collected)} asset(s) for '{args.query}' (kind={args.kind})")
    print(f"  Cache         -> {cache_path}")
    print(f"  Contact sheet -> {sheet_path}")
    for item in collected:
        dims = f"{item['width']}x{item['height']}" if item.get("width") and item.get("height") else "?"
        print(
            f"  [{item['id']}] ({item['use']}) {item['title'][:56]} | "
            f"{item['source']} | {item['license']} | {dims}"
        )
    if errors:
        for err in errors:
            print(f"  WARN: {err}", file=sys.stderr)
    return 0


def parse_fetch_targets(raw_targets: List[str]) -> List[str]:
    targets: List[str] = []
    for raw in raw_targets:
        if re.match(r"^https?://", raw.strip(), re.IGNORECASE):
            targets.append(raw.strip())
        else:
            for part in raw.split(","):
                p = part.strip()
                if p:
                    targets.append(p)
    return targets


def fetch_single_asset(
    target: str,
    cache_items: Dict[str, Any],
    out_dir: Path,
    note: str = "",
) -> Dict[str, Any]:
    is_direct_url = bool(re.match(r"^https?://", target, re.IGNORECASE))
    if is_direct_url:
        meta = {
            "id": "URL",
            "source": "Direct URL",
            "title": Path(urllib.parse.urlparse(target).path).stem or "downloaded-asset",
            "author": "See source URL",
            "license": "Unknown (direct URL)",
            "use": "check",
            "url": target,
            "pageUrl": "",
        }
    else:
        meta = cache_items.get(target) or cache_items.get(target.upper())
        if not meta:
            raise KeyError(
                f"Asset ID '{target}' not found in {out_dir / CACHE_FILENAME}. Run 'search' first or pass a direct URL."
            )

    url = str(meta.get("url") or "").strip()
    if not url:
        raise ValueError(f"Asset '{target}' has no downloadable URL.")

    data = http_get_bytes(url)
    if not data:
        raise ValueError(f"Downloaded 0 bytes from {url}")

    fmt_info = detect_image_format(data)
    if not fmt_info:
        raise ValueError(
            f"Downloaded payload from {url} failed image magic-byte validation (not PNG/JPEG/WebP/GIF/SVG)."
        )
    fmt_name, ext = fmt_info
    width, height = detect_image_dimensions(data)
    sha256_hex = hashlib.sha256(data).hexdigest()

    out_dir.mkdir(parents=True, exist_ok=True)
    stem_base = slugify_filename(f"{meta['id']}-{meta.get('title', 'asset')}", fallback="asset")
    filename = f"{stem_base}{ext}"
    dest = out_dir / filename
    dest.write_bytes(data)

    record = {
        "filename": filename,
        "path": str(dest),
        "id": meta.get("id", "URL"),
        "source": meta.get("source", "Direct URL"),
        "title": meta.get("title", filename),
        "author": meta.get("author", "Unknown"),
        "license": meta.get("license", "Unknown"),
        "use": meta.get("use", "check"),
        "format": fmt_name,
        "width": width,
        "height": height,
        "bytes": len(data),
        "sha256": sha256_hex,
        "url": url,
        "pageUrl": meta.get("pageUrl", ""),
        "note": note,
        "fetchedAt": _dt.datetime.now(_dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }
    append_sources_md(out_dir / SOURCES_FILENAME, record)
    return record


def cmd_fetch(args: argparse.Namespace) -> int:
    out_dir = Path(args.dir).resolve()
    targets = parse_fetch_targets(args.targets)
    if not targets:
        raise ValueError("Provide at least one cached ID (e.g. W1,A1) or http(s):// URL to fetch.")

    cache = load_cache(out_dir)
    cache_items = cache.get("items") or {}
    dry_run = bool(getattr(args, "dry_run", False) or getattr(args, "global_dry_run", False))

    if dry_run:
        plan = []
        for t in targets:
            if re.match(r"^https?://", t, re.IGNORECASE):
                plan.append({"target": t, "resolved": "direct-url", "url": t})
            else:
                found = cache_items.get(t) or cache_items.get(t.upper())
                plan.append(
                    {
                        "target": t,
                        "resolved": "cached" if found else "not-in-cache",
                        "url": found.get("url") if found else None,
                    }
                )
        print(
            json.dumps(
                {
                    "mode": "fetch",
                    "dryRun": True,
                    "dir": str(out_dir),
                    "note": args.note or "",
                    "sourcesPath": str(out_dir / SOURCES_FILENAME),
                    "targets": plan,
                },
                indent=2,
            )
        )
        return 0

    fetched: List[Dict[str, Any]] = []
    for t in targets:
        rec = fetch_single_asset(t, cache_items, out_dir, note=args.note or "")
        fetched.append(rec)
        dims = f"{rec['width']}x{rec['height']}" if rec["width"] and rec["height"] else "?"
        print(
            f"Fetched [{rec['id']}] -> {rec['path']} "
            f"({rec['format']}, {dims}, {rec['bytes']}B, sha256={rec['sha256'][:12]}..., use={rec['use']})"
        )

    print(f"Updated attribution log -> {out_dir / SOURCES_FILENAME}")
    return 0


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="curate_assets.py",
        description="Search open-license media APIs, build offline contact sheets, verify downloads, and log SOURCES.md.",
    )
    parser.add_argument(
        "--dry-run",
        dest="global_dry_run",
        action="store_true",
        help="Validate arguments and print plan without making network requests or writing files.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    p_search = sub.add_parser("search", help="Search open-license media sources and generate contact-sheet.html.")
    p_search.add_argument("query", help="Search keywords.")
    p_search.add_argument(
        "--kind",
        choices=["all", "photo", "art", "texture", "science"],
        default="all",
        help="Filter source providers by media kind (default: all).",
    )
    p_search.add_argument(
        "--limit",
        type=int,
        default=8,
        help="Maximum total results to cache and show (default: 8).",
    )
    p_search.add_argument(
        "--dir",
        default=".forma-ui/assets",
        help="Directory for cache, contact-sheet.html, and downloaded assets (default: .forma-ui/assets).",
    )
    p_search.add_argument(
        "--dry-run",
        action="store_true",
        help="Print search plan without making network calls.",
    )

    p_fetch = sub.add_parser("fetch", help="Download cached asset ID(s) or direct URL(s), verify bytes, and log SOURCES.md.")
    p_fetch.add_argument(
        "targets",
        nargs="+",
        help="Comma/space-separated cached IDs (e.g. W1,A1) or direct http(s):// image URL(s).",
    )
    p_fetch.add_argument(
        "--dir",
        default=".forma-ui/assets",
        help="Directory containing .curate-cache.json and destination for downloads/SOURCES.md.",
    )
    p_fetch.add_argument(
        "--note",
        default="",
        help="Optional usage note recorded in SOURCES.md.",
    )
    p_fetch.add_argument(
        "--dry-run",
        action="store_true",
        help="Print fetch plan without downloading files.",
    )

    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    if args.command == "search":
        return cmd_search(args)
    if args.command == "fetch":
        return cmd_fetch(args)
    parser.error(f"Unknown command: {args.command}")
    return 2


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:
        print(f"curate_assets error: {exc}", file=sys.stderr)
        sys.exit(1)
