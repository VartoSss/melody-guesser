const API = {
  async _fetch(method, path, body) {
    const opts = { method, headers: {} };
    if (body !== undefined) {
      opts.body = JSON.stringify(body);
      opts.headers['Content-Type'] = 'application/json';
    }
    const res = await fetch('/api' + path, opts);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(err.detail || 'Ошибка сервера');
    }
    return res.json();
  },

  get: (p) => API._fetch('GET', p),
  post: (p, b) => API._fetch('POST', p, b),
  put: (p, b) => API._fetch('PUT', p, b),
  del: (p) => API._fetch('DELETE', p),

  // Settings
  getSettings: () => API.get('/settings'),
  saveSettings: (data) => API.post('/settings', data),
  scanMusic: () => API.get('/music/scan'),
  getConfig: () => API.get('/config'),
  saveConfig: (data) => API.post('/config', data),

  // Teams
  getTeams: () => API.get('/teams'),
  createTeam: (name) => API.post('/teams', { name }),
  updateTeam: (id, data) => API.put(`/teams/${id}`, data),
  deleteTeam: (id) => API.del(`/teams/${id}`),
  resetScores: () => API.post('/teams/reset-scores'),

  // Game
  getGameState: () => API.get('/game/state'),
  startGame: () => API.post('/game/start'),
  playCard: (category, trackIndex) => API.post('/game/play-card', { category, track_index: trackIndex }),
  answer: (correct, teamId, denomination) => API.post('/game/answer', { correct, team_id: teamId, denomination }),
  nextStage: () => API.post('/game/next-stage'),
  resetGame: () => API.post('/game/reset'),

  mediaAudioUrl: (category, track) => `/api/media/audio/${encodeURIComponent(category)}/${encodeURIComponent(track)}`,
  mediaImageUrl: (category, track) => `/api/media/image/${encodeURIComponent(category)}/${encodeURIComponent(track)}`,
};
