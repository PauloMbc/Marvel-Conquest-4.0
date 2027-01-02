// ═══════════════════════════════════════════════════════════════
// 🎬 TELA DE ABERTURA + "COMO JOGAR" (motion narrado)
// Narração: se existir ./sounds/intro/cena1.mp3 … cena6.mp3, toca o
// seu áudio gravado. Senão, usa a voz em português do navegador.
// ═══════════════════════════════════════════════════════════════
(function () {
    'use strict';
    const tela = document.getElementById('openingScreen');
    if (!tela) return;
    const $ = id => document.getElementById(id);
    const img = n => `./assets_img/${n}`;
    const ficha = (arq, x, y, extra = '') =>
        `<img class="ab-ficha ${extra}" src="${img(arq)}" alt="" style="--x:${x}%;--y:${y}%">`;
    const caminho = '<svg class="ab-caminho" viewBox="0 0 100 56" preserveAspectRatio="none"><path d="M-4 42 H22 V14 H50 V42 H76 V26 H96"/></svg>';
    const base = '<div class="ab-base" style="--x:93%;--y:46%">🏛️</div>';
    const marcha = (arq, atraso) => `<img class="ab-ficha ab-vilao ab-anda" src="${img(arq)}" alt="" style="animation-delay:${atraso}s">`;

    // Roteiro tirado do tutorial do jogo
    const CENAS = [
        {
            titulo: 'A ameaça se aproxima',
            fala: 'Uma força sombria emergiu das profundezas do multiverso. Hordas de vilões marcham, e a sua base é o último refúgio. O destino do universo está em suas mãos.',
            palco: () => `<div class="ab-portal"></div>${ficha('Infinity_Ultron.jpg', 50, 46, 'ab-chefe')}
                ${ficha('Loki.jpg', 20, 62, 'ab-vilao ab-surge')}${ficha('Leader.webp', 80, 62, 'ab-vilao ab-surge')}
                ${ficha('Abomination.webp', 33, 30, 'ab-vilao ab-surge')}${ficha('MadThinker.webp', 67, 30, 'ab-vilao ab-surge')}`
        },
        {
            titulo: 'Defenda a base',
            fala: 'Não deixe nenhum vilão passar. Os inimigos seguem um caminho fixo até a sua base, e cada um que chegar causa dano. Se a vida da base chegar a zero, é fim de jogo.',
            palco: () => `${caminho}${marcha('Loki.jpg', 0)}${marcha('Abomination.webp', 1.4)}${marcha('Leader.webp', 2.8)}${base}
                <div class="ab-vida"><span>❤️ Vida da base</span><i class="ab-cai"></i></div>`
        },
        {
            titulo: 'Recrute seus campeões',
            fala: 'Clique no mapa, ao lado do caminho, e escolha um campeão. Cada herói custa dinheiro e tem habilidades únicas. Dica: posicione perto das curvas, para atacar por mais tempo.',
            palco: () => `${caminho}
                <div class="ab-loja"><img src="${img('Iron_Man.webp')}" alt=""><img src="${img('Thor.jpg')}" alt=""><img src="${img('Captain_America.jpg')}" alt=""></div>
                <div class="ab-alcance" style="--x:37%;--y:44%"></div>${ficha('Iron_Man.webp', 37, 44, 'ab-posto')}
                <div class="ab-mao">👆</div><div class="ab-dinheiro">💰 <b>500</b></div>${base}`,
            entrar: p => { const t = setTimeout(() => { p.querySelector('.ab-dinheiro b').textContent = '200'; }, 2600); return () => clearTimeout(t); }
        },
        {
            titulo: 'Evolua e domine',
            fala: 'Clique em um campeão no mapa para fazer o upgrade. Ele ganha mais dano, maior alcance e ataques mais rápidos. Campeões evoluídos desbloqueiam poderes devastadores.',
            palco: () => `<div class="ab-alcance ab-cresce" style="--x:50%;--y:52%"></div>${ficha('Thor.jpg', 50, 52, 'ab-evolui')}
                <div class="ab-selo" style="--x:22%;--y:30%">⬆️ Dano</div><div class="ab-selo" style="--x:78%;--y:30%;animation-delay:1.2s">🎯 Alcance</div>
                <div class="ab-selo" style="--x:22%;--y:74%;animation-delay:2.4s">⚡ Velocidade</div><div class="ab-selo" style="--x:78%;--y:74%;animation-delay:3.6s">🔥 Poder especial</div>`
        },
        {
            titulo: 'Combine e adapte-se',
            fala: 'Use heróis diferentes juntos para criar sinergias poderosas. Cada onda é mais forte que a anterior, então ajuste a sua estratégia.',
            palco: () => `${caminho}${marcha('Loki.jpg', 0)}${marcha('MadThinker.webp', .7)}${marcha('Leader.webp', 1.4)}${marcha('Abomination.webp', 2.1)}
                ${ficha('Iron_Man.webp', 36, 44)}${ficha('Scarlet_Witch.jpg', 63, 58)}${ficha('Captain_America.jpg', 63, 44)}
                <svg class="ab-raios" viewBox="0 0 100 56" preserveAspectRatio="none"><path d="M36 25 L63 33 L63 25 Z"/></svg>
                <div class="ab-selo ab-grande" style="--x:50%;--y:12%">🔥 TEAM UP!</div>${base}`
        },
        {
            titulo: 'O multiverso conta com você',
            fala: 'Sobreviva a todas as ondas, ganhe baús com novos campeões e itens, e torne-se lendário. Cada decisão importa. Boa sorte, herói!',
            palco: () => `<div class="ab-portal ab-ouro"></div>
                ${ficha('Captain_America.jpg', 50, 44, 'ab-chefe')}${ficha('Iron_Man.webp', 30, 52, 'ab-surge')}${ficha('Thor.jpg', 70, 52, 'ab-surge')}
                ${ficha('Captain_Marvel.jpg', 15, 62, 'ab-surge')}${ficha('Scarlet_Witch.jpg', 85, 62, 'ab-surge')}
                <div class="ab-selo ab-grande" style="--x:50%;--y:84%">🏆 SEJA LENDÁRIO</div>`
        }
    ];

    // ── Elementos novos da tela de abertura ────────────────────
    const HEROIS = ['Iron_Man.webp', 'Thor.jpg', 'Captain_America.jpg', 'Scarlet_Witch.jpg', 'Captain_Marvel.jpg', 'Noturno.jpg', 'Loki.jpg', 'Gwenpool.webp', 'black_widow.webp', 'pantera_negra.jpg'];
    const fita = HEROIS.map(h => `<img src="${img(h)}" alt="">`).join('');
    const conteudo = tela.querySelector('.opening-content');
    tela.classList.add('ab-tela');
    tela.insertAdjacentHTML('afterbegin', '<canvas id="abFundo"></canvas><div class="ab-brilho"></div>');
    conteudo.insertAdjacentHTML('afterbegin', '<div class="ab-marca"><h1>MARVEL<span>CONQUEST</span></h1><p>Defenda o multiverso</p></div>');
    conteudo.insertAdjacentHTML('beforeend', `<button type="button" id="abComoJogar" class="ab-botao">🎬 Como jogar</button>
        <ul class="ab-numeros"><li><b>27</b>campeões</li><li><b>∞</b>ondas de vilões</li><li><b>🎮</b>teclado e controle</li></ul>`);
    tela.insertAdjacentHTML('beforeend', `<div class="ab-fita" aria-hidden="true"><div>${fita}${fita}</div></div>`);

    document.body.insertAdjacentHTML('beforeend', `<div id="abFilme" role="dialog" aria-label="Como jogar" hidden>
        <div class="ab-quadro">
            <header><h2 id="abTitulo"></h2><button type="button" id="abFechar" aria-label="Fechar">✕</button></header>
            <div id="abPalco"></div>
            <p id="abLegenda" aria-live="polite"></p>
            <div id="abBarra"></div>
            <footer>
                <button type="button" id="abVoltar">⏮ Anterior</button><button type="button" id="abPausa">⏸ Pausar</button>
                <button type="button" id="abProxima">Próxima ⏭</button><button type="button" id="abVoz">🔊 Narração</button>
                <button type="button" id="abJogar" class="ab-jogar">▶ Jogar agora</button>
            </footer>
        </div></div>`);

    // ── Som: música, narração gravada ou voz do navegador ──────
    let musica = null, gravado = null, comVoz = true;

    function tocarMusica() {
        musica = musica || new Audio('./sounds/menu/main_theme.mp3');
        musica.loop = true;
        musica.volume = 0.14;
        musica.play().catch(() => {});
    }

    function vozPt() {
        const vozes = speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang));
        return vozes.find(v => /br/i.test(v.lang) && /natural|google|online/i.test(v.name))
            || vozes.find(v => /br/i.test(v.lang)) || vozes[0];
    }

    function calar() {
        if (gravado) { gravado.onended = gravado.onerror = null; gravado.pause(); gravado = null; }
        if (window.speechSynthesis) speechSynthesis.cancel();
    }

    // ── Reprodução ─────────────────────────────────────────────
    let atual = 0, pausado = false, relogio = null, sessao = 0, limpar = null;
    let resta = 0, inicio = 0, terminou = { fala: false, tempo: false };

    const tempoDaCena = c => Math.max(7000, c.fala.length * 68);

    function avancar(minha) {
        if (minha !== sessao || pausado || !terminou.fala || !terminou.tempo) return;
        if (atual < CENAS.length - 1) mostrar(atual + 1);
        else { $('abPausa').textContent = '↺ Ver de novo'; pausado = true; }
    }

    function narrar(minha) {
        calar();
        const fim = () => { if (minha !== sessao) return; terminou.fala = true; avancar(minha); };
        if (!comVoz) return fim();
        const sintetizar = () => {
            if (minha !== sessao) return;
            if (!window.speechSynthesis) return fim();
            // frases curtas: o navegador corta falas muito longas
            const frases = CENAS[atual].fala.match(/[^.!?]+[.!?]+/g) || [CENAS[atual].fala];
            frases.forEach((f, i) => {
                const u = new SpeechSynthesisUtterance(f.trim());
                u.lang = 'pt-BR';
                const v = vozPt();
                if (v) u.voice = v;
                u.rate = 1.02;
                if (i === frases.length - 1) u.onend = u.onerror = fim;
                speechSynthesis.speak(u);
            });
            // segurança: se a voz não responder, o filme segue
            setTimeout(() => { if (minha === sessao && !pausado && !speechSynthesis.speaking) fim(); }, tempoDaCena(CENAS[atual]));
        };
        gravado = new Audio(`./sounds/intro/cena${atual + 1}.mp3`);
        gravado.onended = fim;
        gravado.onerror = () => { gravado = null; sintetizar(); };
        gravado.play().then(() => {}).catch(e => { if (e.name === 'NotAllowedError') { gravado = null; sintetizar(); } });
    }

    function contar(minha) {
        clearTimeout(relogio);
        inicio = Date.now();
        relogio = setTimeout(() => { terminou.tempo = true; avancar(minha); }, resta);
    }

    function mostrar(n) {
        atual = (n + CENAS.length) % CENAS.length;
        const c = CENAS[atual], minha = ++sessao;
        pausado = false;
        terminou = { fala: false, tempo: false };
        if (limpar) limpar();
        const palco = $('abPalco');
        palco.classList.remove('ab-pausado');
        palco.innerHTML = c.palco();
        limpar = c.entrar ? c.entrar(palco) : null;
        $('abTitulo').textContent = c.titulo;
        $('abLegenda').textContent = c.fala;
        $('abPausa').textContent = '⏸ Pausar';
        [...$('abBarra').children].forEach((b, i) => {
            b.className = i < atual ? 'feito' : i === atual ? 'agora' : '';
            b.style.setProperty('--t', tempoDaCena(c) + 'ms');
        });
        resta = tempoDaCena(c);
        contar(minha);
        narrar(minha);
    }

    function pausar() {
        if (pausado && atual === CENAS.length - 1 && terminou.tempo && terminou.fala) return mostrar(0);
        pausado = !pausado;
        $('abPalco').classList.toggle('ab-pausado', pausado);
        $('abBarra').classList.toggle('ab-pausado', pausado);
        $('abPausa').textContent = pausado ? '▶ Continuar' : '⏸ Pausar';
        if (pausado) {
            clearTimeout(relogio);
            resta -= Date.now() - inicio;
            gravado?.pause();
            window.speechSynthesis?.pause();
            musica?.pause();
        } else {
            tocarMusica();
            gravado?.play().catch(() => {});
            window.speechSynthesis?.resume();
            if (!terminou.tempo) contar(sessao);
            avancar(sessao);
        }
    }

    function abrir() {
        $('abFilme').hidden = false;
        tocarMusica();
        mostrar(0);
        $('abPausa').focus();
    }

    function fechar() {
        sessao++;
        clearTimeout(relogio);
        calar();
        if (limpar) limpar();
        musica?.pause();
        if (musica) musica.currentTime = 0;
        $('abFilme').hidden = true;
        $('abPalco').innerHTML = '';
    }

    CENAS.forEach((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.title = c.titulo;
        b.onclick = () => mostrar(i);
        $('abBarra').append(b);
    });
    $('abComoJogar').onclick = abrir;
    $('abFechar').onclick = fechar;
    $('abPausa').onclick = pausar;
    $('abVoltar').onclick = () => mostrar(atual - 1);
    $('abProxima').onclick = () => mostrar(atual + 1);
    $('abVoz').onclick = () => {
        comVoz = !comVoz;
        $('abVoz').textContent = comVoz ? '🔊 Narração' : '🔇 Sem narração';
        narrar(sessao);
    };
    $('abJogar').onclick = () => { fechar(); $('openingStartBtn').click(); };
    window.addEventListener('keydown', e => {
        if ($('abFilme').hidden) return;
        if (e.key === 'Escape') fechar();
        else if (e.key === 'ArrowRight') mostrar(atual + 1);
        else if (e.key === 'ArrowLeft') mostrar(atual - 1);
    });

    // ── Faíscas do fundo (só com a abertura visível) ───────────
    const cv = $('abFundo'), cx = cv.getContext('2d');
    const faiscas = Array.from({ length: 55 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .6, v: Math.random() * .0016 + .0004 }));
    let rodando = false;
    function quadro() {
        if (tela.classList.contains('hidden-screen')) { rodando = false; return; }
        if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
        cx.clearRect(0, 0, cv.width, cv.height);
        faiscas.forEach((f, i) => {
            f.y -= f.v;
            if (f.y < 0) f.y = 1;
            cx.globalAlpha = f.y * .8;
            cx.fillStyle = i % 3 ? '#ffb13d' : '#ff3b30';
            cx.beginPath();
            cx.arc(f.x * cv.width, f.y * cv.height, f.r, 0, 7);
            cx.fill();
        });
        requestAnimationFrame(quadro);
    }
    new MutationObserver(() => {
        if (tela.classList.contains('hidden-screen')) fechar();
        else if (!rodando) { rodando = true; quadro(); }
    }).observe(tela, { attributes: true, attributeFilter: ['class'] });
    rodando = true;
    quadro();
})();
