import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PUBLIC_HTML_PATH = path.join(__dirname, 'resume-public.html');
const PUBLIC_PDF_PATH = path.join(ROOT_DIR, 'public', 'Kurt-Stanley-Resume.pdf');
const PRIVATE_DIR = path.join(__dirname, 'private');
const PRIVATE_CONTACT_PATH = path.join(PRIVATE_DIR, 'contact.json');
const PRIVATE_HTML_PATH = path.join(PRIVATE_DIR, 'resume-private.html');
const PRIVATE_PDF_PATH = path.join(PRIVATE_DIR, 'Kurt-Stanley-Talastas-Resume.pdf');
const PRIVATE_PHOTO_FILE = path.join(PRIVATE_DIR, 'kurt-2x2.jpg');
const PRIVATE_PHOTO_HTML_PATH = path.join(PRIVATE_DIR, 'resume-private-photo.html');
const PRIVATE_PHOTO_PDF_PATH = path.join(PRIVATE_DIR, 'Kurt-Stanley-Talastas-Resume-Photo.pdf');

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function findBrowserExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error('Could not find Google Chrome or Microsoft Edge executable for headless PDF generation.');
}

function getPdfPageCount(pdfPath) {
  const bytes = fs.readFileSync(pdfPath);
  const latin1 = bytes.toString('latin1');
  const pageMatches = latin1.match(/\/Type\s*\/Page\b(?!s)/g);
  if (pageMatches && pageMatches.length > 0) {
    return pageMatches.length;
  }
  const pagesMatch = latin1.match(/\/Type\s*\/Pages\b[\s\S]*?\/Count\s+(\d+)/);
  if (pagesMatch) {
    return Number(pagesMatch[1]);
  }
  throw new Error(`Unable to determine PDF page count for ${pdfPath}`);
}

function printHtmlToPdf(browserPath, htmlPath, pdfPath) {
  fs.mkdirSync(path.dirname(pdfPath), { recursive: true });
  const fileUrl = pathToFileURL(htmlPath).href;
  execFileSync(
    browserPath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--no-pdf-header-footer',
      `--print-to-pdf=${pdfPath}`,
      fileUrl,
    ],
    { stdio: 'pipe' }
  );
  const pages = getPdfPageCount(pdfPath);
  if (pages !== 1) {
    throw new Error(`Expected 1 page in ${pdfPath}, but generated ${pages} pages.`);
  }
  return pages;
}

