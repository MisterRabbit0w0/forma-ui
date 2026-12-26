/**
 * --surface article: articles, docs, and other long-form reading.
 *
 * `audit` runs inside the page, so it must be self-contained. It gets the shared page helpers
 * and returns advisory strings.
 */
export function audit(lib) {
  const { isVisible } = lib;
  // Looser than the 40ic / 65ch the skill asks for, so only clearly long lines are reported.
  const MAX_CJK = 48;
  const MAX_LATIN = 100;
  const canvas = document.createElement('canvas').getContext('2d');

  const lines = [];
  for (const el of Array.from(document.querySelectorAll('p')).filter(isVisible)) {
    if (el.closest('nav, footer, aside, table, figure, [role=dialog]')) continue;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    const st = getComputedStyle(el);
    const size = parseFloat(st.fontSize) || 16;
    const width = el.clientWidth - (parseFloat(st.paddingLeft) || 0) - (parseFloat(st.paddingRight) || 0);
    const cjk = (text.match(/[㐀-鿿぀-ヿ가-힯]/g) || []).length;
    canvas.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const natural = canvas.measureText(text).width;
    // Paragraphs that fill less than two lines do not show how wide the column reads
    if (!width || natural < width * 1.5) continue;
    const isCjk = cjk > text.length * 0.3;
    const count = isCjk ? width / size : (width * text.length) / natural;
    lines.push({ count, isCjk, long: count > (isCjk ? MAX_CJK : MAX_LATIN), text });
  }
  const long = lines.filter((l) => l.long);
  if (long.length < 3 || long.length < lines.length / 2) return [];
  // Quote the median: the longest line is often a license note or a stray code block
  const typical = long.sort((a, b) => a.count - b.count)[Math.floor(long.length / 2)];
  return [
    `Reading lines are too long: ${long.length} of ${lines.length} paragraphs, typically ~${Math.round(typical.count)} ${typical.isCjk ? 'CJK characters' : 'characters'} per line ("${typical.text.slice(0, 24)}") — cap running text at about 40ic (CJK) or 65ch (Latin).`,
  ];
}
