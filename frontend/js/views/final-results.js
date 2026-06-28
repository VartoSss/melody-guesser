async function renderFinalResults(app) {
  const el = document.getElementById('app');
  let teams = [];

  try {
    teams = await API.getTeams();
  } catch (e) { /* show empty */ }

  const sorted = [...teams].sort((a, b) => b.score - a.score);
  let leaderboardVisible = false;

  function render() {
    el.innerHTML = `
      <div class="final-page">
        <h1>Результаты</h1>

        ${leaderboardVisible ? `
          <table class="results-table" style="max-width:600px;width:100%">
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
        ` : `
          <button class="btn btn-primary btn-lg" id="btn-show-lb">Показать лидерборд</button>
        `}

        <button class="btn btn-secondary" id="btn-menu">В меню</button>
      </div>
    `;

    if (!leaderboardVisible) {
      document.getElementById('btn-show-lb').onclick = () => {
        leaderboardVisible = true;
        render();
      };
    }

    document.getElementById('btn-menu').onclick = async () => {
      try { await API.resetGame(); } catch (e) { /* ignore */ }
      app.navigate('menu');
    };
  }

  render();
}
