// Local HTTP fixtures for check_visual.mjs regressions: status codes, redirects, slow and hanging
// resources, navigation targets, a POST counter, and a generated TrueType font. Offline only.
import http from 'node:http';

/** Smallest valid TrueType font Chrome's sanitizer accepts: .notdef + one square glyph for "A". */
export function buildMinimalTtf() {
  const u16 = (v) => {
    const b = Buffer.alloc(2);
    b.writeUInt16BE(v & 0xffff);
    return b;
  };
  const i16 = (v) => {
    const b = Buffer.alloc(2);
    b.writeInt16BE(v);
    return b;
  };
  const u32 = (v) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(v >>> 0);
    return b;
  };
  const cat = (...parts) => Buffer.concat(parts);

  const head = cat(
    u32(0x00010000), u32(0x00010000), u32(0), u32(0x5f0f3cf5), u16(0x000b), u16(1000),
    Buffer.alloc(8), Buffer.alloc(8),
    i16(0), i16(0), i16(500), i16(700),
    u16(0), u16(8), i16(2), i16(0), i16(0),
  );
  const hhea = cat(
    u32(0x00010000), i16(800), i16(-200), i16(0), u16(600), i16(0), i16(0), i16(500),
    i16(1), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), i16(0), u16(2),
  );
  const maxp = cat(u32(0x00010000), u16(2), u16(4), u16(1), u16(0), u16(0), u16(2), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0), u16(0));
  const os2 = cat(
    u16(4), i16(500), u16(400), u16(5), u16(0),
    i16(650), i16(600), i16(0), i16(75), i16(650), i16(600), i16(0), i16(350), i16(50), i16(300),
    i16(0), Buffer.alloc(10), u32(1), u32(0), u32(0), u32(0), Buffer.from('NONE'),
    u16(0x0040), u16(0x41), u16(0x41), i16(800), i16(-200), i16(0), u16(800), u16(200),
    u32(1), u32(0), i16(500), i16(700), u16(0), u16(0x20), u16(1),
  );
  const hmtx = cat(u16(500), i16(0), u16(600), i16(100));
  const cmapSub = cat(
    u16(4), u16(32), u16(0), u16(4), u16(4), u16(1), u16(0),
    u16(0x41), u16(0xffff), u16(0), u16(0x41), u16(0xffff), i16(1 - 0x41), i16(1), u16(0), u16(0),
  );
  const cmap = cat(u16(0), u16(1), u16(3), u16(1), u32(12), cmapSub);
  const glyph = cat(
    i16(1), i16(100), i16(0), i16(500), i16(700), u16(3), u16(0),
    Buffer.from([1, 1, 1, 1]),
    i16(100), i16(0), i16(400), i16(0),
    i16(0), i16(700), i16(0), i16(-700),
  );
  const glyf = cat(glyph, Buffer.alloc(glyph.length % 4 ? 4 - (glyph.length % 4) : 0));
  const loca = cat(u16(0), u16(0), u16(glyf.length / 2));
  const names = [
    [1, 'FormaTest'],
    [2, 'Regular'],
    [4, 'FormaTest Regular'],
    [6, 'FormaTest-Regular'],
  ];
  const strings = names.map(([, s]) => Buffer.from(s, 'utf16le').swap16());
  let off = 0;
  const records = names.map(([id], i) => {
    const r = cat(u16(3), u16(1), u16(0x409), u16(id), u16(strings[i].length), u16(off));
    off += strings[i].length;
    return r;
  });
  const name = cat(u16(0), u16(names.length), u16(6 + 12 * names.length), ...records, ...strings);
  const post = cat(u32(0x00030000), u32(0), i16(-100), i16(50), u32(0), u32(0), u32(0), u32(0), u32(0));

  const tables = { 'OS/2': os2, cmap, glyf, head, hhea, hmtx, loca, maxp, name, post };
  const tags = Object.keys(tables).sort();
  const pad = (b) => (b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - (b.length % 4))]) : b);
  const checksum = (b) => {
    const p = pad(b);
    let sum = 0;
    for (let i = 0; i < p.length; i += 4) sum = (sum + p.readUInt32BE(i)) >>> 0;
    return sum;
  };
  const numTables = tags.length;
  let entrySelector = 0;
  while (1 << (entrySelector + 1) <= numTables) entrySelector++;
  const searchRange = (1 << entrySelector) * 16;
  const header = cat(u32(0x00010000), u16(numTables), u16(searchRange), u16(entrySelector), u16(numTables * 16 - searchRange));
  let offset = 12 + 16 * numTables;
  const dir = [];
  const bodies = [];
  for (const tag of tags) {
    const data = tables[tag];
    dir.push(cat(Buffer.from(tag, 'latin1'), u32(checksum(data)), u32(offset), u32(data.length)));
    bodies.push(pad(data));
    offset += pad(data).length;
  }
  const font = Buffer.concat([header, ...dir, ...bodies]);
  const headOffset = font.indexOf(Buffer.from('head', 'latin1'));
  const headTableOffset = font.readUInt32BE(headOffset + 8);
  font.writeUInt32BE((0xb1b0afba - checksum(font)) >>> 0, headTableOffset + 8);
  return font;
}

const PAGE = (body, head = '') =>
  `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${head}</head>` +
  `<body style="margin:24px;font:16px/1.5 sans-serif;color:#111;background:#fff">${body}</body></html>`;

