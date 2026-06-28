function renderMenu(app) {
  const el = document.getElementById('app');
  el.innerHTML = `
    <div class="page menu-page">
      <h1>🎵 Угадай мелодию</h1>
      <p class="subtitle">Музыкальная викторина</p>
      <button class="btn btn-primary btn-lg" id="btn-start">Начать игру</button>
      <button class="btn btn-secondary" id="btn-settings">Настройки</button>
    </div>
  `;

  document.getElementById('btn-start').onclick = () => app.navigate('teams');
  document.getElementById('btn-settings').onclick = () => app.navigate('settings');
}
