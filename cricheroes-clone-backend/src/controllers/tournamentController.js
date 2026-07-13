const Tournament = require('../models/Tournament');
const { MIN_TEAMS_BY_FORMAT } = require('../models/Tournament');
const TournamentTeam = require('../models/TournamentTeam');
const TournamentBracket = require('../models/TournamentBracket');
const Team = require('../models/Team');
const Match = require('../models/Match');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok, created } = require('../utils/apiResponse');
const { generateFixtures } = require('../services/fixtureGenerator');
const { notifyUsers } = require('../services/notificationService');

const isOwnerOrAdmin = (tournament, user) =>
  user.role === 'admin' || tournament.organizer.toString() === user._id.toString();

// POST /api/tournaments
const createTournament = catchAsync(async (req, res, next) => {
  const {
    name,
    format,
    sportVariant,
    oversPerInnings,
    powerplayOvers,
    pointsSystem,
    maxSquadSize,
    minSquadSize,
    venues,
    startDate,
    endDate,
  } = req.body;

  if (new Date(startDate) >= new Date(endDate)) {
    return next(new AppError('startDate must be strictly before endDate.', 400));
  }

  const tournament = await Tournament.create({
    name,
    organizer: req.user._id,
    format,
    sportVariant,
    oversPerInnings,
    powerplayOvers,
    pointsSystem,
    maxSquadSize,
    minSquadSize,
    venues,
    startDate,
    endDate,
  });

  return created(res, { tournament });
});

// GET /api/tournaments
const listTournaments = catchAsync(async (req, res) => {
  const { status, format, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (format) filter.format = format;
  if (status === 'published') filter.isPublished = true;
  if (status === 'draft') filter.isPublished = false;
  if (status === 'upcoming') filter.startDate = { $gt: new Date() };
  if (status === 'live') {
    filter.startDate = { $lte: new Date() };
    filter.endDate = { $gte: new Date() };
  }
  if (status === 'completed') filter.endDate = { $lt: new Date() };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, parseInt(limit, 10) || 20);

  const [tournaments, total] = await Promise.all([
    Tournament.find(filter)
      .sort({ startDate: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('organizer', 'name'),
    Tournament.countDocuments(filter),
  ]);

  return ok(res, { tournaments, total, page: pageNum, limit: limitNum });
});

// GET /api/tournaments/:id
const getTournament = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id).populate('organizer', 'name email');
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  return ok(res, { tournament });
});

// PUT /api/tournaments/:id
const updateTournament = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can update this tournament.', 403));
  }

  if (
    req.body.registrationOpen === true &&
    tournament.fixturesGenerated &&
    !tournament.registrationOpen
  ) {
    return next(new AppError('Registration cannot be reopened after fixtures are generated.', 400));
  }

  const editable = [
    'name',
    'oversPerInnings',
    'powerplayOvers',
    'pointsSystem',
    'maxSquadSize',
    'minSquadSize',
    'venues',
    'startDate',
    'endDate',
    'registrationOpen',
    'sportVariant',
  ];
  editable.forEach((field) => {
    if (req.body[field] !== undefined) tournament[field] = req.body[field];
  });

  if (tournament.startDate >= tournament.endDate) {
    return next(new AppError('startDate must be strictly before endDate.', 400));
  }

  await tournament.save();
  return ok(res, { tournament });
});

// DELETE /api/tournaments/:id
const deleteTournament = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can delete this tournament.', 403));
  }
  await tournament.deleteOne();
  return ok(res, { message: 'Tournament deleted.' });
});

// POST /api/tournaments/:id/banner
const uploadBanner = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can update the banner.', 403));
  }
  if (!req.file) return next(new AppError('No banner file was uploaded.', 400));

  tournament.bannerUrl = req.file.path || req.file.secure_url;
  await tournament.save();
  return ok(res, { bannerUrl: tournament.bannerUrl });
});

// PUT /api/tournaments/:id/publish
const publishTournament = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can publish this tournament.', 403));
  }

  tournament.isPublished = req.body.isPublished;
  await tournament.save();

  if (tournament.isPublished) {
    const approvedTeams = await TournamentTeam.find({ tournament: tournament._id, status: 'approved' }).populate(
      'team',
      'manager'
    );
    const managerIds = approvedTeams.map((tt) => tt.team.manager);
    if (managerIds.length) {
      await notifyUsers(managerIds, {
        type: 'TournamentPublished',
        message: `${tournament.name} is now live.`,
        entityType: 'Tournament',
        entityId: tournament._id,
      });
    }
  }

  return ok(res, { tournament });
});

