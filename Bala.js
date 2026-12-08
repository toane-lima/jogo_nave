/**
 * Definição de um prjétil para o jogo. Como herda de entidade ela tem os atributos de Entidade
 *
 */
class Bala extends Entidade{

    /**
     * Velocidade da bala
     * @type {number}
     * @private
     */
    #velocidade;
    #dano;
    #visual = "rato";

    /**
     * Cria uma nova instância de Bala.
     *
     * @param {number} x - o x da bala no plano 2D em pixel.
     * @param {number} y - o y da bala no plano 2D em pixel.
     * @param {number} l - a largura da bala no plano 2D em pixel.
     * @param {number} a - a altura da bala no plano 2D em pixel.
     * @param {number} velocidade - a velocidade de deslocamento em pixel da bala.
     * @param {number} dano - energia retirada do alvo.
    */
    constructor(x, y, l, a,velocidade, dano = 20){
        super(x, y, l, a);
        this.#velocidade = velocidade;
        this.#dano = dano;
    }

    /**
     * Faz a bala se mover de forma autonoma em um setindo (somando ou subtarindo no plano 2D)
     * e um eixo (x ou y)
     * @param {number} sentido - o sentido que a bala segue (+1 ou -1)
     * @param {string} eixo - o eixo em que a bala segue (x ou y)
     */
    automover(sentido,eixo){
        if(eixo == "y"){
            this.setPosY(this.getPosY() + sentido*this.#velocidade);
        }
        else{
            this.setPosX(this.getPosX() + sentido*this.#velocidade);
        }
        
    }
    /**
     * Verifica se a bala está fora da tela para ser removida da memória
     * @returns true se a bala estiver fora da tela
     */
    foraDaTela() {
        return this.getPosY() < -this.getAltura() || this.getPosY() > height;
      }

      setVisual(visual) { this.#visual = visual; }
      getVisual() { return this.#visual; }

      setDano(d){
        this.#dano = d;
      }

      getDano(){
        return this.#dano;
      }
}