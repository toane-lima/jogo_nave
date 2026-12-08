class Controles {
  static config = null;
  static #teclasPressionadas = new Set();
  static #eventosRegistrados = false;

  static carregar(dadosJson) {
    this.config = dadosJson;
    this.#teclasPressionadas.clear();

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
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.#teclasPressionadas.clear();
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

    let dx = 0;
    let dy = 0;

    if (this.#pressionada(teclas.esquerda)) dx -= 1;
    if (this.#pressionada(teclas.direita)) dx += 1;
    if (this.#pressionada(teclas.cima)) dy -= 1;
    if (this.#pressionada(teclas.baixo)) dy += 1;

    return { dx, dy, tiro: this.#pressionada(teclas.tiro) };
  }
}
