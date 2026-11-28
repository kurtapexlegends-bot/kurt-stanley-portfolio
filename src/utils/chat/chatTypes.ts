import type { PortfolioData, ProjectItem } from '../../data/portfolio';

export type ChatAction =
  | { type: 'project'; projectId: string; label: string }
  | { type: 'inquire'; serviceTitle: string; label: string }
  | {
      type: 'scroll';
      sectionId: 'work' | 'services' | 'experience' | 'contact';
      label: string;
    }
  | { type: 'copy-email'; label: string }
  | { type: 'resume'; label: string }
  | { type: 'external'; url: string; label: string };

export interface ChatConversationContext {
  lastProjectId?: string;
  lastTopic?:
    | 'project'
    | 'stack'
    | 'experience'
    | 'services'
    | 'availability'
    | 'contact';
  lastSkill?: string;
}

export interface ChatResponse {
  text: string;
  actions?: ChatAction[];
  nextContext?: ChatConversationContext;
}

export interface SkillCatalogEntry {
  label: string;
  category: string | null;
  terms: string[];
}

export const EDUCATION_REGEX =
  /\b(b\.s\.|b\.a\.|m\.s\.|bachelor|master|university|college|degree|school|graduated|education)\b/i;

export const STOP_WORDS = new Set([
  'about', 'above', 'across', 'after', 'against', 'almost', 'alone', 'along',
  'already', 'also', 'although', 'always', 'among', 'another', 'anybody',
  'anyone', 'anything', 'around', 'away', 'back', 'because', 'been', 'before',
  'behind', 'below', 'between', 'both', 'cannot', 'could', 'does', 'doing',
  'done', 'down', 'during', 'each', 'either', 'else', 'enough', 'even',
  'ever', 'every', 'everyone', 'everything', 'find', 'first', 'from', 'give',
  'goes', 'going', 'good', 'great', 'have', 'having', 'help', 'helps', 'here',
  'hers', 'herself', 'himself', 'however', 'into', 'itself', 'just', 'keep',
  'know', 'known', 'like', 'likely', 'little', 'long', 'look', 'made', 'make',
  'makes', 'many', 'maybe', 'might', 'more', 'most', 'much', 'must', 'myself',
  'name', 'need', 'needs', 'never', 'next', 'none', 'nothing', 'often', 'once',
  'only', 'other', 'others', 'ours', 'ourselves', 'over', 'part', 'people',
  'perhaps', 'please', 'possible', 'really', 'right', 'said', 'same', 'seem',
  'seems', 'several', 'shall', 'should', 'show', 'since', 'some', 'someone',
  'something', 'still', 'such', 'sure', 'take', 'tell', 'than', 'thank',
  'thanks', 'that', 'their', 'theirs', 'them', 'themselves', 'then', 'there',
  'these', 'they', 'thing', 'things', 'think', 'this', 'those', 'though',
  'through', 'thus', 'time', 'today', 'together', 'told', 'took', 'toward',
  'towards', 'under', 'until', 'upon', 'used', 'using', 'very', 'want',
  'wants', 'well', 'went', 'were', 'what', 'whatever', 'when', 'where',
  'whether', 'which', 'while', 'whom', 'whose', 'will', 'with', 'within',
  'without', 'would', 'your', 'yours', 'yourself', 'yourselves',
]);

const SKILL_ALIASES: Record<string, string[]> = {
  typescript: ['typescript', 'ts'],
  'javascript (es2024)': ['javascript', 'es2024', 'js'],
  'php 8.2+': ['php', 'php 8.2'],
  'html5 & css3': ['html', 'html5', 'css', 'css3'],
  'react 18/19': ['react', 'react 18', 'react 19'],
  'next.js': ['next.js', 'nextjs', 'next.js 15'],
  'inertia.js': ['inertia', 'inertia.js'],
  'tailwind css': ['tailwind css', 'tailwind', 'tailwindcss', 'tailwind css v4'],
  'three.js / framer motion': ['three.js', 'threejs', 'webgl', 'framer motion'],
  'laravel 12': ['laravel', 'laravel 12'],
  'node.js / express': ['node.js', 'nodejs', 'node', 'express'],
  'postgresql (neon)': ['postgresql', 'postgres', 'psql', 'neon'],
  'supabase real-time': ['supabase', 'supabase real-time', 'realtime'],
  'git & github': ['git', 'github'],
  'vercel serverless': ['vercel', 'vercel serverless', 'vercel blob'],
  'phpunit / playwright': ['phpunit', 'playwright', 'testing', 'tests'],
  'paymongo & lalamove apis': ['paymongo', 'lalamove', 'webhooks'],
  'electron & vs code api': ['electron', 'vs code', 'vscode', 'xterm.js'],
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function hasTerm(queryLower: string, term: string): boolean {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  const pattern = `(?:^|[^a-z0-9])${escapeRegExp(clean)}(?:$|[^a-z0-9])`;
  return new RegExp(pattern, 'i').test(queryLower);
}

export function hasAnyKeyword(queryLower: string, keywords: string[]): boolean {
  return keywords.some((kw) => hasTerm(queryLower, kw));
}

export function splitProjectTitle(title: string): {
  shortTitle: string;
  subtitle: string;
} {
  const parts = title.split(/\s+[—–]\s+/);
  return {
    shortTitle: parts[0]?.trim() || title,
    subtitle: parts.slice(1).join(' — ').trim(),
  };
}

export function shortProjectTitle(title: string): string {
  return title.split(/\s*[—–-]\s*/)[0]?.trim() || title;
}

export function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] || fullName;
}

