// ═══════════════════════════════════════════════════════════════
// 🎴 TELA DE SELEÇÃO DE PERFIL — carrossel de aparelhos + vestiário
// Só cuida do visual. Salvar, excluir e entrar continuam no main.js.
// ═══════════════════════════════════════════════════════════════
window.PerfilUI = (function () {
    'use strict';

    // A ordem é a mesma do ipodColorIndex já salvo nos perfis
    // [nome, destaque, claro, escuro, texto, textura]
    const MODELOS = [
        ['Alumínio', '#9fc4ff', '#f1f3f6', '#969fac', '#333a45', 'repeating-linear-gradient(90deg,#fff3 0 1px,#0000 1px 3px)'],
        ['Cápsula', '#7fe3ff', '#ffffff', '#d6d9e2', '#3c4250', 'radial-gradient(circle at 25% 12%,#fff 0,#0000 45%)'],
        ['Tático', '#ff4d5e', '#474b55', '#0b0c10', '#e8e9ee', 'repeating-linear-gradient(45deg,#fff1 0 3px,#0000 3px 6px),repeating-linear-gradient(-45deg,#0005 0 3px,#0000 3px 6px)'],
        ['Flip', '#ff8fd0', '#ffd9ee', '#c9628f', '#4d1530', 'conic-gradient(from 40deg at 30% 20%,#fff4,#0000 25%,#fff3 50%,#0000 75%,#fff4)'],
        ['Gama', '#7dff5a', '#6f9b52', '#14300f', '#eaffdf', 'radial-gradient(#9dff6a33 1.5px,#0000 2px) 0 0/11px 11px'],
        ['Tesserato', '#35d6ff', '#5b8fe8', '#0d1c52', '#e6f1ff', 'linear-gradient(60deg,#7ff0ff33 12%,#0000 12% 50%,#7ff0ff22 50% 62%,#0000 62%) 0 0/34px 58px'],
        ['Relicário', '#ffd45a', '#ffeaa0', '#96660c', '#3b2700', 'repeating-radial-gradient(circle at 50% 0,#fff4 0 2px,#0000 2px 9px)']
    ];
    const NOMES = ['Cable', 'Cérebro', 'Ciclope', 'Deadpool', 'Doutor Destino', 'Howard', 'Jeff', 'Jubileu', 'Khonshu',
        'Professor X', 'Caveira Vermelha', 'Rocket e Groot', 'Star-Lord', 'Ozymandias', 'Homem-Coisa'];
    const GRUPOS = { 'Todos': null, 'X-Men': [1, 2, 3, 8, 10], 'Vilões': [5, 11, 14], 'Cósmicos': [12, 13], 'Outros': [4, 6, 7, 9, 15] };
    const AVATAR_MAX = 50;

    const $ = id => document.getElementById(id);
    const el = (tag, cls, texto) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (texto != null) e.textContent = texto;
        return e;
    };
    const avatarUrl = n => `./avatar/avatar${n}.png`;

    let cartoes = [], foco = 0, idEmFoco = null, aoTrocarCor = () => {};
    let somLigado = true, audio, animacao = null;

    function bip(freq = 660, dur = 0.05) {
        if (!somLigado) return;
        try {
            audio = audio || new AudioContext();
            const o = audio.createOscillator(), g = audio.createGain();
            o.type = 'triangle';
            o.frequency.value = freq;
            g.gain.setValueAtTime(0.06, audio.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
            o.connect(g).connect(audio.destination);
            o.start();
            o.stop(audio.currentTime + dur);
        } catch (e) { /* sem áudio, segue o jogo */ }
    }

    const patente = n => n >= 20 ? 'Lenda' : n >= 10 ? 'Vingador' : n >= 5 ? 'Agente' : 'Recruta';
    const telaVisivel = () => $('profileScreen') && !$('profileScreen').classList.contains('hidden-screen');

    // ── Um aparelho ────────────────────────────────────────────
    function aparelho(d) {
        const caixa = el('section', 'pf-item');
        caixa.innerHTML = `<div class="pf-player"><span class="pf-extra"></span>
            <div class="pf-tela"><div class="pf-topo"><span></span><span class="pf-bat"><i></i></span></div>
              <div class="pf-visor"></div><div class="pf-pontos"><i></i><i></i><i></i></div></div>
            <div class="pf-roda">
              <button type="button" class="pf-menu profile-card-edit" title="Editar"><span>MENU</span></button>
              <button type="button" class="pf-ant" title="Tela anterior"><span>◀◀</span></button>
              <button type="button" class="pf-play profile-card-enter" title="Entrar"><span>▶</span></button>
              <button type="button" class="pf-prox" title="Próxima tela"><span>▶▶</span></button>
              <button type="button" class="pf-del profile-card-delete" title="Excluir"><span>✕</span></button>
            </div><div class="pf-modelo"></div></div><div class="pf-cores"></div>`;
        caixa.querySelector('.pf-topo span').textContent = d.nome;
        caixa.querySelectorAll('.pf-roda button').forEach(b => (b.dataset.id = d.id || ''));
        pintar(caixa, d);
        pagina(caixa, d);
        return caixa;
    }

    function pintar(caixa, d) {
        const [nome, ac, c1, c2, tx, textura] = MODELOS[d.cor];
        const pl = caixa.querySelector('.pf-player');
        pl.className = 'pf-player pf-m' + d.cor;
        const vars = { '--ac': ac, '--c1': c1, '--c2': c2, '--tx': tx, '--textura': textura };
        Object.entries(vars).forEach(([k, v]) => pl.style.setProperty(k, v));
        caixa.querySelector('.pf-modelo').textContent = 'Conquest · ' + nome;
        caixa.querySelectorAll('.pf-cores button').forEach((b, i) => b.setAttribute('aria-pressed', i === d.cor));
    }

    function pagina(caixa, d) {
        const v = caixa.querySelector('.pf-visor'), n = d.pag || 0;
        if (n === 0) {
            v.innerHTML = `<div class="pf-pagina"><img class="pf-avatar" alt=""><div class="pf-patente">${patente(d.nivel)}</div>
                <div class="pf-nivel"><span>Nível ${d.nivel}</span><b>${d.pct}%</b></div><div class="pf-xp"><i style="width:${d.pct}%"></i></div>
                <dl><dt>Acesso</dt><dd>${d.acesso}</dd><dt>Tempo</dt><dd>${d.tempo}</dd></dl></div>`;
            const img = v.querySelector('img');
            img.onerror = () => (img.style.visibility = 'hidden');
            img.src = avatarUrl(d.avatar);
        } else if (n === 1) {
            v.innerHTML = `<div class="pf-pagina"><div class="pf-anel" style="--p:${d.pct}%"><div><small>NÍVEL</small><b>${d.nivel}</b><small>${d.pct}%</small></div></div>
                <dl><dt>Patente</dt><dd>${patente(d.nivel)}</dd><dt>Tempo em campo</dt><dd>${d.tempo}</dd><dt>Último acesso</dt><dd>${d.acesso}</dd></dl></div>`;
        } else {
            const lista = [['🎖️', 'Primeira missão', 'Jogar pela primeira vez', d.minutos > 0],
                ['⏱️', 'Veterano', '2 horas em campo', d.minutos >= 120],
                ['🏆', 'Elite', 'Chegar ao nível 10', d.nivel >= 10],
                ['👑', 'Lenda', 'Chegar ao nível 20', d.nivel >= 20]];
            v.innerHTML = '<div class="pf-pagina">' + lista.map(([i, t, desc, ok]) =>
                `<div class="pf-medalha ${ok ? '' : 'pf-fechada'}"><em>${ok ? i : '🔒'}</em><span><b>${t}</b>${desc}</span></div>`).join('') + '</div>';
        }
        caixa.querySelectorAll('.pf-pontos i').forEach((p, i) => p.classList.toggle('on', i === n));
    }

    function virar(caixa, d, passo) {
        d.pag = ((d.pag || 0) + passo + 3) % 3;
        bip(passo > 0 ? 780 : 620);
        pagina(caixa, d);
    }

    // ── Carrossel ──────────────────────────────────────────────
    function posicionar() {
        $('pfPalco').style.zoom = Math.max(0.6, Math.min(1, (window.innerHeight - 215) / 650));
        const passo = Math.min(270, window.innerWidth * 0.36);
        cartoes.forEach((c, i) => {
            const d = i - foco, a = Math.abs(d);
            c.caixa.classList.toggle('pf-foco', d === 0);
            Object.assign(c.caixa.style, {
                transform: `translateX(${d * passo}px) translateZ(${-a * 170}px) rotateY(${-Math.sign(d) * 32}deg)`,
                opacity: a > 2 ? 0 : 1 - a * 0.22,
                filter: a ? `brightness(${1 - a * 0.25}) saturate(.7)` : '',
                zIndex: 100 - a,
                visibility: a > 2 ? 'hidden' : ''
            });
            c.caixa.querySelectorAll('button').forEach(b => (b.tabIndex = d ? -1 : 0));
        });
        idEmFoco = cartoes[foco] ? cartoes[foco].d.id : null;
        $('pfEsq').hidden = $('pfDir').hidden = cartoes.length < 2;
    }

    function girar(passo) {
        if (!cartoes.length) return;
        foco = (foco + passo + cartoes.length) % cartoes.length;
        bip(440);
        posicionar();
    }

    // Desenha todos os perfis. `trocarCor(id, cor)` salva a escolha.
    function render(grid, dados, trocarCor) {
        aoTrocarCor = trocarCor;
        const antes = dados.findIndex(d => d.id === idEmFoco);
        foco = antes >= 0 ? antes : 0;
        cartoes = dados.map((d, i) => {
            const caixa = aparelho(d);
            MODELOS.forEach((m, cor) => {
                const b = el('button');
                b.type = 'button';
                b.title = m[0];
                b.setAttribute('aria-label', m[0]);
                b.setAttribute('aria-pressed', cor === d.cor);
                b.style.background = `linear-gradient(135deg,${m[2]},${m[1]})`;
                b.onclick = () => { d.cor = cor; bip(900); pintar(caixa, d); aoTrocarCor(d.id, cor); };
                caixa.querySelector('.pf-cores').append(b);
            });
            caixa.addEventListener('click', () => { if (foco !== i) girar(i - foco); });
            caixa.querySelector('.pf-ant').onclick = () => virar(caixa, d, -1);
            caixa.querySelector('.pf-prox').onclick = () => virar(caixa, d, 1);
            caixa.querySelector('.pf-player').addEventListener('wheel', e => {
                if (foco !== i) return;
                e.preventDefault();
                virar(caixa, d, Math.sign(e.deltaY) || 1);
            }, { passive: false });
            return { caixa, d };
        });
        grid.replaceChildren(...cartoes.map(c => c.caixa));
        if (!cartoes.length) grid.append(el('p', 'pf-vazio', 'Nenhum perfil ainda. Crie o primeiro herói!'));
        posicionar();
        // a tela pode ainda estar escondida neste instante
        requestAnimationFrame(particulas);
    }

    // ── Partículas do fundo (só rodam com a tela aberta) ───────
    const pontos = Array.from({ length: 60 }, () => ({
        x: Math.random(), y: Math.random(), r: Math.random() * 2 + 0.5, v: Math.random() * 0.0009 + 0.0002
    }));
    function particulas() {
        if (animacao) return;
        const cv = $('pfFundo');
        const cx = cv.getContext('2d');
        (function quadro() {
            if (!telaVisivel()) { animacao = null; return; }
            if (cv.width !== window.innerWidth || cv.height !== window.innerHeight) {
                cv.width = window.innerWidth;
                cv.height = window.innerHeight;
            }
            cx.clearRect(0, 0, cv.width, cv.height);
            cx.fillStyle = cartoes[foco] ? MODELOS[cartoes[foco].d.cor][1] : '#d4a82c';
            pontos.forEach(q => {
                q.y -= q.v;
                if (q.y < 0) q.y = 1;
                cx.globalAlpha = 0.15 + q.y * 0.5;
                cx.beginPath();
                cx.arc(q.x * cv.width, q.y * cv.height, q.r, 0, 7);
                cx.fill();
            });
            animacao = requestAnimationFrame(quadro);
        })();
    }

    // ── Animação de entrada ────────────────────────────────────
    function entrar(id) {
        const c = cartoes.find(c => c.d.id === id);
        const boot = $('pfBoot');
        if (!c || !boot) return;
        bip(520, 0.15);
        setTimeout(() => bip(1040, 0.25), 140);
        boot.style.setProperty('--ac', MODELOS[c.d.cor][1]);
        boot.querySelector('img').src = avatarUrl(c.d.avatar);
        boot.querySelector('h2').textContent = 'Bem-vindo, ' + c.d.nome;
        boot.classList.add('on');
        setTimeout(() => boot.classList.remove('on'), 2200);
    }

    // ── Vestiário (editar / criar) ─────────────────────────────
    let rascunho = null, montado = false;

    function previa() {
        if (!rascunho) return;
        rascunho.nome = $('profileNameInput').value.trim() || 'Novo agente';
        $('pfPrevia').replaceChildren(aparelho({ ...rascunho, id: '' }));
        $('pfCaixaPrevia').style.setProperty('--ac', MODELOS[rascunho.cor][1]);
        [...$('pfModelos').children].forEach((b, i) => b.setAttribute('aria-pressed', i === rascunho.cor));
        [...$('profileAvatarPicker').children].forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.n) === rascunho.avatar));
    }

    function filtrar(aba, ids) {
        [...$('pfAbas').children].forEach(x => x.setAttribute('aria-pressed', x === aba));
        [...$('profileAvatarPicker').children].forEach(a => (a.hidden = !!ids && !ids.includes(Number(a.dataset.n))));
    }

    function montarVestiario() {
        if (montado) return;
        montado = true;
        const lista = $('profileAvatarPicker');
        for (let n = 1; n <= AVATAR_MAX; n++) {
            const b = el('button');
            b.type = 'button';
            b.dataset.n = n;
            const img = el('img');
            img.alt = '';
            img.onerror = () => b.remove();        // avatar não existe: some a opção
            img.src = avatarUrl(n);
            b.append(img, el('span', null, NOMES[n - 1] || 'Avatar ' + n));
            b.onclick = () => { rascunho.avatar = n; bip(700); previa(); };
            lista.append(b);
        }
        Object.entries(GRUPOS).forEach(([nome, ids]) => {
            const b = el('button', null, nome);
            b.type = 'button';
            b.onclick = () => { filtrar(b, ids); bip(500); };
            $('pfAbas').append(b);
        });
        MODELOS.forEach((m, i) => {
            const b = el('button');
            b.type = 'button';
            const icone = el('i', 'pf-s' + i);
            icone.style.background = `linear-gradient(150deg,${m[2]},${m[3]})`;
            b.append(icone, el('span', null, m[0]));
            b.onclick = () => { rascunho.cor = i; bip(900); previa(); };
            $('pfModelos').append(b);
        });
        $('pfSortear').onclick = () => {
            const opcoes = [...$('profileAvatarPicker').children];
            rascunho.avatar = Number(opcoes[Math.random() * opcoes.length | 0].dataset.n);
            rascunho.cor = Math.random() * MODELOS.length | 0;
            filtrar($('pfAbas').firstChild, null);
            bip(1100, 0.12);
            previa();
        };
    }

    function abrirVestiario(dados) {
        montarVestiario();
        rascunho = { ...dados, pag: 0 };
        filtrar($('pfAbas').firstChild, null);
        previa();
    }

    // ── Controles gerais da tela ───────────────────────────────
    function ligar() {
        $('pfEsq').onclick = () => girar(-1);
        $('pfDir').onclick = () => girar(1);
        $('pfSom').onclick = () => {
            somLigado = !somLigado;
            $('pfSom').textContent = somLigado ? '🔊 Som' : '🔇 Mudo';
        };
        window.addEventListener('keydown', e => {
            if (!telaVisivel() || e.target !== document.body) return;
            if (e.key === 'ArrowLeft') girar(-1);
            else if (e.key === 'ArrowRight') girar(1);
            else if (e.key === 'Enter') cartoes[foco]?.caixa.querySelector('.pf-play').click();
        });
        window.addEventListener('resize', () => { if (telaVisivel()) posicionar(); });
    }
    ligar();

    return {
        render, entrar, abrirVestiario, previa,
        escolha: () => ({ avatarIndex: rascunho.avatar, cor: rascunho.cor })
    };
})();
