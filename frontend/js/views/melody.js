async function renderMelody(app, { stage, category, trackName, trackIndex, denomination, playbackMode }) {
  const el = document.getElementById('app');
  const isManual = playbackMode === 'manual';

  let teams;
  try {
    teams = await API.getTeams();
  } catch (e) {
    el.innerHTML = `<div class="page"><div class="error-box">${e.message}</div></div>`;
    return;
  }

  let phase = 'playing';  // 'playing' | 'answered'
  let audio = null;
  let audioPlaying = false;

  function buildAudio() {
    if (audio) { audio.pause(); audio.src = ''; }
    audio = new Audio(API.mediaAudioUrl(category, trackName));
    audio.onended = () => { audioPlaying = false; updatePlayBtn(); };
  }

  function updatePlayBtn() {
    const btn = document.getElementById('play-btn');
    if (btn) btn.textContent = audioPlaying ? '⏸' : '▶';
  }

  function render() {
    el.innerHTML = `
      <div class="melody-page" id="melody-page">
        ${phase === 'answered'
          ? `<img class="melody-image" src="${API.mediaImageUrl(category, trackName)}"
               alt="Мелодия" onerror="this.style.display='none'" />`
          : ''
        }

        ${phase === 'playing'
          ? isManual
            ? `<div class="manual-play-hint">
                 <div class="manual-play-icon">📻</div>
                 <p>Воспроизведите мелодию<br>с вашего устройства</p>
               </div>`
            : `<button class="play-btn" id="play-btn">▶</button>`
          : ''
        }

        <div class="melody-bottom-btns">
          ${phase === 'playing'
            ? `<button class="btn btn-primary" id="btn-answer">Засчитать ответ</button>
               <button class="btn btn-ghost" id="btn-back-table">← К таблице</button>`
            : `<button class="btn btn-success btn-lg" id="btn-back-game">Назад к игре</button>`
          }
        </div>
      </div>
    `;

    if (phase === 'playing') {
      if (!isManual) {
        if (!audio) buildAudio();
        document.getElementById('play-btn').onclick = () => {
          if (audioPlaying) {
            audio.pause();
            audioPlaying = false;
          } else {
            audio.play().catch(() => {});
            audioPlaying = true;
          }
          updatePlayBtn();
        };
      }

      document.getElementById('btn-answer').onclick = () => showAnswerModal();

      document.getElementById('btn-back-table').onclick = () => {
        if (audio) { audio.pause(); audio.src = ''; }
        app.navigate('game-table', { stage });
      };
    }

    if (phase === 'answered') {
      document.getElementById('btn-back-game').onclick = () => {
        app.navigate('game-table', { stage });
      };
    }
  }

  function showAnswerModal() {
    if (audio) audio.pause();
    audioPlaying = false;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    let selectedTeamId = null;

    function renderModal() {
      overlay.innerHTML = `
        <div class="modal">
          <h2>Засчитать ответ</h2>
          <p class="text-dim" style="font-size:.9rem">Номинал: <strong style="color:var(--accent)">${denomination}</strong></p>
          <div>
            <p style="margin-bottom:10px;font-weight:600">Выберите команду:</p>
            ${teams.map(t => `
              <button class="team-btn ${selectedTeamId === t.id ? 'selected' : ''}"
                data-id="${t.id}">${escHtml(t.name)}</button>`).join('')}
          </div>
          ${selectedTeamId !== null ? `
            <div>
              <p style="margin-bottom:12px;font-weight:600">Ответ команды:</p>
              <div style="display:flex;gap:12px;flex-wrap:wrap">
                <button class="btn btn-success" id="btn-correct">✓ Верно (+${denomination})</button>
                <button class="btn btn-danger" id="btn-wrong">✗ Неверно (−${denomination})</button>
              </div>
            </div>` : ''}
          <div class="modal-actions">
            <button class="btn btn-ghost" id="btn-cancel-answer">Отмена</button>
          </div>
        </div>
      `;

      overlay.querySelectorAll('.team-btn').forEach(btn => {
        btn.onclick = () => { selectedTeamId = parseInt(btn.dataset.id); renderModal(); };
      });

      overlay.querySelector('#btn-cancel-answer').onclick = () => {
        overlay.remove();
        if (!isManual && audio) {
          audio.play().catch(() => {});
          audioPlaying = true;
          updatePlayBtn();
        }
      };

      if (selectedTeamId !== null) {
        overlay.querySelector('#btn-correct').onclick = async () => {
          try {
            await API.answer(true, selectedTeamId, denomination);
            overlay.remove();
            phase = 'answered';
            if (audio) { audio.pause(); audio.src = ''; audio = null; }
            teams = await API.getTeams();
            render();
          } catch (e) { alert(e.message); }
        };

        overlay.querySelector('#btn-wrong').onclick = async () => {
          try {
            await API.answer(false, selectedTeamId, denomination);
            overlay.remove();
            if (!isManual && audio) {
              audio.play().catch(() => {});
              audioPlaying = true;
              updatePlayBtn();
            }
            teams = await API.getTeams();
          } catch (e) { alert(e.message); }
        };
      }
    }

    renderModal();
    document.body.appendChild(overlay);
  }

  render();
}
