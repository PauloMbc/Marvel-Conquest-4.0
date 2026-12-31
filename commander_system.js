// ════════════════════════════════════════════════════════════
// PARTE 1 — TroopRegistry
// Arquivo: troop_registry.js  (novo arquivo, importe no main.js)
// ════════════════════════════════════════════════════════════
 
export class TroopRegistry {
    constructor() {
        // Mapa: troopId → troop object
        this._troops = new Map();
    }
 
    // ── Registra qualquer tropa com isTroop: true ─────────────
    register(troop) {
        if (!troop.isTroop) return;
        if (!troop.id) troop.id = `troop-${Date.now()}-${Math.random()}`;
        this._troops.set(troop.id, troop);
    }
 
    // ── Remove tropas mortas/expiradas ────────────────────────
    unregister(troop) {
        this._troops.delete(troop.id);
    }
 
    // ── Retorna tropas VIVAS dentro do raio de um Commander ───
    getInRadius(commanderX, commanderY, radius) {
        const result = [];
        for (const troop of this._troops.values()) {
            if (!this._isAlive(troop)) continue;
            const dist = Math.hypot(
                this._cx(troop) - commanderX,
                this._cy(troop) - commanderY
            );
            if (dist <= radius) result.push(troop);
        }
        return result;
    }
 
    // ── Limpa mortos (chamado no update do GameManager) ───────
    cleanup() {
        for (const [id, troop] of this._troops.entries()) {
            if (!this._isAlive(troop)) this._troops.delete(id);
        }
    }
 
    // ── Helpers internos para suportar diferentes formatos ────
    _isAlive(t) {
        if (t.isAlive === false) return false;
        if (t.hp !== undefined && t.hp <= 0) return false;
        if (t.isDestroyed) return false;
        return true;
    }
 
    _cx(t) {
        if (typeof t.getCenterX === 'function') return t.getCenterX();
        return (t.x || 0) + (t.width ? t.width / 2 : 0);
    }
 
    _cy(t) {
        if (typeof t.getCenterY === 'function') return t.getCenterY();
        return (t.y || 0) + (t.height ? t.height / 2 : 0);
    }
}
 
 
// ════════════════════════════════════════════════════════════
// PARTE 2 — CommanderSystem
// Contém toda a lógica compartilhada entre os 7 commanders.
// Arquivo: commander_system.js  (novo arquivo)
// ════════════════════════════════════════════════════════════
 
export class CommanderSystem {
 
    // RAIO padrão de comando
    static COMMANDER_RADIUS = 150;
 
    // Duração padrão de uma ordem
    static ORDER_DURATION = 10000; // 10s
 
    static ORDERS = {
        REPOSITION: 'reposition',
        FOCUS:      'focus',
        BARRIER:    'barrier',
    };
 
    // ────────────────────────────────────────────────────────
    // Inicializa o estado de Commander em qualquer champion.
    // Chame no constructor de cada Commander:
    //   CommanderSystem.init(this);
    // ────────────────────────────────────────────────────────
    static init(champion) {
        champion.isCommander      = true;
        champion.commanderMode    = false;
        champion.commanderOrder   = null;   // ordem ativa atual
        champion._commanderCursor = null;   // será criado na primeira ativação
        champion._cmdTroopsInRadius = [];   // cache atualizado a cada frame
    }
 
