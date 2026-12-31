// enemies.js
    // Define a classe Enemy, que representa os inimigos no jogo.

    import { TextPopEffect } from './effects.js';
    import { Champion } from './champions.js';
    export class Enemy {
        constructor(id, x, y, type, data, path) {
            this.id = id;
            this.x = x;
            this.y = y;
            this.type = type;
            this.hp = data.hp;
            this.maxHp = data.hp;
            this.width = data.radius * 2;
            this.height = data.radius * 2;
            this.radius = data.radius;
            this.currentPathIndex = 0;

            // NOVO: Sistema de ataque - USA DADOS DO TIPO
            this.attackRange = 300; // ⭐ Usa do data
            this.attackCooldown = 0;
            this.attackSpeed = 2000; // ⭐ Usa do data
            
            
            // CORREÇÃO: Velocidade agora vem de data.speed
            this.vel = data.speed || 50;
            
            this.data = data;
            this.path = path;
            this.pathIndex = 0;
            this.targetX = path[0].x;
            this.targetY = path[0].y;
            this.isAlive = true;
            this.passedBase = false;
            this.isDestroyed = false;
            this.lastAttacker = null;

            // Status de debuff
            this.isStunned = false;
            this.stunEndTime = 0;
            this.isHacked = false; // <-- ADICIONE ESTA LINHA SE NÃO EXISTIR
            this.hackEndTime = 0; // <-- ADICIONE ESTA LINHA SE NÃO EXISTIR
            
            this.isConfused = false;
            this.confuseEndTime = 0;
            this.confuseMoveDuration = 200;
            this.lastConfuseMoveTime = 0;
            this.randomMove = { dx: 0, dy: 0 };
            
            this.isPoisoned = false;
            this.poisonEndTime = 0;
            this.poisonDamagePerTick = 0;
            this.poisonTickRate = 0;
            this.lastPoisonTick = 0;
            
            this.isBleeding = false;
            this.bleedDamagePerTick = 0;
            this.bleedTickRate = 0;
            this.lastBleedTick = 0;
            this.bleedEndTime = 0;
            
            this.isSlowed = false;
            this.slowFactor = 1; // 1 = velocidade normal, 0.5 = 50% slow
            this.slowEndTime = 0;
            
            this.isDisarmed = false;
            this.disarmEndTime = 0;
            
            this.isConfuso = false;
            this.confusoEndTime = 0;
            
            this.isHacked = false;
            this.hackedEndTime = 0;
            this.nanobotDamageReduction = 0;
            
            this.isMindControlled = false;
            this.mindControlEndTime = 0;
            
            this.isDebuffImmune = false;
            this.debuffImmuneEndTime = 0;

            // ☣️ INFECÇÃO VIRAL
            this.isInfected = false;
            this.infectedEndTime = 0;
            this.infectedTier = 0;
            this.infectedMemory = 0;
            this._infGlitchOff = { x: 0, y: 0 };

            this.isDead = false;
            this.isBoss = data.isBoss || false;

            // Buffs
            this.damageReductionBuff = 0;

            // 🔩 ARMADURA DE FERRO (Magneto pós-fase 15)
            this.ironArmor = 0;
            this.maxIronArmor = 0;
            this.ironArmorMeltParticles = [];
            this.ironArmorCracks = [];        // rachaduras permanentes na placa
            this.ironArmorHeatLevel = 0;      // 0-1: quanto de calor acumulado (visual)
            this.ironArmorLastHitTime = 0;    // para flash de impacto
            this.ironArmorIsFireHit = false;  // se último hit foi fogo

            // Carregamento da Imagem
            this.image = new Image();
            this.image.src = data.imagePath;
            this.image.onerror = () => {
                console.error(`[Enemy] Erro ao carregar imagem para o inimigo: ${type} em ${data.imagePath}. Usando fallback.`);
                this.image.isFallback = true;
            };

            this.gameManager = null;
        }

        getCenterX() {
            return this.x + this.radius;
        }

        getCenterY() {
            return this.y + this.radius;
        }

        takeDamage(amount, source = null, armorPen = 0) {
                      
            if (typeof amount !== 'number' || isNaN(amount)) {
                console.error('❌ Enemy takeDamage recebeu valor inválido:', amount);
                return;
            }
            let finalDamage = amount;

            // 🔩 ARMADURA DE FERRO — reduz dano enquanto intacta
            if (this.ironArmor > 0) {
                const isFireDamage = source && source._isFireChampion === true;

                // Fogo consome armadura 4x mais rápido; outros apenas 1x
                const armorBurn   = isFireDamage ? finalDamage * 4 : finalDamage * 1;
                const armorBefore = this.ironArmor;
                this.ironArmor    = Math.max(0, this.ironArmor - armorBurn);

                // Armadura forte: toma só 10% do dano (fogo: 35%)
                finalDamage *= isFireDamage ? 0.35 : 0.10;

                // Estado visual
                this.ironArmorLastHitTime = Date.now();
                this.ironArmorIsFireHit   = isFireDamage;

                // Nível de calor acumula com fogo e dissipa com ataques normais
                if (isFireDamage) {
                    this.ironArmorHeatLevel = Math.min(1, (this.ironArmorHeatLevel || 0) + 0.18);
                } else {
                    this.ironArmorHeatLevel = Math.max(0, (this.ironArmorHeatLevel || 0) - 0.04);
                }

                // Rachaduras permanentes baseadas no dano da armadura
                const armorPctLeft = this.ironArmor / this.maxIronArmor;
                const cracksTarget = Math.floor((1 - armorPctLeft) * 9); // até 9 rachaduras
                while ((this.ironArmorCracks || []).length < cracksTarget) {
                    const angle  = Math.random() * Math.PI * 2;
                    const dist   = (0.2 + Math.random() * 0.7) * this.radius;
                    const len    = 4 + Math.random() * (this.radius * 0.6);
                    const branchAngle = angle + (Math.random() - 0.5) * 1.2;
                    this.ironArmorCracks.push({
                        x1: this.radius + Math.cos(angle) * dist * 0.3,
                        y1: this.radius + Math.sin(angle) * dist * 0.3,
                        x2: this.radius + Math.cos(angle) * (dist + len),
                        y2: this.radius + Math.sin(angle) * (dist + len),
                        // galho opcional
                        bx: this.radius + Math.cos(angle) * (dist + len * 0.5) + Math.cos(branchAngle) * len * 0.4,
                        by: this.radius + Math.sin(angle) * (dist + len * 0.5) + Math.sin(branchAngle) * len * 0.4,
                        hasBranch: Math.random() < 0.5,
                        width: 1.5 + Math.random() * 1.2,
                    });
                }

                // Partículas de impacto
                if (this.gameManager && this.gameManager.effects) {
                    const numP = isFireDamage ? 8 : 3;
                    for (let _i = 0; _i < numP; _i++) {
                        const ang = Math.random() * Math.PI * 2;
                        const spd = isFireDamage ? (30 + Math.random() * 100) : (20 + Math.random() * 50);
                        this.ironArmorMeltParticles.push({
                            x:    this.getCenterX() + Math.cos(ang) * this.radius * 0.8,
                            y:    this.getCenterY() + Math.sin(ang) * this.radius * 0.8,
                            vx:   Math.cos(ang) * spd + (Math.random() - 0.5) * 40,
                            vy:   Math.sin(ang) * spd - 30 - Math.random() * 60,
                            life: 1,
                            maxLife: 1,
                            // fogo: gota laranja/vermelha; metal: lasca cinza
                            color:   isFireDamage
                                ? `hsl(${20 + Math.random() * 30},100%,${50 + Math.random() * 20}%)`
                                : `hsl(0,0%,${55 + Math.random() * 35}%)`,
                            glow:  isFireDamage ? '#FF6600' : '#999999',
                            size:  isFireDamage ? (4 + Math.random() * 5) : (2 + Math.random() * 3),
                            isFire: isFireDamage,
                            spin:  (Math.random() - 0.5) * 8,
                            angle: Math.random() * Math.PI * 2,
                        });
                    }

                    // Faíscas de metal ao bater (independente do fogo)
                    for (let _s = 0; _s < 3; _s++) {
                        const sa = Math.random() * Math.PI * 2;
                        this.ironArmorMeltParticles.push({
                            x:    this.getCenterX() + Math.cos(sa) * this.radius,
                            y:    this.getCenterY() + Math.sin(sa) * this.radius,
                            vx:   (Math.random() - 0.5) * 120,
                            vy:   -40 - Math.random() * 80,
                            life: 1, maxLife: 1,
                            color: '#FFE066', glow: '#FFFF00',
                            size: 1.5 + Math.random() * 1.5,
                            isFire: false, isSpark: true,
                            spin: 0, angle: 0,
                        });
                    }

                    // Destruição da armadura
                    if (this.ironArmor <= 0) {
                        // Explosão de metal em camadas
                        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                            this.getCenterX(), this.getCenterY(), this.radius * 2, 700
                        ));
                        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                            this.getCenterX(), this.getCenterY(), this.radius * 3.5, 900
                        ));
                        // Muitas lascas saindo
                        for (let _d = 0; _d < 18; _d++) {
                            const da = (_d / 18) * Math.PI * 2 + Math.random() * 0.3;
                            const spd2 = 80 + Math.random() * 140;
                            this.ironArmorMeltParticles.push({
                                x: this.getCenterX(), y: this.getCenterY(),
                                vx: Math.cos(da) * spd2, vy: Math.sin(da) * spd2 - 40,
                                life: 1, maxLife: 1,
                                color: isFireDamage
                                    ? `hsl(${15 + Math.random()*25},100%,55%)`
                                    : `hsl(0,0%,${50+Math.random()*40}%)`,
                                glow: isFireDamage ? '#FF4400' : '#AAAAAA',
                                size: 3 + Math.random() * 6,
                                isFire: isFireDamage, isSpark: false,
                                spin: (Math.random() - 0.5) * 12,
                                angle: Math.random() * Math.PI * 2,
                            });
                        }
                        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                            this.getCenterX(), this.getCenterY() - this.radius - 20,
                            isFireDamage ? '🔥 DERRETIDA!' : '💥 DESTRUÍDA!',
                            isFireDamage ? '#FF6600' : '#CCCCCC', 1400
                        ));
                        this.ironArmorCracks = [];
                        setTimeout(() => { this.ironArmorMeltParticles = []; }, 1200);
                    }
                }
            }

            // ⚡ Mini Reator Arc — phaseShield absorve dano
            if (this.phaseShield > 0) {
                if (finalDamage <= this.phaseShield) {
                    this.phaseShield -= finalDamage;

                    // Faíscas elétricas na superfície do escudo
                    if (this.gameManager && this.gameManager.effects) {
                        for (let i = 0; i < 4; i++) {
                            const angle = Math.random() * Math.PI * 2;
                            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                                this.getCenterX() + Math.cos(angle) * 38,
                                this.getCenterY() + Math.sin(angle) * 38,
                                6, '#00BFFF', 300
                            ));
                        }
                        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                            this.getCenterX(),
                            this.getCenterY() - 15,
                            `⚡ ${finalDamage.toFixed(0)}`,
                            '#00BFFF', 400
                        ));
                    }
                    return;
                } else {
                    finalDamage -= this.phaseShield;
                    this.phaseShield = 0;
                }
            }

            // 🌐 COMPARTILHAMENTO DE DANO VIA RESSONÂNCIA
            // Use this.gameManager ao invés de gameManager
            if (this.gameManager && this.gameManager.sonicArrows) {
                this.gameManager.sonicArrows.forEach(arrow => {
                    if (arrow.connectedEnemies.includes(this)) {
                        const sharedDamage = damage * arrow.damageTransferRate;

                        arrow.connectedEnemies.forEach(connectedEnemy => {
                            if (connectedEnemy !== this && connectedEnemy.hp > 0) {
                                connectedEnemy.hp -= sharedDamage;

                                // ⚡ Efeito de transferência
                                const ex = this.gameManager.getCenterX(this);
                                const ey = this.gameManager.getCenterY(this);
                                const cx = this.gameManager.getCenterX(connectedEnemy);
                                const cy = this.gameManager.getCenterY(connectedEnemy);

                                // Linha brilhante piscando
                                this.gameManager.effects.push(new this.gameManager.LaserEffect(
                                    ex, ey, cx, cy,
                                    15,
                                    'white',
                                    200
                                ));

                                // Número de dano compartilhado
                                this.gameManager.effects.push(new this.gameManager.DamageNumberEffect(
                                    cx, cy,
                                    Math.floor(sharedDamage),
                                    'cyan'
                                ));

                                // Impacto visual
                                this.gameManager.effects.push(new this.gameManager.ImpactEffect(
                                    cx, cy,
                                    'cyan',
                                    300
                                ));
                            }
                        });

                        // ⚡ Verifica crítico
                        if (attacker && attacker.type === 'hawkeye') {
                            arrow.checkCriticalHit(damage, this);
                        }
                    }
                });
            }

            if (this._ignoreDefense) {
                amount *= 2; // toma dano dobrado
            }


            // ⭐ NOVO: Bônus de dano se capturado por Left Wing
            if (this.isCapturedByLeftWing && this.leftWingDamageMultiplier) {
                finalDamage *= this.leftWingDamageMultiplier;
            }

            if (this.nanobotDamageReduction < 0) {
                finalDamage *= (1 + this.nanobotDamageReduction);
            }

            if (this.damageReductionBuff > 0) {
                finalDamage *= (1 - this.damageReductionBuff);
            }

            // ⏳ MARCA PARA CONVERSÃO SE MORRER CONGELADO
            if (this.isFrozenByTime && finalDamage >= this.hp) {
                this.wasFrozenByTime = true; // Garante que está marcado
                console.log('⏳ Inimigo morto enquanto congelado:', this.type, this.id);
            }   

            this.hp -= finalDamage;

            if (this.hp <= 0) {
                this.hp = 0;
                console.log('💀 Inimigo morreu:', this.type, 'wasFrozenByTime:', this.wasFrozenByTime);
            }

            this.lastAttacker = source;
            
            // Rastreia dano para nano-cordas
            this.recentDamage = (this.recentDamage || 0) + finalDamage;
            
            if (this.hp <= 0) {
                this.isDestroyed = true;
            }
            
            if (this.gameManager && this.gameManager.effects && this.gameManager.showDamageNumbers !== false) {
                // ⭐ Cor diferente se capturado
                const color = this.isCapturedByLeftWing ? 'gold' : 'red';
                
                this.gameManager.effects.push(new TextPopEffect(
                    this.getCenterX(), 
                    this.getCenterY() - 10, 
                    `${finalDamage.toFixed(0)}`, 
                    color, 
                    500
                ));
            }
            
        // 🔴 NOVO: Joia da Realidade ignora resistências
        if (this.realityDebuff && Date.now() < this.realityDebuff.endTime) {
            // Se source for Infinity Ultron, ignora armadura COMPLETAMENTE
            if (source && source.type === 'infinityultron') {
                // Não aplica redução de armadura
            } else {
                // Outros champions ganham 50% de armor penetration
                armorPen = Math.max(armorPen, this.realityDebuff.resistanceReduction);
            }
        } else {
            // Lógica normal de armadura...
            const effectiveArmor = Math.max(0, this.armor * (1 - armorPen));
            const damageReduction = effectiveArmor / (100 + effectiveArmor);
            finalDamage *= (1 - damageReduction);
        }

       // ⏳ NOVO: Dano dobrado durante Prisão Temporal (apenas de Infinity Ultron)
        if (this.timeVulnerable && source && source.type === 'infinityultron') {
            // ✅ ACESSO SEGURO SEM IMPORTAR Champion
            const timeStoneData = source.gameManager?.Champion?.championData?.infinityultron?.timeStone;
            
            if (timeStoneData) {
                finalDamage *= timeStoneData.damageMultiplier; // 2x dano
                
                // Efeito visual de dano temporal
                if (this.gameManager && this.gameManager.effects) {
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        this.getCenterX(),
                        this.getCenterY() - 40,
                        '⏳ TEMPORAL!',
                        'lime',
                        800
                    ));
                }
            } else {
                // Fallback: se não conseguir acessar, usa 2x mesmo assim
                finalDamage *= 2.0;
            }
        }
        
    }

        applyHack(duration) {
            // Implementa a lógica do debuff de Hack (ex: redução de velocidade, dano contínuo, etc.)
            
            // Define o status de hackeado
            this.isHacked = true;
            this.hackEndTime = Date.now() + duration;

            // Lógica adicional do Hack (Ex: Slow temporário, como exemplo)
            // Se o hack for um Slow
            this.isSlowed = true;
            this.slowFactor = 0.5; // Exemplo de 50% de slow
            this.slowEndTime = this.hackEndTime;

            // Você deve adicionar a lógica específica do "Hack" aqui.
            // O status visual (o ícone 🤖) já parece estar sendo tratado na função draw do Enemy
            // (conforme snippet do enemies.js: `if (this.isHacked) { ... this.ctx.fillText('🤖', 5, 5); }`)
        }


        applyStun(duration) {
            if (!this.isDebuffImmune) {
                this.isStunned = true;
                this.stunEndTime = Date.now() + duration;
            }
        }

        applyConfuse(duration) {
            if (!this.isDebuffImmune) {
                this.isConfused = true;
                this.confuseEndTime = Date.now() + duration;
                this.lastConfuseMoveTime = 0;
            }
        }

        applyPoison(damagePerTick, duration, tickRate) {
            if (!this.isDebuffImmune) {
                this.isPoisoned = true;
                this.poisonDamagePerTick = damagePerTick;
                this.poisonTickRate = tickRate;
                this.lastPoisonTick = Date.now();
                this.poisonEndTime = Date.now() + duration;
            }
        }

        applyBleed(damagePerTick, duration) {
            if (!this.isDebuffImmune) {
                this.isBleeding = true;
                this.bleedDamagePerTick = damagePerTick;
                this.bleedTickRate = 1000;
                this.lastBleedTick = Date.now();
                this.bleedEndTime = Date.now() + duration;
            }
        }

        // NOVO MÉTODO: Aplica Slow
        applySlow(factor, duration) {
            // Aplica o MAIOR fator de lentidão (menor valor de fator)
            if (Date.now() < this.slowEndTime) {
                this.slowFactor = Math.min(this.slowFactor, factor);
            } else {
                this.slowFactor = factor;
            }
            this.isSlowed = true;
            this.slowEndTime = Date.now() + duration;
        }   

        applyDisarm(duration) {
            if (!this.isDebuffImmune) {
                this.isDisarmed = true;
                this.disarmEndTime = Date.now() + duration;
            }
        }

        applyDisorient(duration) {
            if (!this.isDebuffImmune) {
                this.isConfuso = true;
                this.confusoEndTime = Date.now() + duration;
            }
        }

        applyInfest(duration, damageReduction) {
            if (!this.isDebuffImmune) {
                this.isHacked = true;
                this.hackedEndTime = Date.now() + duration;
                this.nanobotDamageReduction = damageReduction;
            }
        }

        applyMindControl(duration) {
            if (!this.isDebuffImmune) {
                this.isMindControlled = true;
                this.mindControlEndTime = Date.now() + duration;
            }
        }

        /**
         * Aplica o estado visual + referência de tier/memória da infecção.
         * Qualquer champion, ferramenta ou futuro sistema chama esse método.
         *
         * @param {number} duration   - duração em ms
         * @param {number} tier       - 0 a 4 (define intensidade visual)
         * @param {number} memory     - viralMemory no momento (escala visual)
        */
        applyViralInfection(duration, tier = 0, memory = 0) {
            this.isInfected      = true;
            this.infectedEndTime = Date.now() + duration;
            // Mantém o tier mais alto caso já esteja infectado
            this.infectedTier    = Math.max(this.infectedTier || 0, tier);
            this.infectedMemory  = Math.max(this.infectedMemory || 0, memory);
            if (!this._infGlitchOff) this._infGlitchOff = { x: 0, y: 0 };
        }

        /**
         * Desenha todos os efeitos visuais de infecção viral sobre o inimigo.
         * Chamado dentro do draw() quando this.isInfected === true.
         */
        _drawInfectedFX(ctx) {
            const now = Date.now();
            const tier = this.infectedTier || 0;
            const mem = this.infectedMemory || 0;
            const cx = this.radius;   // coords já em espaço local (translate feito pelo draw)
            const cy = this.radius;
            const r = this.radius;
            const t = now / 1000;

            // Tempo restante → fade out nos últimos 400 ms
            const remaining = this.infectedEndTime - now;
            const fadeAlpha = remaining < 400 ? remaining / 400 : 1;

            ctx.save();
            ctx.globalAlpha = fadeAlpha;

            // ── 1. GLITCH DE CORPO ────────────────────────────────────
            // Partes do corpo "duplicam" por 1 frame com offset digital
            if (Math.random() < 0.08 + tier * 0.04) {
                this._infGlitchOff.x = (Math.random() - 0.5) * (3 + tier * 1.5);
                this._infGlitchOff.y = (Math.random() - 0.5) * (2 + tier * 1.0);
            } else {
                this._infGlitchOff.x *= 0.7;
                this._infGlitchOff.y *= 0.7;
            }
            const gx = this._infGlitchOff.x;
            const gy = this._infGlitchOff.y;

            if (Math.abs(gx) > 0.5 && this.image && this.image.complete && !this.image.isFallback) {
                ctx.globalAlpha = fadeAlpha * 0.28;
                ctx.drawImage(this.image, gx, gy, this.width, this.height);
                ctx.globalAlpha = fadeAlpha;
            }

            // ── 2. DELAY FANTASMA (sombra seguindo o movimento) ───────
            if (tier >= 1) {
                const ghostAlpha = 0.18 + tier * 0.04;
                ctx.globalAlpha = fadeAlpha * ghostAlpha;
                ctx.fillStyle = '#00ff44';
                ctx.beginPath();
                ctx.arc(cx - gx * 2.5, cy - gy * 2.5, r * 0.92, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = fadeAlpha;
            }

            // ── 3. ANEL DIGITAL GIRANDO ───────────────────────────────
            // Anel hexagonal girando ao redor do peito/cabeça
            const ringRadius = r + 5 + tier * 1.5;
            const ringRot = t * (1.8 + tier * 0.4);
            const ringAlpha = 0.55 + 0.3 * Math.sin(t * 4);
            ctx.globalAlpha = fadeAlpha * ringAlpha;
            ctx.strokeStyle = tier >= 3 ? '#ff3300' : '#00ffaa';
            ctx.lineWidth = 1.5;
            ctx.shadowColor = tier >= 3 ? '#ff4400' : '#00ff66';
            ctx.shadowBlur = 8 + tier * 3;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
                const a = ringRot + (i / 6) * Math.PI * 2;
                const px = cx + Math.cos(a) * ringRadius;
                const py = cy + Math.sin(a) * ringRadius;
                i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.shadowBlur = 0;

            // Segundo anel interno (tier 2+)
            if (tier >= 2) {
                const r2 = ringRadius * 0.65;
                const rot2 = -t * 2.5;
                ctx.strokeStyle = '#33ffcc';
                ctx.lineWidth = 1;
                ctx.shadowColor = '#00ffaa';
                ctx.shadowBlur = 6;
                ctx.beginPath();
                for (let i = 0; i <= 6; i++) {
                    const a = rot2 + (i / 6) * Math.PI * 2;
                    const px = cx + Math.cos(a) * r2;
                    const py = cy + Math.sin(a) * r2;
                    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.stroke();
                ctx.shadowBlur = 0;
            }

            // ── 4. PARTÍCULAS — MICRO-DRONES PIXELADOS ───────────────
            const numDrones = 3 + tier * 2;
            for (let i = 0; i < numDrones; i++) {
                const angle = (i / numDrones) * Math.PI * 2 + t * (1.4 + i * 0.15);
                const dist = r + 8 + Math.sin(t * 3 + i) * 4;
                const px = cx + Math.cos(angle) * dist;
                const py = cy + Math.sin(angle) * dist;
                const dSize = 2.5 + Math.random() * 1.5;
                const dAlpha = 0.5 + 0.4 * Math.sin(t * 6 + i * 1.3);

                ctx.globalAlpha = fadeAlpha * dAlpha;
                ctx.fillStyle = '#00ffcc';
                ctx.shadowColor = '#00ff88';
                ctx.shadowBlur = 5;
                // Quadrado pixelado
                ctx.fillRect(px - dSize / 2, py - dSize / 2, dSize, dSize);
            }
            ctx.shadowBlur = 0;

            // ── 5. FRAGMENTOS DE CÓDIGO (caracteres quebrados) ────────
            const chars = ['01', '☣', '|>', '////', '0x', '<?', '>>'];
            const numChars = 2 + tier;
            ctx.font = `bold ${7 + tier}px monospace`;
            ctx.textAlign = 'center';
            for (let i = 0; i < numChars; i++) {
                const tOff = (t * (0.8 + i * 0.3) + i * 0.7) % 1;
                const angle = (i / numChars) * Math.PI * 2 + t * 0.5;
                const dist = r * (0.5 + tOff * 0.7);
                const px = cx + Math.cos(angle) * dist;
                const py = cy + Math.sin(angle) * dist;
                const cAlpha = Math.sin(tOff * Math.PI) * 0.9;

                ctx.globalAlpha = fadeAlpha * cAlpha;
                ctx.fillStyle = tier >= 3 ? '#ff6600' : '#00ff88';
                ctx.shadowColor = tier >= 3 ? '#ff3300' : '#00ff44';
                ctx.shadowBlur = 4;
                ctx.fillText(chars[i % chars.length], px, py);
            }
            ctx.shadowBlur = 0;

            // ── 6. PULSO VERDE/VERMELHO NO CONTORNO DO CORPO ─────────
            const pulseA = 0.25 + 0.25 * Math.sin(t * 5);
            ctx.globalAlpha = fadeAlpha * pulseA;
            ctx.strokeStyle = tier >= 3 ? `rgba(255,50,0,0.8)` : `rgba(0,255,100,0.8)`;
            ctx.lineWidth = 2 + tier * 0.5;
            ctx.shadowColor = tier >= 3 ? '#ff3300' : '#00ff44';
            ctx.shadowBlur = 12 + tier * 4;
            ctx.beginPath();
            ctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // ── 7. RAÍZES DIGITAIS LIGANDO AO CHÃO (tier 2+) ─────────
            if (tier >= 2) {
                const numRoots = 2 + tier;
                for (let i = 0; i < numRoots; i++) {
                    const rAngle = (i / numRoots) * Math.PI + Math.PI * 0.1;
                    const rx1 = cx + Math.cos(rAngle) * r;
                    const ry1 = cy + Math.sin(rAngle) * r;
                    const rx2 = cx + Math.cos(rAngle) * (r + 18 + tier * 4);
                    const ry2 = cy + Math.sin(rAngle) * (r + 18 + tier * 4);
                    const pulse = 0.4 + 0.5 * Math.sin(t * 4 + i * 1.5);

                    ctx.globalAlpha = fadeAlpha * pulse * 0.7;
                    ctx.strokeStyle = '#00ffaa';
                    ctx.lineWidth = 1.2;
                    ctx.shadowColor = '#00ff88';
                    ctx.shadowBlur = 6;
                    ctx.beginPath();
                    ctx.moveTo(rx1, ry1);
                    ctx.lineTo(rx2, ry2);
                    ctx.stroke();

                    // Ponto brilhante na ponta
                    ctx.fillStyle = '#aaffdd';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(rx2, ry2, 2, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
            }

            // ── 8. FUMAÇA DIGITAL SUBINDO (tier 3+) ──────────────────
            if (tier >= 3) {
                for (let i = 0; i < 4; i++) {
                    const fp = ((t * 0.8 + i * 0.25) % 1);
                    const fAlpha = Math.sin(fp * Math.PI) * 0.5;
                    const fAngle = (i / 4) * Math.PI * 2 + t;
                    const fDist = r * (0.3 + fp * 0.4);
                    const fx = cx + Math.cos(fAngle) * fDist;
                    const fy = cy + Math.sin(fAngle) * fDist - fp * 14;

                    ctx.globalAlpha = fadeAlpha * fAlpha;
                    ctx.fillStyle = tier >= 4 ? '#ff4400' : '#00ff66';
                    ctx.shadowColor = tier >= 4 ? '#ff2200' : '#00ff44';
                    ctx.shadowBlur = 5;
                    ctx.beginPath();
                    ctx.arc(fx, fy, 3 * (1 - fp * 0.6), 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
            }

            // ── 9. ÍCONE ☣ PULSANDO ACIMA DA CABEÇA ──────────────────
            const iconScale = 0.85 + 0.15 * Math.sin(t * 4);
            const iconAlpha = 0.7 + 0.3 * Math.sin(t * 3);
            ctx.globalAlpha = fadeAlpha * iconAlpha;
            ctx.font = `bold ${Math.round(11 * iconScale)}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillStyle = tier >= 3 ? '#ff3300' : '#00ffaa';
            ctx.shadowColor = tier >= 3 ? '#ff0000' : '#00ff66';
            ctx.shadowBlur = 8;
            ctx.fillText('☣', cx, -r - 6);
            ctx.shadowBlur = 0;

            ctx.restore();
        }


        applyBuff(type, value, duration) {
            if (type === 'damageReduction') {
                this.damageReductionBuff = value;
                this.damageReductionBuffEndTime = Date.now() + duration;
            }
        }

        update(deltaTime) {
            const now = Date.now(); 

            if (this.isInfected && Date.now() > this.infectedEndTime) {
            this.isInfected   = false;
            this.infectedTier = 0;
        }
    
            if (this.hp <= 0) {
                this.isDestroyed = true;
                return;
            }
            
            // Limpa debuffs expirados
            if (this.isStunned && Date.now() > this.stunEndTime) {
                this.isStunned = false;
            }
            // ⭐ NOVO: Limpa efeitos de Kate Bishop
            if (this.isTrapped && now > this.trapEndTime) {
                this.isTrapped = false;
            }
                    
             if (this.isBlinded && now > this.blindEndTime) {
                this.isBlinded = false;
                this.accuracyReduction = 0;
            }
            
            if (this.isShootingInterrupted && now > this.interruptEndTime) {
                this.isShootingInterrupted = false;
            }
            
            // Reseta dano recente
            if (this.recentDamage) {
                this.recentDamage *= 0.95; // Decai rapidamente
            }

           // 🔩 Atualiza partículas de derretimento da armadura de ferro
            if (this.ironArmorMeltParticles && this.ironArmorMeltParticles.length > 0) {
                const dt = deltaTime / 1000;
                this.ironArmorMeltParticles = this.ironArmorMeltParticles.filter(p => {
                    p.x    += p.vx * dt;
                    p.y    += p.vy * dt;
                    p.vy   += (p.isSpark ? 200 : 120) * dt; // gravidade
                    p.vx   *= (p.isSpark ? 0.92 : 0.97);    // atrito horizontal
                    p.angle = (p.angle || 0) + (p.spin || 0) * dt;
                    p.life -= dt * (p.isSpark ? 4.0 : 1.4);
                    return p.life > 0;
                });
            }
                // Se isConfuso e isConfused forem o mesmo debuff: USE APENAS UM.
            // Assumindo que isConfused é o correto (limpando o isConfuso também, por segurança)
            if (this.isConfused && now > this.confuseEndTime) {
                this.isConfused = false;
            }
            if (this.isConfuso && now > this.confusoEndTime) {
                this.isConfuso = false;
            }
            if (this.isPoisoned && Date.now() > this.poisonEndTime) {
                this.isPoisoned = false;
            }
            if (this.isBleeding && Date.now() > this.bleedEndTime) {
                this.isBleeding = false;
            }
        // Limpa Slow
            if (this.isSlowed && now > this.slowEndTime) {
                this.isSlowed = false;
                this.slowFactor = 1;
            }
            if (this.isDisarmed && Date.now() > this.disarmEndTime) {
                this.isDisarmed = false;
            }
            
            if (this.isHacked && Date.now() > this.hackedEndTime) {
                this.isHacked = false;
                this.nanobotDamageReduction = 0;
            }
            if (this.isMindControlled && Date.now() > this.mindControlEndTime) {
                this.isMindControlled = false;
            }
            if (this.damageReductionBuff > 0 && Date.now() > this.damageReductionBuffEndTime) {
                this.damageReductionBuff = 0;
            }

            // --- DANO PERIÓDICO ---
            // Aplica dano de veneno/sangramento (OK)
            if (this.isPoisoned && now - this.lastPoisonTick > this.poisonTickRate) {
                this.takeDamage(this.poisonDamagePerTick, { id: 'poison', type: 'effect' });
                this.lastPoisonTick = now;
            }
            if (this.isBleeding && now - this.lastBleedTick > this.bleedTickRate) {
                this.takeDamage(this.bleedDamagePerTick, { id: 'bleed', type: 'effect' });
                this.lastBleedTick = now;
            } 
            // No método update() da classe Enemy, ADICIONE antes do movimento:

            // 💠 Sistema de Puxão pela Joia do Espaço
            if (this.isPulledBySpaceStone && this.spaceStoneTarget) {
                const targetX = this.spaceStoneTarget.x;
                const targetY = this.spaceStoneTarget.y;
                const dist = Math.hypot(targetX - this.getCenterX(), targetY - this.getCenterY());
                
                if (dist > 30) {
                    // Puxa em direção ao Ultron
                    const angle = Math.atan2(targetY - this.getCenterY(), targetX - this.getCenterX());
                    const pullAmount = this.spaceStonePullSpeed * (deltaTime / 1000);
                    
                    this.x += Math.cos(angle) * pullAmount;
                    this.y += Math.sin(angle) * pullAmount;
                    
                    // Efeito visual de arrasto
                    if (Math.random() < 0.2) {
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            this.getCenterX(),
                            this.getCenterY(),
                            15,
                            'cyan',
                            300
                        ));
                    }
                } else {
                    // Chegou perto, para o puxão
                    this.isPulledBySpaceStone = false;
                    this.vel = this.originalSpeed;
                }
            }

              // ⭐ CORREÇÃO: Verifica se chegou ao final do mapa
            if (this.pathIndex >= this.path.length) {
                if (!this.reachedEnd) {
                    this.reachedEnd = true;
                    this.passedBase = true;
                }
                return;
            }
            

            // MOVIMENTO - Simplificado e corrigido
            if (!this.isAlive) return;

            // Se estiver atordoado, não se move
            if (this.isStunned || this.isDestroyed) return; 

            // Calcula velocidade efetiva
            let currentSpeed = this.vel;
            if (this.isSlowed) {
                currentSpeed *= (this.slowFactor);
            }
            // 🔩 Armadura de ferro pesa: reduz velocidade proporcionalmente
            if (this.ironArmor > 0 && this.maxIronArmor > 0) {
                const armorWeight = 0.45 + (this.ironArmor / this.maxIronArmor) * 0.30;
                // armadura cheia = 75% da vel; meia armadura = ~60%; rota = 45%
                currentSpeed *= armorWeight;
                // Dissipa calor ao longo do tempo
                this.ironArmorHeatLevel = Math.max(0, (this.ironArmorHeatLevel || 0) - (deltaTime / 1000) * 0.12);
            }

            const moveAmount = currentSpeed * (deltaTime / 1000);

        // Se estiver confuso, tem um movimento aleatório de curta duração
            if (this.isConfused) {
                if (now - this.lastConfuseMoveTime > this.confuseMoveDuration) {
                    this.targetX = this.x + (Math.random() - 0.5) * 50;
                    this.targetY = this.y + (Math.random() - 0.5) * 50;
                    this.lastConfuseMoveTime = now;
                }
            } else if (this.pathIndex < this.path.length) {
                // Move para o próximo ponto do caminho (padrão)
                this.targetX = this.path[this.pathIndex].x;
                this.targetY = this.path[this.pathIndex].y;
            } else {
                // Chegou ao fim do caminho (base)
                this.passedBase = true;
                this.isDestroyed = true; 
                return;
            }
        
            // Movimento normal ao longo do caminho
            const targetPoint = { x: this.targetX, y: this.targetY };
            const dx = targetPoint.x - this.x; // Usando this.x/y para movimento
            const dy = targetPoint.y - this.y;
            const distance = Math.hypot(dx, dy);

            if (distance <= moveAmount) {
                // Chegou ao ponto, avança para o próximo
                this.x = targetPoint.x;
                this.y = targetPoint.y;
                
                // Só avança o pathIndex se não estiver confuso, e se houver mais pontos
                if (!this.isConfused && this.pathIndex < this.path.length) { 
                    this.pathIndex++;
                }
                
                if (!this.isConfused && this.pathIndex >= this.path.length) {
                    this.passedBase = true;
                    this.isAlive = false;
                    this.isDestroyed = true; 
                }
            } else {
                // Move em direção ao ponto
                const angle = Math.atan2(dy, dx);
                this.x += Math.cos(angle) * moveAmount;
                this.y += Math.sin(angle) * moveAmount;
            }

        // NOVO: Sistema de ataque aos campeões
   
// NOVO: Sistema de ataque aos campeões
// Em enemies.js - No final do método update(), SUBSTITUA toda a seção de ataque:

// NOVO: Sistema de ataque aos campeões
if (this.attackCooldown > 0) {
    this.attackCooldown -= deltaTime;
}

if (this.attackCooldown <= 0 && !this.isStunned && !this.isConfused) {
    // ⭐ MUDANÇA: Busca QUALQUER champion dentro do alcance
    let possibleTargets = [];
    
    if (this.gameManager && this.gameManager.champions) {
         //console.log('🔍 Inimigo', this.type, 'em', this.getCenterX().toFixed(0), ',', this.getCenterY().toFixed(0));
        //console.log('   Champions disponíveis:', this.gameManager.champions.length);
        
        let nearestChampion = null;
        let minDist = this.attackRange;
        
            
        this.gameManager.champions.forEach((champion, index) => {
            // ⭐ VERIFICAÇÃO DETALHADA
            if (!champion) {
                //console.log('   Champion', index, ': NULL');
                return;
            }
            
            if (champion.hp === undefined || champion.hp <= 0) {
                //console.log('   Champion', index, champion.type, ': MORTO (HP:', champion.hp, ')');
                return;
            }
            
            // Verifica se tem os métodos necessários
            if (!champion.getCenterX || !champion.getCenterY) {
                //console.log('   Champion', index, champion.type, ': SEM MÉTODOS getCenterX/Y');
                return;
            }
            
           // Ignora Sue Storm se estiver invisível
            if (champion.isInvisible && champion.type === 'invisiblewoman') {
                return;
            }

            // 🐆 Camuflagem verdadeira (ex: Juramento das Dora do Pantera Negra)
            if (champion.trueInvisible && !this.canSeeInvisible) {
                return;
            }

            // Ignora aliados com Protocolo Fantasma do Nick Fury
            

            // Ignora aliados com Protocolo Fantasma do Nick Fury
            // (se houver outros alvos válidos, este bloco os pula —
            //  o fallback no final garante que não fiquem sem alvo)
            if (champion.phantomCloaked) {
                return;
            }
            
            const dist = Math.hypot(
                this.getCenterX() - champion.getCenterX(),
                this.getCenterY() - champion.getCenterY()
            );
            
            //console.log('   Champion', champion.type, 'dist:', dist.toFixed(1), '(alcance:', this.attackRange, ')');
            
            // ⭐ Só considera se está DENTRO DO ALCANCE
            if (dist < minDist) {
                minDist = dist;
                nearestChampion = champion;
            }
            // ⭐ SE ESTÁ NO ALCANCE, adiciona à lista
            if (dist < this.attackRange) {
                possibleTargets.push({
                    champion: champion,
                    distance: dist
                });
            }
   }); // ← fecha o forEach de champions — NÃO MUDE ESTA LINHA

    // ⭐ Tropas aliadas também são alvos válidos
    if (this.gameManager.troopRegistry) {
        for (const troop of this.gameManager.troopRegistry._troops.values()) {
            if (!troop.isAlive || troop.hp <= 0 || troop.isDestroyed) continue;
            if (!troop.getCenterX || !troop.getCenterY) continue;

            if (troop.trueInvisible && !this.canSeeInvisible) continue; // 🐆 NOVO


            const dist = Math.hypot(
                this.getCenterX() - troop.getCenterX(),
                this.getCenterY() - troop.getCenterY()
            );

            if (dist < this.attackRange) {
                possibleTargets.push({
                    champion: troop,   // mesma interface — tem getCenterX, takeDamage
                    distance: dist
                });
            }
        }
    }
}
    
    // Se encontrou champions no alcance, escolhe um aleatório
    if (possibleTargets.length > 0) {
        // ⭐ ALEATORIZA: Escolhe um target aleatório da lista
        const randomIndex = Math.floor(Math.random() * possibleTargets.length);
        const targetData = possibleTargets[randomIndex];
        const targetChampion = targetData.champion;
    
                  
        // Verifica redução de precisão (granada de fumaça)
        const missChance = this.accuracyReduction || 0;
        if (Math.random() > missChance) {
            const projectile = {
                x: this.getCenterX(),
                y: this.getCenterY(),
                targetX: targetChampion.getCenterX(),
                targetY: targetChampion.getCenterY(),
                target: targetChampion,              // ← referência direta ao alvo real
                speed: 300,
                damage: this.data.baseDamage || 5,
                owner: this,
                type: 'enemyBullet',
                radius: 5,
                color: 'red',
                spawnTime: Date.now(),
                lifespan: 3000
            };
            
            if (!this.gameManager.enemyProjectiles) {
                this.gameManager.enemyProjectiles = [];
            }
            
            this.gameManager.enemyProjectiles.push(projectile);
            //console.log('✅ Projétil criado! Total:', this.gameManager.enemyProjectiles.length);

        } else {
                //console.log('❌ Tiro errou devido à fumaça!');
            }
            
            this.attackCooldown = this.attackSpeed;
        } else {
            //console.log('❌ Nenhum champion no alcance de', this.attackRange);
        }
    } else {
        //console.log('❌ gameManager ou champions não existe!');
    }
}

        
draw(ctx) {
            ctx.save();
            ctx.translate(this.x, this.y);

            // Heat visual
    if (this.heatStacks > 0) {
        const data = Champion.championData.tochahumana;
        const heatPercent = this.heatStacks / data.overheatMaxStacks;
        
        ctx.save();
        
        // Barra de heat
        const heatBarY = this.y - 10;
        const heatBarWidth = this.radius * 2;
        
        // Fundo
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(this.x - this.radius, heatBarY, heatBarWidth, 3);
        
        // Barra (amarelo → laranja → vermelho)
        let heatColor = '#ffff00'; // Amarelo
        if (heatPercent > 0.66) {
            heatColor = '#ff0000'; // Vermelho
        } else if (heatPercent > 0.33) {
            heatColor = '#ff6600'; // Laranja
        }
        
        ctx.fillStyle = heatColor;
        ctx.shadowColor = heatColor;
        ctx.shadowBlur = 8;
        ctx.fillRect(this.x - this.radius, heatBarY, heatBarWidth * heatPercent, 3);
        
        // Rachaduras de lava (se alto)
        if (heatPercent > 0.7) {
            const time = Date.now();
            const glowIntensity = 0.3 + Math.sin(time / 100) * 0.2;
            
            ctx.fillStyle = `rgba(255, 50, 0, ${glowIntensity})`;
            ctx.beginPath();
            ctx.arc(this.getCenterX(), this.getCenterY(), this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Contador
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(
            `🔥${this.heatStacks}`,
            this.getCenterX(),
            heatBarY - 2
        );
        
        ctx.restore();
    }

    // ⭐ NOVO: EFEITOS VISUAIS PARA INIMIGOS
    const time = Date.now() / 1000;
    
    // ===============================
    // AURA VERMELHA (inimigos comuns)
    // ===============================
    if (this.type !== 'tank') {
        const auraSize = 35 + Math.sin(time * 3) * 3;
        const auraGradient = ctx.createRadialGradient(
            this.radius, this.radius, 0,
            this.radius, this.radius, auraSize
        );
        auraGradient.addColorStop(0, 'rgba(255, 0, 0, 0.15)');
        auraGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
        
        ctx.fillStyle = auraGradient;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, auraSize, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // ===============================
    // EFEITO ESPECIAL PARA TANKS (AURA ROXA)
    // ===============================
    if (this.type === 'tank') {
        const tankAuraSize = 45 + Math.sin(time * 2) * 5;
        const tankGradient = ctx.createRadialGradient(
            this.radius, this.radius, 0,
            this.radius, this.radius, tankAuraSize
        );
        tankGradient.addColorStop(0, 'rgba(139, 0, 0, 0.3)');
        tankGradient.addColorStop(0.5, 'rgba(139, 0, 0, 0.2)');
        tankGradient.addColorStop(1, 'rgba(139, 0, 0, 0)');
        
        ctx.fillStyle = tankGradient;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, tankAuraSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Partículas orbitando
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI * 2 / 4) * i + time * 1.5;
            const particleDist = 30 + Math.sin(time * 4 + i) * 3;
            const px = this.radius + Math.cos(angle) * particleDist;
            const py = this.radius + Math.sin(angle) * particleDist;
            
            ctx.fillStyle = 'rgba(139, 0, 0, 0.7)';
            ctx.beginPath();
            ctx.arc(px, py, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    // ===============================
    // EFEITO ESPECIAL PARA DRONES (ENERGIA AZUL)
    // ===============================
    if (this.type === 'drone') {
        const droneGlow = 0.5 + Math.sin(time * 5) * 0.3;
        ctx.strokeStyle = `rgba(100, 150, 255, ${droneGlow})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, this.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
    }
    
// ===============================
    // 🔩 ARMADURA DE FERRO VISUAL
    // ===============================
    if (this.ironArmor > 0 && this.maxIronArmor > 0) {
        const armorPct  = this.ironArmor / this.maxIronArmor;
        const heat      = this.ironArmorHeatLevel || 0;
        const t2        = Date.now() / 1000;
        const hitAge    = (Date.now() - (this.ironArmorLastHitTime || 0)) / 300; // 0-1 rapidamente
        const hitFlash  = Math.max(0, 1 - hitAge);

        // ── 1. CAMADA BASE METÁLICA (cobre o inimigo como uma placa) ──
        // Mistura cinza-aço com laranja incandescente conforme heat
        const baseR = Math.round(90  + heat * 165);
        const baseG = Math.round(95  + heat * 40);
        const baseB = Math.round(110 - heat * 80);
        ctx.save();
        ctx.globalAlpha = 0.72 * armorPct;
        // Gradiente radial simulando placa côncava iluminada
        const plateGrad = ctx.createRadialGradient(
            this.radius * 0.7, this.radius * 0.6, 0,
            this.radius,       this.radius,       this.radius * 1.15
        );
        plateGrad.addColorStop(0,   `rgba(${baseR+60},${baseG+60},${baseB+60},0.85)`);
        plateGrad.addColorStop(0.45,`rgba(${baseR},${baseG},${baseB},0.75)`);
        plateGrad.addColorStop(1,   `rgba(${Math.max(0,baseR-40)},${Math.max(0,baseG-40)},${Math.max(0,baseB-40)},0.55)`);
        ctx.fillStyle = plateGrad;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, this.radius + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ── 2. BRILHO DE IMPACTO (flash branco/laranja ao ser atingido) ──
        if (hitFlash > 0) {
            ctx.save();
            const flashColor = this.ironArmorIsFireHit
                ? `rgba(255,150,30,${hitFlash * 0.6})`
                : `rgba(220,220,255,${hitFlash * 0.55})`;
            ctx.globalAlpha = 1;
            ctx.fillStyle   = flashColor;
            ctx.shadowColor = this.ironArmorIsFireHit ? '#FF6600' : '#AACCFF';
            ctx.shadowBlur  = 20 * hitFlash;
            ctx.beginPath();
            ctx.arc(this.radius, this.radius, this.radius + 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 3. CONTORNO PRINCIPAL DA PLACA ──
        ctx.save();
        // Cor do contorno: prata pura → laranja conforme heat
        const rimR = Math.round(180 + heat * 75);
        const rimG = Math.round(185 - heat * 80);
        const rimB = Math.round(200 - heat * 150);
        ctx.strokeStyle = `rgba(${rimR},${rimG},${rimB},${0.85 * armorPct})`;
        ctx.lineWidth   = 3 + armorPct * 1.5;
        ctx.shadowColor = heat > 0.4
            ? `rgba(255,${Math.round(120-heat*100)},0,0.9)`
            : 'rgba(160,170,200,0.9)';
        ctx.shadowBlur  = 10 + heat * 14;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, this.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();

        // ── 4. ANEL EXTERNO GIRANDO (parafusos magnéticos) ──
        ctx.save();
        ctx.translate(this.radius, this.radius);
        // Anel principal
        ctx.rotate(t2 * 0.9);
        ctx.strokeStyle = `rgba(${rimR},${rimG},${rimB},${0.6 * armorPct})`;
        ctx.lineWidth   = 2.5;
        ctx.shadowColor = heat > 0.3 ? `rgba(255,100,0,0.7)` : 'rgba(180,180,210,0.6)';
        ctx.shadowBlur  = 8;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // 6 "parafusos" no anel
        for (let _b = 0; _b < 6; _b++) {
            const ba = (_b / 6) * Math.PI * 2;
            const bx = Math.cos(ba) * (this.radius + 10);
            const by = Math.sin(ba) * (this.radius + 10);
            ctx.fillStyle = `rgba(200,200,215,${0.8 * armorPct})`;
            ctx.beginPath();
            ctx.arc(bx, by, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Anel interno contra-girando (incandescente quando heat alto)
        ctx.rotate(-t2 * 1.6);
        if (heat > 0.2) {
            ctx.strokeStyle = `rgba(255,${Math.round(180 - heat * 180)},0,${heat * 0.8 * armorPct})`;
            ctx.lineWidth   = 2;
            ctx.shadowColor = '#FF5500';
            ctx.shadowBlur  = 12 * heat;
            ctx.setLineDash([4, 7]);
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;
        }
        ctx.shadowBlur = 0;
        ctx.restore();

        // ── 5. RACHADURAS PERMANENTES NA PLACA ──
        if (this.ironArmorCracks && this.ironArmorCracks.length > 0) {
            ctx.save();
            this.ironArmorCracks.forEach(crack => {
                // A rachadura fica mais brilhante conforme heat (metal incandescente nas fendas)
                const crackAlpha = 0.7 + heat * 0.3;
                const innerGlow  = heat > 0.3;
                ctx.beginPath();
                ctx.moveTo(crack.x1, crack.y1);
                ctx.lineTo(crack.x2, crack.y2);
                if (crack.hasBranch) {
                    const midX = (crack.x1 + crack.x2) / 2;
                    const midY = (crack.y1 + crack.y2) / 2;
                    ctx.moveTo(midX, midY);
                    ctx.lineTo(crack.bx, crack.by);
                }
                ctx.strokeStyle = innerGlow
                    ? `rgba(255,${Math.round(80+heat*100)},0,${crackAlpha})`
                    : `rgba(30,30,30,${crackAlpha})`;
                ctx.lineWidth   = crack.width;
                if (innerGlow) {
                    ctx.shadowColor = `rgba(255,80,0,0.9)`;
                    ctx.shadowBlur  = 6 + heat * 8;
                }
                ctx.stroke();
                ctx.shadowBlur = 0;

                // Brilho interno das fendas (lava)
                if (innerGlow) {
                    ctx.beginPath();
                    ctx.moveTo(crack.x1, crack.y1);
                    ctx.lineTo(crack.x2, crack.y2);
                    ctx.strokeStyle = `rgba(255,200,0,${heat * 0.55})`;
                    ctx.lineWidth   = crack.width * 0.4;
                    ctx.stroke();
                }
            });
            ctx.restore();
        }

        // ── 6. FUMAÇA / VAPOR SAINDO DAS RACHADURAS (quando heat > 0.4) ──
        if (heat > 0.4 && this.ironArmorCracks && this.ironArmorCracks.length > 0) {
            const numSmoke = Math.floor(heat * 4);
            for (let _sm = 0; _sm < numSmoke; _sm++) {
                const crack = this.ironArmorCracks[_sm % this.ironArmorCracks.length];
                if (!crack) continue;
                const smAlpha = (heat - 0.4) * 0.6 * (0.4 + Math.sin(t2 * 3 + _sm) * 0.3);
                const smOff   = ((t2 * 0.8 + _sm * 0.37) % 1);
                const smX     = crack.x2 + Math.cos(t2 + _sm) * 3;
                const smY     = crack.y2 - smOff * 14;
                const smR     = 3 + smOff * 6;
                ctx.save();
                ctx.globalAlpha = smAlpha * (1 - smOff);
                ctx.fillStyle   = `rgba(255,${Math.round(120+heat*80)},30,1)`;
                ctx.shadowColor = '#FF4400';
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                ctx.arc(smX, smY, smR, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
                ctx.restore();
            }
        }

        // ── 7. BARRA DE ARMADURA (cinza prata, acima da HP bar) ──
        const bW = this.width;
        const bH = 5;
        const bX = 0;
        const bY = -18;
        // Fundo escuro
        ctx.fillStyle = 'rgba(0,0,0,0.75)';
        ctx.fillRect(bX, bY, bW, bH);
        // Gradiente da barra: prata → laranja conforme heat
        const barGrad = ctx.createLinearGradient(bX, bY, bX + bW * armorPct, bY);
        barGrad.addColorStop(0,   `rgba(${rimR},${rimG},${rimB},1)`);
        barGrad.addColorStop(1,   heat > 0.3
            ? `rgba(255,${Math.round(160-heat*160)},0,1)`
            : `rgba(140,145,165,1)`);
        ctx.fillStyle = barGrad;
        ctx.fillRect(bX, bY, bW * armorPct, bH);
        // Brilho topo
        ctx.fillStyle = `rgba(255,255,255,0.25)`;
        ctx.fillRect(bX, bY, bW * armorPct, bH / 2);
        // Contorno
        ctx.strokeStyle = 'rgba(80,85,100,0.9)';
        ctx.lineWidth   = 1;
        ctx.strokeRect(bX, bY, bW, bH);
        // Ícone + texto
        ctx.fillStyle   = `rgba(${rimR},${rimG},${rimB},0.95)`;
        ctx.font        = 'bold 8px Arial';
        ctx.textAlign   = 'center';
        ctx.fillText(`🔩 ${Math.ceil(this.ironArmor)}`, this.radius, bY - 2);
    }

    // Partículas de derretimento / lascas da armadura
    if (this.ironArmorMeltParticles && this.ironArmorMeltParticles.length > 0) {
        this.ironArmorMeltParticles.forEach(p => {
            const localX = p.x - this.x;
            const localY = p.y - this.y;
            ctx.save();
            ctx.globalAlpha = Math.pow(p.life, 0.7) * 0.95;
            ctx.translate(localX, localY);
            ctx.rotate(p.angle || 0);

            if (p.isSpark) {
                // Faísca: linha fina brilhante
                ctx.strokeStyle = p.color;
                ctx.shadowColor = p.glow;
                ctx.shadowBlur  = 10;
                ctx.lineWidth   = 1;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(p.vx * 0.02, p.vy * 0.02);
                ctx.stroke();
            } else if (p.isFire) {
                // Gota de metal derretido: oval com glow laranja
                const sz = p.size * (0.5 + p.life * 0.6);
                const g  = ctx.createRadialGradient(0, 0, 0, 0, 0, sz);
                g.addColorStop(0,   `rgba(255,255,200,${p.life})`);
                g.addColorStop(0.4, p.color);
                g.addColorStop(1,   `rgba(80,20,0,0)`);
                ctx.fillStyle   = g;
                ctx.shadowColor = p.glow;
                ctx.shadowBlur  = 12;
                ctx.beginPath();
                ctx.ellipse(0, 0, sz * 0.55, sz, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                // Lasca de metal: polígono irregular cinza
                const sz = p.size * (0.4 + p.life * 0.7);
                ctx.fillStyle   = p.color;
                ctx.shadowColor = p.glow;
                ctx.shadowBlur  = 6;
                ctx.beginPath();
                // Forma de lasca (triângulo irregular)
                ctx.moveTo(0, -sz);
                ctx.lineTo( sz * 0.6,  sz * 0.4);
                ctx.lineTo(-sz * 0.5,  sz * 0.6);
                ctx.closePath();
                ctx.fill();
            }
            ctx.shadowBlur = 0;
            ctx.restore();
        });
    }

    // ===============================
    // BORDA VERMELHA PARA TODOS
    // ===============================
    // ===============================
    // 🔩 ARMADURA DE FERRO VISUAL
    // ===============================
    if (this.ironArmor > 0 && this.maxIronArmor > 0) {
        const armorPct = this.ironArmor / this.maxIronArmor;
        const t2 = Date.now() / 1000;

        // Aura metálica prateada
        const metalGlow = 0.3 + Math.sin(t2 * 4) * 0.15;
        const armorGrad = ctx.createRadialGradient(
            this.radius, this.radius, this.radius * 0.5,
            this.radius, this.radius, this.radius + 12
        );
        armorGrad.addColorStop(0,   `rgba(180,180,200,0)`);
        armorGrad.addColorStop(0.6, `rgba(160,160,180,${metalGlow * armorPct})`);
        armorGrad.addColorStop(1,   `rgba(220,220,240,${(metalGlow + 0.2) * armorPct})`);
        ctx.fillStyle = armorGrad;
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, this.radius + 12, 0, Math.PI * 2);
        ctx.fill();

        // Anel metálico externo girando
        ctx.save();
        ctx.translate(this.radius, this.radius);
        ctx.rotate(t2 * 1.2);
        ctx.strokeStyle = `rgba(200,200,210,${0.7 * armorPct})`;
        ctx.lineWidth   = 3;
        ctx.shadowColor = 'silver';
        ctx.shadowBlur  = 10;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur  = 0;

        // Segundo anel contra-rotando (mais fino)
        ctx.rotate(-t2 * 2.0);
        ctx.strokeStyle = `rgba(255,160,60,${0.45 * armorPct})`;
        ctx.lineWidth   = 1.5;
        ctx.setLineDash([3, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Faíscas magnéticas orbitando
        const numSparks = 5;
        for (let _s = 0; _s < numSparks; _s++) {
            const sparkAngle = (_s / numSparks) * Math.PI * 2 + t2 * 2.5;
            const sparkDist  = this.radius + 10 + Math.sin(t2 * 5 + _s) * 3;
            const sx = this.radius + Math.cos(sparkAngle) * sparkDist;
            const sy = this.radius + Math.sin(sparkAngle) * sparkDist;
            const sparkAlpha = (0.5 + Math.sin(t2 * 8 + _s * 1.3) * 0.4) * armorPct;
            ctx.fillStyle = `rgba(200,200,230,${sparkAlpha})`;
            ctx.shadowColor = 'rgba(180,180,255,0.9)';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // Barra de armadura (cinza, acima da barra de HP)
        const barW  = this.width;
        const barH  = 4;
        const barX  = 0;
        const barY  = -17;
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = `rgba(180,180,200,${0.9})`;
        ctx.fillRect(barX, barY, barW * armorPct, barH);
        // Brilho na barra
        ctx.fillStyle = `rgba(255,255,255,0.3)`;
        ctx.fillRect(barX, barY, barW * armorPct, barH / 2);
        ctx.strokeStyle = 'rgba(100,100,120,0.8)';
        ctx.lineWidth   = 1;
        ctx.strokeRect(barX, barY, barW, barH);
        // Ícone
        ctx.fillStyle   = 'rgba(220,220,230,0.95)';
        ctx.font        = '8px Arial';
        ctx.textAlign   = 'center';
        ctx.fillText('🔩', this.radius, barY - 2);
    }

    // Partículas de derretimento da armadura
    if (this.ironArmorMeltParticles && this.ironArmorMeltParticles.length > 0) {
        this.ironArmorMeltParticles.forEach(p => {
            ctx.save();
            ctx.globalAlpha = p.life * 0.9;
            ctx.fillStyle   = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            // Forma de gota: oval levemente achatada
            ctx.ellipse(
                p.x - this.x, p.y - this.y,
                p.size * 0.6, p.size * (0.8 + p.life * 0.4),
                Math.atan2(p.vy, p.vx + 0.001),
                0, Math.PI * 2
            );
            ctx.fill();
            ctx.shadowBlur  = 0;
            ctx.restore();
        });
    }

    // ===============================
    // BORDA VERMELHA PARA TODOS
    // ===============================
    const borderPulse = 0.4 + Math.sin(time * 4) * 0.2;
    ctx.strokeStyle = `rgba(255, 50, 50, ${borderPulse})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(255, 0, 0, 0.6)';
    ctx.shadowBlur = 8;
    
    if (this.type === 'tank') {
        // Borda mais grossa para tanks
        ctx.lineWidth = 3;
        ctx.shadowBlur = 12;
    }
    
    ctx.beginPath();
    ctx.arc(this.radius, this.radius, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // ===============================
    // DESENHA A IMAGEM DO INIMIGO
    // ===============================
    if (this.image.complete && !this.image.isFallback) {
        ctx.drawImage(this.image, 0, 0, this.width, this.height);
    } else {
        // Fallback para um círculo colorido
        const colorMap = {
            doombot: 'darkgray',
            drone: 'lightgray',
            normal: 'blue',
            fast: 'purple',
            tank: 'darkred'
        };
        ctx.fillStyle = colorMap[this.type] || 'black';
        ctx.beginPath();
        ctx.arc(this.radius, this.radius, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'white';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.type.charAt(0).toUpperCase(), this.radius, this.radius);
    }
    
    // ⭐ NOVO: ÍCONE DE PERIGO PARA TANKS
    if (this.type === 'tank') {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.9)';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255, 0, 0, 1)';
        ctx.shadowBlur = 8;
        ctx.fillText('⚠️', this.radius, -8);
        ctx.shadowBlur = 0;
    }
    
    // ⭐ NOVO: ÍCONE DE VELOCIDADE PARA FAST
    if (this.type === 'fast') {
        ctx.fillStyle = 'rgba(255, 100, 255, 0.9)';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255, 100, 255, 0.8)';
        ctx.shadowBlur = 6;
        ctx.fillText('💨', this.radius, -8);
        ctx.shadowBlur = 0;
    }
       

            // Desenha a imagem do inimigo ou fallback
            if (this.image.complete && !this.image.isFallback) {
                ctx.drawImage(this.image, 0, 0, this.width, this.height);
            } else {
                // Fallback para um círculo colorido
                const colorMap = {
                    doombot: 'darkgray',
                    drone: 'lightgray',
                    normal: 'blue',
                    fast: 'purple',
                    tank: 'darkred'
                };
                ctx.fillStyle = colorMap[this.type] || 'black';
                ctx.beginPath();
                ctx.arc(this.radius, this.radius, this.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = 'white';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(this.type.charAt(0).toUpperCase(), this.radius, this.radius);
            }
            
            // ✅ Barra de vida (controlada por configuração)
            const healthBarWidth = this.width;
            const healthBarHeight = 5;
            const healthBarY = -10;
            if (window.gameManager?.showHealthBars !== false) {
                ctx.fillStyle = 'red';
                ctx.fillRect(0, healthBarY, healthBarWidth, healthBarHeight);
                ctx.fillStyle = 'lime';
                ctx.fillRect(0, healthBarY, healthBarWidth * (this.hp / this.maxHp), healthBarHeight);
                ctx.strokeStyle = 'black';
                ctx.lineWidth = 1;
                ctx.strokeRect(0, healthBarY, healthBarWidth, healthBarHeight);
            }

            // ✅ Nome do inimigo (controlado por configuração)
            if (window.gameManager?.showEnemyNames === true) {
                ctx.font = 'bold 10px Arial';
                ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(255,255,255,0.9)';
                ctx.shadowColor = 'black';
                ctx.shadowBlur = 3;
                ctx.fillText(this.type.toUpperCase(), this.radius, healthBarY - 4);
                ctx.shadowBlur = 0;
            }

            // ✅ Ícones de status (controlados por configuração)
            if (window.gameManager?.showStatusIcons !== false) {
                ctx.font = '16px Arial';
                ctx.textAlign = 'center';
                let statusIconY = healthBarY - 5;

                if (this.isConfuso || this.isConfused) {
                    ctx.fillStyle = 'rgba(255, 255, 0, 1)';
                    ctx.fillText('?', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isStunned) {
                    ctx.fillStyle = 'rgba(100, 200, 255, 1)';
                    ctx.fillText('✨', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isBleeding) {
                    ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
                    ctx.beginPath();
                    ctx.arc(this.width - 5, 5, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (this.isPoisoned) {
                    ctx.fillStyle = 'rgba(0, 255, 0, 0.6)';
                    ctx.beginPath();
                    ctx.arc(this.width - 5, this.height - 5, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (this.isSlowed) {
                    ctx.fillStyle = 'rgba(100, 100, 255, 0.6)';
                    ctx.font = '16px Arial';
                    ctx.fillText('🐌', 5, this.height - 5);
                }
                if (this.isHacked) {
                    ctx.fillStyle = 'rgba(100, 100, 100, 0.7)';
                    ctx.font = '16px Arial';
                    ctx.fillText('🤖', 5, 5);
                }
                if (this.isDisarmed) {
                    ctx.fillText('🚫', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isMindControlled) {
                    ctx.fillText('🧠', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isDebuffImmune) {
                    ctx.fillText('✨', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isTrapped) {
                    ctx.fillStyle = 'rgba(147, 112, 219, 1)';
                    ctx.fillText('🕸️', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isBlinded) {
                    ctx.fillStyle = 'rgba(240, 230, 140, 1)';
                    ctx.fillText('💫', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isDisarmed) {
                    ctx.fillText('🔇', this.radius, statusIconY);
                    statusIconY -= 20;
                }
                if (this.isCapturedByLeftWing) {
                    ctx.fillStyle = 'rgba(0, 150, 255, 1)';
                    ctx.fillText('🎯', this.radius, statusIconY);
                    statusIconY -= 20;
                    const pulse = Math.sin(Date.now() / 150) * 0.3 + 0.7;
                    ctx.strokeStyle = `rgba(0, 150, 255, ${pulse})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.arc(this.radius, this.radius, this.radius + 5, 0, Math.PI * 2);
                    ctx.stroke();
                }
            } // fim showStatusIcons
                // No método draw() da classe Enemy, APÓS desenhar os ícones de status:

            // 🔥 FAÍSCAS DA JEAN GREY
            if (this.phoenixSparks && this.phoenixSparks > 0) {
                const sparkTime = Date.now() / 1000;
                
                for (let i = 0; i < this.phoenixSparks; i++) {
                    const angle = (Math.PI * 2 / 3) * i + sparkTime * 2;
                    const sparkRadius = 20 + Math.sin(sparkTime * 4 + i) * 3;
                    const sx = Math.cos(angle) * sparkRadius;
                    const sy = Math.sin(angle) * sparkRadius;
                    
                    ctx.fillStyle = `rgba(255, 150, 0, ${0.8 + Math.sin(sparkTime * 5 + i) * 0.2})`;
                    ctx.shadowColor = 'rgba(255, 100, 0, 0.8)';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(this.radius + sx, this.radius + sy, 4, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
            }

    // 🟣 Aura roxa — debuff de ataque do Zemo
    if (this.buffs?.some(b => b.isZemoDebuff && Date.now() < b.endTime)) {
        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const r = (this.radius || 20) + 5;
        const pulse = 0.35 + Math.sin(Date.now() / 180) * 0.25;

        ctx.save();
        ctx.strokeStyle = `rgba(180, 80, 255, ${pulse})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#AA44FF';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
    }

    // ☣️ Efeito visual de infecção viral
if (this.isInfected) this._drawInfectedFX(ctx);

            ctx.restore();
       
        }
    }

    // shield_agents.js - Agentes S.H.I.E.L.D. Camuflados

    export class ShieldAgent extends Enemy {
        constructor(id, x, y, agentType, data, path, gameManager) {
            super(id, x, y, agentType, data, path);
            
            this.gameManager = gameManager;
            this.agentType = agentType; // 'agent' ou 'elite'
            
            // 🌐 Sistema de Camuflagem
            this.isCamouflaged = true;
            this.shotsUntilReveal = 5; // Apenas para agentes normais
            this.shotsFired = 0;
            this.revealDuration = 3000; // 3 segundos revelado
            this.revealEndTime = 0;
            
            // ðŸ"« Sistema de Ataque
            this.attackCooldown = data.attackSpeed || 1500;
            this.lastAttackTime = 0;
            this.attackRange = data.attackRange || 200;
            this.baseDamage = data.baseDamage || 15;
            
            // ðŸŽ¨ Visual
            this.camoAlpha = 0.15; // Quase invisível
            this.revealAlpha = 1.0; // Totalmente visível
            this.currentAlpha = this.camoAlpha;
            
            // Efeito de cintilação (glitch)
            this.glitchTimer = 0;
            this.glitchInterval = 2000;
            this.isGlitching = false;
            
            // ðŸ"Š Dados específicos
            this.isElite = agentType === 'elite';
            
            // Imagem
            this.agentImage = new Image();
            this.agentImage.src = data.imagePath;
            this.agentImage.onerror = () => { this.agentImage.isFallback = true; };
            
            console.log(`🌫️ ${this.isElite ? 'Agente Elite' : 'Agente'} S.H.I.E.L.D. criado (Camuflado: ${this.isCamouflaged})`);
        }
        
        // ðŸ"„ Atualização
        update(deltaTime) {
            super.update(deltaTime);
            
            // 🌐 Sistema de Camuflagem
            this.updateCamouflage(deltaTime);
            
            // ðŸ"« Ataque
            if (this.lastAttackTime > 0) {
                this.lastAttackTime -= deltaTime;
            }
            
            if (this.lastAttackTime <= 0 && !this.isStunned) {
                this.tryAttack();
            }
        }
        
        // 🌐 Atualiza sistema de camuflagem
        updateCamouflage(deltaTime) {
            // ðŸŒŸ AGENTE ELITE: Sempre camuflado (exceto quando atinge)
            if (this.isElite) {
                // Apenas pisca brevemente ao atirar
                if (Date.now() < this.revealEndTime) {
                    this.isCamouflaged = false;
                    this.currentAlpha = Math.min(this.currentAlpha + deltaTime / 200, this.revealAlpha);
                } else {
                    this.isCamouflaged = true;
                    this.currentAlpha = Math.max(this.currentAlpha - deltaTime / 300, this.camoAlpha);
                }
            }
            // ðŸ'¤ AGENTE NORMAL: Revelado após 5 tiros
            else {
                if (this.shotsFired >= this.shotsUntilReveal) {
                    // Revelado temporariamente
                    if (Date.now() < this.revealEndTime) {
                        this.isCamouflaged = false;
                        this.currentAlpha = Math.min(this.currentAlpha + deltaTime / 200, this.revealAlpha);
                    } else {
                        // Volta a camuflar
                        this.shotsFired = 0;
                        this.isCamouflaged = true;
                        this.currentAlpha = Math.max(this.currentAlpha - deltaTime / 300, this.camoAlpha);
                    }
                } else {
                    this.isCamouflaged = true;
                    this.currentAlpha = Math.max(this.currentAlpha - deltaTime / 300, this.camoAlpha);
                }
            }
            
            // âœ¨ Efeito de cintilação (glitch sutil)
            this.glitchTimer += deltaTime;
            if (this.glitchTimer >= this.glitchInterval) {
                this.isGlitching = true;
                this.glitchTimer = 0;
                
                setTimeout(() => {
                    this.isGlitching = false;
                }, 150);
            }
        }
        
        // ðŸ"« Tenta atacar
        tryAttack() {
            if (!this.gameManager) return;
            
            // ðŸŽ¯ Busca alvo válido
            let target = null;
            let minDist = this.attackRange;
            
            // Procura champions
            this.gameManager.champions.forEach(champion => {
                if (champion.hp <= 0) return;
                if (champion.trueInvisible && !this.canSeeInvisible) return; // 🐆 NOVO

                
                const dist = Math.hypot(
                    this.getCenterX() - champion.getCenterX(),
                    this.getCenterY() - champion.getCenterY()
                );
                
                if (dist < minDist) {
                    minDist = dist;
                    target = champion;
                }
            });
            
            // Procura pedras rúnicas
            if (this.gameManager.runeStones) {
                this.gameManager.runeStones.forEach(rune => {
                    const dist = Math.hypot(
                        this.getCenterX() - rune.x,
                        this.getCenterY() - rune.y
                    );
                    
                    if (dist < rune.radius && dist < minDist) {
                        minDist = dist;
                        target = rune;
                    }
                });
            }
            
            if (!target) return;
            
            // ðŸ"¥ Dispara
            this.fireShot(target);
            
            // ðŸ"Š Incrementa contador (apenas agente normal)
            if (!this.isElite) {
                this.shotsFired++;
                
                if (this.shotsFired >= this.shotsUntilReveal) {
                    this.revealEndTime = Date.now() + this.revealDuration;
                    
                    // Efeito visual de revelação
                    this.gameManager.effects.push(new this.gameManager.BamfEffect(
                        this.getCenterX(),
                        this.getCenterY(),
                        'cyan',
                        400
                    ));
                }
            } else {
                // Elite: pisca brevemente
                this.revealEndTime = Date.now() + 300;
            }
            
            this.lastAttackTime = this.attackCooldown;
        }
        
        // ðŸ"¥ Dispara projétil
        fireShot(target) {
            const projectile = {
                x: this.getCenterX(),
                y: this.getCenterY(),
                targetX: target.getCenterX ? target.getCenterX() : target.x,
                targetY: target.getCenterY ? target.getCenterY() : target.y,
                speed: 400,
                damage: this.baseDamage,
                owner: this,
                type: 'shieldAgentBullet',
                radius: 4,
                color: this.isElite ? 'rgba(255, 200, 0, 0.9)' : 'rgba(100, 200, 255, 0.8)',
                spawnTime: Date.now(),
                lifespan: 3000,
                targetType: target.getCenterX ? 'champion' : 'rune',
                target: target
            };
            
            if (!this.gameManager.enemyProjectiles) {
                this.gameManager.enemyProjectiles = [];
            }
            
            this.gameManager.enemyProjectiles.push(projectile);
            
            // Efeito de disparo
            this.gameManager.effects.push(new this.gameManager.LaserEffect(
                this.getCenterX(),
                this.getCenterY(),
                projectile.targetX,
                projectile.targetY,
                2,
                projectile.color,
                0.15
            ));
        }
        
        // ðŸ'¥ Recebe dano
        takeDamage(amount, attacker) {
            // 🌫️ Camuflagem reduz dano
            if (this.isCamouflaged) {
                amount *= 0.5; // 50% de redução
                
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.getCenterX(),
                    this.getCenterY() - 30,
                    '🌫️ CAMUFLADO',
                    'cyan',
                    600
                ));
            }

            // Aplica redução de dano de saída (ex: debuff da espada do Zemo)
            let outDamage = this.damage; // ou o nome da variável de dano do inimigo
            if (this.buffs) {
                this.buffs.forEach(b => {
                    if (b.type === 'damageOutput' && Date.now() < b.endTime) {
                        outDamage *= (1 - b.value);
                    }
                });
            }
            
            super.takeDamage(amount, attacker);
            
            // Revela brevemente ao ser atingido
            if (!this.isElite && this.isCamouflaged) {
                this.currentAlpha = 0.6;
                
                setTimeout(() => {
                    if (this.isCamouflaged) {
                        this.currentAlpha = this.camoAlpha;
                    }
                }, 500);
            }
        }
        
        // ðŸŽ¨ Desenha Agente
        draw(ctx) {
            ctx.save();
            
            // 🌐 Alpha de camuflagem
            ctx.globalAlpha = this.currentAlpha;
            
            // âœ¨ Efeito de glitch (distorção)
            if (this.isGlitching && this.isCamouflaged) {
                ctx.translate(
                    (Math.random() - 0.5) * 4,
                    (Math.random() - 0.5) * 4
                );
            }
            
            // ===============================
            // IMAGEM DO AGENTE
            // ===============================
            if (this.agentImage.complete && !this.agentImage.isFallback) {
                ctx.drawImage(
                    this.agentImage,
                    this.x - this.radius,
                    this.y - this.radius,
                    this.radius * 2,
                    this.radius * 2
                );
            } else {
                // Fallback
                ctx.fillStyle = this.isElite 
                    ? 'rgba(255, 200, 0, 0.9)' 
                    : 'rgba(100, 150, 200, 0.9)';
                ctx.beginPath();
                ctx.arc(this.getCenterX(), this.getCenterY(), this.radius, 0, Math.PI * 2);
                ctx.fill();
                
                // Símbolo S.H.I.E.L.D.
                ctx.fillStyle = 'white';
                ctx.font = 'bold 14px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('S', this.getCenterX(), this.getCenterY() + 4);
            }
            
            // ===============================
            // CONTORNO (diferente por tipo)
            // ===============================
            if (this.isCamouflaged) {
                // Contorno sutil quando camuflado
                ctx.strokeStyle = this.isElite 
                    ? `rgba(255, 200, 0, ${this.currentAlpha * 0.5})` 
                    : `rgba(100, 200, 255, ${this.currentAlpha * 0.5})`;
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
            } else {
                // Contorno sólido quando revelado
                ctx.strokeStyle = this.isElite 
                    ? 'rgba(255, 200, 0, 0.9)' 
                    : 'rgba(100, 200, 255, 0.9)';
                ctx.lineWidth = 3;
                ctx.setLineDash([]);
            }
            
            ctx.beginPath();
            ctx.arc(this.getCenterX(), this.getCenterY(), this.radius + 2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            
            ctx.globalAlpha = 1;
            
            // ===============================
            // BARRA DE HP (sempre visível)
            // ===============================
            const hpBarWidth = this.radius * 2;
            const hpBarHeight = 4;
            const hpBarX = this.x - this.radius;
            const hpBarY = this.y - this.radius - 10;
            
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(hpBarX, hpBarY, hpBarWidth, hpBarHeight);
            
            const hpPercent = this.hp / this.maxHp;
            ctx.fillStyle = this.isElite ? 'gold' : 'cyan';
            ctx.fillRect(hpBarX, hpBarY, hpBarWidth * hpPercent, hpBarHeight);
            
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1;
            ctx.strokeRect(hpBarX, hpBarY, hpBarWidth, hpBarHeight);
            
            // ===============================
            // INDICADORES
            // ===============================
            
            // 🌐 Indicador de camuflagem
            if (this.isCamouflaged) {
                ctx.fillStyle = 'rgba(100, 200, 255, 0.8)';
                ctx.font = 'bold 10px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('🌐', this.getCenterX(), hpBarY - 5);
            }
            
            // ðŸ"« Contador de tiros (apenas agente normal)
            if (!this.isElite && this.shotsFired > 0) {
                ctx.fillStyle = 'rgba(255, 100, 100, 0.9)';
                ctx.font = 'bold 9px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(
                    `${this.shotsFired}/${this.shotsUntilReveal}`,
                    this.getCenterX(),
                    this.y + this.radius + 15
                );
            }
            
            // âš ï¸ Indicador de Elite
            if (this.isElite) {
                ctx.fillStyle = 'rgba(255, 200, 0, 0.9)';
                ctx.font = 'bold 8px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('ELITE', this.getCenterX(), this.y + this.radius + 15);
            }
            
            ctx.restore();
        }
    }

    // ===============================
    // 🌐 DADOS DOS AGENTES
    // ===============================
    export const ShieldAgentData = {
        agent: {
            hp: 100,
            speed: 35,
            radius: 18,
            reward: 25,
            imagePath: './assets_img/HydraBob.jpg',
            baseDamage: 5,
            attackRange: 220,
            attackSpeed: 1800,
            camoAlpha: 0.15
        },
        elite: {
            hp: 180,
            speed: 40,
            radius: 20,
            reward: 40,
            imagePath: './assets_img/WhiteWidow.jpg',
            baseDamage: 8,
            attackRange: 250,
            attackSpeed: 1500,
            camoAlpha: 0.12 // Ainda mais invisível
        }
    };