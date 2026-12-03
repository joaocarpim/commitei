// Roda dentro da página gerada. `Commitei` e `FONTES_CSS` vêm de fora.
(function () {
  const dados = JSON.parse(document.getElementById('dados').textContent);
  const estado = { nome: dados.nome || '', mostrarRepos: false, mensagem: 0, amigo: dados.amigo || null };
  const trilha = Commitei.comporTrilha(dados);
  const grade = document.getElementById('grade');
  const aviso = document.getElementById('aviso');
  let cartoes = [];
  let timerAviso = null;
  const $ = (id) => document.getElementById(id);

  function avisar(texto) {
    aviso.textContent = texto;
    clearTimeout(timerAviso);
    timerAviso = setTimeout(function () { aviso.textContent = ''; }, 3800);
  }

  function baixarBlob(blob, nome) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  // ---------- Cartões ----------
  function desenhar() {
    cartoes = Commitei.renderCartoes(dados, estado);
    $('contagem').textContent = cartoes.length + ' cartões';
    grade.innerHTML = cartoes.map(function (c, i) {
      return '<figure class="cartao"><button type="button" class="abrir" data-i="' + i + '" aria-label="Abrir o cartão ' + (i + 1) + ' em tela cheia">' + c.svg + '</button>' +
        '<figcaption><span>' + (i + 1) + '. ' + c.titulo + '</span><span class="acoes">' +
        '<button type="button" data-acao="baixar" data-i="' + i + '">PNG</button>' +
        '<button type="button" data-acao="copiar" data-i="' + i + '" class="secundario">Copiar</button>' +
        '</span></figcaption></figure>';
    }).join('');
  }

  function comFonte(svg) {
    return svg.replace('<defs></defs>', '<defs><style>' + FONTES_CSS + '</style></defs>');
  }

  function paraPng(svg) {
    return new Promise(function (ok, erro) {
      const url = URL.createObjectURL(new Blob([comFonte(svg)], { type: 'image/svg+xml;charset=utf-8' }));
      const img = new Image();
      img.onload = function () {
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1350;
        const g = canvas.getContext('2d');
        g.drawImage(img, 0, 0, 1080, 1350);
        setTimeout(function () {
          g.clearRect(0, 0, 1080, 1350);
          g.drawImage(img, 0, 0, 1080, 1350);
          canvas.toBlob(function (blob) {
            URL.revokeObjectURL(url);
            blob ? ok(blob) : erro(new Error('Não consegui gerar a imagem.'));
          }, 'image/png');
        }, 80);
      };
      img.onerror = function () { URL.revokeObjectURL(url); erro(new Error('Não consegui gerar a imagem.')); };
      img.src = url;
    });
  }

  function nomeDoArquivo(i) {
    return 'commitei-' + dados.ano + '-' + String(i + 1).padStart(2, '0') + '-' + cartoes[i].id + '.png';
  }

  async function baixar(i) { baixarBlob(await paraPng(cartoes[i].svg), nomeDoArquivo(i)); }

  async function copiar(i) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': paraPng(cartoes[i].svg) })]);
      avisar('Imagem copiada. É só colar no post.');
    } catch (e) {
      avisar('Seu navegador não deixou copiar. Use "PNG".');
    }
  }

  grade.addEventListener('click', function (e) {
    const abrir = e.target.closest('button.abrir');
    if (abrir) { historia.abrir(Number(abrir.dataset.i), false); return; }
    const botao = e.target.closest('button[data-acao]');
    if (!botao) return;
    const i = Number(botao.dataset.i);
    botao.disabled = true;
    (botao.dataset.acao === 'baixar' ? baixar : copiar)(i)
      .catch(function (erro) { avisar(erro.message); })
      .finally(function () { botao.disabled = false; });
  });

  $('baixar-todos').addEventListener('click', async function (e) {
    const botao = e.currentTarget;
    botao.disabled = true;
    try {
      for (let i = 0; i < cartoes.length; i++) {
        await baixar(i);
        await new Promise(function (r) { setTimeout(r, 350); });
      }
      avisar('Pronto: ' + cartoes.length + ' imagens baixadas.');
    } catch (erro) { avisar(erro.message); } finally { botao.disabled = false; }
  });

  // ---------- Som ----------
  function midiParaHz(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  function agendar(ctx, destino, inicio) {
    const spb = 60 / trilha.bpm;
    const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const canal = ruido.getChannelData(0);
    for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1;
    const filtroMelodia = ctx.createBiquadFilter();
    filtroMelodia.type = 'lowpass';
    filtroMelodia.frequency.value = trilha.perfil === 'coruja' ? 1800 : 3200;
    filtroMelodia.connect(destino);

    function env(g, t0, ataque, pico, fim) {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t0 + ataque);
      g.gain.exponentialRampToValueAtTime(0.0001, fim);
    }
    function osc(tipo, freq, t0, t1, ganho, saida) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = tipo;
      o.frequency.value = freq;
      env(g, t0, 0.012, ganho, t1);
      o.connect(g).connect(saida);
      o.start(t0);
      o.stop(t1 + 0.05);
      return o;
    }
    function barulho(t0, dur, tipoFiltro, freq, ganho) {
      const fonte = ctx.createBufferSource();
      fonte.buffer = ruido;
      const f = ctx.createBiquadFilter();
      f.type = tipoFiltro;
      f.frequency.value = freq;
      const g = ctx.createGain();
      env(g, t0, 0.002, ganho, t0 + dur);
      fonte.connect(f).connect(g).connect(destino);
      fonte.start(t0, Math.random() * 0.5);
      fonte.stop(t0 + dur + 0.05);
    }

    for (const ev of trilha.eventos) {
      const t0 = inicio + ev.t * spb;
      const t1 = t0 + ev.dur * spb;
      if (ev.tipo === 'melodia') {
        const g = trilha.timbre === 'sawtooth' || trilha.timbre === 'square' ? 0.07 : 0.16;
        osc(trilha.timbre, midiParaHz(ev.nota), t0, t1 + 0.15, g * ev.vel * 2, filtroMelodia);
      } else if (ev.tipo === 'acorde') {
        osc('triangle', midiParaHz(ev.nota), t0, t1, 0.05 * ev.vel * 4, destino);
        const o = osc('sine', midiParaHz(ev.nota) * 1.003, t0, t1, 0.03 * ev.vel * 4, destino);
        o.detune.value = 6;
      } else if (ev.tipo === 'baixo') {
        osc('sine', midiParaHz(ev.nota), t0, t1, 0.42 * ev.vel, destino);
      } else if (ev.tipo === 'bumbo') {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.setValueAtTime(150, t0);
        o.frequency.exponentialRampToValueAtTime(42, t0 + 0.14);
        env(g, t0, 0.003, 0.9 * ev.vel, t0 + 0.38);
        o.connect(g).connect(destino);
        o.start(t0);
        o.stop(t0 + 0.45);
      } else if (ev.tipo === 'caixa') {
        barulho(t0, 0.17, 'bandpass', 1900, 0.38 * ev.vel);
        osc('triangle', 190, t0, t0 + 0.09, 0.15 * ev.vel, destino);
      } else if (ev.tipo === 'chimbal') {
        barulho(t0, 0.05, 'highpass', 7500, 0.2 * ev.vel);
      }
    }
  }

  function cadeiaMestre(ctx) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    const ganho = ctx.createGain();
    ganho.gain.value = 0.75;
    comp.connect(ganho).connect(ctx.destination);
    return comp;
  }

  const som = {
    ctx: null, proxima: 0, timer: null, mestre: null,
    tocar: function () {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('Seu navegador não toca áudio gerado.');
      if (!this.ctx) {
        this.ctx = new Ctx();
        this.mestre = cadeiaMestre(this.ctx);
        this.proxima = this.ctx.currentTime + 0.12;
        const eu = this;
        const encher = function () {
          while (eu.proxima < eu.ctx.currentTime + 3) {
            agendar(eu.ctx, eu.mestre, eu.proxima);
            eu.proxima += trilha.segundos;
          }
        };
        encher();
        this.timer = setInterval(encher, 1000);
      }
      return this.ctx.resume();
    },
    pausar: function () { if (this.ctx) this.ctx.suspend(); },
    parar: function () {
      if (!this.ctx) return;
      clearInterval(this.timer);
      this.ctx.close();
      this.ctx = null;
    },
  };

  function wav(buffer) {
    const canais = buffer.numberOfChannels;
    const n = buffer.length;
    const dados16 = new DataView(new ArrayBuffer(44 + n * canais * 2));
    const str = function (o, s) { for (let i = 0; i < s.length; i++) dados16.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); dados16.setUint32(4, 36 + n * canais * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    dados16.setUint32(16, 16, true); dados16.setUint16(20, 1, true); dados16.setUint16(22, canais, true);
    dados16.setUint32(24, buffer.sampleRate, true); dados16.setUint32(28, buffer.sampleRate * canais * 2, true);
    dados16.setUint16(32, canais * 2, true); dados16.setUint16(34, 16, true); str(36, 'data'); dados16.setUint32(40, n * canais * 2, true);
    const cs = [];
    for (let c = 0; c < canais; c++) cs.push(buffer.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < canais; c++) {
        const v = Math.max(-1, Math.min(1, cs[c][i]));
        dados16.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        o += 2;
      }
    }
    return new Blob([dados16], { type: 'audio/wav' });
  }

  async function gerarWav() {
    const Off = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!Off) throw new Error('Seu navegador não consegue gravar o áudio.');
    const taxa = 44100;
    const ctx = new Off(2, Math.ceil((trilha.segundos + 1.5) * taxa), taxa);
    agendar(ctx, cadeiaMestre(ctx), 0.05);
    return wav(await ctx.startRendering());
  }

  window.__commitei = { trilha: trilha, gerarWav: gerarWav };

  $('trilha-nome').textContent = trilha.nome;
  $('trilha-info').textContent = trilha.tom + ', ' + trilha.bpm + ' bpm, ' + Math.round(trilha.segundos) + ' s';

  $('baixar-trilha').addEventListener('click', async function (e) {
    const botao = e.currentTarget;
    botao.disabled = true;
    try {
      baixarBlob(await gerarWav(), 'commitei-' + dados.ano + '-trilha.wav');
      avisar('Trilha baixada. Dá para usar no vídeo do post.');
    } catch (erro) { avisar(erro.message); } finally { botao.disabled = false; }
  });

  // ---------- Modo história ----------
  const historia = (function () {
    const caixa = $('historia');
    const palco = $('palco');
    const barras = $('barras');
    const botaoPausa = $('h-pausar');
    const botaoSom = $('h-som');
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0;
    let comSom = false;
    let pausado = false;
    let decorrido = 0;
    let ultimo = 0;
    let quadro = null;
    let foco = null;
    const duracao = function () { return comSom ? (8 * 60000) / trilha.bpm : 5200; };

    function mostrar(novo) {
      i = Math.max(0, Math.min(cartoes.length - 1, novo));
      decorrido = 0;
      palco.innerHTML = '<div class="h-cartao' + (reduzir ? '' : ' entrar') + '" role="img" aria-label="Cartão ' + (i + 1) + ' de ' + cartoes.length + ': ' + cartoes[i].titulo + '">' + cartoes[i].svg + '</div>';
      barras.innerHTML = cartoes.map(function (_, k) {
        return '<span class="barra"><span class="cheio" style="width:' + (k < i ? 100 : 0) + '%"></span></span>';
      }).join('');
    }

    function passo(agora) {
      if (!ultimo) ultimo = agora;
      const dt = agora - ultimo;
      ultimo = agora;
      if (!pausado) {
        decorrido += dt;
        const cheio = barras.children[i] && barras.children[i].firstChild;
        if (cheio) cheio.style.width = Math.min(100, (decorrido / duracao()) * 100) + '%';
        if (decorrido >= duracao()) {
          if (i < cartoes.length - 1) mostrar(i + 1);
          else { pausar(true); }
        }
      }
      quadro = requestAnimationFrame(passo);
    }

    function pausar(valor) {
      pausado = valor;
      botaoPausa.textContent = pausado ? 'Continuar' : 'Pausar';
      if (comSom) { if (pausado) som.pausar(); else som.tocar().catch(function (e) { avisar(e.message); }); }
    }

    function abrir(inicio, tocarSom) {
      foco = document.activeElement;
      caixa.hidden = false;
      document.body.classList.add('travado');
      comSom = Boolean(tocarSom);
      botaoSom.textContent = comSom ? 'Sem som' : 'Com trilha';
      pausado = false;
      botaoPausa.textContent = 'Pausar';
      mostrar(inicio || 0);
      ultimo = 0;
      cancelAnimationFrame(quadro);
      quadro = requestAnimationFrame(passo);
      if (comSom) som.tocar().catch(function (e) { avisar(e.message); });
      $('h-fechar').focus();
    }

    function fechar() {
      caixa.hidden = true;
      document.body.classList.remove('travado');
      cancelAnimationFrame(quadro);
      som.parar();
      if (foco && foco.focus) foco.focus();
    }

    $('h-ant').addEventListener('click', function () { mostrar(i - 1); });
    $('h-prox').addEventListener('click', function () { if (i < cartoes.length - 1) mostrar(i + 1); });
    botaoPausa.addEventListener('click', function () { pausar(!pausado); });
    botaoSom.addEventListener('click', function () {
      comSom = !comSom;
      botaoSom.textContent = comSom ? 'Sem som' : 'Com trilha';
      decorrido = 0;
      if (comSom) som.tocar().catch(function (e) { avisar(e.message); }); else som.parar();
    });
    $('h-baixar').addEventListener('click', function (e) {
      const b = e.currentTarget;
      b.disabled = true;
      baixar(i).catch(function (er) { avisar(er.message); }).finally(function () { b.disabled = false; });
    });
    $('h-fechar').addEventListener('click', fechar);
    caixa.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') fechar();
      else if (e.key === 'ArrowRight') { if (i < cartoes.length - 1) mostrar(i + 1); }
      else if (e.key === 'ArrowLeft') mostrar(i - 1);
      else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); pausar(!pausado); }
      else if (e.key === 'Tab') {
        const focaveis = caixa.querySelectorAll('button');
        const primeiro = focaveis[0];
        const ultimoB = focaveis[focaveis.length - 1];
        if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimoB.focus(); }
        else if (!e.shiftKey && document.activeElement === ultimoB) { e.preventDefault(); primeiro.focus(); }
      }
    });
    return { abrir: abrir, fechar: fechar, atual: function () { return i; } };
  })();

  $('assistir').addEventListener('click', function () { historia.abrir(0, true); });
  $('assistir-mudo').addEventListener('click', function () { historia.abrir(0, false); });

  // ---------- Painel ----------
  const campoNome = $('nome');
  campoNome.value = estado.nome;
  campoNome.addEventListener('input', function () { estado.nome = campoNome.value; desenhar(); });
  $('repos').addEventListener('change', function (e) { estado.mostrarRepos = e.target.checked; desenhar(); });

  const seletor = $('mensagem');
  if (!dados.desesperadas.length) {
    $('bloco-mensagem').hidden = true;
  } else {
    dados.desesperadas.forEach(function (m, k) {
      const op = document.createElement('option');
      op.value = String(k);
      op.textContent = (m.msg.length > 48 ? m.msg.slice(0, 47) + '…' : m.msg) + '  (' + m.data.slice(8, 10) + '/' + m.data.slice(5, 7) + ')';
      seletor.appendChild(op);
    });
    const nenhuma = document.createElement('option');
    nenhuma.value = '-1';
    nenhuma.textContent = 'Não mostrar esse cartão';
    seletor.appendChild(nenhuma);
    seletor.addEventListener('change', function () { estado.mensagem = Number(seletor.value); desenhar(); });
  }

  // ---------- Versus ----------
  $('baixar-figurinha').addEventListener('click', function () {
    const resumo = Commitei.resumoPublico(dados, estado.nome);
    baixarBlob(new Blob([JSON.stringify(resumo, null, 2)], { type: 'application/json' }), 'commitei-figurinha-' + dados.ano + '.json');
    avisar('Figurinha baixada. Mande para quem você quer desafiar.');
  });
  $('carregar-figurinha').addEventListener('change', function (e) {
    const arquivo = e.target.files && e.target.files[0];
    if (!arquivo) return;
    if (arquivo.size > 20000) { avisar('Arquivo grande demais para ser uma figurinha.'); return; }
    const leitor = new FileReader();
    leitor.onload = function () {
      try {
        estado.amigo = Commitei.validarResumo(JSON.parse(String(leitor.result)));
        desenhar();
        $('versus-estado').textContent = 'Versus com ' + estado.amigo.nome + ' adicionado no fim.';
        historia.abrir(cartoes.length - 1, false);
      } catch (erro) {
        avisar(erro instanceof SyntaxError ? 'Esse arquivo não é JSON.' : erro.message);
      }
    };
    leitor.readAsText(arquivo);
    e.target.value = '';
  });
  if (estado.amigo) $('versus-estado').textContent = 'Versus com ' + estado.amigo.nome + ' adicionado no fim.';

  desenhar();
})();
