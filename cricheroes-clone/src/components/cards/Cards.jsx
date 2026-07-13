import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar';
import Badge from '../common/Badge';

const normalizeTeam = (input) => {
  if (!input) {
    return { name: 'Unknown team', shortCode: 'UNK', color: '#0B1F2A' };
  }

  if (typeof input === 'string') {
    return { name: input, shortCode: input.slice(0, 3).toUpperCase(), color: '#0B1F2A' };
  }

  return {
    ...input,
    name: input.name || 'Unknown team',
    shortCode: input.shortCode || input.name?.slice(0, 3).toUpperCase() || 'UNK',
    color: input.color || '#0B1F2A',
  };
};

const formatDate = (value) => {
  if (!value) return 'TBD';
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
};

export function TeamCard({ team }) {
  const safeTeam = normalizeTeam(team);

  return (
    <Link to={`/teams/${team.id || team._id}`} className="card team-card">
      <div className="team-card-strip" style={{ background: safeTeam.color }} />
      <Avatar name={safeTeam.name} color={safeTeam.color} size={48} />
      <div className="team-card-body">
        <h4>{safeTeam.name}</h4>
        <p>{safeTeam.homeGround || 'Home ground'} </p>
        <div className="team-card-record">
          <span>{safeTeam.played || 0} P</span>
          <span className="dot-sep" />
          <span>{safeTeam.won || 0} W</span>
          <span className="dot-sep" />
          <span>{safeTeam.lost || 0} L</span>
        </div>
      </div>
    </Link>
  );
}

export function PlayerCard({ player }) {
  const team = normalizeTeam(player.team);

  return (
    <Link to={`/players/${player.id || player._id}`} className="card player-card">
      <Avatar name={player.name} color={team?.color} size={48} />
      <div>
        <h4>{player.name}</h4>
        <p>#{player.jersey || '?'} · {player.role || 'Player'} · {team?.shortCode}</p>
      </div>
    </Link>
  );
}

export function TournamentCard({ tournament }) {
  const cardStatus = tournament.status || 'Upcoming';
  const displayTeams = tournament.teamsCount || tournament.maxSquadSize || 0;

  return (
    <Link to={`/tournaments/${tournament.id || tournament._id}`} className="card tournament-card">
      <div className="tournament-card-banner" style={{ background: tournament.bannerColor || '#0B1F2A' }}>
        <span>{tournament.sport || tournament.sportVariant || 'Tennis ball'}</span>
      </div>
      <div className="tournament-card-body">
        <div className="tournament-card-top">
          <Badge status={cardStatus} />
          <span className="tournament-card-format">{tournament.format}</span>
        </div>
        <h4>{tournament.name}</h4>
        <p>{displayTeams} teams · {formatDate(tournament.startDate)} → {formatDate(tournament.endDate)}</p>
      </div>
    </Link>
  );
}

export function FixtureCard({ match }) {
  const a = normalizeTeam(match.teamA);
  const b = normalizeTeam(match.teamB);
  const winner = normalizeTeam(match.result?.winner);

  return (
    <Link to={`/matches/${match.id || match._id}`} className="card fixture-card">
      <div className="fixture-card-teams">
        <div className="fixture-card-team">
          <Avatar name={a.name} color={a.color} size={32} />
          <span>{a.shortCode}</span>
        </div>
        <span className="fixture-card-vs">vs</span>
        <div className="fixture-card-team">
          <Avatar name={b.name} color={b.color} size={32} />
          <span>{b.shortCode}</span>
        </div>
      </div>
      <div className="fixture-card-meta">
        <Badge status={match.status} />
        <span>{match.venue || 'Venue TBD'}</span>
        <span>{formatDate(match.scheduledAt)}</span>
      </div>
      {match.status === 'Completed' && (
        <div className="fixture-card-result">
          {a.shortCode} {match.finalScoreA || ''} · {b.shortCode} {match.finalScoreB || ''}
          {match.result && ` — ${winner.shortCode} won by ${match.result.margin}`}
        </div>
      )}
    </Link>
  );
}
