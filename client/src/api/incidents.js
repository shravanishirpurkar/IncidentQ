import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" }
});

export function getErrorMessage(error) {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.request) return "Cannot reach the IncidentIQ API. Check that the server is running.";
  return error.message || "Something went wrong.";
}

export const incidentsApi = {
  list: async (params, signal) =>
    (await api.get("/incidents", { params, signal })).data,
  get: async (id, signal) =>
    (await api.get(`/incidents/${id}`, { signal })).data,
  create: async (payload) =>
    (await api.post("/incidents", payload)).data,
  update: async (id, payload) =>
    (await api.patch(`/incidents/${id}`, payload)).data,
  setStatus: async (id, status) =>
    (await api.patch(`/incidents/${id}/status`, { status })).data,
  addTimelineEntry: async (id, message) =>
    (await api.post(`/incidents/${id}/timeline`, { message })).data,
  remove: async (id) => api.delete(`/incidents/${id}`)
};

export const dashboardApi = {
  get: async (signal) => (await api.get("/dashboard", { signal })).data
};

export const postmortemsApi = {
  get: async (incidentId, signal) =>
    (await api.get(`/incidents/${incidentId}/postmortem`, { signal })).data,
  create: async (incidentId) =>
    (await api.post(`/incidents/${incidentId}/postmortem`)).data,
  update: async (incidentId, sections) =>
    (await api.patch(`/incidents/${incidentId}/postmortem`, sections)).data
};
