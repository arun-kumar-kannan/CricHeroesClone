/**
 * NRR = (Total runs scored / Total overs faced) − (Total runs conceded / Total overs bowled)
 * SRS Section 6.10. Only completed league-stage matches count.
 *
 * Standard cricket convention (applied here): if a team is bowled out (all out)
 * before facing its full quota of overs, its "overs faced" for that innings is
 * counted as the FULL allotted overs for the match (not the overs it actually
 * lasted) — otherwise a team collapsing in 5 overs would get an unfairly
 * flattering rate. Overs bowled (as the bowling side) always use the actual
 * overs delivered.
 */

/** Converts a legal-ball count into cricket "overs.balls" decimal notation is NOT
 * what we want for NRR math — NRR needs true fractional overs (balls/6), so we
 * keep everything in legal-ball counts internally and only divide by 6 at the end. */
const ballsToTrueOvers = (legalBalls) => legalBalls / 6;

/**
 * @param {Array} inningsRecords - one entry per innings the team was involved in:
 *   {
 *     runsScored, legalBallsFaced, allottedOvers, wasAllOut,
 *     runsConceded, legalBallsBowled
 *   }
 */
const computeNRR = (inningsRecords) => {
  let totalRunsFor = 0;
  let totalBallsFaced = 0;
  let totalRunsAgainst = 0;
  let totalBallsBowled = 0;

  for (const rec of inningsRecords) {
    totalRunsFor += rec.runsScored || 0;
    totalBallsFaced += rec.wasAllOut
      ? rec.allottedOvers * 6
      : rec.legalBallsFaced || 0;

    totalRunsAgainst += rec.runsConceded || 0;
    totalBallsBowled += rec.legalBallsBowled || 0;
  }

  const oversFaced = ballsToTrueOvers(totalBallsFaced);
  const oversBowled = ballsToTrueOvers(totalBallsBowled);

  const runRateFor = oversFaced > 0 ? totalRunsFor / oversFaced : 0;
  const runRateAgainst = oversBowled > 0 ? totalRunsAgainst / oversBowled : 0;

  const nrr = +(runRateFor - runRateAgainst).toFixed(3);

  return {
    nrr,
    totalRunsFor,
    totalBallsFaced,
    totalRunsAgainst,
    totalBallsBowled,
  };
};

module.exports = { computeNRR, ballsToTrueOvers };
