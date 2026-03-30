import axios from 'axios'

const api = axios.create({ baseURL: '/api', timeout: 30000 })

api.interceptors.response.use(
  r => r.data?.data ?? r.data,
  e => Promise.reject(e?.response?.data?.message ?? e.message ?? 'Request failed')
)

/* ── Agents ─────────────────────────────────────── */
export const agentApi = {
  list:   ()       => api.get('/agents'),
  get:    id       => api.get(`/agents/${id}`),
  create: data     => api.post('/agents', data),
  update: (id, d)  => api.put(`/agents/${id}`, d),
  delete: id       => api.delete(`/agents/${id}`),
  infer:  (id, input) => api.post(`/agents/${id}/infer`, { input }),
}

/* ── Tasks ──────────────────────────────────────── */
export const taskApi = {
  list:     (params) => api.get('/tasks', { params }),
  get:      id       => api.get(`/tasks/${id}`),
  create:   data     => api.post('/tasks', data),
  delete:   id       => api.delete(`/tasks/${id}`),
  generate: data     => api.post('/tasks/generate', data),
}

/* ── Evaluation ─────────────────────────────────── */
export const evalApi = {
  evaluate:    data             => api.post('/evaluate', data),
  batch:       (agentId, ids)   => api.post('/evaluate/batch', { agentId, taskIds: ids }),
  byAgent:     id               => api.get(`/evaluate/agent/${id}`),
  getSession:  id               => api.get(`/evaluate/${id}`),
}

/* ── Learning ───────────────────────────────────── */
export const learnApi = {
  rag:          (agentId, input) => api.post(`/learn/rag/${agentId}`, { input }),
  optimize:     agentId          => api.post(`/learn/optimize/${agentId}`),
  getPrompt:    agentId          => api.get(`/learn/prompt/${agentId}`),
  weakness:     agentId          => api.get(`/learn/weakness/${agentId}`),
  buildDataset: agentId          => api.post(`/learn/build-dataset/${agentId}`),
  export:       agentId          => api.post(`/learn/export/${agentId}`),
  exportOpenAI: agentId          => api.post(`/learn/export-openai/${agentId}`),
  dataset:      agentId          => api.get(`/learn/dataset/${agentId}`),
}

/* ── Fine-tuning ────────────────────────────────── */
export const ftApi = {
  trigger:    data     => api.post('/fine-tuning/trigger', data),
  all:        ()       => api.get('/fine-tuning'),
  byAgent:    id       => api.get(`/fine-tuning/agent/${id}`),
  getJob:     id       => api.get(`/fine-tuning/${id}`),
}

/* ── Dashboard ──────────────────────────────────── */
export const dashApi = {
  overview:      ()  => api.get('/dashboard/overview'),
  leaderboard:   ()  => api.get('/dashboard/leaderboard'),
  learningCurve: id  => api.get(`/dashboard/learning-curve/${id}`),
  agentStats:    id  => api.get(`/dashboard/agent/${id}/stats`),
}
