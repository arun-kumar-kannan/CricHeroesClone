const {
  generateRoundRobinPairs,
  generateKnockoutBracket,
  generateFixtures,
  nextPowerOfTwo,
} = require('../src/services/fixtureGenerator');

const teamsOf = (n) => Array.from({ length: n }, (_, i) => `team-${i + 1}`);

describe('fixtureGenerator.generateRoundRobinPairs', () => {
  test('produces exactly n*(n-1)/2 fixtures for an even number of teams', () => {
    const teams = teamsOf(6);
    const rounds = generateRoundRobinPairs(teams);
    const totalFixtures = rounds.reduce((sum, r) => sum + r.length, 0);
    expect(totalFixtures).toBe((6 * 5) / 2); // 15
  });

  test('produces exactly n*(n-1)/2 fixtures for an odd number of teams (bye handled)', () => {
    const teams = teamsOf(5);
    const rounds = generateRoundRobinPairs(teams);
    const totalFixtures = rounds.reduce((sum, r) => sum + r.length, 0);
    expect(totalFixtures).toBe((5 * 4) / 2); // 10
  });

  test('every team plays every other team exactly once', () => {
    const teams = teamsOf(6);
    const rounds = generateRoundRobinPairs(teams);
    const seenPairs = new Set();
    rounds.flat().forEach(([a, b]) => {
      const key = [a, b].sort().join('|');
      expect(seenPairs.has(key)).toBe(false);
      seenPairs.add(key);
    });
    expect(seenPairs.size).toBe(15);
  });

  test('no team appears twice in the same round', () => {
    const teams = teamsOf(8);
    const rounds = generateRoundRobinPairs(teams);
    rounds.forEach((round) => {
      const seen = new Set();
      round.forEach(([a, b]) => {
        expect(seen.has(a)).toBe(false);
        expect(seen.has(b)).toBe(false);
        seen.add(a);
        seen.add(b);
      });
    });
  });
});

describe('fixtureGenerator.nextPowerOfTwo', () => {
  test.each([
    [1, 1],
    [2, 2],
    [3, 4],
    [4, 4],
    [5, 8],
    [7, 8],
    [8, 8],
    [9, 16],
  ])('nextPowerOfTwo(%i) === %i', (input, expected) => {
    expect(nextPowerOfTwo(input)).toBe(expected);
  });
});

describe('fixtureGenerator.generateKnockoutBracket', () => {
  test('handles a power-of-two team count with no byes', () => {
    const teams = teamsOf(8);
    const { round1Pairs, byeTeams, totalRounds } = generateKnockoutBracket(teams);
    expect(byeTeams.length).toBe(0);
    expect(round1Pairs.length).toBe(4);
    expect(totalRounds).toBe(3); // quarterfinal, semifinal, final
  });

  test('gives byes to the correct number of teams for a non-power-of-two count', () => {
    const teams = teamsOf(6);
    const { round1Pairs, byeTeams } = generateKnockoutBracket(teams);
    // bracketSize = 8, byeCount = 8 - 6 = 2
    expect(byeTeams.length).toBe(2);
    expect(round1Pairs.length).toBe(2); // remaining 4 teams play 2 matches
  });

  test('every team appears exactly once across round1 pairs + byes', () => {
    const teams = teamsOf(5);
    const { round1Pairs, byeTeams } = generateKnockoutBracket(teams);
    const allTeamsInBracket = [
      ...byeTeams,
      ...round1Pairs.flatMap(([a, b]) => [a, b]),
    ].filter(Boolean);
    expect(new Set(allTeamsInBracket).size).toBe(5);
  });
});

describe('fixtureGenerator.generateFixtures (top-level)', () => {
  test('League format returns round-robin fixtures with round labels', () => {
    const { fixtures, bracket } = generateFixtures('League', teamsOf(4));
    expect(fixtures.length).toBe(6); // 4*3/2
    expect(bracket).toBeNull();
    fixtures.forEach((f) => expect(f.round).toMatch(/^Round \d+$/));
  });

  test('Knockout format returns a bracket object and round-1 fixtures only', () => {
    const { fixtures, bracket } = generateFixtures('Knockout', teamsOf(4));
    expect(fixtures.length).toBe(2);
    expect(bracket).not.toBeNull();
    expect(bracket.totalRounds).toBe(2);
  });

  test('GroupKnockout splits teams into groups and round-robins within each', () => {
    const { fixtures, bracket } = generateFixtures('GroupKnockout', teamsOf(8));
    expect(bracket.groups.length).toBe(2);
    // Each group of 4 plays 4*3/2 = 6 fixtures, so 12 total.
    expect(fixtures.length).toBe(12);
  });

  test('throws for an unsupported format', () => {
    expect(() => generateFixtures('RoundRobinDeluxe', teamsOf(4))).toThrow();
  });
});
