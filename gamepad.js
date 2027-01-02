// ═══════════════════════════════════════════════════════════════
// 🎮 SUPORTE A CONTROLE (Xbox / PlayStation / genérico)
// O controle move um cursor na tela e dispara os mesmos eventos do
// mouse e do teclado, então o resto do jogo não precisa mudar.
// ═══════════════════════════════════════════════════════════════
(function () {
    'use strict';

    const VELOCIDADE = 900;   // pixels por segundo (cursor no máximo)
    const ZONA_MORTA = 0.18;  // ignora folga do analógico

    // Posição dos botões no layout padrão (nomes do Xbox)
    const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7,
                  SELECT: 8, START: 9, L3: 10, R3: 11,
                  CIMA: 12, BAIXO: 13, ESQ: 14, DIR: 15 };

    // Botões que viram teclas do jogo
    const TECLAS = {
        [BTN.X]: '1', [BTN.Y]: '2', [BTN.RB]: '3',   // habilidades
        [BTN.LT]: '5', [BTN.RT]: '4',                // comandante / team up
        [BTN.START]: 'p',                            // pausar / começar
        [BTN.L3]: 'i',                               // ficha do herói
        [BTN.R3]: 'v'                                // vender (apertar 2x)
    };

    let x = window.innerWidth / 2, y = window.innerHeight / 2;
    let ativo = false, antes = [], ultimoTempo = 0;
    let alvo = null;          // elemento sob o cursor
    let arrasto = null;       // { origem, dados }
    let repeteEm = 0;         // repetição do direcional
    let ultimoX = -1, ultimoY = -1, revisarEm = 0;

    // ── Cursor e aviso ─────────────────────────────────────────
    const cursor = document.createElement('div');
    cursor.style.cssText = 'position:fixed;left:0;top:0;width:26px;height:26px;margin:-13px 0 0 -13px;' +
        'border:3px solid #ffd400;border-radius:50%;box-shadow:0 0 0 2px #000,0 0 12px #ffd400;' +
        'pointer-events:none;z-index:2147483647;display:none;';
    const destaque = document.createElement('div');
    destaque.style.cssText = 'position:fixed;border:2px solid #ffd400;border-radius:6px;' +
        'pointer-events:none;z-index:2147483646;display:none;';
    const aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#000d;' +
        'color:#fff;font:14px sans-serif;padding:8px 16px;border:1px solid #ffd400;border-radius:8px;' +
        'pointer-events:none;z-index:2147483647;display:none;';
    // Campo escondido usado para enviar teclas: o player de música ignora
    // teclas vindas de um <input>, evitando trocar de faixa sem querer.
    const emissorTeclas = document.createElement('input');
    emissorTeclas.type = 'hidden';
    document.body.append(destaque, cursor, aviso, emissorTeclas);

    let avisoTimer;
    function avisar(texto) {
        aviso.textContent = texto;
        aviso.style.display = 'block';
        clearTimeout(avisoTimer);
        avisoTimer = setTimeout(() => (aviso.style.display = 'none'), 4000);
    }

    // ── Efeitos de mouse em cima (:hover) ──────────────────────
    // O navegador só liga o :hover com o mouse de verdade. Aqui cada
    // regra :hover do CSS ganha uma cópia que o controle consegue ligar.
    const copiadas = new WeakSet();
    let comHover = [];

    function copiarHover(grupo) {            // folha de estilo ou @media
        let regras;
        try { regras = grupo.cssRules; } catch (e) { return; }   // CSS de outro site
        for (let i = regras.length - 1; i >= 0; i--) {
            const r = regras[i];
            if (copiadas.has(r)) continue;
            copiadas.add(r);
            if (r.selectorText && r.selectorText.includes(':hover')) {
                const copia = r.cssText.replace(r.selectorText,
                    r.selectorText.replace(/:hover/g, '.gp-hover'));
                try {
                    grupo.insertRule(copia, i + 1);
                    copiadas.add(regras[i + 1]);
                } catch (e) { /* seletor que o navegador não aceita */ }
            } else if (r.cssRules) copiarHover(r);
        }
    }

    function marcarHover(lista) {
        comHover.filter(e => !lista.includes(e)).forEach(e => e.classList.remove('gp-hover'));
        lista.forEach(e => e.classList.contains('gp-hover') || e.classList.add('gp-hover'));
        comHover = lista;
    }

    function ativar(sim) {
        ativo = sim;
        cursor.style.display = sim ? 'block' : 'none';
        if (sim) [...document.styleSheets].forEach(copiarHover);
        else {
            destaque.style.display = 'none';
            marcarHover([]);
            // avisa os efeitos animados que o cursor saiu, para pararem
            cadeia(alvo).forEach(e => mouse(e, 'mouseleave'));
            alvo = null;
        }
    }

    // ── Eventos simulados ──────────────────────────────────────
    function mouse(el, tipo, extra) {
        const sobe = tipo !== 'mouseenter' && tipo !== 'mouseleave';
        el.dispatchEvent(new MouseEvent(tipo, Object.assign(
            { bubbles: sobe, cancelable: true, view: window, clientX: x, clientY: y }, extra)));
    }

    function drag(el, tipo) {
        el.dispatchEvent(new DragEvent(tipo,
            { bubbles: true, cancelable: true, clientX: x, clientY: y, dataTransfer: arrasto.dados }));
    }

    function tecla(key) {
        emissorTeclas.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    }

    function cadeia(el) {
        const lista = [];
        for (; el && el.nodeType === 1; el = el.parentElement) lista.push(el);
        return lista;
    }

    // Atualiza o que está sob o cursor (hover, mira no mapa, arrasto)
    function moverPara() {
        cursor.style.transform = `translate(${x}px, ${y}px)`;
        const novo = document.elementFromPoint(x, y);
        if (novo !== alvo) {
            const velhos = cadeia(alvo), novos = cadeia(novo);
            if (alvo) {
                mouse(alvo, 'mouseout', { relatedTarget: novo });
                velhos.filter(e => !novos.includes(e)).forEach(e => mouse(e, 'mouseleave'));
                if (arrasto) drag(alvo, 'dragleave');
            }
            if (novo) {
                mouse(novo, 'mouseover', { relatedTarget: alvo });
                novos.filter(e => !velhos.includes(e)).reverse().forEach(e => mouse(e, 'mouseenter'));
                if (arrasto) drag(novo, 'dragenter');
            }
            alvo = novo;
        }
        marcarHover(cadeia(alvo));
        if (alvo) {
            mouse(alvo, 'mousemove');
            if (arrasto) drag(alvo, 'dragover');
        }
        const c = alvo && clicavel(alvo);
        if (c) {
            const r = c.getBoundingClientRect();
            Object.assign(destaque.style, { display: 'block', left: r.left - 3 + 'px',
                top: r.top - 3 + 'px', width: r.width + 2 + 'px', height: r.height + 2 + 'px' });
        } else destaque.style.display = 'none';
    }

    // ── Botão A: clicar, ou pegar e soltar campeões/itens ──────
    function clicar(el) {
        mouse(el, 'mousedown');
        mouse(el, 'mouseup');
        mouse(el, 'click');
    }

    function botaoA() {
        if (!alvo) return;
        if (arrasto) {
            const { origem } = arrasto;
            const mesmoLugar = origem.contains(alvo);
            if (!mesmoLugar) drag(alvo, 'drop');
            drag(origem, 'dragend');
            arrasto = null;
            cursor.style.background = '';
            if (mesmoLugar) clicar(origem);
            return;
        }
        const arrastavel = alvo.closest('[draggable="true"]');
        if (arrastavel) {
            arrasto = { origem: arrastavel, dados: new DataTransfer() };
            drag(arrastavel, 'dragstart');
            cursor.style.background = '#ffd40088';
            avisar('Leve até o lugar e aperte A para soltar (B cancela)');
            return;
        }
        if (alvo.tagName === 'SELECT') {            // passa para a próxima opção
            alvo.selectedIndex = (alvo.selectedIndex + 1) % alvo.options.length;
            alvo.dispatchEvent(new Event('change', { bubbles: true }));
            avisar(alvo.options[alvo.selectedIndex].text);
            return;
        }
        if (alvo.tagName === 'INPUT' && alvo.type === 'text' && !alvo.value) {
            alvo.value = 'Jogador ' + (1 + Math.floor(Math.random() * 99));
            alvo.dispatchEvent(new Event('input', { bubbles: true }));
            return;                                 // controle não digita
        }
        clicar(alvo);
    }

    function botaoB() {
        if (arrasto) {
            drag(arrasto.origem, 'dragend');
            arrasto = null;
            cursor.style.background = '';
            return;
        }
        tecla('Escape');
        // Botões de voltar/fechar que só respondem ao clique
        const voltar = [...document.querySelectorAll(
            '#closeInventoryBtn, .modal-close, .back-btn, #profileEditCancelBtn, #profileDeleteCancelBtn, #sellConfirmNo'
        )].find(visivel);
        if (voltar) clicar(voltar);
    }

    // ── Direcional: pula entre botões ──────────────────────────
    function clicavel(el) {
        const direto = el.closest('button, a[href], input, select, label, [data-action], [onclick], [draggable="true"]');
        if (direto) return direto;
        if (getComputedStyle(el).cursor !== 'pointer' || el.tagName === 'CANVAS') return null;
        while (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer') el = el.parentElement;
        return el;
    }

    function visivel(el) {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return false;
        const topo = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!topo && (el === topo || el.contains(topo));
    }

    function pular(dx, dy) {
        // Em cima de um controle deslizante, ← → mudam o valor
        if (dx && alvo && alvo.tagName === 'INPUT' && alvo.type === 'range') {
            const passo = (Number(alvo.max || 100) - Number(alvo.min || 0)) / 20;
            alvo.value = Number(alvo.value) + dx * passo;
            alvo.dispatchEvent(new Event('input', { bubbles: true }));
            alvo.dispatchEvent(new Event('change', { bubbles: true }));
            return;
        }
        let melhor = null, nota = Infinity;
        for (const el of document.body.getElementsByTagName('*')) {
            const r = el.getBoundingClientRect();
            if (!r.width || !r.height) continue;
            const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            const frente = (cx - x) * dx + (cy - y) * dy;
            const lado = Math.abs((cx - x) * dy) + Math.abs((cy - y) * dx);
            const n = frente + lado * 2.5;
            if (frente < 8 || n >= nota) continue;
            if (clicavel(el) !== el || !visivel(el)) continue;
            melhor = { cx, cy }; nota = n;
        }
        if (melhor) { x = melhor.cx; y = melhor.cy; }
    }

    // ── Analógico direito: rolar listas ────────────────────────
    function rolar(quanto) {
        for (const el of cadeia(alvo)) {
            if (el.scrollHeight > el.clientHeight + 2 &&
                /(auto|scroll)/.test(getComputedStyle(el).overflowY)) {
                el.scrollTop += quanto;
                return;
            }
        }
        window.scrollBy(0, quanto);
    }

    const eixo = v => (Math.abs(v) < ZONA_MORTA ? 0 : v);

    function ciclo(tempo) {
        requestAnimationFrame(ciclo);
        const dt = Math.min((tempo - ultimoTempo) / 1000, 0.05);
        ultimoTempo = tempo;

        const pad = navigator.getGamepads && [...navigator.getGamepads()].find(p => p && p.connected);
        if (!pad) return;

        const agora = pad.buttons.map(b => b.pressed);
        const apertou = i => agora[i] && !antes[i];
        const ax = eixo(pad.axes[0] || 0), ay = eixo(pad.axes[1] || 0), ry = eixo(pad.axes[3] || 0);

        if (!ativo && (ax || ay || ry || agora.some(Boolean))) ativar(true);
        if (ativo) {
            // Curva quadrática: preciso no toque leve, rápido no fundo
            x = Math.max(0, Math.min(window.innerWidth - 1, x + ax * Math.abs(ax) * VELOCIDADE * dt));
            y = Math.max(0, Math.min(window.innerHeight - 1, y + ay * Math.abs(ay) * VELOCIDADE * dt));

            const dx = (agora[BTN.DIR] ? 1 : 0) - (agora[BTN.ESQ] ? 1 : 0);
            const dy = (agora[BTN.BAIXO] ? 1 : 0) - (agora[BTN.CIMA] ? 1 : 0);
            if (!dx && !dy) repeteEm = 0;
            else if (tempo >= repeteEm) {
                repeteEm = tempo + (repeteEm ? 140 : 350);
                pular(dx, dx ? 0 : dy);
                // Nas páginas do tutorial as setas também passam as telas
                const tutorial = document.getElementById('pauseTutorialPanel');
                if (dx && tutorial && tutorial.classList.contains('active')) {
                    tecla(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
                }
            }

            if (x !== ultimoX || y !== ultimoY || agora[BTN.A] || (!ry && tempo >= revisarEm)) {
                ultimoX = x; ultimoY = y; revisarEm = tempo + 200;
                moverPara();
            }
            if (ry) rolar(ry * 900 * dt);

            if (apertou(BTN.A)) botaoA();
            if (apertou(BTN.B)) botaoB();
            if (apertou(BTN.LB)) {                      // iniciar próxima onda
                const onda = document.getElementById('wavePlayBtn');
                if (onda) clicar(onda);
            }
            if (apertou(BTN.SELECT)) {                  // inventário
                const gm = window.gameManager;
                if (gm && gm.collectorSystem) gm.collectorSystem.openInventory();
            }
            for (const i in TECLAS) if (apertou(Number(i))) tecla(TECLAS[i]);
        }
        antes = agora;
    }

    window.addEventListener('gamepadconnected', () =>
        avisar('🎮 Controle conectado: A clica/pega · B volta · LB inicia onda · START pausa'));
    // Mexeu no mouse de verdade, o cursor do controle some
    window.addEventListener('mousemove', e => { if (e.isTrusted && ativo) ativar(false); });
    requestAnimationFrame(ciclo);
})();
