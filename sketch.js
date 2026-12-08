// Estados: abertura -> jogando -> gameOver -> nova partida.
let estado = 'abertura';
let pronto = false;
let modoJogo = 1;
let n1, n2, h1, h2;
let inimigos = [],
    municao1 = [],
    municao2 = [],
    municaoJogador2 = [],
    municaoInimigoNorte = [],
    powerUps = [];
// Identifica os bônus gerados por eliminações do jogador 2.
let bonusJogador2 = new WeakSet();
let sprites = {}, estrelas = [];
let pontos = 0, abatidos = 0, totalInimigos = 0;
let pontos2 = 0, abatidos2 = 0;
let proximoInimigo = 0, fimTiroRapido = 0, fimTiroRapido2 = 0;
let vencedor = null; // 1 ou 2: vencedor; 0: empate.

// Progressão da partida: fases infinitas, dificuldade limitada à fase 8.
const DURACAO_FASE = 15000;
let fase = 1;
let inicioPartida = 0;

function dificuldadeDaFase(numero = fase) {
  const aumento = Math.min(7, Math.max(0, numero - 1));
  return {
    limiteInimigos: 8 + aumento * 2,
    intervaloInimigos: Math.max(300, 1200 - aumento * 150),
    fatorVelocidade: 1.1 + aumento * 0.15,
    fatorCooldown: Math.max(0.325, 0.85 - aumento * 0.075),
    frequenciaEspecial: Math.max(2, 4 - Math.floor(aumento / 2))
  };
}

function ajustarDificuldade(inimigo, dificuldade) {
  const especial = inimigo instanceof InimigoEspecial;
  const velocidadeBase = especial ? 1.1 : 1.5;
  const cooldownBase = especial ? 950 : 1500;
  inimigo.setVelocidade(velocidadeBase * dificuldade.fatorVelocidade);
  inimigo.setCooldown(Math.round(cooldownBase * dificuldade.fatorCooldown));
}

function atualizarFase(agora) {
  const novaFase = 1 + Math.floor(Math.max(0, agora - inicioPartida) / DURACAO_FASE);
  if (novaFase <= fase) return;

  fase = novaFase;
  const dificuldade = dificuldadeDaFase();
  // Também aumenta a dificuldade dos inimigos que já estavam na tela.
  inimigos.forEach(inimigo => ajustarDificuldade(inimigo, dificuldade));

  // Reforços imediatos, sem ultrapassar o limite da fase.
  for (let i = 0; i < 3 && inimigos.length < dificuldade.limiteInimigos; i++) {
    criarInimigo();
  }
  proximoInimigo = agora + dificuldade.intervaloInimigos;
}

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
  modoJogo = modoJogo === 2 ? 2 : 1;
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
  h1 = new Hud(16, modoJogo === 2 ? 19 : 24, 146, 15, '#22c55e', '#64748b');
  h2 = n2 ? new Hud(width - 162, 19, 146, 15, '#f59e0b', '#64748b') : null;
  inimigos = [];
  municao1 = [];
  municao2 = [];
  municaoJogador2 = [];
  municaoInimigoNorte = [];
  powerUps = [];
  bonusJogador2 = new WeakSet();
  pontos = 0; abatidos = 0; totalInimigos = 0; fimTiroRapido = 0;
  pontos2 = 0; abatidos2 = 0; fimTiroRapido2 = 0; vencedor = null;
  fase = 1;
  inicioPartida = millis();
  if (modoJogo === 2) {
    criarInimigo(35, 160); criarInimigo(178, 210); criarInimigo(320, 160);
    criarInimigo(100, 230);
  } else {
    criarInimigo(35, 68); criarInimigo(178, 105); criarInimigo(320, 65);
    criarInimigo(100, 150);
  }
  proximoInimigo = inicioPartida + dificuldadeDaFase().intervaloInimigos;
  estado = 'jogando';
  atualizarBotao();
}

