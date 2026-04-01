export type NameMatchResult<T> = {
  best: T | null;
  confidence: number; // 0..1
  reason?: string;
};

function normalizeName(s: string) {
  return (s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{Diacritic}+/gu, '')
    .replace(/[^\p{L}\p{N}\s-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(s: string) {
  return normalizeName(s).split(' ').filter(Boolean);
}

function levenshtein(a: string, b: string) {
  if (a === b) return 0;
  if (!a) return b.length;
  if (!b) return a.length;
  const m = a.length;
  const n = b.length;
  const dp = new Array(n + 1);
  for (let j = 0; j <= n; j++) dp[j] = j;
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const tmp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(
        dp[j] + 1,      // deletion
        dp[j - 1] + 1,  // insertion
        prev + cost     // substitution
      );
      prev = tmp;
    }
  }
  return dp[n];
}

function similarity(a: string, b: string) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const dist = levenshtein(na, nb);
  const maxLen = Math.max(na.length, nb.length) || 1;
  return Math.max(0, 1 - dist / maxLen);
}

function tokenSetSimilarity(a: string, b: string) {
  const ta = new Set(tokens(a));
  const tb = new Set(tokens(b));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union ? inter / union : 0;
}

export function matchByNameFuzzy<T>(
  targetName: string,
  candidates: T[],
  getCandidateName: (c: T) => string
): NameMatchResult<T> {
  const t = normalizeName(targetName);
  if (!t) return { best: null, confidence: 0, reason: 'empty_target' };
  if (!Array.isArray(candidates) || candidates.length === 0) return { best: null, confidence: 0, reason: 'no_candidates' };

  let best: T | null = null;
  let bestScore = 0;
  let secondScore = 0;

  for (const c of candidates) {
    const name = getCandidateName(c);
    const s1 = similarity(t, name);
    const s2 = tokenSetSimilarity(t, name);
    const score = Math.max(s1, s2 * 0.98); // token overlap is robust for swapped order
    if (score > bestScore) {
      secondScore = bestScore;
      bestScore = score;
      best = c;
    } else if (score > secondScore) {
      secondScore = score;
    }
  }

  // Penalize ambiguous matches (best close to second best)
  const gap = bestScore - secondScore;
  const confidence = Math.max(0, Math.min(1, bestScore - Math.max(0, 0.2 - gap)));
  return { best, confidence, reason: gap < 0.08 ? 'ambiguous' : 'ok' };
}

