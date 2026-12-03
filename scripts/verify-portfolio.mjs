import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

/**
 * Recursively collect file paths matching a predicate.
 */
function walkFiles(dir, predicate) {
  const results = [];
  if (!existsSync(dir)) return results;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath, predicate));
    } else if (entry.isFile() && predicate(fullPath, entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

function toPosix(filePath) {
  return relative(ROOT, filePath).split('\\').join('/');
}

function countLines(content) {
  if (content.length === 0) return 0;
  return content.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

// 1. Line-count guardrail: all .ts/.tsx under src/ and api/ strictly < 500 lines
function checkLineLimits() {
  const limit = 500;
  const targets = [
    ...walkFiles(join(ROOT, 'src'), (p) => p.endsWith('.ts') || p.endsWith('.tsx')),
    ...walkFiles(join(ROOT, 'api'), (p) => p.endsWith('.ts') || p.endsWith('.tsx')),
  ];

  const violations = [];
  for (const file of targets) {
    const lines = countLines(readFileSync(file, 'utf8'));
    if (lines >= limit) {
      violations.push(`${toPosix(file)} (${lines} lines)`);
    }
  }

  return {
    name: 'Source file line limit (<500)',
    status: violations.length === 0 ? 'PASS' : 'FAIL',
    detail:
      violations.length === 0
        ? `${targets.length} .ts/.tsx files checked`
        : `${violations.length} violation(s): ${violations.join(', ')}`,
  };
}

// 2. JSON validity: src/data/portfolio.json and vercel.json
function checkJsonFiles() {
  const files = ['src/data/portfolio.json', 'vercel.json'];
  const errors = [];
  const parsed = {};

  for (const rel of files) {
    const fullPath = join(ROOT, rel);
    try {
      parsed[rel] = JSON.parse(readFileSync(fullPath, 'utf8'));
    } catch (err) {
      errors.push(`${rel}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return {
    result: {
      name: 'JSON validity (portfolio & vercel)',
      status: errors.length === 0 ? 'PASS' : 'FAIL',
      detail: errors.length === 0 ? `${files.join(', ')} valid` : errors.join(' | '),
    },
    parsed,
  };
}

// 3. CSP inline script SHA-256 hash matches vercel.json
function checkCspScriptHash(vercelConfig) {
  const indexPath = join(ROOT, 'index.html');
  const html = readFileSync(indexPath, 'utf8');

  // Match inline executable <script> blocks (no src attribute, no non-JS type like application/ld+json)
  const scriptRegex = /<script(?![^>]*\bsrc=)(?![^>]*\btype\s*=\s*["']application\/ld\+json["'])[^>]*>([\s\S]*?)<\/script>/gi;
  const matches = [...html.matchAll(scriptRegex)];

  if (matches.length === 0) {
    return {
      name: 'Inline theme script CSP SHA-256',
      status: 'FAIL',
      detail: 'No inline <script> found in index.html',
    };
  }

  const inlineScript = matches[0][1];
  const expectedHash = `sha256-${createHash('sha256').update(inlineScript, 'utf8').digest('base64')}`;

  if (!vercelConfig || !Array.isArray(vercelConfig.headers)) {
    return {
      name: 'Inline theme script CSP SHA-256',
      status: 'FAIL',
      detail: 'vercel.json missing headers array',
    };
  }

  const rootRule = vercelConfig.headers.find((h) => h.source === '/(.*)');
  const cspHeader = rootRule?.headers?.find(
    (h) => typeof h.key === 'string' && h.key.toLowerCase() === 'content-security-policy',
  );

  if (!cspHeader || typeof cspHeader.value !== 'string') {
    return {
      name: 'Inline theme script CSP SHA-256',
      status: 'FAIL',
      detail: 'No Content-Security-Policy header found for /(.*) in vercel.json',
    };
  }

  const hasHash = cspHeader.value.includes(`'${expectedHash}'`);
  return {
    name: 'Inline theme script CSP SHA-256',
    status: hasHash ? 'PASS' : 'FAIL',
    detail: hasHash
      ? expectedHash
      : `Expected '${expectedHash}' in vercel.json CSP script-src`,
  };
}

// 4. Production bundle isolation: zero dev-only CMS editor, key-hash, or dev-middleware strings in dist/assets/*.js
function checkDistAdminIsolation() {
  const distDir = join(ROOT, 'dist');
  const assetsDir = join(distDir, 'assets');
  const forbidden = [
    'AdminEditor',
    'AdminGate',
    'DevUnlockBar',
    'portfolio_overrides_v2',
    'kurtaccess_session_hash_v1',
    '/__kurtaccess/',
  ];

  if (!existsSync(distDir) || !existsSync(assetsDir)) {
    return {
      name: 'Prod bundle admin isolation',
      status: 'SKIP',
      detail: 'dist/assets not present (run npm run build first)',
    };
  }

  const jsFiles = walkFiles(assetsDir, (p) => extname(p) === '.js');
  const leaks = [];

  for (const file of jsFiles) {
    const content = readFileSync(file, 'utf8');
    for (const token of forbidden) {
      if (content.includes(token)) {
        leaks.push(`${toPosix(file)} -> "${token}"`);
      }
    }
  }

  return {
    name: 'Prod bundle admin isolation',
    status: leaks.length === 0 ? 'PASS' : 'FAIL',
    detail:
      leaks.length === 0
        ? `${jsFiles.length} bundle file(s) clean`
        : `${leaks.length} leak(s): ${leaks.join(', ')}`,
  };
}

// 5. Demo asset & route integrity under public/demos/
function checkDemoReferences() {
  const demosRoot = join(ROOT, 'public', 'demos');
  const publicRoot = join(ROOT, 'public');

  if (!existsSync(demosRoot)) {
    return {
      name: 'Demo /demos/ file references',
      status: 'PASS',
      detail: 'public/demos not present (0 files)',
    };
  }

  const targetFiles = walkFiles(
    demosRoot,
    (p, name) => p.endsWith('.html') || p.endsWith('.css') || name === 'routes.js',
  );

  const missing = new Set();
  let checkedRefs = 0;

  // Match /demos/... paths up to delimiters (quotes, parens, whitespace, query, hash, HTML tags)
  const demoPathRegex = /\/demos\/[^"'`\s()<>?#;\\]+/g;
  // Match relative .html targets in routes.js (e.g., "guest/storefront.html")
  const routeHtmlRegex = /["']([^"'`\s()<>?#;\\]+\.html)["']/g;

  for (const file of targetFiles) {
    const content = readFileSync(file, 'utf8');
    const relSource = toPosix(file);

    for (const match of content.matchAll(demoPathRegex)) {
      const rawRef = match[0];
      let decodedRef = rawRef;
      try {
        decodedRef = decodeURIComponent(rawRef);
      } catch {
        // Keep rawRef if malformed URI sequence
      }
      checkedRefs += 1;
      const diskPath = join(publicRoot, decodedRef.replace(/^\/+/, ''));
      if (!existsSync(diskPath) || !statSync(diskPath).isFile()) {
        missing.add(`${relSource} -> ${rawRef}`);
      }
    }

    if (file.endsWith('routes.js')) {
      const demoDir = dirname(file);
      for (const match of content.matchAll(routeHtmlRegex)) {
        const target = match[1];
        if (target.startsWith('/demos/')) continue; // already checked above
        checkedRefs += 1;
        const diskPath = resolve(demoDir, target.replace(/^\/+/, ''));
        if (!existsSync(diskPath) || !statSync(diskPath).isFile()) {
          missing.add(`${relSource} -> ${target}`);
        }
      }
    }
  }

  const missingList = [...missing];
  return {
    name: 'Demo /demos/ file references',
    status: missingList.length === 0 ? 'PASS' : 'FAIL',
    detail:
      missingList.length === 0
        ? `${checkedRefs} ref(s) across ${targetFiles.length} file(s) resolved`
        : `${missingList.length} missing: ${missingList.slice(0, 5).join('; ')}${
            missingList.length > 5 ? ` (+${missingList.length - 5} more)` : ''
          }`,
  };
}

function printSummary(results) {
  const statusWidth = 6;
  const nameWidth = Math.max(10, ...results.map((r) => r.name.length));
  const detailWidth = Math.max(10, ...results.map((r) => r.detail.length));

  const divider = `+-${'-'.repeat(statusWidth)}-+-${'-'.repeat(nameWidth)}-+-${'-'.repeat(detailWidth)}-+`;
  const row = (s, n, d) =>
    `| ${s.padEnd(statusWidth)} | ${n.padEnd(nameWidth)} | ${d.padEnd(detailWidth)} |`;

  console.log('');
  console.log('Portfolio CI Verification Summary');
  console.log(divider);
  console.log(row('STATUS', 'CHECK', 'DETAILS'));
  console.log(divider);
  for (const r of results) {
    console.log(row(r.status, r.name, r.detail));
  }
  console.log(divider);
  console.log('');
}

function main() {
  const jsonCheck = checkJsonFiles();
  const results = [
    checkLineLimits(),
    jsonCheck.result,
    checkCspScriptHash(jsonCheck.parsed['vercel.json']),
    checkDistAdminIsolation(),
    checkDemoReferences(),
  ];

  printSummary(results);

  const failed = results.filter((r) => r.status === 'FAIL');
  if (failed.length > 0) {
    console.error(`Verification failed: ${failed.length} check(s) did not pass.`);
    process.exit(1);
  }

  console.log('All portfolio verification checks passed.');
  process.exit(0);
}

main();
