const User = require('../models/User');
const Tournament = require('../models/Tournament');
const Match = require('../models/Match');
const Team = require('../models/Team');
const Report = require('../models/Report');
const AuditLog = require('../models/AuditLog');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { ok } = require('../utils/apiResponse');
const { toCsv } = require('../utils/csvBuilder');

const logAudit = (actor, action, targetType, targetId, metadata = {}) =>
  AuditLog.create({ actor, action, targetType, targetId, metadata });

// GET /api/admin/users
const listUsers = catchAsync(async (req, res) => {
  const { role, status, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (search) filter.$text = { $search: search };

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  return ok(res, { users: users.map((u) => u.toSafeJSON()), total, page: pageNum, limit: limitNum });
});

// PUT /api/admin/users/:id/status
const updateUserStatus = catchAsync(async (req, res, next) => {
  const { status } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));

  user.status = status;
  if (status !== 'suspended') {
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
  }
  await user.save({ validateBeforeSave: false });

  await logAudit(req.user._id, 'USER_STATUS_CHANGED', 'User', user._id, { newStatus: status });

  return ok(res, { user: user.toSafeJSON() });
});

// PUT /api/admin/users/:id/role
const updateUserRole = catchAsync(async (req, res, next) => {
  const { role } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) return next(new AppError('User not found.', 404));

  const previousRole = user.role;
  user.role = role;
  await user.save({ validateBeforeSave: false });

  await logAudit(req.user._id, 'USER_ROLE_CHANGED', 'User', user._id, { previousRole, newRole: role });

  return ok(res, { user: user.toSafeJSON() });
});

// GET /api/admin/tournaments
const listAllTournaments = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);

  const [tournaments, total] = await Promise.all([
    Tournament.find()
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('organizer', 'name email'),
    Tournament.countDocuments(),
  ]);

  return ok(res, { tournaments, total, page: pageNum, limit: limitNum });
});

// DELETE /api/admin/tournaments/:id
const forceDeleteTournament = catchAsync(async (req, res, next) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return next(new AppError('Tournament not found.', 404));

  await tournament.deleteOne();
  await logAudit(req.user._id, 'TOURNAMENT_FORCE_DELETED', 'Tournament', req.params.id, {
    name: tournament.name,
  });

  return ok(res, { message: 'Tournament deleted.' });
});

// GET /api/admin/reports
const listReports = catchAsync(async (req, res) => {
  const { status = 'open', page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, parseInt(limit, 10) || 20);

  const filter = status === 'all' ? {} : { status };
  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .populate('reportedBy', 'name email'),
    Report.countDocuments(filter),
  ]);

  return ok(res, { reports, total, page: pageNum, limit: limitNum });
});

// PUT /api/admin/reports/:id/resolve
const resolveReport = catchAsync(async (req, res, next) => {
  const { action, note } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) return next(new AppError('Report not found.', 404));

  report.status = 'resolved';
  report.resolution = { action, note, resolvedBy: req.user._id, resolvedAt: new Date() };
  await report.save();

  await logAudit(req.user._id, 'REPORT_RESOLVED', 'Report', report._id, { action, note });

  return ok(res, { report });
});

// GET /api/admin/analytics/overview
const getAnalyticsOverview = catchAsync(async (req, res) => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalUsers, activeTournaments, matchesToday, matchesThisWeek, totalTeams] = await Promise.all([
    User.countDocuments(),
    Tournament.countDocuments({ isPublished: true, registrationOpen: true }),
    Match.countDocuments({ scheduledAt: { $gte: startOfToday } }),
    Match.countDocuments({ scheduledAt: { $gte: startOfWeek } }),
    Team.countDocuments(),
  ]);

  return ok(res, {
    kpis: { totalUsers, activeTournaments, matchesToday, matchesThisWeek, totalTeams },
  });
});

// GET /api/admin/analytics/tournaments
const getTournamentAnalytics = catchAsync(async (req, res) => {
  const trends = await Tournament.aggregate([
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        tournamentsCreated: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  return ok(res, { data: trends });
});

// GET /api/admin/analytics/export?type=csv
const exportAnalytics = catchAsync(async (req, res, next) => {
  const { type = 'csv' } = req.query;
  if (type !== 'csv') {
    return next(new AppError('Only type=csv is currently supported.', 400));
  }

  const tournaments = await Tournament.find().populate('organizer', 'name email').lean();
  const rows = tournaments.map((t) => ({
    name: t.name,
    format: t.format,
    organizer: t.organizer?.name || '',
    startDate: t.startDate?.toISOString().slice(0, 10),
    endDate: t.endDate?.toISOString().slice(0, 10),
    isPublished: t.isPublished,
    fixturesGenerated: t.fixturesGenerated,
  }));

  const csv = toCsv(rows, [
    { key: 'name', label: 'Tournament Name' },
    { key: 'format', label: 'Format' },
    { key: 'organizer', label: 'Organizer' },
    { key: 'startDate', label: 'Start Date' },
    { key: 'endDate', label: 'End Date' },
    { key: 'isPublished', label: 'Published' },
    { key: 'fixturesGenerated', label: 'Fixtures Generated' },
  ]);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="tournaments-report.csv"');
  return res.status(200).send(csv);
});

module.exports = {
  listUsers,
  updateUserStatus,
  updateUserRole,
  listAllTournaments,
  forceDeleteTournament,
  listReports,
  resolveReport,
  getAnalyticsOverview,
  getTournamentAnalytics,
  exportAnalytics,
};
