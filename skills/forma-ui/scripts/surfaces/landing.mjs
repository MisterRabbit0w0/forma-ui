/**
 * --surface landing: persuasion, brand, launch, product, and pricing pages.
 *
 * `audit` runs inside the page, so it must be self-contained. It gets the shared page helpers
 * and returns advisory strings.
 */
export function audit(lib) {
  const { vw, vh, isVisible } = lib;
  // Phone headlines are legitimately closer to body size.
  if (vw < 1024) return [];

  // Browsers draw an unstyled h1 at 2em, so 2x or less means the headline was never really set.
  const DEFAULT_RATIO = 2;
  const sizeOf = (el) => parseFloat(getComputedStyle(el).fontSize) || 0;
  const weightOf = (text) => (text.match(/[㐀-鿿぀-ヿ가-힯]/g) || []).length * 2 + (text.match(/[A-Za-zÀ-ɏ]/g) || []).length;
  const inFirstScreen = (el) => {
    const r = el.getBoundingClientRect();
    return r.top < vh && r.bottom > 0;
  };

  // Without a readable h1 the headline may be an image or canvas, so there is nothing to compare.
  const h1 = Array.from(document.querySelectorAll('h1')).find((el) => isVisible(el) && inFirstScreen(el) && weightOf(el.textContent || '') > 0);
  if (!h1) return [];

  // The h1 can be a small product name above a larger slogan, so take the largest words in the first screen.
  let headline = { size: sizeOf(h1), text: h1.textContent };
  const bodySizes = new Map();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    const text = walker.currentNode.data.trim();
    const weight = weightOf(text);
    if (!weight || !el || el.closest('script, style, noscript, svg') || !isVisible(el)) continue;
    const size = sizeOf(el);
    if (weight >= 8 && size > headline.size && inFirstScreen(el)) headline = { size, text };
    const block = el.closest('p, li, dd, blockquote');
    if (block && !el.closest('nav, footer, table') && weightOf(block.textContent || '') >= 40) bodySizes.set(size, (bodySizes.get(size) || 0) + weight);
  }
  const body = Array.from(bodySizes).sort((a, b) => b[1] - a[1])[0];
  if (!body) return [];

  const ratio = headline.size / body[0];
  if (ratio > DEFAULT_RATIO) return [];
  return [
    `Landing headline is barely larger than body text ("${headline.text.replace(/\s+/g, ' ').trim().slice(0, 24)}" at ${Math.round(headline.size)}px, ${ratio.toFixed(1)}x the ${Math.round(body[0])}px body) — aim for 3.5-5x so the first screen has a clear lead.`,
  ];
}
