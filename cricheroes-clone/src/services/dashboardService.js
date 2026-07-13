import api from "../lib/api";

// Fetch role-appropriate dashboard data.
// Backend enforces that role in JWT must match the endpoint.
const ROLE_TO_ENDPOINT = {
  player: "/dashboard/player",
  teamManager: "/dashboard/team",
  organizer: "/dashboard/organizer",
  scorer: "/dashboard/scorer",
  umpire: "/dashboard/scorer", // umpires share the scorer layout for now
  admin: "/dashboard/admin",
};

export const getDashboard = async (role) => {
  const endpoint = ROLE_TO_ENDPOINT[role];
  if (!endpoint) return null;
  const response = await api.get(endpoint);
  return response.dashboard;
};
