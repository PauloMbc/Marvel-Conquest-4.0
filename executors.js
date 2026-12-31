// executors.js
// ===============================
// 💀 SISTEMA DE EXECUTORES - MINI BOSSES
// ===============================

import { Enemy } from './enemies.js'; 

// ===============================
// 👑 CLASSE BASE: EXECUTOR
// ===============================
export class Executor extends Enemy {
    constructor(id, x, y, type, data, path, gameManager) {
        super(id, x, y, type, data, path);
        this.gameManager = gameManager;
        this.isExecutor = true;
        this.executorType = type;   
        this.baseDamageToBase = 20; // Dano à base se chegar vivo
        this.goldReward = 100;
        this.crownGlow = 0;
        this.isAbomination = false; // Para quando transformado
        
        console.log(`💀 Executor criado: ${type}`);
    }
    
    takeDamage(amount, attacker) {
        super.takeDamage(amount, attacker);
        
        // Efeito visual ao levar dano
        if (this.gameManager) {
            for (let i = 0; i < 5; i++) {
                const angle = Math.random() * Math.PI * 2;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 20,
                    this.getCenterY() + Math.sin(angle) * 20,
                    12,
                    'red',
                    600
                ));
            }
        }
    }
    
    onDeath() {
        if (this.gameManager) {
            // Recompensa extra
            this.gameManager.money += this.goldReward;
            
            // Explosão épica
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.getCenterX(),
                this.getCenterY(),
                100,
                1000,
                'rgba(139, 0, 0, 1)'
            ));
            
            // Ondas de choque
            for (let w = 0; w < 3; w++) {
                setTimeout(() => {
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        this.getCenterX(),
                        this.getCenterY(),
                        80 + w * 30,
                        500
                    ));
                }, w * 150);
            }
            
            // Partículas douradas
            for (let i = 0; i < 30; i++) {
                const angle = (Math.PI * 2 / 30) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 30,
                    this.getCenterY() + Math.sin(angle) * 30,
                    15,
                    'gold',
                    1200
                ));
            }
            
            this.gameManager.showUI(`💀 Executor ${this.executorType} derrotado! +$${this.goldReward}`, 'ultimate');
        }
    }
    
    drawCrown(ctx) {
        ctx.save();
        ctx.translate(this.getCenterX(), this.getCenterY() - this.radius - 20);
        
        this.crownGlow = (this.crownGlow + 0.05) % (Math.PI * 2);
        const glowAlpha = 0.6 + Math.sin(this.crownGlow) * 0.3;

        // Brilho da coroa
        const crownGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 20);
        crownGradient.addColorStop(0, `rgba(255, 215, 0, ${glowAlpha})`);
        crownGradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
        
        ctx.fillStyle = crownGradient;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.fill();
        
        // Coroa dourada
        ctx.fillStyle = `rgba(255, 215, 0, ${glowAlpha})`;
        ctx.font = 'bold 24px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(255, 215, 0, 1)';
        ctx.shadowBlur = 15;
        ctx.fillText('👑', 0, 8);
        ctx.shadowBlur = 0;
        
        ctx.restore();
    }
}

// ===============================
// 👑 LÍDER - EXECUTOR QUE PARALISA O MAPA
// ===============================
export class LeaderExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp: 400,
            speed: 20,
            radius: 25,
            reward: 0, // Reward customizado no Executor
            imagePath: './assets_img/Leader.jpg',
            baseDamage: 15,
            attackRange: 300,
            attackSpeed: 2000
        };
        
        super(id, x, y, 'leader', data, path, gameManager);
        
        this.isParalyzingMap = true;
        this.laserRicochetCooldown = 0;
        this.laserRicochetInterval = 3000; // 3s entre ricochetes
        this.abominationCooldown = 0;
        this.abominationInterval = 15000; // 15s para transformar inimigo
        this.abominationTarget = null;
        
        // Ativa paralisia global
        this.activateMapParalysis();
    }
    
 activateMapParalysis() {
        if (!this.gameManager) return;
        
        // ✅ PARALISA TODOS OS CHAMPIONS (INCLUINDO OS QUE SE MOVEM)
        this.gameManager.champions.forEach(champion => {
            if (champion.hp > 0) {
                champion.isParalyzed = true;
                
                // ✅ SALVA ESTADOS ORIGINAIS
                if (!champion.paralysisBackup) {
                    champion.paralysisBackup = {
                        canFly: champion.isFlying || false,
                        canTeleport: champion.type === 'noturno',
                        canMove: true
                    };
                }
                
                // ✅ BLOQUEIA VOO (Iron Man, Karolina)
                if (champion.type === 'ironman' && champion.isFlying) {
                    champion.isFlying = false;
                    champion.orbitProgress = 0;
                }
                
                // ✅ BLOQUEIA VOO DA KAROLINA
                if (champion.type === 'karolinadean' && champion.isFlying) {
                    champion.isFlying = false;
                    champion.flyProgress = 0;
                }
                
                // ✅ BLOQUEIA TELEPORTE DO NOTURNO
                if (champion.type === 'noturno') {
                    champion.canUseTeleport = false;
                }
                
                // Efeito visual de paralisia
                for (let i = 0; i < 10; i++) {
                    const angle = (Math.PI * 2 / 10) * i;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        champion.getCenterX() + Math.cos(angle) * 25,
                        champion.getCenterY() + Math.sin(angle) * 25,
                        12,
                        'yellow',
                        800
                    ));
                }
            }
        });
        
        this.gameManager.showUI('👑 LÍDER: Todos os champions PARALISADOS!', 'warning');
    }
    
    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.gameManager) return;
        
        // ✅ MANTÉM PARALISIA ATIVA EM TODOS
        this.gameManager.champions.forEach(champion => {
            if (champion.hp > 0) {
                champion.isParalyzed = true;
                
                // Iron Man não pode voar
                if (champion.type === 'ironman' && champion.isFlying) {
                    champion.isFlying = false;
                }
                
                // Karolina não pode voar
                if (champion.type === 'karolinadean' && champion.isFlying) {
                    champion.isFlying = false;
                }
                
                // Noturno não pode teleportar
                if (champion.type === 'noturno') {
                    champion.canUseTeleport = false;
                }
            }
        });

        // ⚡ Laser Ricochete
        this.laserRicochetCooldown -= deltaTime;
        if (this.laserRicochetCooldown <= 0) {
            this.fireLaserRicochet();
            this.laserRicochetCooldown = this.laserRicochetInterval;
        }
        
        // 💀 Transformar em Abominável
        this.abominationCooldown -= deltaTime;
        if (this.abominationCooldown <= 0 && !this.abominationTarget) {
            this.transformEnemyToAbomination();
            this.abominationCooldown = this.abominationInterval;
        }
    }
    
    fireLaserRicochet() {
        if (!this.gameManager || this.gameManager.champions.length === 0) return;
        
        // Encontra 2 champions mais próximos
        const targets = this.gameManager.champions
            .filter(c => c.hp > 0)
            .sort((a, b) => {
                const distA = Math.hypot(this.getCenterX() - a.getCenterX(), this.getCenterY() - a.getCenterY());
                const distB = Math.hypot(this.getCenterX() - b.getCenterX(), this.getCenterY() - b.getCenterY());
                return distA - distB;
            })
            .slice(0, 2);
        
        if (targets.length === 0) return;
        
        // Dispara laser no primeiro alvo
        const laser = new LeaderLaserProjectile(
            this.getCenterX(),
            this.getCenterY(),
            targets,
            40,
            this,
            this.gameManager
        );
        
        if (!this.gameManager.leaderLasers) {
            this.gameManager.leaderLasers = [];
        }
        
        this.gameManager.leaderLasers.push(laser);
        this.gameManager.showUI('👑 LÍDER: Laser Ricochete disparado!', 'warning');
    }
    
    transformEnemyToAbomination() {
        if (!this.gameManager || this.gameManager.enemies.length <= 1) return;
        
        // Escolhe um inimigo comum aleatório (que não seja executor)
        const validEnemies = this.gameManager.enemies.filter(e => 
            !e.isExecutor && 
            !e.isAbomination && 
            e.hp > 0 &&
            e.id !== this.id
        );
        
        if (validEnemies.length === 0) return;
        
        const target = validEnemies[Math.floor(Math.random() * validEnemies.length)];
        
        // Transforma em Abominável
        target.isAbomination = true;
        target.isUnstoppable = true; // Imparável
        target.maxHp = 200;
        target.hp = 200;
        target.radiationDamage = 5; // Dano de radiação por segundo
        target.radiationRadius =  90; // ✅ ALCANCE MAIOR
        target.regenRate = 6; // 6 HP/s
        target.lastRegenTime = Date.now();
        target.radiationParticles = [];
        target.data.radius = 28; // ✅ MAIOR

         // ✅ IMAGEM DO ABOMINÁVEL
        target.abominationImage = this.gameManager.createImage('./assets_img/Abomination.webp');
        
        // Efeito visual épico
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            target.getCenterX(),
            target.getCenterY(),
            80,
            1000,
            'rgba(0, 255, 0, 0.8)'
        ));
        
        // Raios verdes
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                target.getCenterX() + Math.cos(angle) * 30,
                target.getCenterY() + Math.sin(angle) * 30,
                15,
                'lime',
                1000
            ));
        }
        
        this.abominationTarget = target;
        this.gameManager.showUI('👑 LÍDER: Inimigo transformado em ABOMINÁVEL! ☢️', 'warning');
    }
    
   onDeath() {
        // ✅ REMOVE PARALISIA DE TODOS OS CHAMPIONS
        if (this.gameManager) {
            this.gameManager.champions.forEach(champion => {
                if (champion.isParalyzed) {
                    champion.isParalyzed = false;
                    
                    // Restaura habilidades
                    if (champion.paralysisBackup) {
                        if (champion.type === 'noturno') {
                            champion.canUseTeleport = true;
                        }
                        champion.paralysisBackup = null;
                    }
                    
                    // Efeito de libertação
                    for (let i = 0; i < 8; i++) {
                        const angle = (Math.PI * 2 / 8) * i;
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            champion.getCenterX() + Math.cos(angle) * 20,
                            champion.getCenterY() + Math.sin(angle) * 20,
                            10,
                            'cyan',
                            600
                        ));
                    }
                }
            });
            
            this.gameManager.showUI('✅ Champions libertados da paralisia!', 'success');
        }
        
        super.onDeath();
    }
    
    draw(ctx) {
        super.draw(ctx);
        this.drawCrown(ctx);
        
        // Aura de paralisia
        const time = Date.now() / 1000;
        const pulseSize = 50 + Math.sin(time * 3) * 10;
        
        ctx.save();
        const auraGradient = ctx.createRadialGradient(
            this.getCenterX(), this.getCenterY(), 0,
            this.getCenterX(), this.getCenterY(), pulseSize
        );
        auraGradient.addColorStop(0, 'rgba(255, 255, 0, 0.4)');
        auraGradient.addColorStop(0.7, 'rgba(255, 200, 0, 0.2)');
        auraGradient.addColorStop(1, 'rgba(255, 150, 0, 0)');
        
        ctx.fillStyle = auraGradient;
        ctx.beginPath();
        ctx.arc(this.getCenterX(), this.getCenterY(), pulseSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

// ===============================
// 🌫️ MISTÉRIO - EXECUTOR COM ILUSÕES
// ===============================
export class MysteryExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp: 400,
            speed: 25,
            radius: 25,
            reward: 0,
            imagePath: './assets_img/mystery_executor.png',
            baseDamage: 12,
            attackRange: 250,
            attackSpeed: 2500
        };
        
        super(id, x, y, 'mystery', data, path, gameManager);
        
        this.isRealMystery = true;
        this.illusions = [];
        this.illusionsKilled = 0;
        this.rangeBonus = 0; // +2% por ilusão morta
        this.blindnessBonus = 0; // +2% por ilusão morta
        this.poisonGasCooldown = 0;
        this.poisonGasInterval = 4000; // 4s entre gases
        this.sinisterAuraPhase = 0;
        
        // Cria 5 ilusões
        this.createIllusions();
    }
    
    createIllusions() {
        if (!this.gameManager) return;
        
        const canvas = this.gameManager.canvas;
        
        for (let i = 0; i < 5; i++) {
            const illusionX = 100 + Math.random() * (canvas.width - 200);
            const illusionY = 50 + Math.random() * (canvas.height - 100);
            
            const illusion = {
                id: `illusion-${Date.now()}-${i}`,
                x: illusionX,
                y: illusionY,
                radius: 25,
                hp: 100,
                maxHp: 100,
                getCenterX: function() { return this.x + this.radius; },
                getCenterY: function() { return this.y + this.radius; },
                isIllusion: true,
                master: this,
                alpha: 0.8,
                hue: Math.random() * 360,
                poisonRadius: 80,
                poisonDamage: 3,
                
                // ✅ ADICIONE ESTAS PROPRIEDADES:
                image: this.gameManager.createImage('./assets_img/mysterio.jpg'),
                vel: this.data.speed, // Mesma velocidade do mestre
                pathIndex: 0,
                path: [
                    { x: illusionX, y: illusionY },
                    { x: canvas.width + 50, y: illusionY }
                ]
            };
            
            this.illusions.push(illusion);
                
                // Efeito de spawn
                for (let p = 0; p < 15; p++) {
                    const angle = (Math.PI * 2 / 15) * p;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        illusion.getCenterX() + Math.cos(angle) * 25,
                        illusion.getCenterY() + Math.sin(angle) * 25,
                        12,
                        'purple',
                        800
                    ));
                }
            }
            
            this.gameManager.showUI('🌫️ MISTÉRIO: 5 ilusões criadas! Encontre o verdadeiro!', 'warning');
        }
        
        update(deltaTime) {
            super.update(deltaTime);
            
            if (!this.gameManager) return;
            
            this.sinisterAuraPhase += deltaTime / 100;

            // ✅ ATUALIZA MOVIMENTO DAS ILUSÕES
            this.illusions.forEach(illusion => {
            if (illusion.pathIndex < illusion.path.length - 1) {
                const target = illusion.path[illusion.pathIndex + 1];
                const dx = target.x - illusion.x;
                const dy = target.y - illusion.y;
                const distance = Math.hypot(dx, dy);
                
                if (distance < 5) {
                    illusion.pathIndex++;
                } else {
                    const angle = Math.atan2(dy, dx);
                    const moveAmount = illusion.vel * (deltaTime / 1000);
                    illusion.x += Math.cos(angle) * moveAmount;
                    illusion.y += Math.sin(angle) * moveAmount;
                }
            }
        });
            
            // ☠️ Gás Venenoso
            this.poisonGasCooldown -= deltaTime;
            if (this.poisonGasCooldown <= 0) {
                this.releasePoisonGas();
                this.poisonGasCooldown = this.poisonGasInterval;
            }
            
            // Remove ilusões mortas
            this.illusions = this.illusions.filter(illusion => {
                if (illusion.hp <= 0) {
                    this.onIllusionKilled(illusion);
                    return false;
                }
                return true;
            });
            
            // 25% chance de champions não enxergarem
            this.gameManager.champions.forEach(champion => {
                if (Math.random() < 0.0025 && !champion.isBlinded) { // ~0.25% por frame
                    champion.isBlinded = true;
                    champion.blindEndTime = Date.now() + 2000;
                    
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        champion.getCenterX(),
                        champion.getCenterY() - 30,
                        'CEGO!',
                        'purple',
                        1000
                    ));
                }
            });
        }
        
        releasePoisonGas() {
            if (!this.gameManager) return;
            
            // Gás venenoso do Mistério real
            const gas = {
                x: this.getCenterX(),
                y: this.getCenterY(),
                radius: 100,
                duration: 5000,
                spawnTime: Date.now(),
                damage: 5,
                owner: this
            };
            
            if (!this.gameManager.poisonGases) {
                this.gameManager.poisonGases = [];
            }
            
            this.gameManager.poisonGases.push(gas);
            
            // Também libera gás das ilusões
            this.illusions.forEach(illusion => {
                const illusionGas = {
                    x: illusion.getCenterX(),
                    y: illusion.getCenterY(),
                    radius: illusion.poisonRadius,
                    duration: 5000,
                    spawnTime: Date.now(),
                    damage: illusion.poisonDamage,
                    owner: this
                };
                
                this.gameManager.poisonGases.push(illusionGas);
            });
        }
        
        onIllusionKilled(illusion) {
            this.illusionsKilled++;
            this.rangeBonus += 0.02; // +2%
            this.blindnessBonus += 0.02; // +2%
            
            // Atualiza alcance do Mistério real
            this.data.attackRange = 250 * (1 + this.rangeBonus);
            
            // Efeito de morte da ilusão
            if (this.gameManager) {
                this.gameManager.effects.push(new this.gameManager.BamfEffect(
                    illusion.getCenterX(),
                    illusion.getCenterY(),
                    'purple',
                    600
                ));
                
                for (let i = 0; i < 10; i++) {
                    const angle = (Math.PI * 2 / 10) * i;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        illusion.getCenterX() + Math.cos(angle) * 20,
                        illusion.getCenterY() + Math.sin(angle) * 20,
                        12,
                        'purple',
                        600
                    ));
                }
                
                this.gameManager.showUI(`🌫️ Ilusão destruída! Mistério ficou mais forte! (+${(this.rangeBonus * 100).toFixed(0)}% alcance)`, 'warning');
            }
        }
        
        onDeath() {
            // Remove todas as ilusões
            if (this.gameManager) {
                this.illusions.forEach(illusion => {
                    this.gameManager.effects.push(new this.gameManager.BamfEffect(
                        illusion.getCenterX(),
                        illusion.getCenterY(),
                        'purple',
                        800
                    ));
                });
                
                this.illusions = [];
                this.gameManager.showUI('🌫️ Mistério verdadeiro derrotado! Ilusões desapareceram!', 'success');
            }
            
            super.onDeath();
        }
        
        draw(ctx) {
            super.draw(ctx);
            this.drawCrown(ctx);
            
            // Aura sinistra verde
            const pulseSize = 60 + Math.sin(this.sinisterAuraPhase) * 15;
            
            ctx.save();
            const auraGradient = ctx.createRadialGradient(
                this.getCenterX(), this.getCenterY(), 0,
                this.getCenterX(), this.getCenterY(), pulseSize
            );
            auraGradient.addColorStop(0, 'rgba(100, 255, 100, 0.5)');
            auraGradient.addColorStop(0.6, 'rgba(50, 200, 50, 0.3)');
            auraGradient.addColorStop(1, 'rgba(0, 150, 0, 0)');
            
            ctx.fillStyle = auraGradient;
            ctx.beginPath();
            ctx.arc(this.getCenterX(), this.getCenterY(), pulseSize, 0, Math.PI * 2);
            ctx.fill();
            
            // Fumaça verde
            if (Math.random() < 0.3) {
                const smokeX = this.getCenterX() + (Math.random() - 0.5) * 40;
                const smokeY = this.getCenterY() + (Math.random() - 0.5) * 40;
                
                ctx.fillStyle = `rgba(50, 255, 50, ${0.3 + Math.random() * 0.3})`;
                ctx.beginPath();
                ctx.arc(smokeX, smokeY, 8 + Math.random() * 8, 0, Math.PI * 2);
                ctx.fill();
            }
            
            ctx.restore();
            
            // Indicador de bônus
            if (this.illusionsKilled > 0) {
                ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.shadowColor = 'rgba(100, 255, 100, 1)';
                ctx.shadowBlur = 10;
                ctx.fillText(`↑${(this.rangeBonus * 100).toFixed(0)}%`, this.getCenterX(), this.getCenterY() - this.radius - 35);
                ctx.shadowBlur = 0;
            }
        }
}

// ===============================
// ⚡ LASER RICOCHETE DO LÍDER
// ===============================
export class LeaderLaserProjectile {  // ← ADICIONE 'export' AQUI
    constructor(x, y, targets, damage, owner, gameManager) {
        this.x = x;
        this.y = y;
        this.targets = targets;
        this.currentTargetIndex = 0;
        this.damage = damage;
        this.owner = owner;
        this.gameManager = gameManager;
        this.speed = 500;
        this.isDestroyed = false;
        this.trailParticles = [];
    }
    
    update(deltaTime) {
        if (this.currentTargetIndex >= this.targets.length) {
            this.isDestroyed = true;
            return;
        }
        
        const target = this.targets[this.currentTargetIndex];
        
        if (!target || target.hp <= 0) {
            this.currentTargetIndex++;
            return;
        }
        
        const targetX = target.getCenterX();
        const targetY = target.getCenterY();
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        
        // Adiciona rastro
        this.trailParticles.push({
            x: this.x,
            y: this.y,
            life: 1
        });
        
        if (this.trailParticles.length > 15) {
            this.trailParticles.shift();
        }
        
        this.trailParticles.forEach(p => p.life -= 0.05);
        
        // Movimento
        const moveAmount = this.speed * (deltaTime / 1000);
        
        if (distance < 25) {
            // Acertou o alvo
            target.takeDamage(this.damage, this.owner);
            
            // Efeito de impacto
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                targetX, targetY, 40, 400, 'rgba(0, 255, 0, 0.8)'
            ));
            
