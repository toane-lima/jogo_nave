# Jogo da Nave — Shoot 'em up (POO)

Continuação do projeto-base do professor: https://github.com/rummeniggedantas/shoot-em-up-poo

Mantém JavaScript, p5.js 2.4.0, as classes originais e os sprites existentes. O modo padrão agora é de um jogador contra inimigos automáticos, em vez de duas naves controladas manualmente.

## Executar

- StackBlitz: importe o repositório do projeto (https://stackblitz.com/github/toane-lima/jogo_nave) depois de enviar os arquivos atualizados.
- Local: execute `npm install` e `npm start` na pasta do projeto; abra a URL que aparecer no terminal.
- A biblioteca p5.js é carregada pelo CDN original, portanto a execução precisa de acesso a ele. Não abra o HTML via `file://` porque as imagens e a configuração de controles são carregadas via HTTP.
- Testes: `npm test` (Node.js 18+). Os testes simulam funções do p5.js e verificam as regras, não a renderização no navegador.

## Como jogar

- Enter ou botão Iniciar: começa a partida.
- Setas: movimentam a nave. Z: dispara.
- Começa com 100 de vida e três inimigos; surgem até seis simultâneos.
- Inimigo normal: 40 de vida, 10 de dano de bala e 20 de contato.
- Inimigo especial: 120 de vida, 15 de dano de bala e 35 de contato; aparece a cada cinco inimigos gerados.
- Bala do jogador: 20 de dano; inimigo normal cai com dois tiros, especial com seis.
- Ao derrotar inimigos, os itens alternam: verde (+) recupera 30 de vida até o máximo de 100; amarelo (R) reduz o intervalo de disparos de 300 para 100 ms durante oito segundos.
- Ao chegar a zero de vida, a partida termina. Enter ou botão Jogar novamente reinicia tudo.

## Requisitos do e-book (na ordem fornecida)

| Nº | Implementação | Arquivos |
|---|---|---|
| 1 | Tela de abertura e início | sketch.js, index.html |
| 2 | Colisão nave/inimigo | Colisor.js, sketch.js |
| 3 | Colisão bala inimiga/jogador | Bala.js, Nave.js, sketch.js |
| 4 | Barra de vida | Hud.js |
| 5 | Dano e atualização da barra | Nave.js, Hud.js, sketch.js |
| 6 | Power Up de vida | PowerUp.js, sketch.js |
| 7 | Inimigos simultâneos | Inimigo.js, sketch.js |
| 8 | Inimigo especial | InimigoEspecial.js |
| 9 | Power Up de tiro rápido | PowerUp.js, sketch.js |
| 10 | Game Over e reinício | sketch.js, index.html |

## Requisitos de POO

- Herança: `Nave`, `Bala`, `Hud` e `PowerUp` herdam de `Entidade`; `Inimigo` herda de `Nave`; `InimigoEspecial` herda de `Inimigo`.
- Cada classe filha possui pelo menos um atributo próprio. Exemplos: `#energia`, `#dano`, `#cor`, `#tipo`, `#direcao`, `#pontos`.
- Métodos estáticos: `Colisor.verificar`, `Controles.carregar`, `Controles.lerJogador`.
- Construtores: as seis classes filhas chamam `super(...)` para inicializar atributos da classe mãe.
- Polimorfismo: `show()` é sobrescrito em várias classes; `mover()` e `atirar()` são sobrescritos nas classes de inimigos quando necessário. `super()` inicializa o construtor pai; não é, isoladamente, polimorfismo.
- Encapsulamento: campos `#` realmente privados; exemplos de pares getters/setters em classes diferentes: `Nave.getEnergia/setEnergia`, `Bala.getDano/setDano` e `Hud.getCor/setCor`.

## Verificação manual no StackBlitz

1. Abra a página e confira título e instruções. Inicie por Enter e pelo botão.
2. Mova a nave com as setas e atire segurando Z.
3. Encoste em um inimigo e deixe um projétil inimigo atingir a nave; veja a barra diminuir.
4. Destrua inimigos, pegue os dois tipos de item e observe a cura e o tiro rápido.
5. Sobreviva até aparecer um inimigo especial e confirme que ele resiste a mais tiros.
6. Deixe a vida chegar a zero e reinicie, conferindo vida, pontuação e itens.

Os valores de dano, vida, tempos e visual foram escolhidos para a implementação; podem ser ajustados sem mudar os requisitos. O texto completo do e-book não foi fornecido, apenas a lista de requisitos.
