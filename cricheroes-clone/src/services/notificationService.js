import api from "../lib/api";

export const getNotifications = async () => {
  const response = await api.get("/notifications");
  return response.notifications || [];
};

export const markRead = async (id) => {
  return api.patch(`/notifications/${id}/read`);
};

export const markAllRead = async () => {
  return api.patch("/notifications/read-all");
};
