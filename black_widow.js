// =========================================
// 🕷️ BLACK WIDOW - Arquiteta da Queda
// =========================================
export class BlackWidow extends Champion {
    constructor(type, x, y, id, gameManagerInstance) {
        super(type, x, y, id, gameManagerInstance);
        
        const data = Champion.championData.blackwidow;

        // Sistema de Dívida (único dela)
        this.debtTracking = new Map(); // Map<enemyId, debtData>

        // Habilidades
        this.abilities.phantomMark = {
            cooldown: 0,
            cooldownBase: data.phantomMarkCooldown
        };
        
        this.abilities.silentInterrogation = {
            cooldown: 0,
            cooldownBase: data.interrogationCooldown
        };
        
        this.abilities.stealth = {
            cooldown: 0,
            cooldownBase: data.stealthCooldown
        };

        // Estado de Stealth
        this.isStealthed = false;
        this.stealthEndTime = 0;
        this.nextAttackIsCrit = false;
        
        // Efeito TV Antiga
        this.tvNoiseTime = 0;
        this.tvScanlineOffset = 0;
        this.tvColorShift = 0;
        
        console.log('🕷️ Black Widow criada - Sistema de Dívida ativo!');
    }

    update(deltaTime, enemies, champions, projectiles, effects) {
        super.update(deltaTime, enemies, champions, projectiles, effects);
        
        const data = Champion.championData.blackwidow;
        
        // 🕶️ PASSIVA: Ledger Vermelho
        // Todo inimigo próximo acumula Dívida Oculta
        enemies.forEach(enemy => {
            const dist = Math.hypot(
                this.getCenterX() - enemy.getCenterX(),
                this.getCenterY() - enemy.getCenterY()
            );
            
            if (dist <= data.ledgerRange) {
                this.applyPassiveDebt(enemy, deltaTime, effects);
            }
        });

        // Atualiza dívidas existentes
        this.updateDebts(deltaTime, enemies, effects);
        
        // 📺 Lógica de Stealth (Efeito TV)
        if (this.isStealthed) {
            this.tvNoiseTime += deltaTime / 50;
            this.tvScanlineOffset += deltaTime / 30;
            this.tvColorShift += deltaTime / 80;
            
            if (Date.now() > this.stealthEndTime) {
                this.deactivateStealth();
            }
        }
    }

    // 🕶️ Aplica Dívida Passiva (Ledger Vermelho)
    applyPassiveDebt(enemy, deltaTime, effects) {
        const data = Champion.championData.blackwidow;
        
        if (!this.debtTracking.has(enemy.id)) {
            // Primeira vez vendo este inimigo
            this.debtTracking.set(enemy.id, {
                debt: 0,
                hidden: true,
                revealTime: Date.now() + data.hiddenDebtDuration,
                marked: false,
                frozen: false,
                freezeEndTime: 0,
                paranoid: false,
                paranoidEndTime: 0
            });
        }

        const debtData = this.debtTracking.get(enemy.id);
        
        // Acumula dívida passiva
        const debtGain = (enemy.isBoss ? data.bossDebtRate : data.normalDebtRate) * (deltaTime / 1000);
        debtData.debt += debtGain;

        // Revela dívida após tempo
        if (debtData.hidden && Date.now() >= debtData.revealTime) {
            debtData.hidden = false;
            
            // Efeito de revelação
            effects.push(new this.gameManager.TextPopEffect(
                enemy.getCenterX(),
                enemy.getCenterY() - 40,
                '📋 DÍVIDA REVELADA',
                '#FF1744',
                1200
            ));

            effects.push(new this.gameManager.BamfEffect(
                enemy.getCenterX(),
                enemy.getCenterY(),
                'red',
                400
            ));
        }
    }

