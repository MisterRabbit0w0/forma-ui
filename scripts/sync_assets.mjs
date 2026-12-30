#!/usr/bin/env node
/**
 * Syncs canonical asset libraries from skills/forma-ui/assets/ into site/assets/:
 * - skills/forma-ui/assets/primitives/ -> site/assets/primitives/
 * - skills/forma-ui/assets/styles/*.css -> site/assets/styles/
 * Keeps the GitHub Pages showcase running the exact same decoupled primitives
 * and opt-in style presets shipped by `npx skills add`.
 */

import fs from 'node:fs';
import path from 'node:path';

const LEGACY_DST = path.resolve('site/primitives');
const GROUPS = [
  {
    name: 'primitives',
    src: path.resolve('skills/forma-ui/assets/primitives'),
    dst: path.resolve('site/assets/primitives'),
    filter: (name) => /\.(js|css)$/.test(name),
  },
  {
    name: 'styles',
    src: path.resolve('skills/forma-ui/assets/styles'),
    dst: path.resolve('site/assets/styles'),
    filter: (name) => name.endsWith('.css'),
  },
];

fs.rmSync(LEGACY_DST, { recursive: true, force: true });

for (const group of GROUPS) {
  fs.rmSync(group.dst, { recursive: true, force: true });
  fs.mkdirSync(group.dst, { recursive: true });

  const files = fs.readdirSync(group.src).filter(group.filter).sort();
  for (const name of files) {
    const srcPath = path.join(group.src, name);
    if (!fs.statSync(srcPath).isFile()) continue;
    fs.copyFileSync(srcPath, path.join(group.dst, name));
  }
  console.log(`Synced ${files.length} ${group.name} -> site/assets/${group.name}/`);
}
