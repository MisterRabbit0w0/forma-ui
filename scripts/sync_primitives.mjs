#!/usr/bin/env node
/**
 * Syncs canonical style-agnostic interaction mechanics from
 * skills/forma-ui/primitives/ into site/primitives/ so the GitHub Pages showcase
 * runs the exact same physics, motion, Safe Triangle, and intent code shipped
 * by `npx skills add`. Site-specific visual styling stays decoupled in site/.
 */

import fs from 'node:fs';
import path from 'node:path';

const SRC = path.resolve('skills/forma-ui/primitives');
const DST = path.resolve('site/primitives');

fs.rmSync(DST, { recursive: true, force: true });
fs.mkdirSync(DST, { recursive: true });

const files = fs.readdirSync(SRC).sort();
for (const name of files) {
  const srcPath = path.join(SRC, name);
  if (!fs.statSync(srcPath).isFile()) continue;
  fs.copyFileSync(srcPath, path.join(DST, name));
}

console.log(`Synced ${files.length} style-agnostic primitives -> site/primitives/`);
