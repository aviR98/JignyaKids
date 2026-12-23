import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BILINGUAL_DECK,
  TRACING_GLYPHS,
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
});
