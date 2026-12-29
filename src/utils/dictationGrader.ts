import type { DiffToken, ReadingSentence, WritingSentence } from '../types/civics';

function normalizeWordForDictation(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[.,!?;:"'()]/g, '')
    .trim();
}

function normalizePhraseForNumbers(text: string): string {
  return text
    .replace(/\bone\s+hundred\b/gi, '100')
    .replace(/\bfifty\b/gi, '50')
    .replace(/\bD\.\s*C\.\b/gi, 'DC')
    .replace(/\bU\.\s*S\.\b/gi, 'US')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeWords(text: string): string[] {
  const prepped = normalizePhraseForNumbers(text)
    .replace(/[,!?;:"]+$/g, '')
    .replace(/\.+$/g, '');
  return prepped
    .split(/\s+/)
    .map((w) => w.replace(/^["'(]+|["'),!?;:]+$/g, ''))
    .filter(Boolean);
}

function editDistance(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function diffAgainstTarget(userInput: string, target: string): { passed: boolean; accuracy: number; tokens: DiffToken[] } {
  const expectedWords = tokenizeWords(target);
  const actualWords = tokenizeWords(userInput);

  if (expectedWords.length === 0) {
    return { passed: false, accuracy: 0, tokens: [] };
  }

  // LCS DP table on normalized words so missing/extra words align cleanly
  const m = expectedWords.length;
  const n = actualWords.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (normalizeWordForDictation(expectedWords[i]) === normalizeWordForDictation(actualWords[j])) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = 0;
  let j = 0;
  let correctCount = 0;

  while (i < m && j < n) {
    const expNorm = normalizeWordForDictation(expectedWords[i]);
    const actNorm = normalizeWordForDictation(actualWords[j]);
    if (expNorm === actNorm) {
      tokens.push({ word: actualWords[j], expected: expectedWords[i], status: 'correct' });
      correctCount++;
      i++;
      j++;
    } else if (dp[i + 1][j] === dp[i][j + 1] && editDistance(expNorm, actNorm) <= 2) {
      tokens.push({ word: actualWords[j], expected: expectedWords[i], status: 'typo' });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      tokens.push({ word: expectedWords[i], expected: expectedWords[i], status: 'missing' });
      i++;
    } else {
      tokens.push({ word: actualWords[j], status: 'extra' });
      j++;
    }
  }

  while (i < m) {
    tokens.push({ word: expectedWords[i], expected: expectedWords[i], status: 'missing' });
    i++;
  }
  while (j < n) {
    tokens.push({ word: actualWords[j], status: 'extra' });
    j++;
  }

  const accuracy = Math.round((correctCount / m) * 100);
  const hasErrors = tokens.some((t) => t.status !== 'correct');
  // USCIS accepts minor punctuation/capitalization differences; require exact normalized words
  const passed = !hasErrors && correctCount === m;

  return { passed, accuracy, tokens };
}

export function gradeWritingDictation(
  userInput: string,
  sentence: WritingSentence
): { passed: boolean; accuracy: number; tokens: DiffToken[] } {
  const candidates = [sentence.en, ...(sentence.acceptedVariants ?? [])];
  let best = diffAgainstTarget(userInput, candidates[0]);
  for (let k = 1; k < candidates.length; k++) {
    const attempt = diffAgainstTarget(userInput, candidates[k]);
    if (attempt.passed || attempt.accuracy > best.accuracy) {
      best = attempt;
    }
    if (best.passed) break;
  }
  return best;
}

export function gradeReadingAttempt(
  transcript: string,
  sentence: ReadingSentence
): { passed: boolean; accuracy: number; matchedWords: { word: string; hit: boolean }[] } {
  const targetWords = tokenizeWords(sentence.en);
  const spokenSet = new Set(tokenizeWords(transcript).map(normalizeWordForDictation));

  let hits = 0;
  const matchedWords = targetWords.map((word) => {
    const norm = normalizeWordForDictation(word);
    const hit =
      spokenSet.has(norm) ||
      (norm.length >= 4 &&
        Array.from(spokenSet).some((sw) => Math.abs(sw.length - norm.length) <= 1 && editDistance(sw, norm) <= 1));
    if (hit) hits++;
    return { word, hit };
  });

  const accuracy = targetWords.length > 0 ? Math.round((hits / targetWords.length) * 100) : 0;
  // Pass threshold >= 80% spoken word accuracy to accommodate natural speech recognition quirks
  return {
    passed: accuracy >= 80,
    accuracy,
    matchedWords,
  };
}
