// The home page's search: finds the film line that shares the most telling words with what someone typed. Words
// only. The app also searches by meaning, which needs a model too big for a web page.

/** "It is" and "it's", "do not" and "don't" are the same words to anyone quoting a line. */
const CONTRACTIONS: [RegExp, string][] = [
  [/\b(it|that|what|where|who|how|here|there|he|she) is\b/g, "$1s"],
  [/\bi am\b/g, "im"],
  [/\b(you|we|they) are\b/g, "$1re"],
  [/\b(i|you|we|they) have\b/g, "$1ve"],
  [/\b(i|you|we|they|he|she|it) will\b/g, "$1ll"],
  [/\b(i|you|we|they|he|she) would\b/g, "$1d"],
  [/\bcan ?not\b/g, "cant"],
  [/\bwill not\b/g, "wont"],
  [/\b(do|does|did|is|are|was|were|have|has|could|would|should|must) not\b/g, "$1nt"],
];

export function words(text: string): string[] {
  let plain = text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  for (const [long, short] of CONTRACTIONS) plain = plain.replace(long, short);
  return plain.split(" ").filter(Boolean);
}

/** How well a typed word fits a spoken one: the same, a different ending ("sheep's"), or one typo. */
function fit(typed: string, spoken: string): number {
  if (typed === spoken) return 1;
  const [short, long] = typed.length < spoken.length ? [typed, spoken] : [spoken, typed];
  if (short.length >= 3 && long.startsWith(short) && /^(s|es|d|ed|ing|er|y|ly)$/.test(long.slice(short.length))) return 0.8;
  return short.length >= 5 && oneTypoApart(short, long) ? 0.7 : 0;
}

function oneTypoApart(short: string, long: string): boolean {
  if (long.length - short.length > 1) return false;
  let i = 0;
  while (i < short.length && short[i] === long[i]) i++;
  if (short.length < long.length) return short.slice(i) === long.slice(i + 1);
  const swapped = short[i] === long[i + 1] && short[i + 1] === long[i] && short.slice(i + 2) === long.slice(i + 2);
  return swapped || short.slice(i + 1) === long.slice(i + 1);
}

export interface Match {
  /** The line's place in the list. */
  index: number;
  /** False when the line shares only some of the typed words. */
  sure: boolean;
}

/** Returns a search over `lines` that gives the best matches, best first. */
export function lineSearch(lines: string[]): (query: string, limit: number) => Match[] {
  const spoken = lines.map(words);
  const seenIn = new Map<string, number>();
  for (const line of spoken) for (const word of new Set(line)) seenIn.set(word, (seenIn.get(word) ?? 0) + 1);
  // A rare word says more about which line is meant than "the" does. An unknown one counts as the rarest.
  const weight = (word: string) => Math.log(1 + lines.length / (seenIn.get(word) ?? 0.5));
  const RARE = Math.log(1 + lines.length / 6);

  return (query, limit) => {
    const typed = words(query);
    const phrase = typed.join(" ");
    const unique = [...new Set(typed)];
    const total = unique.reduce((sum, word) => sum + weight(word), 0);
    return spoken
      .flatMap((line, index) => {
        let found = 0;
        let rare = false;
        for (const word of unique) {
          const best = Math.max(...line.map((other) => fit(word, other)));
          found += best * weight(word);
          if (best > 0 && weight(word) > RARE) rare = true;
        }
        const share = found / total;
        const whole = line.join(" ") === phrase;
        const quoted = ` ${line.join(" ")} `.includes(` ${phrase} `) && (rare || typed.length > 1);
        if (!whole && !quoted && !(share >= (rare ? 0.35 : 0.6))) return [];
        return { index, sure: whole || quoted || share >= 0.75, score: share + (quoted ? 1 : 0) + (whole ? 2 : 0) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ index, sure }) => ({ index, sure }));
  };
}