    // 📊 Atualiza todas as dívidas
    updateDebts(deltaTime, enemies, effects) {
        const data = Champion.championData.blackwidow;
        
        this.debtTracking.forEach((debtData, enemyId) => {
            const enemy = enemies.find(e => e.id === enemyId);
            
            // Remove dívida se inimigo morreu
            if (!enemy) {
                this.debtTracking.delete(enemyId);
                return;
            }

            // Se marcado, acumula mais dívida
            if (debtData.marked) {
                debtData.debt += data.markedDebtRate * (deltaTime / 1000);
            }

            // Se congelado, dívida cresce
            if (debtData.frozen && Date.now() < debtData.freezeEndTime) {
                debtData.debt += data.frozenDebtRate * (deltaTime / 1000);
            } else if (debtData.frozen) {
                debtData.frozen = false;
            }

            // Se paranoico, ataca mais rápido = mais dívida
            if (debtData.paranoid && Date.now() < debtData.paranoidEndTime) {
                // Aumenta velocidade de ataque do inimigo (se ele atacar)
                if (!enemy.blackWidowParanoid) {
                    enemy.blackWidowParanoid = true;
                    enemy.attackSpeed = enemy.attackSpeed * 0.7; // 30% mais rápido
                }
                
                debtData.debt += data.paranoidDebtRate * (deltaTime / 1000);
            } else if (debtData.paranoid) {
                debtData.paranoid = false;
                if (enemy.blackWidowParanoid) {
                    enemy.blackWidowParanoid = false;
                    enemy.attackSpeed = enemy.attackSpeed / 0.7; // Volta ao normal
                }
            }
        });
    }

    attack(enemies, projectiles, effects) {
        if (this.lastAttackTime > 0) return;
        
        const target = this.findNearestEnemy(enemies);
        if (!target) return;
        
        const data = Champion.championData.blackwidow;
        let damage = this.dano * (1 + this.damageBoostBuff);

        // ⚡ Crítico ao sair do Stealth
        if (this.nextAttackIsCrit) {
            damage *= data.critMultiplier;
            this.nextAttackIsCrit = false;
            
            effects.push(new this.gameManager.TextPopEffect(
                target.getCenterX(),
                target.getCenterY() - 30,
                `CRÍTICO! ${damage.toFixed(0)}`,
                '#FF1744',
                1000
            ));
            
            effects.push(new this.gameManager.BamfEffect(
                target.getCenterX(),
                target.getCenterY(),
                'red',
                300
            ));
        }

        // 🥋 ATAQUE BÁSICO: Bastões de Choque (Widow's Bite)
        // Golpe corpo-a-corpo com bastões elétricos
        
        // Efeito visual: Rastro do golpe
        const angle = Math.atan2(
            target.getCenterY() - this.getCenterY(),
            target.getCenterX() - this.getCenterX()
        );
        
        // Linha de impacto dos bastões
        effects.push(new this.gameManager.LaserEffect(
            this.getCenterX(),
            this.getCenterY(),
            target.getCenterX(),
            target.getCenterY(),
            6,
            '#00FFFF',
            0.2
        ));

        // Faíscas elétricas no impacto
        for (let i = 0; i < 6; i++) {
            const sparkAngle = (Math.PI * 2 / 6) * i;
            effects.push(new this.gameManager.AuraFireParticleEffect(
                target.getCenterX() + Math.cos(sparkAngle) * 15,
                target.getCenterY() + Math.sin(sparkAngle) * 15,
                8,
                '#00FFFF',
                400
            ));
        }

        // Flash elétrico
        effects.push(new this.gameManager.BamfEffect(
            target.getCenterX(),
            target.getCenterY(),
            'cyan',
            150
        ));

        // Dano direto
        target.takeDamage(damage, this);

        // 📊 Aumenta dívida do alvo ao ser atacado
        if (this.debtTracking.has(target.id)) {
            const debtData = this.debtTracking.get(target.id);
            debtData.debt += data.debtPerHit;
        }
        
        this.lastAttackTime = this.cooldownBase;
    }