/** Start the fixture server; resolves to { origin, counts, close }. */
export async function startVisualServer() {
  const font = buildMinimalTtf();
  const counts = { submit: 0 };
  const sockets = new Set();
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const p = url.pathname;
    const html = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(body);
    };
    const later = (ms, fn) => setTimeout(fn, ms);
    const routes = {
      '/ok': () => html(200, PAGE('<h1 id="ok-page">OK page</h1><p>Plain readable content.</p>')),
      '/404': () => html(404, PAGE('<h1>Missing</h1>')),
      '/500': () => html(500, PAGE('<h1>Server error</h1>')),
      '/301': () => {
        res.writeHead(301, { Location: '/ok' });
        res.end();
      },
      '/chain': () => {
        res.writeHead(302, { Location: '/chain2' });
        res.end();
      },
      '/chain2': () => {
        res.writeHead(302, { Location: '/ok' });
        res.end();
      },
      '/favicon.ico': () => html(404, 'no icon'),
      '/favicon-page': () => html(200, PAGE('<p>No favicon here.</p>', '<link rel="icon" href="/favicon.ico">')),
      '/slow.js': () => {
        const ms = Number(url.searchParams.get('ms') || 800);
        const status = Number(url.searchParams.get('status') || 200);
        const body = url.searchParams.get('body') || "document.body.dataset.loaded='1';";
        later(ms, () => {
          res.writeHead(status, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
          res.end(status < 400 ? body : '');
        });
      },
      '/hang.js': () => {
        // never answers; the checker's budget must expire
      },
      '/missing.png': () => html(404, 'missing'),
      '/slow-ok-page': () => html(200, PAGE('<p>Slow but fine.</p><script src="/slow.js?ms=900&status=200"></script>')),
      '/slow-404-page': () => html(200, PAGE('<p>Slow failure.</p><script src="/slow.js?ms=800&status=404"></script>')),
      '/hang-page': () => html(200, PAGE('<p>Hanging script.</p><script async src="/hang.js"></script>')),
      '/late-page': () =>
        html(
          200,
          PAGE(
            `<button id="go" style="height:44px" onclick="const s=document.createElement('script');s.src='/slow.js?ms=800&status=404';document.head.append(s)">Load</button>`,
          ),
        ),
      '/broken-later-page': () => {
        const body = encodeURIComponent("const i=document.createElement('img');i.src='/missing.png';i.width=40;i.height=40;document.body.append(i);");
        html(200, PAGE(`<p>Inserts an image when the slow script runs.</p><script async src="/slow.js?ms=700&status=200&body=${body}"></script>`));
      },
      '/nav-page': () => html(200, PAGE('<a id="go" href="/ok" style="display:inline-block;padding:12px">Go</a>')),
      '/nav-404-page': () => html(200, PAGE('<a id="go" href="/404" style="display:inline-block;padding:12px">Go</a>')),
      '/nav-error-page': () => html(200, PAGE('<a id="go" href="http://127.0.0.1:9/" style="display:inline-block;padding:12px">Go</a>')),
      '/hash-page': () => html(200, PAGE('<a id="go" href="#section" style="display:inline-block;padding:12px">Jump</a><div style="height:1600px"></div><h2 id="section">Section</h2>')),
      '/sse': () => {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
        res.write('data: hello\n\n');
      },
      '/stream-page': () =>
        html(
          200,
          PAGE(
            '<p>Long connections must not block.</p><button id="go" style="height:44px" onclick="new EventSource(\'/sse\');fetch(\'/hang.js\').catch(()=>{});document.getElementById(\'done\').hidden=false">Listen</button><p id="done" hidden>listening</p>' +
              "<script>new EventSource('/sse'); fetch('/hang.js').catch(()=>{});</script>",
          ),
        ),
      '/form-page': () => html(200, PAGE('<form method="post" action="/submit"><button id="next" style="height:44px">Next</button></form>')),
      '/submit': () => {
        if (req.method === 'POST') counts.submit++;
        html(200, PAGE('<h1 id="new-page">Submitted</h1>'));
      },
      '/font-ok.ttf': () => {
        res.writeHead(200, { 'Content-Type': 'font/ttf', 'Cache-Control': 'no-store' });
        res.end(font);
      },
      '/font-slow.ttf': () =>
        later(Number(url.searchParams.get('ms') || 3200), () => {
          res.writeHead(200, { 'Content-Type': 'font/ttf', 'Cache-Control': 'no-store' });
          res.end(font);
        }),
      '/font-html.woff2': () => html(200, '<!doctype html><title>not a font</title>'),
      '/font-404.woff2': () => html(404, 'missing font'),
    };
    const fontPage = (src) =>
      html(
        200,
        PAGE('<p class="t">Font check A</p>', `<style>@font-face{font-family:T;src:${src}} .t{font-family:T, sans-serif}</style>`),
      );
    if (p === '/font-good-page') return fontPage('url(/font-ok.ttf) format("truetype")');
    if (p === '/font-html-page') return fontPage('url(/font-html.woff2) format("woff2")');
    if (p === '/font-fallback-page') return fontPage('url(/font-404.woff2) format("woff2"), url(/font-ok.ttf) format("truetype")');
    if (p === '/font-allfail-page') return fontPage('url(/font-404.woff2) format("woff2"), url(/font-html.woff2) format("woff2")');
    if (p === '/font-slow-page') return fontPage('url(/font-slow.ttf?ms=3200) format("truetype")');
    const route = routes[p];
    if (route) return route();
    html(404, PAGE('<h1>No such fixture</h1>'));
  });
  server.on('connection', (s) => {
    sockets.add(s);
    s.on('close', () => sockets.delete(s));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const close = () =>
    new Promise((resolve) => {
      for (const s of sockets) s.destroy();
      server.close(() => resolve());
    });
  return { origin, counts, close };
}
