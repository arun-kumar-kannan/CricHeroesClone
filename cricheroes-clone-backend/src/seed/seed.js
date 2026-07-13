/**
 * Development seed script.
 *
 * Usage:
 *   npm run seed            — clears and repopulates the database with demo data
 *   npm run seed:destroy    — only clears the database
 *
 * Populates users/teams/players roughly matching the frontend's mock data
 * (see cricheroes-clone/src/data/mockData.js) so the UI has believable
 * content to point at once wired up to this API, then generates a
 * round-robin tournament and simulates one full match ball-by-ball through
 * the real scoring engine so scorecards/points-table/stats all have
 * genuine derived data rather than hand-typed fixtures.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Player = require('../models/Player');
const Team = require('../models/Team');
const Tournament = require('../models/Tournament');
const TournamentTeam = require('../models/TournamentTeam');
const Match = require('../models/Match');
const Delivery = require('../models/Delivery');
const PlayerStats = require('../models/PlayerStats');
const TeamStats = require('../models/TeamStats');
const PointsTable = require('../models/PointsTable');
const Notification = require('../models/Notification');
const Scorecard = require('../models/Scorecard');
const AuditLog = require('../models/AuditLog');

const scoringEngine = require('../services/scoringEngine');
const { finalizeMatchStats } = require('../services/statsAggregator');
const { generateFixtures } = require('../services/fixtureGenerator');
const { deriveAutomaticResult } = require('../controllers/matchController');

const DEFAULT_PASSWORD = 'Password123';

const TEAMS_SEED = [
  { key: 't1', name: 'Turf Titans', shortCode: 'TTN', homeGround: 'Marina Turf Arena', manager: 'Rohan Iyer' },
  { key: 't2', name: 'Chepauk Chargers', shortCode: 'CHC', homeGround: 'Chepauk Box Ground', manager: 'Vikram Rao' },
  { key: 't3', name: 'Adyar Avengers', shortCode: 'ADV', homeGround: 'Adyar Sports Club', manager: 'Suresh Nair' },
  { key: 't4', name: 'Besant Bulls', shortCode: 'BSB', homeGround: 'Besant Nagar Ground', manager: 'Karthik Subramaniam' },
  { key: 't5', name: 'Velachery Vipers', shortCode: 'VLV', homeGround: 'Velachery Indoor Stadium', manager: 'Naveen Kumar' },
  { key: 't6', name: 'Guindy Gladiators', shortCode: 'GDG', homeGround: 'Guindy Turf Park', manager: 'Manoj Pillai' },
];

const NAMED_PLAYERS = [
  { name: 'Arjun Mehta', team: 't1', battingStyle: 'Right-hand', bowlingStyle: 'Right-arm fast', jersey: 7 },
  { name: 'Karthik Vasan', team: 't1', battingStyle: 'Left-hand', bowlingStyle: 'Left-arm spin', jersey: 11 },
  { name: 'Ramesh Iyer', team: 't2', battingStyle: 'Right-hand', bowlingStyle: 'Right-arm spin', jersey: 4 },
  { name: 'Suresh Babu', team: 't2', battingStyle: 'Right-hand', bowlingStyle: 'None', jersey: 21 },
  { name: 'Deepak Raj', team: 't3', battingStyle: 'Left-hand', bowlingStyle: 'Left-arm fast', jersey: 9 },
  { name: 'Vignesh Kumar', team: 't4', battingStyle: 'Right-hand', bowlingStyle: 'Right-arm fast', jersey: 15 },
];

const FILLER_FIRST_NAMES = [
  'Aditya', 'Bala', 'Chandran', 'Dinesh', 'Elango', 'Farhan', 'Gokul', 'Hari',
  'Ilango', 'Jayaram', 'Kannan', 'Lokesh', 'Madhavan', 'Nithin', 'Osman',
  'Prasanna', 'Ravi', 'Sathish', 'Tarun', 'Uday', 'Venkat', 'Yogesh',
];
const FILLER_LAST_NAMES = [
  'Krishnan', 'Murthy', 'Pillai', 'Raman', 'Shankar', 'Varma', 'Chandra', 'Menon',
];

let fillerCounter = 0;
const nextFillerName = () => {
  const first = FILLER_FIRST_NAMES[fillerCounter % FILLER_FIRST_NAMES.length];
  const last = FILLER_LAST_NAMES[Math.floor(fillerCounter / FILLER_FIRST_NAMES.length) % FILLER_LAST_NAMES.length];
  fillerCounter += 1;
  return `${first} ${last}`;
};

const slugEmail = (name, suffix) =>
  `${name.toLowerCase().replace(/[^a-z]+/g, '.')}${suffix}@cricheroes.local`;

const randomChoice = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Weighted random ball outcome, always producing a schema-valid delivery body. */
const randomBallOutcome = () => {
  const roll = Math.random();
  if (roll < 0.32) return { runs: 0, extraType: 'None' };
  if (roll < 0.56) return { runs: 1, extraType: 'None' };
  if (roll < 0.64) return { runs: 2, extraType: 'None' };
  if (roll < 0.66) return { runs: 3, extraType: 'None' };
  if (roll < 0.78) return { runs: 4, extraType: 'None' };
  if (roll < 0.86) return { runs: 6, extraType: 'None' };
  if (roll < 0.91) return { runs: Math.random() < 0.5 ? 0 : 1, extraType: 'Wide' };
  if (roll < 0.95) return { runs: randomChoice([0, 1, 2, 4]), extraType: 'NoBall' };
  return {
    runs: 0,
    extraType: 'None',
    isWicket: true,
    dismissalType: randomChoice(['Bowled', 'Caught', 'LBW', 'HitWicket']),
  };
};