    activateAbility(abilityNumber) {
        const data = Champion.championData.blackwidow;
        
        // 🕶️ HABILIDADE 1: Marca Fantasma
        if (abilityNumber === 1 && this.abilities.phantomMark.cooldown <= 0) {
            const target = this.findNearestEnemy(this.gameManager.enemies);
            if (!target) {
                this.gameManager.showUI('Black Widow: Sem alvo!', 'warning');
                return;
            }
            
            this.usePhantomMark(target);
            this.abilities.phantomMark.cooldown = data.phantomMarkCooldown;
        }
        
        // 🧠 HABILIDADE 2: Interrogatório Silencioso
        else if (abilityNumber === 2 && this.abilities.silentInterrogation.cooldown <= 0) {
            const target = this.findNearestEnemy(this.gameManager.enemies);
            if (!target) {
                this.gameManager.showUI('Black Widow: Sem alvo!', 'warning');
                return;
            }
            
            this.useSilentInterrogation(target);
            this.abilities.silentInterrogation.cooldown = data.interrogationCooldown;
        }
        
        // 📺 HABILIDADE 3: Stealth (TV Antiga)
        else if (abilityNumber === 3 && this.abilities.stealth.cooldown <= 0) {
            this.activateStealth();
            this.abilities.stealth.cooldown = data.stealthCooldown;
        }
    }