function criarInimigo(x = random(0, width - 52), y = modoJogo === 2 ? random(130, 220) : 50) {
  totalInimigos++;
  const dificuldade = dificuldadeDaFase();
  // Fases avançadas geram especiais com maior frequência.
  const inimigo = totalInimigos % dificuldade.frequenciaEspecial === 0
    ? new InimigoEspecial(x, y)
    : new Inimigo(x, y);
  ajustarDificuldade(inimigo, dificuldade);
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
    // Gira a imagem do jogador 2 para acompanhar o sentido do disparo.
    const cx = n2.getPosX() + n2.getLargura() / 2;
    const cy = n2.getPosY() + n2.getAltura() / 2;
    translate(cx, cy);
    rotate(Math.PI);
    translate(-cx, -cy);
    n2.show();
    pop();
  }
  inimigos.forEach(i => i.show());
  municao1.forEach(b => desenharBala(b, '#67e8f9'));
  municao2.forEach(b => desenharBala(b, '#fb7185'));
  municaoInimigoNorte.forEach(b => desenharBala(b, '#fb7185'));
  municaoJogador2.forEach(b => desenharBala(b, '#fbbf24'));
  powerUps.forEach(p => p.show());
  desenharHud();
}

function atualizarJogo() {
  const agora = millis();
  atualizarFase(agora);
  if (fimTiroRapido && agora >= fimTiroRapido) {
    n1.setCooldown(300); fimTiroRapido = 0;
  }
  if (n2 && fimTiroRapido2 && agora >= fimTiroRapido2) {
    n2.setCooldown(300); fimTiroRapido2 = 0;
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
  const dificuldade = dificuldadeDaFase();
  if (agora >= proximoInimigo && inimigos.length < dificuldade.limiteInimigos) {
    criarInimigo();
    proximoInimigo = agora + dificuldade.intervaloInimigos;
  }
  for (let i = inimigos.length - 1; i >= 0; i--) {
    const inimigo = inimigos[i];
    inimigo.mover();
    if (inimigo.getPosY() > height) { inimigos.splice(i, 1); continue; }
    // No modo duplo, o inimigo aponta para o jogador mais próximo.
    // No modo individual, preserva os tiros para baixo do jogo original.
    const alvo = n2 ? jogadorMaisProximo(inimigo, [n1, n2]) : n1;
    const paraCima = n2 && alvo && centroY(alvo) < centroY(inimigo);
    inimigo.setMira(paraCima ? Globais.NORTE : Globais.SUL);
    const bala = inimigo.atirar();
    if (bala) (paraCima ? municaoInimigoNorte : municao2).push(bala);
  }
  removerMunicao();
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const bonus = powerUps[i];
    moverBonus(bonus);
    if (bonus.getPosY() > height || bonus.getPosY() + bonus.getAltura() < 0) {
      powerUps.splice(i, 1);
    }
  }
  executaColisao();
}

function removerMunicao() {
  for (const [municao, sentido] of [
    [municao1, -1],
    [municao2, 1],
    [municaoJogador2, 1],
    [municaoInimigoNorte, -1]
  ]) {
    for (let i = municao.length - 1; i >= 0; i--) {
      municao[i].automover(sentido, 'y');

      if (municao[i].foraDaTela()) {
        municao.splice(i, 1);
      }
    }
  }
}

// Funções comuns aos dois jogadores.
function centroX(objeto) {
  return objeto.getPosX() + objeto.getLargura() / 2;
}

function centroY(objeto) {
  return objeto.getPosY() + objeto.getAltura() / 2;
}

// Bônus do J2 sobem em linha reta; os demais descem à mesma velocidade.
function moverBonus(bonus) {
  if (bonusJogador2.has(bonus)) {
    bonus.setPosY(bonus.getPosY() - 2);
  } else {
    bonus.mover();
  }
}

function jogadorMaisProximo(objeto, candidatos) {
  let escolhido = null;
  let menorDistancia = Infinity;
  for (const jogador of candidatos) {
    if (!jogador || jogador.getEnergia() <= 0) continue;
    const dx = centroX(objeto) - centroX(jogador);
    const dy = centroY(objeto) - centroY(jogador);
    const distancia = dx * dx + dy * dy;
    if (distancia < menorDistancia) {
      menorDistancia = distancia;
      escolhido = jogador;
    }
  }
  return escolhido;
}

function jogadorEmColisao(objeto) {
  const candidatos = [n1, n2].filter(jogador =>
    jogador && jogador.getEnergia() > 0 && Colisor.verificar(objeto, jogador)
  );
  return jogadorMaisProximo(objeto, candidatos);
}

