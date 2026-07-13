const { computeNRR } = require('../src/services/nrrCalculator');

describe('nrrCalculator.computeNRR', () => {
  test('computes a simple positive NRR for a single match won batting first', () => {
    // Team scores 160/6 in 20 overs (120 balls), restricts opponent to 140 all out in 18.4 overs.
    const records = [
      {
        runsScored: 160,
        legalBallsFaced: 120,
        allottedOvers: 20,
        wasAllOut: false,
        runsConceded: 0,
        legalBallsBowled: 0,
      },
      {
        runsScored: 0,
        legalBallsFaced: 0,
        allottedOvers: 0,
        wasAllOut: false,
        runsConceded: 140,
        legalBallsBowled: 112, // 18.4 overs = 18*6+4 = 112 balls
      },
    ];

    const result = computeNRR(records);
    // Run rate for: 160 / (120/6) = 8.0
    // Run rate against: 140 / (112/6) = 7.5
    expect(result.nrr).toBeCloseTo(0.5, 1);
  });

  test('uses full allotted overs (not actual balls faced) when a team is bowled out', () => {
    // A team is skittled for 60 in just 10 overs (60 balls) of a 20-over match —
    // NRR must treat this as if they'd faced all 20 overs (120 balls), per the
    // standard cricket convention, not the 10 overs they actually lasted.
    const records = [
      {
        runsScored: 60,
        legalBallsFaced: 60,
        allottedOvers: 20,
        wasAllOut: true,
        runsConceded: 0,
        legalBallsBowled: 0,
      },
    ];

    const result = computeNRR(records);
    // Run rate for: 60 / (120/6) = 3.0 (NOT 60 / (60/6) = 6.0)
    expect(result.totalBallsFaced).toBe(120);
    expect(result.nrr).toBeCloseTo(3.0, 1);
  });

  test('returns 0 when there are no innings records', () => {
    const result = computeNRR([]);
    expect(result.nrr).toBe(0);
  });

  test('produces a negative NRR when a team concedes more runs than it scores, rate-adjusted', () => {
    const records = [
      {
        runsScored: 100,
        legalBallsFaced: 120,
        allottedOvers: 20,
        wasAllOut: false,
        runsConceded: 0,
        legalBallsBowled: 0,
      },
      {
        runsScored: 0,
        legalBallsFaced: 0,
        allottedOvers: 0,
        wasAllOut: false,
        runsConceded: 150,
        legalBallsBowled: 120,
      },
    ];
    const result = computeNRR(records);
    expect(result.nrr).toBeLessThan(0);
  });
});