    // 🕶️ Marca Fantasma
    usePhantomMark(target) {
        const data = Champion.championData.blackwidow;
        
        // Marca o alvo
        if (!this.debtTracking.has(target.id)) {
            this.debtTracking.set(target.id, {
                debt: 0,
                hidden: false,
                revealTime: 0,
                marked: false,
                frozen: false,
                freezeEndTime: 0,
                paranoid: false,
                paranoidEndTime: 0
            });
        }

        const debtData = this.debtTracking.get(target.id);
        debtData.marked = true;
        debtData.paranoid = true;
        debtData.paranoidEndTime = Date.now() + data.paranoidDuration;
        debtData.debt += data.phantomMarkInitialDebt;

        // Efeito visual de marca
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            target.getCenterX(),
            target.getCenterY(),
            'purple',
            600
        ));

        // Círculo de marca
        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                target.getCenterX() + Math.cos(angle) * 30,
                target.getCenterY() + Math.sin(angle) * 30,
                12,
                'rgba(150, 0, 200, 0.8)',
                1000
            ));
        }

        // Texto
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(),
            target.getCenterY() - 40,
            '🕶️ MARCADO',
            '#9C27B0',
            1500
        ));

        // Listener de morte para transferir dívida
        if (!target.blackWidowDeathListener) {
            target.blackWidowDeathListener = true;
            const originalTakeDamage = target.takeDamage.bind(target);
            target.takeDamage = (damage, source) => {
                const result = originalTakeDamage(damage, source);
                
                // Se morreu, transfere dívida
                if (target.vida <= 0 && debtData.marked) {
                    this.transferDebtOnDeath(target);
                }
                
                return result;
            };
        }

        this.gameManager.showUI('Black Widow: Marca Fantasma! 🕶️', 'special');
    }

    // 💀 Transfere dívida quando alvo marcado morre
    transferDebtOnDeath(deadTarget) {
        const data = Champion.championData.blackwidow;
        const debtData = this.debtTracking.get(deadTarget.id);
        
        if (!debtData || debtData.debt <= 0) return;

        // Encontra 2 inimigos mais próximos
        const nearbyEnemies = this.gameManager.enemies
            .filter(e => e.id !== deadTarget.id && e.vida > 0)
            .map(e => ({
                enemy: e,
                dist: Math.hypot(
                    deadTarget.getCenterX() - e.getCenterX(),
                    deadTarget.getCenterY() - e.getCenterY()
                )
            }))
            .sort((a, b) => a.dist - b.dist)
            .slice(0, 2);

        const debtPerEnemy = debtData.debt / 2;

        nearbyEnemies.forEach(({ enemy }) => {
            if (!this.debtTracking.has(enemy.id)) {
                this.debtTracking.set(enemy.id, {
                    debt: 0,
                    hidden: false,
                    revealTime: 0,
                    marked: false,
                    frozen: false,
                    freezeEndTime: 0,
                    paranoid: false,
                    paranoidEndTime: 0
                });
            }

            const targetDebt = this.debtTracking.get(enemy.id);
            targetDebt.debt += debtPerEnemy;

            // Efeito visual de transferência
            this.gameManager.effects.push(new this.gameManager.ChainLightningEffect(
                { x: deadTarget.getCenterX(), y: deadTarget.getCenterY() },
                { x: enemy.getCenterX(), y: enemy.getCenterY() },
                500,
                10,
                20
            ));

            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                enemy.getCenterX(),
                enemy.getCenterY() - 30,
                `+${debtPerEnemy.toFixed(0)} DÍVIDA`,
                '#FF1744',
                1000
            ));
        });

        this.gameManager.showUI('Black Widow: Dívida Transferida! 💀', 'info');
    }

    // 🧠 Interrogatório Silencioso
    useSilentInterrogation(target) {
        const data = Champion.championData.blackwidow;
        
        if (!this.debtTracking.has(target.id)) {
            this.debtTracking.set(target.id, {
                debt: 0,
                hidden: false,
                revealTime: 0,
                marked: false,
                frozen: false,
                freezeEndTime: 0,
                paranoid: false,
                paranoidEndTime: 0
            });
        }

        const debtData = this.debtTracking.get(target.id);
        debtData.frozen = true;
        debtData.freezeEndTime = Date.now() + data.interrogationDuration;

        // Congela o inimigo
        if (!target.isBoss) {
            target.applyStun(data.interrogationDuration);
        } else {
            target.applySlow(0.8, data.interrogationDuration); // Boss fica lento
        }

        // Efeito visual de interrogatório
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            target.getCenterX(),
            target.getCenterY(),
            'blue',
            data.interrogationDuration
        ));

        // Círculo pulsante
        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    target.getCenterX(),
                    target.getCenterY(),
                    60 + i * 20,
                    400
                ));
            }, i * (data.interrogationDuration / 3));
        }

        // Texto
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(),
            target.getCenterY() - 40,
            '🧠 INTERROGAÇÃO',
            '#2196F3',
            data.interrogationDuration
        ));

        // Após o tempo, oferece escolha (aqui simplificado: auto-cobra)
        setTimeout(() => {
            this.collectDebt(target, debtData);
        }, data.interrogationDuration);

        this.gameManager.showUI('Black Widow: Interrogatório Silencioso! 🧠', 'special');
    }

    // 💰 Cobra a dívida (dano massivo + debuffs)
    collectDebt(target, debtData) {
        const data = Champion.championData.blackwidow;
        
        if (!target || target.vida <= 0) return;

        const debtDamage = debtData.debt * data.debtDamageMultiplier;

        // Dano
        target.takeDamage(debtDamage, this);

        // Efeito visual épico
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            target.getCenterX(),
            target.getCenterY(),
            80,
            600,
            'rgba(255, 0, 0, 0.9)'
        ));

        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(),
            target.getCenterY() - 50,
            `💰 DÍVIDA COBRADA: ${debtDamage.toFixed(0)}`,
            '#FFD700',
            1500
        ));

        // Aplica slow pesado
        target.applySlow(0.7, 3000);

        // Zera dívida
        debtData.debt = 0;

        this.gameManager.showUI('Black Widow: Dívida Cobrada! 💰', 'ultimate');
    }

    // 📺 Ativa Stealth (Efeito TV Antiga)
    activateStealth() {
        const data = Champion.championData.blackwidow;
        
        this.isStealthed = true;
        this.stealthEndTime = Date.now() + data.stealthDuration;
        this.tvNoiseTime = 0;
        this.tvScanlineOffset = 0;
        this.tvColorShift = 0;
        
        // Efeito de ativação
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            this.getCenterX(),
            this.getCenterY(),
            'white',
            300
        ));

        // Ondas de interferência
        for (let i = 0; i < 4; i++) {
            setTimeout(() => {
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    this.getCenterX(),
                    this.getCenterY(),
                    60 + i * 20,
                    300
                ));
            }, i * 100);
        }
        
        // Partículas de estática
        for (let i = 0; i < 30; i++) {
            const angle = (Math.PI * 2 / 30) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 35,
                this.getCenterY() + Math.sin(angle) * 35,
                10,
                'rgba(200, 200, 255, 0.8)',
                1000
            ));
        }
        
        this.gameManager.showUI('Black Widow: Modo Stealth! 📺', 'ultimate');
    }

    // 🔓 Desativa Stealth
    deactivateStealth() {
        this.isStealthed = false;
        this.nextAttackIsCrit = true;
        
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            this.getCenterX(),
            this.getCenterY(),
            'red',
            400
        ));

        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 25,
                this.getCenterY() + Math.sin(angle) * 25,
                12,
                'red',
                600
            ));
        }
        
        this.gameManager.showUI('Black Widow: Crítico preparado! 🎯', 'info');
    }

    // 🎨 Draw customizado
    draw(ctx, isSelected, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage, displayRangeOverride = null) {
        const centerX = this.getCenterX();
        const centerY = this.getCenterY();
        
        if (!isFinite(centerX) || !isFinite(centerY)) {
            console.warn('⚠️ Black Widow: Valores inválidos para desenho');
            return;
        }

        ctx.save();
        
        // 📺 EFEITO DE TV ANTIGA NO STEALTH
        if (this.isStealthed) {
            ctx.save();
            ctx.globalAlpha = 0.4;
            super.draw(ctx, isSelected, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage, displayRangeOverride);
            ctx.restore();
            
            ctx.save();
            const splitDistance = 3 + Math.sin(this.tvColorShift) * 2;
            ctx.globalCompositeOperation = 'screen';
            ctx.globalAlpha = 0.3;
            
            ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
            ctx.fillRect(this.x - splitDistance, this.y, this.width, this.height);
            
            ctx.fillStyle = 'rgba(0, 255, 0, 0.4)';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            
            ctx.fillStyle = 'rgba(0, 0, 255, 0.6)';
            ctx.fillRect(this.x + splitDistance, this.y, this.width, this.height);
            ctx.restore();
            
            ctx.save();
            ctx.globalAlpha = 0.15;
            ctx.fillStyle = 'black';
            for (let i = 0; i < this.height; i += 4) {
                const lineY = this.y + i + (this.tvScanlineOffset % 4);
                ctx.fillRect(this.x - 10, lineY, this.width + 20, 2);
            }
            ctx.restore();
            
            ctx.save();
            if (Math.random() < 0.4) {
                ctx.globalAlpha = 0.2;
                for (let i = 0; i < 10; i++) {
                    const noiseX = this.x + Math.random() * this.width;
                    const noiseY = this.y + Math.random() * this.height;
                    const noiseSize = 2 + Math.random() * 3;
                    ctx.fillStyle = Math.random() < 0.5 ? 'white' : 'black';
                    ctx.fillRect(noiseX, noiseY, noiseSize, noiseSize);
                }
            }
            ctx.restore();
            
            ctx.save();
            if (Math.random() < 0.2) {
                const barHeight = 5 + Math.random() * 10;
                const barY = this.y + Math.random() * this.height;
                ctx.globalAlpha = 0.3;
                ctx.fillStyle = `rgba(${Math.random() * 255}, ${Math.random() * 255}, ${Math.random() * 255}, 0.5)`;
                ctx.fillRect(this.x - 10, barY, this.width + 20, barHeight);
            }
            ctx.restore();
            
            ctx.save();
            const auraSize = 60 + Math.sin(this.tvNoiseTime * 0.5) * 15;
            const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, auraSize);
            gradient.addColorStop(0, 'rgba(150, 150, 200, 0)');
            gradient.addColorStop(0.5, `rgba(150, 150, 255, ${0.15 + Math.sin(this.tvNoiseTime * 0.3) * 0.1})`);
            gradient.addColorStop(1, 'rgba(100, 100, 200, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, auraSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        } else {
            super.draw(ctx, isSelected, mjolnirImage, capShieldImage, usagentShieldImage, wandaIllusionImage, displayRangeOverride);
        }
        
        ctx.restore();
        
        // 📊 INDICADOR DE DÍVIDA TOTAL
        let totalDebt = 0;
        this.debtTracking.forEach(debtData => {
            totalDebt += debtData.debt;
        });

        if (totalDebt > 0) {
            const barWidth = this.width;
            const barHeight = 5;
            const barX = this.x;
            const barY = this.y - 25;

            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.fillRect(barX, barY, barWidth, barHeight);

            const data = Champion.championData.blackwidow;
            const fillPercent = Math.min(1, totalDebt / 200); // Max visual = 200 dívida
            
            const debtGradient = ctx.createLinearGradient(barX, 0, barX + barWidth * fillPercent, 0);
            debtGradient.addColorStop(0, 'rgba(255, 23, 68, 1)');
            debtGradient.addColorStop(1, 'rgba(139, 0, 0, 1)');
            
            ctx.fillStyle = debtGradient;
            ctx.fillRect(barX, barY, barWidth * fillPercent, barHeight);

            ctx.strokeStyle = 'rgba(255, 23, 68, 0.8)';
            ctx.lineWidth = 1;
            ctx.strokeRect(barX, barY, barWidth, barHeight);
            
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 23, 68, 1)';
            ctx.shadowBlur = 5;
            ctx.fillText(`💰 ${Math.floor(totalDebt)} Dívida`, centerX, barY - 3);
            ctx.shadowBlur = 0;
        }
        
        // 📺 Indicador de Stealth
        if (this.isStealthed) {
            const timeLeft = Math.ceil((this.stealthEndTime - Date.now()) / 1000);
            
            ctx.fillStyle = 'rgba(150, 150, 255, 0.9)';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'cyan';
            ctx.shadowBlur = 8;
            ctx.fillText(`📺 STEALTH ${timeLeft}s`, centerX, this.y - 37);
            ctx.shadowBlur = 0;
        }
    }
}