const playInnings = async ({ match, inningsKey, inningsNumber, battingSquad, bowlingSquad, scorerUserId }) => {
  match[inningsKey].strikerId = battingSquad[0];
  match[inningsKey].nonStrikerId = battingSquad[1];
  match[inningsKey].currentBowlerId = bowlingSquad[0];
  await match.save();

  let nextBatterIdx = 2;
  let bowlerCycle = 1;
  const maxLegalBalls = match.oversPerInnings * 6;
  let safetyCounter = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    safetyCounter += 1;
    if (safetyCounter > maxLegalBalls * 3) break; // safety valve against any simulator edge case

    if (!match[inningsKey].currentBowlerId) {
      let candidate = bowlingSquad[bowlerCycle % bowlingSquad.length];
      if (
        match[inningsKey].previousBowlerId &&
        candidate.toString() === match[inningsKey].previousBowlerId.toString()
      ) {
        bowlerCycle += 1;
        candidate = bowlingSquad[bowlerCycle % bowlingSquad.length];
      }
      match[inningsKey].currentBowlerId = candidate;
      bowlerCycle += 1;
      await match.save();
    }

    const outcome = randomBallOutcome();
    const { match: updatedMatch } = await scoringEngine.recordDelivery(
      match,
      inningsKey,
      inningsNumber,
      outcome,
      scorerUserId
    );
    match = updatedMatch;

    const inn = match[inningsKey];
    if ((!inn.strikerId || !inn.nonStrikerId) && nextBatterIdx < battingSquad.length) {
      const newBatter = battingSquad[nextBatterIdx];
      nextBatterIdx += 1;
      if (!inn.strikerId) inn.strikerId = newBatter;
      else inn.nonStrikerId = newBatter;
      await match.save();
    }

    if (inn.isComplete) break;
  }

  return match;
};

