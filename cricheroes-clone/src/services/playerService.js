import api from "../lib/api";

export const getPlayer = async (id) => {
  const response = await api.get(`/players/${id}`);
  return response.player;
};

export const getPlayerStats = async (id) => {
  const response = await api.get(`/players/${id}/stats`);
  return response.stats;
};

export const updatePlayerProfile = async (id, payload) => {
  const response = await api.put(`/players/${id}`, payload);
  return response.player;
};