            // Partículas
            for (let i = 0; i < 8; i++) {
                const particleAngle = (Math.PI * 2 / 8) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    targetX + Math.cos(particleAngle) * 15,
                    targetY + Math.sin(particleAngle) * 15,
                    10,
                    'lime',
                    500
                ));
            }
            
            // Vai para o próximo alvo
            this.currentTargetIndex++;
            
            if (this.currentTargetIndex >= this.targets.length) {
                this.isDestroyed = true;
            }
        } else {
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }
    }
    
    draw(ctx) {
        ctx.save();
        
        // Rastro
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
                gradient.addColorStop(0, `rgba(0, 255, 0, ${p.life})`);
                gradient.addColorStop(1, 'rgba(0, 200, 0, 0)');
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Laser verde
        const laserGradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, 20);
        laserGradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        laserGradient.addColorStop(0.4, 'rgba(0, 255, 0, 0.9)');
        laserGradient.addColorStop(1, 'rgba(0, 200, 0, 0)');
        
        ctx.fillStyle = laserGradient;
        ctx.shadowColor = 'rgba(0, 255, 0, 1)';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // Núcleo
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, 8, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}

// ===============================
// 🦁 DENTES DE SABRE - EXECUTOR BERSERKER
// ===============================
export class SabretoothExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp: 500,
            speed: 30,
            radius: 26,
            reward: 0,
            imagePath: './assets_img/Sabretooth.jpg',
            baseDamage: 18,
            attackRange: 50, // Corpo a corpo
            attackSpeed: 800 // Ataque rápido
        };
        
        super(id, x, y, 'sabretooth', data, path, gameManager);
        
        // ⚔️ CAÇADA IMPLACÁVEL
        this.huntedTarget = null;
        this.huntedTargetDamage = 0;
        this.huntBonusSpeed = 0.20; // +20%
        this.huntBonusDamage = 0.20; // +20%
        this.lastDamageSource = null;
        this.damageTracker = new Map(); // Rastreia dano de cada champion
        
        // 💨 INVESTIDA SELVAGEM
        this.dashCooldown = 0;
        this.dashInterval = 6000; // 6s
        this.dashSpeed = 400;
        this.dashDuration = 0;
        this.isDashing = false;
        this.dashTargetX = 0;
        this.dashTargetY = 0;
        this.dashStunDuration = 500; // 0.5s
        this.dashDamage = 60;
        
        // 🩸 FÚRIA SANGRENTA
        this.isEnraged = false;
        this.enrageThreshold = 0.20; // 20% HP
        this.enrageDuration = 5000;
        this.enrageEndTime = 0;
        this.enrageSpeedBonus = 0.25; // +25%
        this.enrageDamageBonus = 0.20; // +20%
        this.enrageRegenRate = 0.01; // 1% por segundo
        
        // 🗡️ RASGO BRUTAL
        this.slashCombo = 0; // 0 ou 1 (2 cortes)
        this.lastSlashTime = 0;
        this.slashComboWindow = 600; // 0.6s para combo
        this.deepWoundDuration = 4000; // 4s
        this.deepWoundHealReduction = 0.50; // -50% cura
        
        // 🎯 COMPORTAMENTO
        this.neverRetreat = true;
        this.prioritizeCloseTowers = true;
        
        // 🎨 VISUAL
        this.furyAuraPhase = 0;
        this.clawTrails = [];
        
        console.log('🦁 DENTES DE SABRE: Caçador selvagem spawnou!');
    }
    
    // ===============================
    // 🎯 CAÇADA IMPLACÁVEL
    // ===============================
    trackDamageSource(amount, attacker) {
        if (!attacker || !attacker.id) return;
        
        const currentDamage = this.damageTracker.get(attacker.id) || 0;
        this.damageTracker.set(attacker.id, currentDamage + amount);
        
        // Atualiza alvo caçado
        let maxDamage = 0;
        let newTarget = null;
        
        this.damageTracker.forEach((damage, championId) => {
            if (damage > maxDamage) {
                maxDamage = damage;
                const champion = this.gameManager.champions.find(c => c.id === championId);
                if (champion && champion.hp > 0) {
                    newTarget = champion;
                }
            }
        });
        
        if (newTarget && newTarget !== this.huntedTarget) {
            this.huntedTarget = newTarget;
            this.huntedTargetDamage = maxDamage;
            
            // Efeito visual de marcação
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                newTarget.getCenterX(),
                newTarget.getCenterY() - 40,
                '🎯 CAÇADO!',
                'red',
                1000
            ));
            
            for (let i = 0; i < 12; i++) {
                const angle = (Math.PI * 2 / 12) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    newTarget.getCenterX() + Math.cos(angle) * 30,
                    newTarget.getCenterY() + Math.sin(angle) * 30,
                    12,
                    'darkred',
                    800
                ));
            }
        }
    }
    
    getEffectiveSpeed() {
        let speed = this.data.speed;
        
        // Bônus da caçada
        if (this.huntedTarget && this.huntedTarget.hp > 0) {
            speed *= (1 + this.huntBonusSpeed);
        }
        
        // Bônus da fúria
        if (this.isEnraged) {
            speed *= (1 + this.enrageSpeedBonus);
        }
        
        return speed;
    }
    
    getEffectiveDamage() {
        let damage = this.data.baseDamage;
        
        // Bônus da caçada (apenas contra alvo)
        if (this.huntedTarget && this.lastAttackedChampion === this.huntedTarget) {
            damage *= (1 + this.huntBonusDamage);
        }
        
        // Bônus da fúria
        if (this.isEnraged) {
            damage *= (1 + this.enrageDamageBonus);
        }
        
        return damage;
    }
    
    // ===============================
    // 💨 INVESTIDA SELVAGEM
    // ===============================
    executeDash() {
        if (!this.gameManager || this.isDashing) return;
        
        // Encontra o champion que mais causou dano
        let maxDamage = 0;
        let dashTarget = null;
        
        this.damageTracker.forEach((damage, championId) => {
            if (damage > maxDamage) {
                const champion = this.gameManager.champions.find(c => c.id === championId && c.hp > 0);
                if (champion) {
                    maxDamage = damage;
                    dashTarget = champion;
                }
            }
        });
        
        if (!dashTarget) return;
        
        this.isDashing = true;
        this.dashDuration = 1000; // 1s de dash
        this.dashTargetX = dashTarget.getCenterX();
        this.dashTargetY = dashTarget.getCenterY();
        
        // Efeito visual de preparação
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(),
            this.getCenterY(),
            50,
            300,
            'rgba(255, 100, 0, 0.8)'
        ));
        
        this.gameManager.showUI('🦁 INVESTIDA SELVAGEM!', 'warning');
    }
    
    updateDash(deltaTime) {
        if (!this.isDashing) return;
        
        this.dashDuration -= deltaTime;
        
        if (this.dashDuration <= 0) {
            this.isDashing = false;
            
            // Impacto no destino
            this.dashImpact();
            return;
        }
        
        // Movimento do dash
        const dx = this.dashTargetX - this.getCenterX();
        const dy = this.dashTargetY - this.getCenterY();
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        
        if (distance < 10) {
            this.isDashing = false;
            this.dashImpact();
            return;
        }
        
        const moveAmount = this.dashSpeed * (deltaTime / 1000);
        this.x += Math.cos(angle) * moveAmount;
        this.y += Math.sin(angle) * moveAmount;
        
        // Rastro de dash
        if (Math.random() < 0.3) {
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + (Math.random() - 0.5) * 30,
                this.getCenterY() + (Math.random() - 0.5) * 30,
                15,
                'orange',
                400
            ));
        }
    }
    
    dashImpact() {
        if (!this.gameManager) return;
        
        const impactRadius = 80;
        
        // Dano e stun em champions próximos
        this.gameManager.champions.forEach(champion => {
            const dist = Math.hypot(
                champion.getCenterX() - this.getCenterX(),
                champion.getCenterY() - this.getCenterY()
            );
            
            if (dist <= impactRadius && champion.hp > 0) {
                champion.takeDamage(this.dashDamage, this);
                
                // Atordoamento
                champion.isStunned = true;
                champion.stunEndTime = Date.now() + this.dashStunDuration;
                
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    champion.getCenterX(),
                    champion.getCenterY() - 30,
                    'ATORDOADO!',
                    'yellow',
                    800
                ));
            }
        });
        
        // Explosão visual
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(),
            this.getCenterY(),
            impactRadius,
            800,
            'rgba(255, 150, 0, 0.9)'
        ));
        
        // Ondas de choque
        for (let i = 0; i < 2; i++) {
            setTimeout(() => {
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    this.getCenterX(),
                    this.getCenterY(),
                    60 + i * 30,
                    400
                ));
            }, i * 100);
        }
    }
    
    // ===============================
    // 🩸 FÚRIA SANGRENTA
    // ===============================
    checkEnrage() {
        if (this.isEnraged) return;
        
        const hpPercent = this.hp / this.maxHp;
        
        if (hpPercent <= this.enrageThreshold) {
            this.isEnraged = true;
            this.enrageEndTime = Date.now() + this.enrageDuration;
            
            // Efeito visual épico
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.getCenterX(),
                this.getCenterY(),
                100,
                1000,
                'rgba(255, 0, 0, 0.9)'
            ));
            
            // Raios vermelhos
            for (let i = 0; i < 20; i++) {
                const angle = (Math.PI * 2 / 20) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 40,
                    this.getCenterY() + Math.sin(angle) * 40,
                    18,
                    'red',
                    1200
                ));
            }
            
            this.gameManager.showUI('🦁 FÚRIA SANGRENTA ATIVADA!', 'ultimate');
        }
    }
    
    updateEnrage(deltaTime) {
        if (!this.isEnraged) return;
        
        // Regeneração
        const regenAmount = this.maxHp * this.enrageRegenRate * (deltaTime / 1000);
        this.hp = Math.min(this.hp + regenAmount, this.maxHp);
        
        // Partículas de fúria
        if (Math.random() < 0.2) {
            const angle = Math.random() * Math.PI * 2;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 25,
                this.getCenterY() + Math.sin(angle) * 25,
                12,
                'darkred',
                500
            ));
        }
        
        // Fim da fúria
        if (Date.now() >= this.enrageEndTime) {
            this.isEnraged = false;
            this.gameManager.showUI('🦁 Fúria Sangrenta terminou', 'info');
        }
    }
    
    // ===============================
    // 🗡️ RASGO BRUTAL (2 Cortes)
    // ===============================
    performSlashAttack(target) {
        if (!target) return;
        
        const now = Date.now();
        const damage = this.getEffectiveDamage();
        
        // Sistema de combo
        if (now - this.lastSlashTime > this.slashComboWindow) {
            this.slashCombo = 0;
        }
        
        // Corte 1 ou 2
        this.slashCombo = (this.slashCombo + 1) % 2;
        this.lastSlashTime = now;
        
        // Dano dobrado (2 cortes rápidos)
        target.takeDamage(damage, this);
        
        // Aplica ferida profunda
        target.hasDeepWound = true;
        target.deepWoundEndTime = now + this.deepWoundDuration;
        target.deepWoundHealReduction = this.deepWoundHealReduction;
        
        // Efeito visual do corte
        const slashAngle = this.slashCombo === 0 ? -0.5 : 0.5;
        
        for (let i = 0; i < 5; i++) {
            const offset = i * 10;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                target.getCenterX() + Math.cos(slashAngle) * offset,
                target.getCenterY() + Math.sin(slashAngle) * offset,
                10,
                'crimson',
                400
            ));
        }
        
        // Rastro da garra
        this.clawTrails.push({
            x: target.getCenterX(),
            y: target.getCenterY(),
            angle: slashAngle,
            life: 1
        });
        
        if (this.clawTrails.length > 10) {
            this.clawTrails.shift();
        }
        
        // Indicador de ferida
        if (this.slashCombo === 1) {
            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                target.getCenterX(),
                target.getCenterY() - 35,
                '🩸 FERIDA PROFUNDA!',
                'darkred',
                1000
            ));
        }
    }
    
    // ===============================
    // 📊 UPDATE PRINCIPAL
    // ===============================
    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.gameManager) return;
        
        // Verifica fúria
        this.checkEnrage();
        
        // Atualiza fúria
        if (this.isEnraged) {
            this.updateEnrage(deltaTime);
        }
        
        // Atualiza dash
        if (this.isDashing) {
            this.updateDash(deltaTime);
            return; // Não faz mais nada durante o dash
        }
        
        // Cooldown do dash
        this.dashCooldown -= deltaTime;
        if (this.dashCooldown <= 0 && this.damageTracker.size > 0) {
            this.executeDash();
            this.dashCooldown = this.dashInterval;
        }
        
        // Atualiza velocidade baseada na caçada
        this.vel = this.getEffectiveSpeed();
        
        // Remove alvo caçado se morreu
        if (this.huntedTarget && this.huntedTarget.hp <= 0) {
            this.huntedTarget = null;
            this.damageTracker.delete(this.huntedTarget?.id);
        }
        
        // Atualiza rastros de garras
        this.clawTrails.forEach(trail => trail.life -= 0.05);
        this.clawTrails = this.clawTrails.filter(t => t.life > 0);
        
        // Aura visual
        this.furyAuraPhase += deltaTime / 100;
    }
    
    // ===============================
    // 💥 OVERRIDE: TAKE DAMAGE
    // ===============================
    takeDamage(amount, attacker) {
        super.takeDamage(amount, attacker);
        
        // Rastreia fonte de dano
        this.trackDamageSource(amount, attacker);
        
        // Sangue extra
        if (this.gameManager) {
            for (let i = 0; i < 3; i++) {
                const angle = Math.random() * Math.PI * 2;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 15,
                    this.getCenterY() + Math.sin(angle) * 15,
                    10,
                    'darkred',
                    500
                ));
            }
        }
    }
    
    // ===============================
    // 💀 OVERRIDE: DEATH
    // ===============================
    onDeath() {
        if (this.gameManager) {
            // Remove marcações
            this.damageTracker.clear();
            
            // Explosão brutal
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.getCenterX(),
                this.getCenterY(),
                120,
                1500,
                'rgba(139, 0, 0, 1)'
            ));
            
            // Sangue explosivo
            for (let i = 0; i < 40; i++) {
                const angle = (Math.PI * 2 / 40) * i;
                const distance = 30 + Math.random() * 40;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * distance,
                    this.getCenterY() + Math.sin(angle) * distance,
                    15,
                    'crimson',
                    1500
                ));
            }
        }
        
        super.onDeath();
    }
    
    // ===============================
    // 🎨 RENDER
    // ===============================
    draw(ctx) {
        // Rastros de garras
        this.clawTrails.forEach(trail => {
            if (trail.life > 0) {
                ctx.save();
                ctx.translate(trail.x, trail.y);
                ctx.rotate(trail.angle);
                
                ctx.strokeStyle = `rgba(139, 0, 0, ${trail.life})`;
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                
                ctx.beginPath();
                ctx.moveTo(-20, -10);
                ctx.lineTo(20, 10);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(-15, 0);
                ctx.lineTo(25, 0);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(-20, 10);
                ctx.lineTo(20, -10);
                ctx.stroke();
                
                ctx.restore();
            }
        });
        
        // Aura de fúria
        if (this.isEnraged) {
            const pulseSize = 70 + Math.sin(this.furyAuraPhase) * 20;
            
            ctx.save();
            const auraGradient = ctx.createRadialGradient(
                this.getCenterX(), this.getCenterY(), 0,
                this.getCenterX(), this.getCenterY(), pulseSize
            );
            auraGradient.addColorStop(0, 'rgba(255, 0, 0, 0.6)');
            auraGradient.addColorStop(0.5, 'rgba(200, 0, 0, 0.4)');
            auraGradient.addColorStop(1, 'rgba(150, 0, 0, 0)');
            
            ctx.fillStyle = auraGradient;
            ctx.beginPath();
            ctx.arc(this.getCenterX(), this.getCenterY(), pulseSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        
        // Marcação de alvo caçado
        if (this.huntedTarget && this.huntedTarget.hp > 0) {
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.7)';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            
            ctx.beginPath();
            ctx.moveTo(this.getCenterX(), this.getCenterY());
            ctx.lineTo(this.huntedTarget.getCenterX(), this.huntedTarget.getCenterY());
            ctx.stroke();
            
            ctx.setLineDash([]);
            ctx.restore();
        }
        
        super.draw(ctx);
        this.drawCrown(ctx);
        
        // Indicador de fúria
        if (this.isEnraged) {
            ctx.fillStyle = 'rgba(255, 0, 0, 0.9)';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255, 0, 0, 1)';
            ctx.shadowBlur = 10;
            ctx.fillText('🩸 FÚRIA', this.getCenterX(), this.getCenterY() - this.radius - 40);
            ctx.shadowBlur = 0;
        }
    }
}