function colisaoBalasComInimigos(municao, jogador) {
  for (let b = municao.length - 1; b >= 0; b--) {
    for (let i = inimigos.length - 1; i >= 0; i--) {
      if (!Colisor.verificar(municao[b], inimigos[i])) continue;
      const alvo = inimigos[i];
      alvo.setEnergia(alvo.getEnergia() - municao[b].getDano());
      municao.splice(b, 1);

      if (alvo.getEnergia() === 0) {
        if (jogador === 1) {
          pontos += alvo.getPontos(); abatidos++;
        } else {
          pontos2 += alvo.getPontos(); abatidos2++;
        }
        // Alterna os dois tipos de Power Up pelo total de inimigos abatidos.
        const tipo = (abatidos + abatidos2) % 2 ? PowerUp.VIDA : PowerUp.TIRO_RAPIDO;
        const bonus = new PowerUp(centroX(alvo) - 12, alvo.getPosY(), tipo);
        if (jogador === 2) bonusJogador2.add(bonus);
        powerUps.push(bonus);
        inimigos.splice(i, 1);
      }
      break; // Uma bala só pode acertar um alvo.
    }
  }
}

function colisaoBalasComRival(municao, rival) {
  if (!rival) return;
  for (let b = municao.length - 1; b >= 0; b--) {
    if (rival.getEnergia() <= 0) break;
    if (Colisor.verificar(municao[b], rival)) {
      rival.setEnergia(rival.getEnergia() - municao[b].getDano());
      municao.splice(b, 1);
    }
  }
}

function colisaoBalasInimigas(municao) {
  for (let b = municao.length - 1; b >= 0; b--) {
    const alvo = jogadorEmColisao(municao[b]);
    if (alvo) {
      alvo.setEnergia(alvo.getEnergia() - municao[b].getDano());
      municao.splice(b, 1);
    }
  }
}

