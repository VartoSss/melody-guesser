async function renderRoundIntro(app, { stage }) {
  const el = document.getElementById('app');
  el.innerHTML = `<div class="page"><div class="spinner"></div></div>`;

  let settings;
  try {
    settings = await API.getSettings();
  } catch (e) {
    el.innerHTML = `<div class="page"><div class="error-box">${e.message}</div></div>`;
    return;
  }

  const categories = settings.categories.filter(c => c.stage === stage);

  if (categories.length === 0) {
    el.innerHTML = `
      <div class="page">
        <div class="error-box">Для этапа ${stage} нет настроенных категорий.<br>
        Настройте категории в разделе «Настройки».</div>
        <div class="page-actions"><button class="btn btn-secondary" id="btn-menu">В меню</button></div>
      </div>`;
    document.getElementById('btn-menu').onclick = () => app.navigate('menu');
    return;
  }

  el.innerHTML = `
    <div class="round-intro" id="intro-screen">
      <div class="round-label">Этап ${stage}</div>
      <div class="cat-name-display" id="cat-display"></div>
      <div class="cat-counter" id="cat-counter"></div>
    </div>
  `;

  const display = document.getElementById('cat-display');
  const counter = document.getElementById('cat-counter');

  async function showCategory(i) {
    if (i >= categories.length) {
      app.navigate('game-table', { stage });
      return;
    }
    display.classList.remove('visible');
    counter.textContent = `${i + 1} / ${categories.length}`;

    await sleep(200);
    display.textContent = categories[i].name;
    display.classList.add('visible');
    await sleep(3000);
    showCategory(i + 1);
  }

  showCategory(0);
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}
