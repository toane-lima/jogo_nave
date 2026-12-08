# Cat Battle v0.8

Projeto acadêmico de Programação Orientada a Objetos, derivado do jogo de nave do professor. Usa JavaScript, HTML, CSS e p5.js 2.4.0.

## Executar / atualizar

Extraia o ZIP. Copie o conteúdo para a raiz do projeto original, substituindo os arquivos de mesmo nome. Preserve a pasta `.git` original. Copie também a pasta `assets` inteira. O `index.html` deve permanecer na raiz. Os antigos PNGs das naves e `page2.html` não são necessários para o jogo novo.

No StackBlitz use `npm install` e `npm start` se necessário. Para publicar no GitHub Pages, envie os arquivos para a `main` já configurada. Não exige backend. O p5.js é carregado pelo CDN no HTML; os sprites são locais.

## Jogabilidade

- Modo individual contra a máquina, ou dois jogadores locais disputando entre si e contra a máquina.
- Escolha um dos quatro gatos: Milo (laranja), Nina (preto), Luna (branco), Nuvem (cinza). No modo duplo as escolhas devem ser diferentes. Todos têm atributos iguais.
- J1: setas e Espaço. J2: WASD e Shift esquerdo (ou F, opção do menu).
- Ratinho: projétil do jogador. Aspiradores disparam poeira; cachorros especiais disparam ossos.
- Peixe: +30 de vida, limitada a 100. Erva de gato: tiro rápido por 8 segundos.
- Bônus gerados pelo J1 descem; os do J2 sobem, em linha reta. Qualquer jogador pode coletar um bônus ao tocá-lo.
- Fases a cada 15 segundos; limite simultâneo sobe de 8 a 22, com aumento de velocidade e frequência de disparos; inicia com 4 inimigos. A dificuldade chega ao teto na fase 8.
- No modo duplo vence o último sobrevivente; mortes simultâneas resultam em empate.

## POO

As classes originais continuam com seus nomes técnicos para facilitar a comparação com o material do professor: `Entidade`, `Nave`, `Bala`, `Hud`, `Colisor`, `Controles`, `Globais`, `Inimigo`, `InimigoEspecial` e `PowerUp`. Os métodos `show()` e `atirar()` são sobrescritos pelas subclasses. Os campos privados e getters/setters continuam presentes. Métodos estáticos: `Colisor.verificar()`, `Controles.carregar()`, `Controles.lerJogador()`. Os sprites têm versões PNG usadas pelo jogo e SVG editáveis na pasta `assets`.

## Validação

Verificação de sintaxe de todos os JavaScript e teste de lógica/interface em Chromium com adaptador local de teste para as funções utilizadas de p5.js, pois não foi possível acessar o CDN neste ambiente. Testes de seleção, carregamento dos 11 sprites, controles, disparos, bônus, fases, vencedor, reinício e volta ao modo individual aprovados nesse ambiente. A execução com o p5.js real no StackBlitz ou no GitHub Pages precisa de validação do usuário. Não há pasta de testes obrigatória no projeto entregue.