export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

function isFuzzyWordMatch(queryWord: string, targetWord: string): boolean {
  if (queryWord.length < 4 || targetWord.length < 4) return false;
  if (queryWord === targetWord) return true;
  if (queryWord.length >= 5 && targetWord.startsWith(queryWord)) return true;

  const maxDist = Math.max(queryWord.length, targetWord.length) >= 7 ? 2 : 1;
  if (Math.abs(queryWord.length - targetWord.length) > maxDist) return false;
  return levenshteinDistance(queryWord, targetWord) <= maxDist;
}

export function fuzzyHasToken(queryTokens: string[], target: string): boolean {
  if (queryTokens.length === 0) return false;
  const targetWords = target
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);

  return queryTokens.some((qTok) =>
    targetWords.some((tWord) => isFuzzyWordMatch(qTok, tWord))
  );
}

export function buildSkillCatalog(data: PortfolioData): SkillCatalogEntry[] {
  const entries = new Map<string, SkillCatalogEntry>();

  const register = (rawLabel: string, category: string | null) => {
    const label = rawLabel.trim();
    if (!label) return;
    const key = label.toLowerCase();
    if (entries.has(key)) return;

    const terms = new Set<string>([key]);
    const strippedParens = key.replace(/\([^)]*\)/g, '').trim();
    if (strippedParens && strippedParens !== key) {
      terms.add(strippedParens);
    }

    for (const part of key.split(/\s*[/&]\s*/)) {
      const cleanPart = part.replace(/\([^)]*\)/g, '').trim();
      if (cleanPart.length >= 2) {
        terms.add(cleanPart);
      }
    }

    const aliases = SKILL_ALIASES[key];
    if (aliases) {
      for (const alias of aliases) {
        terms.add(alias);
      }
    }

    entries.set(key, {
      label,
      category,
      terms: Array.from(terms),
    });
  };

  for (const group of data.skills) {
    for (const item of group.items) {
      register(item, group.category);
    }
  }

  for (const project of data.projects) {
    for (const tech of project.stack) {
      register(tech, null);
    }
  }

  return Array.from(entries.values());
}

export function projectMatchesTerms(
  project: ProjectItem,
  terms: string[]
): boolean {
  const haystack = [
    ...project.stack,
    project.summary,
    project.approach,
    project.problem,
    project.outcome,
    ...project.highlights,
  ]
    .join(' ')
    .toLowerCase();

  return terms.some((term) => hasTerm(haystack, term));
}

export function findMatchingProjectsByName(
  queryLower: string,
  projects: ProjectItem[]
): ProjectItem[] {
  const scored: Array<{ project: ProjectItem; score: number }> = [];
  const rawWords = queryLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const queryCandidates = new Set<string>(rawWords);
  for (let i = 0; i < rawWords.length - 1; i += 1) {
    queryCandidates.add(`${rawWords[i]}${rawWords[i + 1]}`);
  }
  const candidateList = Array.from(queryCandidates);

  for (const project of projects) {
    let score = 0;
    const idLower = project.id.toLowerCase();
    const titleLower = project.title.toLowerCase();
    const rawShort = splitProjectTitle(project.title).shortTitle;
    const shortLower = rawShort.toLowerCase();

    if (hasTerm(queryLower, idLower)) score += 10;
    if (hasTerm(queryLower, titleLower)) score += 10;
    if (shortLower.length >= 3 && hasTerm(queryLower, shortLower)) score += 9;

    const splitCamelWords = rawShort
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    const titleWords = Array.from(
      new Set([
        ...shortLower.split(/\s+/).filter((w) => w.length >= 4),
        ...splitCamelWords,
        shortLower.replace(/[^a-z0-9]/g, ''),
      ])
    ).filter((w) => w.length >= 4);

    for (const word of titleWords) {
      if (hasTerm(queryLower, word)) {
        score += 4;
      } else if (
        score === 0 &&
        candidateList.some((c) => isFuzzyWordMatch(c, word))
      ) {
        score += 6;
      }
    }

    if (score > 0) {
      scored.push({ project, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.project);
}
