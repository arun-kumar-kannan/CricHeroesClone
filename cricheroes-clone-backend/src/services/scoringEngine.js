const AppError = require('../utils/appError');
const Delivery = require('../models/Delivery');

const UNDO_GRACE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes, per SRS 6.7 validation rules

/**
 * Dismissal types that are legally possible on an extra delivery.
 * Bowled / Caught / LBW / HitWicket cannot occur on a Wide (ball never
 * legitimately reaches the bat in a way the law allows those dismissals);
 * on a No Ball only Run Out (and the catch-all 'Other' for obstruction /
 * hit-the-ball-twice) is possible.
 */
const DISMISSALS_ALLOWED_ON_EXTRA = {
  Wide: ['RunOut', 'Stumped', 'HitWicket', 'Other'],
  NoBall: ['RunOut', 'Other'],
};

/** Builds the short display code used in `recentBalls` (matches the compact
 * dot-ball / over-timeline UI described in SRS Section 6.7 & 13). */
const labelForDelivery = (d) => {
  if (d.isWicket) return 'W';
  if (d.extraType === 'Wide') return d.extraRuns > 1 ? `Wd+${d.extraRuns - 1}` : 'Wd';
  if (d.extraType === 'NoBall') return d.runsOffBat > 0 ? `Nb+${d.runsOffBat}` : 'Nb';
  if (d.extraType === 'Bye') return `B${d.extraRuns}`;
  if (d.extraType === 'LegBye') return `Lb${d.extraRuns}`;
  return String(d.runsOffBat);
};

/** The portion of runs on this ball that were physically run between the
 * wickets — this is what determines whether the striker/non-striker swap. */
const parityRunsFor = (d) => {
  if (d.extraType === 'Wide') return Math.max(0, d.extraRuns - 1);
  if (d.extraType === 'NoBall') return d.runsOffBat;
  if (d.extraType === 'Bye' || d.extraType === 'LegBye') return d.extraRuns;
  return d.runsOffBat;
};

const formatOversDisplay = (legalBalls) => {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return Number(`${overs}.${balls}`);
};

/**
 * Validates and normalizes a raw delivery request body into the fields that
 * will actually be persisted on the Delivery document. Throws AppError on
 * any rule violation (SRS Section 15 validation rules for the Delivery entity).
 */
const normalizeDeliveryInput = (body) => {
  const extraType = body.extraType || 'None';
  const validExtraTypes = ['None', 'Wide', 'NoBall', 'Bye', 'LegBye'];
  if (!validExtraTypes.includes(extraType)) {
    throw new AppError(`Invalid extraType: ${extraType}`, 400);
  }

  const rawRuns = Number.isInteger(body.runs) ? body.runs : 0;
  if (rawRuns < 0 || rawRuns > 6) {
    throw new AppError('runs must be an integer between 0 and 6.', 400);
  }

  let runsOffBat = 0;
  let extraRuns = 0;
  const isLegal = extraType !== 'Wide' && extraType !== 'NoBall';

  if (extraType === 'None') {
    runsOffBat = rawRuns;
  } else if (extraType === 'Wide') {
    extraRuns = 1 + rawRuns;
  } else if (extraType === 'NoBall') {
    runsOffBat = rawRuns;
    extraRuns = 1;
  } else {
    // Bye / LegBye
    extraRuns = rawRuns;
  }

  const isWicket = Boolean(body.isWicket);
  let dismissalType = null;
  if (isWicket) {
    if (!body.dismissalType) {
      throw new AppError('dismissalType is required when isWicket is true.', 400);
    }
    const allowed = DISMISSALS_ALLOWED_ON_EXTRA[extraType];
    if (allowed && !allowed.includes(body.dismissalType)) {
      throw new AppError(
        `Dismissal type "${body.dismissalType}" is not legally possible on a ${extraType}.`,
        400
      );
    }
    dismissalType = body.dismissalType;
  }

  return {
    runsOffBat,
    extraType,
    extraRuns,
    isLegal,
    totalRuns: runsOffBat + extraRuns,
    isWicket,
    dismissalType,
    dismissedPlayer: body.dismissedPlayer || null,
    fielders: Array.isArray(body.fielders) ? body.fielders : [],
  };
};

