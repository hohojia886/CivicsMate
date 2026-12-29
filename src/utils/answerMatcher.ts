import type { ResolvedQuestion } from '../types/civics';

const NUMBER_REPLACEMENTS: [RegExp, string][] = [
  [/\bfour hundred (?:and )?thirty[- ]five\b/g, '435'],
  [/\bone hundred\b/g, '100'],
  [/\btwenty[- ]seven\b/g, '27'],
  [/\btwenty[- ]second\b/g, '22nd'],
  [/\bnineteenth\b/g, '19th'],
  [/\bsixteenth\b/g, '16th'],
  [/\bfifteenth\b/g, '15th'],
  [/\bfourteenth\b/g, '14th'],
  [/\bthirteenth\b/g, '13th'],
  [/\btenth\b/g, '10th'],
  [/\bfifty\b/g, '50'],
  [/\bthirty[- ]fourth\b/g, '34th'],
  [/\bsixteenth\b/g, '16th'],
  [/\beighteen\b/g, '18'],
  [/\bthirteen\b/g, '13'],
  [/\btwelve\b/g, '12'],
  [/\beleven\b/g, '11'],
  [/\bten\b/g, '10'],
  [/\bnine\b/g, '9'],
  [/\beight\b/g, '8'],
  [/\bseven\b/g, '7'],
  [/\bsix\b/g, '6'],
  [/\bfive\b/g, '5'],
  [/\bfour\b/g, '4'],
  [/\bthree\b/g, '3'],
  [/\btwo\b/g, '2'],
  [/\bone\b/g, '1'],
];

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'of',
  'to',
  'in',
  'for',
  'on',
  'at',
  'by',
  'with',
  'from',
  'is',
  'are',
  'was',
  'were',
  'be',
  'it',
  'they',
  'their',
  'we',
  'our',
  'and',
  'or',
  'that',
  'because',
  'there',
  'under',
]);

