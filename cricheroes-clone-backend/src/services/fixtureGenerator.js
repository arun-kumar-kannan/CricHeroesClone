const AppError = require('../utils/appError');

/**
 * Round-robin pairing using the standard "circle method": fix team[0], rotate
 * the rest. Produces n*(n-1)/2 fixtures for n teams (if n is odd, a bye slot
 * is added and any pairing against the bye is simply skipped).
 */
const generateRoundRobinPairs = (teamIds) => {
  const teams = [...teamIds];
  const hasBye = teams.length % 2 !== 0;
  if (hasBye) teams.push(null); // null = bye slot

  const n = teams.length;
  const rounds = n - 1;
  const half = n / 2;
  const pairsByRound = [];

  let arr = [...teams];
  for (let round = 0; round < rounds; round++) {
    const roundPairs = [];
    for (let i = 0; i < half; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== null && b !== null) {
        roundPairs.push(round % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    pairsByRound.push(roundPairs);
    // rotate all but the first element
    arr = [arr[0], ...arr.slice(-1), ...arr.slice(1, -1)];
  }

  return pairsByRound; // array of rounds, each an array of [teamA, teamB]
};

/**
 * Builds a single-elimination knockout bracket for n teams. When n is not a
 * power of two, the top (n - previousPowerOfTwo) seeds receive byes straight
 * into round 2, which is the standard tournament-seeding approach to handling
 * uneven brackets.
 */
const nextPowerOfTwo = (n) => {
  let p = 1;
  while (p < n) p *= 2;
  return p;
};

const generateKnockoutBracket = (teamIds) => {
  const teams = [...teamIds];
  const n = teams.length;
  const bracketSize = nextPowerOfTwo(n);
  const byeCount = bracketSize - n;

  // Seed order: standard bracket seeding (1 vs n, 2 vs n-1, ...) keeps strong
  // seeds apart; here we just use registration order as "seed" since the SRS
  // doesn't define a ranking/seeding input. Byes and round-1 pairings are
  // sliced from the REAL team list (length n), not a bracketSize-padded array
  // — padding to the next power of two is only used to size `totalRounds`.
  const byeTeams = teams.slice(0, byeCount);
  const playingTeams = teams.slice(byeCount);

  const round1Pairs = [];
  for (let i = 0; i < playingTeams.length; i += 2) {
    round1Pairs.push([playingTeams[i], playingTeams[i + 1] ?? null]);
  }

  const totalRounds = Math.log2(bracketSize);

  return {
    totalRounds,
    round1Pairs, // teams that must play round 1
    byeTeams, // teams that advance directly to round 2
  };
};

/**
 * GroupKnockout: split teams into 2 (or configurable) groups, round-robin
 * within each group, and reserve a knockout stage (semifinals + final) whose
 * participants are the top finishers of each group — determined only after
 * the group stage completes (so those bracket nodes start empty and are
 * filled in by the organizer / a follow-up job once group standings settle).
 */
const generateGroupKnockoutPlan = (teamIds, groupCount = 2) => {
  const teams = [...teamIds];
  if (teams.length < groupCount * 2) {
    throw new AppError(
      `Group + Knockout needs at least ${groupCount * 2} teams to form ${groupCount} groups.`,
      400
    );
  }

  const groups = Array.from({ length: groupCount }, () => []);
  teams.forEach((teamId, i) => {
    groups[i % groupCount].push(teamId);
  });

  const groupFixtures = groups.map((groupTeams, i) => ({
    groupName: String.fromCharCode(65 + i), // 'A', 'B', ...
    teams: groupTeams,
    roundsPairs: generateRoundRobinPairs(groupTeams),
  }));

  return { groups: groupFixtures };
};

/**
 * Top-level entry point used by the tournament controller.
 * Returns { fixtures: [{teamA, teamB, round}], bracket: {...} | null }
 * where `fixtures` are ready to be persisted as Match documents with status
 * 'Scheduled', and `bracket` (if any) should be persisted via TournamentBracket.
 */
const generateFixtures = (format, teamIds) => {
  if (format === 'League') {
    const roundsPairs = generateRoundRobinPairs(teamIds);
    const fixtures = [];
    roundsPairs.forEach((pairs, roundIndex) => {
      pairs.forEach(([teamA, teamB]) => {
        fixtures.push({ teamA, teamB, round: `Round ${roundIndex + 1}` });
      });
    });
    return { fixtures, bracket: null };
  }

  if (format === 'Knockout') {
    const { totalRounds, round1Pairs, byeTeams } = generateKnockoutBracket(teamIds);
    const fixtures = round1Pairs
      .filter(([a, b]) => a && b)
      .map(([teamA, teamB]) => ({ teamA, teamB, round: 'Round 1' }));

    return {
      fixtures,
      bracket: {
        totalRounds,
        round1Pairs,
        byeTeams,
      },
    };
  }

  if (format === 'GroupKnockout') {
    const { groups } = generateGroupKnockoutPlan(teamIds);
    const fixtures = [];
    groups.forEach((group) => {
      group.roundsPairs.forEach((pairs, roundIndex) => {
        pairs.forEach(([teamA, teamB]) => {
          fixtures.push({
            teamA,
            teamB,
            round: `Group ${group.groupName} - Round ${roundIndex + 1}`,
          });
        });
      });
    });

    return {
      fixtures,
      bracket: {
        totalRounds: null, // determined once group stage completes
        groups: groups.map((g) => ({ groupName: g.groupName, teams: g.teams })),
      },
    };
  }

  throw new AppError(`Unsupported tournament format: ${format}`, 400);
};

module.exports = {
  generateRoundRobinPairs,
  generateKnockoutBracket,
  generateGroupKnockoutPlan,
  generateFixtures,
  nextPowerOfTwo,
};
