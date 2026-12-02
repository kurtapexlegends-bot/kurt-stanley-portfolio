import portfolioJson from '../src/data/portfolio.json';
import type { PortfolioData } from '../src/data/portfolioSchema';

const SITE_ORIGIN = 'https://kurt-stanley-portfolio.vercel.app';
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;
const PROJECT_ID_REGEX = /^[a-z0-9-]+$/;
const CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';

const PORTFOLIO_DATA = portfolioJson as unknown as PortfolioData;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface OgMetadata {
  title: string;
  description: string;
  image: string;
  url: string;
  refreshPath: string;
  siteName: string;
}

function resolveMetadata(rawProjectId: string | null): OgMetadata {
  const { profile, projects } = PORTFOLIO_DATA;
  const projectId = rawProjectId?.trim() ?? '';
  const project =
    projectId && PROJECT_ID_REGEX.test(projectId)
      ? projects.find((item) => item.id === projectId)
      : undefined;

  if (!project) {
    return {
      title: `${profile.name} — ${profile.role}`,
      description: profile.headline,
      image: DEFAULT_OG_IMAGE,
      url: `${SITE_ORIGIN}/`,
      refreshPath: '/',
      siteName: profile.name,
    };
  }

  const encodedId = encodeURIComponent(project.id);
  const image =
    project.imageUrl && project.imageUrl.startsWith('/')
      ? `${SITE_ORIGIN}${project.imageUrl}`
      : DEFAULT_OG_IMAGE;

  return {
    title: `${project.title} — ${profile.name}`,
    description: project.summary,
    image,
    url: `${SITE_ORIGIN}/?project=${encodedId}`,
    refreshPath: `/?project=${encodedId}`,
    siteName: profile.name,
  };
}

function renderOgHtml(meta: OgMetadata): string {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const image = escapeHtml(meta.image);
  const url = escapeHtml(meta.url);
  const refreshPath = escapeHtml(meta.refreshPath);
  const siteName = escapeHtml(meta.siteName);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${siteName}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:url" content="${url}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta http-equiv="refresh" content="0;url=${refreshPath}" />
  </head>
  <body>
    <p>Redirecting to <a href="${refreshPath}">${title}</a>...</p>
  </body>
</html>`;
}

export default {
  async fetch(request: Request): Promise<Response> {
    const method = request.method.toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: {
          Allow: 'GET, HEAD',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }

    const requestUrl = new URL(request.url);
    const meta = resolveMetadata(requestUrl.searchParams.get('project'));
    const html = renderOgHtml(meta);

    return new Response(method === 'HEAD' ? null : html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': CACHE_CONTROL,
        'X-Content-Type-Options': 'nosniff',
      },
    });
  },
};
