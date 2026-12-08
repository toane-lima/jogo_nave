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
let sprites = {}, decoracao = [];
const GATOS = [
  { id: 'laranja', nome: 'Milo', cor: 'Laranja' },
  { id: 'preto', nome: 'Nina', cor: 'Preto' },
  { id: 'branco', nome: 'Luna', cor: 'Branco' },
  { id: 'cinza', nome: 'Nuvem', cor: 'Cinza' }
];
let gato1 = 'laranja', gato2 = 'preto';
let teclaJ2 = 'ShiftLeft';
let dadosControles;
const nomeGato = id => GATOS.find(g => g.id === id)?.nome || 'Gato';

function atualizarSelecao() {
  const duplo = document.getElementById('modoJogo').value === '2';
  if (duplo && gato1 === gato2) gato2 = GATOS.find(g => g.id !== gato1).id;
  document.getElementById('escolha2').hidden = !duplo;
  for (const jogador of [1, 2]) {
    const area = document.getElementById('gatos' + jogador);
    const atual = jogador === 1 ? gato1 : gato2;
    const outro = jogador === 1 ? gato2 : gato1;
    area.replaceChildren();
    for (const gato of GATOS) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'gato';
      botao.dataset.gato = gato.id;
      botao.setAttribute('aria-pressed', String(gato.id === atual));
      botao.setAttribute('aria-label', `${gato.nome}, gato ${gato.cor.toLowerCase()}`);
      botao.disabled = duplo && gato.id === outro;
      botao.innerHTML = `<img src="assets/gato-${gato.id}.png" alt=""><span>${gato.nome}</span>`;
      botao.addEventListener('click', () => {
        if (jogador === 1) gato1 = gato.id;
        else gato2 = gato.id;
        atualizarSelecao();
        document.querySelector(`#gatos${jogador} [data-gato="${gato.id}"]`)?.focus();
      });
      area.appendChild(botao);
    }
  }
  document.getElementById('legendaJ2').hidden = !duplo;
  document.getElementById('legendaTiroJ2').textContent = document.getElementById('teclaJ2').value === 'KeyF' ? 'F' : 'Shift';
}

let pontos = 0, abatidos = 0, totalInimigos = 0;
let pontos2 = 0, abatidos2 = 0;
let proximoInimigo = 0, fimTiroRapido = 0, fimTiroRapido2 = 0;
let vencedor = null; // 1 ou 2: vencedor; 0: empate.

// Progressão da partida: fases infinitas, dificuldade limitada à fase 8.
const DURACAO_FASE = 15000;
const VIDA_MAXIMA_GATO = 200;
const RECUPERACAO_FASE = 0.5;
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

// Garante pelo menos 50% de vida ao avançar de fase, sem reduzir a vida atual.
function recuperarVidaNaFase(jogador, hud) {
  if (!jogador || jogador.getEnergia() <= 0) return;
  const minimo = Math.ceil(jogador.getEnergiaMaxima() * RECUPERACAO_FASE);
  jogador.setEnergia(Math.max(jogador.getEnergia(), minimo));
  if (hud) hud.atualizar(jogador.getEnergia(), jogador.getEnergiaMaxima());
}

function atualizarFase(agora) {
  const novaFase = 1 + Math.floor(Math.max(0, agora - inicioPartida) / DURACAO_FASE);
  if (novaFase <= fase) return;

  fase = novaFase;
  recuperarVidaNaFase(n1, h1);
  recuperarVidaNaFase(n2, h2);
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
  textFont('system-ui');
  atualizarSelecao();
  document.getElementById('teclaJ2').addEventListener('change', atualizarSelecao);
  try {
    dadosControles = await loadJSON('controles.json');
  } catch (erro) {
    // Permite jogar mesmo se o arquivo de configuração não for carregado.
    dadosControles = {
      jogador1: { esquerda:'ArrowLeft', direita:'ArrowRight', cima:'ArrowUp', baixo:'ArrowDown', tiro:'Space' },
      jogador2: { esquerda:'KeyA', direita:'KeyD', cima:'KeyW', baixo:'KeyS', tiro:'ShiftLeft' }
    };
  }
  Controles.carregar(dadosControles);
  const arquivos = Object.fromEntries(GATOS.map(g => ['gato-' + g.id, 'gato-' + g.id]));
  Object.assign(arquivos, { inimigo: 'aspirador', especial: 'cachorro', rato:'rato', osso:'osso', poeira:'poeira', peixe:'peixe', erva:'erva' });
  await Promise.all(Object.entries(arquivos).map(async ([nome, arquivo]) => {
    try { sprites[nome] = await loadImage('assets/' + arquivo + '.png'); }
    catch (erro) { console.warn('Imagem indisponível:', arquivo); }
  }));
  decoracao = Array.from({ length: 55 }, () => ({ x: random(width), y: random(55, height), r: random(2, 5) }));
  pronto = true;
  atualizarBotao();
}

