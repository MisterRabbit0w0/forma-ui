#!/usr/bin/env node
/**
 * fetch_assets.mjs — Zero-dependency asset sourcing & verification CLI for Forma UI.
 *
 * Supports BOTH local cached assets (--mode local / sprite) and verified direct web URL
 * referencing (--mode remote) for open-source designer SVG icons (Iconify) and open-license
 * photography, museum collections, NASA imagery, and CC0 textures.
 *
 * Requires Node.js 22+ (native fetch). Optional local Chrome (via chrome_cdp.mjs) for --sheet.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { launchChrome, stitchImagesPng } from './chrome_cdp.mjs';

const USER_AGENT = 'FormaUI-AssetCurator/6.0 (+https://github.com/MisterRabbit0w0/forma-ui)';
const DEFAULT_CACHE = '.forma-ui/media-candidates.json';
const DEFAULT_ICON_PREFIXES = 'ph,carbon,radix-icons,iconoir,ri,mingcute,lucide';

export function buildSvgSprite(icons) {
  const symbols = icons.map(({ id, svg }) => {
    const cleanId = String(id || 'icon')
      .trim()
      .replace(/^icon-/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const cleaned = String(svg || '')
      .replace(/<\?xml[\s\S]*?\?>/gi, '')
      .replace(/<!DOCTYPE[\s\S]*?>/gi, '')
      .trim();
    const openMatch = cleaned.match(/<svg\b([^>]*)>/i);
    const attrs = openMatch ? openMatch[1] : '';
    let viewBox = '';
    const vbMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
    if (vbMatch) {
      viewBox = vbMatch[1].trim();
    } else {
      const wMatch = attrs.match(/\bwidth\s*=\s*["']([\d.]+)/i);
      const hMatch = attrs.match(/\bheight\s*=\s*["']([\d.]+)/i);
      viewBox = wMatch && hMatch ? `0 0 ${wMatch[1]} ${hMatch[1]}` : '0 0 24 24';
    }
    const inner = cleaned
      .replace(/^<svg\b[^>]*>/i, '')
      .replace(/<\/svg>\s*$/i, '')
      .trim();
    return `  <symbol id="icon-${cleanId}" viewBox="${viewBox}">${inner}</symbol>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" style="display:none" aria-hidden="true">\n${symbols.join('\n')}\n</svg>\n`;
}

export function inspectImageBuffer(buf) {
  if (!buf || buf.length < 12) return null;

  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf.length >= 24) {
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    return finalizeDims({ mime: 'image/png', ext: '.png', width, height });
  }

  // GIF
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf.length >= 10) {
    const width = buf.readUInt16LE(6);
    const height = buf.readUInt16LE(8);
    return finalizeDims({ mime: 'image/gif', ext: '.gif', width, height });
  }

  // WebP
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50 &&
    buf.length >= 30
  ) {
    const chunk = buf.toString('ascii', 12, 16);
    let width = 0;
    let height = 0;
    if (chunk === 'VP8X') {
      width = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
      height = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
    } else if (chunk === 'VP8 ' && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
      width = buf.readUInt16LE(26) & 0x3fff;
      height = buf.readUInt16LE(28) & 0x3fff;
    } else if (chunk === 'VP8L' && buf[20] === 0x2f) {
      const b0 = buf[21], b1 = buf[22], b2 = buf[23], b3 = buf[24];
      width = 1 + (((b1 & 0x3f) << 8) | b0);
      height = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    }
    return finalizeDims({ mime: 'image/webp', ext: '.webp', width, height });
  }

  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    let offset = 2;
    let width = 0;
    let height = 0;
    while (offset + 4 < buf.length) {
      if (buf[offset] !== 0xff) {
        offset++;
        continue;
      }
      while (offset < buf.length && buf[offset] === 0xff) offset++;
      if (offset >= buf.length) break;
      const marker = buf[offset++];
      if (marker === 0xd8 || marker === 0x01) continue;
      if (marker === 0xd9 || marker === 0xda) break;
      if (offset + 2 > buf.length) break;
      const len = buf.readUInt16BE(offset);
      if (len < 2 || offset + len > buf.length) break;
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 7 <= buf.length) {
        height = buf.readUInt16BE(offset + 3);
        width = buf.readUInt16BE(offset + 5);
        break;
      }
      offset += len;
    }
    return finalizeDims({ mime: 'image/jpeg', ext: '.jpg', width, height });
  }

  // SVG
  const head = buf.slice(0, 512).toString('utf8').trim();
  if (/^(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg\b/i.test(head)) {
    const vb = head.match(/\bviewBox\s*=\s*["'][\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)["']/i);
    const width = vb ? Math.round(Number(vb[1])) : 24;
    const height = vb ? Math.round(Number(vb[2])) : 24;
    return finalizeDims({ mime: 'image/svg+xml', ext: '.svg', width, height });
  }

  return null;
}

function finalizeDims(info) {
  const { width, height } = info;
  let orientation = 'unknown';
  if (width > 0 && height > 0) {
    const r = width / height;
    orientation = r > 1.08 ? 'landscape' : r < 0.92 ? 'portrait' : 'square';
  }
  return { ...info, orientation };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const headers = {
      'User-Agent': USER_AGENT,
      ...(options.headers || {}),
    };
    return await fetch(url, { ...options, headers, signal: ctrl.signal, redirect: 'follow' });
  } finally {
    clearTimeout(timer);
  }
}

function slugify(str, fallback = 'asset') {
  const s = String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return s || fallback;
}

function stripHtml(str) {
  return String(str || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function printHelp() {
  console.log(`fetch_assets.mjs — Forma UI zero-dependency SVG icon & open-media fetcher

Usage:
  1) Search open-source designer SVG icons (Iconify):
     node fetch_assets.mjs icons --search "<query>" [--prefix ph,carbon,radix-icons,iconoir,ri] [--limit 15]

  2) Fetch icons (inline sprite, local .svg files, or verified direct HTTPS URLs):
     node fetch_assets.mjs icons <prefix:name>... [--mode sprite|files|remote] [--out assets/icons]

  3) Search open-license photography, museum collections, NASA & CC0 textures:
     node fetch_assets.mjs media "<query>" [--source all|commons|aic|cleveland|met|nasa|polyhaven]
       [--orientation any|landscape|portrait] [--limit 8] [--sheet .forma-ui/candidates/sheet.png]
       [--cache .forma-ui/media-candidates.json] [--json]

  4) Download & resize locally OR verify direct remote web URLs (Referer/hotlink tested):
     node fetch_assets.mjs get <M1|https://...>... [--mode local|remote] [--out assets/media]
       [--max-width 1600] [--cache .forma-ui/media-candidates.json] [--json]`);
}

async function handleIcons(argv) {
  let searchQuery = null;
  let prefixes = DEFAULT_ICON_PREFIXES;
  let limit = 15;
  let mode = 'sprite';
  let outDir = 'assets/icons';
  let asJson = false;
  const names = [];

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--search') searchQuery = argv[++i];
    else if (a === '--prefix' || a === '--prefixes') prefixes = argv[++i];
    else if (a === '--limit') limit = Math.min(60, Math.max(1, Number(argv[++i]) || 15));
    else if (a === '--mode') mode = argv[++i];
    else if (a === '--out') outDir = argv[++i];
    else if (a === '--json') asJson = true;
    else if (!a.startsWith('--')) names.push(a);
  }

  if (searchQuery) {
    const u = new URL('https://api.iconify.design/search');
    u.searchParams.set('query', searchQuery);
    if (prefixes && prefixes !== 'all') u.searchParams.set('prefixes', prefixes);
    u.searchParams.set('limit', String(limit));
    const res = await fetchWithTimeout(u.toString());
    if (!res.ok) throw new Error(`Iconify search failed (${res.status})`);
    const data = await res.json();
    const icons = data.icons || [];
    const collections = data.collections || {};
    if (asJson) {
      console.log(JSON.stringify({ query: searchQuery, count: icons.length, icons, collections }, null, 2));
      return;
    }
    console.log(`Iconify search "${searchQuery}" (${icons.length} hits):`);
    for (const ic of icons) {
      const prefix = ic.split(':')[0];
      const col = collections[prefix];
      const lic = col?.license?.spdx || col?.license?.title || 'OSS';
      console.log(`  ${ic}  [${lic}]  https://api.iconify.design/${ic.replace(':', '/')}.svg`);
    }
    return;
  }

  if (names.length === 0) {
    throw new Error('Provide icon IDs (e.g. ph:aperture-light carbon:chip) or --search "<query>".');
  }
  if (!['sprite', 'files', 'remote'].includes(mode)) {
    throw new Error(`Invalid --mode "${mode}". Use sprite, files, or remote.`);
  }

  const fetched = [];
  for (const rawName of names) {
    const norm = rawName.replace('/', ':');
    const parts = norm.split(':');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      throw new Error(`Invalid icon ID "${rawName}". Expected <prefix>:<name>, e.g. ph:aperture-light`);
    }
    const [prefix, iconName] = parts;
    const url = `https://api.iconify.design/${encodeURIComponent(prefix)}/${encodeURIComponent(iconName)}.svg`;
    const res = await fetchWithTimeout(url, { headers: { Referer: 'http://localhost:3000/' } });
    if (!res.ok) {
      throw new Error(`Icon not found (${res.status}): ${norm} (${url})`);
    }
    const svg = await res.text();
    if (!svg.includes('<svg')) {
      throw new Error(`Invalid SVG returned for ${norm}`);
    }
    const id = `${prefix}-${iconName}`.replace(/[^a-zA-Z0-9_-]+/g, '-');
    fetched.push({ spec: norm, id, symbolId: `icon-${id}`, url, svg });
  }

  if (mode === 'remote') {
    const out = fetched.map((f) => ({
      id: f.spec,
      url: f.url,
      cssMask: `mask: url("${f.url}") no-repeat center / contain; -webkit-mask: url("${f.url}") no-repeat center / contain; background-color: currentColor;`,
      imgTag: `<img src="${f.url}" width="18" height="18" alt="" aria-hidden="true" />`,
    }));
    if (asJson) {
      console.log(JSON.stringify({ mode: 'remote', icons: out }, null, 2));
      return;
    }
    console.log(`Verified ${out.length} direct remote Iconify SVG URL(s):`);
    for (const item of out) {
      console.log(`  - ${item.id} -> ${item.url}`);
      console.log(`    CSS currentColor mask: ${item.cssMask}`);
    }
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });
  if (mode === 'sprite') {
    const sprite = buildSvgSprite(fetched.map((f) => ({ id: f.id, svg: f.svg })));
    const spritePath = path.join(outDir, 'sprite.svg');
    fs.writeFileSync(spritePath, sprite, 'utf8');
    if (asJson) {
      console.log(JSON.stringify({ mode: 'sprite', path: spritePath, symbols: fetched.map((f) => f.symbolId) }, null, 2));
      return;
    }
    console.log(`Wrote SVG sprite (${fetched.length} icons) -> ${spritePath}`);
    for (const f of fetched) {
      console.log(`  <svg width="18" height="18" aria-hidden="true"><use href="#${f.symbolId}" /></svg>  (${f.spec})`);
    }
    return;
  }

  // mode === 'files'
  const written = [];
  for (const f of fetched) {
    const filePath = path.join(outDir, `${f.id}.svg`);
    fs.writeFileSync(filePath, f.svg, 'utf8');
    written.push({ id: f.spec, path: filePath });
  }
  if (asJson) {
    console.log(JSON.stringify({ mode: 'files', icons: written }, null, 2));
    return;
  }
  console.log(`Saved ${written.length} SVG icon file(s) -> ${outDir}`);
  for (const w of written) console.log(`  ${w.id} -> ${w.path}`);
}

async function searchCommons(query, limit) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.searchParams.set('action', 'query');
  u.searchParams.set('generator', 'search');
  u.searchParams.set('gsrnamespace', '6');
  u.searchParams.set('gsrsearch', `${query} filetype:bitmap`);
  u.searchParams.set('gsrlimit', String(Math.min(20, limit * 2)));
  u.searchParams.set('prop', 'imageinfo');
  u.searchParams.set('iiprop', 'url|size|mime|extmetadata');
  u.searchParams.set('iiurlwidth', '1400');
  u.searchParams.set('format', 'json');
  const res = await fetchWithTimeout(u.toString());
  if (!res.ok) return [];
  const data = await res.json();
  const pages = Object.values(data.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    if (!/^image\/(jpeg|png|webp)$/i.test(info.mime || '')) continue;
    if ((info.width || 0) < 480 || (info.height || 0) < 320) continue;
    const title = String(p.title || '').replace(/^File:/i, '').replace(/\.[^.]+$/, '');
    if (/\b(map|logo|flag|coat of arms|diagram|chart|icon)\b/i.test(title)) continue;
    const meta = info.extmetadata || {};
    const license = stripHtml(meta.LicenseShortName?.value || 'Wikimedia Commons');
    const artist = stripHtml(meta.Artist?.value || '').slice(0, 80);
    const width = info.thumbwidth || info.width;
    const height = info.thumbheight || info.height;
    const url = info.thumburl || info.url;
    out.push({
      source: 'commons',
      title: title.slice(0, 90),
      artist,
      license,
      width,
      height,
      ...finalizeDims({ width, height }),
      url,
      previewUrl: url,
      pageUrl: info.descriptionurl || '',
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchAIC(query, limit) {
  const u = new URL('https://api.artic.edu/api/v1/artworks/search');
  u.searchParams.set('q', query);
  u.searchParams.set('query[term][is_public_domain]', 'true');
  u.searchParams.set('fields', 'id,title,image_id,artist_title,thumbnail');
  u.searchParams.set('limit', String(Math.min(15, limit * 2)));
  const res = await fetchWithTimeout(u.toString());
  if (!res.ok) return [];
  const data = await res.json();
  const out = [];
  for (const item of data.data || []) {
    if (!item.image_id) continue;
    const w = item.thumbnail?.width || 1200;
    const h = item.thumbnail?.height || 900;
    const url = `https://www.artic.edu/iiif/2/${item.image_id}/full/1400,/0/default.jpg`;
    const previewUrl = `https://www.artic.edu/iiif/2/${item.image_id}/full/640,/0/default.jpg`;
    out.push({
      source: 'aic',
      title: String(item.title || 'AIC Artwork').slice(0, 90),
      artist: String(item.artist_title || '').slice(0, 80),
      license: 'CC0 Public Domain (Art Institute of Chicago)',
      width: w,
      height: h,
      ...finalizeDims({ width: w, height: h }),
      url,
      previewUrl,
      pageUrl: `https://www.artic.edu/artworks/${item.id}`,
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchCleveland(query, limit) {
  const u = new URL('https://openaccess-api.clevelandart.org/api/artworks/');
  u.searchParams.set('q', query);
  u.searchParams.set('cc0', '1');
  u.searchParams.set('has_image', '1');
  u.searchParams.set('limit', String(Math.min(15, limit * 2)));
  const res = await fetchWithTimeout(u.toString());
  if (!res.ok) return [];
  const data = await res.json();
  const out = [];
  for (const item of data.data || []) {
    const web = item.images?.web;
    if (!web?.url) continue;
    const w = Number(web.width) || 900;
    const h = Number(web.height) || 900;
    out.push({
      source: 'cleveland',
      title: String(item.title || 'CMA Artwork').slice(0, 90),
      artist: String(item.creators?.[0]?.description || '').slice(0, 80),
      license: 'CC0 Public Domain (Cleveland Museum of Art)',
      width: w,
      height: h,
      ...finalizeDims({ width: w, height: h }),
      url: web.url,
      previewUrl: web.url,
      pageUrl: item.url || '',
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchMet(query, limit) {
  const u = new URL('https://collectionapi.metmuseum.org/public/collection/v1/search');
  u.searchParams.set('hasImages', 'true');
  u.searchParams.set('isPublicDomain', 'true');
  u.searchParams.set('q', query);
  const res = await fetchWithTimeout(u.toString());
  if (!res.ok) return [];
  const data = await res.json();
  const ids = (data.objectIDs || []).slice(0, Math.min(6, limit + 2));
  const detailResults = await Promise.allSettled(
    ids.map(async (id) => {
      const r = await fetchWithTimeout(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${id}`, {}, 8000);
      return r.ok ? r.json() : null;
    }),
  );
  const out = [];
  for (const dr of detailResults) {
    if (dr.status !== 'fulfilled' || !dr.value) continue;
    const item = dr.value;
    const url = item.primaryImageSmall || item.primaryImage;
    if (!url) continue;
    out.push({
      source: 'met',
      title: String(item.title || 'Met Artwork').slice(0, 90),
      artist: String(item.artistDisplayName || item.culture || '').slice(0, 80),
      license: 'CC0 Public Domain (The Met)',
      width: 0,
      height: 0,
      orientation: 'unknown',
      url,
      previewUrl: url,
      pageUrl: item.objectURL || '',
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchNasa(query, limit) {
  const u = new URL('https://images-api.nasa.gov/search');
  u.searchParams.set('q', query);
  u.searchParams.set('media_type', 'image');
  const res = await fetchWithTimeout(u.toString());
  if (!res.ok) return [];
  const data = await res.json();
  const out = [];
  for (const item of data.collection?.items || []) {
    const meta = item.data?.[0];
    const link = (item.links || []).find((l) => l.render === 'image' && l.href);
    if (!meta || !link) continue;
    const previewUrl = link.href;
    const origUrl = previewUrl.replace(/~thumb\.jpg$/i, '~medium.jpg');
    out.push({
      source: 'nasa',
      title: String(meta.title || meta.nasa_id || 'NASA Image').slice(0, 90),
      artist: String(meta.center || 'NASA').slice(0, 80),
      license: 'Public Domain (NASA)',
      width: 0,
      height: 0,
      orientation: 'unknown',
      url: origUrl,
      previewUrl,
      pageUrl: `https://images.nasa.gov/details/${encodeURIComponent(meta.nasa_id || '')}`,
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function searchPolyhaven(query, limit) {
  const res = await fetchWithTimeout('https://api.polyhaven.com/assets?t=textures', {}, 12000);
  if (!res.ok) return [];
  const assets = await res.json();
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = [];
  for (const [id, info] of Object.entries(assets)) {
    const hay = `${id} ${info.name || ''} ${(info.tags || []).join(' ')} ${(info.categories || []).join(' ')}`.toLowerCase();
    const score = terms.reduce((acc, t) => acc + (hay.includes(t) ? 1 : 0), 0);
    if (score > 0) matches.push({ id, info, score });
  }
  matches.sort((a, b) => b.score - a.score);
  const picked = matches.slice(0, Math.min(limit, 5));
  const detailResults = await Promise.allSettled(
    picked.map(async ({ id, info }) => {
      const r = await fetchWithTimeout(`https://api.polyhaven.com/files/${encodeURIComponent(id)}`, {}, 8000);
      if (!r.ok) return null;
      const files = await r.json();
      const diffUrl = files.Diffuse?.['1k']?.jpg?.url || files.Diffuse?.['1k']?.png?.url;
      if (!diffUrl) return null;
      return {
        source: 'polyhaven',
        title: String(info.name || id).slice(0, 90),
        artist: 'Poly Haven',
        license: 'CC0 Public Domain (Poly Haven)',
        width: 1024,
        height: 1024,
        orientation: 'square',
        url: diffUrl,
        previewUrl: `https://cdn.polyhaven.com/asset_img/thumbs/${encodeURIComponent(id)}.png?width=512`,
        pageUrl: `https://polyhaven.com/a/${encodeURIComponent(id)}`,
      };
    }),
  );
  return detailResults
    .filter((r) => r.status === 'fulfilled' && r.value)
    .map((r) => r.value);
}

const SOURCE_FNS = {
  commons: searchCommons,
  aic: searchAIC,
  cleveland: searchCleveland,
  met: searchMet,
  nasa: searchNasa,
  polyhaven: searchPolyhaven,
};

async function handleMedia(argv) {
  let query = '';
  let sourceSpec = 'all';
  let orientation = 'any';
  let limit = 8;
  let sheetPath = null;
  let cachePath = DEFAULT_CACHE;
  let asJson = false;

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--source' || a === '--sources') sourceSpec = argv[++i];
    else if (a === '--orientation') orientation = argv[++i];
    else if (a === '--limit') limit = Math.min(24, Math.max(1, Number(argv[++i]) || 8));
    else if (a === '--sheet') sheetPath = argv[++i];
    else if (a === '--cache') cachePath = argv[++i];
    else if (a === '--json') asJson = true;
    else if (!a.startsWith('--')) query = query ? `${query} ${a}` : a;
  }

  if (!query) throw new Error('Provide a media search query, e.g. node fetch_assets.mjs media "glacier"');

  let sources;
  if (sourceSpec === 'all') {
    const wantTexture = /\b(texture|wood|stone|plaster|fabric|concrete|marble|paper|metal|brick|tile|leather|grain)\b/i.test(query);
    sources = wantTexture ? ['polyhaven', 'commons', 'cleveland'] : ['commons', 'cleveland', 'aic', 'nasa'];
  } else {
    sources = sourceSpec.split(',').map((s) => s.trim().toLowerCase()).filter((s) => SOURCE_FNS[s]);
  }
  if (sources.length === 0) {
    throw new Error(`No valid sources in "${sourceSpec}". Supported: all, ${Object.keys(SOURCE_FNS).join(', ')}`);
  }

  const perSource = Math.max(3, Math.ceil((limit * 1.5) / sources.length));
  const settled = await Promise.allSettled(sources.map((s) => SOURCE_FNS[s](query, perSource)));
  const buckets = settled.map((r) => (r.status === 'fulfilled' ? r.value : []));

  // Interleave sources so results stay diverse
  const merged = [];
  const seenUrls = new Set();
  for (let round = 0; merged.length < limit * 2; round++) {
    let added = false;
    for (const b of buckets) {
      if (round < b.length) {
        const item = b[round];
        if (!seenUrls.has(item.url)) {
          seenUrls.add(item.url);
          if (orientation === 'any' || item.orientation === 'unknown' || item.orientation === orientation) {
            merged.push(item);
          }
        }
        added = true;
      }
    }
    if (!added) break;
  }

  const finalItems = merged.slice(0, limit).map((item, idx) => ({
    id: `M${idx + 1}`,
    ...item,
  }));

  fs.mkdirSync(path.dirname(path.resolve(cachePath)), { recursive: true });
  fs.writeFileSync(cachePath, JSON.stringify({ query, generatedAt: new Date().toISOString(), items: finalItems }, null, 2), 'utf8');

  let writtenSheet = null;
  if (sheetPath && finalItems.length > 0) {
    const thumbResults = await Promise.allSettled(
      finalItems.map(async (item) => {
        const res = await fetchWithTimeout(item.previewUrl || item.url, {
          headers: {
            Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
            Referer: 'http://localhost:3000/',
          },
        }, 12000);
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        const meta = inspectImageBuffer(buf);
        if (!meta) return null;
        if (item.width === 0 && meta.width > 0) {
          item.width = meta.width;
          item.height = meta.height;
          item.orientation = meta.orientation;
        }
        return {
          label: `${item.id} · ${item.source} · ${item.width || '?'}×${item.height || '?'} (${item.orientation})`,
          subtitle: `${item.title.slice(0, 48)} | ${item.license.slice(0, 32)}`,
          buffer: buf,
        };
      }),
    );
    const validThumbs = thumbResults.filter((r) => r.status === 'fulfilled' && r.value).map((r) => r.value);
    if (validThumbs.length > 0) {
      // Refresh cache with any resolved dimensions
      fs.writeFileSync(cachePath, JSON.stringify({ query, generatedAt: new Date().toISOString(), items: finalItems }, null, 2), 'utf8');
      const browser = await launchChrome();
      try {
        const png = await stitchImagesPng(browser.cdp, validThumbs, {
          columns: validThumbs.length >= 3 ? 3 : validThumbs.length,
          maxCellWidth: 520,
          maxCellHeight: 440,
          title: `Media Contact Sheet — "${query}" (${validThumbs.length} candidates)`,
        });
        fs.mkdirSync(path.dirname(path.resolve(sheetPath)), { recursive: true });
        fs.writeFileSync(sheetPath, png);
        writtenSheet = sheetPath;
      } finally {
        await browser.close();
      }
    }
  }

  if (asJson) {
    console.log(JSON.stringify({ query, cache: cachePath, sheet: writtenSheet, items: finalItems }, null, 2));
    return;
  }

  console.log(`Media search "${query}" -> ${finalItems.length} candidate(s) (cache: ${cachePath}${writtenSheet ? `, sheet: ${writtenSheet}` : ''}):`);
  for (const it of finalItems) {
    console.log(`  [${it.id}] (${it.source} | ${it.width || '?'}x${it.height || '?'} ${it.orientation} | ${it.license})`);
    console.log(`       ${it.title}`);
    console.log(`       URL: ${it.url}`);
  }
}

async function handleGet(argv) {
  let mode = 'local';
  let outDir = 'assets/media';
  let maxWidth = 1600;
  let cachePath = DEFAULT_CACHE;
  let asJson = false;
  const targets = [];

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode') mode = argv[++i];
    else if (a === '--out') outDir = argv[++i];
    else if (a === '--max-width') maxWidth = Math.max(200, Number(argv[++i]) || 1600);
    else if (a === '--cache') cachePath = argv[++i];
    else if (a === '--json') asJson = true;
    else if (!a.startsWith('--')) targets.push(a);
  }

  if (targets.length === 0) {
    throw new Error('Provide candidate IDs (e.g. M1 M2) or direct https:// URLs.');
  }
  if (!['local', 'remote'].includes(mode)) {
    throw new Error(`Invalid --mode "${mode}". Use local or remote.`);
  }

  const cacheMap = new Map();
  if (fs.existsSync(cachePath)) {
    const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    for (const it of cached.items || []) {
      cacheMap.set(String(it.id).toUpperCase(), it);
    }
  }

  const resolved = targets.map((t) => {
    if (/^https?:\/\//i.test(t)) {
      return { id: slugify(path.basename(new URL(t).pathname), 'remote'), title: t, source: 'direct-url', license: 'Verify source license', url: t, pageUrl: '' };
    }
    const found = cacheMap.get(String(t).toUpperCase());
    if (!found) throw new Error(`Candidate "${t}" not found in cache (${cachePath}). Run "media" search first.`);
    return found;
  });

  if (mode === 'local') {
    fs.mkdirSync(outDir, { recursive: true });
  }

  const results = [];
  const sourceNotes = [];
  const hasSips = fs.existsSync('/usr/bin/sips');

  for (const item of resolved) {
    const res = await fetchWithTimeout(item.url, {
      headers: {
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
        Referer: 'http://localhost:3000/',
      },
    }, 18000);
    if (!res.ok) {
      throw new Error(`Asset fetch failed (${res.status} — may block hotlinking or be unavailable): ${item.url}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    const info = inspectImageBuffer(buf);
    if (!info) {
      throw new Error(`Fetched response is not a valid image (content-type=${res.headers.get('content-type')}): ${item.url}`);
    }

    if (mode === 'remote') {
      results.push({
        id: item.id,
        mode: 'remote',
        url: res.url || item.url,
        mime: info.mime,
        width: info.width,
        height: info.height,
        orientation: info.orientation,
        bytes: buf.length,
        hotlinkVerified: true,
        license: item.license,
        title: item.title,
        imgTag: `<img src="${res.url || item.url}" width="${info.width || ''}" height="${info.height || ''}" alt="${String(item.title || '').replace(/"/g, '&quot;')}" loading="lazy" />`,
      });
    } else {
      const baseSlug = `${slugify(item.id, 'media')}-${slugify(item.title, 'plate')}`.slice(0, 56);
      const filePath = path.join(outDir, `${baseSlug}${info.ext}`);
      fs.writeFileSync(filePath, buf);

      let finalInfo = info;
      if (hasSips && info.ext !== '.svg' && info.ext !== '.gif' && Math.max(info.width, info.height) > maxWidth) {
        try {
          execFileSync('/usr/bin/sips', ['-Z', String(maxWidth), filePath, '--out', filePath], { stdio: 'pipe' });
          finalInfo = inspectImageBuffer(fs.readFileSync(filePath)) || info;
        } catch {
          // Keep original if sips cannot re-encode format (e.g., WebP)
        }
      }

      const finalBytes = fs.statSync(filePath).size;
      results.push({
        id: item.id,
        mode: 'local',
        path: filePath,
        mime: finalInfo.mime,
        width: finalInfo.width,
        height: finalInfo.height,
        orientation: finalInfo.orientation,
        bytes: finalBytes,
        license: item.license,
        sourceUrl: item.url,
        title: item.title,
      });
      sourceNotes.push(
        `- \`${path.basename(filePath)}\` — ${item.title} (${item.source}; ${item.license}${item.artist ? `; ${item.artist}` : ''}; ${item.pageUrl || item.url})`,
      );
    }
  }

  if (mode === 'local' && sourceNotes.length > 0) {
    const sourcesFile = path.join(outDir, 'SOURCES.md');
    const header = fs.existsSync(sourcesFile) ? '' : '# Media Sources & Licenses\n\n';
    fs.appendFileSync(sourcesFile, `${header}${sourceNotes.join('\n')}\n`, 'utf8');
  }

  if (asJson) {
    console.log(JSON.stringify({ mode, results }, null, 2));
    return;
  }

  if (mode === 'remote') {
    console.log(`Verified ${results.length} hotlink-safe direct remote image URL(s):`);
    for (const r of results) {
      console.log(`  [${r.id}] ${r.width}×${r.height} (${r.orientation}, ${Math.round(r.bytes / 1024)} KB) | ${r.license}`);
      console.log(`       URL: ${r.url}`);
      console.log(`       Tag: ${r.imgTag}`);
    }
  } else {
    console.log(`Saved ${results.length} local asset(s) -> ${outDir} (provenance appended to ${path.join(outDir, 'SOURCES.md')}):`);
    for (const r of results) {
      console.log(`  [${r.id}] ${r.path} (${r.width}×${r.height} ${r.orientation}, ${Math.round(r.bytes / 1024)} KB) | ${r.license}`);
    }
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.length === 0 || argv.includes('--help') || argv.includes('-h')) {
    printHelp();
    process.exit(0);
  }
  const cmd = argv[0];
  const rest = argv.slice(1);
  if (cmd === 'icons') await handleIcons(rest);
  else if (cmd === 'media') await handleMedia(rest);
  else if (cmd === 'get') await handleGet(rest);
  else {
    console.error(`Unknown command "${cmd}".`);
    printHelp();
    process.exit(1);
  }
}

// Compare real paths: skills are often installed through symlinks (e.g. ~/.claude/skills/x -> elsewhere,
// or macOS /tmp -> /private/tmp), where import.meta.url is already resolved but argv[1] is not.
const isEntrypoint = (() => {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(fileURLToPath(import.meta.url)) === fs.realpathSync(path.resolve(process.argv[1]));
  } catch {
    return import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
  }
})();
if (isEntrypoint) {
  main().catch((err) => {
    console.error(`[fetch_assets] ${err.message}`);
    process.exit(1);
  });
}
