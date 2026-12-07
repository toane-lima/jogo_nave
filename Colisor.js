class Colisor {
  // Colisão retangular (AABB), sem depender de uma biblioteca adicional.
  static verificar(objeto, rival) {
    return objeto.getPosX() < rival.getPosX() + rival.getLargura() &&
      objeto.getPosX() + objeto.getLargura() > rival.getPosX() &&
      objeto.getPosY() < rival.getPosY() + rival.getAltura() &&
      objeto.getPosY() + objeto.getAltura() > rival.getPosY();
  }
}
