import type { PortfolioData, ProjectItem } from '../../data/portfolio';

export type ProjectDrawerTab = 'preview' | 'architecture' | 'walkthrough';

export type ChatAction =
  | {
      type: 'project';
      projectId: string;
      label: string;
      initialTab?: ProjectDrawerTab;
    }
  | {
      type: 'inquire';
      serviceTitle: string;
      label: string;
      customMessage?: string;
    }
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
  lastAspect?: 'overview' | 'stack' | 'details' | 'architecture' | 'links';
  lastQuery?: string;
  lastTopic?:
    | 'project'
    | 'stack'
    | 'experience'
    | 'services'
    | 'availability'
    | 'contact'
    | 'github'
    | 'comparison'
    | 'why-hire';
  lastSkill?: string;
}

export interface ChatResponse {
  text: string;
  actions?: ChatAction[];
  followUps?: string[];
  shouldEscalateToAi?: boolean;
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

export const EXTRA_SHORT_STOP_WORDS = new Set([
  'and', 'are', 'but', 'can', 'did', 'for', 'get', 'got', 'had', 'has',
  'her', 'him', 'his', 'how', 'its', 'not', 'one', 'our', 'out', 'she',
  'the', 'two', 'use', 'was', 'who', 'why', 'yes', 'you',
]);

export const EXTERNAL_TECH_GAPS: Array<{ terms: string[]; label: string }> = [
  { terms: ['python', 'django', 'flask', 'fastapi'], label: 'Python' },
  { terms: ['docker', 'container', 'containers'], label: 'Docker' },
  { terms: ['kubernetes', 'k8s'], label: 'Kubernetes' },
  { terms: ['aws', 'amazon web services'], label: 'AWS' },
  { terms: ['azure'], label: 'Azure' },
  { terms: ['gcp', 'google cloud'], label: 'Google Cloud' },
  { terms: ['vue', 'vuejs', 'vue.js', 'nuxt'], label: 'Vue / Nuxt' },
  { terms: ['angular'], label: 'Angular' },
  { terms: ['svelte', 'sveltekit'], label: 'Svelte' },
  { terms: ['rust'], label: 'Rust' },
  { terms: ['golang', 'go language', 'go backend', 'go api'], label: 'Go' },
  { terms: ['java', 'spring', 'spring boot'], label: 'Java / Spring' },
  { terms: ['c#', 'csharp', '.net', 'dotnet'], label: 'C# / .NET' },
  { terms: ['ruby', 'rails', 'ruby on rails'], label: 'Ruby on Rails' },
  { terms: ['flutter', 'dart'], label: 'Flutter' },
  { terms: ['swift', 'ios'], label: 'Swift / iOS' },
  { terms: ['kotlin'], label: 'Kotlin' },
  { terms: ['react native'], label: 'React Native' },
  { terms: ['mongodb', 'mongo'], label: 'MongoDB' },
  { terms: ['graphql'], label: 'GraphQL' },
  { terms: ['redis'], label: 'Redis' },
  { terms: ['wordpress'], label: 'WordPress' },
  { terms: ['shopify'], label: 'Shopify' },
];

const MATTER_IDIOM_REGEX =
  /\b(?:doesn'?t|does\s+it|no|what'?s\s+the|not\s+a|a)\s+matter\b/i;

const GENERIC_TITLE_WORDS = new Set([
  'interactive', 'event', 'invitation', 'admin', 'portal', 'platform',
  'desktop', 'tracker', 'multi', 'terminal', 'agent', 'extension',
  'franchise', 'operations', 'marketplace', 'suite',
]);

const NON_PROJECT_FUZZY_WORDS = new Set([
  'contact', 'contacts', 'content', 'company', 'service', 'services',
  'resume', 'experience', 'projects', 'project', 'portfolio', 'github',
  'linkedin', 'email', 'mail', 'skills', 'skill', 'stack', 'education',
  'school', 'college', 'university', 'degree', 'availability', 'available',
  'intern', 'internship', 'hire', 'hiring', 'pricing', 'rates', 'social',
  'message', 'reach', 'ojt', 'hours', 'compare', 'comparison', 'difference',
  'architecture', 'walkthrough', 'commit', 'commits', 'streak', 'laravel',
  'spatie', 'sanctum', 'kailan', 'saan', 'magkano', 'bakit',
]);

const SKILL_ALIASES: Record<string, string[]> = {
  typescript: ['typescript', 'ts'],
  'javascript (es2024)': ['javascript', 'es2024', 'js'],
  'php 8.2+': ['php', 'php 8.2', 'php 8.3'],
  sql: ['sql', 'relational'],
  'html5 & css3': ['html', 'html5', 'css', 'css3'],
  'react 18/19': ['react', 'react 18', 'react 19'],
  'next.js': ['next.js', 'nextjs', 'next.js 15', 'next.js 16'],
  'next.js 16': ['next.js', 'nextjs', 'next.js 16', 'swr'],
  'inertia.js': ['inertia', 'inertia.js'],
  'tailwind css': ['tailwind css', 'tailwind', 'tailwindcss', 'tailwind css v4'],
  'three.js / framer motion': ['three.js', 'threejs', 'webgl', 'framer motion', 'zod'],
  'laravel 12': ['laravel', 'laravel 12', 'laravel 13', 'spatie', 'sanctum', 'rbac'],
  'node.js / express': ['node.js', 'nodejs', 'node', 'express', 'vite'],
  'postgresql (neon)': ['postgresql', 'postgres', 'psql', 'neon'],
  mysql: ['mysql'],
  'supabase real-time': ['supabase', 'supabase real-time', 'realtime'],
  'git & github': ['git', 'git workflow'],
  'vercel serverless': ['vercel', 'vercel serverless', 'vercel blob'],
  'phpunit / playwright': ['phpunit', 'playwright', 'testing', 'test suites'],
  'paymongo & lalamove apis': ['paymongo', 'lalamove', 'webhooks', 'recharts'],
  'electron & vs code api': ['electron', 'vs code', 'vscode', 'xterm.js'],
};

const TAGALOG_OR_TAGLISH_TERMS = [
  'ano', 'paano', 'bakit', 'kaya', 'pwede', 'puwede', 'meron', 'siya', 'niya',
  'gumawa', 'tungkol', 'magkano', 'kailan', 'saan', 'pinaka', 'alin', 'sino',
  'naman', 'lang', 'mga', 'kumusta', 'kamusta',
];

const ANALYTICAL_PHRASES = [
  'how does', 'how did', 'why did', 'why does', 'explain', 'walk me through',
  'tell me more', 'elaborate', 'go deeper', 'can he', 'could he', 'would he',
  'can kurt', 'is kurt', 'instead of', 'better than', 'tradeoff', 'trade-off',
  'pros and cons', 'recommend', 'what makes', 'biggest challenge', 'hardest part',
  'deep dive', 'in detail',
];

const DEEP_TECHNICAL_TERMS = [
  'webhook', 'webhooks', 'hmac', 'acid', 'etag', 'fifo', 'rbac', 'pty',
  'ansi', 'compaction', 'webgl', 'glb', 'gltf', 'payroll', 'cashier',
  'multi-tenant', 'single-device', 'optimistic', 'spatie', 'sanctum',
  'worktree', 'blackboard', 'paymongo', 'lalamove', 'ics', 'csv',
  'recharts', 'xterm', 'websocket', 'websockets', 'subagent', 'hallucination',
  'reliance', 'cooperative',
];

export function stripTrailingPeriod(value: string): string {
  return value.trim().replace(/\.+$/, '');
}

export function shouldEscalateQueryToAi(
  queryLower: string,
  wordCount: number
): boolean {
  if (hasAnyKeyword(queryLower, TAGALOG_OR_TAGLISH_TERMS)) return true;
  if (hasAnyKeyword(queryLower, ANALYTICAL_PHRASES)) return true;
  if (hasAnyKeyword(queryLower, DEEP_TECHNICAL_TERMS)) return true;
  if (wordCount >= 8) return true;
  if (queryLower.includes('?') && wordCount >= 5) return true;
  return false;
}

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
  if (queryWord.length < 5 || targetWord.length < 5) return false;
  if (queryWord === targetWord) return true;
  if (queryWord.length >= 5 && targetWord.startsWith(queryWord)) return true;

