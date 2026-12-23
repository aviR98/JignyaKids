import {
  LEVELED_STORIES,
  RHYME_RECITALS,
  VISUAL_LOGIC_PUZZLES,
  WORD_FLASHCARD_PUZZLES,
  WORD_PHONICS_SPECS,
  generateSortMatchPuzzle,
} from '@/engine/puzzleGenerator';
import type { MasteryDomain } from '@/engine/srsEngine';
import type { AgeBand } from '@/store/useAppStore';

const TOTAL_ITERATIONS = 10_000;

const AGE_BAND_MAP: readonly { label: string; band: AgeBand }[] = [
  { label: '2.5-3', band: '2.5-4' },
  { label: '4-5', band: '4-6' },
  { label: '6-7', band: '6-9' },
  { label: '8-9', band: '6-9' },
];

const DOMAINS: readonly MasteryDomain[] = [
  'addition',
  'counting',
  'colors',
  'shapes',
  'phonics',
];

const LOCALES = ['en', 'kn'] as const;

// Deterministic Mulberry32 PRNG for reproducible fuzz testing.
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TEMPLATE_TOKEN_RE = /\{[^}]*\}|\$\{[^}]*\}|undefined|NaN|\[object Object\]|TODO|FIXME/;
const HARSH_WORD_RE = /\b(wrong|error|fail|failed|failure|stupid|bad|dumb|loser|penalty|punish)\b/i;