/**
 * Rebuilds the full projection (score, wickets, overs, recent balls, and the
 * current striker/non-striker/bowler) for one innings by replaying its
 * delivery log in order. This is the single source of truth used both after
 * recording a new ball and after an undo — matching the SRS's own framing of
 * scorecards as "derived, not manually entered" from `deliveries`.
 */
const computeInningsState = (deliveries, squadSize) => {
  let score = 0;
  let wickets = 0;
  let legalBalls = 0;
  const recentBalls = [];
  let strikerId = null;
  let nonStrikerId = null;
  let currentBowlerId = null;
  let previousBowlerId = null;

  for (const d of deliveries) {
    strikerId = d.striker;
    nonStrikerId = d.nonStriker;
    currentBowlerId = d.bowler;

    score += d.totalRuns;
    if (d.isWicket) wickets += 1;
    if (d.isLegal) legalBalls += 1;

    recentBalls.push(labelForDelivery(d));
    if (recentBalls.length > 12) recentBalls.shift();

    if (parityRunsFor(d) % 2 === 1) {
      [strikerId, nonStrikerId] = [nonStrikerId, strikerId];
    }

    if (d.isWicket) {
      const dismissed = d.dismissedPlayer ? d.dismissedPlayer.toString() : null;
      if (dismissed && strikerId && strikerId.toString() === dismissed) {
        strikerId = null;
      } else if (dismissed && nonStrikerId && nonStrikerId.toString() === dismissed) {
        nonStrikerId = null;
      } else if (!dismissed) {
        // No specific batter named (e.g. simple bowled/caught) — the striker is out.
        strikerId = null;
      }
    }

    if (d.isLegal && legalBalls % 6 === 0) {
      previousBowlerId = currentBowlerId;
      currentBowlerId = null;
      if (strikerId && nonStrikerId) {
        [strikerId, nonStrikerId] = [nonStrikerId, strikerId];
      }
    }
  }

  const isAllOut = wickets >= squadSize - 1;

  return {
    score,
    wickets,
    legalBallsBowled: legalBalls,
    overs: formatOversDisplay(legalBalls),
    recentBalls,
    strikerId,
    nonStrikerId,
    currentBowlerId,
    previousBowlerId,
    isAllOut,
  };
};

/**
 * Records one ball for the given match/innings. Persists the Delivery
 * document, replays the innings log to refresh the cached projection on the
 * Match document, and reports back which broadcast-worthy events occurred
 * so the controller/socket layer can emit the right Socket.IO events.
 */