export function renderResumeHtml({ includePhone, phone, includePhoto = false }) {
  const contactParts = ['Dasmariñas, Cavite, Philippines'];
  if (includePhone && phone) {
    contactParts.push(phone.trim());
  }
  contactParts.push('<a href="mailto:kurtstanleytalastas@gmail.com">kurtstanleytalastas@gmail.com</a>');

  const photoUrl = pathToFileURL(PRIVATE_PHOTO_FILE).href;
  const objectiveMarkup = `<section aria-labelledby="sec-objective">
        <h2 id="sec-objective">Summary</h2>
        <p>4th-year BSIT student currently completing a 486-hour on-site IT Internship (OJT) at Reliance Producer Cooperative, preparing for full-time Junior / Full-Stack Web Developer roles starting April 2027 (Cavite, Metro Manila, or remote). Experienced in building and deploying production web applications, REST APIs, and multi-tenant systems with Laravel, React, Next.js, TypeScript, and PostgreSQL.</p>
      </section>`;

  const topBlockMarkup = includePhoto
    ? `<header class="header-with-photo">
        <div class="header-text">
          <h1>KURT STANLEY R. TALASTAS</h1>
          <p class="contact-line">${contactParts.join(' | ')}</p>
          <p class="contact-line">
            <a href="https://kurt-stanley-portfolio.vercel.app/">kurt-stanley-portfolio.vercel.app</a> |
            <a href="https://www.linkedin.com/in/kurt-stanley-talastas-9239623b0">linkedin.com/in/kurt-stanley-talastas-9239623b0</a><br />
            <a href="https://github.com/kurtapexlegends-bot">github.com/kurtapexlegends-bot</a>
          </p>
        </div>
        <img class="photo-2x2" src="${photoUrl}" alt="Kurt Stanley R. Talastas 2x2 ID Photo" />
      </header>
      ${objectiveMarkup}`
    : `<header class="header-centered">
        <h1>KURT STANLEY R. TALASTAS</h1>
        <p class="contact-line">${contactParts.join(' | ')}</p>
        <p class="contact-line">
          <a href="https://kurt-stanley-portfolio.vercel.app/">kurt-stanley-portfolio.vercel.app</a> |
          <a href="https://www.linkedin.com/in/kurt-stanley-talastas-9239623b0">linkedin.com/in/kurt-stanley-talastas-9239623b0</a> |
          <a href="https://github.com/kurtapexlegends-bot">github.com/kurtapexlegends-bot</a>
        </p>
      </header>
      ${objectiveMarkup}`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Kurt Stanley R. Talastas — Resume</title>
    <style>
      @page {
        size: letter;
        margin: ${includePhoto ? '0.28in 0.42in' : '0.4in 0.48in'};
      }

      * {
        box-sizing: border-box;
      }

      html,
      body {
        margin: 0;
        padding: 0;
        background: #ffffff;
        color: #000000;
        font-family: "Times New Roman", Times, Georgia, serif;
        font-size: ${includePhoto ? '8.35pt' : '9.25pt'};
        line-height: ${includePhoto ? '1.13' : '1.24'};
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }

      a {
        color: #000000;
        text-decoration: none;
      }

      .header-centered {
        text-align: center;
        margin-bottom: 5pt;
      }

      .header-with-photo {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 14pt;
        margin-bottom: 4pt;
      }

      .header-text {
        flex: 1;
        min-width: 0;
      }

      .photo-2x2 {
        width: 2in;
        height: 2in;
        object-fit: cover;
        object-position: center top;
        border: 1px solid #000000;
        flex-shrink: 0;
      }

      h1 {
        margin: 0 0 2pt 0;
        font-size: 16.5pt;
        font-weight: 700;
        letter-spacing: 0.04em;
        line-height: 1.15;
      }

      .contact-line {
        margin: 0;
        font-size: 9.25pt;
        line-height: 1.24;
      }

      h2 {
        margin: ${includePhoto ? '4pt 0 2pt 0' : '7pt 0 3pt 0'};
        padding-bottom: 1.5pt;
        font-size: ${includePhoto ? '9.25pt' : '10pt'};
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        border-bottom: 1px solid #000000;
      }

      p {
        margin: 0;
      }

      .row-header {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 10pt;
      }

      .row-header strong {
        font-weight: 700;
      }

      .row-right {
        white-space: nowrap;
        flex-shrink: 0;
      }

      .sub-line {
        font-style: italic;
        margin-top: 0.5pt;
      }

      .edu-coursework {
        margin-top: ${includePhoto ? '1.5pt' : '2pt'};
      }

      .skills-list {
        margin: 0;
        padding: 0;
        list-style: none;
      }

      .skills-list li {
        margin-bottom: ${includePhoto ? '0.75pt' : '1.25pt'};
      }

      .skills-list li:last-child {
        margin-bottom: 0;
      }

      .entry {
        margin-bottom: ${includePhoto ? '2.5pt' : '4.5pt'};
      }

      .entry:last-child {
        margin-bottom: 0;
      }

      .entry-meta {
        font-style: italic;
        margin-top: 0.5pt;
        margin-bottom: ${includePhoto ? '1pt' : '1.5pt'};
      }

      .bullets {
        margin: 0;
        padding-left: 13pt;
      }

      .bullets li {
        margin-bottom: ${includePhoto ? '0.75pt' : '1.25pt'};
      }

      .bullets li:last-child {
        margin-bottom: 0;
      }
    </style>
  </head>
  <body>
    <main>
      ${topBlockMarkup}

      <section aria-labelledby="sec-education">
        <h2 id="sec-education">Education</h2>
        <div class="row-header">
          <strong>National College of Science and Technology (NCST)</strong>
          <span class="row-right">Dasmariñas, Cavite</span>
        </div>
        <div class="row-header sub-line">
          <span>Bachelor of Science in Information Technology (BSIT)</span>
          <span class="row-right">2023 – Expected April 2027</span>
        </div>
        <p class="edu-coursework"><strong>Relevant Coursework:</strong> Web Application Development, Database Management Systems, Object-Oriented Programming, Systems Integration &amp; Architecture, Software Engineering, Information Assurance &amp; Security</p>
      </section>

      <section aria-labelledby="sec-skills">
        <h2 id="sec-skills">Technical Skills</h2>
        <ul class="skills-list">
          <li><strong>Languages:</strong> TypeScript, JavaScript (ES2024), PHP 8.2+, SQL, HTML5, CSS3</li>
          <li><strong>Frontend:</strong> React 18/19, Next.js (App Router), Inertia.js, Tailwind CSS, Three.js / React Three Fiber, Framer Motion</li>
          <li><strong>Backend &amp; Databases:</strong> Laravel 12, Node.js, Express, REST APIs, PostgreSQL (Neon), MySQL, Supabase (Real-Time)</li>
          <li><strong>Tools, APIs &amp; Testing:</strong> Git, GitHub, Vercel, PHPUnit, Playwright, Zod, PayMongo/Lalamove APIs, Electron, VS Code API</li>
        </ul>
      </section>

      <section aria-labelledby="sec-experience">
        <h2 id="sec-experience">Experience</h2>
        <article class="entry">
          <div class="row-header">
            <strong>Reliance Producer Cooperative</strong>
            <span class="row-right">Carmona, Cavite (On-site)</span>
          </div>
          <div class="row-header entry-meta">
            <span>IT Intern (OJT · 486 Hours)</span>
            <span class="row-right">Dec 2026 – Present</span>
          </div>
          <ul class="bullets">
            <li>Supporting internal software tools, systems/data workflows, and day-to-day technical troubleshooting across on-site cooperative operations.</li>
          </ul>
        </article>
      </section>

      <section aria-labelledby="sec-projects">
        <h2 id="sec-projects">Projects</h2>

        <article class="entry">
          <div class="row-header">
            <strong>LikhangKamay — Clayworks ERP &amp; 3D E-Commerce Marketplace</strong>
            <span class="row-right">Feb 2026 – Nov 2026</span>
          </div>
          <div class="row-header entry-meta">
            <span>Sole System Developer (4-Member BSIT Capstone Team) | Laravel 12, React, Inertia.js, PostgreSQL, Three.js</span>
            <span class="row-right"><a href="https://likhangkamay.app/">likhangkamay.app</a></span>
          </div>
          <ul class="bullets">
            <li>Engineered an integrated ERP and 3D e-commerce platform end-to-end as the sole developer of a 4-member capstone team, deployed live on Vercel and Neon PostgreSQL.</li>
            <li>Built an interactive 360-degree Three.js / React Three Fiber .glb/.gltf product viewer per variant alongside multi-tenant RBAC (super_admin, artisan, staff, buyer) and single-device session guards.</li>
            <li>Integrated PayMongo HMAC payment webhooks, Lalamove courier booking, Supabase real-time chat, and automated payroll ledger synchronization verified by 490 automated tests (3,281 passing assertions).</li>
          </ul>
        </article>

        <article class="entry">
          <div class="row-header">
            <strong>Pastil ni Liling — Multi-Tenant Franchise &amp; Hub Operations System</strong>
            <span class="row-right">May 2026 – Oct 2026</span>
          </div>
          <div class="entry-meta">
            Independent Full-Stack Developer (Client Project, Pre-Deployment) | Next.js, React 19, TypeScript, Laravel, PostgreSQL
          </div>
          <ul class="bullets">
            <li>Developed a custom headless Laravel REST API (Sanctum, Spatie Permission RBAC) and Next.js App Router storefront and hub administration portal for a local food franchise business.</li>
            <li>Enforced strict hub_id multi-tenant isolation across cashier, franchise, and admin endpoints using ACID transactions and soft-delete safeguards to prevent cross-branch data leaks.</li>
            <li>Implemented an InvalidatesAnalyticsCache model trait to keep branch inventory, payroll, and expense analytics synchronized without stale cache rollups.</li>
          </ul>
        </article>

        <article class="entry">
          <div class="row-header">
            <strong>Interactive Event Invitation &amp; RSVP Admin Portal</strong>
            <span class="row-right">2026</span>
          </div>
          <div class="row-header entry-meta">
            <span>Independent Frontend Developer (Client Project) | Next.js 15, TypeScript, Tailwind CSS, Framer Motion, Zod</span>
            <span class="row-right"><a href="https://linggit-first-birthday.vercel.app/">linggit-first-birthday.vercel.app</a></span>
          </div>
          <ul class="bullets">
            <li>Delivered a live mobile-first animated digital invitation featuring tap-to-open transitions, Google Maps/Waze venue links, and downloadable calendar events for a private family event.</li>
            <li>Built a protected RSVP management portal with Zod schema validation, persistent Vercel Blob guest/media storage, offline confirmation tracking, live guest search, and one-click CSV export.</li>
          </ul>
        </article>

        <article class="entry">
          <div class="row-header">
            <strong>Antigravity Context Tracker — VS Code Extension &amp; CLI</strong>
            <span class="row-right">Aug 2026 – Sep 2026</span>
          </div>
          <div class="entry-meta">
            Creator &amp; Maintainer | TypeScript, VS Code API, Node.js, Webview UI, CLI
          </div>
          <ul class="bullets">
            <li>Built a TypeScript VS Code extension and standalone Node.js CLI that monitors AI coding session transcripts in real time via an interactive Webview dashboard with token capacity risk gauges.</li>
            <li>Engineered in-place transcript compaction that reclaims 80%–95% of session tokens while creating automatic .bak backups for one-click session recovery.</li>
          </ul>
        </article>
      </section>

      <section aria-labelledby="sec-seminars">
        <h2 id="sec-seminars">Seminars &amp; Training</h2>
        <div class="row-header">
          <span><strong>Cloud Security &amp; Data Protection: Safeguarding Your Digital Future</strong> — <em>Webinar Participant</em></span>
          <span class="row-right">September 19, 2026</span>
        </div>
        <div class="row-header" style="margin-top: 1.5pt;">
          <span><strong>DevOps Revolution: Transforming the Way Software is Built</strong> — <em>Webinar Participant</em></span>
          <span class="row-right">March 14, 2026</span>
        </div>
      </section>
    </main>
  </body>
</html>
`;
}

function main() {
  const browserPath = findBrowserExecutable();

  const publicHtml = renderResumeHtml({ includePhone: false, phone: '' });
  fs.writeFileSync(PUBLIC_HTML_PATH, publicHtml, 'utf8');
  const publicPages = printHtmlToPdf(browserPath, PUBLIC_HTML_PATH, PUBLIC_PDF_PATH);
  console.log(`Generated public resume (${publicPages} page): ${PUBLIC_PDF_PATH}`);

  if (fs.existsSync(PRIVATE_CONTACT_PATH)) {
    const contactRaw = JSON.parse(fs.readFileSync(PRIVATE_CONTACT_PATH, 'utf8'));
    const phone = typeof contactRaw.phone === 'string' ? escapeHtml(contactRaw.phone.trim()) : '';
    if (!phone) {
      throw new Error(`Missing "phone" string in ${PRIVATE_CONTACT_PATH}`);
    }
    const privateHtml = renderResumeHtml({ includePhone: true, phone, includePhoto: false });
    fs.writeFileSync(PRIVATE_HTML_PATH, privateHtml, 'utf8');
    const privatePages = printHtmlToPdf(browserPath, PRIVATE_HTML_PATH, PRIVATE_PDF_PATH);
    console.log(`Generated private resume (${privatePages} page): ${PRIVATE_PDF_PATH}`);

    if (fs.existsSync(PRIVATE_PHOTO_FILE)) {
      const photoHtml = renderResumeHtml({ includePhone: true, phone, includePhoto: true });
      fs.writeFileSync(PRIVATE_PHOTO_HTML_PATH, photoHtml, 'utf8');
      const photoPages = printHtmlToPdf(browserPath, PRIVATE_PHOTO_HTML_PATH, PRIVATE_PHOTO_PDF_PATH);
      console.log(`Generated 2x2 photo resume (${photoPages} page): ${PRIVATE_PHOTO_PDF_PATH}`);
    }
  } else {
    console.log(`Skipped private resume (${PRIVATE_CONTACT_PATH} not found).`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
