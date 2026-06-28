const App = {
  _view: null,
  _params: {},

  navigate(view, params = {}) {
    this._view = view;
    this._params = params;
    this._render();
  },

  _render() {
    const v = this._view;
    const p = this._params;
    switch (v) {
      case 'menu':               renderMenu(this); break;
      case 'settings':           renderSettings(this); break;
      case 'teams':              renderTeams(this); break;
      case 'round-intro':        renderRoundIntro(this, p); break;
      case 'game-table':         renderGameTable(this, p); break;
      case 'melody':             renderMelody(this, p); break;
      case 'intermediate-results': renderIntermediateResults(this, p); break;
      case 'final-results':      renderFinalResults(this); break;
      default:                   renderMenu(this);
    }
  },

  async init() {
    let state;
    try {
      state = await API.getGameState();
    } catch (e) {
      this.navigate('menu');
      return;
    }

    if (state.game_active) {
      this.navigate('game-table', { stage: state.current_stage });
    } else {
      this.navigate('menu');
    }
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