// POST /api/tournaments/:id/teams  (apply)
const applyTeam = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!tournament.registrationOpen) {
    return next(new AppError('Registration is closed for this tournament.', 400));
  }

  const { teamId } = req.body;
  const team = await Team.findById(teamId);
  if (!team) return next(new AppError('Team not found.', 404));
  if (team.manager.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return next(new AppError('Only the team manager can apply to a tournament.', 403));
  }

  const existing = await TournamentTeam.findOne({ tournament: tournament._id, team: team._id });
  if (existing) {
    return next(new AppError('This team has already applied to this tournament.', 409));
  }

  // Team name must be unique within this tournament's scope (SRS 6.4 / 15).
  const sameNameApplied = await TournamentTeam.find({ tournament: tournament._id }).populate({
    path: 'team',
    select: 'name',
  });
  if (sameNameApplied.some((tt) => tt.team.name.toLowerCase() === team.name.toLowerCase())) {
    return next(new AppError('A team with this name has already applied to this tournament.', 409));
  }

  const application = await TournamentTeam.create({ tournament: tournament._id, team: team._id });

  await notifyUsers([tournament.organizer], {
    type: 'JoinRequest',
    message: `${team.name} applied to join ${tournament.name}.`,
    entityType: 'TournamentTeam',
    entityId: application._id,
  });

  return created(res, { application });
});

// PUT /api/tournaments/:id/teams/:teamId  (approve/reject)
const respondApplication = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can approve team applications.', 403));
  }

  const application = await TournamentTeam.findOne({
    tournament: tournament._id,
    team: req.params.teamId,
  }).populate('team', 'name manager');
  if (!application) return next(new AppError('Application not found.', 404));

  application.status = req.body.status;
  await application.save();

  await notifyUsers([application.team.manager], {
    type: application.status === 'approved' ? 'TeamApplicationApproved' : 'TeamApplicationRejected',
    message: `${application.team.name}'s application to ${tournament.name} was ${application.status}.`,
    entityType: 'TournamentTeam',
    entityId: application._id,
  });

  return ok(res, { application });
});

// POST /api/tournaments/:id/fixtures/generate
const generateTournamentFixtures = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can generate fixtures.', 403));
  }
  if (tournament.fixturesGenerated) {
    return next(new AppError('Fixtures have already been generated for this tournament.', 409));
  }
  if (tournament.registrationOpen) {
    return next(new AppError('Close registration before generating fixtures.', 400));
  }

  const approvedTeams = await TournamentTeam.find({
    tournament: tournament._id,
    status: 'approved',
  });
  const teamIds = approvedTeams.map((tt) => tt.team);

  const minRequired = MIN_TEAMS_BY_FORMAT[tournament.format];
  if (teamIds.length < minRequired) {
    return next(
      new AppError(
        `${tournament.format} requires at least ${minRequired} approved teams (currently ${teamIds.length}).`,
        400
      )
    );
  }

  const { fixtures, bracket } = generateFixtures(tournament.format, teamIds);

  const matchDocs = fixtures.map((f) => ({
    tournament: tournament._id,
    teamA: f.teamA,
    teamB: f.teamB,
    venue: tournament.venues?.[0] || 'TBD',
    scheduledAt: tournament.startDate,
    oversPerInnings: tournament.oversPerInnings,
    round: f.round,
    status: 'Scheduled',
  }));

  const createdMatches = await Match.insertMany(matchDocs);

  if (bracket) {
    await TournamentBracket.create({
      tournament: tournament._id,
      totalRounds: bracket.totalRounds || 1,
      nodes: [], // Populated progressively as knockout rounds complete; round-1 pairings already exist as Match documents above.
    });
  }

  tournament.fixturesGenerated = true;
  await tournament.save();

  return created(res, { matches: createdMatches });
});

// GET /api/tournaments/:id/fixtures
const getTournamentFixtures = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));

  const matches = await Match.find({ tournament: tournament._id })
    .sort({ scheduledAt: 1 })
    .populate('teamA teamB', 'name shortCode logoUrl')
    .populate('scorer', 'name')
    .populate('umpires', 'name');

  return ok(res, { matches });
});

// PUT /api/tournaments/:id/fixtures/:matchId  (reschedule)
const rescheduleFixture = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));
  if (!isOwnerOrAdmin(tournament, req.user)) {
    return next(new AppError('Only the organizer or an admin can reschedule fixtures.', 403));
  }

  const match = await Match.findOne({ _id: req.params.matchId, tournament: tournament._id });
  if (!match) return next(new AppError('Fixture not found in this tournament.', 404));

  const { date, venue } = req.body;
  if (date) match.scheduledAt = date;
  if (venue) match.venue = venue;
  await match.save();

  await notifyUsers([tournament.organizer], {
    type: 'FixtureUpdated',
    message: `Fixture rescheduled: ${match.venue} at ${new Date(match.scheduledAt).toLocaleString()}.`,
    entityType: 'Match',
    entityId: match._id,
  });

  return ok(res, { match });
});

// GET /api/tournaments/:id/applications — team applications list for organizer dashboards
const listApplications = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));

  const applications = await TournamentTeam.find({ tournament: tournament._id }).populate(
    'team',
    'name shortCode logoUrl manager'
  );
  return ok(res, { applications });
});

module.exports = {
  createTournament,
  listTournaments,
  getTournament,
  updateTournament,
  deleteTournament,
  uploadBanner,
  publishTournament,
  applyTeam,
  respondApplication,
  generateTournamentFixtures,
  getTournamentFixtures,
  rescheduleFixture,
  listApplications,
};
