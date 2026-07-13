import api from "../lib/api";

// ── Public reads ─────────────────────────────────────────────────
export const getMatch = async (id) => {
  const response = await api.get(`/matches/${id}`);
  return response.match;
};

export const listMatches = async (params = {}) => {
  const response = await api.get("/matches", { params });
  return response.matches || [];
};

export const getLiveState = async (id) => {
  const response = await api.get(`/matches/${id}/live`);
  return response;
};

// ── Scorecard ────────────────────────────────────────────────────
export const getFullScorecard = async (id) => {
  const response = await api.get(`/matches/${id}/scorecard`);
  return response;
};

export const getBattingCard = async (id) => {
  const response = await api.get(`/matches/${id}/scorecard/batting`);
  return response;
};

export const getBowlingCard = async (id) => {
  const response = await api.get(`/matches/${id}/scorecard/bowling`);
  return response;
};

export const getGraphData = async (id) => {
  const response = await api.get(`/matches/${id}/scorecard/graph`);
  return response;
};
