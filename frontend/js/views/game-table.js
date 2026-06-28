async function renderGameTable(app, { stage }) {
  const el = document.getElementById('app');
  el.innerHTML = `<div class="game-page"><div class="spinner"></div></div>`;

  let settings, gameState, teams, config;
  try {
    [settings, gameState, teams, config] = await Promise.all([
      API.getSettings(), API.getGameState(), API.getTeams(), API.getConfig(),
    ]);
  } catch (e) {
    el.innerHTML = `<div class="game-page"><div class="error-box">${e.message}</div></div>`;
    return;
  }

  const categories = settings.categories.filter(c => c.stage === stage);
  const stageCfg = settings.stage_config[String(stage)] || {};
  const denominations = [stageCfg.col1, stageCfg.col2, stageCfg.col3, stageCfg.col4, stageCfg.col5];

  if (categories.length === 0) {
    el.innerHTML = `
      <div class="game-page">
        <div class="error-box">Для этапа ${stage} нет категорий. Настройте игру в разделе «Настройки».</div>
        <div class="page-actions"><button class="btn btn-secondary" id="btn-menu">В меню</button></div>
      </div>`;
    document.getElementById('btn-menu').onclick = () => app.navigate('menu');
    return;
  }

  const playedSet = new Set(
    gameState.played_cards.map(p => `${p.category}|${p.track_index}`)
  );

  function isPlayed(catName, trackIdx) {
    return playedSet.has(`${catName}|${trackIdx}`);
  }

  function allPlayed() {
    for (const cat of categories) {
      for (let i = 0; i < 5; i++) {
        if (!isPlayed(cat.name, i)) return false;
      }
    }
    return true;
  }

  function renderPage() {
    const scoreHtml = teams.map(t =>
      `<div class="score-chip">${escHtml(t.name)}: <span>${t.score}</span></div>`
    ).join('');

    el.innerHTML = `
      <div class="game-page">
        <div class="game-header">
          <h2>Этап ${stage}</h2>
          <div class="game-header-btns">
            <button class="btn btn-secondary btn-sm" id="btn-results">📊 Результаты</button>
            <button class="btn btn-secondary btn-sm" id="btn-edit-scores">✏️ Баллы</button>
            <button class="btn btn-ghost btn-sm" id="btn-teams">👥 Команды</button>
            <button class="btn btn-danger btn-sm" id="btn-exit-game">✕ В меню</button>
          </div>
        </div>

        <div class="game-table-wrap">
          <table class="game-table">
            <thead>
              <tr>
                <th class="col-label">Категория</th>
                ${denominations.map(d => `<th>${d || '—'}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${categories.map(cat => `
                <tr>
                  <td class="cat-cell">${escHtml(cat.name)}</td>
                  ${Array.from({length: 5}, (_, i) => {
                    const track = cat.tracks[i];
                    if (!track) return `<td></td>`;
                    const played = isPlayed(cat.name, i);
                    return `<td>
                      <button class="melody-btn"
                        data-cat="${escAttr(cat.name)}"
                        data-track="${escAttr(track)}"
                        data-idx="${i}"
                        data-denom="${denominations[i] || 0}"
                        ${played ? 'disabled' : ''}>
                        ${played ? '✓' : (denominations[i] || '—')}
                      </button>
                    </td>`;
                  }).join('')}
                </tr>`).join('')}
            </tbody>
          </table>
        </div>

        <div class="score-bar">${scoreHtml}</div>
      </div>
    `;

    // Card click
    document.querySelectorAll('.melody-btn:not(:disabled)').forEach(btn => {
      btn.onclick = async () => {
        const cat = btn.dataset.cat;
        const track = btn.dataset.track;
        const idx = parseInt(btn.dataset.idx);
        const denom = parseInt(btn.dataset.denom);
        try {
          await API.playCard(cat, idx);
          app.navigate('melody', {
            stage, category: cat, trackName: track,
            trackIndex: idx, denomination: denom,
            playbackMode: config.playback_mode || 'frontend',
          });
        } catch (e) { alert(e.message); }
      };
    });

    document.getElementById('btn-results').onclick = () => showResultsModal(teams, () => renderPage());
    document.getElementById('btn-edit-scores').onclick = () => showEditScoresModal(teams, async (updatedTeams) => {
      teams = updatedTeams;
      renderPage();
    });
    document.getElementById('btn-teams').onclick = () => showTeamsModal(teams, async (updatedTeams) => {
      teams = updatedTeams;
      renderPage();
    });
    document.getElementById('btn-exit-game').onclick = () => showExitConfirmModal(app);
  }

  renderPage();

  if (allPlayed()) {
    // Brief pause so user sees the completed table before transitioning
    setTimeout(() => handleRoundComplete(app, stage, teams), 1200);
  }
}

async function handleRoundComplete(app, stage, teams) {
  if (stage >= 3) {
    app.navigate('final-results');
  } else {
    app.navigate('intermediate-results', { stage, nextStage: stage + 1, teams });
  }
}

// ── Results modal ───────────────────────────────────────────

function showResultsModal(teams, onClose) {
  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h2>Текущие результаты</h2>
      <table class="results-table">
        <thead><tr><th>#</th><th>Команда</th><th>Баллы</th></tr></thead>
        <tbody>
          ${sorted.map((t, i) => `
            <tr class="${i < 3 ? `rank-${i+1}` : ''}">
              <td>${i + 1}</td>
              <td>${escHtml(t.name)}</td>
              <td>${t.score}</td>
            </tr>`).join('')}
        </tbody>
      </table>
      <div class="modal-actions">
        <button class="btn btn-primary" id="close-results">Закрыть</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#close-results').onclick = () => {
    overlay.remove();
    onClose();
  };
}

// ── Edit scores modal ────────────────────────────────────────

function showEditScoresModal(teams, onSave) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  let selected = null;

  function render() {
    overlay.innerHTML = `
      <div class="modal">
        <h2>Редактировать баллы</h2>
        <div>
          ${teams.map(t => `
            <button class="team-btn ${selected && selected.id === t.id ? 'selected' : ''}"
              data-team-id="${t.id}" data-team-score="${t.score}">
              ${escHtml(t.name)} — <span style="color:var(--accent)">${t.score} баллов</span>
            </button>`).join('')}
        </div>
        ${selected ? `
          <div>
            <label style="color:var(--text-dim);font-size:.9rem;margin-bottom:6px;display:block">
              Баллы для «${escHtml(selected.name)}»
            </label>
            <input type="number" id="score-input" value="${selected.score}" style="max-width:200px" />
          </div>
          <div class="modal-actions">
            <button class="btn btn-ghost" id="btn-cancel-sel">Отмена</button>
            <button class="btn btn-primary" id="btn-save-score">Сохранить</button>
          </div>
        ` : `
          <div class="modal-actions">
            <button class="btn btn-ghost" id="btn-close">Закрыть</button>
          </div>
        `}
      </div>
    `;

    overlay.querySelectorAll('.team-btn').forEach(btn => {
      btn.onclick = () => {
        const id = parseInt(btn.dataset.teamId);
        selected = teams.find(t => t.id === id);
        render();
      };
    });

    if (selected) {
      overlay.querySelector('#btn-cancel-sel').onclick = () => { selected = null; render(); };
      overlay.querySelector('#btn-save-score').onclick = async () => {
        const newScore = parseInt(overlay.querySelector('#score-input').value) || 0;
        try {
          const updated = await API.updateTeam(selected.id, { score: newScore });
          const idx = teams.findIndex(t => t.id === selected.id);
          teams[idx] = updated;
          selected = null;
          overlay.remove();
          onSave(teams);
        } catch (e) { alert(e.message); }
      };
    } else {
      overlay.querySelector('#btn-close').onclick = () => { overlay.remove(); onSave(teams); };
    }
  }

  render();
  document.body.appendChild(overlay);
}

// ── Teams management modal (add/delete during game) ──────────

function showTeamsModal(teams, onSave) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';

  function render() {
    overlay.innerHTML = `
      <div class="modal">
        <h2>Команды</h2>
        <div style="max-height:300px;overflow-y:auto">
          ${teams.map(t => `
            <div class="team-item" style="margin-bottom:8px">
              <span class="team-name">${escHtml(t.name)}</span>
              <button class="btn btn-danger btn-sm" data-del="${t.id}">✕</button>
            </div>`).join('')}
        </div>
        <div class="team-add-row" style="margin-top:12px">
          <input type="text" id="new-tm-name" placeholder="Название команды" maxlength="50" />
          <button class="btn btn-secondary" id="btn-add-tm">Добавить</button>
        </div>
        <div class="modal-actions" style="margin-top:16px">
          <button class="btn btn-primary" id="btn-close-teams">Готово</button>
        </div>
      </div>
    `;

    overlay.querySelectorAll('[data-del]').forEach(btn => {
      btn.onclick = async () => {
        try {
          await API.deleteTeam(parseInt(btn.dataset.del));
          teams = teams.filter(t => t.id !== parseInt(btn.dataset.del));
          render();
        } catch (e) { alert(e.message); }
      };
    });

    overlay.querySelector('#btn-add-tm').onclick = async () => {
      const name = overlay.querySelector('#new-tm-name').value.trim();
      if (!name) return;
      try {
        const t = await API.createTeam(name);
        teams.push(t);
        render();
      } catch (e) { alert(e.message); }
    };

    overlay.querySelector('#btn-close-teams').onclick = () => { overlay.remove(); onSave(teams); };
  }

  render();
  document.body.appendChild(overlay);
}

function escAttr(str) {
  return String(str).replace(/"/g, '&quot;');
}

// ── Exit to menu confirmation (shared with intermediate-results) ──

function showExitConfirmModal(app) {
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <h2>Выйти в меню?</h2>
      <p class="text-dim">Весь текущий прогресс игры будет сброшен: баллы, сыгранные карточки и состав команд.</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" id="btn-cancel-exit">Отмена</button>
        <button class="btn btn-danger" id="btn-confirm-exit">Выйти в меню</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  overlay.querySelector('#btn-cancel-exit').onclick = () => overlay.remove();
  overlay.querySelector('#btn-confirm-exit').onclick = async () => {
    try { await API.resetGame(); } catch (_) {}
    overlay.remove();
    app.navigate('menu');
  };
}
