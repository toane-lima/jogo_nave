class Hud extends Entidade {
  #cor;
  #borda;
  #valor = 100;
  #maximo = 100;

  constructor(x, y, l, a, cor, borda) {
    super(x, y, l, a);
    this.#cor = cor;
    this.#borda = borda;
  }

  atualizar(valor, maximo) {
    this.#maximo = Math.max(1, maximo);
    this.#valor = Math.max(0, Math.min(this.#maximo, valor));
  }

  show() {
    const x = this.getPosX(), y = this.getPosY();
    const l = this.getLargura(), a = this.getAltura();
    push();
    stroke(this.#borda);
    fill('#e7d8c7');
    rect(x, y, l, a, 4);
    noStroke();
    const proporcao = this.#valor / this.#maximo;
    fill(proporcao <= 0.30 ? '#c95b65' : this.#cor);
    if (this.#valor > 0) rect(x, y, l * proporcao, a, 4);
    fill(proporcao > 0.45 ? '#ffffff' : '#403449');
    textSize(11);
    textAlign(CENTER, CENTER);
    text(`${this.#valor}/${this.#maximo}`, x + l / 2, y + a / 2);
    pop();
  }

  getCor() { return this.#cor; }
  setCor(c) { this.#cor = c; }
}