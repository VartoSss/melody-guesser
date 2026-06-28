async function renderSettings(app) {
  const el = document.getElementById('app');
  el.innerHTML = `<div class="page"><div class="spinner"></div></div>`;

  let music, settings, config;
  try {
    [music, settings, config] = await Promise.all([
      API.scanMusic(), API.getSettings(), API.getConfig(),
    ]);
  } catch (e) {
    el.innerHTML = `<div class="page"><div class="error-box">${e.message}</div></div>`;
    return;
  }

  const assignMap = {};
  for (const c of settings.categories) assignMap[c.name] = c.stage;
  const stageCfg = settings.stage_config;
  const playbackMode = config.playback_mode || 'frontend';

  el.innerHTML = `
    <div class="page">
      <div class="page-header">
        <button class="btn btn-ghost btn-sm" id="btn-back">← Назад</button>
        <h1>Настройки</h1>
      </div>

      <div class="settings-section">
        <h2>Режим воспроизведения</h2>
        <div class="mode-options">
          <label class="mode-option ${playbackMode === 'frontend' ? 'selected' : ''}">
            <input type="radio" name="playback_mode" value="frontend"
              ${playbackMode === 'frontend' ? 'checked' : ''} />
            <div class="mode-option-body">
              <span class="mode-title">🎵 Встроенный плеер</span>
              <span class="mode-desc">Мелодии воспроизводятся прямо в браузере. Нужны mp3/wav-файлы в папке /music.</span>
            </div>
          </label>
          <label class="mode-option ${playbackMode === 'manual' ? 'selected' : ''}">
            <input type="radio" name="playback_mode" value="manual"
              ${playbackMode === 'manual' ? 'checked' : ''} />
            <div class="mode-option-body">
              <span class="mode-title">📻 Ручной режим</span>
              <span class="mode-desc">Мелодию воспроизводите сами с любого устройства. Музыкальные файлы не нужны.</span>
            </div>
          </label>
        </div>
      </div>

      <div class="settings-section">
        <h2>Категории</h2>
        ${music.categories.length === 0
          ? `<p class="text-dim">Папок с категориями в /music не найдено.</p>`
          : music.categories.map(c => `
            <div class="cat-row">
              <span class="cat-name">${c.name}</span>
              <span class="text-dim" style="font-size:.8rem">${c.tracks.length} треков</span>
              <select data-cat="${c.name}" class="cat-stage-select">
                <option value="0" ${(assignMap[c.name]||0)==0?'selected':''}>Не назначена</option>
                <option value="1" ${(assignMap[c.name]||0)==1?'selected':''}>Этап 1</option>
                <option value="2" ${(assignMap[c.name]||0)==2?'selected':''}>Этап 2</option>
                <option value="3" ${(assignMap[c.name]||0)==3?'selected':''}>Этап 3</option>
              </select>
            </div>`).join('')
        }
      </div>

      <div class="settings-section">
        <h2>Номиналы по этапам</h2>
        ${[1, 2, 3].map(s => {
          const cfg = stageCfg[String(s)] || {};
          return `
          <div class="stage-cfg-grid">
            <span class="label" style="text-align:left;color:var(--text)">Этап ${s}</span>
            ${[1,2,3,4,5].map(i => `
              <input type="number" min="0" step="100"
                data-stage="${s}" data-col="col${i}"
                value="${cfg[`col${i}`] || ''}"
                placeholder="Кол. ${i}" />`).join('')}
          </div>`;
        }).join('')}
        <div class="stage-cfg-grid" style="color:var(--text-dim);font-size:.8rem">
          <span></span>
          ${[1,2,3,4,5].map(i=>`<div class="label" style="color:var(--text-dim)">Столбец ${i}</div>`).join('')}
        </div>
      </div>

      <div class="page-actions">
        <button class="btn btn-primary" id="btn-save">Сохранить</button>
        <button class="btn btn-ghost" id="btn-back2">Отмена</button>
      </div>
    </div>
  `;

  // Highlight selected mode option on change
  document.querySelectorAll('input[name="playback_mode"]').forEach(radio => {
    radio.onchange = () => {
      document.querySelectorAll('.mode-option').forEach(opt => opt.classList.remove('selected'));
      radio.closest('.mode-option').classList.add('selected');
    };
  });

  const goBack = () => app.navigate('menu');
  document.getElementById('btn-back').onclick = goBack;
  document.getElementById('btn-back2').onclick = goBack;

  document.getElementById('btn-save').onclick = async () => {
    const selectedMode = document.querySelector('input[name="playback_mode"]:checked').value;

    const categories = [...document.querySelectorAll('.cat-stage-select')].map(sel => ({
      name: sel.dataset.cat,
      stage: parseInt(sel.value),
    }));

    const stage_config = {};
    for (const s of [1, 2, 3]) {
      stage_config[String(s)] = {};
      for (let i = 1; i <= 5; i++) {
        const inp = document.querySelector(`input[data-stage="${s}"][data-col="col${i}"]`);
        stage_config[String(s)][`col${i}`] = parseInt(inp.value) || 0;
      }
    }

    try {
      await Promise.all([
        API.saveSettings({ categories, stage_config }),
        API.saveConfig({ playback_mode: selectedMode }),
      ]);
      app.navigate('menu');
    } catch (e) {
      alert('Ошибка сохранения: ' + e.message);
    }
  };
}
