async function renderTeams(app) {
  const el = document.getElementById('app');
  el.innerHTML = `<div class="page"><div class="spinner"></div></div>`;

  let teams;
  try {
    teams = await API.getTeams();
  } catch (e) {
    el.innerHTML = `<div class="page"><div class="error-box">${e.message}</div></div>`;
    return;
  }

  function render() {
    el.innerHTML = `
      <div class="page">
        <div class="page-header">
          <button class="btn btn-ghost btn-sm" id="btn-back">← Назад</button>
          <h1>Команды</h1>
        </div>

        <div class="team-list" id="team-list">
          ${teams.length === 0
            ? `<p class="text-dim">Добавьте хотя бы одну команду.</p>`
            : teams.map(t => `
              <div class="team-item">
                <span class="team-name">${escHtml(t.name)}</span>
                <button class="btn btn-danger btn-sm" data-del="${t.id}">✕</button>
              </div>`).join('')
          }
        </div>

        <div class="team-add-row">
          <input type="text" id="new-team-name" placeholder="Название команды" maxlength="50" />
          <button class="btn btn-secondary" id="btn-add">Добавить</button>
        </div>

        <div class="page-actions">
          <button class="btn btn-primary btn-lg" id="btn-start-game" ${teams.length === 0 ? 'disabled' : ''}>
            Начать игру
          </button>
        </div>
      </div>
    `;

    document.getElementById('btn-back').onclick = () => app.navigate('menu');

    document.querySelectorAll('[data-del]').forEach(btn => {
      btn.onclick = async () => {
        const id = parseInt(btn.dataset.del);
        try {
          await API.deleteTeam(id);
          teams = teams.filter(t => t.id !== id);
          render();
        } catch (e) { alert(e.message); }
      };
    });

    const inp = document.getElementById('new-team-name');

    document.getElementById('btn-add').onclick = async () => {
      const name = inp.value.trim();
      if (!name) return;
      try {
        const t = await API.createTeam(name);
        teams.push(t);
        render();
      } catch (e) { alert(e.message); }
    };

    inp.onkeydown = (e) => { if (e.key === 'Enter') document.getElementById('btn-add').click(); };

    document.getElementById('btn-start-game').onclick = async () => {
      if (teams.length === 0) return;
      try {
        await API.startGame();
        app.navigate('round-intro', { stage: 1 });
      } catch (e) { alert(e.message); }
    };
  }

  render();
}

function escHtml(str) {
  return String(str).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
}