function iniciarJogo() {
  if (!pronto || estado === 'jogando') return;
  if (estado === 'abertura') {
    modoJogo = Number(document.getElementById('modoJogo').value);
    teclaJ2 = document.getElementById('teclaJ2').value === 'KeyF' ? 'KeyF' : 'ShiftLeft';
  }
  modoJogo = modoJogo === 2 ? 2 : 1;
  dadosControles.jogador2.tiro = teclaJ2;
  Controles.carregar(dadosControles);
  document.activeElement?.blur();
  n1 = new Nave(width / 2 - 22, height - 65, 44, 44, 3.5, Globais.NORTE, VIDA_MAXIMA_GATO);
  if (modoJogo === 2) {
    n2 = new Nave(
      width / 2 - 22,
      55,
      44,
      44,
      3.5,
      Globais.SUL,
      VIDA_MAXIMA_GATO
    );
  } else {
    n2 = null;
  }
  n1.setPersonagem(gato1);
  if (n2) n2.setPersonagem(gato2);
  h1 = new Hud(16, modoJogo === 2 ? 19 : 24, 146, 15, '#3e897a', '#ae9783');
  h2 = n2 ? new Hud(width - 162, 19, 146, 15, '#a26091', '#ae9783') : null;
  h1.atualizar(n1.getEnergia(), n1.getEnergiaMaxima());
  if (h2) h2.atualizar(n2.getEnergia(), n2.getEnergiaMaxima());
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
  inimigos.forEach(i => i.show());
  municao1.forEach(b => desenharBala(b, -1, '#367b70'));
  municao2.forEach(b => desenharBala(b, 1, '#b55f65'));
  municaoInimigoNorte.forEach(b => desenharBala(b, -1, '#b55f65'));
  municaoJogador2.forEach(b => desenharBala(b, 1, '#a05e8c'));
  powerUps.forEach(p => p.show());
  desenharJogador(n1, 1, '#367b70');
  if (n2) desenharJogador(n2, 2, '#a05e8c');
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

// A parte visual não interfere nos cálculos de colisão ou nas fases.
function desenharFundo() {
  background('#e3e7bf');
  noStroke();
  // Faixa central de terra batida e gramado nas bordas.
  fill('#f0ddad'); rect(62, 0, width - 124, height);
  fill('#e9d4a3'); rect(62, 0, 4, height); rect(width - 66, 0, 4, height);
  for (let y = 60; y < height; y += 52) {
    fill('#ebd6a7'); rect(68, y, width - 136, 2);
  }
  for (const e of decoracao) {
    if (e.x < 56 || e.x > width - 56) {
      fill('#a9bd89'); ellipse(e.x, e.y, e.r * 1.3, e.r * 3);
      fill('#fff0cb'); circle(e.x + 4, e.y - 3, e.r * 1.6);
    } else {
      fill('#dbc397'); ellipse(e.x, e.y, e.r * 1.8, e.r);
    }
  }
}

function desenharJogador(jogador, numero, cor) {
  push(); noStroke();
  const x = centroX(jogador), y = centroY(jogador);
  fill(numero === 1 ? '#b6d8be' : '#e7c1d7');
  ellipse(x, y + 12, 44, 21);
  jogador.show();
  const etiquetaY = jogador.getPosY() < 63 ? jogador.getPosY() + jogador.getAltura() : jogador.getPosY() - 9;
  fill(cor); rect(x - 13, etiquetaY, 26, 13, 5);
  fill('white'); textSize(9); textAlign(CENTER, CENTER); text('J' + numero, x, etiquetaY + 6.5);
  pop();
}

function desenharBala(bala, sentido, cor) {
  push();
  const x = centroX(bala), y = centroY(bala);
  translate(x, y);
  if (sentido > 0) rotate(Math.PI);
  noStroke(); fill(cor); ellipse(0, 0, 15, 19);
  const sprite = sprites[bala.getVisual()];
  if (sprite) image(sprite, -9, -10, 18, 20);
  pop();
}

function desenharFase() {
  const decorrido = Math.max(0, millis() - inicioPartida);
  const restante = Math.max(0, Math.ceil((fase * DURACAO_FASE - decorrido) / 1000));
  push(); noStroke(); textAlign(CENTER, TOP);
  fill('#9b654b'); textSize(12); text('FASE ' + fase, width / 2, 4);
  fill('#67576c'); textSize(10); text('Próx. ' + restante + 's', width / 2, 19);
  pop();
}

function desenharHud() {
  push(); noStroke(); fill('#fff4dc'); rect(0, 0, width, 48);
  fill('#d0b69a'); rect(0, 47, width, 1);
  desenharFase();
  if (n2 && h2) {
    desenharDadosJogador('J1 · ' + nomeGato(gato1), pontos, abatidos, fimTiroRapido, h1, 16, LEFT, '#367b70');
    desenharDadosJogador('J2 · ' + nomeGato(gato2), pontos2, abatidos2, fimTiroRapido2, h2, width - 16, RIGHT, '#a05e8c');
    pop(); return;
  }
  fill('#403449'); textSize(11); textAlign(LEFT, TOP); text(nomeGato(gato1) + ' · VIDA', 16, 6);
  textAlign(RIGHT, TOP); textSize(13); text('PONTOS: ' + pontos, width - 16, 8);
  textSize(11); text('ABATIDOS: ' + abatidos, width - 16, 26);
  h1.show();
  if (fimTiroRapido) {
    fill('#99642f'); textAlign(CENTER, TOP); textSize(9);
    text('R ' + Math.ceil((fimTiroRapido - millis()) / 1000) + 's', width / 2, 33);
  }
  pop();
}

function desenharDadosJogador(nome, score, derrotados, fimRapido, hud, x, alinhamento, cor) {
  textAlign(alinhamento, TOP); textSize(10); fill(cor);
  const restante = fimRapido ? Math.max(0, Math.ceil((fimRapido - millis()) / 1000)) : 0;
  text(nome + (restante ? ' · R ' + restante + 's' : ''), x, 4);
  hud.show(); fill('#403449'); textAlign(alinhamento, TOP); textSize(10);
  text('PONTOS: ' + score + ' | ABATIDOS: ' + derrotados, x, 36);
}

function desenharCartao() {
  noStroke(); fill('#fff7e8'); rect(24, 20, width - 48, height - 40, 22);
}
function mostrarSprite(nome, x, y, tamanho) {
  if (sprites[nome]) image(sprites[nome], x - tamanho / 2, y - tamanho / 2, tamanho, tamanho);
}
function telaAbertura() {
  push(); textAlign(CENTER, CENTER); desenharCartao();
  fill('#9b654b'); textSize(12); text('UMA AVENTURA NO QUINTAL', width / 2, 49);
  fill('#403449'); textSize(32); text('CAT BATTLE', width / 2, 85);
  const duplo = document.getElementById('modoJogo').value === '2';
  if (duplo) {
    mostrarSprite('gato-' + gato1, 132, 157, 108);
    mostrarSprite('gato-' + gato2, 268, 157, 108);
    fill('#367b70'); textSize(12); text(nomeGato(gato1), 132, 211);
    fill('#a05e8c'); text(nomeGato(gato2), 268, 211);
    fill('#9b654b'); textSize(15); text('VS', 200, 156);
  } else {
    mostrarSprite('gato-' + gato1, 200, 153, 120);
    fill('#367b70'); textSize(12); text(nomeGato(gato1), 200, 216);
  }
  fill('#67576c'); textSize(14);
  text(duplo ? 'Dispute com seu rival e sobreviva aos inimigos!' : 'Defenda o quintal e sobreviva o máximo possível!', width / 2, 243);
  mostrarSprite('inimigo', 137, 293, 56); mostrarSprite('especial', 263, 293, 66);
  fill('#67576c'); textSize(11); text('Aspiradores', 137, 330); text('Cachorrões', 263, 330);
  mostrarSprite('peixe', 83, 367, 29); mostrarSprite('erva', 224, 367, 29);
  fill('#67576c'); textSize(11); text('+30 vida', 126, 367); text('Tiro rápido · 8s', 293, 367);
  fill('#9b654b'); textSize(13); text('Nova fase a cada 15 segundos', width / 2, 401);
  fill('#367b70'); textSize(11); text('200 de vida · recuperação até 50% por fase', width / 2, 420);
  fill('#403449'); textSize(12); text('Escolha seu gato e comece a batalha!', width / 2, 442);
  pop();
}

function telaGameOver() {
  push(); textAlign(CENTER, CENTER); desenharCartao();
  fill('#9b654b'); textSize(12); text('FIM DA BATALHA', width / 2, 48);
  if (modoJogo === 2) {
    const titulo = vencedor === 0 ? 'EMPATE!' : 'J' + vencedor + ' VENCEU!';
    fill(vencedor === 2 ? '#a05e8c' : '#367b70'); textSize(29); text(titulo, width / 2, 87);
    mostrarSprite('gato-' + gato1, 126, 164, 105);
    mostrarSprite('gato-' + gato2, 274, 164, 105);
    fill('#367b70'); textSize(16); text(nomeGato(gato1), 126, 229);
    fill('#a05e8c'); text(nomeGato(gato2), 274, 229);
    fill('#403449'); textSize(14);
    text(pontos + ' pontos', 126, 264); text(pontos2 + ' pontos', 274, 264);
    text(abatidos + ' abatidos', 126, 287); text(abatidos2 + ' abatidos', 274, 287);
    text('Vida: ' + n1.getEnergia(), 126, 310); text('Vida: ' + n2.getEnergia(), 274, 310);
  } else {
    fill('#b65c67'); textSize(31); text('GAME OVER', width / 2, 87);
    mostrarSprite('gato-' + gato1, width / 2, 168, 112);
    fill('#403449'); textSize(20); text(pontos + ' pontos', width / 2, 250);
    textSize(14); text(abatidos + ' inimigos derrotados', width / 2, 280);
  }
  fill('#e6d7b8'); rect(89, 351, 222, 40, 12);
  fill('#73523f'); textSize(15); text('Fase alcançada: ' + fase, width / 2, 371);
  fill('#67576c'); textSize(12); text('Jogue novamente ou escolha outro gatinho.', width / 2, 434);
  pop();
}

function voltarAoInicio() {
  estado = 'abertura';
  atualizarSelecao();
  atualizarBotao();
}

function atualizarBotao() {
  const botao = document.getElementById('acao');
  const botaoVoltar = document.getElementById('voltarInicio');
  const selecaoModo = document.getElementById('selecaoModo');

  if (!botao) return;
  document.getElementById('app').dataset.estado = estado;
  document.getElementById('legendaJ2').hidden = estado === 'abertura' ? document.getElementById('modoJogo').value !== '2' : modoJogo !== 2;
  document.getElementById('legendaTiroJ2').textContent = (estado === 'abertura' ? document.getElementById('teclaJ2').value : teclaJ2) === 'KeyF' ? 'F' : 'Shift';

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
  if (!event || event.repeat && event.key === 'Enter') return;
  // O Enter não deve iniciar a partida quando estiver escolhendo opções.
  const tag = event.target?.tagName;
  if (estado !== 'jogando' && ['SELECT', 'BUTTON', 'INPUT'].includes(tag)) return;
  if (event.key === 'Enter') iniciarJogo();
  if (estado === 'jogando' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) return false;
}