    // ────────────────────────────────────────────────────────
    // Ativa o modo de seleção de alvo.
    // Chame quando a tecla 5 for pressionada.
    // ────────────────────────────────────────────────────────
    static activate(champion, gameManager) {
        // Atualiza tropas no raio
        const troops = gameManager.troopRegistry.getInRadius(
            champion.getCenterX(),
            champion.getCenterY(),
            CommanderSystem.COMMANDER_RADIUS
        );
 
        if (troops.length === 0) {
            gameManager.showUI(`${champion.type}: Nenhuma tropa no raio de comando!`, 'warning');
            return;
        }
 
        champion.commanderMode = true;
        champion._cmdTroopsInRadius = troops;
        gameManager.activeCommander = champion;
 
        // Lazy-init do cursor visual
        if (!champion._commanderCursor) {
            champion._commanderCursor = new CommanderCursorUI(gameManager, champion);
        } else {
            champion._commanderCursor.activate(champion);
        }
        champion._commanderCursor.activate(champion);
 
        // Pulsos de confirmação nas tropas disponíveis
        troops.forEach(t => {
            const cx = typeof t.getCenterX === 'function' ? t.getCenterX() : t.x;
            const cy = typeof t.getCenterY === 'function' ? t.getCenterY() : t.y;
            gameManager.effects.push(
                new gameManager.USAgentShockwaveEffect(cx, cy, 22, 450)
            );
        });
 
        gameManager.showUI(
            `⚔️ COMMANDER | ${troops.length} tropa${troops.length > 1 ? 's' : ''} no alcance — Clique para ordenar`,
            'special'
        );
    }
 
    // ────────────────────────────────────────────────────────
    // Processa o clique de ordem.
    // Chame no handleCanvasClick quando activeCommander estiver setado.
    // ────────────────────────────────────────────────────────
    static handleClick(champion, x, y, clickedEnemy, clickedAlly, gameManager) {
        champion.commanderMode = false;
        gameManager.activeCommander = null;
 
        if (champion._commanderCursor) champion._commanderCursor.deactivate();
 
        const troops = champion._cmdTroopsInRadius.filter(t => {
            if (t.isAlive === false) return false;
            if (t.hp !== undefined && t.hp <= 0) return false;
            return true;
        });
 
        if (troops.length === 0) return;
 
        const now      = Date.now();
        const endTime  = now + CommanderSystem.ORDER_DURATION;
        const orderTs  = now; // timestamp para resolver conflitos (mais recente vence)
 
        if (clickedEnemy) {
            // ── FOCO TOTAL ────────────────────────────────────
            troops.forEach(t => {
                t._focusTarget     = clickedEnemy;
                t._barrierActive   = false;
                t._barrierTarget   = null;
                t._repositionDest  = null;
                t._orderTs         = orderTs;   // timestamp para prioridade
                t._orderEndTime    = endTime;
            });
 
            champion.commanderOrder = {
                type: CommanderSystem.ORDERS.FOCUS,
                target: clickedEnemy,
                endTime,
            };
 
            gameManager.effects.push(new gameManager.TextPopEffect(
                clickedEnemy.getCenterX(),
                clickedEnemy.getCenterY() - 46,
                '⚔️ ALVO MARCADO', '#FF4444', 1600
            ));
            gameManager.showUI(`${champion.type}: FOCO TOTAL!`, 'ultimate');
 
        } else if (clickedAlly) {
            // ── BARREIRA VIVA ─────────────────────────────────
            troops.forEach(t => {
                t._focusTarget     = null;
                t._barrierActive   = true;
                t._barrierTarget   = clickedAlly;
                t._repositionDest  = null;
                t._orderTs         = orderTs;
                t._orderEndTime    = endTime;
            });
 
            champion.commanderOrder = {
                type: CommanderSystem.ORDERS.BARRIER,
                target: clickedAlly,
                endTime,
            };
 
            // Cura leve do aliado (especial do Zemo, outros recebem buff menor)
            const healAmt = champion.type === 'baronzemo'
                ? Math.floor(clickedAlly.maxHp * 0.05)
                : Math.floor(clickedAlly.maxHp * 0.02);
 
            clickedAlly.hp = Math.min(clickedAlly.maxHp, clickedAlly.hp + healAmt);
            gameManager.effects.push(new gameManager.TextPopEffect(
                clickedAlly.getCenterX(),
                clickedAlly.getCenterY() - 30,
                `+${healAmt} 🛡️`, '#FFD700', 1200
            ));
            gameManager.showUI(`${champion.type}: BARREIRA VIVA — protegendo ${clickedAlly.type}!`, 'special');
 
        } else {
            // ── REPOSICIONAMENTO ──────────────────────────────
            const positions = CommanderSystem._calcFormation(x, y, troops.length);
            troops.forEach((t, i) => {
                t._focusTarget     = null;
                t._barrierActive   = false;
                t._barrierTarget   = null;
                t._repositionDest  = positions[i];
                t._orderTs         = orderTs;
                t._orderEndTime    = endTime;
            });
 
            champion.commanderOrder = {
                type: CommanderSystem.ORDERS.REPOSITION,
                target: { x, y },
                endTime,
            };
 
            gameManager.effects.push(new gameManager.AuraFireParticleEffect(
                x, y, 45, '#8866CC', 900
            ));
            gameManager.showUI(`${champion.type}: REPOSICIONAMENTO em formação!`, 'info');
        }
    }
 
