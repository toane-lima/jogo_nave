class Controles {
  static config = null;
  static #teclasPressionadas = new Set();
  static #eventosRegistrados = false;
  static #toques = new Map();

  static #limparToques() {
    for (const { botao } of this.#toques.values()) botao.classList.remove('pressionado');
    this.#toques.clear();
  }

  static #criarTouch() {
    const app = document.getElementById('app');
    const arena = app?.querySelector('.arena');
    if (!arena || document.getElementById('controlesTouch')) return;
    const touch = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
    if (!touch) return;

    const estilo = document.createElement('style');
    estilo.textContent = `
      #controlesTouch { display:grid; grid-template-columns:1fr; gap:6px; touch-action:none; user-select:none; -webkit-user-select:none; }
      #controlesTouch.duplo { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .touch-grupo { min-width:0; background:#fffaf0; border:1px solid #e7d7c5; border-radius:14px; padding:6px; }
      .touch-grupo strong { display:block; text-align:center; font-size:12px; margin-bottom:4px; }
      .touch-acoes { display:flex; justify-content:space-between; align-items:center; gap:4px; }
      .touch-direcoes { display:grid; grid-template-columns:repeat(3,40px); grid-template-rows:repeat(2,42px); gap:3px; }
      #controlesTouch button { border:1px solid #d8c9b8; border-radius:9px; background:#f4e6cf; color:#403449; font:700 22px system-ui; padding:0; min-height:42px; touch-action:none; -webkit-tap-highlight-color:transparent; }
      #controlesTouch .touch-tiro { background:#367b70; color:white; border:0; flex:1; min-width:44px; min-height:60px; font-size:14px; padding:3px; }
      #controlesTouch .touch-grupo[data-jogador="jogador2"] .touch-tiro { background:#a05e8c; }
      #controlesTouch button.pressionado { filter:brightness(.76); transform:scale(.95); }
      #controlesTouch.duplo .touch-acoes { flex-direction:column; }
      #controlesTouch.duplo .touch-tiro { width:100%; min-height:42px; }
      #app.touch-ativo[data-estado="jogando"] .marca, #app.touch-ativo[data-estado="jogando"] .rodape, #app.touch-ativo[data-estado="jogando"] .credito { display:none; }
      #app.touch-ativo[data-estado="jogando"] { padding:6px; }
      #app.touch-ativo[data-estado="jogando"] .arena { gap:5px; }
      #app.touch-ativo[data-estado="jogando"] .moldura { align-self:center; width:min(100%, 420px, max(165px, calc((100dvh - 150px) * .8))); padding:3px; border-radius:12px; box-shadow:none; }
      #app.touch-ativo[data-estado="jogando"].touch-duplo .moldura { width:min(100%, 420px, max(165px, calc((100dvh - 196px) * .8))); }
      @media(max-width:340px) { #controlesTouch.duplo .touch-direcoes { grid-template-columns:repeat(3,35px); } }
    `;
    document.head.appendChild(estilo);
    app.classList.add('touch-ativo');
    const painel = document.createElement('div');
    painel.id = 'controlesTouch';
    painel.hidden = true;
    painel.setAttribute('aria-label', 'Controles por toque');
    const botoes = [['cima','↑','Mover para cima','2 / 1'], ['esquerda','←','Mover para esquerda','1 / 2'], ['baixo','↓','Mover para baixo','2 / 2'], ['direita','→','Mover para direita','3 / 2']];
    // Cada dedo possui seu próprio pointerId: mover e atirar ao mesmo tempo.
    for (const jogador of ['jogador1', 'jogador2']) {
      const grupo = document.createElement('section');
      grupo.className = 'touch-grupo';
      grupo.dataset.jogador = jogador;
      const titulo = document.createElement('strong');
      titulo.textContent = jogador === 'jogador1' ? 'Jogador 1' : 'Jogador 2';
      const acoes = document.createElement('div');
      acoes.className = 'touch-acoes';
      const direcoes = document.createElement('div');
      direcoes.className = 'touch-direcoes';
      const criarBotao = (acao, texto, rotulo) => {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.textContent = texto;
        botao.setAttribute('aria-label', titulo.textContent + ': ' + rotulo);
        botao.addEventListener('pointerdown', evento => {
          if (painel.hidden || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
          evento.preventDefault();
          this.#toques.set(evento.pointerId, { jogador, acao, botao });
          botao.classList.add('pressionado');
          botao.setPointerCapture(evento.pointerId);
        });
        const soltar = evento => {
          this.#toques.delete(evento.pointerId);
          if (![...this.#toques.values()].some(t => t.botao === botao)) botao.classList.remove('pressionado');
        };
        for (const evento of ['pointerup', 'pointercancel', 'lostpointercapture']) botao.addEventListener(evento, soltar);
        botao.addEventListener('contextmenu', e => e.preventDefault());
        return botao;
      };
      for (const [acao, texto, rotulo, posicao] of botoes) {
        const botao = criarBotao(acao, texto, rotulo);
        botao.style.gridArea = posicao.split(' / ').reverse().join(' / ');
        direcoes.appendChild(botao);
      }
      const tiro = criarBotao('tiro', '🐭 Atirar', 'Atirar');
      tiro.className = 'touch-tiro';
      acoes.append(direcoes, tiro);
      grupo.append(titulo, acoes);
      painel.appendChild(grupo);
    }
    arena.insertBefore(painel, arena.querySelector('.acoes'));
    const sincronizar = () => {
      const jogando = app.dataset.estado === 'jogando';
      const duplo = typeof modoJogo !== 'undefined' && modoJogo === 2;
      painel.hidden = !jogando;
      painel.classList.toggle('duplo', duplo);
      app.classList.toggle('touch-duplo', duplo);
      painel.querySelector('[data-jogador="jogador2"]').hidden = !duplo;
      if (!jogando) this.#limparToques();
    };
    new MutationObserver(sincronizar).observe(app, {attributes:true, attributeFilter:['data-estado']});
    sincronizar();
  }

  static carregar(dadosJson) {
    this.config = dadosJson;
    this.#teclasPressionadas.clear();
    this.#limparToques();
    this.#criarTouch();

    if (this.#eventosRegistrados) return;
    this.#eventosRegistrados = true;

    window.addEventListener('keydown', (evento) => {
      if (!evento.code) return;
      this.#teclasPressionadas.add(evento.code);

      // Evita que Espaço e as setas rolem a página durante a partida.
      if (typeof estado !== 'undefined' && estado === 'jogando' &&
          ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(evento.code)) {
        evento.preventDefault();
      }
    }, true);

    window.addEventListener('keyup', (evento) => {
      this.#teclasPressionadas.delete(evento.code);
    }, true);

    // Evita comandos presos ao trocar de janela ou de aba.
    window.addEventListener('blur', () => {
      this.#teclasPressionadas.clear();
      this.#limparToques();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { this.#teclasPressionadas.clear(); this.#limparToques(); }
    });
  }

  static #codigo(tecla) {
    // Aceita tanto 'w' quanto 'KeyW' no controles.json.
    if (typeof tecla === 'string' && /^[a-z]$/i.test(tecla)) {
      return 'Key' + tecla.toUpperCase();
    }
    return tecla;
  }

  static #pressionada(tecla) {
    return this.#teclasPressionadas.has(this.#codigo(tecla));
  }

  static lerJogador(nomeJogador) {
    const teclas = this.config?.[nomeJogador];
    if (!teclas) return { dx: 0, dy: 0, tiro: false };

    const ativo = acao => this.#pressionada(teclas[acao]) ||
      [...this.#toques.values()].some(t => t.jogador === nomeJogador && t.acao === acao);
    let dx = 0;
    let dy = 0;

    if (ativo('esquerda')) dx -= 1;
    if (ativo('direita')) dx += 1;
    if (ativo('cima')) dy -= 1;
    if (ativo('baixo')) dy += 1;

    return { dx, dy, tiro: ativo('tiro') };
  }
}