describe('Procedural Generator 10,000-Iteration Fuzz Suite', () => {
  const realRandom = Math.random;

  afterEach(() => {
    Math.random = realRandom;
  });

  test('10,000 deterministic seeds across all age bands, domains & en/kn locales', () => {
    const rng = createSeededRandom(20261223);
    Math.random = rng;

    let unsolvableEquations = 0;
    let negativeLowerTierValues = 0;
    let duplicateOptionsCount = 0;
    let missingCorrectOption = 0;
    let unreplacedTokens = 0;
    let harshLanguageHits = 0;

    for (let i = 0; i < TOTAL_ITERATIONS; i += 1) {
      const ageSpec = AGE_BAND_MAP[i % AGE_BAND_MAP.length];
      const domain = DOMAINS[Math.floor(i / AGE_BAND_MAP.length) % DOMAINS.length];
      const locale = LOCALES[i % LOCALES.length];
      const seq = i % 17;

      const puzzle = generateSortMatchPuzzle(ageSpec.band, seq, domain);

      // Exactly 4 options with unique IDs and unique visible labels.
      if (puzzle.options.length !== 4) {
        duplicateOptionsCount += 1;
      }
      const optionIds = new Set(puzzle.options.map((o) => o.id));
      const optionLabels = new Set(
        puzzle.options.map((o) => (o.displayText ?? o.label).trim()),
      );
      if (optionIds.size !== puzzle.options.length || optionLabels.size !== puzzle.options.length) {
        duplicateOptionsCount += 1;
      }
      if (!optionIds.has(puzzle.correctOptionId)) {
        missingCorrectOption += 1;
      }

      // Equation solvability & non-negative lower-tier check.
      if (puzzle.domain === 'addition') {
        const a = puzzle.leftAddend ?? NaN;
        const b = puzzle.rightAddend ?? NaN;
        const sum = puzzle.totalSum ?? NaN;
        if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(sum) || a + b !== sum) {
          unsolvableEquations += 1;
        }
        const expectedAnswer = puzzle.equationMode === 'missing-addend' ? b : sum;
        const numericChoices = puzzle.options.map((o) => Number(o.displayText ?? o.label));
        if (
          puzzle.correctOptionId !== `add-${expectedAnswer}` ||
          numericChoices.some((n) => !Number.isFinite(n))
        ) {
          unsolvableEquations += 1;
        }
        if (
          (ageSpec.label === '2.5-3' || ageSpec.label === '4-5') &&
          (a < 0 || b < 0 || sum < 0 || numericChoices.some((n) => n < 0))
        ) {
          negativeLowerTierValues += 1;
        }
      }

      if (puzzle.domain === 'counting') {
        const count = puzzle.targetCount ?? NaN;
        const numericChoices = puzzle.options.map((o) => Number(o.displayText ?? o.label));
        if (!Number.isFinite(count) || count < 1 || puzzle.correctOptionId !== `count-${count}`) {
          unsolvableEquations += 1;
        }
        if (numericChoices.some((n) => !Number.isFinite(n) || n < 0)) {
          negativeLowerTierValues += 1;
        }
      }

      // Bilingual word-slot validity for en & kn.
      if (puzzle.wordPhonics) {
        const spec = puzzle.wordPhonics[locale];
        const choicesSet = new Set(spec.choices);
        if (
          !spec.word ||
          choicesSet.size !== spec.choices.length ||
          !choicesSet.has(spec.answer) ||
          spec.slots[spec.missingIndex] !== '?'
        ) {
          unsolvableEquations += 1;
        }
        if (TEMPLATE_TOKEN_RE.test(spec.spoken) || TEMPLATE_TOKEN_RE.test(spec.hint)) {
          unreplacedTokens += 1;
        }
        if (HARSH_WORD_RE.test(spec.spoken) || HARSH_WORD_RE.test(spec.hint)) {
          harshLanguageHits += 1;
        }
      }

      // Check template tokens & kid-safe copy on generated puzzle fields.
      const texts = [
        puzzle.prompt,
        puzzle.subtitle,
        puzzle.hintText,
        puzzle.worksheetHint,
        puzzle.spokenPrompt[locale],
      ];
      for (const text of texts) {
        if (!text || TEMPLATE_TOKEN_RE.test(text)) {
          unreplacedTokens += 1;
        }
        if (HARSH_WORD_RE.test(text)) {
          harshLanguageHits += 1;
        }
      }
    }

    expect(unsolvableEquations).toBe(0);
    expect(negativeLowerTierValues).toBe(0);
    expect(duplicateOptionsCount).toBe(0);
    expect(missingCorrectOption).toBe(0);
    expect(unreplacedTokens).toBe(0);
    expect(harshLanguageHits).toBe(0);
  });

  test('leveled stories, rhymes, logic & flashcard decks have 0 unreplaced tokens and 100% kid-safe copy', () => {
    for (const story of LEVELED_STORIES) {
      expect(story.pages.length).toBeGreaterThanOrEqual(4);
      const optionIds = new Set(story.quiz.options.map((o) => o.id));
      expect(optionIds.has(story.quiz.correctOptionId)).toBe(true);
      expect(optionIds.size).toBe(story.quiz.options.length);

      for (const page of story.pages) {
        const joined = page.words.join(' ');
        for (const text of [
          joined,
          page.spokenLine,
          page.knText,
          page.hotspotLabel,
          page.hotspotLine,
          page.sceneCaption,
        ]) {
          expect(text.trim().length).toBeGreaterThan(0);
          expect(text).not.toMatch(TEMPLATE_TOKEN_RE);
          expect(text).not.toMatch(HARSH_WORD_RE);
        }
      }
      expect(story.quiz.question).not.toMatch(TEMPLATE_TOKEN_RE);
      expect(story.quiz.knQuestion).not.toMatch(TEMPLATE_TOKEN_RE);
    }

    for (const rhyme of RHYME_RECITALS) {
      expect(rhyme.lines).toHaveLength(4);
      for (const line of rhyme.lines) {
        expect(line.text).not.toMatch(TEMPLATE_TOKEN_RE);
        expect(line.text).not.toMatch(HARSH_WORD_RE);
        expect(line.text.split(' ')).toContain(line.highlightWord);
      }
      expect(rhyme.knSummary).not.toMatch(TEMPLATE_TOKEN_RE);
    }

    for (const spec of WORD_PHONICS_SPECS) {
      for (const lang of LOCALES) {
        expect(spec[lang].choices).toContain(spec[lang].answer);
        expect(new Set(spec[lang].choices).size).toBe(spec[lang].choices.length);
        expect(spec[lang].slots[spec[lang].missingIndex]).toBe('?');
      }
    }

    for (const puzzle of VISUAL_LOGIC_PUZZLES) {
      expect(puzzle.choices).toContain(puzzle.correctAnswer);
      expect(puzzle.prompt).not.toMatch(HARSH_WORD_RE);
      expect(puzzle.hint).not.toMatch(HARSH_WORD_RE);
    }

    for (const card of WORD_FLASHCARD_PUZZLES) {
      for (const lang of LOCALES) {
        expect([...card[lang].letters].sort()).toEqual([...card[lang].tray].sort());
        expect(card[lang].hint).not.toMatch(TEMPLATE_TOKEN_RE);
        expect(card[lang].hint).not.toMatch(HARSH_WORD_RE);
      }
    }
  });
});
