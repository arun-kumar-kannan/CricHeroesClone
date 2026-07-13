import api, { setAccessToken, clearAccessToken } from "../lib/api";

export const loginUser = async (payload) => {
  const response = await api.post("/auth/login", payload);
  const { accessToken, user } = response;
  setAccessToken(accessToken);
  return { accessToken, user };
};

export const registerUser = async (payload) => {
  const response = await api.post("/auth/register", payload);
  return response;
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.user;
};

export const logoutUser = async () => {
  try {
    await api.post("/auth/logout");
  } finally {
    clearAccessToken();
  }
};