const simulateMatch = async (match, scorerUserId) => {
  match.toss = { winner: match.teamA, decision: 'Bat' };
  match.status = 'Toss';
  await match.save();

  match.innings1.battingTeam = match.teamA;
  match.innings1.bowlingTeam = match.teamB;
  match.currentInnings = 1;
  match.status = 'Live';
  await match.save();

  match = await playInnings({
    match,
    inningsKey: 'innings1',
    inningsNumber: 1,
    battingSquad: match.squads.teamA,
    bowlingSquad: match.squads.teamB,
    scorerUserId,
  });

  match.status = 'InningsBreak';
  match.innings2.battingTeam = match.teamB;
  match.innings2.bowlingTeam = match.teamA;
  match.innings2.target = match.innings1.score + 1;
  match.currentInnings = 2;
  match.status = 'Live';
  await match.save();

  match = await playInnings({
    match,
    inningsKey: 'innings2',
    inningsNumber: 2,
    battingSquad: match.squads.teamB,
    bowlingSquad: match.squads.teamA,
    scorerUserId,
  });

  const autoResult = deriveAutomaticResult(match) || { winner: null, margin: 'No result', isTie: false, isNoResult: true };
  match.result = { ...match.result, ...autoResult };
  match.status = 'Completed';
  await match.save();

  await finalizeMatchStats(match);
  return match;
};

