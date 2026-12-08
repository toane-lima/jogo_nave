class Nave extends Entidade {
  #velocidade;
  #personagem = "laranja";
  #mira;
  #energia;
  #energiaMaxima;
  #cooldown = 300;
  #ultimoTiro = -Infinity;

  constructor(x, y, l, a, vel, mira, energia) {
    super(x, y, l, a);
    this.#velocidade = vel;
    this.#mira = mira;
    this.#energiaMaxima = energia;
    this.#energia = energia;
  }

  mover(sentido) {
    this.setPosX(Math.max(0, Math.min(width - this.getLargura(), this.getPosX() + sentido.dx * this.#velocidade)));
    this.setPosY(Math.max(48, Math.min(height - this.getAltura(), this.getPosY() + sentido.dy * this.#velocidade)));
  }

  show() {
    const sprite = sprites["gato-" + this.#personagem];
    if (sprite) {
      image(sprite, this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    } else {
      super.show();
    }
  }

  atirar() {
    const agora = millis();
    if (agora - this.#ultimoTiro < this.#cooldown) return null;
    this.#ultimoTiro = agora;
    const larguraBala = 12, alturaBala = 17;
    const centroX = this.getPosX() + (this.getLargura() - larguraBala) / 2;
    // A direção da mira determina de qual lado a bala sai.
    const y = this.#mira.sentido < 0 ? this.getPosY() - alturaBala : this.getPosY() + this.getAltura();
    return new Bala(centroX, y, larguraBala, alturaBala, 7, 20);
  }

  setPersonagem(id) { this.#personagem = id; }
  getPersonagem() { return this.#personagem; }
  setVelocidade(v) { this.#velocidade = v; }
  getVelocidade() { return this.#velocidade; }
  setMira(m) { this.#mira = m; }
  getMira() { return this.#mira; }
  getEnergia() { return this.#energia; }
  getEnergiaMaxima() { return this.#energiaMaxima; }
  setEnergia(x) { this.#energia = Math.max(0, Math.min(this.#energiaMaxima, x)); }
  setCooldown(ms) { this.#cooldown = ms; }
  getCooldown() { return this.#cooldown; }
  setUltimoTiro(ms) { this.#ultimoTiro = ms; }
  getUltimoTiro() { return this.#ultimoTiro; }
}
