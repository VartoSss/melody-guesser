async function renderIntermediateResults(app, { stage, nextStage, teams }) {
  const el = document.getElementById('app');

  if (!teams) {
    try { teams = await API.getTeams(); } catch (e) { teams = []; }
  }

  const sorted = [...teams].sort((a, b) => b.score - a.score);
  let seconds = 15;

  function render() {
    el.innerHTML = `
      <div class="inter-results">
        <h2>Промежуточные результаты</h2>
        <div class="countdown" id="countdown">${seconds}</div>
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
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center">
          <button class="btn btn-primary" id="btn-next">Следующий этап →</button>
          <button class="btn btn-ghost btn-sm" id="btn-exit-inter">✕ В меню</button>
        </div>
      </div>
    `;

    document.getElementById('btn-next').onclick = async () => {
      clearInterval(timer);
      await advanceStage(app, nextStage);
    };

    document.getElementById('btn-exit-inter').onclick = () => {
      clearInterval(timer);
      showExitConfirmModal(app);
    };
  }

  render();

  const timer = setInterval(() => {
    seconds--;
    const el = document.getElementById('countdown');
    if (el) el.textContent = seconds;
    if (seconds <= 0) {
      clearInterval(timer);
      advanceStage(app, nextStage);
    }
  }, 1000);
}

async function advanceStage(app, nextStage) {
  try {
    await API.nextStage();
  } catch (e) { /* ignore */ }
  app.navigate('round-intro', { stage: nextStage });
}