function executaColisao() {
  // Os pontos são atribuídos ao jogador que der o último tiro no inimigo.
  colisaoBalasComInimigos(municao1, 1);
  if (n2) {
    colisaoBalasComInimigos(municaoJogador2, 2);
    colisaoBalasComRival(municao1, n2);
    colisaoBalasComRival(municaoJogador2, n1);
  }

  // Contato com inimigos: cada colisão penaliza apenas um jogador.
  for (let i = inimigos.length - 1; i >= 0; i--) {
    const alvo = jogadorEmColisao(inimigos[i]);
    if (alvo) {
      alvo.setEnergia(alvo.getEnergia() - inimigos[i].getDanoContato());
      inimigos.splice(i, 1);
    }
  }
  colisaoBalasInimigas(municao2);
  colisaoBalasInimigas(municaoInimigoNorte);

  // Resolve a derrota após processar todos os ataques do quadro.
  // Assim, dois disparos fatais simultâneos podem produzir um empate.
  if (n1.getEnergia() <= 0 || (n2 && n2.getEnergia() <= 0)) {
    if (n2) {
      if (n1.getEnergia() <= 0 && n2.getEnergia() <= 0) vencedor = 0;
      else vencedor = n1.getEnergia() > 0 ? 1 : 2;
    }
    h1.atualizar(n1.getEnergia(), n1.getEnergiaMaxima());
    if (h2) h2.atualizar(n2.getEnergia(), n2.getEnergiaMaxima());
    estado = 'gameOver';
    atualizarBotao();
    return;
  }

  // Cada objeto coletável beneficia apenas quem o pegou.
  for (let i = powerUps.length - 1; i >= 0; i--) {
    const p = powerUps[i];
    const jogador = jogadorEmColisao(p);
    if (!jogador) continue;
    p.aplicar(jogador);
    if (p.getTipoPowerUp() === PowerUp.TIRO_RAPIDO) {
      if (jogador === n1) fimTiroRapido = millis() + 8000;
      else fimTiroRapido2 = millis() + 8000;
    }
    powerUps.splice(i, 1);
  }
  h1.atualizar(n1.getEnergia(), n1.getEnergiaMaxima());
  if (h2) h2.atualizar(n2.getEnergia(), n2.getEnergiaMaxima());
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

function desenharFase() {
  const decorrido = Math.max(0, millis() - inicioPartida);
  const restante = Math.max(0, Math.ceil((fase * DURACAO_FASE - decorrido) / 1000));
  push();
  noStroke();
  textAlign(CENTER, TOP);
  fill('#67e8f9');
  textSize(12);
  text('FASE ' + fase, width / 2, 4);
  fill('#d4dfef');
  textSize(10);
  text('Próx. ' + restante + 's', width / 2, 19);
  pop();
}

function desenharHud() {
  push(); noStroke(); fill('#111d35'); rect(0, 0, width, 48);
  desenharFase();
  if (n2 && h2) {
    // Cada lado da HUD representa um jogador.
    desenharDadosJogador('JOGADOR 1', pontos, abatidos, fimTiroRapido, h1, 16, LEFT, '#67e8f9');
    desenharDadosJogador('JOGADOR 2', pontos2, abatidos2, fimTiroRapido2, h2, width - 16, RIGHT, '#fbbf24');
    pop();
    return;
  }
  fill('white'); textSize(11); textAlign(LEFT, TOP); text('VIDA', 16, 8);
  textAlign(RIGHT, TOP); textSize(13); text('PONTOS: ' + pontos, width - 16, 9);
  textSize(11); text('ABATIDOS: ' + abatidos, width - 16, 26);
  h1.show();
  if (fimTiroRapido) {
    fill('#fbbf24'); textAlign(LEFT, TOP); textSize(11);
    text('RÁPIDO ' + Math.ceil((fimTiroRapido - millis()) / 1000) + 's', 172, 33);
  }
  pop();
}

function desenharDadosJogador(nome, score, derrotados, fimRapido, hud, x, alinhamento, cor) {
  textAlign(alinhamento, TOP);
  textSize(10);
  fill(cor);
  const restante = fimRapido ? Math.max(0, Math.ceil((fimRapido - millis()) / 1000)) : 0;
  text(nome + (restante ? '  ·  R ' + restante + 's' : ''), x, 4);
  hud.show();
  fill('white');
  textAlign(alinhamento, TOP);
  textSize(10);
  text('PONTOS: ' + score + '  |  ABATIDOS: ' + derrotados, x, 36);
}

function telaAbertura() {
  push(); textAlign(CENTER, CENTER); noStroke();
  fill('#67e8f9'); textSize(13); text('SHOOT ’EM UP  /  POO', width / 2, 58);
  fill('white'); textSize(34); text('JOGO DA NAVE', width / 2, 100);
  if (sprites.jogador) image(sprites.jogador, width / 2 - 42, 135, 84, 84);
  fill('#d4dfef'); textSize(15);
  text('Derrote as naves inimigas\ne sobreviva o máximo que puder.', width / 2, 250);
  textSize(13); text('J1: setas + Espaço  •  J2: WASD + Shift', width / 2, 316);
  fill('#86efac'); text('+  Recupera 30 de vida', width / 2, 350);
  fill('#fde68a'); text('R  Tiro rápido por 8 segundos', width / 2, 378);
  fill('#d4dfef'); textSize(12); text('Nova fase a cada 15 segundos', width / 2, 410);
  fill('white'); textSize(14); text('Pressione ENTER para iniciar', width / 2, 446);
  pop();
}

function telaGameOver() {
  push(); noStroke(); textAlign(CENTER, CENTER);
  if (modoJogo === 2) {
    fill(vencedor === 0 ? '#d4dfef' : vencedor === 1 ? '#67e8f9' : '#fbbf24');
    textSize(30);
    text(vencedor === 0 ? 'EMPATE!' : 'JOGADOR ' + vencedor + ' VENCEU!', width / 2, 125);
    fill('white'); textSize(16);
    text('J1: ' + pontos + ' pontos  |  ' + abatidos + ' abatidos', width / 2, 205);
    text('Vida: ' + n1.getEnergia() + '/100', width / 2, 230);
    text('J2: ' + pontos2 + ' pontos  |  ' + abatidos2 + ' abatidos', width / 2, 270);
    text('Vida: ' + n2.getEnergia() + '/100', width / 2, 295);
    fill('#67e8f9'); textSize(15); text('Fase alcançada: ' + fase, width / 2, 330);
    fill('#d4dfef'); textSize(14);
    text('Pressione ENTER para jogar novamente', width / 2, 365);
    pop();
    return;
  }
  fill('#fb7185'); textSize(35); text('GAME OVER', width / 2, 145);
  fill('white'); textSize(20); text('Pontuação: ' + pontos, width / 2, 224);
  textSize(15); text('Inimigos derrotados: ' + abatidos, width / 2, 258);
  fill('#67e8f9'); text('Fase alcançada: ' + fase, width / 2, 295);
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