    // ────────────────────────────────────────────────────────
    // Chamado no update() de cada Commander.
    // Atualiza cache de tropas no raio e expira ordens.
    // ────────────────────────────────────────────────────────
    static update(champion, gameManager) {
        // Atualiza cache de tropas no raio
        champion._cmdTroopsInRadius = gameManager.troopRegistry.getInRadius(
            champion.getCenterX(),
            champion.getCenterY(),
            CommanderSystem.COMMANDER_RADIUS
        );
 
        // Expira ordem
        if (champion.commanderOrder && Date.now() > champion.commanderOrder.endTime) {
            if (champion.commanderOrder.type === CommanderSystem.ORDERS.BARRIER) {
                champion._cmdTroopsInRadius.forEach(t => {
                    t._barrierActive = false;
                    t._barrierTarget = null;
                });
            }
            champion.commanderOrder = null;
        }
 
        // Tick do cursor
        if (champion._commanderCursor) {
            champion._commanderCursor.tick(
                gameManager.lastMouseX || 0,
                gameManager.lastMouseY || 0
            );
        }
    }
 
    // ────────────────────────────────────────────────────────
    // Desenha raio + barra de tropas + cursor.
    // Chame no draw() de cada Commander, após super.draw().
    // ────────────────────────────────────────────────────────
    static draw(champion, ctx) {
        const troops  = champion._cmdTroopsInRadius || [];
        const alive   = troops.filter(t => {
            if (t.isAlive === false) return false;
            if (t.hp !== undefined && t.hp <= 0) return false;
            return true;
        }).length;
 
        const cx   = champion.getCenterX();
        const cy   = champion.getCenterY();
        const time = Date.now() / 1000;
 
        ctx.save();
 
        // ── Barra de tropas no alcance (só se tiver alguma) ───
        if (alive > 0) {
            const barW = 44, barH = 13;
            const bx   = cx - barW / 2;
            const by   = champion.y + champion.height + 4;
 
            ctx.fillStyle   = 'rgba(14,6,28,0.78)';
            ctx.strokeStyle = 'rgba(160,130,220,0.55)';
            ctx.lineWidth   = 1;
            ctx.beginPath();
            ctx.roundRect(bx, by, barW, barH, 4);
            ctx.fill();
            ctx.stroke();
 
            ctx.fillStyle    = '#CCAAFF';
            ctx.font         = 'bold 8px Arial';
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(`⚔️ ${alive}`, cx, by + barH / 2);
            ctx.textBaseline = 'alphabetic';
        }
 
        // ── Linhas para tropas durante ordem ativa ────────────
        if (champion.commanderOrder) {
            const order     = champion.commanderOrder;
            const timeLeft  = Math.ceil((order.endTime - Date.now()) / 1000);
            const lineColor = order.type === CommanderSystem.ORDERS.FOCUS   ? 'rgba(255,90,70,0.30)' :
                              order.type === CommanderSystem.ORDERS.BARRIER ? 'rgba(255,215,0,0.30)' :
                                                                              'rgba(160,130,220,0.30)';
            const icon      = order.type === CommanderSystem.ORDERS.FOCUS   ? '🎯' :
                              order.type === CommanderSystem.ORDERS.BARRIER ? '🛡️' : '📍';
 
            troops.forEach(t => {
                const tx = typeof t.getCenterX === 'function' ? t.getCenterX() : t.x;
                const ty = typeof t.getCenterY === 'function' ? t.getCenterY() : t.y;
                ctx.strokeStyle = lineColor;
                ctx.lineWidth   = 1;
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(tx, ty);
                ctx.stroke();
                ctx.setLineDash([]);
            });
 
            ctx.fillStyle   = 'rgba(255,255,255,0.88)';
            ctx.font        = 'bold 10px Arial';
            ctx.textAlign   = 'center';
            ctx.shadowColor = '#000';
            ctx.shadowBlur  = 4;
            ctx.fillText(`${icon} ${timeLeft}s`, cx, champion.y - 44);
            ctx.shadowBlur = 0;
        }
 
        // ── Cursor visual (gerenciado pela classe CommanderCursorUI) ─
        if (champion._commanderCursor) {
            champion._commanderCursor.draw(ctx);
        }
 
        ctx.restore();
    }
 
