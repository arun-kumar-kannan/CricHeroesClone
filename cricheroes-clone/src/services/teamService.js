import api from "../lib/api";

// ── Public reads ────────────────────────────────────────────────
export const getTeam = async (id) => {
  const response = await api.get(`/teams/${id}`);
  return response.team;
};

export const getTeamFixtures = async (id) => {
  const response = await api.get(`/teams/${id}/fixtures`);
  return response.fixtures || [];
};

export const getTeamStats = async (id) => {
  const response = await api.get(`/teams/${id}/stats`);
  return response.stats;
};

// ── Mutations (manager / admin only) ────────────────────────────
export const createTeam = async (payload) => {
  const response = await api.post("/teams", payload);
  return response.team;
};

export const updateTeam = async (id, payload) => {
  const response = await api.put(`/teams/${id}`, payload);
  return response.team;
};

export const deleteTeam = async (id) => {
  return api.delete(`/teams/${id}`);
};

// ── Squad management ─────────────────────────────────────────────
export const addPlayer = async (teamId, playerId) => {
  const response = await api.post(`/teams/${teamId}/players`, { playerId });
  return response.team;
};

export const removePlayer = async (teamId, playerId) => {
  const response = await api.delete(`/teams/${teamId}/players/${playerId}`);
  return response.team;
};

export const setCaptain = async (teamId, { captainId, viceCaptainId }) => {
  const response = await api.put(`/teams/${teamId}/captain`, { captainId, viceCaptainId });
  return response.team;
};

// ── Join requests ─────────────────────────────────────────────────
export const createJoinRequest = async (teamId, playerId) => {
  const response = await api.post(`/teams/${teamId}/join-requests`, { playerId });
  return response.request;
};

export const respondJoinRequest = async (teamId, reqId, status) => {
  const response = await api.put(`/teams/${teamId}/join-requests/${reqId}`, { status });
  return response.request;
};