  const maxLen = Math.max(queryWord.length, targetWord.length);
  const maxDist = maxLen >= 8 ? 2 : 1;
  if (Math.abs(queryWord.length - targetWord.length) > maxDist) return false;
  if (maxDist === 1 && maxLen <= 6 && queryWord[0] !== targetWord[0]) {
    return false;
  }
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
      if (cleanPart.length >= 2 && !/^\d+$/.test(cleanPart)) {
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
      const normalized = tech.trim().toLowerCase();
      if (!normalized) continue;
      const alreadyCovered = Array.from(entries.values()).some((entry) =>
        entry.terms.includes(normalized)
      );
      if (!alreadyCovered) {
        register(tech, null);
      }
    }
  }

  return Array.from(entries.values());
}

export function projectMatchesTerms(
  project: ProjectItem,
  terms: string[]
): boolean {
  const galleryText = (project.gallery ?? []).flatMap((item) => [
    item.label,
    item.caption ?? '',
  ]);
  const haystack = [
    ...project.stack,
    project.summary,
    project.approach,
    project.problem,
    project.outcome,
    ...project.highlights,
    ...galleryText,
    project.repoUrl ? 'github' : '',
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
  const queryCandidates = new Set<string>(
    rawWords.filter((w) => !STOP_WORDS.has(w) && !NON_PROJECT_FUZZY_WORDS.has(w))
  );
  for (let i = 0; i < rawWords.length - 1; i += 1) {
    const a = rawWords[i];
    const b = rawWords[i + 1];
    if (
      !STOP_WORDS.has(a) &&
      !STOP_WORDS.has(b) &&
      !NON_PROJECT_FUZZY_WORDS.has(a) &&
      !NON_PROJECT_FUZZY_WORDS.has(b)
    ) {
      queryCandidates.add(`${a}${b}`);
    }
  }
  const candidateList = Array.from(queryCandidates);

  const hasMatterIdiom = MATTER_IDIOM_REGEX.test(queryLower);

  for (const project of projects) {
    let directScore = 0;
    const idLower = project.id.toLowerCase();
    const titleLower = project.title.toLowerCase();
    const rawShort = splitProjectTitle(project.title).shortTitle;
    const shortLower = rawShort.toLowerCase();

    if (!(idLower === 'matter' && hasMatterIdiom) && hasTerm(queryLower, idLower)) {
      directScore += 10;
    }
    if (hasTerm(queryLower, titleLower)) {
      directScore += 10;
    }
    if (
      shortLower.length >= 3 &&
      !(shortLower === 'matter' && hasMatterIdiom) &&
      hasTerm(queryLower, shortLower)
    ) {
      directScore += 9;
    }

    const splitCamelWords = rawShort
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    const slugWords = idLower
      .split('-')
      .filter((w) => w.length >= 4 && !GENERIC_TITLE_WORDS.has(w));
    const titleWords = Array.from(
      new Set([
        ...shortLower.split(/\s+/).filter((w) => w.length >= 4),
        ...splitCamelWords,
        ...slugWords,
        shortLower.replace(/[^a-z0-9]/g, ''),
      ])
    ).filter((w) => w.length >= 4);

    let wordScore = 0;
    let specificMatches = 0;
    let genericMatches = 0;

    for (const word of titleWords) {
      if (word === 'matter' && hasMatterIdiom) continue;
      const isGeneric = GENERIC_TITLE_WORDS.has(word);
      if (hasTerm(queryLower, word)) {
        wordScore += 4;
        if (isGeneric) genericMatches += 1;
        else specificMatches += 1;
      } else if (
        directScore === 0 &&
        wordScore === 0 &&
        candidateList.some((c) => isFuzzyWordMatch(c, word))
      ) {
        wordScore += 6;
        if (isGeneric) genericMatches += 1;
        else specificMatches += 1;
      }
    }

    if (directScore > 0 || specificMatches >= 1 || genericMatches >= 3) {
      scored.push({ project, score: directScore + wordScore });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.project);
}
