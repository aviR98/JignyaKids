import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BILINGUAL_DECK,
  JIGSAW_SCENES,
  LEVELED_STORIES,
  RHYME_RECITALS,
  SHADOW_MATCH_ITEMS,
  TRACING_GLYPHS,
  VISUAL_LOGIC_PUZZLES,
  WORD_FLASHCARD_PUZZLES,
  WORD_PHONICS_SPECS,
  generateSortMatchPuzzle,
  getAgeTraceTolerancePx,
  scoreTraceCoverage,
} from '../puzzleGenerator.ts';

describe('puzzleGenerator', () => {
  it('generates valid Math, English phonics, and Kannada-localized puzzles across all age bands', () => {
    const bands = ['2.5-4', '4-6', '6-9'] as const;
    const domains = ['addition', 'counting', 'colors', 'shapes', 'phonics'] as const;

    for (const band of bands) {
      for (const domain of domains) {
        for (let seq = 0; seq < 6; seq += 1) {
          const p = generateSortMatchPuzzle(band, seq, domain);
          assert.ok(p.options.length >= 4, `Expected >=4 options for ${domain}`);
          assert.ok(
            p.options.some((o) => o.id === p.correctOptionId),
            `Missing correctOptionId ${p.correctOptionId} in ${domain}`,
          );
          assert.ok(p.spokenPrompt.en.length > 0);
          assert.ok(p.spokenPrompt.kn.length > 0, `Missing Kannada prompt for ${domain}`);
        }
      }
    }
  });

    it('handles edge count=1 without infinite loop across all age bands', () => {
      for (const band of ['2.5-4', '4-6', '6-9'] as const) {
        const p = generateSortMatchPuzzle(band, 1, 'counting', {
          targetSkillId: 'count-dots-1',
        });
        assert.equal(p.options.length, 4);
        assert.ok(p.options.some((o) => o.id === 'count-1'));
      }
    });

    it('reconstructs exact targetSkillId for SM-2 review queues', () => {
    const add = generateSortMatchPuzzle('4-6', 0, undefined, {
      targetSkillId: 'math-add-2-plus-5',
    });
    assert.equal(add.skillId, 'math-add-2-plus-5');
    assert.equal(add.correctOptionId, 'add-7');

    const sh = generateSortMatchPuzzle('6-9', 0, undefined, {
      targetSkillId: 'phonics-digraph-sh',
    });
    assert.equal(sh.domain, 'phonics');
    assert.equal(sh.correctOptionId, 'ph-SH');
  });

  it('scales tracing tolerance by age band and rejects random whole-canvas scribbling', () => {
    assert.ok(getAgeTraceTolerancePx('2.5-4') > getAgeTraceTolerancePx('4-6'));
    assert.ok(getAgeTraceTolerancePx('4-6') > getAgeTraceTolerancePx('6-9'));

    const glyph = TRACING_GLYPHS[0]; // Letter B
    const onPath = glyph.strokes.flatMap((s) =>
      s.map((pt) => ({ x: pt.x * 300, y: pt.y * 300 })),
    );
    assert.ok(scoreTraceCoverage(glyph, onPath, 300, 300, 42) >= 0.7);

    // Random grid covering whole canvas should be penalized by off-path precision check.
    const scribble = [];
    for (let x = 0; x <= 300; x += 20) {
      for (let y = 0; y <= 300; y += 20) {
        scribble.push({ x, y });
      }
    }
    assert.ok(scoreTraceCoverage(glyph, scribble, 300, 300, 32) < 0.52);
  });

  it('includes Kannada translations on all bilingual flashcards', () => {
    assert.ok(BILINGUAL_DECK.length >= 5);
    for (const card of BILINGUAL_DECK) {
      assert.ok(card.words.kn.word.length > 0);
      assert.ok(card.words.en.word.length > 0);
    }
  });

  it('generates missing-addend math equations with dynamic visual kinds', () => {
    const miss = generateSortMatchPuzzle('4-6', 0, 'addition');
    assert.equal(miss.equationMode, 'missing-addend');
    assert.equal(miss.leftAddend, 4);
    assert.equal(miss.totalSum, 9);
    assert.equal(miss.correctOptionId, 'add-5');
    assert.ok(miss.visualKind);

    const reviewMiss = generateSortMatchPuzzle('6-9', 1, undefined, {
      targetSkillId: 'math-miss-3-to-8',
    });
    assert.equal(reviewMiss.equationMode, 'missing-addend');
    assert.equal(reviewMiss.correctOptionId, 'add-5');
  });

  it('includes valid English letter and Kannada akshara phonics slots', () => {
    assert.ok(WORD_PHONICS_SPECS.length >= 4);
    for (const spec of WORD_PHONICS_SPECS) {
      assert.ok(spec.en.choices.includes(spec.en.answer));
      assert.ok(spec.kn.choices.includes(spec.kn.answer));
      assert.equal(spec.en.slots[spec.en.missingIndex], '?');
      assert.equal(spec.kn.slots[spec.kn.missingIndex], '?');
    }
  });

  it('ships 3 bilingual leveled short stories with distinct page images and valid quizzes', () => {
    assert.equal(LEVELED_STORIES.length, 3);
    for (const story of LEVELED_STORIES) {
      assert.equal(story.pages.length, 4);
      const uniqueImgs = new Set(story.pages.map((p) => p.imageKey));
      assert.equal(uniqueImgs.size, 4, `Expected distinct images in ${story.id}`);
      assert.ok(story.quiz.options.some((o) => o.id === story.quiz.correctOptionId));
    }
    assert.ok(RHYME_RECITALS.length >= 2);
    for (const rhyme of RHYME_RECITALS) {
      assert.equal(rhyme.lines.length, 4);
      assert.ok(rhyme.knSummary.length > 0);
    }
  });

  it('ships valid visual logic, jigsaw, shadow match, and EN/KN word flashcard sets', () => {
    assert.ok(VISUAL_LOGIC_PUZZLES.filter((p) => p.kind === 'odd-one-out').length >= 3);
    assert.ok(VISUAL_LOGIC_PUZZLES.filter((p) => p.kind === 'pattern').length >= 3);
    for (const vl of VISUAL_LOGIC_PUZZLES) {
      assert.ok(vl.choices.includes(vl.correctAnswer));
    }
    assert.ok(JIGSAW_SCENES.length >= 2);
    assert.equal(SHADOW_MATCH_ITEMS.length, 3);
    assert.equal(WORD_FLASHCARD_PUZZLES.length, 3);
    for (const wf of WORD_FLASHCARD_PUZZLES) {
      assert.equal([...wf.en.letters].sort().join(''), [...wf.en.tray].sort().join(''));
      assert.equal([...wf.kn.letters].sort().join(''), [...wf.kn.tray].sort().join(''));
    }
  });
});
