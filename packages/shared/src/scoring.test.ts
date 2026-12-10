import { describe, it, expect } from 'vitest';
import { scoreMatch, buildStandings, ScoringError, DEFAULT_SCORING_RULES } from './scoring';

describe('scoreMatch', () => {
  it('adds placement points and kill points', () => {
    const [winner] = scoreMatch([
      { entrantId: 'a', placement: 1, kills: 5 },
      { entrantId: 'b', placement: 2, kills: 0 },
    ]);
    expect(winner?.placementPoints).toBe(12);
    expect(winner?.killPoints).toBe(5);
    expect(winner?.totalPoints).toBe(17);
  });

  it('scores zero placement points beyond the 10th place table', () => {
    const entries = Array.from({ length: 11 }, (_, i) => ({
      entrantId: `e${i + 1}`,
      placement: i + 1,
      kills: 2,
    }));
    const scored = scoreMatch(entries);
    const eleventh = scored.find((e) => e.entrantId === 'e11');
    expect(eleventh?.placementPoints).toBe(0);
    expect(eleventh?.totalPoints).toBe(2);
  });

  it('rejects duplicate placements', () => {
    expect(() =>
      scoreMatch([
        { entrantId: 'a', placement: 1, kills: 0 },
        { entrantId: 'b', placement: 1, kills: 0 },
      ]),
    ).toThrow(ScoringError);
  });

  it('rejects kill counts outside 0 to 99', () => {
    expect(() => scoreMatch([{ entrantId: 'a', placement: 1, kills: 100 }])).toThrow(ScoringError);
    expect(() => scoreMatch([{ entrantId: 'a', placement: 1, kills: -1 }])).toThrow(ScoringError);
  });
});

describe('buildStandings', () => {
  it('ranks by total points across matches', () => {
    const m1 = scoreMatch([
      { entrantId: 'a', placement: 1, kills: 0 }, // 12
      { entrantId: 'b', placement: 2, kills: 3 }, // 12
    ]);
    const m2 = scoreMatch([
      { entrantId: 'b', placement: 1, kills: 0 }, // 12
      { entrantId: 'a', placement: 2, kills: 0 }, // 9
    ]);
    const standings = buildStandings([m1, m2]);
    expect(standings.map((s) => s.entrantId)).toEqual(['b', 'a']);
    expect(standings.map((s) => s.rank)).toEqual([1, 2]);
    expect(standings[0]?.totalPoints).toBe(24);
  });

  it('breaks equal totals by wins first', () => {
    const match = scoreMatch([
      { entrantId: 'x', placement: 1, kills: 0 }, // 12, win
      { entrantId: 'y', placement: 2, kills: 3 }, // 12, no win
    ]);
    const standings = buildStandings([match]);
    expect(standings[0]?.entrantId).toBe('x');
    expect(standings[0]?.rank).toBe(1);
    expect(standings[1]?.rank).toBe(2);
  });

  it('gives identical records the same rank', () => {
    const match = scoreMatch([
      { entrantId: 'p', placement: 1, kills: 0 },
      { entrantId: 'q', placement: 2, kills: 0 },
    ]);
    // Same totals and wins only if we add a matching second match with swapped results
    const mirror = scoreMatch([
      { entrantId: 'q', placement: 1, kills: 0 },
      { entrantId: 'p', placement: 2, kills: 0 },
    ]);
    const standings = buildStandings([match, mirror], DEFAULT_SCORING_RULES);
    expect(standings.map((s) => s.rank)).toEqual([1, 1]);
  });
});