const clearDatabase = async () => {
  await Promise.all([
    User.deleteMany({}),
    Player.deleteMany({}),
    Team.deleteMany({}),
    Tournament.deleteMany({}),
    TournamentTeam.deleteMany({}),
    Match.deleteMany({}),
    Delivery.deleteMany({}),
    PlayerStats.deleteMany({}),
    TeamStats.deleteMany({}),
    PointsTable.deleteMany({}),
    Notification.deleteMany({}),
    Scorecard.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);
  console.log('[seed] Cleared existing collections.');
};

const run = async () => {
  await connectDB();

  const destroyOnly = process.argv.includes('--destroy');
  await clearDatabase();
  if (destroyOnly) {
    console.log('[seed] --destroy flag set: database cleared, skipping re-seed.');
    await mongoose.disconnect();
    process.exit(0);
  }

  // --- Users: admin, organizer, scorer, team managers ---
  const admin = await User.create({
    name: 'Platform Admin',
    email: 'admin@cricheroes.local',
    password: DEFAULT_PASSWORD,
    role: 'admin',
    isVerified: true,
  });

  const organizer = await User.create({
    name: 'Priya Chandrasekaran',
    email: 'organizer@cricheroes.local',
    password: DEFAULT_PASSWORD,
    role: 'organizer',
    isVerified: true,
  });

  const scorer = await User.create({
    name: 'Scorer Desk',
    email: 'scorer@cricheroes.local',
    password: DEFAULT_PASSWORD,
    role: 'scorer',
    isVerified: true,
  });

  const managerUsersByTeamKey = {};
  for (const t of TEAMS_SEED) {
    managerUsersByTeamKey[t.key] = await User.create({
      name: t.manager,
      email: slugEmail(t.manager, '.mgr'),
      password: DEFAULT_PASSWORD,
      role: 'teamManager',
      isVerified: true,
    });
  }

  // --- Teams ---
  const teamsByKey = {};
  for (const t of TEAMS_SEED) {
    teamsByKey[t.key] = await Team.create({
      name: t.name,
      shortCode: t.shortCode,
      homeGround: t.homeGround,
      manager: managerUsersByTeamKey[t.key]._id,
    });
  }

  // --- Players: named ones from the mock UI, then fillers up to 11 per team ---
  const playersByTeamKey = {};
  TEAMS_SEED.forEach((t) => (playersByTeamKey[t.key] = []));

  const createPlayer = async ({ name, teamKey, battingStyle, bowlingStyle, jersey }) => {
    const user = await User.create({
      name,
      email: slugEmail(name, `.${teamKey}.${jersey}`),
      password: DEFAULT_PASSWORD,
      role: 'player',
      isVerified: true,
    });
    const player = await Player.create({
      user: user._id,
      battingStyle,
      bowlingStyle,
      jerseyNumber: jersey,
      teams: [teamsByKey[teamKey]._id],
    });
    playersByTeamKey[teamKey].push(player._id);
    return player;
  };

  for (const p of NAMED_PLAYERS) {
    await createPlayer({ name: p.name, teamKey: p.team, battingStyle: p.battingStyle, bowlingStyle: p.bowlingStyle, jersey: p.jersey });
  }

  const bowlingStyles = ['Right-arm fast', 'Right-arm spin', 'Left-arm fast', 'Left-arm spin', 'None'];
  for (const t of TEAMS_SEED) {
    let jersey = 1;
    while (playersByTeamKey[t.key].length < 11) {
      const name = nextFillerName();
      await createPlayer({
        name,
        teamKey: t.key,
        battingStyle: jersey % 3 === 0 ? 'Left-hand' : 'Right-hand',
        bowlingStyle: randomChoice(bowlingStyles),
        jersey: 30 + jersey,
      });
      jersey += 1;
    }
  }

  for (const t of TEAMS_SEED) {
    const team = teamsByKey[t.key];
    team.players = playersByTeamKey[t.key];
    team.captain = playersByTeamKey[t.key][0];
    team.viceCaptain = playersByTeamKey[t.key][1];
    await team.save();
  }

  console.log(`[seed] Created ${TEAMS_SEED.length} teams with 11 players each.`);

  // --- Tournament + registration + fixtures ---
  const tournament = await Tournament.create({
    name: 'Chennai Turf Premier League — Season 5',
    organizer: organizer._id,
    format: 'League',
    sportVariant: 'Tennis',
    oversPerInnings: 16,
    powerplayOvers: 4,
    venues: ['Marina Turf Arena', 'Chepauk Box Ground', 'Adyar Sports Club'],
    startDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    isPublished: true,
    registrationOpen: false,
    maxSquadSize: 18,
  });

  const teamIds = TEAMS_SEED.map((t) => teamsByKey[t.key]._id);
  for (const teamId of teamIds) {
    await TournamentTeam.create({ tournament: tournament._id, team: teamId, status: 'approved' });
  }

  const { fixtures } = generateFixtures('League', teamIds);
  const venues = tournament.venues;
  const matchDocs = fixtures.map((f, i) => ({
    tournament: tournament._id,
    teamA: f.teamA,
    teamB: f.teamB,
    venue: venues[i % venues.length],
    scheduledAt: new Date(Date.now() + (i - 3) * 2 * 24 * 60 * 60 * 1000),
    oversPerInnings: tournament.oversPerInnings,
    round: f.round,
    status: 'Scheduled',
  }));
  const createdMatches = await Match.insertMany(matchDocs);
  tournament.fixturesGenerated = true;
  await tournament.save();

  console.log(`[seed] Generated ${createdMatches.length} League fixtures.`);

  // --- Simulate the first two fixtures end-to-end through the real scoring engine ---
  const matchesToSimulate = createdMatches.slice(0, 2);
  for (const m of matchesToSimulate) {
    const match = await Match.findById(m._id);
    match.squads.teamA = playersByTeamKey[TEAMS_SEED.find((t) => teamsByKey[t.key]._id.equals(match.teamA)).key];
    match.squads.teamB = playersByTeamKey[TEAMS_SEED.find((t) => teamsByKey[t.key]._id.equals(match.teamB)).key];
    match.scorer = scorer._id;
    await match.save();

    try {
      await simulateMatch(match, scorer._id);
      console.log(`[seed] Simulated match ${match._id} to completion.`);
    } catch (err) {
      console.warn(`[seed] Could not simulate match ${match._id}:`, err.message);
    }
  }

  console.log('\n[seed] Done. Demo login credentials (all use the same password):');
  console.log(`  Password for every seeded account: ${DEFAULT_PASSWORD}`);
  console.log(`  Admin:     ${admin.email}`);
  console.log(`  Organizer: ${organizer.email}`);
  console.log(`  Scorer:    ${scorer.email}`);
  console.log(`  Team manager (example): ${managerUsersByTeamKey.t1.email}`);
  console.log(`  Player (example): ${slugEmail('Arjun Mehta', '.t1.7')}`);

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error('[seed] Failed:', err);
  process.exit(1);
});