// Dados dos campeões
Champion.championData = {
    blackwidow: {
        name: 'Black Widow',
        icon: './assets_img/black_widow.webp',
        imagePath: './assets_img/black_widow.webp',
        custo: 750,
        hp: 850,
        damage: 45,
        width: 50,
        height: 50,
        range: 180, // Alcance corpo-a-corpo/médio (Bastões)
        attackSpeed: 600,
        type: 'melee',
        projectileType: 'none',

        radius: 290,
        
        // 🕶️ SISTEMA DE DÍVIDA
        ledgerRange: 300, // Alcance da passiva
        hiddenDebtDuration: 3000, // Tempo até revelar dívida
        normalDebtRate: 1, // Dívida/segundo (inimigos normais)
        bossDebtRate: 0.5, // Dívida/segundo (bosses)
        debtPerHit: 3, // Dívida ao ser atingido
        
        // 🕶️ HABILIDADE 1: Marca Fantasma
        phantomMarkCooldown: 8000,
        phantomMarkInitialDebt: 10,
        markedDebtRate: 3, // Dívida/segundo quando marcado
        paranoidDuration: 5000,
        paranoidDebtRate: 2, // Dívida/segundo adicional (paranoia)

        // 🧠 HABILIDADE 2: Interrogatório Silencioso
        interrogationCooldown: 15000,
        interrogationDuration: 3000,
        frozenDebtRate: 4, // Dívida/segundo durante interrogação
debtDamageMultiplier: 5, // Multiplicador de dano ao cobrar dívida
        // 📺 HABILIDADE 3: Stealth
        stealthCooldown: 25000,
        stealthDuration: 4000,
        critMultiplier: 3.0
},
};