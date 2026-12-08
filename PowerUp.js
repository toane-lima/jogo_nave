class PowerUp extends Entidade {
  #tipo;
  #velocidade = 2;
  static VIDA = 'vida';
  static TIRO_RAPIDO = 'tiroRapido';

  constructor(x, y, tipo) {
    super(x, y, 24, 24);
    this.#tipo = tipo;
  }

  mover() { this.setPosY(this.getPosY() + this.#velocidade); }
  getTipoPowerUp() { return this.#tipo; }
  setTipoPowerUp(tipo) { this.#tipo = tipo; }

  aplicar(nave) {
    if (this.#tipo === PowerUp.VIDA) {
      nave.setEnergia(nave.getEnergia() + 30);
    } else if (this.#tipo === PowerUp.TIRO_RAPIDO) {
      nave.setCooldown(100);
    }
  }

  show() {
    const sprite = sprites[this.#tipo === PowerUp.VIDA ? 'peixe' : 'erva'];
    if (sprite) image(sprite, this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    else super.show();
  }
}
