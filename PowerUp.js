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
    push();
    const vida = this.#tipo === PowerUp.VIDA;
    stroke(vida ? '#86efac' : '#fde68a');
    strokeWeight(2);
    fill(vida ? '#166534' : '#92400e');
    rect(this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura(), 6);
    noStroke();
    fill('white');
    textAlign(CENTER, CENTER);
    textSize(19);
    text(vida ? '+' : 'R', this.getPosX() + 12, this.getPosY() + 12);
    pop();
  }
}