// ===============================
// 🤖 MOLDE MESTRE - EXECUTOR FABRICANTE
// ===============================
export class MasterMoldExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp: 450,
            speed: 22,
            radius: 28,
            reward: 0,
            imagePath: './assets_img/molde_mestre.webp',
            baseDamage: 15,
            attackRange: 200,
            attackSpeed: 2000
        };
        
        super(id, x, y, 'mastermold', data, path, gameManager);
        
        // 🏭 PRODUÇÃO DE SENTINELAS
        this.maxSentinels = 3;
        this.sentinels = [];
        this.spawnCooldownBase = 1000; // 1s base
        this.spawnCooldown = 0;
        this.spawnRadius = 100;
        this.productionBoostActive = false; // +30% quando <50% HP
        this.productionBoostMultiplier = 0.70; // 0.7s ao invés de 1s = +30% mais rápido
        
        // 📊 CONTADOR DE TIPOS DESTRUÍDOS
        this.sentinelDeaths = {
            energy: 0,
            cannonball: 0,
            adaptoid: 0
        };
        this.priorityType = null; // Tipo prioritário para reposição
        
        // 🎯 SISTEMA DE PRIORIZAÇÃO
        this.lastDestroyedType = null;
        this.lastDestroyedTime = 0;
        this.quickDestructionThreshold = 3000; // 3s = "destruído rápido demais"
        
        // 🎨 VISUAL
        this.factoryGlow = 0;
        this.productionParticles = [];
        
        console.log('🤖 MOLDE MESTRE: Fábrica de Sentinelas ativada!');
    }
    
    // ===============================
    // 🏭 SISTEMA DE PRODUÇÃO
    // ===============================
    getProductionSpeed() {
        const hpPercent = this.hp / this.maxHp;
        
        if (hpPercent < 0.50 && !this.productionBoostActive) {
            this.productionBoostActive = true;
            this.gameManager.showUI('🤖 MOLDE MESTRE: Produção acelerada! +30%', 'warning');
        }
        
        if (this.productionBoostActive) {
            return this.spawnCooldownBase * this.productionBoostMultiplier;
        }
        
        return this.spawnCooldownBase;
    }
    
    decideSentinelType() {
        // 1️⃣ PRIORIDADE: Recriar tipo destruído recentemente
        if (this.priorityType) {
            const type = this.priorityType;
            this.priorityType = null; // Reseta após usar
            return type;
        }
        
        // 2️⃣ ESTRATÉGIA: Balancear tipos
        const counts = {
            energy: this.sentinels.filter(s => s.type === 'energy').length,
            cannonball: this.sentinels.filter(s => s.type === 'cannonball').length,
            adaptoid: this.sentinels.filter(s => s.type === 'adaptoid').length
        };
        
        // 3️⃣ ADAPTOID: Apenas se HP baixo (<50%)
        const hpPercent = this.hp / this.maxHp;
        if (hpPercent < 0.50 && counts.adaptoid < 2) {
            return 'adaptoid';
        }
        
        // 4️⃣ BALANCEAMENTO: Cria o tipo com menos unidades
        const minCount = Math.min(counts.energy, counts.cannonball, counts.adaptoid);
        
        if (counts.energy === minCount) return 'energy';
        if (counts.cannonball === minCount) return 'cannonball';
        return 'adaptoid';
    }
    
    spawnSentinel() {
        if (this.sentinels.length >= this.maxSentinels) return;
        
        const type = this.decideSentinelType();
        const angle = Math.random() * Math.PI * 2;
        const spawnX = this.getCenterX() + Math.cos(angle) * this.spawnRadius;
        const spawnY = this.getCenterY() + Math.sin(angle) * this.spawnRadius;
        
        let sentinel = null;
        
        switch(type) {
            case 'energy':
                sentinel = new EnergySentinel(
                    `sentinel-energy-${Date.now()}-${Math.random()}`,
                    spawnX,
                    spawnY,
                    this,
                    this.gameManager
                );
                break;
                
            case 'cannonball':
                sentinel = new CannonballSentinel(
                    `sentinel-cannonball-${Date.now()}-${Math.random()}`,
                    spawnX,
                    spawnY,
                    this,
                    this.gameManager
                );
                break;
                
            case 'adaptoid':
                sentinel = new AdaptoidSentinel(
                    `sentinel-adaptoid-${Date.now()}-${Math.random()}`,
                    spawnX,
                    spawnY,
                    this,
                    this.gameManager
                );
                break;
        }
        
        if (sentinel) {
            this.sentinels.push(sentinel);
            
            // ✅ EFEITO DE FABRICAÇÃO ÉPICO
            
            // 1️⃣ Explosão central
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                spawnX,
                spawnY,
                80,
                800,
                'rgba(0, 150, 255, 0.8)'
            ));
            
            // 2️⃣ Raios azuis girando
            for (let i = 0; i < 20; i++) {
                const particleAngle = (Math.PI * 2 / 20) * i;
                setTimeout(() => {
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        spawnX + Math.cos(particleAngle) * 40,
                        spawnY + Math.sin(particleAngle) * 40,
                        12,
                        'cyan',
                        600
                    ));
                }, i * 30);
            }
            
            // 3️⃣ Ondas de choque
            for (let w = 0; w < 3; w++) {
                setTimeout(() => {
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        spawnX,
                        spawnY,
                        50 + w * 25,
                        400
                    ));
                }, w * 100);
            }
            
            // 4️⃣ Linha de energia do Molde Mestre até a sentinela
            for (let i = 0; i < 10; i++) {
                const t = i / 10;
                const lineX = this.getCenterX() + (spawnX - this.getCenterX()) * t;
                const lineY = this.getCenterY() + (spawnY - this.getCenterY()) * t;
                
                setTimeout(() => {
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        lineX,
                        lineY,
                        10,
                        'lightblue',
                        300
                    ));
                }, i * 40);
            }
            
            // 5️⃣ Texto de tipo
            const typeNames = {
                energy: '⚡ ENERGIA',
                cannonball: '🚀 CANHÃO',
                adaptoid: '🛡️ ADAPTOID'
    };
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            spawnX,
            spawnY - 30,
            typeNames[type],
            'cyan',
            1000
        ));
    }
    }
        
    onSentinelDestroyed(sentinel) {
        const destroyTime = Date.now();
        const type = sentinel.type;
        
        // Remove da lista
        this.sentinels = this.sentinels.filter(s => s.id !== sentinel.id);
        
        // Incrementa contador
        this.sentinelDeaths[type]++;
        
        // ✅ DETECÇÃO DE DESTRUIÇÃO RÁPIDA
        if (this.lastDestroyedType === type && 
            (destroyTime - this.lastDestroyedTime) < this.quickDestructionThreshold) {
            
            this.priorityType = type;
            
        }
        
        this.lastDestroyedType = type;
        this.lastDestroyedTime = destroyTime;
    }
    
    // ===============================
    // 📊 UPDATE PRINCIPAL
    // ===============================
    update(deltaTime) {
        super.update(deltaTime);
        
        if (!this.gameManager) return;
        
        // 🏭 Produção de sentinelas
        this.spawnCooldown -= deltaTime;
        if (this.spawnCooldown <= 0) {
            this.spawnSentinel();
            this.spawnCooldown = this.getProductionSpeed();
        }
        
        // 🤖 Atualiza sentinelas
        this.sentinels.forEach(sentinel => {
            if (sentinel && sentinel.update) {
                sentinel.update(deltaTime);
            }
        });
        
        // 🗑️ Remove sentinelas mortas
        this.sentinels = this.sentinels.filter(s => s.hp > 0);
        
        // 🎨 Visual
        this.factoryGlow += deltaTime / 100;
        
        // Partículas de produção
        if (this.productionBoostActive && Math.random() < 0.3) {
            const angle = Math.random() * Math.PI * 2;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 30,
                this.getCenterY() + Math.sin(angle) * 30,
                12,
                'orange',
                400
            ));
        }
    }
    
    // ===============================
    // 💀 OVERRIDE: DEATH
    // ===============================
    onDeath() {
        // Destrói todas as sentinelas
        if (this.gameManager) {
            this.sentinels.forEach(sentinel => {
                if (sentinel.hp > 0) {
                    this.gameManager.effects.push(new this.gameManager.BamfEffect(
                        sentinel.x,
                        sentinel.y,
                        'cyan',
                        600
                    ));
                }
            });
            
            this.sentinels = [];
            
            // Explosão da fábrica
            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.getCenterX(),
                this.getCenterY(),
                150,
                1500,
                'rgba(0, 150, 255, 0.9)'
            ));
            
            this.gameManager.showUI('🤖 MOLDE MESTRE: Fábrica destruída!', 'success');
        }
        
        super.onDeath();
    }
    
    // ===============================
    // 🎨 RENDER
    // ===============================
    draw(ctx) {
        // Aura de produção
        const pulseSize = 50 + Math.sin(this.factoryGlow) * 15;
        const alpha = this.productionBoostActive ? 0.6 : 0.3;
        
        ctx.save();
        const auraGradient = ctx.createRadialGradient(
            this.getCenterX(), this.getCenterY(), 0,
            this.getCenterX(), this.getCenterY(), pulseSize
        );
        auraGradient.addColorStop(0, `rgba(0, 150, 255, ${alpha})`);
        auraGradient.addColorStop(0.5, `rgba(0, 100, 200, ${alpha * 0.5})`);
        auraGradient.addColorStop(1, 'rgba(0, 50, 150, 0)');
        
        ctx.fillStyle = auraGradient;
        ctx.beginPath();
        ctx.arc(this.getCenterX(), this.getCenterY(), pulseSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        
        super.draw(ctx);
        this.drawCrown(ctx);
        
        // Sentinelas ativas
        this.sentinels.forEach(sentinel => {
            if (sentinel && sentinel.draw) {
                sentinel.draw(ctx);
            }
        });
        
        // Contador de sentinelas
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 150, 255, 1)';
        ctx.shadowBlur = 10;
        ctx.fillText(
            `🤖 ${this.sentinels.length}/${this.maxSentinels}`,
            this.getCenterX(),
            this.getCenterY() - this.radius - 35
        );
        ctx.shadowBlur = 0;
        
        // Indicador de boost
        if (this.productionBoostActive) {
            ctx.fillStyle = 'rgba(255, 150, 0, 0.9)';
            ctx.font = 'bold 10px Arial';
            ctx.fillText('⚡ +30%', this.getCenterX(), this.getCenterY() - this.radius - 50);
        }
    }
}

// ===============================
// ⚡ SENTINELA ENERGIA (MELHORADA)
// ===============================
class EnergySentinel {
    constructor(id, x, y, master, gameManager) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.radius = 22; // ✅ MAIOR (era 15)
        this.hp = 50;
        this.maxHp = 50;
        this.type = 'energy';
        this.master = master;
        this.gameManager = gameManager;
        
        this.speed = 80;
        this.attackRange = 250;
        this.attackCooldown = 0;
        this.attackInterval = 2000;
        this.projectileDamage = 25;
        this.explosionRadius = 60;
        
        this.orbitAngle = Math.random() * Math.PI * 2;
        this.orbitRadius = 60;
        this.orbitSpeed = 0.02;
        
        this.glowPhase = 0; // ✅ PARA ANIMAÇÃO
        
        this.image = gameManager.createImage('./assets_img/sentinel_energy.webp');
    }
    
    getCenterX() { return this.x; }
    getCenterY() { return this.y; }
    
    update(deltaTime) {
        if (!this.master || this.master.hp <= 0) {
            this.hp = 0;
            return;
        }
        
        // Orbita ao redor do Molde Mestre
        this.orbitAngle += this.orbitSpeed;
        this.x = this.master.getCenterX() + Math.cos(this.orbitAngle) * this.orbitRadius;
        this.y = this.master.getCenterY() + Math.sin(this.orbitAngle) * this.orbitRadius;
        
        this.glowPhase += deltaTime / 100; // ✅ ANIMAÇÃO
        
        // Ataque
        this.attackCooldown -= deltaTime;
        if (this.attackCooldown <= 0) {
            this.fireEnergyBlast();
            this.attackCooldown = this.attackInterval;
        }
    }
    
    fireEnergyBlast() {
        const targets = this.gameManager.champions.filter(c => c.hp > 0);
        if (targets.length === 0) return;
        
        const target = targets.reduce((closest, current) => {
            const distCurrent = Math.hypot(current.getCenterX() - this.x, current.getCenterY() - this.y);
            const distClosest = Math.hypot(closest.getCenterX() - this.x, closest.getCenterY() - this.y);
            return distCurrent < distClosest ? current : closest;
        });
        
        const dist = Math.hypot(target.getCenterX() - this.x, target.getCenterY() - this.y);
        if (dist > this.attackRange) return;
        
        const projectile = new EnergyBlastProjectile(
            this.x,
            this.y,
            target,
            this.projectileDamage,
            this.explosionRadius,
            this,
            this.gameManager
        );
        
        if (!this.gameManager.sentinelProjectiles) {
            this.gameManager.sentinelProjectiles = [];
        }
        
        this.gameManager.sentinelProjectiles.push(projectile);
    }
    
    takeDamage(amount, attacker) {
        this.hp -= amount;
        
        if (this.hp <= 0) {
            this.onDeath();
        }
    }
    
    onDeath() {
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            this.x,
            this.y,
            'cyan',
            500
        ));
        
        this.master.onSentinelDestroyed(this);
    }
    
    draw(ctx) {
        ctx.save();
        
        // ✅ BRILHO PULSANTE MAIS FORTE
        const pulseSize = this.radius * 2.5 + Math.sin(this.glowPhase) * 8;
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, pulseSize);
        gradient.addColorStop(0, 'rgba(0, 255, 255, 0.8)');
        gradient.addColorStop(0.5, 'rgba(0, 200, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(0, 150, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, pulseSize, 0, Math.PI * 2);
        ctx.fill();
        
        // ✅ RAIOS DE ENERGIA
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI * 2 / 4) * i + this.glowPhase;
            const rayLength = this.radius * 1.5;
            
            ctx.strokeStyle = `rgba(0, 255, 255, ${0.6 + Math.sin(this.glowPhase + i) * 0.3})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(this.x, this.y);
            ctx.lineTo(
                this.x + Math.cos(angle) * rayLength,
                this.y + Math.sin(angle) * rayLength
            );
            ctx.stroke();
        }
        
        // Corpo
        if (this.image.complete) {
            ctx.drawImage(
                this.image,
                this.x - this.radius,
                this.y - this.radius,
                this.radius * 2,
                this.radius * 2
            );
        } else {
            ctx.fillStyle = 'cyan';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // HP bar
        const barWidth = 35;
        const barHeight = 5;
        const hpPercent = this.hp / this.maxHp;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth, barHeight);
        
        ctx.fillStyle = 'cyan';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth * hpPercent, barHeight);
        
        ctx.restore();
    }
}
// ===============================
// 💥 PROJÉTIL DE ENERGIA
// ===============================
class EnergyBlastProjectile {
    constructor(x, y, target, damage, explosionRadius, owner, gameManager) {
        this.x = x;
        this.y = y;
        this.target = target;
        this.damage = damage;
        this.explosionRadius = explosionRadius;
        this.owner = owner;
        this.gameManager = gameManager;
        
        this.speed = 300;
        this.radius = 12;
        this.isDestroyed = false;
        this.trailParticles = [];
    }
    
    update(deltaTime) {
        if (!this.target || this.target.hp <= 0) {
            this.isDestroyed = true;
            return;
        }
        
        const targetX = this.target.getCenterX();
        const targetY = this.target.getCenterY();
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        
        // Rastro
        this.trailParticles.push({ x: this.x, y: this.y, life: 1 });
        if (this.trailParticles.length > 10) {
            this.trailParticles.shift();
        }
        this.trailParticles.forEach(p => p.life -= 0.1);
        
        // Movimento
        const moveAmount = this.speed * (deltaTime / 1000);
        
        if (distance < 20) {
            this.explode();
        } else {
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }
    }
    
    explode() {
        // Dano em área
        this.gameManager.champions.forEach(champion => {
            const dist = Math.hypot(champion.getCenterX() - this.x, champion.getCenterY() - this.y);
            if (dist <= this.explosionRadius && champion.hp > 0) {
                champion.takeDamage(this.damage, this.owner);
            }
        });
        
        // Efeito visual
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x,
            this.y,
            this.explosionRadius,
            600,
            'rgba(0, 255, 255, 0.8)'
        ));
        
        for (let i = 0; i < 15; i++) {
            const angle = (Math.PI * 2 / 15) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.x + Math.cos(angle) * 30,
                this.y + Math.sin(angle) * 30,
                10,
                'cyan',
                500
            ));
        }
        
        this.isDestroyed = true;
    }
    
    draw(ctx) {
        ctx.save();
        
        // Rastro
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                ctx.fillStyle = `rgba(0, 255, 255, ${p.life * 0.5})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Esfera de energia
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.9)');
        gradient.addColorStop(1, 'rgba(0, 150, 255, 0.5)');
        
        ctx.fillStyle = gradient;
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        
        ctx.restore();
    }
}

// ===============================
// 🚀 SENTINELA BOLA DE CANHÃO (MELHORADA)
// ===============================
class CannonballSentinel {
    constructor(id, x, y, master, gameManager) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.radius = 22; // ✅ MAIOR (era 15)
        this.hp = 60;
        this.maxHp = 60;
        this.type = 'cannonball';
        this.master = master;
        this.gameManager = gameManager;
        
        this.speed = 300;
        this.damage = 20;
        this.isLaunched = false;
        this.target = null;
        this.launchCooldown = 1000;
        
        this.trailParticles = [];
        this.thrustPhase = 0; // ✅ PARA ANIMAÇÃO
        