export function normalizeText(raw: string): string {
  let s = raw.toLowerCase();
  s = s.replace(/[’‘`]/g, "'");
  s = s.replace(/\bu\.\s*s\.\b/g, 'us');
  s = s.replace(/\bd\.\s*c\.\b/g, 'dc');
  s = s.replace(/\bunited states\b/g, 'us');
  s = s.replace(/\bdefense\b/g, 'defense');
  s = s.replace(/\bpresident's\b/g, 'president');
  s = s.replace(/[^a-z0-9\s/-]/g, ' ');
  s = s.replace(/[-/]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  for (const [pattern, replacement] of NUMBER_REPLACEMENTS) {
    s = s.replace(pattern, replacement);
  }
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}

/**
 * Expands USCIS parenthetical notation into multiple accepted forms.
 * Example: "(U.S.) Constitution" -> ["Constitution", "U.S. Constitution"]
 * Example: "Secretary of War (Defense)" -> ["Secretary of War", "Secretary of War Defense", "Secretary of Defense"]
 */
export function expandAnswerVariants(answer: string): string[] {
  const cleaned = answer.trim();
  const variants = new Set<string>([cleaned]);

  // Without any parenthetical text
  const stripped = cleaned.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (stripped) variants.add(stripped);

  // Keeping parenthetical content without parens
  const unwrapped = cleaned.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
  if (unwrapped) variants.add(unwrapped);

  // Special case: "Twenty-seven (27)" -> also just "27" or "Twenty-seven"
  const parenMatches = [...cleaned.matchAll(/\(([^)]+)\)/g)];
  for (const m of parenMatches) {
    const inside = m[1].trim();
    if (/^\d+$/.test(inside)) {
      variants.add(inside);
    }
    // Single-word parenthetical alias like "War (Defense)" -> replace previous word
    const before = cleaned.slice(0, m.index).trim();
    const after = cleaned.slice((m.index ?? 0) + m[0].length).trim();
    const beforeWords = before.split(/\s+/);
    if (beforeWords.length > 0 && !inside.includes(' ') && inside.length > 2) {
      const replaced = [...beforeWords.slice(0, -1), inside, after].filter(Boolean).join(' ');
      variants.add(replaced);
    }
    // If parenthetical holds an alternative phrase with comma or "or"
    if (inside.toLowerCase().includes('also acceptable') === false && inside.split(/\s+/).length >= 2) {
      if (!/^(of|for|with|the|a|to|in|if|and|by|under|until|because|it|they)/i.test(inside)) {
        variants.add(inside);
      }
    }
  }

  return Array.from(variants).filter(Boolean);
}

function getContentTokens(normalized: string): string[] {
  return normalized
    .split(' ')
    .filter((t) => t.length > 0 && !STOP_WORDS.has(t));
}

function tokenMatches(userTokens: string[], targetToken: string): boolean {
  if (userTokens.includes(targetToken)) return true;
  // Allow simple plural/singular equivalence
  if (targetToken.length >= 4) {
    if (userTokens.includes(targetToken + 's')) return true;
    if (targetToken.endsWith('s') && userTokens.includes(targetToken.slice(0, -1))) return true;
  }
  return false;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function matchesSingleVariant(userNorm: string, userTokens: string[], variantNorm: string): 'exact' | 'fuzzy' | 'none' {
  if (!variantNorm || !userNorm) return 'none';
  if (userNorm === variantNorm) return 'exact';
  if (userNorm.includes(variantNorm) && variantNorm.length >= 3) return 'exact';

  // Exact match for short numeric answers
  if (/^\d+(?:st|nd|rd|th)?$/.test(variantNorm)) {
    return userTokens.includes(variantNorm) ? 'exact' : 'none';
  }

  const targetTokens = getContentTokens(variantNorm);
  if (targetTokens.length === 0) return 'none';

  // Single content word (e.g., "Jefferson", "Capitalism", "Albany")
  if (targetTokens.length === 1) {
    const t = targetTokens[0];
    if (tokenMatches(userTokens, t)) return 'exact';
    if (t.length >= 5) {
      for (const ut of userTokens) {
        if (Math.abs(ut.length - t.length) <= 1 && levenshtein(ut, t) <= 1) {
          return 'fuzzy';
        }
      }
    }
    return 'none';
  }

  // Multi-word answer: require strong token overlap
  let hits = 0;
  for (const t of targetTokens) {
    if (
      tokenMatches(userTokens, t) ||
      (t.length >= 5 && userTokens.some((ut) => Math.abs(ut.length - t.length) <= 1 && levenshtein(ut, t) <= 1))
    ) {
      hits++;
    }
  }
  const ratio = hits / targetTokens.length;
  if (ratio === 1) return 'exact';
  if (targetTokens.length >= 3 && ratio >= 0.7) return 'fuzzy';
  return 'none';
}

export interface OralMatchResult {
  matched: boolean;
  matchedCount: number;
  requiredCount: number;
  matchedAnswers: string[];
  confidence: 'exact' | 'fuzzy' | 'none';
}

export function matchOralAnswer(userInput: string, resolved: ResolvedQuestion): OralMatchResult {
  const userNorm = normalizeText(userInput);
  if (!userNorm) {
    return {
      matched: false,
      matchedCount: 0,
      requiredCount: resolved.requiredCount,
      matchedAnswers: [],
      confidence: 'none',
    };
  }

  const userTokens = userNorm.split(' ').filter(Boolean);
  const pool = [...resolved.acceptedMatchStrings];

  // Add Q120 additional official acceptable locations from noteEn
  if (resolved.id === 120) {
    pool.push('New Jersey', 'near New York City', 'on the Hudson River', 'Hudson River');
  }

  const matchedLabels: string[] = [];
  let sawExact = false;
  let sawFuzzy = false;

  // Group by canonical answer when checking multi-answer questions
  for (const candidate of pool) {
    const variants = expandAnswerVariants(candidate);
    let best: 'exact' | 'fuzzy' | 'none' = 'none';
    for (const v of variants) {
      const result = matchesSingleVariant(userNorm, userTokens, normalizeText(v));
      if (result === 'exact') {
        best = 'exact';
        break;
      }
      if (result === 'fuzzy') {
        best = 'fuzzy';
      }
    }
    if (best !== 'none') {
      // Avoid double-counting last-name + full-name variants for dynamic officials
      const lower = candidate.toLowerCase();
      if (!matchedLabels.some((m) => m.toLowerCase().includes(lower) || lower.includes(m.toLowerCase()))) {
        matchedLabels.push(candidate);
      }
      if (best === 'exact') sawExact = true;
      else sawFuzzy = true;
    }
  }

  // Handle "no senators" / "no governor" / "not a state" for DC/Territories
  const requiredCount = resolved.requiredCount;
  const matched = matchedLabels.length >= requiredCount;

  return {
    matched,
    matchedCount: matchedLabels.length,
    requiredCount,
    matchedAnswers: matchedLabels,
    confidence: matched ? (sawExact ? 'exact' : sawFuzzy ? 'fuzzy' : 'none') : 'none',
  };
}
