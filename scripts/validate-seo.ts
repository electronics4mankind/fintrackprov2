// Build-time SEO validation: parses every JSON-LD block in index.html and in
// src (WebSite, Organization, FAQPage) and validates the route metadata
// registry. Runs via predev/prebuild; exits non-zero on schema errors.

import { readFileSync, readdirSync, statSync } from 'fs';
import { resolve, join } from 'path';

const errors: string[] = [];
const warnings: string[] = [];

const REQUIRED_BY_TYPE: Record<string, string[]> = {
  WebSite: ['name', 'url'],
  Organization: ['name', 'url'],
  FAQPage: ['mainEntity'],
  Article: ['headline'],
  BreadcrumbList: ['itemListElement'],
};

function validateJsonLd(source: string, raw: string) {
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    errors.push(`${source}: JSON-LD is not valid JSON — ${(e as Error).message}`);
    return;
  }
  const blocks = Array.isArray(parsed) ? parsed : [parsed];
  for (const block of blocks as Record<string, unknown>[]) {
    const type = String(block['@type'] ?? '');
    if (!block['@context']) errors.push(`${source}: JSON-LD missing @context`);
    if (!type) {
      errors.push(`${source}: JSON-LD missing @type`);
      continue;
    }
    const required = REQUIRED_BY_TYPE[type];
    if (!required) {
      warnings.push(`${source}: unknown schema type "${type}" (not validated)`);
      continue;
    }
    for (const key of required) {
      if (block[key] === undefined || block[key] === null || block[key] === '') {
        errors.push(`${source}: ${type} JSON-LD missing required property "${key}"`);
      }
    }
    if (type === 'FAQPage' && Array.isArray(block.mainEntity)) {
      (block.mainEntity as Record<string, unknown>[]).forEach((q, i) => {
        if (q['@type'] !== 'Question') errors.push(`${source}: FAQPage item ${i} is not a Question`);
        const answer = q.acceptedAnswer as Record<string, unknown> | undefined;
        if (!q.name) errors.push(`${source}: FAQPage item ${i} missing "name"`);
        if (!answer || !answer.text) errors.push(`${source}: FAQPage item ${i} missing acceptedAnswer.text`);
      });
    }
  }
}

// 1) index.html JSON-LD blocks
const html = readFileSync(resolve('index.html'), 'utf8');
const htmlBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
if (htmlBlocks.length === 0) errors.push('index.html: no JSON-LD found (expected WebSite + Organization)');
htmlBlocks.forEach((m, i) => validateJsonLd(`index.html block ${i + 1}`, m[1]));

const htmlTypes = htmlBlocks
  .map((m) => {
    try {
      return String(JSON.parse(m[1])['@type']);
    } catch {
      return '';
    }
  })
  .filter(Boolean);
for (const expected of ['WebSite', 'Organization']) {
  if (!htmlTypes.includes(expected)) errors.push(`index.html: missing sitewide ${expected} JSON-LD`);
}

// 2) Route JSON-LD declared in src (e.g. FAQPage on /faq)
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(tsx|ts)$/.test(full)) out.push(full);
  }
  return out;
}

const srcFiles = walk(resolve('src'));
let faqPageFound = false;
for (const file of srcFiles) {
  const content = readFileSync(file, 'utf8');
  if (content.includes("'@type': 'FAQPage'") || content.includes('"@type": "FAQPage"')) {
    faqPageFound = true;
    if (!content.includes('acceptedAnswer')) {
      errors.push(`${file}: FAQPage JSON-LD has no acceptedAnswer entries`);
    }
    if (!content.includes('@context')) {
      errors.push(`${file}: FAQPage JSON-LD missing @context`);
    }
  }
}
if (!faqPageFound) warnings.push('No FAQPage JSON-LD found in src (expected on /faq)');

// 3) Route metadata registry
const registry = readFileSync(resolve('src/lib/seoRoutes.ts'), 'utf8');
const paths = [...registry.matchAll(/path: '([^']+)'/g)].map((m) => m[1]);
const titles = [...registry.matchAll(/title:\s*\n?\s*'([^']+)'/g)].map((m) => m[1]);
const dupes = paths.filter((p, i) => paths.indexOf(p) !== i);
if (dupes.length) errors.push(`seoRoutes.ts: duplicate route paths — ${dupes.join(', ')}`);
titles.forEach((t) => {
  if (t.length > 60) warnings.push(`seoRoutes.ts: title longer than 60 chars — "${t}" (${t.length})`);
});

// Report
warnings.forEach((w) => console.warn(`[seo] warn: ${w}`));
if (errors.length) {
  errors.forEach((e) => console.error(`[seo] error: ${e}`));
  console.error(`[seo] validation failed with ${errors.length} error(s)`);
  process.exit(1);
}
console.log(
  `[seo] ok — ${htmlBlocks.length} sitewide JSON-LD block(s), ${paths.length} routes validated`,
);
