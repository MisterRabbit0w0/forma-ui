/**
 * Forma UI — Reicon-spec Icon Primitives (icons.js)
 * Strictly follows Reicon geometry (https://reicon.dev/docs):
 * 18px glyph, 1.5px stroke, round caps/joins, centered in a 24x24 transparent box.
 */

export const ICONS = Object.freeze({
  forma: '<rect x="3.5" y="3.5" width="17" height="17" rx="5.5"/><circle cx="12" cy="12" r="3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3.5v2M12 18.5v2M5.99 5.99l1.41 1.41M16.6 16.6l1.41 1.41M3.5 12h2M18.5 12h2M5.99 18.01l1.41-1.41M16.6 7.4l1.41-1.41"/>',
  moon: '<path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5Z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M6 15H5.5A2.5 2.5 0 0 1 3 12.5v-7A2.5 2.5 0 0 1 5.5 3h7A2.5 2.5 0 0 1 15 5.5V6"/>',
  check: '<path d="M5.5 12.5 10 17l8.5-9.5"/>',
  arrowUpRight: '<path d="M7 17 17 7"/><path d="M9 7h8v8"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13.5 6.5 5.5 5.5-5.5 5.5"/>',
  volumeOn: '<path d="M5.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"/><path d="M16 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18.5 7.5a6.5 6.5 0 0 1 0 9"/>',
  volumeOff: '<path d="M5.5 9.5h3l4.5-3.5v12l-4.5-3.5h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"/><path d="m16.5 9.5 4 5M20.5 9.5l-4 5"/>',
  layers: '<path d="m12 4 8 4.5-8 4.5-8-4.5L12 4Z"/><path d="m4 13 8 4.5 8-4.5"/>',
  type: '<path d="M5 6.5h14"/><path d="M12 6.5v11.5"/><path d="M9 18h6"/>',
  wave: '<path d="M3.5 13c2.5-6 4.5 6 7 0s4.5 4.5 6.5-.5c1-2.5 2-2.5 3.5-.5"/>',
  triangle: '<path d="M4.5 18.5 19.5 5.5v13H4.5Z"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--bg, #fff)"/><circle cx="15" cy="17" r="2" fill="var(--bg, #fff)"/>',
  code: '<path d="m8.5 8-4 4 4 4"/><path d="m15.5 8 4 4-4 4"/>',
  chevronRight: '<path d="m9.5 6.5 5.5 5.5-5.5 5.5"/>',
  close: '<path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/>',
});

export function iconMarkup(name, label = '') {
  const path = ICONS[name] || ICONS.forma;
  const a11y = label
    ? `role="img" aria-label="${label}"`
    : 'aria-hidden="true"';
  return `<span class="f-icon" ${a11y}><svg viewBox="0 0 24 24">${path}</svg></span>`;
}
