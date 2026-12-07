class InimigoEspecial extends Inimigo {
  #pontos = 300;

  constructor(x, y) {
    super(x, y, 52, 1.1, 120);
    this.setCooldown(950);
    this.setDanoContato(35);
  }

  show() {
    push();
    if (sprites.especial) {
      image(sprites.especial, this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    } else {
      fill('#fbbf24');
      rect(this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    }
    noStroke();
    fill('#29364d');
    rect(this.getPosX(), this.getPosY() + this.getAltura(), this.getLargura(), 5);
    fill('#fbbf24');
    rect(this.getPosX(), this.getPosY() + this.getAltura(), this.getLargura() * this.getEnergia() / this.getEnergiaMaxima(), 5);
    pop();
  }

  atirar() {
    const bala = super.atirar();
    if (bala) bala.setDano(15);
    return bala;
  }

  getPontos() { return this.#pontos; }
  setPontos(pontos) { this.#pontos = pontos; }
}
