// Estados: abertura -> jogando -> gameOver -> nova partida.
let estado = 'abertura';
let pronto = false;
let modoJogo = 1;
let n1, n2, h1;
let inimigos = [],
    municao1 = [],
    municao2 = [],
    municaoJogador2 = [],
    powerUps = [];
let sprites = {}, estrelas = [];
let pontos = 0, abatidos = 0, totalInimigos = 0;
let proximoInimigo = 0, fimTiroRapido = 0;

async function setup() {
  const canvas = createCanvas(400, 500);
  canvas.parent('jogo');
  frameRate(60);
  const dadosControles = await loadJSON('controles.json');
  Controles.carregar(dadosControles);
  // As imagens já estavam no projeto do professor.
  const arquivos = { jogador: 'airplane_02_64x64_000.png', inimigo: 'enemy03_48x48.png', especial: 'airplane_04_64x64_000.png' };
  await Promise.all(Object.entries(arquivos).map(async ([nome, arquivo]) => {
    try { sprites[nome] = await loadImage(arquivo); }
    catch (erro) { console.warn('Imagem indisponível:', arquivo); }
  }));
  estrelas = Array.from({ length: 65 }, () => ({ x: random(width), y: random(height), r: random(1, 3) }));
  pronto = true;
  atualizarBotao();
}

function iniciarJogo() {
  if (!pronto || estado === 'jogando') return;
  if (estado === 'abertura') {
    modoJogo = Number(document.getElementById('modoJogo').value);
  }
  console.log('Quantidade de jogadores:', modoJogo);
  n1 = new Nave(width / 2 - 22, height - 65, 44, 44, 3.5, Globais.NORTE, 100);
  if (modoJogo === 2) {
    n2 = new Nave(
      width / 2 - 22,
      55,
      44,
      44,
      3.5,
      Globais.SUL,
      100
    );
  } else {
    n2 = null;
  }
  h1 = new Hud(16, 24, 146, 15, '#22c55e', '#64748b');
  inimigos = [];
  municao1 = [];
  municao2 = [];
  municaoJogador2 = [];
  powerUps = [];
  pontos = 0; abatidos = 0; totalInimigos = 0; fimTiroRapido = 0;
  criarInimigo(35, 68); criarInimigo(178, 105); criarInimigo(320, 65);
  proximoInimigo = millis() + 2200;
  estado = 'jogando';
  atualizarBotao();
}

function criarInimigo(x = random(0, width - 52), y = 50) {
  totalInimigos++;
  // A cada cinco inimigos gerados, um é especial.
  const inimigo = totalInimigos % 5 === 0 ? new InimigoEspecial(x, y) : new Inimigo(x, y);
  inimigos.push(inimigo);
  return inimigo;
}

function draw() {
  desenharFundo();
  if (!pronto) return;
  if (estado === 'abertura') { telaAbertura(); return; }
  if (estado === 'gameOver') { telaGameOver(); return; }

  atualizarJogo();
  if (estado === 'gameOver') { telaGameOver(); return; }
  n1.show();
  if (modoJogo === 2 && n2) {
    push();
    tint(255, 150, 150);
    n2.show();
    pop();
  }
  inimigos.forEach(i => i.show());
  municao1.forEach(b => desenharBala(b, '#67e8f9'));
  municao2.forEach(b => desenharBala(b, '#fb7185'));
  municaoJogador2.forEach(b => desenharBala(b, '#fbbf24'));
  powerUps.forEach(p => p.show());
  desenharHud();
}

function atualizarJogo() {
  const agora = millis();
  if (fimTiroRapido && agora >= fimTiroRapido) {
    n1.setCooldown(300); fimTiroRapido = 0;
  }
  const cmd = Controles.lerJogador('jogador1');
  n1.mover(cmd);
  if (modoJogo === 2 && n2) {
    const cmd2 = Controles.lerJogador('jogador2');
    n2.mover(cmd2);
  
    if (cmd2.tiro) {
      const bala = n2.atirar();
  
      if (bala) {
        municaoJogador2.push(bala);
      }
    }
  }
  if (cmd.tiro) {
    const bala = n1.atirar();
    if (bala) municao1.push(bala);
  }
  if (agora >= proximoInimigo && inimigos.length < 6) {
    criarInimigo(); proximoInimigo = agora + 2200;
  }
  for (let i = inimigos.length - 1; i >= 0; i--) {
    const inimigo = inimigos[i];
    inimigo.mover();
    if (inimigo.getPosY() > height) { inimigos.splice(i, 1); continue; }
    const bala = inimigo.atirar();
    if (bala) municao2.push(bala);
  }
  removerMunicao();
  for (let i = powerUps.length - 1; i >= 0; i--) {
    powerUps[i].mover();
    if (powerUps[i].getPosY() > height) powerUps.splice(i, 1);
  }
  executaColisao();
}

function removerMunicao() {
  for (const [municao, sentido] of [
    [municao1, -1],
    [municao2, 1],
    [municaoJogador2, 1]
  ]) {
    for (let i = municao.length - 1; i >= 0; i--) {
      municao[i].automover(sentido, 'y');

      if (municao[i].foraDaTela()) {
        municao.splice(i, 1);
      }
    }
  }
}