        this.image = gameManager.createImage('./assets_img/sentinel_cannonball.webp');
    }
    
    getCenterX() { return this.x; }
    getCenterY() { return this.y; }
    
    update(deltaTime) {
        if (!this.master || this.master.hp <= 0) {
            this.hp = 0;
            return;
        }
        
        this.thrustPhase += deltaTime / 50; // ✅ ANIMAÇÃO
        
        if (!this.isLaunched) {
            this.launchCooldown -= deltaTime;
            
            if (this.launchCooldown <= 0) {
                this.chooseTargetAndLaunch();
            }
        } else {
            this.flyToTarget(deltaTime);
        }
    }
    
    chooseTargetAndLaunch() {
        const targets = this.gameManager.champions.filter(c => c.hp > 0);
        if (targets.length === 0) return;
        
        this.target = targets.reduce((lowest, current) => {
            return current.hp < lowest.hp ? current : lowest;
        });
        
        this.isLaunched = true;
        
        // ✅ EFEITO DE LANÇAMENTO
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x,
            this.y,
            40,
            400,
            'rgba(255, 150, 0, 0.8)'
        ));
        
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            this.x,
            this.y - 20,
            '🚀 LANÇADO!',
            'orange',
            600
        ));
    }
    
    flyToTarget(deltaTime) {
        if (!this.target || this.target.hp <= 0) {
            this.hp = 0;
            return;
        }
        
        const targetX = this.target.getCenterX();
        const targetY = this.target.getCenterY();
        
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        const distance = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        
        // Rastro de fogo
        this.trailParticles.push({ x: this.x, y: this.y, life: 1 });
        if (this.trailParticles.length > 15) {
            this.trailParticles.shift();
        }
        this.trailParticles.forEach(p => p.life -= 0.08);
        
        const moveAmount = this.speed * (deltaTime / 1000);
        
        if (distance < 25) {
            this.impact();
        } else {
            this.x += Math.cos(angle) * moveAmount;
            this.y += Math.sin(angle) * moveAmount;
        }
    }
    
    impact() {
        if (this.target && this.target.hp > 0) {
            this.target.takeDamage(this.damage, this);
        }
        
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x,
            this.y,
            50,
            600,
            'rgba(255, 100, 0, 0.9)'
        ));
        
        this.hp = 0;
        this.master.onSentinelDestroyed(this);
    }
    
    takeDamage(amount, attacker) {
        this.hp -= amount;
        
        if (this.hp <= 0) {
            this.onDeath();
        }
    }
    
    onDeath() {
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x,
            this.y,
            40,
            400,
            'rgba(255, 50, 0, 0.8)'
        ));
        
        this.master.onSentinelDestroyed(this);
    }
    
    draw(ctx) {
        ctx.save();
        
        // Rastro de fogo
        this.trailParticles.forEach(p => {
            if (p.life > 0) {
                const gradient = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 12);
                gradient.addColorStop(0, `rgba(255, 150, 0, ${p.life})`);
                gradient.addColorStop(1, `rgba(255, 50, 0, 0)`);
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // ✅ CHAMAS DE PROPULSÃO (se lançado)
        if (this.isLaunched) {
            for (let i = 0; i < 3; i++) {
                const flameSize = this.radius * 0.6 + Math.sin(this.thrustPhase + i) * 5;
                const flameX = this.x - Math.cos(Math.atan2(
                    this.target.getCenterY() - this.y,
                    this.target.getCenterX() - this.x
                )) * (this.radius + i * 8);
                const flameY = this.y - Math.sin(Math.atan2(
                    this.target.getCenterY() - this.y,
                    this.target.getCenterX() - this.x
                )) * (this.radius + i * 8);
                
                const flameGradient = ctx.createRadialGradient(flameX, flameY, 0, flameX, flameY, flameSize);
                flameGradient.addColorStop(0, 'rgba(255, 255, 100, 0.9)');
                flameGradient.addColorStop(0.5, 'rgba(255, 150, 0, 0.7)');
                flameGradient.addColorStop(1, 'rgba(255, 0, 0, 0)');
                
                ctx.fillStyle = flameGradient;
                ctx.beginPath();
                ctx.arc(flameX, flameY, flameSize, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        
        // Corpo
        if (this.image.complete) {
            ctx.drawImage(
                this.image,
                this.x - this.radius,
                this.y - this.radius,
                this.radius * 2,
                this.radius * 2
            );
        } else {
            ctx.fillStyle = 'orange';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // HP bar
        const barWidth = 35;
        const barHeight = 5;
        const hpPercent = this.hp / this.maxHp;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth, barHeight);
        
        ctx.fillStyle = 'orange';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth * hpPercent, barHeight);
        
        ctx.restore();
    }
}

// ===============================
// 🛡️ SENTINELA ADAPTOID (MELHORADA)
// ===============================
class AdaptoidSentinel {
    constructor(id, x, y, master, gameManager) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.radius = 24; // ✅ MAIOR (era 16)
        this.hp = 70;
        this.maxHp = 70;
        this.type = 'adaptoid';
        this.master = master;
        this.gameManager = gameManager;
        
        this.speed = 60;
        this.healAmount = 15;
        this.damageReduction = 0.15;
        this.isShielding = true;
        
        this.hologramCooldown = 0;
        this.hologramInterval = 5000;
        this.holograms = [];
        
        this.canMerge = true;
        this.mergeThreshold = 20;
        
        this.orbitAngle = Math.random() * Math.PI * 2;
        this.orbitRadius = 80;
        this.orbitSpeed = 0.015;
        
        this.shieldPulse = 0;
        this.shieldRotation = 0; // ✅ PARA ANIMAÇÃO
        
        this.image = gameManager.createImage('./assets_img/sentinel_adaptoid.webp');
    }
    
    getCenterX() { return this.x; }
    getCenterY() { return this.y; }
    
    update(deltaTime) {
        if (!this.master || this.master.hp <= 0) {
            this.hp = 0;
            return;
        }
        
        if (this.canMerge && this.master.hp <= this.mergeThreshold) {
            this.mergeWithMaster();
            return;
        }
        
        this.orbitAngle += this.orbitSpeed;
        this.x = this.master.getCenterX() + Math.cos(this.orbitAngle) * this.orbitRadius;
        this.y = this.master.getCenterY() + Math.sin(this.orbitAngle) * this.orbitRadius;
        
        this.hologramCooldown -= deltaTime;
        if (this.hologramCooldown <= 0) {
            this.createHologram();
            this.hologramCooldown = this.hologramInterval;
        }
        
        this.holograms.forEach(holo => {
            if (holo.update) holo.update(deltaTime);
        });
        
        this.holograms = this.holograms.filter(h => h.hp > 0);
        
        this.shieldPulse += deltaTime / 100;
        this.shieldRotation += deltaTime / 1000; // ✅ ROTAÇÃO DO ESCUDO
    }
    
    createHologram() {
        const angle = Math.random() * Math.PI * 2;
        const distance = 50 + Math.random() * 100;
        
        const hologram = {
            id: `hologram-${Date.now()}-${Math.random()}`,
            x: this.master.getCenterX() + Math.cos(angle) * distance,
            y: this.master.getCenterY() + Math.sin(angle) * distance,
            radius: 20,
            hp: 1,
            maxHp: 1,
            alpha: 0.6,
            phaseShift: Math.random() * Math.PI * 2,
            
            getCenterX() { return this.x; },
            getCenterY() { return this.y; },
            
            takeDamage(amount) {
                this.hp = 0;
            },
            
            update(deltaTime) {
                this.phaseShift += 0.05;
                this.alpha = 0.4 + Math.sin(this.phaseShift) * 0.3;
            },
            
            draw(ctx) {
                ctx.save();
                ctx.globalAlpha = this.alpha;
                
                const gradient = ctx.createRadialGradient(
                    this.x, this.y, 0,
                    this.x, this.y, this.radius
                );
                gradient.addColorStop(0, 'rgba(0, 255, 100, 0.8)');
                gradient.addColorStop(1, 'rgba(0, 150, 50, 0)');
                
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.font = 'bold 20px Arial';
                ctx.textAlign = 'center';
                ctx.fillStyle = 'rgba(0, 255, 100, 1)';
                ctx.fillText('🤖', this.x, this.y + 7);
                
                ctx.globalAlpha = 1;
                ctx.restore();
            }
        };
        
        this.holograms.push(hologram);
        
        if (!this.gameManager.holograms) {
            this.gameManager.holograms = [];
        }
        this.gameManager.holograms.push(hologram);
        
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            hologram.x,
            hologram.y,
            'lime',
            400
        ));
    }
    
    mergeWithMaster() {
        this.master.hp = Math.min(this.master.hp + this.healAmount, this.master.maxHp);
        
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.x,
            this.y,
            60,
            800,
            'rgba(0, 255, 100, 0.9)'
        ));
        
        for (let i = 0; i < 15; i++) {
            const angle = (Math.PI * 2 / 15) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.x + Math.cos(angle) * 25,
                this.y + Math.sin(angle) * 25,
                12,
                'lime',
                800
            ));
        }
        
        this.gameManager.showUI(`🛡️ ADAPTOID: Fusão! +${this.healAmount} HP`, 'success');
        
        this.hp = 0;
        this.master.onSentinelDestroyed(this);
    }
    
    takeDamage(amount, attacker) {
        this.hp -= amount;
        
        if (this.hp <= 0) {
            this.onDeath();
        }
    }
    
    onDeath() {
        this.holograms.forEach(holo => {
            this.gameManager.effects.push(new this.gameManager.BamfEffect(
                holo.x,
                holo.y,
                'lime',
                300
            ));
        });
        
        this.gameManager.effects.push(new this.gameManager.BamfEffect(
            this.x,
            this.y,
            'lime',
            500
        ));
        
        this.master.onSentinelDestroyed(this);
    }
    
    draw(ctx) {
        ctx.save();
        
        // ✅ ESCUDO HEXAGONAL ROTATIVO
        const shieldSize = this.radius * 2.2;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.shieldRotation);
        
        ctx.strokeStyle = `rgba(0, 255, 100, ${0.5 + Math.sin(this.shieldPulse) * 0.3})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 / 6) * i;
            const x = Math.cos(angle) * shieldSize;
            const y = Math.sin(angle) * shieldSize;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.stroke();
        
        ctx.rotate(-this.shieldRotation);
        ctx.translate(-this.x, -this.y);
        
        // Brilho do escudo
        const shieldGradient = ctx.createRadialGradient(
            this.x, this.y, 0,
            this.x, this.y, shieldSize
        );
        shieldGradient.addColorStop(0, 'rgba(0, 255, 100, 0.3)');
        shieldGradient.addColorStop(0.7, 'rgba(0, 200, 50, 0.2)');
        shieldGradient.addColorStop(1, 'rgba(0, 150, 0, 0)');
        
        ctx.fillStyle = shieldGradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, shieldSize, 0, Math.PI * 2);
        ctx.fill();
        
        // Corpo
        if (this.image.complete) {
            ctx.drawImage(
                this.image,
                this.x - this.radius,
                this.y - this.radius,
                this.radius * 2,
                this.radius * 2
            );
        } else {
            ctx.fillStyle = 'lime';
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // HP bar
        const barWidth = 35;
        const barHeight = 5;
        const hpPercent = this.hp / this.maxHp;
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth, barHeight);
        
        ctx.fillStyle = 'lime';
        ctx.fillRect(this.x - barWidth / 2, this.y - this.radius - 12, barWidth * hpPercent, barHeight);
        
        ctx.restore();
        
        // Hologramas
        this.holograms.forEach(holo => {
            if (holo.draw) holo.draw(ctx);
        });
    }
}

// ===============================
// 🔫 JUSTICEIRO - EXECUTOR TÁTICO
// ===============================

export class PunisherExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp: 120,
            speed: 10,
            radius: 20,
            reward: 0,
            imagePath: './assets_img/punisher.jpg',
            baseDamage: 10,
            attackRange: 100,
            attackSpeed: 40
        };

        super(id, x, y, 'punisher', data, path, gameManager);

        // =============================================
        // 🎒 MUNIÇÃO GERENCIADA — pool compartilhado
        // =============================================
        this.totalAmmo        = 60;   // pool único
        this.maxTotalAmmo     = 60;
        this.isReloading      = false;
        this.reloadStart      = 0;
        this.reloadTime       = 3000; // 3s para recarregar tudo

        // Custo por disparo
        this.rifleCostPerShot   = 1;  // barato — pode sustentar
        this.shotgunCostPerShot = 7;  // caro — limita spam

        // 🔫 RIFLE
        this.currentWeapon      = 'rifle';
        this.weaponSwitchRange  = 70;
        this.lastWeaponSwitch   = 0;
        this.weaponSwitchCooldown = 500;

        this.rifleDamage        = 7;
        this.rifleFireRate      = 8;   // tiros/s  (125ms entre tiros)
        this.rifleLastShot      = 0;
        this.rifleFalloffStart  = 100;

        // 💥 SHOTGUN — NERFADA
        this.shotgunDamagePerPellet = 7;   // era 10
        this.shotgunPellets         = 8;   // era 14  → burst máx 56 (era 140)
        this.shotgunFireRate        = 1400; // era 800ms → mais lento
        this.shotgunLastShot        = 0;
        this.shotgunSpread          = 0.3;
        this.shotgunOptimalRange    = 80;

        // 🌫️ GRANADAS DE FUMAÇA
        this.smokeGrenadeCooldown  = 0;
        this.smokeGrenadeInterval  = 8000;
        this.smokeGrenadeDuration  = 5000;
        this.smokeGrenadeRadius    = 100;
        this.smokeGrenadeBlindChance = 0.7;

        // 🔧 TORRETA — apenas 1 ativa
        this.turretCooldown  = 0;
        this.turretInterval  = 12000;
        this.turretDuration  = 8000;
        this.turretMaxActive = 1;   // era 2
        this.activeTurrets   = [];

        // =============================================
        // ⚖️ SENTENÇA FINAL — carregada por KILLS
        // =============================================
        this.judgmentPoints       = 0;
        this.judgmentPointsNeeded = 10;  // 10 kills para carregar
        this.isFinalSentenceActive  = false;
        this.finalSentenceEndTime   = 0;
        this.finalSentenceDuration  = 8000;
        this.finalSentenceCooldown  = 0;
        this.finalSentenceInterval  = 30000; // cooldown após uso: 30s

        // Dano nerfado dentro da Sentença
        this.finalSentenceHealAmount      = 50;  // era 100
        this.finalSentenceGatlingFireRate = 90;  // era 50ms → mais lento
        this.finalSentenceGatlingDamage   = 5;   // era 8
        this.finalSentenceMissileFireRate = 700; // era 500ms
        this.finalSentenceMissileDamage   = 25;  // era 40
        this.finalSentenceMissileAoE      = 50;  // era 80
        this.finalSentenceLastGatlingShot = 0;
        this.finalSentenceLastMissile     = 0;

        // 🪝 GANCHO
        this.hookCooldown        = 0;
        this.hookInterval        = 6000;
        this.isGrappling         = false;
        this.grapplingStartTime  = 0;
        this.grapplingDuration   = 300;
        this.grapplingStartX     = 0;
        this.grapplingStartY     = 0;
        this.grapplingTargetX    = 0;
        this.grapplingTargetY    = 0;
        this.hookMinAngle        = 20 * (Math.PI / 180);
        this.hookMaxAngle        = 160 * (Math.PI / 180);
        this.hookMinLength       = 5 * 20;
        this.hookMaxLength       = 35 * 20;
        this.hookDamageThreshold = 0.5;
        this.hookCableSegments   = [];

        // 🎨 VISUAL
        this.muzzleFlash    = null;
        this.shellCasings   = [];
        this.weaponGlow     = 0;

        console.log('🔫 JUSTICEIRO: Executor tático spawnou! (Munição Gerenciada + Sentença por Kills)');
    }

    // =============================================
    // 🎒 MUNIÇÃO GERENCIADA
    // =============================================

    hasAmmo(cost) {
        return this.totalAmmo >= cost && !this.isReloading;
    }

    consumeAmmo(cost) {
        this.totalAmmo = Math.max(0, this.totalAmmo - cost);
        if (this.totalAmmo === 0 && !this.isReloading) {
            this.startReload();
        }
    }

    startReload() {
        this.isReloading = true;
        this.reloadStart = Date.now();
        this.gameManager.showUI('🔄 Justiceiro: Recarregando...', 'info');
    }

    updateReload() {
        if (!this.isReloading) return;
        if (Date.now() - this.reloadStart >= this.reloadTime) {
            this.totalAmmo  = this.maxTotalAmmo;
            this.isReloading = false;
            this.gameManager.showUI('✅ Munição restaurada!', 'success');
        }
    }

    // Percentual de munição (0-1) para UI
    ammoPercent() {
        return this.totalAmmo / this.maxTotalAmmo;
    }

    // =============================================
    // ⚖️ SENTENÇA FINAL — sistema de kills
    // =============================================

    // Chamado externamente quando o Punisher confirma um kill
    onEnemyKilled() {
        if (this.isFinalSentenceActive) return;
        if (this.finalSentenceCooldown > 0) return;
        if (this.judgmentPoints >= this.judgmentPointsNeeded) return;

        this.judgmentPoints++;

        // Efeito de acúmulo
        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            this.getCenterX(),
            this.getCenterY() - 30,
            `⚖️ ${this.judgmentPoints}/${this.judgmentPointsNeeded}`,
            this.judgmentPoints >= this.judgmentPointsNeeded ? '#ff4444' : '#ffaa00',
            700
        ));

        if (this.judgmentPoints >= this.judgmentPointsNeeded) {
            this.gameManager.showUI('⚖️ SENTENÇA FINAL CARREGADA! (passiva ativa abaixo de 25% HP)', 'ultimate');
        }
    }

    activateFinalSentence() {
        if (!this.gameManager) return;

        const hpPercent = this.hp / this.maxHp;
        if (hpPercent > 0.25) return;
        if (this.judgmentPoints < this.judgmentPointsNeeded) return;
        if (this.finalSentenceCooldown > 0) return;

        this.isFinalSentenceActive  = true;
        this.finalSentenceEndTime   = Date.now() + this.finalSentenceDuration;
        this.judgmentPoints         = 0; // gasta os pontos

        // Cura parcial (nerfada: 50 HP)
        this.hp = Math.min(this.maxHp, this.hp + this.finalSentenceHealAmount);

        // Visual épico
        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(), this.getCenterY(),
            150, 1500, 'rgba(255, 0, 0, 0.9)'
        ));

        for (let w = 0; w < 5; w++) {
            setTimeout(() => {
                if (!this.gameManager) return;
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    this.getCenterX(), this.getCenterY(),
                    80 + w * 40, 600
                ));
            }, w * 150);
        }

        for (let i = 0; i < 30; i++) {
            const angle = (Math.PI * 2 / 30) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 50,
                this.getCenterY() + Math.sin(angle) * 50,
                20, 'red', 1500
            ));
        }

        this.gameManager.showUI('⚖️ JUSTICEIRO: SENTENÇA FINAL ATIVADA!', 'ultimate');
    }

    fireFinalSentenceGatling(target) {
        const now = Date.now();
        if (now - this.finalSentenceLastGatlingShot < this.finalSentenceGatlingFireRate) return;

        for (let gun = 0; gun < 2; gun++) {
            const offsetAngle = gun === 0 ? -0.1 : 0.1;
            const angle = Math.atan2(
                target.getCenterY() - this.getCenterY(),
                target.getCenterX() - this.getCenterX()
            ) + offsetAngle;

            const bullet = {
                x: this.getCenterX() + Math.cos(angle) * 20,
                y: this.getCenterY() + Math.sin(angle) * 20,
                target,
                speed: 600,
                damage: this.finalSentenceGatlingDamage,
                owner: this,
                spawnTime: Date.now(),
                isFinalSentenceBullet: true,
                color: 'red'
            };

            if (!this.gameManager.finalSentenceBullets) this.gameManager.finalSentenceBullets = [];
            this.gameManager.finalSentenceBullets.push(bullet);

            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                bullet.x, bullet.y, 8, 'red', 150
            ));
        }

        this.finalSentenceLastGatlingShot = now;
    }

    fireFinalSentenceMissile() {
        const now = Date.now();
        if (now - this.finalSentenceLastMissile < this.finalSentenceMissileFireRate) return;

        const targets = this.gameManager.champions.filter(c => c.hp > 0);
        if (targets.length === 0) return;

        const target = targets[Math.floor(Math.random() * targets.length)];

        const missile = {
            x: this.getCenterX(),
            y: this.getCenterY(),
            target,
            speed: 400,
            damage: this.finalSentenceMissileDamage,
            explosionRadius: this.finalSentenceMissileAoE, // nerfado: 50
            owner: this,
            spawnTime: Date.now(),
            rotation: 0,
            trailParticles: []
        };

        if (!this.gameManager.finalSentenceMissiles) this.gameManager.finalSentenceMissiles = [];
        this.gameManager.finalSentenceMissiles.push(missile);

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(), this.getCenterY(),
            40, 300, 'rgba(255, 100, 0, 0.8)'
        ));

        this.finalSentenceLastMissile = now;
    }

    updateFinalSentence(deltaTime) {
        if (!this.isFinalSentenceActive) return;

        const now = Date.now();
        if (now >= this.finalSentenceEndTime) {
            this.isFinalSentenceActive = false;
            this.finalSentenceCooldown = this.finalSentenceInterval;
            this.gameManager.showUI('⚖️ Sentença Final encerrada', 'info');
            return;
        }

        const targets = this.gameManager.champions.filter(c => c.hp > 0);
        if (targets.length === 0) return;

        targets.forEach(target => this.fireFinalSentenceGatling(target));
        this.fireFinalSentenceMissile();

        if (Math.random() < 0.3) {
            const angle = Math.random() * Math.PI * 2;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 40,
                this.getCenterY() + Math.sin(angle) * 40,
                15, 'red', 400
            ));
        }
    }

    // =============================================
    // 🎯 TROCA DE ARMAS
    // =============================================

    updateWeaponChoice(target) {
        if (!target) return;

        const dist = Math.hypot(
            this.getCenterX() - target.getCenterX(),
            this.getCenterY() - target.getCenterY()
        );

        const now = Date.now();
        if ((now - this.lastWeaponSwitch) <= this.weaponSwitchCooldown) return;

        const shouldUseShotgun = dist <= this.weaponSwitchRange;
        const newWeapon = shouldUseShotgun ? 'shotgun' : 'rifle';

        if (newWeapon !== this.currentWeapon) {
            // Verifica se tem munição suficiente para shotgun antes de trocar
            if (newWeapon === 'shotgun' && this.totalAmmo < this.shotgunCostPerShot) return;

            this.currentWeapon   = newWeapon;
            this.lastWeaponSwitch = now;

            this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                this.getCenterX(),
                this.getCenterY() - 40,
                `🔫 ${newWeapon.toUpperCase()}`,
                'yellow', 800
            ));

            for (let i = 0; i < 8; i++) {
                const angle = (Math.PI * 2 / 8) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 20,
                    this.getCenterY() + Math.sin(angle) * 20,
                    10, 'orange', 400
                ));
            }
        }
    }

    // =============================================
    // 🎯 RIFLE
    // =============================================

    fireRifle(target) {
        const now = Date.now();
        const intervalMs = 1000 / this.rifleFireRate; // ≈125ms

        if (now - this.rifleLastShot < intervalMs) return;
        if (!this.hasAmmo(this.rifleCostPerShot)) return;

        const dist = Math.hypot(
            this.getCenterX() - target.getCenterX(),
            this.getCenterY() - target.getCenterY()
        );

        let damage = this.rifleDamage;
        if (dist > this.rifleFalloffStart) {
            const falloffFactor = Math.max(0.5, 1 - (dist - this.rifleFalloffStart) / 100);
            damage *= falloffFactor;
        }

        target.takeDamage(damage, this);
        this.consumeAmmo(this.rifleCostPerShot);
        this.rifleLastShot = now;

        // Registra kill
        if (target.hp <= 0) this.onEnemyKilled();

        this.createRifleMuzzleFlash();
        this.createRifleTracer(target);
        this.createShellCasing();

        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
            target.getCenterX(), target.getCenterY() - 20,
            `-${damage.toFixed(0)}`, 'red', 500
        ));
    }

    createRifleMuzzleFlash() {
        this.muzzleFlash = { type: 'rifle', time: Date.now(), duration: 100 };

        const angle = Math.atan2(
            (this.gameManager.champions[0]?.getCenterY() ?? 0) - this.getCenterY(),
            (this.gameManager.champions[0]?.getCenterX() ?? 1) - this.getCenterX()
        );

        for (let i = 0; i < 8; i++) {
            const spreadAngle = angle + (Math.random() - 0.5) * 0.4;
            const distance    = 15 + Math.random() * 10;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(spreadAngle) * distance,
                this.getCenterY() + Math.sin(spreadAngle) * distance,
                12, 'yellow', 200
            ));
        }

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX() + Math.cos(angle) * 20,
            this.getCenterY() + Math.sin(angle) * 20,
            25, 150, 'rgba(255, 255, 255, 0.9)'
        ));
    }

    createRifleTracer(target) {
        const startX = this.getCenterX(), startY = this.getCenterY();
        const endX   = target.getCenterX(), endY = target.getCenterY();

        if (!this.gameManager.rifleTracers) this.gameManager.rifleTracers = [];

        this.gameManager.rifleTracers.push(
            { startX, startY, endX, endY, color: 'rgba(255, 200, 0, 0.9)', width: 3,   duration: 150, spawnTime: Date.now(), hasGlow: true },
            { startX, startY, endX, endY, color: 'rgba(255, 255, 100, 0.7)', width: 1.5, duration: 150, spawnTime: Date.now(), hasGlow: true }
        );

        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI * 2 / 6) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                endX + Math.cos(angle) * 10,
                endY + Math.sin(angle) * 10,
                8, 'orange', 300
            ));
        }
    }

    createShellCasing() {
        const angle    = Math.random() * Math.PI * 2;
        const velocity = 3 + Math.random() * 2;

        this.shellCasings.push({
            x: this.getCenterX(), y: this.getCenterY(),
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity - 2,
            rotation: 0, rotationSpeed: (Math.random() - 0.5) * 0.3,
            life: 1, gravity: 0.2
        });

        if (this.shellCasings.length > 20) this.shellCasings.shift();
    }

    // =============================================
    // 💥 SHOTGUN (nerfada)
    // =============================================

    fireShotgun(target) {
        const now = Date.now();
        if (now - this.shotgunLastShot < this.shotgunFireRate) return;
        if (!this.hasAmmo(this.shotgunCostPerShot)) {
            // Munição insuficiente → força troca para rifle
            this.currentWeapon    = 'rifle';
            this.lastWeaponSwitch = now;
            this.gameManager.showUI('⚠️ Sem munição pra shotgun! Trocando pra rifle.', 'warning');
            return;
        }

        const baseAngle = Math.atan2(
            target.getCenterY() - this.getCenterY(),
            target.getCenterX() - this.getCenterX()
        );

        for (let i = 0; i < this.shotgunPellets; i++) {
            const spreadAngle = baseAngle + (Math.random() - 0.5) * this.shotgunSpread;
            const pellet = {
                x: this.getCenterX(), y: this.getCenterY(),
                angle: spreadAngle, speed: 400,
                damage: this.shotgunDamagePerPellet,
                owner: this, spawnTime: Date.now(),
                maxDistance: 150, traveled: 0
            };

            if (!this.gameManager.shotgunPellets) this.gameManager.shotgunPellets = [];
            this.gameManager.shotgunPellets.push(pellet);
        }

        this.consumeAmmo(this.shotgunCostPerShot);
        this.shotgunLastShot = now;

        // Registra kill
        if (target.hp <= 0) this.onEnemyKilled();

        this.createShotgunMuzzleFlash();
        this.createShotgunSmoke();

        // Recuo visual
        const recoilAngle = baseAngle + Math.PI;
        this.x += Math.cos(recoilAngle) * 5;
        this.y += Math.sin(recoilAngle) * 5;
    }

    createShotgunMuzzleFlash() {
        this.muzzleFlash = { type: 'shotgun', time: Date.now(), duration: 250 };

        const angle = Math.atan2(
            (this.gameManager.champions[0]?.getCenterY() ?? 0) - this.getCenterY(),
            (this.gameManager.champions[0]?.getCenterX() ?? 1) - this.getCenterX()
        );

        for (let i = 0; i < 20; i++) {
            const spreadAngle = angle + (Math.random() - 0.5) * 0.8;
            const distance    = 20 + Math.random() * 30;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(spreadAngle) * distance,
                this.getCenterY() + Math.sin(spreadAngle) * distance,
                15, i % 2 === 0 ? 'orange' : 'yellow', 400
            ));
        }

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX() + Math.cos(angle) * 25,
            this.getCenterY() + Math.sin(angle) * 25,
            60, 300, 'rgba(255, 200, 0, 0.95)'
        ));

        for (let i = 0; i < 12; i++) {
            const ringAngle = angle + (Math.PI * 2 / 12) * i;
            setTimeout(() => {
                if (!this.gameManager) return;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(ringAngle) * 35,
                    this.getCenterY() + Math.sin(ringAngle) * 35,
                    12, 'red', 350
                ));
            }, i * 20);
        }
    }

    createShotgunSmoke() {
        for (let i = 0; i < 10; i++) {
            setTimeout(() => {
                if (!this.gameManager) return;
                const angle = Math.random() * Math.PI * 2;
                const dist  = 20 + Math.random() * 40;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * dist,
                    this.getCenterY() + Math.sin(angle) * dist,
                    20, 'gray', 1200
                ));
            }, i * 80);
        }
    }

    // =============================================
    // 🌫️ GRANADA DE FUMAÇA
    // =============================================

    throwSmokeGrenade() {
        if (!this.gameManager || this.gameManager.champions.length === 0) return;

        const target = this.gameManager.champions
            .filter(c => c.hp > 0)
            .sort((a, b) => {
                const dA = Math.hypot(this.getCenterX() - a.getCenterX(), this.getCenterY() - a.getCenterY());
                const dB = Math.hypot(this.getCenterX() - b.getCenterX(), this.getCenterY() - b.getCenterY());
                return dA - dB;
            })[0];

        if (!target) return;

        const smokeZone = {
            x: target.getCenterX(), y: target.getCenterY(),
            radius: this.smokeGrenadeRadius,
            duration: this.smokeGrenadeDuration,
            spawnTime: Date.now(),
            owner: this,
            blindChance: this.smokeGrenadeBlindChance,
            lastBlindCheck: 0
        };

        if (!this.gameManager.punisherSmoke) this.gameManager.punisherSmoke = [];
        this.gameManager.punisherSmoke.push(smokeZone);

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            smokeZone.x, smokeZone.y,
            this.smokeGrenadeRadius, this.smokeGrenadeDuration,
            'rgba(80, 80, 80, 0.7)'
        ));

        this.gameManager.showUI('🔫 Justiceiro: Granada de fumaça lançada!', 'warning');
    }

    // =============================================
    // 🔧 TORRETA (máx 1)
    // =============================================

    deployTurret() {
        if (!this.gameManager) return;
        if (this.activeTurrets.length >= this.turretMaxActive) return;

        const angle   = Math.random() * Math.PI * 2;
        const turretX = this.getCenterX() + Math.cos(angle) * 60;
        const turretY = this.getCenterY() + Math.sin(angle) * 60;

        const turret = {
            id: `turret-${Date.now()}-${Math.random()}`,
            x: turretX, y: turretY,
            radius: 15, hp: 50, maxHp: 50,
            range: 180, damage: 12,
            fireRate: 400, lastShot: 0,
            spawnTime: Date.now(),
            endTime: Date.now() + this.turretDuration,
            owner: this, rotation: 0, targetAngle: 0,
            getCenterX() { return this.x; },
            getCenterY() { return this.y; }
        };

        this.activeTurrets.push(turret);
        if (!this.gameManager.punisherTurrets) this.gameManager.punisherTurrets = [];
        this.gameManager.punisherTurrets.push(turret);

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            turretX, turretY, 50, 400, 'rgba(100, 100, 100, 0.8)'
        ));

        for (let i = 0; i < 12; i++) {
            const particleAngle = (Math.PI * 2 / 12) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                turretX + Math.cos(particleAngle) * 25,
                turretY + Math.sin(particleAngle) * 25,
                10, 'silver', 600
            ));
        }

        this.gameManager.showUI('🔫 Justiceiro: Torreta implantada!', 'special');
    }

    // =============================================
    // 🪝 GANCHO DE MOBILIDADE
    // =============================================

    throwGrapplingHook() {
        if (!this.gameManager) return;

        const hpPercent = this.hp / this.maxHp;
        if (hpPercent > this.hookDamageThreshold) return;

        const canvas = this.gameManager.canvas;
        let targetX = 0, targetY = 0, validPoint = false;

        for (let i = 0; i < 20; i++) {
            const angle    = this.hookMinAngle + Math.random() * (this.hookMaxAngle - this.hookMinAngle);
            const distance = this.hookMinLength + Math.random() * (this.hookMaxLength - this.hookMinLength);

            targetX = this.getCenterX() + Math.cos(angle) * distance;
            targetY = this.getCenterY() + Math.sin(angle) * distance;

            if (targetX > 50 && targetX < canvas.width - 50 &&
                targetY > 50 && targetY < canvas.height - 50) {
                validPoint = true;
                break;
            }
        }

        if (!validPoint) return;

        this.isGrappling       = true;
        this.grapplingStartTime = Date.now();
        this.grapplingStartX   = this.getCenterX();
        this.grapplingStartY   = this.getCenterY();
        this.grapplingTargetX  = targetX;
        this.grapplingTargetY  = targetY;

        this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
            this.getCenterX(), this.getCenterY(), 50, 300, 'rgba(150, 150, 150, 0.9)'
        ));

        for (let i = 0; i < 12; i++) {
            const angle = (Math.PI * 2 / 12) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 25,
                this.getCenterY() + Math.sin(angle) * 25,
                12, 'silver', 400
            ));
        }

        this.gameManager.showUI('🪝 Justiceiro: Gancho disparado!', 'special');
    }

    updateGrappling(deltaTime) {
        if (!this.isGrappling) return;

        const elapsed = Date.now() - this.grapplingStartTime;

        if (elapsed >= this.grapplingDuration) {
            this.x          = this.grapplingTargetX - this.radius;
            this.y          = this.grapplingTargetY - this.radius;
            this.isGrappling = false;

            this.gameManager.effects.push(new this.gameManager.RedHulkExplosionEffect(
                this.getCenterX(), this.getCenterY(), 80, 600, 'rgba(200, 200, 200, 1)'
            ));

            for (let w = 0; w < 3; w++) {
                setTimeout(() => {
                    if (!this.gameManager) return;
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        this.getCenterX(), this.getCenterY(), 60 + w * 30, 400
                    ));
                }, w * 100);
            }

            for (let i = 0; i < 20; i++) {
                const angle = (Math.PI * 2 / 20) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 40,
                    this.getCenterY() + Math.sin(angle) * 40,
                    15, 'silver', 800
                ));
            }

            return;
        }

        const progress      = elapsed / this.grapplingDuration;
        const easeProgress  = this.easeOutCubic(progress);

        this.x = this.grapplingStartX + (this.grapplingTargetX - this.grapplingStartX) * easeProgress - this.radius;
        this.y = this.grapplingStartY + (this.grapplingTargetY - this.grapplingStartY) * easeProgress - this.radius;

        if (Math.random() < 0.8) {
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + (Math.random() - 0.5) * 20,
                this.getCenterY() + (Math.random() - 0.5) * 20,
                12, 'gray', 300
            ));
        }
    }

    easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    // =============================================
    // 📊 UPDATE PRINCIPAL
    // =============================================

    update(deltaTime) {
        super.update(deltaTime);
        if (!this.gameManager) return;

        this.updateGrappling(deltaTime);
        if (this.isGrappling) return;

        this.updateFinalSentence(deltaTime);
        this.updateReload();

        const hpPercent = this.hp / this.maxHp;

        // Decrementa cooldowns
        if (this.finalSentenceCooldown > 0) this.finalSentenceCooldown -= deltaTime;
        if (this.hookCooldown > 0)          this.hookCooldown -= deltaTime;

        // ⚖️ Ativa Sentença Final se HP < 25% E kills suficientes
        if (!this.isFinalSentenceActive &&
            this.finalSentenceCooldown <= 0 &&
            hpPercent <= 0.25 &&
            this.judgmentPoints >= this.judgmentPointsNeeded) {
            this.activateFinalSentence();
        }

        // 🪝 Gancho se HP < 50%
        if (this.hookCooldown <= 0 && hpPercent <= this.hookDamageThreshold) {
            this.throwGrapplingHook();
            this.hookCooldown = this.hookInterval;
        }

        // Durante Sentença Final, não usa armas normais
        if (this.isFinalSentenceActive) {
            this.weaponGlow += deltaTime / 100;
            return;
        }

        // Encontra alvo mais próximo
        const target = this.gameManager.champions
            .filter(c => c.hp > 0)
            .sort((a, b) => {
                const dA = Math.hypot(this.getCenterX() - a.getCenterX(), this.getCenterY() - a.getCenterY());
                const dB = Math.hypot(this.getCenterX() - b.getCenterX(), this.getCenterY() - b.getCenterY());
                return dA - dB;
            })[0];

        if (target) {
            this.updateWeaponChoice(target);

            if (this.currentWeapon === 'rifle') {
                this.fireRifle(target);
            } else {
                this.fireShotgun(target);
            }
        }

        // 🌫️ Granada de fumaça
        this.smokeGrenadeCooldown -= deltaTime;
        if (this.smokeGrenadeCooldown <= 0) {
            this.throwSmokeGrenade();
            this.smokeGrenadeCooldown = this.smokeGrenadeInterval;
        }

        // 🔧 Torreta
        this.turretCooldown -= deltaTime;
        if (this.turretCooldown <= 0) {
            this.deployTurret();
            this.turretCooldown = this.turretInterval;
        }

        // Cápsulas
        this.shellCasings.forEach(casing => {
            casing.x  += casing.vx;
            casing.y  += casing.vy;
            casing.vy += casing.gravity;
            casing.rotation += casing.rotationSpeed;
            casing.life -= 0.02;
        });
        this.shellCasings = this.shellCasings.filter(c => c.life > 0);

        this.weaponGlow += deltaTime / 100;
    }

    // =============================================
    // 🎨 RENDER
    // =============================================

    draw(ctx) {
        super.draw(ctx);
        this.drawCrown(ctx);

        // Aura de combate
        const pulseSize  = 50 + Math.sin(this.weaponGlow) * 10;
        const weaponColor = this.currentWeapon === 'rifle' ? 'yellow' : 'orange';

        ctx.save();
        const auraGradient = ctx.createRadialGradient(
            this.getCenterX(), this.getCenterY(), 0,
            this.getCenterX(), this.getCenterY(), pulseSize
        );
        auraGradient.addColorStop(0,   `rgba(${this.currentWeapon === 'rifle' ? '255,255,0' : '255,150,0'}, 0.4)`);
        auraGradient.addColorStop(0.7, `rgba(${this.currentWeapon === 'rifle' ? '255,200,0' : '255,100,0'}, 0.2)`);
        auraGradient.addColorStop(1,   'rgba(0,0,0,0)');
        ctx.fillStyle = auraGradient;
        ctx.beginPath();
        ctx.arc(this.getCenterX(), this.getCenterY(), pulseSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Barra de munição (embaixo do sprite)
        const barW = 40, barH = 4;
        const barX = this.getCenterX() - barW / 2;
        const barY = this.getCenterY() + this.radius + 6;
        const ammo = this.ammoPercent();

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(barX, barY, barW, barH);

        const ammoColor = ammo > 0.5 ? '#44ff44'
                        : ammo > 0.25 ? '#ffaa00'
                        : '#ff4444';
        ctx.fillStyle = ammoColor;
        ctx.fillRect(barX, barY, barW * ammo, barH);

        // Indicador de recarga
        if (this.isReloading) {
            const reloadProgress = (Date.now() - this.reloadStart) / this.reloadTime;
            ctx.fillStyle = 'rgba(255,255,255,0.15)';
            ctx.fillRect(barX, barY, barW * reloadProgress, barH);

            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('RELOAD', this.getCenterX(), barY + barH + 10);
        }

        // Muzzle flash
        if (this.muzzleFlash && (Date.now() - this.muzzleFlash.time) < this.muzzleFlash.duration) {
            const flashSize  = this.muzzleFlash.type === 'shotgun' ? 35 : 20;
            ctx.fillStyle    = this.muzzleFlash.type === 'shotgun'
                ? 'rgba(255,150,0,0.9)' : 'rgba(255,255,0,0.8)';
            ctx.shadowColor  = weaponColor;
            ctx.shadowBlur   = 25;
            ctx.beginPath();
            ctx.arc(this.getCenterX(), this.getCenterY(), flashSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        // Cápsulas
        this.shellCasings.forEach(casing => {
            ctx.save();
            ctx.translate(casing.x, casing.y);
            ctx.rotate(casing.rotation);
            ctx.globalAlpha = casing.life;
            ctx.fillStyle = 'rgba(200,180,100,0.9)';
            ctx.fillRect(-3, -1, 6, 2);
            ctx.restore();
        });

        // HUD: arma atual + munição + kills p/ Sentença
        ctx.fillStyle  = 'rgba(255,255,255,0.9)';
        ctx.font       = 'bold 12px Arial';
        ctx.textAlign  = 'center';
        ctx.shadowColor = weaponColor;
        ctx.shadowBlur = 10;
        ctx.fillText(
            `${this.currentWeapon === 'rifle' ? '🎯' : '💥'} ${this.totalAmmo}`,
            this.getCenterX(),
            this.getCenterY() - this.radius - 35
        );

        // Progresso da Sentença Final (kills)
        if (!this.isFinalSentenceActive && this.finalSentenceCooldown <= 0) {
            const kColor = this.judgmentPoints >= this.judgmentPointsNeeded ? '#ff4444' : '#ffaa00';
            ctx.fillStyle   = kColor;
            ctx.shadowColor = kColor;
            ctx.shadowBlur  = 8;
            ctx.font = 'bold 10px Arial';
            ctx.fillText(
                `⚖️ ${this.judgmentPoints}/${this.judgmentPointsNeeded}`,
                this.getCenterX(),
                this.getCenterY() - this.radius - 50
            );
        } else if (this.finalSentenceCooldown > 0) {
            ctx.fillStyle = 'rgba(200,200,200,0.7)';
            ctx.shadowBlur = 0;
            ctx.font = '10px Arial';
            ctx.fillText(
                `CD ${(this.finalSentenceCooldown / 1000).toFixed(1)}s`,
                this.getCenterX(),
                this.getCenterY() - this.radius - 50
            );
        }

        ctx.shadowBlur = 0;
    }
}

// ===============================
// 👻 GHOST — EXECUTORA ESPECTRAL
// ===============================
export class GhostExecutor extends Executor {
constructor(id, x, y, path, gameManager) {
    const data = {
        hp: 380,
        speed: 28,
        radius: 23,
        reward: 0,
        imagePath: './assets_img/Ghost.png',
        baseDamage: 14,
        attackRange: 200,
        attackSpeed: 2200
    };

    super(id, x, y, 'ghost', data, path, gameManager);

    // ── GLITCH VISUAL (efeito cyberpunk __glitch) ──
    this.glitchAnim = {
        active: false,
        timer: 0,
        interval: 2200,
        duration: 750,
        startTime: 0,
        frame: 0,
        shimmy: 0,
        clipY1: 0,
        clipH: 0,
        phase: 0
    };

    // ── PASSIVA: DESALINHAMENTO DE REALIDADE ──
    this.realOffsetX = 0;
    this.realOffsetY = 0;
    this.spectralOffsetX = 0;
    this.spectralOffsetY = 0;
    this.offsetUpdateTimer = 0;
    this.offsetUpdateInterval = 600;
    this.glitchEnergy = 0;
    this.glitchEnergyMax = 100;
    this.glitchBonusActive = false;
    this.glitchBonusEndTime = 0;
    this.glitchBonusDuration = 4000;

    // ── HABILIDADE 1: ECO FANTASMA ──
    this.echoCooldown = 0;
    this.echoInterval = 7000;
    this.echoImages = [];

    // ── HABILIDADE 2: SOBREPOSIÇÃO DE CAMADAS ──
    this.layerCooldown = 0;
    this.layerInterval = 14000;
    this.layeredEnemies = [];

    // ── HABILIDADE 3: DESFASE TÁTICO ──
    this.phaseCooldown = 0;
    this.phaseInterval = 16000;
    this.isPhased = false;
    this.phaseEndTime = 0;
    this.phaseDuration = 4000;
    this.phasedThrough = [];

    // ── VISUAL ──
    this.glitchPhase = 0;
    this.rgbOffset = 0;
    this.tearLines = [];
    this.spectralAlpha = 0;

    console.log('👻 GHOST: Executora espectral surgiu!');
}

    // ══════════════════════════════════════════
    // PASSIVA — DESALINHAMENTO DE REALIDADE
    // Ataques precisam acertar posição real E espectral
    // ══════════════════════════════════════════
    updateRealityOffset(deltaTime) {
        this.offsetUpdateTimer -= deltaTime;
        if (this.offsetUpdateTimer <= 0) {
            this.offsetUpdateTimer = this.offsetUpdateInterval;
            // Offset espectral muda aleatoriamente
            this.spectralOffsetX = (Math.random() - 0.5) * 30;
            this.spectralOffsetY = (Math.random() - 0.5) * 30;
        }
    }

    // Verifica se um ataque acerta Ghost (chamado externamente por takeDamage)
    checkRealityHit(attackerX, attackerY, hitRadius) {
        // Checa posição real
        const realDist = Math.hypot(
            attackerX - this.getCenterX(),
            attackerY - this.getCenterY()
        );
        if (realDist > hitRadius + this.data.radius) return false;

        // Checa posição espectral
        const spectralX = this.getCenterX() + this.spectralOffsetX;
        const spectralY = this.getCenterY() + this.spectralOffsetY;
        const spectralDist = Math.hypot(attackerX - spectralX, attackerY - spectralY);

        return spectralDist <= hitRadius + this.data.radius;
    }

    // Cada miss alimenta a barra de glitch
    onAttackMissed() {
        this.glitchEnergy = Math.min(this.glitchEnergy + 18, this.glitchEnergyMax);

        if (this.gameManager) {
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + this.spectralOffsetX,
                this.getCenterY() + this.spectralOffsetY,
                10, 'cyan', 400
            ));
        }

        // Barra cheia → ativa bônus
        if (this.glitchEnergy >= this.glitchEnergyMax && !this.glitchBonusActive) {
            this.activateGlitchBonus();
        }
    }

    activateGlitchBonus() {
        this.glitchBonusActive = true;
        this.glitchBonusEndTime = Date.now() + this.glitchBonusDuration;
        this.glitchEnergy = 0;

        if (this.gameManager) {
            // Efeito RGB explodindo
            for (let i = 0; i < 24; i++) {
                const angle = (Math.PI * 2 / 24) * i;
                const color = ['cyan', 'magenta', 'lime'][i % 3];
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 35,
                    this.getCenterY() + Math.sin(angle) * 35,
                    14, color, 900
                ));
            }
            this.gameManager.showUI('👻 GHOST: Energia de Glitch máxima! Próxima habilidade turbinada!', 'special');
        }
    }

    // ══════════════════════════════════════════
    // HAB 1 — ECO FANTASMA
    // Cria 2 afterimages que sabotam targeting inimigo
    // ══════════════════════════════════════════
    activateEchoPhantom() {
        if (!this.gameManager) return;

        for (let i = 0; i < 2; i++) {
            const offsetAngle = (Math.PI / 3) * i + Math.PI / 6;
            const offsetDist  = 40 + i * 20;

            const echo = {
                id: `echo-${Date.now()}-${i}`,
                x: this.getCenterX() + Math.cos(offsetAngle) * offsetDist - this.data.radius,
                y: this.getCenterY() + Math.sin(offsetAngle) * offsetDist - this.data.radius,
                radius: this.data.radius,
                hp: 60,
                maxHp: 60,
                alpha: 0.75,
                spawnTime: Date.now(),
                duration: 5000,
                delayFactor: 0.4,  // s de atraso em relação à Ghost
                owner: this,
                isEcho: true,
                glitchPhase: 0,
                getCenterX() { return this.x + this.radius; },
                getCenterY() { return this.y + this.radius; },
            };

            this.echoImages.push(echo);
        }

        // Efeito de criação
        for (let i = 0; i < 16; i++) {
            const angle = (Math.PI * 2 / 16) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 28,
                this.getCenterY() + Math.sin(angle) * 28,
                12, 'cyan', 700
            ));
        }

        this.gameManager.showUI('👻 GHOST: Eco Fantasma ativado! IA inimiga sabotada!', 'special');
    }

    updateEchos(deltaTime) {
        const now = Date.now();

        this.echoImages = this.echoImages.filter(echo => {
            if (now - echo.spawnTime > echo.duration) return false;
            if (echo.hp <= 0) {
                this.echoExplode(echo);
                return false;
            }

            // Segue a Ghost com atraso visual
            const tx = this.getCenterX() - echo.radius + (Math.random() - 0.5) * 4;
            const ty = this.getCenterY() - echo.radius + (Math.random() - 0.5) * 4;
            echo.x += (tx - echo.x) * 0.08;
            echo.y += (ty - echo.y) * 0.08;

            echo.glitchPhase += deltaTime * 0.005;
            echo.alpha = 0.55 + Math.sin(echo.glitchPhase) * 0.2;

            return true;
        });
    }

    echoExplode(echo) {
        if (!this.gameManager) return;

        // A explosão troca os alvos da IA por 1.5s
        this.gameManager.enemies.forEach(enemy => {
            if (!enemy.isExecutor && enemy.hp > 0 && enemy !== this) {
                const dist = Math.hypot(echo.getCenterX() - enemy.getCenterX(), echo.getCenterY() - enemy.getCenterY());
                if (dist < 100) {
                    enemy.isGlitchConfused = true;
                    enemy.glitchConfusedEndTime = Date.now() + 1500;
                }
            }
        });

        // Troca targeting de champions próximos
        this.gameManager.champions.forEach(champion => {
            const dist = Math.hypot(echo.getCenterX() - champion.getCenterX(), echo.getCenterY() - champion.getCenterY());
            if (dist < 120 && champion.hp > 0) {
                champion.isTargetSwapped = true;
                champion.targetSwapEndTime = Date.now() + 1500;
            }
        });

        // Visual de glitch
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            const color = ['cyan', 'white', 'magenta'][i % 3];
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                echo.getCenterX() + Math.cos(angle) * 22,
                echo.getCenterY() + Math.sin(angle) * 22,
                12, color, 600
            ));
        }

        this.gameManager.showUI('👻 Eco explodiu! Alvejamento inimigo confuso por 1.5s!', 'warning');
    }

    // ══════════════════════════════════════════
    // HAB 2 — SOBREPOSIÇÃO DE CAMADAS
    // Duplica posição visual de inimigos — formação quebra
    // ══════════════════════════════════════════
    activateLayerOverlap() {
        if (!this.gameManager) return;

        const radius = 130;
        let affected = 0;
        const now = Date.now();

        this.gameManager.enemies.forEach(enemy => {
            if (enemy === this || enemy.isExecutor || enemy.hp <= 0) return;

            const dist = Math.hypot(
                enemy.getCenterX() - this.getCenterX(),
                enemy.getCenterY() - this.getCenterY()
            );

            if (dist <= radius) {
                // Duplica posição
                this.layeredEnemies.push({
                    enemy,
                    bodyX: enemy.getCenterX() + (Math.random() - 0.5) * 40,
                    bodyY: enemy.getCenterY() + (Math.random() - 0.5) * 40,
                    endTime: now + 7000,
                    isObstacle: false,
                    obstacleEndTime: 0
                });

                enemy.isLayered = true;
                enemy.layerEndTime = now + 7000;
                affected++;
            }
        });

        if (affected === 0) return;

        // Visual: tearing horizontal
        for (let i = 0; i < 12; i++) {
            const tearY = this.getCenterY() + (Math.random() - 0.5) * radius * 2;
            this.tearLines.push({
                y: tearY,
                width: radius * 2,
                life: 1,
                speed: 2 + Math.random() * 3
            });
        }

        // RGB split na área
        for (let i = 0; i < 30; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist  = Math.random() * radius;
            const color = ['cyan', 'magenta', 'yellow'][i % 3];
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * dist,
                this.getCenterY() + Math.sin(angle) * dist,
                10, color, 800
            ));
        }

        this.gameManager.showUI(`👻 GHOST: Sobreposição de Camadas! ${affected} inimigos duplicados!`, 'special');
    }

    updateLayeredEnemies(deltaTime) {
        const now = Date.now();

        this.layeredEnemies = this.layeredEnemies.filter(entry => {
            if (now > entry.endTime) {
                entry.enemy.isLayered = false;
                return false;
            }

            // Inimigo morreu enquanto duplicado → corpo vira obstáculo
            if (entry.enemy.hp <= 0 && !entry.isObstacle) {
                entry.isObstacle = true;
                entry.obstacleEndTime = now + 3000;

                // Corpo bloqueia passage (knockback em vizinhos)
                this.gameManager.enemies.forEach(neighbor => {
                    if (neighbor === entry.enemy || neighbor.hp <= 0) return;
                    const dist = Math.hypot(
                        neighbor.getCenterX() - entry.bodyX,
                        neighbor.getCenterY() - entry.bodyY
                    );
                    if (dist < 50) {
                        const angle = Math.atan2(
                            neighbor.getCenterY() - entry.bodyY,
                            neighbor.getCenterX() - entry.bodyX
                        );
                        neighbor.x += Math.cos(angle) * 35;
                        neighbor.y += Math.sin(angle) * 35;
                    }
                });

                this.gameManager.showUI('👻 Corpo duplicado! Inimigos repelidos!', 'warning');
            }

            if (entry.isObstacle && now > entry.obstacleEndTime) return false;

            return true;
        });
    }

    // ══════════════════════════════════════════
    // HAB 3 — DESFASE TÁTICO
    // Ghost vira intangível, marca tudo, empurra ao sair
    // ══════════════════════════════════════════
    activateTacticalPhase() {
        if (!this.gameManager || this.isPhased) return;

        this.isPhased = true;
        this.phaseEndTime = Date.now() + this.phaseDuration;
        this.phasedThrough = [];

        // Visual de entrada no estado espectral
        for (let i = 0; i < 20; i++) {
            const angle = (Math.PI * 2 / 20) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + Math.cos(angle) * 30,
                this.getCenterY() + Math.sin(angle) * 30,
                14, 'cyan', 800
            ));
        }

        this.gameManager.showUI('👻 GHOST: Desfase Tático! Intangível por 4s — marcando alvos...', 'special');
    }

    updatePhase(deltaTime) {
        if (!this.isPhased) return;

        const now = Date.now();

        // Coleta tudo que está próximo durante a fase
        this.gameManager.enemies.forEach(enemy => {
            if (enemy === this || enemy.hp <= 0) return;
            const dist = Math.hypot(
                enemy.getCenterX() - this.getCenterX(),
                enemy.getCenterY() - this.getCenterY()
            );
            if (dist < 55 && !this.phasedThrough.includes(enemy)) {
                this.phasedThrough.push(enemy);
                enemy.isPhaseMarked = true;

                // Partícula de marcação
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    enemy.getCenterX(), enemy.getCenterY(),
                    10, 'cyan', 400
                ));
            }
        });

        // Fim da fase → knockback inteligente
        if (now >= this.phaseEndTime) {
            this.exitPhase();
        }
    }

    exitPhase() {
        this.isPhased = false;

        if (!this.gameManager) return;

        // Knockback em todos os marcados
        this.phasedThrough.forEach(enemy => {
            if (enemy.hp <= 0) return;

            const angle = Math.atan2(
                enemy.getCenterY() - this.getCenterY(),
                enemy.getCenterX() - this.getCenterX()
            );
            const knockDist = 60 + Math.random() * 30;

            enemy.x += Math.cos(angle) * knockDist;
            enemy.y += Math.sin(angle) * knockDist;
            enemy.isPhaseMarked = false;

            // Visual de impacto
            for (let i = 0; i < 8; i++) {
                const a = (Math.PI * 2 / 8) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    enemy.getCenterX() + Math.cos(a) * 18,
                    enemy.getCenterY() + Math.sin(a) * 18,
                    10, 'cyan', 500
                ));
            }
        });

        // Onda de choque de saída
        this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
            this.getCenterX(), this.getCenterY(), 80, 600
        ));

        if (this.phasedThrough.length > 0) {
            this.gameManager.showUI(
                `👻 Desfase encerrado! ${this.phasedThrough.length} inimigos reorganizados!`,
                'success'
            );
        }

        this.phasedThrough = [];
    }

    // ══════════════════════════════════════════
    // takeDamage — verificação de dupla camada
    // ══════════════════════════════════════════
    takeDamage(amount, attacker) {
        // Intangível não leva dano direto
        if (this.isPhased) {
            if (this.gameManager) {
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.getCenterX(), this.getCenterY() - 30,
                    'INTANGÍVEL!', 'cyan', 700
                ));
            }
            // Miss alimenta energia de glitch mesmo assim
            this.onAttackMissed();
            return;
        }

        // Verifica desalinhamento espacial
        // Se o ataque veio de um champion com posição registrada,
        // verifica a segunda camada
        if (attacker && attacker.getCenterX) {
            const hitsPrimary  = true; // Já dentro do hitbox ou seria chamado
            const hitsSpectral = this.checkRealityHit(
                attacker.getCenterX(),
                attacker.getCenterY(),
                attacker.data?.attackRange || 60
            );

            if (!hitsSpectral) {
                // Ataque acertou a camada real mas errou a espectral → MISS
                this.onAttackMissed();

                if (this.gameManager) {
                    this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                        this.getCenterX() + this.spectralOffsetX,
                        this.getCenterY() + this.spectralOffsetY - 25,
                        'MISS — CAMADA ERRADA',
                        'cyan', 900
                    ));
                }
                return;
            }
        }

        // Bônus de glitch reduz dano recebido
        const finalAmount = this.glitchBonusActive ? amount * 0.5 : amount;

        super.takeDamage(finalAmount, attacker);

        // Efeito visual ciberpunk ao levar dano
        if (this.gameManager) {
            const colors = ['cyan', 'magenta', 'white'];
            for (let i = 0; i < 6; i++) {
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + (Math.random() - 0.5) * 30,
                    this.getCenterY() + (Math.random() - 0.5) * 30,
                    10, colors[i % 3], 500
                ));
            }
        }
    }

    // ══════════════════════════════════════════
    // UPDATE PRINCIPAL
    // ══════════════════════════════════════════
    update(deltaTime) {
        super.update(deltaTime);
        if (!this.gameManager) return;

        const now = Date.now();

        // Passiva
        this.updateRealityOffset(deltaTime);

        // Bônus de glitch expira
        if (this.glitchBonusActive && now >= this.glitchBonusEndTime) {
            this.glitchBonusActive = false;
        }

        // Visual
        this.glitchPhase += deltaTime * 0.004;
        this.rgbOffset = Math.sin(this.glitchPhase) * 4;
        this.spectralAlpha = 0.4 + Math.sin(this.glitchPhase * 1.7) * 0.25;

        // Atualiza tear lines
        this.tearLines = this.tearLines.filter(t => {
            t.life -= deltaTime * 0.0015;
            return t.life > 0;
        });

        // Hab 1: Eco Fantasma
        this.echoCooldown -= deltaTime;
        if (this.echoCooldown <= 0) {
            this.activateEchoPhantom();
            this.echoCooldown = this.echoInterval;
        }
        this.updateEchos(deltaTime);

        // Hab 2: Sobreposição
        this.layerCooldown -= deltaTime;
        if (this.layerCooldown <= 0) {
            this.activateLayerOverlap();
            this.layerCooldown = this.layerInterval;
        }
        this.updateLayeredEnemies(deltaTime);

        // Hab 3: Desfase
        this.phaseCooldown -= deltaTime;
        if (this.phaseCooldown <= 0 && !this.isPhased) {
            this.activateTacticalPhase();
            this.phaseCooldown = this.phaseInterval;
        }
        this.updatePhase(deltaTime);

        // Partícula passiva de glitch (sutil)
        if (Math.random() < 0.06) {
            const color = ['cyan', 'magenta', 'white'][Math.floor(Math.random() * 3)];
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                this.getCenterX() + this.spectralOffsetX * Math.random(),
                this.getCenterY() + this.spectralOffsetY * Math.random(),
                7, color, 350
            ));
        }
    }

    // ══════════════════════════════════════════
    // onDeath
    // ══════════════════════════════════════════
    onDeath() {
        if (this.gameManager) {
            // Remove todas as marcações e estados
            this.gameManager.enemies.forEach(e => {
                e.isLayered      = false;
                e.isPhaseMarked  = false;
                e.isGlitchConfused = false;
            });
            this.gameManager.champions.forEach(c => {
                c.isTargetSwapped = false;
            });

            // Explosão RGB
            const colors = ['cyan', 'magenta', 'lime', 'white'];
            for (let i = 0; i < 32; i++) {
                const angle = (Math.PI * 2 / 32) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(angle) * 40,
                    this.getCenterY() + Math.sin(angle) * 40,
                    16, colors[i % 4], 1400
                ));
            }

            // Ondas de choque em cascata
            for (let w = 0; w < 4; w++) {
                setTimeout(() => {
                    if (!this.gameManager) return;
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        this.getCenterX(),
                        this.getCenterY(),
                        60 + w * 25,
                        500
                    ));
                }, w * 120);
            }

            this.gameManager.showUI('👻 GHOST derrotada! Realidade estabilizando...', 'ultimate');
        }

        super.onDeath();
    }

    // ══════════════════════════════════════════
    // DRAW
    // ══════════════════════════════════════════
    draw(ctx) {
    const cx = this.getCenterX();
    const cy = this.getCenterY();
    const r  = this.data.radius;
    const now = Date.now();

    ctx.save();

    // ══════════════════════════════════════════
    // CAMADA 0 — Aura espectral de fundo
    // ══════════════════════════════════════════
    const pulseSize = 48 + Math.sin(this.glitchPhase) * 12;
    const auraGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, pulseSize);
    auraGrad.addColorStop(0,   'rgba(0,255,255,0.28)');
    auraGrad.addColorStop(0.5, 'rgba(0,120,255,0.14)');
    auraGrad.addColorStop(1,   'rgba(0,80,200,0)');
    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, pulseSize, 0, Math.PI * 2);
    ctx.fill();

    // ══════════════════════════════════════════
    // CAMADA 1 — Ghost Espectral (offset RGB)
    // ══════════════════════════════════════════
    if (this.spectralAlpha > 0) {
        // Sombra R
        ctx.globalAlpha = this.spectralAlpha * 0.45;
        ctx.fillStyle   = 'rgba(255,0,90,0.4)';
        ctx.beginPath();
        ctx.arc(
            cx + this.rgbOffset + this.spectralOffsetX,
            cy - this.rgbOffset * 0.6 + this.spectralOffsetY,
            r, 0, Math.PI * 2
        );
        ctx.fill();

        // Sombra B
        ctx.fillStyle = 'rgba(0,200,255,0.4)';
        ctx.beginPath();
        ctx.arc(
            cx - this.rgbOffset + this.spectralOffsetX,
            cy + this.rgbOffset * 0.6 + this.spectralOffsetY,
            r, 0, Math.PI * 2
        );
        ctx.fill();
    }
    ctx.globalAlpha = 1;

    // ══════════════════════════════════════════
    // CAMADA 2 — Sprite real (translúcido se fasada)
    // ══════════════════════════════════════════
    if (this.isPhased) {
        ctx.globalAlpha = 0.42 + Math.sin(this.glitchPhase * 3) * 0.15;
    }
    super.draw(ctx);
    ctx.globalAlpha = 1;

    this.drawCrown(ctx);

    // ══════════════════════════════════════════
    // CAMADA 3 — GLITCH CYBERPUNK (clip-path canvas)
    // Imita exatamente o @keyframes glitch do CSS
    // ══════════════════════════════════════════
    this._updateGlitchAnim();

    if (this.glitchAnim.active) {
        const g = this.glitchAnim;

        // --- Calcula keyframe atual ---
        const elapsed = now - g.startTime;
        const pct     = (elapsed / g.duration) * 100; // 0–100 igual ao CSS

        // Tabela de keyframes copiada do @keyframes glitch
        let clipY1 = 0, clipH = r * 2 + 10;
        let shimmy = 0;

        if (pct < 2) {
            clipY1 = cy - r + (r * 2) * 0.02; clipH = (r * 2) * 0.03;
            shimmy = 0;
        } else if (pct < 9) {
            clipY1 = cy - r + (r * 2) * 0.78; clipH = (r * 2) * 0.22;
            shimmy = pct < 6 ? -g.shimmy : (pct < 8 ? g.shimmy : 0);
        } else if (pct < 13) {
            clipY1 = cy - r + (r * 2) * 0.44; clipH = (r * 2) * 0.10;
            shimmy = g.shimmy;
        } else if (pct < 22) {
            clipY1 = cy - r; clipH = 0;     // invisível
            shimmy = g.shimmy;
        } else if (pct < 31) {
            clipY1 = cy - r + (r * 2) * 0.40; clipH = (r * 2) * 0.45;
            shimmy = pct < 26 ? g.shimmy : -g.shimmy;
        } else if (pct < 50) {
            clipY1 = cy - r + (r * 2) * 0.63; clipH = (r * 2) * 0.17;
            shimmy = pct < 40 ? -g.shimmy : (pct < 45 ? g.shimmy : 0);
        } else if (pct < 60) {
            clipY1 = cy - r; clipH = (r * 2) * 0.10;
            shimmy = pct < 55 ? g.shimmy : 0;
        } else {
            clipY1 = 0; clipH = 0; shimmy = 0; // invisível
        }

        if (clipH > 1) {
            // ── Slice azul-ciano (shadow primary) ──
            ctx.save();
            ctx.beginPath();
            ctx.rect(
                cx - r - 20 + shimmy,
                clipY1,
                (r + 20) * 2,
                clipH
            );
            ctx.clip();

            // Fundo do glitch (cor primária da sombra)
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = 'rgba(0,220,255,0.55)';
            ctx.beginPath();
            ctx.arc(cx + shimmy, cy, r + 4, 0, Math.PI * 2);
            ctx.fill();

            // Re-desenha imagem do sprite deslocada
            if (this.image && this.image.complete) {
                ctx.globalAlpha = 0.9;
                ctx.drawImage(
                    this.image,
                    cx - r + shimmy - 2,
                    cy - r,
                    r * 2, r * 2
                );
            }

            ctx.globalAlpha = 1;
            ctx.restore();

            // ── Slice magenta (secondary shadow) no lado oposto ──
            ctx.save();
            ctx.beginPath();
            ctx.rect(
                cx - r - 20 - shimmy * 0.6,
                clipY1 + clipH * 0.1,
                (r + 20) * 2,
                clipH * 0.5
            );
            ctx.clip();

            ctx.globalAlpha = 0.5;
            ctx.fillStyle = 'rgba(255,0,180,0.4)';
            ctx.beginPath();
            ctx.arc(cx - shimmy * 0.6, cy, r + 2, 0, Math.PI * 2);
            ctx.fill();

            if (this.image && this.image.complete) {
                ctx.globalAlpha = 0.55;
                ctx.globalCompositeOperation = 'screen';
                ctx.drawImage(
                    this.image,
                    cx - r - shimmy * 0.6 + 2,
                    cy - r,
                    r * 2, r * 2
                );
                ctx.globalCompositeOperation = 'source-over';
            }

            ctx.globalAlpha = 1;
            ctx.restore();

            // ── Linha de scan horizontal (tearing) ──
            ctx.save();
            ctx.globalAlpha = 0.7;
            ctx.strokeStyle = 'rgba(0,255,255,0.9)';
            ctx.lineWidth   = 1.2;
            ctx.shadowColor = 'cyan';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.moveTo(cx - r - 15 + shimmy, clipY1);
            ctx.lineTo(cx + r + 15 + shimmy, clipY1);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(cx - r - 15 + shimmy, clipY1 + clipH);
            ctx.lineTo(cx + r + 15 + shimmy, clipY1 + clipH);
            ctx.stroke();
            ctx.shadowBlur  = 0;
            ctx.globalAlpha = 1;
            ctx.restore();
        }
    }

    // ══════════════════════════════════════════
    // CAMADA 4 — Ecos fantasmas
    // ══════════════════════════════════════════
    this.echoImages.forEach(echo => {
        ctx.save();
        ctx.globalAlpha = echo.alpha;
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur  = 14;
        ctx.fillStyle   = 'rgba(0,255,255,0.25)';
        ctx.beginPath();
        ctx.arc(echo.getCenterX(), echo.getCenterY(), echo.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,255,255,0.75)';
        ctx.lineWidth   = 1.8;
        ctx.stroke();
        ctx.shadowBlur  = 0;
        ctx.restore();
    });

    // ══════════════════════════════════════════
    // CAMADA 5 — Tear lines (Sobreposição)
    // ══════════════════════════════════════════
    ctx.save();
    this.tearLines.forEach(t => {
        ctx.globalAlpha = t.life * 0.65;
        ctx.strokeStyle = `rgba(0,255,255,${t.life})`;
        ctx.lineWidth   = 1.5;
        ctx.shadowColor = 'cyan';
        ctx.shadowBlur  = 5;
        ctx.beginPath();
        ctx.moveTo(cx - t.width / 2, t.y);
        ctx.lineTo(cx + t.width / 2, t.y);
        ctx.stroke();
    });
    ctx.shadowBlur  = 0;
    ctx.globalAlpha = 1;
    ctx.restore();

    // ══════════════════════════════════════════
    // CAMADA 6 — Barra de energia de glitch
    // ══════════════════════════════════════════
    if (this.glitchEnergy > 0) {
        const barW = 44, barH = 4;
        const barX = cx - barW / 2;
        const barY = cy - r - 14;
        const pct  = this.glitchEnergy / this.glitchEnergyMax;

        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(barX, barY, barW, barH);

        const glitchColor = this.glitchBonusActive
            ? '#ff00ff'
            : `rgba(0,${Math.floor(pct * 200 + 55)},255,0.9)`;
        ctx.fillStyle = glitchColor;
        ctx.fillRect(barX, barY, barW * pct, barH);

        if (this.glitchBonusActive) {
            ctx.strokeStyle = '#ff00ff';
            ctx.lineWidth   = 1;
            ctx.strokeRect(barX, barY, barW, barH);
        }
    }

    // ══════════════════════════════════════════
    // CAMADA 7 — HUD cooldowns
    // ══════════════════════════════════════════
    ctx.fillStyle   = 'rgba(0,255,255,0.85)';
    ctx.font        = 'bold 10px Arial';
    ctx.textAlign   = 'center';
    ctx.shadowColor = 'cyan';
    ctx.shadowBlur  = 8;

    const echoCD  = Math.max(0, this.echoCooldown  / 1000).toFixed(1);
    const layerCD = Math.max(0, this.layerCooldown / 1000).toFixed(1);
    const phaseCD = Math.max(0, this.phaseCooldown / 1000).toFixed(1);

    ctx.fillText(
        `👻 ${this.isPhased ? 'DESFASE' : phaseCD + 's'} | ` +
        `ECO ${this.echoCooldown  <= 0 ? '✓' : echoCD  + 's'} | ` +
        `CAM ${this.layerCooldown <= 0 ? '✓' : layerCD + 's'}`,
        cx,
        cy - r - 20
    );

    ctx.shadowBlur = 0;
    ctx.restore();
}

// ══════════════════════════════════════════
// Motor do glitch canvas — imita @keyframes glitch CSS
// ══════════════════════════════════════════
_updateGlitchAnim() {
    const now = Date.now();
    const g   = this.glitchAnim;

    // Tick geral
    g.timer += 16; // ~60fps

    // Dispara novo ciclo de glitch
    if (!g.active && g.timer >= g.interval) {
        g.active    = true;
        g.startTime = now;
        g.timer     = 0;
        g.shimmy    = 5 + Math.random() * 4;   // px de deslocamento (igual à var --shimmy-distance)
        g.phase     = Math.random() * Math.PI * 2;

        // Glitch mais intenso se bônus ativo ou desfase ativo
        if (this.glitchBonusActive || this.isPhased) {
            g.shimmy    *= 1.8;
            g.duration   = 1100;
            g.interval   = 1000;
        } else {
            g.duration   = 750;
            g.interval   = 2200 + Math.random() * 800;
        }
    }

    // Encerra ciclo
    if (g.active && now - g.startTime >= g.duration) {
        g.active = false;
    }
}
}

// ===============================
// ⚔️ SAMURAI DE PRATA — EXECUTOR
// Leitura + contra-ataque + corte instantâneo
// ===============================
export class SilverSamuraiExecutor extends Executor {
    constructor(id, x, y, path, gameManager) {
        const data = {
            hp:          520,
            speed:       22,
            radius:      24,
            reward:      0,
            imagePath:   './assets_img/SilverSamurai.jpg',
            baseDamage:  22,
            attackRange: 300,
            attackSpeed: 999999 // ataque controlado manualmente
        };

        super(id, x, y, 'silversamurai', data, path, gameManager);

        // ── PASSIVA: CÓDIGO DO GUERREIRO ─────────────────────────
        // Rastreia movimento de champions (quem se move mais = alvo)
        this._movementScore  = new Map(); // championId → score
        this._scanTimer      = 0;
        this._scanInterval   = 400; // amostra a cada 400ms
        this._prevPositions  = new Map(); // championId → {x,y}

        // ── POSTURA DO DUELO ──────────────────────────────────────
        this._posturaActive    = false;
        this._posturaTimer     = 0;
        this._posturaDuration  = 1500;   // 1.5s observando
        this._posturaCooldown  = 0;
        this._posturaInterval  = 5000;   // 5s entre posturas
        this._alvoMarcado      = null;   // champion alvo
        this._sombraKatana     = null;   // {x,y,angle,life} sombra apontando pro alvo
        this._windParticles    = [];     // partículas de vento ao redor
        this._enteredPostura   = false;  // flag de entrada

        // ── IAI STRIKE ────────────────────────────────────────────
        this._iaiActive        = false;
        this._iaiTimer         = 0;
        this._iaiDuration      = 120;    // 120ms — quase teleport
        this._iaiOriginX       = 0;
        this._iaiOriginY       = 0;
        this._iaiTargetX       = 0;
        this._iaiTargetY       = 0;
        this._iaiTrail         = [];     // rastro prateado do teleport
        this._iaiSlashLines    = [];     // riscos do corte
        this._microCutActive   = false;  // micro-corte na tela
        this._microCutTimer    = 0;

        // ── MORTE EM DIFERIDO ─────────────────────────────────────
        this._deferredDeaths   = [];     // [{champion, timer, deathX, deathY}]

        // ── HABILIDADE 1: LÂMINA DE ENERGIA ──────────────────────
        this._bladeCooldown    = 0;
        this._bladeInterval    = 8000;
        this._bladeActive      = false;  // risco cruzando o mapa
        this._bladeSlash       = null;   // {x1,y1,x2,y2,life,angle}

        // ── HABILIDADE 2: REFLEXO DO GUERREIRO ───────────────────
        this._reflexActive     = false;  // ativo durante postura
        this._reflexFlash      = 0;      // flash de contra-ataque

        // ── KATANA COM MARCAS (sugestão B) ───────────────────────
        this._katanaMarks      = 0;      // 0–3 golpes bem-sucedidos
        this._ondaPressaoPending = false;

        // ── LINHAS DE CORTE (sugestão E) ─────────────────────────
        this._cutLines         = [];     // {x1,y1,x2,y2,life,delay,triggered,angle}

        // ── VISUAL ────────────────────────────────────────────────
        this._breathPhase      = 0;      // respiração (vento sutil)
        this._auraPhase        = 0;
        this._stancePhase      = 0;      // idle da postura

        console.log('⚔️ SAMURAI DE PRATA: Surgiu. Silêncio antes da tempestade.');
    }

    // ══════════════════════════════════════════════════════════════
    // PASSIVA — CÓDIGO DO GUERREIRO
    // Rastreia quem se moveu mais → esse é o alvo
    // ══════════════════════════════════════════════════════════════
    _scanMovement(deltaTime) {
        if (!this.gameManager) return;

        this._scanTimer -= deltaTime;
        if (this._scanTimer > 0) return;
        this._scanTimer = this._scanInterval;

        const champions = this.gameManager.champions.filter(c => c.hp > 0);

        champions.forEach(c => {
            const id   = c.id || c.type;
            const prev = this._prevPositions.get(id);
            const cx   = c.getCenterX?.() ?? c.x;
            const cy   = c.getCenterY?.() ?? c.y;

            if (prev) {
                const moved = Math.hypot(cx - prev.x, cy - prev.y);
                const score = (this._movementScore.get(id) || 0) + moved;
                this._movementScore.set(id, score * 0.92); // decai levemente
            }
            this._prevPositions.set(id, { x: cx, y: cy });
        });
    }

    _getMostActiveChampion() {
        if (!this.gameManager) return null;
        const champions = this.gameManager.champions.filter(c => c.hp > 0);
        if (champions.length === 0) return null;

        let best = null, bestScore = -1;
        champions.forEach(c => {
            const id    = c.id || c.type;
            const score = this._movementScore.get(id) || 0;
            if (score > bestScore) { bestScore = score; best = c; }
        });
        return best;
    }

    // ══════════════════════════════════════════════════════════════
    // POSTURA DO DUELO
    // ══════════════════════════════════════════════════════════════
    _enterPostura() {
        this._posturaActive   = true;
        this._posturaTimer    = this._posturaDuration;
        this._reflexActive    = true;
        this._enteredPostura  = true;

        // Marca o alvo mais ativo
        this._alvoMarcado = this._getMostActiveChampion();

        // Gera sombra de katana apontando pro alvo
        if (this._alvoMarcado) {
            const ax = this._alvoMarcado.getCenterX?.() ?? this._alvoMarcado.x;
            const ay = this._alvoMarcado.getCenterY?.() ?? this._alvoMarcado.y;
            this._sombraKatana = {
                x:     this.getCenterX(),
                y:     this.getCenterY(),
                tx:    ax,
                ty:    ay,
                angle: Math.atan2(ay - this.getCenterY(), ax - this.getCenterX()),
                life:  1,
            };
        }

        if (this.gameManager) {
            this.gameManager.showUI('⚔️ SAMURAI DE PRATA: Postura do Duelo...', 'warning');
        }
    }

    _exitPostura() {
        this._posturaActive  = false;
        this._reflexActive   = false;
        this._sombraKatana   = null;
        this._posturaTimer   = 0;

        // Dispara o Iai Strike
        if (this._alvoMarcado && this._alvoMarcado.hp > 0) {
            this._beginIaiStrike();
        } else {
            this._alvoMarcado = null;
            this._posturaCooldown = this._posturaInterval;
        }
    }

    // ══════════════════════════════════════════════════════════════
    // IAI STRIKE — teleport + corte único
    // ══════════════════════════════════════════════════════════════
    _beginIaiStrike() {
        const target = this._alvoMarcado;
        if (!target || target.hp <= 0) {
            this._posturaCooldown = this._posturaInterval;
            return;
        }

        this._iaiActive  = true;
        this._iaiTimer   = this._iaiDuration;
        this._iaiOriginX = this.getCenterX();
        this._iaiOriginY = this.getCenterY();
        this._iaiTargetX = target.getCenterX?.() ?? target.x;
        this._iaiTargetY = target.getCenterY?.() ?? target.y;
        this._iaiTrail   = [];

        // Teleport visual — desaparece agora, reaparece no alvo
        // (a posição real só muda no _executeIaiStrike)
    }

    _executeIaiStrike() {
        const target = this._alvoMarcado;
        if (!target) return;

        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const tx = this._iaiTargetX;
        const ty = this._iaiTargetY;
        const angle = Math.atan2(ty - cy, tx - cx);

        // ── Dano principal — ignora escudo ──
        if (target.hp > 0) {
            const dmg = this.data.baseDamage * 1.8;
            target._shieldDisabled = true; // flag para ignorar escudo (ex: Magneto)
            target.takeDamage(dmg, this);
            target._shieldDisabled = false;

            // Ruptura: +30% dano recebido por 3s
            target._rupturaActive  = true;
            target._rupturaEndTime = Date.now() + 3000;
            target._rupturaMult    = 1.30;

            // Morte em Diferido (sugestão C)
            if (target.hp <= 0) {
                target.hp = 1; // mantém vivo artificialmente
                this._deferredDeaths.push({
                    champion: target,
                    timer:    800,
                    deathX:   tx,
                    deathY:   ty,
                });
            }
        }

        // ── Slow nos alvos na linha do corte ──
        const lineLen   = 350;
        const perpX     = -Math.sin(angle);
        const perpY     =  Math.cos(angle);
        const hitRadius = 28;

        this.gameManager?.champions?.forEach(c => {
            if (c === target || c.hp <= 0) return;
            // Verifica se está na linha do corte
            const dx  = c.getCenterX() - tx;
            const dy  = c.getCenterY() - ty;
            const dot = dx * Math.cos(angle) + dy * Math.sin(angle);
            const perp = Math.abs(dx * perpX + dy * perpY);
            if (Math.abs(dot) < lineLen && perp < hitRadius) {
                c.takeDamage(this.data.baseDamage * 0.3, this);
                c._iaiSlowed    = true;
                c._iaiSlowEnd   = Date.now() + 1500;
                c._iaiSlowMult  = 0.45; // 55% mais lento
            }
        });

        // ── Risco prateado do corte ──
        this._iaiSlashLines.push({
            x1: tx - Math.cos(angle) * lineLen * 0.3,
            y1: ty - Math.sin(angle) * lineLen * 0.3,
            x2: tx + Math.cos(angle) * lineLen * 0.7,
            y2: ty + Math.sin(angle) * lineLen * 0.7,
            life: 1,
            angle,
        });

        // ── Micro-corte na tela ──
        this._microCutActive = true;
        this._microCutTimer  = 180;

        // ── Linhas de corte no mapa (sugestão E) ──
        const count = 3 + Math.floor(Math.random() * 3); // 3–5
        for (let i = 0; i < count; i++) {
            const spread = (Math.random() - 0.5) * 0.6;
            const la     = angle + spread;
            const dist   = 60 + Math.random() * 200;
            const lx1    = tx + Math.cos(la + Math.PI / 2) * (Math.random() - 0.5) * 80;
            const ly1    = ty + Math.sin(la + Math.PI / 2) * (Math.random() - 0.5) * 80;
            this._cutLines.push({
                x1:        lx1,
                y1:        ly1,
                x2:        lx1 + Math.cos(la) * dist,
                y2:        ly1 + Math.sin(la) * dist,
                life:      1,
                delay:     2000 + Math.random() * 1000, // 2–3s antes de explodir
                triggered: false,
                angle:     la,
                born:      Date.now(),
            });
        }

        // ── Partículas de impacto prateadas ──
        if (this.gameManager) {
            for (let i = 0; i < 14; i++) {
                const a = angle + (Math.random() - 0.5) * 1.2;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    tx + Math.cos(a) * (Math.random() * 30),
                    ty + Math.sin(a) * (Math.random() * 30),
                    8 + Math.random() * 8,
                    i % 3 === 0 ? 'rgba(220,220,255,0.95)' : 'silver',
                    400 + Math.random() * 300
                ));
            }
            this.gameManager.showUI('⚔️ IAI STRIKE!', 'ultimate');
        }

        // ── Katana acumula marca (sugestão B) ──
        this._katanaMarks = Math.min(this._katanaMarks + 1, 3);
        if (this._katanaMarks >= 3) {
            this._ondaPressaoPending = true;
            this._katanaMarks = 0;
        }

        this._alvoMarcado     = null;
        this._iaiActive       = false;
        this._posturaCooldown = this._posturaInterval;
    }

    // ══════════════════════════════════════════════════════════════
    // HABILIDADE 1 — LÂMINA DE ENERGIA
    // Corte que atravessa o mapa em linha
    // ══════════════════════════════════════════════════════════════
    _fireLaminaEnergia() {
        if (!this.gameManager) return;

        const target  = this._getMostActiveChampion();
        const angle   = target
            ? Math.atan2(
                (target.getCenterY?.() ?? target.y) - this.getCenterY(),
                (target.getCenterX?.() ?? target.x) - this.getCenterX()
              )
            : 0;

        // Linha que corta o mapa inteiro
        const mapLen = Math.max(
            this.gameManager.canvas.width,
            this.gameManager.canvas.height
        ) * 1.5;

        const x1 = this.getCenterX() - Math.cos(angle) * 50;
        const y1 = this.getCenterY() - Math.sin(angle) * 50;
        const x2 = this.getCenterX() + Math.cos(angle) * mapLen;
        const y2 = this.getCenterY() + Math.sin(angle) * mapLen;

        this._bladeSlash = { x1, y1, x2, y2, life: 1, angle };

        // Dano em linha
        const hitW = this._posturaActive ? 35 : 22; // mais largo durante postura
        const dmg  = this.data.baseDamage * (this._posturaActive ? 1.2 : 0.6);

        const perpX = -Math.sin(angle);
        const perpY =  Math.cos(angle);

        this.gameManager.champions.forEach(c => {
            if (c.hp <= 0) return;
            const dx   = (c.getCenterX?.() ?? c.x) - x1;
            const dy   = (c.getCenterY?.() ?? c.y) - y1;
            const perp = Math.abs(dx * perpX + dy * perpY);
            const dot  = dx * Math.cos(angle) + dy * Math.sin(angle);
            if (perp < hitW && dot > 0 && dot < mapLen) {
                c.takeDamage(dmg, this);
            }
        });

        // Torres também levam
        this.gameManager.towers?.forEach(tower => {
            if (!tower || tower.hp <= 0) return;
            const tx   = tower.getCenterX?.() ?? (tower.x + (tower.width||0)/2);
            const ty   = tower.getCenterY?.() ?? (tower.y + (tower.height||0)/2);
            const dx   = tx - x1;
            const dy   = ty - y1;
            const perp = Math.abs(dx * perpX + dy * perpY);
            const dot  = dx * Math.cos(angle) + dy * Math.sin(angle);
            if (perp < hitW && dot > 0 && dot < mapLen) {
                tower.hp -= dmg * 0.5;
            }
        });

        this.gameManager.showUI('⚔️ LÂMINA DE ENERGIA!', 'warning');
    }

    // ══════════════════════════════════════════════════════════════
    // HABILIDADE 2 — REFLEXO DO GUERREIRO
    // Se atacado durante a postura: bloqueia + contra-ataca
    // ══════════════════════════════════════════════════════════════
    takeDamage(amount, attacker) {
        if (this._reflexActive && this._posturaActive) {
            // ── BLOQUEIO + CONTRA-ATAQUE ──────────────────────────
            this._reflexFlash = 1.0;

            if (this.gameManager) {
                this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                    this.getCenterX(), this.getCenterY() - 35,
                    '⚔️ REFLEXO!', 'rgba(220,220,255,0.95)', 700
                ));
                // Faíscas de bloqueio
                for (let i = 0; i < 10; i++) {
                    const a = Math.random() * Math.PI * 2;
                    this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                        this.getCenterX() + Math.cos(a) * 20,
                        this.getCenterY() + Math.sin(a) * 20,
                        9, 'rgba(210,210,240,0.95)', 320
                    ));
                }
            }

            // Contra-ataque no atacante (se for champion)
            if (attacker && typeof attacker.takeDamage === 'function') {
                setTimeout(() => {
                    if (attacker.hp > 0) {
                        attacker.takeDamage(this.data.baseDamage * 0.8, this);
                        this.gameManager?.effects.push(new this.gameManager.TextPopEffect(
                            (attacker.getCenterX?.() ?? attacker.x),
                            (attacker.getCenterY?.() ?? attacker.y) - 30,
                            '⚔️ CONTRA-ATAQUE', 'rgba(200,200,255,0.95)', 800
                        ));
                    }
                }, 80);
            }

            return; // dano bloqueado
        }

        super.takeDamage(amount, attacker);
    }

    // ══════════════════════════════════════════════════════════════
    // ONDA DE PRESSÃO — 3 marcas na katana
    // ══════════════════════════════════════════════════════════════
    _dispatchOndaPressao() {
        if (!this.gameManager) return;

        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const r  = 200;

        this.gameManager.champions.forEach(c => {
            if (c.hp <= 0) return;
            const d = Math.hypot((c.getCenterX?.()??c.x) - cx, (c.getCenterY?.()??c.y) - cy);
            if (d < r) {
                c.takeDamage(this.data.baseDamage * 1.2, this);
                // Stun 0.5s
                c._stunned    = true;
                c._stunEnd    = Date.now() + 500;
                c._prevUpdate = c.update?.bind(c);
            }
        });

        // Visual épico
        for (let w = 0; w < 3; w++) {
            setTimeout(() => {
                if (!this.gameManager) return;
                this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                    cx, cy, 60 + w * 60, 500
                ));
            }, w * 100);
        }

        for (let i = 0; i < 20; i++) {
            const a = (Math.PI * 2 / 20) * i;
            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                cx + Math.cos(a) * 80, cy + Math.sin(a) * 80,
                12, 'rgba(215,215,240,0.92)', 700
            ));
        }

        this.gameManager.showUI('⚔️ ONDA DE PRESSÃO! 3 cortes perfeitos!', 'ultimate');
    }

    // ══════════════════════════════════════════════════════════════
    // LINHAS DE CORTE — explodem após delay
    // ══════════════════════════════════════════════════════════════
    _updateCutLines(deltaTime) {
        const now = Date.now();

        this._cutLines = this._cutLines.filter(line => {
            if (line.life <= 0) return false;

            const age = now - line.born;

            if (!line.triggered && age >= line.delay) {
                line.triggered = true;

                // Explosão da linha
                if (this.gameManager) {
                    // Risco prateado explodindo
                    if (this.gameManager.LaserEffect) {
                        this.gameManager.effects.push(new this.gameManager.LaserEffect(
                            line.x1, line.y1, line.x2, line.y2, 3, 'rgba(220,220,255,0.95)', 0.4
                        ));
                    }

                    const cx = (line.x1 + line.x2) / 2;
                    const cy = (line.y1 + line.y2) / 2;

                    for (let i = 0; i < 8; i++) {
                        const a = line.angle + (Math.random() - 0.5) * 1.0;
                        this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                            cx + Math.cos(a) * Math.random() * 40,
                            cy + Math.sin(a) * Math.random() * 40,
                            7, 'rgba(210,210,235,0.90)', 350
                        ));
                    }
                }

                // Dano em champions e torres sobre a linha
                const dmg    = this.data.baseDamage * 0.55;
                const perpX  = -Math.sin(line.angle);
                const perpY  =  Math.cos(line.angle);
                const hitW   = 20;
                const lineDx = line.x2 - line.x1;
                const lineDy = line.y2 - line.y1;
                const lineLen = Math.hypot(lineDx, lineDy);

                const checkHit = (ex, ey) => {
                    const dx   = ex - line.x1;
                    const dy   = ey - line.y1;
                    const perp = Math.abs(dx * perpX + dy * perpY);
                    const dot  = dx * (lineDx/lineLen) + dy * (lineDy/lineLen);
                    return perp < hitW && dot >= 0 && dot <= lineLen;
                };

                this.gameManager.champions?.forEach(c => {
                    if (c.hp <= 0) return;
                    if (checkHit(c.getCenterX?.()??c.x, c.getCenterY?.()??c.y)) {
                        c.takeDamage(dmg, this);
                    }
                });

                this.gameManager.towers?.forEach(tower => {
                    if (!tower || tower.hp <= 0) return;
                    const tx = tower.getCenterX?.() ?? (tower.x + (tower.width||0)/2);
                    const ty = tower.getCenterY?.() ?? (tower.y + (tower.height||0)/2);
                    if (checkHit(tx, ty)) tower.hp -= dmg * 0.4;
                });
            }

            // Decai depois de triggerado
            if (line.triggered) line.life -= deltaTime * 0.004;
            return true;
        });
    }

    // ══════════════════════════════════════════════════════════════
    // MORTES DIFERIDAS
    // ══════════════════════════════════════════════════════════════
    _updateDeferredDeaths(deltaTime) {
        this._deferredDeaths = this._deferredDeaths.filter(d => {
            d.timer -= deltaTime;
            if (d.timer <= 0) {
                // Agora o champion realmente morre
                if (d.champion.hp <= 1) {
                    d.champion.hp = 0;
                    d.champion.onDeath?.();

                    if (this.gameManager) {
                        // Efeito de "corpo caindo"
                        for (let i = 0; i < 12; i++) {
                            const a = (Math.PI * 2 / 12) * i;
                            this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                                d.deathX + Math.cos(a) * 18,
                                d.deathY + Math.sin(a) * 18,
                                10, 'rgba(200,200,220,0.90)', 600
                            ));
                        }
                        this.gameManager.effects.push(new this.gameManager.TextPopEffect(
                            d.deathX, d.deathY - 40,
                            '☠️ CORTE DEFINITIVO', 'rgba(210,210,240,0.95)', 1000
                        ));
                    }
                }
                return false;
            }
            return true;
        });
    }

    // ══════════════════════════════════════════════════════════════
    // UPDATE
    // ══════════════════════════════════════════════════════════════
    update(deltaTime) {
        super.update(deltaTime);
        if (!this.gameManager) return;

        // Visuais
        this._breathPhase += deltaTime * 0.0015;
        this._auraPhase   += deltaTime * 0.003;
        this._stancePhase += deltaTime * 0.004;

        // Flash de reflexo decai
        if (this._reflexFlash > 0) this._reflexFlash = Math.max(0, this._reflexFlash - deltaTime * 0.004);

        // Rastreia movimento
        this._scanMovement(deltaTime);

        // ── Postura do Duelo ──
        this._posturaCooldown -= deltaTime;

        if (!this._posturaActive && !this._iaiActive && this._posturaCooldown <= 0) {
            this._enterPostura();
        }

        if (this._posturaActive) {
            this._posturaTimer -= deltaTime;

            // Partículas de vento ao redor
            if (Math.random() < 0.12) {
                const a = Math.random() * Math.PI * 2;
                const d = 30 + Math.random() * 20;
                this._windParticles.push({
                    x:    this.getCenterX() + Math.cos(a) * d,
                    y:    this.getCenterY() + Math.sin(a) * d,
                    vx:   Math.cos(a + Math.PI / 2) * (1 + Math.random() * 2),
                    vy:   Math.sin(a + Math.PI / 2) * (1 + Math.random() * 2),
                    life: 1,
                    hue:  200 + Math.random() * 40,
                });
            }

            if (this._posturaTimer <= 0) this._exitPostura();
        }

        this._windParticles = this._windParticles.filter(p => {
            p.x += p.vx; p.y += p.vy; p.life -= 0.028;
            return p.life > 0;
        });

        // ── Iai Strike em execução ──
        if (this._iaiActive) {
            this._iaiTimer -= deltaTime;
            if (this._iaiTimer <= 0) this._executeIaiStrike();
        }

        // ── Risco do Iai decai ──
        this._iaiSlashLines = this._iaiSlashLines.filter(l => { l.life -= deltaTime * 0.003; return l.life > 0; });

        // ── Slash da lâmina decai ──
        if (this._bladeSlash) {
            this._bladeSlash.life -= deltaTime * 0.0025;
            if (this._bladeSlash.life <= 0) this._bladeSlash = null;
        }

        // ── Micro-corte na tela ──
        if (this._microCutActive) {
            this._microCutTimer -= deltaTime;
            if (this._microCutTimer <= 0) this._microCutActive = false;
        }

        // ── Linhas de corte ──
        this._updateCutLines(deltaTime);

        // ── Mortes diferidas ──
        this._updateDeferredDeaths(deltaTime);

        // ── Onda de Pressão pendente ──
        if (this._ondaPressaoPending) {
            this._ondaPressaoPending = false;
            this._dispatchOndaPressao();
        }

        // ── Habilidade 1: Lâmina de Energia ──
        this._bladeCooldown -= deltaTime;
        if (this._bladeCooldown <= 0) {
            this._fireLaminaEnergia();
            this._bladeCooldown = this._bladeInterval;
        }
    }

    // ══════════════════════════════════════════════════════════════
    // ONDEATH
    // ══════════════════════════════════════════════════════════════
    onDeath() {
        if (this.gameManager) {
            // Limpa linhas de corte
            this._cutLines = [];

            // Explosão final prateada
            for (let i = 0; i < 24; i++) {
                const a = (Math.PI * 2 / 24) * i;
                this.gameManager.effects.push(new this.gameManager.AuraFireParticleEffect(
                    this.getCenterX() + Math.cos(a) * 40,
                    this.getCenterY() + Math.sin(a) * 40,
                    14, i % 2 === 0 ? 'silver' : 'rgba(210,210,240,0.95)', 1200
                ));
            }

            for (let w = 0; w < 4; w++) {
                setTimeout(() => {
                    if (!this.gameManager) return;
                    this.gameManager.effects.push(new this.gameManager.USAgentShockwaveEffect(
                        this.getCenterX(), this.getCenterY(),
                        50 + w * 30, 500
                    ));
                }, w * 110);
            }

            this.gameManager.showUI('⚔️ Samurai de Prata caiu. Honra cumprida.', 'ultimate');
        }

        super.onDeath();
    }

    // ══════════════════════════════════════════════════════════════
    // DRAW
    // ══════════════════════════════════════════════════════════════
    draw(ctx) {
        const cx = this.getCenterX();
        const cy = this.getCenterY();
        const r  = this.data.radius;
        const t  = Date.now() / 1000;

        ctx.save();

        // ── 1. Micro-corte na tela (overlay diagonal branco) ──────
        if (this._microCutActive && this._microCutTimer > 0) {
            const alpha = (this._microCutTimer / 180) * 0.55;
            const canvas = this.gameManager?.canvas;
            if (canvas) {
                ctx.save();
                ctx.strokeStyle = `rgba(230,230,255,${alpha})`;
                ctx.lineWidth   = 3 + alpha * 8;
                ctx.shadowColor = 'rgba(210,210,255,0.9)';
                ctx.shadowBlur  = 18;
                ctx.beginPath();
                ctx.moveTo(cx - 300, cy - 300);
                ctx.lineTo(cx + 300, cy + 300);
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.restore();
            }
        }

        // ── 2. Linhas de corte no mapa (sugestão E) ───────────────
        const now = Date.now();
        this._cutLines.forEach(line => {
            const age      = now - line.born;
            const progress = Math.min(age / line.delay, 1);

            if (!line.triggered) {
                // Visível levemente — brilho dourado quase invisível
                // Fica mais visível conforme se aproxima de explodir
                const alpha = 0.04 + progress * 0.22;
                const glow  = 0 + progress * 12;

                ctx.save();
                ctx.strokeStyle = `rgba(220,200,120,${alpha})`;
                ctx.lineWidth   = 1 + progress * 1.5;
                ctx.shadowColor = `rgba(240,220,140,${alpha * 2})`;
                ctx.shadowBlur  = glow;
                ctx.setLineDash([8, 6]);
                ctx.beginPath();
                ctx.moveTo(line.x1, line.y1);
                ctx.lineTo(line.x2, line.y2);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.shadowBlur = 0;
                ctx.restore();

            } else {
                // Explodiu — risco branco puro desaparecendo
                ctx.save();
                ctx.strokeStyle = `rgba(240,240,255,${line.life * 0.95})`;
                ctx.lineWidth   = 3 + line.life * 4;
                ctx.shadowColor = `rgba(220,220,255,${line.life})`;
                ctx.shadowBlur  = 16 * line.life;
                ctx.beginPath();
                ctx.moveTo(line.x1, line.y1);
                ctx.lineTo(line.x2, line.y2);
                ctx.stroke();
                ctx.shadowBlur = 0;
                ctx.restore();
            }
        });

        // ── 3. Slash da Lâmina de Energia ─────────────────────────
        if (this._bladeSlash && this._bladeSlash.life > 0) {
            const b = this._bladeSlash;
            ctx.save();
            ctx.globalAlpha = b.life;
            // Halo largo prateado
            ctx.strokeStyle = `rgba(200,200,230,${b.life * 0.5})`;
            ctx.lineWidth   = 18;
            ctx.beginPath();
            ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
            ctx.stroke();
            // Núcleo branco
            ctx.strokeStyle = `rgba(240,240,255,${b.life})`;
            ctx.lineWidth   = 2.5;
            ctx.shadowColor = 'rgba(220,220,255,0.95)';
            ctx.shadowBlur  = 20;
            ctx.beginPath();
            ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 4. Risco do Iai ───────────────────────────────────────
        this._iaiSlashLines.forEach(sl => {
            ctx.save();
            ctx.globalAlpha = sl.life;
            ctx.strokeStyle = `rgba(235,235,255,${sl.life})`;
            ctx.lineWidth   = 2 + sl.life * 5;
            ctx.shadowColor = 'rgba(215,215,255,0.9)';
            ctx.shadowBlur  = 14 * sl.life;
            ctx.beginPath();
            ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2);
            ctx.stroke();
            // Borda mais larga e transparente
            ctx.strokeStyle = `rgba(200,200,230,${sl.life * 0.4})`;
            ctx.lineWidth   = 10 + sl.life * 8;
            ctx.shadowBlur  = 0;
            ctx.stroke();
            ctx.restore();
        });

        // ── 5. Rastro do Iai (trail prateado) ─────────────────────
        if (this._iaiActive) {
            ctx.save();
            ctx.globalAlpha = 0.7;
            ctx.strokeStyle = 'rgba(220,220,255,0.85)';
            ctx.lineWidth   = r * 1.5;
            ctx.lineCap     = 'round';
            ctx.shadowColor = 'rgba(200,200,255,0.8)';
            ctx.shadowBlur  = 20;
            ctx.beginPath();
            ctx.moveTo(this._iaiOriginX, this._iaiOriginY);
            ctx.lineTo(this._iaiTargetX, this._iaiTargetY);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 6. Aura prateada base ─────────────────────────────────
        const auraR = 44 + Math.sin(this._auraPhase) * 8;
        const ag    = ctx.createRadialGradient(cx, cy, 0, cx, cy, auraR);
        ag.addColorStop(0,   'rgba(180,180,210,0.18)');
        ag.addColorStop(0.6, 'rgba(140,140,180,0.08)');
        ag.addColorStop(1,   'rgba(100,100,150,0)');
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(cx, cy, auraR, 0, Math.PI * 2);
        ctx.fill();

        // ── 7. POSTURA DO DUELO — efeitos visuais ─────────────────
        if (this._posturaActive) {
            const postPct = 1 - (this._posturaTimer / this._posturaDuration);

            // Anel de pressão crescendo
            const pressureR = 20 + postPct * 55;
            ctx.save();
            ctx.strokeStyle = `rgba(200,195,225,${0.35 + postPct * 0.3})`;
            ctx.lineWidth   = 1.5;
            ctx.shadowColor = 'rgba(200,195,225,0.6)';
            ctx.shadowBlur  = 10;
            ctx.setLineDash([5, 7]);
            ctx.lineDashOffset = -t * 25;
            ctx.beginPath();
            ctx.arc(cx, cy, pressureR, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.shadowBlur = 0;
            ctx.restore();

            // Partículas de vento
            this._windParticles.forEach(p => {
                ctx.save();
                ctx.globalAlpha = p.life * 0.5;
                ctx.fillStyle   = `hsla(${p.hue},40%,78%,0.75)`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 2.5 * p.life, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            });

            // Label de postura
            ctx.save();
            ctx.fillStyle   = `rgba(220,215,240,${0.65 + Math.sin(t*4)*0.2})`;
            ctx.font        = 'bold 10px Arial';
            ctx.textAlign   = 'center';
            ctx.shadowColor = 'rgba(200,195,230,0.7)';
            ctx.shadowBlur  = 8;
            ctx.fillText('— POSTURA —', cx, cy - r - 22);
            ctx.shadowBlur  = 0;
            ctx.restore();
        }

        // ── 8. SOMBRA DA KATANA (sugestão A) ──────────────────────
        if (this._sombraKatana && this._alvoMarcado) {
            const sk = this._sombraKatana;
            // Atualiza posição do alvo em tempo real
            sk.tx    = this._alvoMarcado.getCenterX?.() ?? this._alvoMarcado.x;
            sk.ty    = this._alvoMarcado.getCenterY?.() ?? this._alvoMarcado.y;
            sk.angle = Math.atan2(sk.ty - cy, sk.tx - cx);

            const postPct    = 1 - (this._posturaTimer / this._posturaDuration);
            const bladeLen   = 40 + postPct * 60;
            const bladeAlpha = 0.15 + postPct * 0.55;

            ctx.save();
            // Linha da sombra até o alvo
            ctx.strokeStyle    = `rgba(200,190,230,${bladeAlpha * 0.4})`;
            ctx.lineWidth      = 1;
            ctx.setLineDash([6, 9]);
            ctx.lineDashOffset = -t * 20;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(sk.tx, sk.ty);
            ctx.stroke();
            ctx.setLineDash([]);

            // Katana projetada (sombra da lâmina)
            const kx1 = cx + Math.cos(sk.angle) * (r + 4);
            const ky1 = cy + Math.sin(sk.angle) * (r + 4);
            const kx2 = kx1 + Math.cos(sk.angle) * bladeLen;
            const ky2 = ky1 + Math.sin(sk.angle) * bladeLen;

            ctx.strokeStyle = `rgba(210,200,240,${bladeAlpha})`;
            ctx.lineWidth   = 3;
            ctx.shadowColor = `rgba(200,190,230,${bladeAlpha})`;
            ctx.shadowBlur  = 10 + postPct * 12;
            ctx.beginPath();
            ctx.moveTo(kx1, ky1); ctx.lineTo(kx2, ky2);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // X no alvo marcado
            const mx = sk.tx, my = sk.ty, ms = 10;
            ctx.strokeStyle = `rgba(230,220,255,${bladeAlpha * 0.85})`;
            ctx.lineWidth   = 1.8;
            ctx.shadowColor = 'rgba(220,210,250,0.7)';
            ctx.shadowBlur  = 8;
            ctx.beginPath();
            ctx.moveTo(mx - ms, my - ms); ctx.lineTo(mx + ms, my + ms);
            ctx.moveTo(mx + ms, my - ms); ctx.lineTo(mx - ms, my + ms);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 9. Flash de Reflexo ───────────────────────────────────
        if (this._reflexFlash > 0) {
            ctx.save();
            ctx.globalAlpha = this._reflexFlash * 0.4;
            ctx.fillStyle   = 'rgba(230,225,255,0.9)';
            ctx.shadowColor = 'rgba(215,210,255,0.95)';
            ctx.shadowBlur  = 30;
            ctx.beginPath();
            ctx.arc(cx, cy, r + 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 10. Marcas da Katana (sugestão B) ─────────────────────
        for (let m = 0; m < this._katanaMarks; m++) {
            const mx = cx + (r + 8) + m * 6;
            const my = cy - r - 14;
            ctx.save();
            ctx.strokeStyle = `rgba(215,210,240,0.88)`;
            ctx.lineWidth   = 2;
            ctx.shadowColor = 'rgba(210,205,235,0.7)';
            ctx.shadowBlur  = 6;
            ctx.beginPath();
            ctx.moveTo(mx - 3, my - 6); ctx.lineTo(mx + 3, my + 6);
            ctx.stroke();
            ctx.shadowBlur = 0;
            ctx.restore();
        }

        // ── 11. Sprite base ───────────────────────────────────────
        // Se iaiActive, torna invisível (teleportou)
        if (!this._iaiActive) {
            super.draw(ctx);
        }

        // ── 12. Coroa ─────────────────────────────────────────────
        this.drawCrown(ctx);

        // ── 13. HUD ───────────────────────────────────────────────
        ctx.save();
        ctx.fillStyle   = 'rgba(210,205,235,0.88)';
        ctx.font        = 'bold 9px Arial';
        ctx.textAlign   = 'center';
        ctx.shadowColor = 'rgba(200,195,225,0.6)';
        ctx.shadowBlur  = 5;

        const cdP  = Math.max(0, this._posturaCooldown  / 1000).toFixed(1);
        const cdB  = Math.max(0, this._bladeCooldown    / 1000).toFixed(1);
        const cuts = this._cutLines.filter(l => !l.triggered).length;

        ctx.fillText(
            `⚔️ ${this._posturaActive ? 'POSTURA' : cdP + 's'}` +
            ` | 🗡️${cdB + 's'}` +
            ` | ✦${this._katanaMarks}/3` +
            (cuts > 0 ? ` | 🔪${cuts}` : ''),
            cx, cy - r - 10
        );
        ctx.shadowBlur = 0;
        ctx.restore();

        ctx.restore();
    }
}

// ===============================
// 🎯 SISTEMA DE SPAWN DE EXECUTORES
// ===============================
export class ExecutorSpawnSystem {
    constructor(gameManager) {
        this.gameManager = gameManager;
        this.activeExecutors = new Set();
        this.spawnedThisPhase = new Set();
        this.executorTypes = ['leader', 'mystery', 'sabretooth', 'mastermold','punisher', 'ghost', 'silversamurai'];
    }
    
    canSpawnExecutor(type) {
        // Não pode ter duplicatas
        return !this.activeExecutors.has(type);
    }
    
    spawnRandomExecutor() {
        const availableTypes = this.executorTypes.filter(type => this.canSpawnExecutor(type));
        
        if (availableTypes.length === 0) {
            console.log('💀 Nenhum executor disponível para spawn');
            return null;
        }
        
        const type = availableTypes[Math.floor(Math.random() * availableTypes.length)];
        return this.spawnExecutor(type);
    }
    
    spawnExecutor(type) {
        if (!this.canSpawnExecutor(type)) {
            console.log(`💀 Não pode spawnar ${type} - já existe no mapa`);
            return null;
        }
        
        const canvas = this.gameManager.canvas;
        const startY = 100 + Math.random() * (canvas.height - 200);
        const startX = -50;
        const endX = canvas.width + 50;
        
        const path = [
            { x: startX, y: startY },
            { x: endX, y: startY }
        ];
        
        let executor = null;
        
        if (type === 'leader') {
            executor = new LeaderExecutor(
                `executor-leader-${Date.now()}`,
                startX,
                startY,
                path,
                this.gameManager
            );
        } else if (type === 'mystery') {
            executor = new MysteryExecutor(
                `executor-mystery-${Date.now()}`,
                startX,
                startY,
                path,
        this.gameManager
        );
    }
    else if (type === 'sabretooth') {
    executor = new SabretoothExecutor(
        `executor-sabretooth-${Date.now()}`,
        startX,
        startY,
        path,
        this.gameManager
    );
    }
    else if (type === 'mastermold') {
        executor = new MasterMoldExecutor(
            `executor-mastermold-${Date.now()}`,
            startX,
            startY,
            path,
            this.gameManager
        );
    }

    else if (type === 'punisher') {
        executor = new PunisherExecutor(
            `executor-punisher-${Date.now()}`,
            startX,
            startY,
            path,
            this.gameManager
        );
    }

    else if (type === 'ghost') {
    executor = new GhostExecutor(
        `executor-ghost-${Date.now()}`,
        startX,
        startY,
        path,
        this.gameManager
    );
}

else if (type === 'silversamurai') {
    executor = new SilverSamuraiExecutor(
        `executor-silversamurai-${Date.now()}`,
        startX,
        startY,
        path,
        this.gameManager
    );
}

    if (executor) {
        
        this.activeExecutors.add(type);
        this.spawnedThisPhase.add(type);
        this.gameManager.enemies.push(executor);
        
        this.gameManager.showUI(`💀 EXECUTOR ${type.toUpperCase()} SURGIU!`, 'warning');
        console.log(`💀 Executor ${type} spawnado!`);
    }
    
    return executor;
}

onExecutorDeath(executor) {
    this.activeExecutors.delete(executor.executorType);
    console.log(`💀 Executor ${executor.executorType} morreu, removido da lista`);
}

resetPhase() {
    this.spawnedThisPhase.clear();
    this.activeExecutors.clear(); // ✅ Limpa ativos para não bloquear spawn na nova fase
    console.log('💀 Sistema de executores resetado para nova fase');
}
}