    // ── Formação em grade 3 colunas ───────────────────────────
    static _calcFormation(cx, cy, count) {
        const sp = 44;
        return Array.from({ length: count }, (_, i) => ({
            x: cx + (i % 3 - 1) * sp,
            y: cy + Math.floor(i / 3) * sp,
        }));
    }
}
 
 
// ════════════════════════════════════════════════════════════
// PARTE 3 — CommanderCursorUI
// Cursor visual universal (igual ao BaronZemoCommanderCursor
// mas desacoplado do Zemo).
// Substitui BaronZemoCommanderCursor inteiramente.
// Arquivo: commander_system.js  (mesma exportação)
// ════════════════════════════════════════════════════════════
 
export class CommanderCursorUI {
    constructor(gameManager, champion) {
        this.gameManager  = gameManager;
        this.champion     = champion;
        this.active       = false;
        this.mouseX       = 0;
        this.mouseY       = 0;
        this.hoveredEnemy = null;
        this.hoveredAlly  = null;
 
        // Radar
        this.radarWaves   = [];
        this.radarTimer   = 0;
        this.radarInterval = 580;
 
        // Pings de tropa nova no raio
        this.troopPings   = [];
        this._lastKnownIds = new Set();
 
        // HUD
        this.hudFade      = 0;
        this.hudVisible   = false;
        this.deactivating = false;
        this.deactivateFade = 1;
    }
 
    activate(champion) {
        this.champion     = champion;
        this.active       = true;
        this.deactivating = false;
        this.deactivateFade = 1;
        this.hudVisible   = true;
        this.radarWaves   = [];
        this.radarTimer   = 0;
        this.troopPings   = [];
        this._lastKnownIds = new Set(
            (champion._cmdTroopsInRadius || []).map(t => t.id)
        );
        document.body.style.cursor = 'crosshair';
    }
 
    deactivate() {
        this.active       = false;
        this.deactivating = true;
        this.hoveredEnemy = null;
        this.hoveredAlly  = null;
        document.body.style.cursor = 'default';
    }
 
    // Chamado no mousemove
    updateMouse(mouseX, mouseY) {
        this.mouseX = mouseX;
        this.mouseY = mouseY;
 
        if (!this.active) return;
 
        this.hoveredEnemy = this.gameManager.enemies.find(e =>
            e.hp > 0 && !e.reachedEnd &&
            Math.hypot(mouseX - e.getCenterX(), mouseY - e.getCenterY()) < 34
        ) || null;
 
        this.hoveredAlly = !this.hoveredEnemy
            ? this.gameManager.champions.find(c =>
                c.hp > 0 && c !== this.champion &&
                Math.hypot(mouseX - c.getCenterX(), mouseY - c.getCenterY()) < 38
              ) || null
            : null;
    }
 