const recordDelivery = async (match, inningsKey, inningsNumber, body, scorerUserId) => {
  const innings = match[inningsKey];

  if (!innings.strikerId || !innings.nonStrikerId) {
    throw new AppError('Set the current batsmen (PUT /matches/:id/batsmen) before scoring.', 400);
  }
  if (!innings.currentBowlerId) {
    throw new AppError('Set the current bowler (PUT /matches/:id/bowler) before scoring.', 400);
  }

  const normalized = normalizeDeliveryInput(body);
  const legalBallsBefore = innings.legalBallsBowled;
  const over = Math.floor(legalBallsBefore / 6);
  const ballInOver = (legalBallsBefore % 6) + 1;

  const battingTeam = inningsKey === 'innings1' ? match.teamA : innings.battingTeam;
  const bowlingTeam = inningsKey === 'innings1' ? match.teamB : innings.bowlingTeam;

  const delivery = await Delivery.create({
    match: match._id,
    innings: inningsNumber,
    over,
    ballInOver,
    battingTeam: innings.battingTeam || battingTeam,
    bowlingTeam: innings.bowlingTeam || bowlingTeam,
    bowler: innings.currentBowlerId,
    striker: innings.strikerId,
    nonStriker: innings.nonStrikerId,
    runsOffBat: normalized.runsOffBat,
    extraType: normalized.extraType,
    extraRuns: normalized.extraRuns,
    isWicket: normalized.isWicket,
    dismissalType: normalized.dismissalType,
    dismissedPlayer: normalized.isWicket
      ? normalized.dismissedPlayer || innings.strikerId
      : null,
    fielders: normalized.fielders,
    isLegal: normalized.isLegal,
    totalRuns: normalized.totalRuns,
    scoredBy: scorerUserId,
  });

  const squadSize =
    inningsKey === 'innings1'
      ? match.squads.teamA.length || 11
      : match.squads.teamB.length || 11;

  const allDeliveries = await Delivery.find({
    match: match._id,
    innings: inningsNumber,
    isUndone: false,
  }).sort({ createdAt: 1 });

  const projection = computeInningsState(allDeliveries, squadSize);

  Object.assign(innings, {
    score: projection.score,
    wickets: projection.wickets,
    legalBallsBowled: projection.legalBallsBowled,
    overs: projection.overs,
    recentBalls: projection.recentBalls,
    strikerId: projection.strikerId,
    nonStrikerId: projection.nonStrikerId,
    currentBowlerId: projection.currentBowlerId,
    previousBowlerId: projection.previousBowlerId,
  });

  const oversExhausted = projection.legalBallsBowled >= match.oversPerInnings * 6;
  const targetChased =
    inningsNumber === 2 && innings.target != null && projection.score >= innings.target;
  const inningsComplete = projection.isAllOut || oversExhausted || targetChased;
  innings.isComplete = inningsComplete;

  match.lastDeliveryAt = new Date();

  const events = {
    overComplete: normalized.isLegal && projection.legalBallsBowled % 6 === 0,
    inningsComplete,
    wicketFell: normalized.isWicket,
    milestone: null, // populated by statsAggregator-side helper if desired
  };

  return { delivery, match, events };
};

/**
 * Undo: soft-marks the most recent (non-undone) delivery for the given
 * innings as undone, then replays the remaining log to restore the exact
 * prior projection. Only the single most recent ball may be undone, and only
 * within the grace window (SRS 6.7 / 15).
 */
const undoLastDelivery = async (match, inningsKey, inningsNumber) => {
  const lastDelivery = await Delivery.findOne({
    match: match._id,
    innings: inningsNumber,
    isUndone: false,
  }).sort({ createdAt: -1 });

  if (!lastDelivery) {
    throw new AppError('There is no delivery to undo for this innings.', 400);
  }

  const ageMs = Date.now() - new Date(lastDelivery.createdAt).getTime();
  if (ageMs > UNDO_GRACE_WINDOW_MS) {
    throw new AppError('Undo window has expired (2 minutes).', 400);
  }

  lastDelivery.isUndone = true;
  await lastDelivery.save();

  const innings = match[inningsKey];
  const squadSize =
    inningsKey === 'innings1'
      ? match.squads.teamA.length || 11
      : match.squads.teamB.length || 11;

  const remaining = await Delivery.find({
    match: match._id,
    innings: inningsNumber,
    isUndone: false,
  }).sort({ createdAt: 1 });

  const projection = computeInningsState(remaining, squadSize);

  Object.assign(innings, {
    score: projection.score,
    wickets: projection.wickets,
    legalBallsBowled: projection.legalBallsBowled,
    overs: projection.overs,
    recentBalls: projection.recentBalls,
    strikerId: projection.strikerId ?? lastDelivery.striker,
    nonStrikerId: projection.nonStrikerId ?? lastDelivery.nonStriker,
    currentBowlerId: projection.currentBowlerId ?? lastDelivery.bowler,
    isComplete: false,
  });

  return { match, undoneDelivery: lastDelivery };
};

module.exports = {
  normalizeDeliveryInput,
  computeInningsState,
  recordDelivery,
  undoLastDelivery,
  formatOversDisplay,
  labelForDelivery,
  UNDO_GRACE_WINDOW_MS,
};
