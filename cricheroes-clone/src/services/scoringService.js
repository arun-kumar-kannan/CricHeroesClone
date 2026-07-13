import api from "../lib/api";

export const setBatsmen = async (matchId, payload) => {
  const response = await api.put(`/matches/${matchId}/batsmen`, payload);
  return response;
};

export const setBowler = async (matchId, payload) => {
  const response = await api.put(`/matches/${matchId}/bowler`, payload);
  return response;
};

export const recordDelivery = async (matchId, payload) => {
  // payload: { runs, extras, isWicket, wicketType, batsmanOut, newBatsmanId, ... }
  const response = await api.post(`/matches/${matchId}/deliveries`, payload);
  return response;
};

export const undoLastDelivery = async (matchId) => {
  const response = await api.delete(`/matches/${matchId}/deliveries/last`);
  return response;
};