    // Chamado no update loop
    tick(mouseX, mouseY) {
        this.updateMouse(mouseX, mouseY);
 
        const now = Date.now();
 
        // Fade HUD
        if (this.active) {
            this.hudFade = Math.min(1, this.hudFade + 16 / 200);
        } else if (this.deactivating) {
            this.deactivateFade -= 16 / 280;
            this.hudFade = Math.max(0, this.deactivateFade);
            if (this.deactivateFade <= 0) {
                this.hudVisible     = false;
                this.deactivating   = false;
                this.deactivateFade = 1;
            }
        }
 
        if (!this.active || !this.champion) return;
 
        // Emite ondas de radar
        this.radarTimer += 16;
        if (this.radarTimer >= this.radarInterval) {
            this.radarTimer = 0;
            const troopCount = (this.champion._cmdTroopsInRadius || []).length;
            const intensity  = 0.45 + Math.min(troopCount / 6, 1) * 0.55;
            this.radarWaves.push({
                radius:    18,
                maxRadius: CommanderSystem.COMMANDER_RADIUS,
                alpha:     intensity,
                intensity,
                born:      now,
            });
        }
 
        // Atualiza ondas
        this.radarWaves = this.radarWaves.filter(w => {
            const e = now - w.born;
            w.radius = 18 + (w.maxRadius - 18) * (e / 850);
            w.alpha  = w.intensity * (1 - e / 850);
            return e < 850;
        });
 
        // Pings de tropas novas no raio
        const currentIds = new Set(
            (this.champion._cmdTroopsInRadius || []).map(t => t.id)
        );
        for (const troop of (this.champion._cmdTroopsInRadius || [])) {
            if (!this._lastKnownIds.has(troop.id)) {
                const tx = typeof troop.getCenterX === 'function' ? troop.getCenterX() : troop.x;
                const ty = typeof troop.getCenterY === 'function' ? troop.getCenterY() : troop.y;
                this.troopPings.push({ x: tx, y: ty, life: 1, born: now });
            }
        }
        this._lastKnownIds = currentIds;
 
        this.troopPings = this.troopPings.filter(p => {
            p.life = 1 - (now - p.born) / 480;
            return p.life > 0;
        });
    }
 
    draw(ctx) {
        if (this.hudVisible) this._drawMiniHUD(ctx);
        if (!this.active || !this.champion) return;
 
        const mx   = this.mouseX;
        const my   = this.mouseY;
        const time = Date.now() / 1000;
        const cx   = this.champion.getCenterX();
        const cy   = this.champion.getCenterY();
 
        ctx.save();
 
        // ── Ondas de radar ────────────────────────────────────
        const tc  = (this.champion._cmdTroopsInRadius || []).length;
        const rR  = Math.floor(180 + tc * 11);
        const rG  = Math.floor(140 - tc * 8);
 
        this.radarWaves.forEach(w => {
            ctx.strokeStyle = `rgba(${rR},${rG},255,${w.alpha})`;
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = `rgba(${rR},${rG},255,${w.alpha * 0.5})`;
            ctx.shadowBlur  = 7;
            ctx.beginPath();
            ctx.arc(cx, cy, w.radius, 0, Math.PI * 2);
            ctx.stroke();
        });
        ctx.shadowBlur = 0;
 
        // Raio estático pontilhado
        const sa = 0.16 + Math.sin(time * 2) * 0.05;
        ctx.strokeStyle = `rgba(180,140,255,${sa})`;
        ctx.lineWidth   = 1;
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(cx, cy, CommanderSystem.COMMANDER_RADIUS, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
 
        // ── Pings de tropa ────────────────────────────────────
        this.troopPings.forEach(p => {
            ctx.strokeStyle = `rgba(160,255,160,${p.life * 0.85})`;
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = 'rgba(80,255,80,0.6)';
            ctx.shadowBlur  = 5;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 13 * (1 + (1 - p.life) * 1.8), 0, Math.PI * 2);
            ctx.stroke();
        });
        ctx.shadowBlur = 0;
 
        // ── Cursor contextual ─────────────────────────────────
        if (this.hoveredEnemy)     this._drawEnemyCursor(ctx, this.hoveredEnemy, time);
        else if (this.hoveredAlly) this._drawAllyCursor(ctx, this.hoveredAlly, time);
        else                       this._drawMapCursor(ctx, mx, my, time);
 
        ctx.restore();
    }
 
