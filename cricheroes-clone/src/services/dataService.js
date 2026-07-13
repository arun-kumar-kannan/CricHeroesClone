import api from "../lib/api";

export const fetchPublicTournaments = async (params = {}) => {
  const response = await api.get("/tournaments", { params });
  return response.tournaments || [];
};

export const fetchPublicMatches = async (params = {}) => {
  const response = await api.get("/matches", { params });
  return response.matches || [];
};

export const fetchSearchResults = async (query) => {
  const response = await api.get("/search", {
    params: { query },
  });
  return response.results || {};
};

export const fetchTournaments = async () =>
  fetchPublicTournaments({ status: "published" });

export const fetchMatches = async () =>
  fetchPublicMatches({ limit: 20, sort: "status" });

// Tournament detail helpers
export const fetchTournamentById = async (id) => {
  const response = await api.get(`/tournaments/${id}`);
  return response.tournament;
};

export const fetchTournamentFixtures = async (id) => {
  const response = await api.get(`/tournaments/${id}/fixtures`);
  return response.matches || [];
};

export const fetchTournamentApplications = async (id) => {
  const response = await api.get(`/tournaments/${id}/applications`);
  return response.applications || [];
};

export const createTournament = async (payload) => {
  const response = await api.post("/tournaments", payload);
  return response.tournament;
};

export const updateTournament = async (id, payload) => {
  const response = await api.put(`/tournaments/${id}`, payload);
  return response.tournament;
};

export const publishTournament = async (id, isPublished) => {
  const response = await api.put(`/tournaments/${id}/publish`, { isPublished });
  return response.tournament;
};

export const applyTeamToTournament = async (tournamentId, teamId) => {
  const response = await api.post(`/tournaments/${tournamentId}/teams`, { teamId });
  return response.application;
};

export const respondToApplication = async (tournamentId, teamId, status) => {
  const response = await api.put(`/tournaments/${tournamentId}/teams/${teamId}`, { status });
  return response.application;
};