function colisaoBalasComInimigos(municao) {
  for (let b = municao.length - 1; b >= 0; b--) {
    for (let i = inimigos.length - 1; i >= 0; i--) {

      if (!Colisor.verificar(municao[b], inimigos[i])) {
        continue;
      }

      const alvo = inimigos[i];

      alvo.setEnergia(
        alvo.getEnergia() - municao[b].getDano()
      );

      municao.splice(b, 1);

      if (alvo.getEnergia() === 0) {
        pontos += alvo.getPontos();
        abatidos++;

        const tipo = abatidos % 2
          ? PowerUp.VIDA
          : PowerUp.TIRO_RAPIDO;

        powerUps.push(
          new PowerUp(
            alvo.getPosX() + (alvo.getLargura() - 24) / 2,
            alvo.getPosY(),
            tipo
          )
        );

        inimigos.splice(i, 1);
      }

      break;
    }
  }
}

function executaColisao() {
  // Colisão dos disparos do jogador 1.
  colisaoBalasComInimigos(municao1);

  // Colisão dos disparos do jogador 2.
  if (modoJogo === 2 && n2) {
    colisaoBalasComInimigos(municaoJogador2);
  }
  // Colisão da nave inimiga com o jogador.
  for (let i = inimigos.length - 1; i >= 0; i--) {
    if (Colisor.verificar(inimigos[i], n1)) {
      n1.setEnergia(n1.getEnergia() - inimigos[i].getDanoContato());
      inimigos.splice(i, 1);
    }
  }
  // Colisão de projéteis inimigos com o jogador.
  for (let i = municao2.length - 1; i >= 0; i--) {
    if (Colisor.verificar(municao2[i], n1)) {
      n1.setEnergia(n1.getEnergia() - municao2[i].getDano());
      municao2.splice(i, 1);
    }
  }
  if (n1.getEnergia() <= 0) {
    estado = 'gameOver'; atualizarBotao(); return;
  }
  // Coleta de power-ups apenas se o jogador ainda estiver vivo.
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];
    if (Colisor.verificar(p, n1)) {
      p.aplicar(n1);
      if (p.getTipoPowerUp() === PowerUp.TIRO_RAPIDO) fimTiroRapido = millis() + 8000;
      powerUps.splice(i, 1);
    }
  }
  h1.atualizar(n1.getEnergia(), n1.getEnergiaMaxima());
}

function desenharFundo() {
  background('#0b1225');
  noStroke(); fill('#536986');
  estrelas.forEach(e => circle(e.x, e.y, e.r));
}

function desenharBala(bala, cor) {
  push(); noStroke(); fill(cor);
  rect(bala.getPosX(), bala.getPosY(), bala.getLargura(), bala.getAltura(), 3);
  pop();
}

function desenharHud() {
  push(); noStroke(); fill('#111d35'); rect(0, 0, width, 48);
  fill('white'); textSize(11); textAlign(LEFT, TOP); text('VIDA', 16, 8);
  textAlign(RIGHT, TOP); textSize(13); text('PONTOS: ' + pontos, width - 16, 9);
  textSize(11); text('ABATIDOS: ' + abatidos, width - 16, 26);
  h1.show();
  if (fimTiroRapido) {
    fill('#fbbf24'); textAlign(LEFT, TOP); textSize(11);
    text('RÁPIDO ' + Math.ceil((fimTiroRapido - millis()) / 1000) + 's', 172, 26);
  }
  pop();
}

function telaAbertura() {
  push(); textAlign(CENTER, CENTER); noStroke();
  fill('#67e8f9'); textSize(13); text('SHOOT ’EM UP  /  POO', width / 2, 58);
  fill('white'); textSize(34); text('JOGO DA NAVE', width / 2, 100);
  if (sprites.jogador) image(sprites.jogador, width / 2 - 42, 135, 84, 84);
  fill('#d4dfef'); textSize(15);
  text('Derrote as naves inimigas\ne sobreviva o máximo que puder.', width / 2, 250);
  textSize(13); text('Setas: mover  •  Z: atirar', width / 2, 316);
  fill('#86efac'); text('+  Recupera 30 de vida', width / 2, 350);
  fill('#fde68a'); text('R  Tiro rápido por 8 segundos', width / 2, 378);
  fill('white'); textSize(14); text('Pressione ENTER para iniciar', width / 2, 446);
  pop();
}

function telaGameOver() {
  push(); noStroke(); textAlign(CENTER, CENTER);
  fill('#fb7185'); textSize(35); text('GAME OVER', width / 2, 145);
  fill('white'); textSize(20); text('Pontuação: ' + pontos, width / 2, 224);
  textSize(15); text('Inimigos derrotados: ' + abatidos, width / 2, 258);
  fill('#d4dfef'); text('Pressione ENTER para jogar novamente', width / 2, 345);
  pop();
}

function voltarAoInicio() {
  estado = 'abertura';
  atualizarBotao();
}

function atualizarBotao() {
  const botao = document.getElementById('acao');
  const botaoVoltar = document.getElementById('voltarInicio');
  const selecaoModo = document.getElementById('selecaoModo');

  if (!botao) return;

  botao.disabled = !pronto;
  botao.hidden = estado === 'jogando';

  botao.textContent = estado === 'gameOver'
    ? 'Jogar novamente'
    : 'Iniciar jogo';

  if (botaoVoltar) {
    botaoVoltar.hidden = estado !== 'gameOver';
  }

  if (selecaoModo) {
    selecaoModo.hidden = estado !== 'abertura';
  }
}

function keyPressed(event) {
  if (event && event.key === 'Enter' && !event.repeat) iniciarJogo();
  if (event && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) return false;
}