    _drawEnemyCursor(ctx, e, time) {
        const r     = (e.radius || 20) + 10;
        const pulse = 0.55 + Math.sin(time * 9) * 0.35;
        const ex    = e.getCenterX(), ey = e.getCenterY();
 
        ctx.strokeStyle = `rgba(255,55,55,${pulse})`;
        ctx.lineWidth   = 2.5;
        ctx.shadowColor = '#FF3333';
        ctx.shadowBlur  = 14;
        ctx.beginPath(); ctx.arc(ex, ey, r, 0, Math.PI * 2); ctx.stroke();
 
        ctx.lineWidth = 1.5; ctx.shadowBlur = 8;
        [[ex-r-5,ey,ex-r+9,ey],[ex+r-9,ey,ex+r+5,ey],
         [ex,ey-r-5,ex,ey-r+9],[ex,ey+r-9,ex,ey+r+5]].forEach(([x1,y1,x2,y2]) => {
            ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
        });
        ctx.shadowBlur   = 0;
        ctx.fillStyle    = 'rgba(255,80,80,0.92)';
        ctx.font         = 'bold 10px Arial';
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('🎯 FOCO', ex, ey - r - 8);
    }
 
    _drawAllyCursor(ctx, c, time) {
        const r  = 32 + Math.sin(time * 5) * 2;
        const p  = 0.45 + Math.sin(time * 6) * 0.3;
        const cx = c.getCenterX(), cy = c.getCenterY();
 
        const grd = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r + 12);
        grd.addColorStop(0, 'rgba(80,220,160,0)');
        grd.addColorStop(1, `rgba(80,220,160,${p * 0.18})`);
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(cx, cy, r + 12, 0, Math.PI * 2); ctx.fill();
 
        ctx.strokeStyle = `rgba(100,220,160,${p})`;
        ctx.lineWidth   = 2.5;
        ctx.shadowColor = '#55DDAA';
        ctx.shadowBlur  = 12;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur   = 0;
 
