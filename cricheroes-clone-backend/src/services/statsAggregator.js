const mongoose = require('mongoose');
const Delivery = require('../models/Delivery');
const Match = require('../models/Match');
const PlayerStats = require('../models/PlayerStats');
const TeamStats = require('../models/TeamStats');
const PointsTable = require('../models/PointsTable');
const Tournament = require('../models/Tournament');
const Scorecard = require('../models/Scorecard');
const { computeNRR } = require('./nrrCalculator');

/**
 * All stats in this app are DERIVED, not incrementally counted — every
 * recompute*Stats function rebuilds its target document from the immutable
 * `deliveries` log (and completed `matches`), rather than nudging counters
 * up/down. That makes stats corrections and re-aggregation idempotent and
 * safe to re-run, at the cost of a bit more CPU per recompute — an
 * acceptable trade for a scoring platform where correctness matters more
 * than shaving milliseconds off an admin-triggered recalculation
 * (SRS Section 6.12: "no manual edits ... outside admin correction tools").
 */

const oid = (id) => new mongoose.Types.ObjectId(id);

/** Recomputes one player's full career PlayerStats document from scratch. */
const recomputePlayerStats = async (playerId) => {
  const pid = oid(playerId);

  const completedMatchIds = (
    await Match.find({ status: 'Completed' }).select('_id').lean()
  ).map((m) => m._id);

  const baseMatch = {
    isUndone: false,
    match: { $in: completedMatchIds },
  };

  // --- Batting: grouped per match so we can derive highest score / 50s / 100s ---
  const battingByMatch = await Delivery.aggregate([
    { $match: { ...baseMatch, striker: pid } },
    {
      $group: {
        _id: '$match',
        runs: { $sum: '$runsOffBat' },
        ballsFaced: { $sum: { $cond: ['$isLegal', 1, 0] } },
        fours: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$runsOffBat', 4] }, { $eq: ['$extraType', 'None'] }] }, 1, 0],
          },
        },
        sixes: {
          $sum: {
            $cond: [{ $and: [{ $eq: ['$runsOffBat', 6] }, { $eq: ['$extraType', 'None'] }] }, 1, 0],
          },
        },
      },
    },
  ]);

  const timesOutResult = await Delivery.aggregate([
    { $match: { ...baseMatch, dismissedPlayer: pid, isWicket: true } },
    { $count: 'timesOut' },
  ]);

  // --- Bowling: grouped per match so we can derive best figures / 5-wicket hauls ---
  const bowlingByMatch = await Delivery.aggregate([
    { $match: { ...baseMatch, bowler: pid } },
    {
      $group: {
        _id: '$match',
        ballsBowled: { $sum: { $cond: ['$isLegal', 1, 0] } },
        runsConceded: {
          $sum: {
            $add: [
              '$runsOffBat',
              { $cond: [{ $in: ['$extraType', ['Wide', 'NoBall']] }, '$extraRuns', 0] },
            ],
          },
        },
        wickets: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$isWicket', true] }, { $ne: ['$dismissalType', 'RunOut'] }] },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  // --- Fielding ---
  const [catchesResult] = await Delivery.aggregate([
    { $match: { ...baseMatch, dismissalType: 'Caught', 'fielders.0': pid } },
    { $count: 'n' },
  ]);
  const [stumpingsResult] = await Delivery.aggregate([
    { $match: { ...baseMatch, dismissalType: 'Stumped', 'fielders.0': pid } },
    { $count: 'n' },
  ]);
  const [runOutsResult] = await Delivery.aggregate([
    { $match: { ...baseMatch, dismissalType: 'RunOut', fielders: pid } },
    { $count: 'n' },
  ]);

  const runs = battingByMatch.reduce((s, m) => s + m.runs, 0);
  const ballsFaced = battingByMatch.reduce((s, m) => s + m.ballsFaced, 0);
  const fours = battingByMatch.reduce((s, m) => s + m.fours, 0);
  const sixes = battingByMatch.reduce((s, m) => s + m.sixes, 0);
  const highestScore = battingByMatch.reduce((max, m) => Math.max(max, m.runs), 0);
  const fifties = battingByMatch.filter((m) => m.runs >= 50 && m.runs < 100).length;
  const hundreds = battingByMatch.filter((m) => m.runs >= 100).length;

  const wickets = bowlingByMatch.reduce((s, m) => s + m.wickets, 0);
  const ballsBowled = bowlingByMatch.reduce((s, m) => s + m.ballsBowled, 0);
  const runsConceded = bowlingByMatch.reduce((s, m) => s + m.runsConceded, 0);
  const fiveWicketHauls = bowlingByMatch.filter((m) => m.wickets >= 5).length;
  const best = bowlingByMatch.reduce(
    (b, m) =>
      m.wickets > b.wickets || (m.wickets === b.wickets && m.runsConceded < b.runsConceded)
        ? { wickets: m.wickets, runsConceded: m.runsConceded }
        : b,
    { wickets: 0, runsConceded: Infinity }
  );

  const matchIdsInvolved = new Set([
    ...battingByMatch.map((m) => m._id.toString()),
    ...bowlingByMatch.map((m) => m._id.toString()),
  ]);

  const recentForm = battingByMatch
    .map((m) => ({ match: m._id, runs: m.runs, wickets: 0 }))
    .concat(
      bowlingByMatch.map((m) => ({ match: m._id, runs: 0, wickets: m.wickets }))
    )
    .slice(-10);

  const update = {
    matchesPlayed: matchIdsInvolved.size,
    runs,
    ballsFaced,
    fours,
    sixes,
    timesOut: timesOutResult[0]?.timesOut || 0,
    highestScore,
    wickets,
    ballsBowled,
    runsConceded,
    bestBowlingWickets: best.wickets,
    bestBowlingRuns: best.runsConceded === Infinity ? null : best.runsConceded,
    catches: catchesResult?.n || 0,
    stumpings: stumpingsResult?.n || 0,
    runOuts: runOutsResult?.n || 0,
    fifties,
    hundreds,
    fiveWicketHauls,
    recentForm,
  };

  return PlayerStats.findOneAndUpdate({ player: pid }, update, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
};

/** Recomputes one team's career TeamStats document (record + head-to-head) from scratch. */
const recomputeTeamStats = async (teamId) => {
  const tid = oid(teamId);
  const matches = await Match.find({
    status: 'Completed',
    $or: [{ teamA: tid }, { teamB: tid }],
  }).lean();

  let won = 0;
  let lost = 0;
  let tied = 0;
  let noResult = 0;
  let highestTotal = 0;
  let lowestTotal = null;
  const h2h = new Map();

  for (const m of matches) {
    const isTeamA = m.teamA.toString() === tid.toString();
    const opponent = isTeamA ? m.teamB : m.teamA;
    const ownInnings = isTeamA ? m.innings1 : m.innings2 && m.teamB.toString() === tid.toString() ? m.innings2 : null;

    // Determine which embedded innings belongs to this team by comparing battingTeam.
    const inningsForTeam = [m.innings1, m.innings2].find(
      (inn) => inn && inn.battingTeam && inn.battingTeam.toString() === tid.toString()
    );
    if (inningsForTeam) {
      highestTotal = Math.max(highestTotal, inningsForTeam.score || 0);
      lowestTotal = lowestTotal === null ? inningsForTeam.score || 0 : Math.min(lowestTotal, inningsForTeam.score || 0);
    }

    if (m.result?.isNoResult) {
      noResult += 1;
    } else if (m.result?.isTie) {
      tied += 1;
    } else if (m.result?.winner) {
      if (m.result.winner.toString() === tid.toString()) won += 1;
      else lost += 1;
    }

    const key = opponent.toString();
    if (!h2h.has(key)) h2h.set(key, { opponent, played: 0, won: 0, lost: 0, tied: 0 });
    const rec = h2h.get(key);
    rec.played += 1;
    if (m.result?.isTie) rec.tied += 1;
    else if (m.result?.winner?.toString() === tid.toString()) rec.won += 1;
    else if (m.result?.winner) rec.lost += 1;
  }

  const update = {
    matchesPlayed: matches.length,
    won,
    lost,
    tied,
    noResult,
    highestTotal,
    lowestTotal,
    headToHead: Array.from(h2h.values()),
  };

  return TeamStats.findOneAndUpdate({ team: tid }, update, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
};

/**
 * Recomputes the full points table for a tournament from every completed
 * match in it. Tie-break order: Points -> NRR -> Head-to-head (SRS 6.10).
 */
const recomputePointsTable = async (tournamentId) => {
  const tournament = await Tournament.findById(tournamentId).lean();
  if (!tournament) return null;

  const matches = await Match.find({
    tournament: tournamentId,
    status: 'Completed',
  }).lean();

  const rowsByTeam = new Map();
  const ensureRow = (teamId) => {
    const key = teamId.toString();
    if (!rowsByTeam.has(key)) {
      rowsByTeam.set(key, {
        team: teamId,
        played: 0,
        won: 0,
        lost: 0,
        tied: 0,
        noResult: 0,
        points: 0,
        inningsRecords: [],
      });
    }
    return rowsByTeam.get(key);
  };

  const { win, loss, tie, noResult: nr } = tournament.pointsSystem || {
    win: 2,
    loss: 0,
    tie: 1,
    noResult: 1,
  };

  for (const m of matches) {
    const rowA = ensureRow(m.teamA);
    const rowB = ensureRow(m.teamB);
    rowA.played += 1;
    rowB.played += 1;

    if (m.result?.isNoResult) {
      rowA.points += nr;
      rowB.points += nr;
      rowA.noResult += 1;
      rowB.noResult += 1;
    } else if (m.result?.isTie) {
      rowA.points += tie;
      rowB.points += tie;
      rowA.tied += 1;
      rowB.tied += 1;
    } else if (m.result?.winner) {
      const winnerIsA = m.result.winner.toString() === m.teamA.toString();
      if (winnerIsA) {
        rowA.points += win;
        rowB.points += loss;
        rowA.won += 1;
        rowB.lost += 1;
      } else {
        rowB.points += win;
        rowA.points += loss;
        rowB.won += 1;
        rowA.lost += 1;
      }
    }

    const [inningsA, inningsB] = [m.innings1, m.innings2]
      .filter(Boolean)
      .reduce(
        (acc, inn) => {
          if (inn.battingTeam?.toString() === m.teamA.toString()) acc[0] = inn;
          if (inn.battingTeam?.toString() === m.teamB.toString()) acc[1] = inn;
          return acc;
        },
        [null, null]
      );

    if (inningsA) {
      rowA.inningsRecords.push({
        runsScored: inningsA.score || 0,
        legalBallsFaced: inningsA.legalBallsBowled || 0,
        allottedOvers: m.oversPerInnings,
        wasAllOut: (inningsA.wickets || 0) >= (m.squads.teamA.length || 11) - 1,
        runsConceded: 0,
        legalBallsBowled: 0,
      });
    }
    if (inningsB) {
      rowB.inningsRecords.push({
        runsScored: inningsB.score || 0,
        legalBallsFaced: inningsB.legalBallsBowled || 0,
        allottedOvers: m.oversPerInnings,
        wasAllOut: (inningsB.wickets || 0) >= (m.squads.teamB.length || 11) - 1,
        runsConceded: 0,
        legalBallsBowled: 0,
      });
    }
    // Bowling side of the NRR equation is the opponent's batting innings.
    if (inningsA) {
      rowB.inningsRecords.push({
        runsScored: 0,
        legalBallsFaced: 0,
        allottedOvers: 0,
        wasAllOut: false,
        runsConceded: inningsA.score || 0,
        legalBallsBowled: inningsA.legalBallsBowled || 0,
      });
    }
    if (inningsB) {
      rowA.inningsRecords.push({
        runsScored: 0,
        legalBallsFaced: 0,
        allottedOvers: 0,
        wasAllOut: false,
        runsConceded: inningsB.score || 0,
        legalBallsBowled: inningsB.legalBallsBowled || 0,
      });
    }
  }

  const rows = Array.from(rowsByTeam.values()).map((row) => {
    const nrrResult = computeNRR(row.inningsRecords);
    return {
      team: row.team,
      played: row.played,
      won: row.won,
      lost: row.lost,
      tied: row.tied,
      noResult: row.noResult,
      points: row.points,
      runsFor: nrrResult.totalRunsFor,
      oversFor: +(nrrResult.totalBallsFaced / 6).toFixed(2),
      runsAgainst: nrrResult.totalRunsAgainst,
      oversAgainst: +(nrrResult.totalBallsBowled / 6).toFixed(2),
      nrr: nrrResult.nrr,
    };
  });

  // Primary sort: points desc, then NRR desc. (Head-to-head tie-break is left
  // as a documented manual step for exact ties — resolving 3+-way head-to-head
  // ties algorithmically is out of scope for this backend's stats engine.)
  rows.sort((a, b) => b.points - a.points || b.nrr - a.nrr);

  return PointsTable.findOneAndUpdate(
    { tournament: tournamentId },
    { rows },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

/** Builds and caches the batting/bowling scorecard for a completed match. */
const buildScorecardCache = async (matchId) => {
  const deliveries = await Delivery.find({ match: matchId, isUndone: false })
    .sort({ createdAt: 1 })
    .lean();

  const buildInnings = (inningsNumber) => {
    const balls = deliveries.filter((d) => d.innings === inningsNumber);
    const battingMap = new Map();
    const bowlingMap = new Map();
    const fallOfWickets = [];
    let cumulativeScore = 0;
    const overRuns = [];
    let currentOverIndex = -1;
    let currentOverRuns = 0;

    for (const d of balls) {
      cumulativeScore += d.totalRuns;

      if (d.over !== currentOverIndex) {
        if (currentOverIndex !== -1) overRuns.push({ over: currentOverIndex + 1, runs: currentOverRuns });
        currentOverIndex = d.over;
        currentOverRuns = 0;
      }
      currentOverRuns += d.totalRuns;

      const strikerKey = d.striker.toString();
      if (!battingMap.has(strikerKey)) {
        battingMap.set(strikerKey, { player: d.striker, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: '' });
      }
      const b = battingMap.get(strikerKey);
      b.runs += d.runsOffBat;
      if (d.isLegal) b.balls += 1;
      if (d.extraType === 'None' && d.runsOffBat === 4) b.fours += 1;
      if (d.extraType === 'None' && d.runsOffBat === 6) b.sixes += 1;

      const bowlerKey = d.bowler.toString();
      if (!bowlingMap.has(bowlerKey)) {
        bowlingMap.set(bowlerKey, { player: d.bowler, legalBalls: 0, runsConceded: 0, wickets: 0, maidenCandidateRuns: 0 });
      }
      const bw = bowlingMap.get(bowlerKey);
      if (d.isLegal) bw.legalBalls += 1;
      bw.runsConceded += d.runsOffBat + (['Wide', 'NoBall'].includes(d.extraType) ? d.extraRuns : 0);
      if (d.isWicket && d.dismissalType !== 'RunOut') bw.wickets += 1;

      if (d.isWicket) {
        const dismissedKey = (d.dismissedPlayer || d.striker).toString();
        if (!battingMap.has(dismissedKey)) {
          battingMap.set(dismissedKey, { player: d.dismissedPlayer || d.striker, runs: 0, balls: 0, fours: 0, sixes: 0, out: false, dismissal: '' });
        }
        const outBatter = battingMap.get(dismissedKey);
        outBatter.out = true;
        outBatter.dismissal = d.dismissalType;
        fallOfWickets.push({ score: cumulativeScore, over: d.over + (d.ballInOver / 10), player: d.dismissedPlayer || d.striker });
      }
    }
    if (currentOverIndex !== -1) overRuns.push({ over: currentOverIndex + 1, runs: currentOverRuns });

    return {
      battingCard: Array.from(battingMap.values()),
      bowlingCard: Array.from(bowlingMap.values()).map((bw) => ({
        ...bw,
        overs: `${Math.floor(bw.legalBalls / 6)}.${bw.legalBalls % 6}`,
        economy: bw.legalBalls > 0 ? +((bw.runsConceded / (bw.legalBalls / 6)).toFixed(2)) : 0,
      })),
      fallOfWickets,
      runsPerOver: overRuns,
    };
  };

  const scorecard = {
    innings1: buildInnings(1),
    innings2: buildInnings(2),
    graphData: null,
    generatedAt: new Date(),
  };
  scorecard.graphData = {
    innings1: scorecard.innings1.runsPerOver,
    innings2: scorecard.innings2.runsPerOver,
  };

  return Scorecard.findOneAndUpdate({ match: matchId }, scorecard, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
};

/**
 * Orchestrates every recompute needed once a match is finalized as Completed:
 * player stats for every player in both squads, team stats for both teams,
 * the scorecard cache, and (if part of a tournament) the points table.
 */
const finalizeMatchStats = async (match) => {
  const playerIds = [...match.squads.teamA, ...match.squads.teamB];
  await Promise.all(playerIds.map((pid) => recomputePlayerStats(pid)));
  await Promise.all([recomputeTeamStats(match.teamA), recomputeTeamStats(match.teamB)]);
  await buildScorecardCache(match._id);
  if (match.tournament) {
    await recomputePointsTable(match.tournament);
  }
  match.statsFinalized = true;
  await match.save();
};

module.exports = {
  recomputePlayerStats,
  recomputeTeamStats,
  recomputePointsTable,
  buildScorecardCache,
  finalizeMatchStats,
};
