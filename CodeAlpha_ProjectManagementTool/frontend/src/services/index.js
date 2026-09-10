import api from "./api";

// ---------- Auth ----------
export const authApi = {
  register: (payload) => api.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/api/auth/login", payload).then((r) => r.data),
  me: () => api.get("/api/auth/me").then((r) => r.data),
};

// ---------- Users ----------
export const userApi = {
  list: () => api.get("/api/users").then((r) => r.data),
  get: (id) => api.get(`/api/users/${id}`).then((r) => r.data),
  updateMe: (payload) => api.patch("/api/users/me", payload).then((r) => r.data),
  changePassword: (payload) => api.post("/api/users/me/password", payload).then((r) => r.data),
  updateRole: (id, role) => api.patch(`/api/users/${id}/role`, { role }).then((r) => r.data),
  deactivate: (id) => api.patch(`/api/users/${id}/deactivate`).then((r) => r.data),
  activate: (id) => api.patch(`/api/users/${id}/activate`).then((r) => r.data),
};

// ---------- Projects ----------
export const projectApi = {
  list: (params) => api.get("/api/projects", { params }).then((r) => r.data),
  get: (id) => api.get(`/api/projects/${id}`).then((r) => r.data),
  create: (payload) => api.post("/api/projects", payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/api/projects/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/api/projects/${id}`).then((r) => r.data),
  archive: (id) => api.patch(`/api/projects/${id}/archive`).then((r) => r.data),
  members: (id) => api.get(`/api/projects/${id}/members`).then((r) => r.data),
  addMember: (id, payload) => api.post(`/api/projects/${id}/members`, payload).then((r) => r.data),
  removeMember: (id, userId) => api.delete(`/api/projects/${id}/members/${userId}`).then((r) => r.data),
};

// ---------- Tasks ----------
export const taskApi = {
  listByProject: (projectId, params) => api.get(`/api/projects/${projectId}/tasks`, { params }).then((r) => r.data),
  create: (projectId, payload) => api.post(`/api/projects/${projectId}/tasks`, payload).then((r) => r.data),
  get: (taskId) => api.get(`/api/tasks/${taskId}`).then((r) => r.data),
  update: (taskId, payload) => api.patch(`/api/tasks/${taskId}`, payload).then((r) => r.data),
  move: (taskId, payload) => api.patch(`/api/tasks/${taskId}/move`, payload).then((r) => r.data),
  remove: (taskId) => api.delete(`/api/tasks/${taskId}`).then((r) => r.data),
  mine: () => api.get("/api/tasks/mine").then((r) => r.data),
  addSubtask: (taskId, title) => api.post(`/api/tasks/${taskId}/subtasks`, { title }).then((r) => r.data),
  toggleSubtask: (subtaskId) => api.patch(`/api/subtasks/${subtaskId}/toggle`).then((r) => r.data),
  removeSubtask: (subtaskId) => api.delete(`/api/subtasks/${subtaskId}`).then((r) => r.data),
};

// ---------- Comments ----------
export const commentApi = {
  list: (taskId) => api.get(`/api/tasks/${taskId}/comments`).then((r) => r.data),
  create: (taskId, payload) => api.post(`/api/tasks/${taskId}/comments`, payload).then((r) => r.data),
  update: (commentId, content) => api.patch(`/api/comments/${commentId}`, { content }).then((r) => r.data),
  remove: (commentId) => api.delete(`/api/comments/${commentId}`).then((r) => r.data),
};

// ---------- Notifications ----------
export const notificationApi = {
  list: () => api.get("/api/notifications").then((r) => r.data),
  unreadCount: () => api.get("/api/notifications/unread-count").then((r) => r.data),
  markRead: (id) => api.patch(`/api/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch("/api/notifications/read-all").then((r) => r.data),
  remove: (id) => api.delete(`/api/notifications/${id}`).then((r) => r.data),
};

// ---------- Activities ----------
export const activityApi = {
  list: (params) => api.get("/api/activities", { params }).then((r) => r.data),
};

// ---------- Analytics ----------
export const analyticsApi = {
  dashboard: () => api.get("/api/analytics/dashboard").then((r) => r.data),
  global: () => api.get("/api/analytics/global").then((r) => r.data),
  project: (projectId) => api.get(`/api/analytics/project/${projectId}`).then((r) => r.data),
};