        ctx.font = '11px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        [0,1,2,3].forEach(i => {
            const a = Math.PI / 4 + i * Math.PI / 2 + time * 0.4;
            ctx.fillText('🛡️', cx + Math.cos(a)*(r+12), cy + Math.sin(a)*(r+12));
        });
 
        ctx.fillStyle    = 'rgba(100,220,160,0.9)';
        ctx.font         = 'bold 10px Arial';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('🛡️ PROTEGER', cx, cy - r - 10);
    }
 
    _drawMapCursor(ctx, mx, my, time) {
        const tc = (this.champion?._cmdTroopsInRadius || []).length;
 
        if (tc > 0) {
            const sp  = 44;
            const cols = Math.min(3, tc);
            const rows = Math.ceil(tc / 3);
            const aW  = (cols - 1) * sp + 20;
            const aH  = (rows - 1) * sp + 20;
 
            ctx.fillStyle   = 'rgba(110,70,180,0.09)';
            ctx.strokeStyle = 'rgba(160,120,240,0.38)';
            ctx.lineWidth   = 1.5;
            ctx.setLineDash([6, 5]);
            ctx.beginPath();
            ctx.roundRect(mx - aW/2 - 14, my - 14, aW + 28, aH + 28, 8);
            ctx.fill(); ctx.stroke();
            ctx.setLineDash([]);
 
            for (let i = 0; i < tc; i++) {
                const col = i % 3 - Math.floor(Math.min(3, tc) / 2);
                const row = Math.floor(i / 3);
                const px  = mx + col * sp;
                const py  = my + row * sp;
                const a   = 0.32 + Math.sin(time * 4 + i * 1.1) * 0.18;
                ctx.fillStyle   = `rgba(160,120,240,${a})`;
                ctx.strokeStyle = `rgba(200,180,255,${a+0.15})`;
                ctx.lineWidth   = 1.5;
                ctx.shadowColor = 'rgba(160,120,240,0.4)';
                ctx.shadowBlur  = 5;
                ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.shadowBlur = 0;
        }
 
        const a = 0.62 + Math.sin(time * 5) * 0.2;
        ctx.strokeStyle = `rgba(180,140,255,${a})`;
        ctx.lineWidth   = 2;
        ctx.shadowColor = '#AA88FF'; ctx.shadowBlur = 7;
        [[mx-10,my,mx+10,my],[mx,my-10,mx,my+10]].forEach(([x1,y1,x2,y2]) => {
            ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
        });
        ctx.beginPath(); ctx.arc(mx, my, 4, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowBlur = 0;
 
        if (tc > 0) {
            ctx.fillStyle    = 'rgba(200,180,255,0.82)';
            ctx.font         = 'bold 10px Arial';
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText('📍 REPOSICIONAR', mx, my - 20);
        }
    }
 
    _drawMiniHUD(ctx) {
        const canvas = this.gameManager.canvas;
        const alpha  = this.hudFade;
        if (alpha <= 0) return;
 
        const W  = 134, H = 74;
        const px = canvas.width  - W - 12;
        const py = canvas.height - H - 12;
 
        let mode = null;
        if (this.active) {
            if (this.hoveredEnemy)     mode = 'focus';
            else if (this.hoveredAlly) mode = 'barrier';
            else                       mode = 'reposition';
        }
 
        ctx.save();
        ctx.globalAlpha = alpha;
 
        ctx.fillStyle   = 'rgba(14,6,28,0.82)';
        ctx.strokeStyle = `rgba(160,130,220,0.52)`;
        ctx.lineWidth   = 1;
        ctx.beginPath(); ctx.roundRect(px, py, W, H, 7); ctx.fill(); ctx.stroke();
 
        ctx.fillStyle    = 'rgba(180,150,255,1)';
        ctx.font         = 'bold 8px Arial';
        ctx.textAlign    = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('⚔️  COMMANDER', px + 8, py + 7);
 
        ctx.strokeStyle = 'rgba(120,90,180,0.42)'; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(px+6, py+18); ctx.lineTo(px+W-6, py+18); ctx.stroke();
 
        const opts = [
            { key: 'focus',      icon: '🎯', label: 'Inimigo  — Foco',     c: 'rgba(255,100,100,' },
            { key: 'barrier',    icon: '🛡️', label: 'Aliado   — Proteger', c: 'rgba(100,220,160,' },
            { key: 'reposition', icon: '📍', label: 'Mapa     — Formação', c: 'rgba(160,130,240,' },
        ];
 
        opts.forEach((opt, i) => {
            const oy   = py + 23 + i * 17;
            const isOn = mode === opt.key;
            const base = isOn ? 0.95 : 0.40;
 
            if (isOn) {
                ctx.fillStyle = `${opt.c}0.11)`;
                ctx.beginPath(); ctx.roundRect(px+4, oy-2, W-8, 15, 3); ctx.fill();
            }
 
            ctx.font = '11px serif'; ctx.textBaseline = 'top';
            ctx.fillText(opt.icon, px + 8, oy);
            ctx.fillStyle    = `${opt.c}${base})`;
            ctx.font         = isOn ? 'bold 8px Arial' : '8px Arial';
            ctx.textAlign    = 'left';
            ctx.fillText(opt.label, px + 22, oy + 1);
 
            if (isOn) {
                ctx.fillStyle = `${opt.c}0.9)`;
                ctx.beginPath(); ctx.arc(px+W-10, oy+6, 3, 0, Math.PI*2); ctx.fill();
            }
        });
 
        ctx.globalAlpha  = 1;
        ctx.textBaseline = 'alphabetic';
        ctx.restore();
    }
}
 
 