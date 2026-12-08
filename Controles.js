class Controles {
  static config = null;
  static #teclasPressionadas = new Set();
  static #eventosRegistrados = false;
  static #toques = new Map();

  static #limparToques() {
    for (const toque of this.#toques.values()) {
      toque.botao.classList.remove('pressionado');
      if (toque.manopla) toque.manopla.style.transform = 'translate(-50%, -50%)';
    }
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
      #controlesTouch[hidden], #controlesTouch [hidden] { display:none!important; }
      .touch-joystick { position:relative; flex:0 0 auto; width:108px; height:108px; border-radius:50%; border:2px solid #d8c9b8; background:radial-gradient(circle,#f9f0e2 0 35%,#ebdbc2 36% 100%); box-shadow:inset 0 2px 8px #795f4325; touch-action:none; -webkit-tap-highlight-color:transparent; }
      .touch-joystick::before { content:''; position:absolute; inset:12px; border:1px dashed #ad9783; border-radius:50%; pointer-events:none; }
      .touch-manopla { position:absolute; left:50%; top:50%; width:46px; height:46px; border-radius:50%; transform:translate(-50%,-50%); background:#367b70; border:2px solid #28594e; box-shadow:0 3px 5px #40344935; pointer-events:none; }
      .touch-grupo[data-jogador="jogador2"] .touch-manopla { background:#a05e8c; border-color:#764469; }
      .touch-joystick.pressionado .touch-manopla { filter:brightness(.92); }
      #controlesTouch button { border:1px solid #d8c9b8; border-radius:9px; background:#f4e6cf; color:#403449; font:700 22px system-ui; padding:0; min-height:42px; touch-action:none; -webkit-tap-highlight-color:transparent; }
      #controlesTouch .touch-tiro { background:#367b70; color:white; border:0; flex:1; min-width:44px; min-height:60px; font-size:14px; padding:3px; }
      #controlesTouch .touch-grupo[data-jogador="jogador2"] .touch-tiro { background:#a05e8c; }
      #controlesTouch button.pressionado { filter:brightness(.76); transform:scale(.95); }
      #controlesTouch.duplo .touch-acoes { flex-direction:column; }
      #controlesTouch.duplo .touch-tiro { width:100%; min-height:42px; }
      #app.touch-ativo[data-estado="jogando"] .marca, #app.touch-ativo[data-estado="jogando"] .rodape, #app.touch-ativo[data-estado="jogando"] .credito { display:none; }
      #app.touch-ativo[data-estado="jogando"] { padding:6px; }
      #app.touch-ativo[data-estado="jogando"] .arena { gap:5px; }
      #app.touch-ativo[data-estado="jogando"] .moldura { align-self:center; width:min(100%, 420px, max(165px, calc((100dvh - 180px) * .8))); padding:3px; border-radius:12px; box-shadow:none; }
      #app.touch-ativo[data-estado="jogando"].touch-duplo .moldura { width:min(100%, 420px, max(165px, calc((100dvh - 225px) * .8))); }
      @media(max-width:340px) { #controlesTouch.duplo .touch-joystick { width:94px; height:94px; } }
    `;
    document.head.appendChild(estilo);
    app.classList.add('touch-ativo');
    const painel = document.createElement('div');
    painel.id = 'controlesTouch';
    painel.hidden = true;
    painel.setAttribute('aria-label', 'Controles por toque');
    // Cada dedo possui seu próprio pointerId: mover e atirar ao mesmo tempo.
    for (const jogador of ['jogador1', 'jogador2']) {
      const grupo = document.createElement('section');
      grupo.className = 'touch-grupo';
      grupo.dataset.jogador = jogador;
      const titulo = document.createElement('strong');
      titulo.textContent = jogador === 'jogador1' ? 'Jogador 1' : 'Jogador 2';
      const acoes = document.createElement('div');
      acoes.className = 'touch-acoes';
      // O joystick registra um dedo independente do dedo do disparo.
      const joystick = document.createElement('div');
      joystick.className = 'touch-joystick';
      joystick.setAttribute('aria-label', titulo.textContent + ': joystick de movimentação');
      const manopla = document.createElement('div');
      manopla.className = 'touch-manopla';
      joystick.appendChild(manopla);

      const moverJoystick = evento => {
        const toque = this.#toques.get(evento.pointerId);
        if (!toque || toque.botao !== joystick) return;
        evento.preventDefault();
        const rect = joystick.getBoundingClientRect();
        const x = evento.clientX - rect.left - rect.width / 2;
        const y = evento.clientY - rect.top - rect.height / 2;
        const distancia = Math.hypot(x, y);
        const raio = Math.max(1, (rect.width - manopla.offsetWidth) / 2 - 3);
        const escala = distancia > raio ? raio / distancia : 1;
        manopla.style.transform = `translate(calc(-50% + ${x * escala}px), calc(-50% + ${y * escala}px))`;
        // Zona neutra evita pequenos movimentos acidentais. Oito direções.
        toque.dx = 0;
        toque.dy = 0;
        if (distancia > 8) {
          const setor = Math.round(Math.atan2(y, x) / (Math.PI / 4));
          toque.dx = Math.round(Math.cos(setor * Math.PI / 4));
          toque.dy = Math.round(Math.sin(setor * Math.PI / 4));
        }
      };
      joystick.addEventListener('pointerdown', evento => {
        if (painel.hidden || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
        if ([...this.#toques.values()].some(t => t.botao === joystick)) return;
        evento.preventDefault();
        this.#toques.set(evento.pointerId, { jogador, acao: 'joystick', botao: joystick, manopla, dx: 0, dy: 0 });
        joystick.classList.add('pressionado');
        joystick.setPointerCapture(evento.pointerId);
        moverJoystick(evento);
      });
      joystick.addEventListener('pointermove', moverJoystick);
      const soltarJoystick = evento => {
        if (this.#toques.get(evento.pointerId)?.botao !== joystick) return;
        this.#toques.delete(evento.pointerId);
        joystick.classList.remove('pressionado');
        manopla.style.transform = 'translate(-50%, -50%)';
      };
      for (const evento of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        joystick.addEventListener(evento, soltarJoystick);
      }
      joystick.addEventListener('contextmenu', e => e.preventDefault());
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
      const tiro = criarBotao('tiro', '🐭 Atirar', 'Atirar');
      tiro.className = 'touch-tiro';
      acoes.append(joystick, tiro);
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

    const joystick = [...this.#toques.values()].find(t => t.jogador === nomeJogador && t.acao === 'joystick');
    if (joystick) {
      dx = Math.max(-1, Math.min(1, dx + joystick.dx));
      dy = Math.max(-1, Math.min(1, dy + joystick.dy));
    }
    return { dx, dy, tiro: ativo('tiro') };
  }
}