// Uma nave com movimento automático e disparos para baixo.
class Inimigo extends Nave {
  #direcao = 1;
  #danoContato = 20;

  constructor(x, y, tamanho = 38, velocidade = 1.5, energia = 40) {
    super(x, y, tamanho, tamanho, velocidade, Globais.SUL, energia);
    this.setCooldown(1500);
    this.setUltimoTiro(millis() - random(0, 900));
  }

  mover() {
    let x = this.getPosX() + this.#direcao * this.getVelocidade();
    if (x <= 0 || x >= width - this.getLargura()) {
      this.#direcao *= -1;
      x = Math.max(0, Math.min(width - this.getLargura(), x));
    }
    this.setPosX(x);
    this.setPosY(this.getPosY() + this.getVelocidade() * 0.45);
  }

  show() {
    push();
    if (sprites.inimigo) image(sprites.inimigo, this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    else {
      fill('#f87171');
      rect(this.getPosX(), this.getPosY(), this.getLargura(), this.getAltura());
    }
    pop();
  }

  atirar() {
    const bala = super.atirar();
    if (bala) { bala.setDano(10); bala.setVisual("poeira"); }
    return bala;
  }

  getDanoContato() { return this.#danoContato; }
  setDanoContato(dano) { this.#danoContato = dano; }
  getPontos() { return 100; }
}
