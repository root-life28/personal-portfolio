import fs from 'node:fs';
import path from 'node:path';

/**
 * Post-build static output integrity & internal link/asset verifier.
 * Validates dist/ routes, internal links, asset references, canonical URLs,
 * custom domain CNAME, custom 404.html, zero SVG artifacts, and absence of
 * development-only pages or forbidden placeholder strings.
 */

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const EXPECTED_ORIGIN = 'https://muzahidul.xyz';
const EXPECTED_CNAME = 'muzahidul.xyz';

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

function resolveDistTarget(urlPath: string): string | null {
  const clean = urlPath.split('#')[0]!.split('?')[0]!;
  if (!clean.startsWith('/')) return null;

  const rel = clean.replace(/^\/+/, '');
  if (rel === '') {
    const indexFile = path.join(DIST_DIR, 'index.html');
    return fs.existsSync(indexFile) ? indexFile : null;
  }

  const direct = path.join(DIST_DIR, rel);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) {
    return direct;
  }

  const asDirIndex = path.join(DIST_DIR, rel, 'index.html');
  if (fs.existsSync(asDirIndex) && fs.statSync(asDirIndex).isFile()) {
    return asDirIndex;
  }

  return null;
}

function main(): void {
  const errors: string[] = [];

  if (!fs.existsSync(DIST_DIR)) {
    console.error(
      'ERROR: dist/ directory does not exist. Run npm run build first.',
    );
    process.exit(1);
  }

  const allFiles = walkFiles(DIST_DIR);
  const htmlFiles = allFiles.filter((file) => file.endsWith('.html'));

  // 1. Custom domain CNAME verification
  const cnamePath = path.join(DIST_DIR, 'CNAME');
  if (!fs.existsSync(cnamePath)) {
    errors.push('Missing dist/CNAME for custom domain muzahidul.xyz');
  } else {
    const cnameValue = fs.readFileSync(cnamePath, 'utf8').trim();
    if (cnameValue !== EXPECTED_CNAME) {
      errors.push(
        `dist/CNAME mismatch: expected "${EXPECTED_CNAME}", got "${cnameValue}"`,
      );
    }
  }

  // 2. Custom 404.html verification for GitHub Pages
  const notFoundPath = path.join(DIST_DIR, '404.html');
  if (!fs.existsSync(notFoundPath)) {
    errors.push('Missing dist/404.html required for GitHub Pages custom 404');
  }

  // 3. Zero SVG artifacts under SEC-001
  const svgFiles = allFiles.filter((file) =>
    file.toLowerCase().endsWith('.svg'),
  );
  if (svgFiles.length > 0) {
    errors.push(
      `SVG artifacts forbidden under SEC-001 found in dist/: ${svgFiles.map((f) => path.relative(DIST_DIR, f)).join(', ')}`,
    );
  }

  // 4. Development-only showcase must never appear in dist/
  if (fs.existsSync(path.join(DIST_DIR, 'design-system'))) {
    errors.push('Development-only /design-system/ leaked into dist/');
  }

  // 5. Inspect every HTML page for broken internal links/assets, canonicals, and prohibited strings
  let checkedLinks = 0;
  let checkedAssets = 0;
  let checkedCanonicals = 0;

  const attrPattern = /\b(href|src)=["']([^"']+)["']/g;
  const canonicalPattern =
    /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i;

  for (const htmlFile of htmlFiles) {
    const relFile = path.relative(DIST_DIR, htmlFile);
    const html = fs.readFileSync(htmlFile, 'utf8');

    if (html.includes('TEMPORARY ROUTE SHELL')) {
      errors.push(`${relFile}: contains "TEMPORARY ROUTE SHELL" placeholder`);
    }
    if (/\b(?:EB-2|NIW|USCIS)\b/i.test(html)) {
      errors.push(`${relFile}: contains prohibited immigration terminology`);
    }
    if (/<svg[\s>]/i.test(html)) {
      errors.push(`${relFile}: contains inline <svg> element`);
    }
    if (/href=["']#["']/i.test(html)) {
      errors.push(`${relFile}: contains dummy href="#" placeholder`);
    }

    // Verify canonical URL on every page except 404.html
    if (relFile !== '404.html') {
      const canonicalMatch = canonicalPattern.exec(html);
      if (!canonicalMatch) {
        errors.push(`${relFile}: missing <link rel="canonical">`);
      } else {
        checkedCanonicals++;
        const canonicalHref = canonicalMatch[1]!;
        if (!canonicalHref.startsWith(`${EXPECTED_ORIGIN}/`)) {
          errors.push(
            `${relFile}: canonical URL "${canonicalHref}" does not start with "${EXPECTED_ORIGIN}/"`,
          );
        }
        if (!canonicalHref.endsWith('/')) {
          errors.push(
            `${relFile}: canonical URL "${canonicalHref}" violates trailingSlash: "always"`,
          );
        }
      }
    }

    // Verify all internal href and src references resolve inside dist/
    for (const match of html.matchAll(attrPattern)) {
      const attr = match[1]!;
      const value = match[2]!.trim();

      if (
        value.startsWith('http://') ||
        value.startsWith('https://') ||
        value.startsWith('mailto:') ||
        value.startsWith('tel:') ||
        value.startsWith('#') ||
        value.startsWith('data:')
      ) {
        continue;
      }

      if (value.startsWith('/')) {
        const resolved = resolveDistTarget(value);
        if (attr === 'href') checkedLinks++;
        else checkedAssets++;

        if (!resolved) {
          errors.push(`${relFile}: broken internal ${attr}="${value}"`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(
      `Build integrity verification failed (${errors.length} error(s)):`,
    );
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `Build integrity passed: ${htmlFiles.length} HTML files, ${checkedLinks} internal hrefs, ${checkedAssets} asset srcs, ${checkedCanonicals} canonical URLs, CNAME=${EXPECTED_CNAME}, 404.html present, 0 SVGs.`,
  );
}

main();
